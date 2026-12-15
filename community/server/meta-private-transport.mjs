// Private server-to-server transport candidate, never exposed as a browser API.
// A dedicated 256-bit secret must be injected from the deployment secret store.
// A trusted HTTPS/mTLS channel and bounded request body are required separately.
// Only a digest of a random reader proof crosses this channel; never a session,
// app bearer or render grant. The store must atomically insert once (including
// tombstones until expiry) and take once. No production store is installed here.
import {createHmac,timingSafeEqual,createHash} from 'node:crypto';
const hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const proofOK=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v);
const ttl=10000, maxBytes=16384;
const hash=v=>createHash('sha256').update(v,'utf8').digest('hex');
const keys=['Content-Type','Content-Security-Policy','Cache-Control','Referrer-Policy','X-Content-Type-Options','Permissions-Policy','X-Robots-Tag'];
function checkedDocument(d){
 if(!d||!['facebook','instagram'].includes(d.provider)||typeof d.body!=='string'||Buffer.byteLength(d.body,'utf8')>8192||!d.headers||Object.keys(d.headers).length!==keys.length)return null;
 const headers={};
 for(const k of keys){
  const value=d.headers[k];
  if(typeof value!=='string'||!value||value.length>2048||/[\r\n]/.test(value))return null;
  headers[k]=value;
 }
 if(headers['Content-Type']!=='text/html; charset=utf-8'||headers['Cache-Control']!=='no-store, private'||headers['X-Content-Type-Options']!=='nosniff'||!headers['Content-Security-Policy'].includes("sandbox allow-scripts allow-presentation;"))return null;
 return {provider:d.provider,body:d.body,headers};
}
export function createMetaPrivateTransport({enabled=false,secret,store,authorizeClaim,now=Date.now}={}){
 const key=Buffer.isBuffer(secret)&&secret.length===32?Buffer.from(secret):null;
 const ready=()=>enabled===true&&key;
 const sign=payload=>createHmac('sha256',key).update('noor-meta-handoff-v1\n').update(payload,'utf8').digest('hex');
 function seal(document,channelDigest){
  if(!ready()||!hex(channelDigest))return null;
  const doc=checkedDocument(document);if(!doc)return null;
  const issuedAt=now();if(!Number.isSafeInteger(issuedAt)||issuedAt<=0)return null;
  const payload=JSON.stringify({version:1,channelDigest,issuedAt,expiresAt:issuedAt+ttl,document:doc});
  if(Buffer.byteLength(payload,'utf8')>maxBytes)return null;
  return {payload,signature:sign(payload)};
 }
 async function accept(envelope){
  if(!ready()||typeof store?.insertOnce!=='function'||typeof envelope?.payload!=='string'||Buffer.byteLength(envelope.payload,'utf8')>maxBytes||!hex(envelope.signature))return false;
  try{
   if(!timingSafeEqual(Buffer.from(envelope.signature,'hex'),Buffer.from(sign(envelope.payload),'hex')))return false;
   const data=JSON.parse(envelope.payload),time=now();
   if(data?.version!==1||!hex(data.channelDigest)||!Number.isSafeInteger(data.issuedAt)||data.issuedAt>time||data.expiresAt!==data.issuedAt+ttl||data.expiresAt<=time)return false;
   const document=checkedDocument(data.document);if(!document)return false;
   return await store.insertOnce({channelDigest:data.channelDigest,expiresAt:data.expiresAt,document},time)===true;
  }catch{return false;}
 }
 async function claim(proof){
  if(!ready()||!proofOK(proof)||typeof store?.takeOnce!=='function'||typeof authorizeClaim!=='function')return null;
  try{
   const channelDigest=hash(proof),record=await store.takeOnce(channelDigest,now());
   if(!record||record.channelDigest!==channelDigest||!Number.isSafeInteger(record.expiresAt)||record.expiresAt<=now())return null;
   // The app server must still verify the current user/session eligibility,
   // consent and publication revision via its private channel registry.
   if(await authorizeClaim(channelDigest)!==true||record.expiresAt<=now())return null;
   return checkedDocument(record.document);
  }catch{return null;}
 }
 return {seal,accept,claim};
}
