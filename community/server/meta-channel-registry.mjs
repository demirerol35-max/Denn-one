// App-side registry candidate. Never expose as a public endpoint.
// The store must atomically insert unique channels and take once, preserve
// tombstones until expiry, and bound capacity. authorize must resolve a live
// session by its digest and explicitly verify eligibility, rules and consent.
// No raw session, grant, proof or canonical URL is persisted by this module.
import {createHash} from 'node:crypto';
import {videoConsentKey,videoPlaybackPlan} from '../video-player.mjs';
const hash=v=>createHash('sha256').update(v,'utf8').digest('hex');
const hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const sessionOK=v=>typeof v==='string'&&v.length>0&&v.length<=512;
const idOK=v=>typeof v==='string'&&v.length>0&&v.length<=128;
const positive=v=>Number.isSafeInteger(v)&&v>0;
const validBinding=b=>b&&hex(b.sessionDigest)&&hex(b.keyDigest)&&idOK(b.id)&&positive(b.revision)&&positive(b.expiresAt);
export function createMetaChannelRegistry({enabled=false,store,authorize,now=Date.now}={}){
 const ready=()=>enabled===true&&typeof store?.insertOnce==='function'&&typeof store?.takeOnce==='function'&&typeof authorize==='function';
 async function allowed(record){
  const current=await authorize({sessionDigest:record.sessionDigest,id:record.id,revision:record.revision,keyDigest:record.keyDigest});
  if(current?.eligible!==true||current.rulesAccepted!==true||current.consent!==true)return false;
  const post=current.post;
  if(post?.id!==record.id||post.revision!==record.revision)return false;
  const key=videoConsentKey(post);
  return !!key&&hash(key)===record.keyDigest&&videoPlaybackPlan(post,{enabled:true,online:true,consentKey:key}).state==='provider-resolution-required';
 }
 async function register({sessionId,channelDigest,binding}={}){
  if(!ready()||!sessionOK(sessionId)||!hex(channelDigest)||!validBinding(binding)||hash(sessionId)!==binding.sessionDigest)return false;
  try{
   const expiresAt=Math.min(binding.expiresAt,now()+10000);
   if(expiresAt<=now())return false;
   const record={channelDigest,sessionDigest:binding.sessionDigest,id:binding.id,revision:binding.revision,keyDigest:binding.keyDigest,expiresAt};
   if(!await allowed(record)||expiresAt<=now())return false;
   return await store.insertOnce(record,now())===true;
  }catch{return false;}
 }
 async function authorizeClaim(channelDigest){
  if(!ready()||!hex(channelDigest))return false;
  try{
   const record=await store.takeOnce(channelDigest,now());
   if(!validBinding(record)||record.channelDigest!==channelDigest||record.expiresAt<=now())return false;
   return await allowed(record)&&record.expiresAt>now();
  }catch{return false;}
 }
 return {register,authorizeClaim};
}
// Glue for the existing request-scoped delivery hook. A failed send leaves
// only a short-lived record; no retry with the same channel is authorized.
export function createMetaChannelDelivery({registry,transport,sendEnvelope}={}){
 return async context=>async document=>{
  if(typeof registry?.register!=='function'||typeof transport?.seal!=='function'||typeof sendEnvelope!=='function')return false;
  if(await registry.register(context)!==true)return false;
  const envelope=transport.seal(document,context.channelDigest);
  return !!envelope&&await sendEnvelope(envelope)===true;
 };
}
