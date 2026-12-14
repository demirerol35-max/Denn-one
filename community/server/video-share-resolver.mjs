// Server-only, disabled by default. No automatic redirect following or body reads.
// A trusted endpoint must authenticate, enforce quotas and obtain the submitter's
// explicit permission before enabling this adapter. Never expose a general proxy.
import {Resolver} from 'node:dns/promises';
import {request} from 'node:https';
import {isIP} from 'node:net';
import {parseVideoLink} from '../video-link.mjs';
const fail=code=>({ok:false,code});
const redirectStatus=new Set([301,302,303,307,308]);
const shortTik=new Set(['vm.tiktok.com','vt.tiktok.com']);
const tik=new Set(['tiktok.com','www.tiktok.com','m.tiktok.com']);
const fb=new Set(['facebook.com','www.facebook.com','m.facebook.com']);
function shortTarget(raw){
 if(typeof raw!=='string'||raw.length>2048)return null;
 const match=raw.match(/^https:\/\/([A-Za-z0-9.-]+)(\/[A-Za-z0-9_/-]+)(?:[?#][^\s\\\x00-\x1f\x7f]*)?$/);
 if(!match)return null;
 const host=match[1].toLowerCase(),path=match[2];
 let provider;
 if((shortTik.has(host)&&/^\/[A-Za-z0-9_-]{1,128}\/?$/.test(path))||(tik.has(host)&&/^\/t\/[A-Za-z0-9_-]{1,128}\/?$/.test(path)))provider='tiktok';
 if((host==='fb.watch'&&/^\/[A-Za-z0-9_-]{1,128}\/?$/.test(path))||(fb.has(host)&&/^\/share\/(?:[rv]\/)?[A-Za-z0-9_-]{1,128}\/?$/.test(path)))provider='facebook';
 // Only the share token in the path is transmitted; drop tracking and fragments.
 return provider?{provider,url:'https://'+host+path,host}:null;
}
// Conservative IPv4-only policy. Reject private, loopback, link-local, CGNAT,
// multicast, reserved, benchmarking, documentation and protocol-assignment ranges.
// IPv6-only providers fail closed until an independently reviewed IPv6 policy exists.
export function isPublicVideoIPv4(address){
 if(isIP(address)!==4)return false;
 const [a,b,c]=address.split('.').map(Number);
 return !(a===0||a===10||a===127||a>=224||
 (a===100&&b>=64&&b<=127)||(a===169&&b===254)||
 (a===172&&b>=16&&b<=31)||(a===192&&(b===168||b===0||b===88&&c===99))||
 (a===198&&(b===18||b===19||b===51&&c===100))||
 (a===203&&b===0&&c===113));
}
async function resolvePublic(host){
 const resolver=new Resolver({timeout:1500,tries:1});
 return resolver.resolve4(host);
}
// Pin DNS results to the actual TLS connection, preserving the original hostname
// for certificate verification. No proxy, cookies, credentials, referer or body.
async function redirectHeaders(target,address,signal){
 return new Promise((resolve,reject)=>{
  const req=request(target.url,{method:'GET',agent:false,family:4,autoSelectFamily:false,
   lookup:(_hostname,options,callback)=>options?.all?callback(null,[{address,family:4}]):callback(null,address,4),
   servername:target.host,rejectUnauthorized:true,maxHeaderSize:8192,signal,
   headers:{Accept:'*/*','User-Agent':'Noor-Al-Imene-LinkResolver/1.0'}},res=>{
    const location=res.headers.location,status=res.statusCode;
    resolve({status,location});res.destroy();
   });
  req.on('error',reject);req.end();
 });
}
function bounded(promise,signal){
 return new Promise((resolve,reject)=>{
  if(signal.aborted){reject(signal.reason);return;}
  const abort=()=>reject(signal.reason);
  signal.addEventListener('abort',abort,{once:true});
  Promise.resolve(promise).then(resolve,reject).finally(()=>signal.removeEventListener('abort',abort));
 });
}
export async function resolveVideoShareLink(raw,{enabled=false,authorized=false,consent=false,resolveDNS=resolvePublic,readRedirect=redirectHeaders}={}){
 const parsed=parseVideoLink(raw);
 if(parsed.ok)return parsed; // No remote access for canonical/direct URLs.
 if(parsed.code!=='video-link-needs-resolution')return parsed;
 if(enabled!==true||authorized!==true||consent!==true)return fail('video-resolution-disabled');
 let target=shortTarget(raw.trim());
 if(!target)return fail('invalid-video-link');
 const provider=target.provider,seen=new Set(),signal=AbortSignal.timeout(6000);
 try{
  for(let hop=0;hop<3;hop++){
   if(seen.has(target.url))return fail('video-resolution-failed');
   seen.add(target.url);
   const addresses=await bounded(resolveDNS(target.host),signal);
   if(!Array.isArray(addresses)||addresses.length<1||addresses.length>32||!addresses.every(isPublicVideoIPv4))return fail('video-resolution-failed');
   const reply=await bounded(readRedirect(target,addresses[0],signal),signal);
   if(!redirectStatus.has(reply?.status)||typeof reply.location!=='string'||reply.location.length>2048)return fail('video-resolution-failed');
   // Accept absolute HTTPS or single-slash relative paths only. Never resolve
   // arbitrary hosts, downgrade, credentials, encoded paths or scheme-relative URLs.
   const location=reply.location.startsWith('/')&&!reply.location.startsWith('//')?'https://'+target.host+reply.location:reply.location;
   const direct=parseVideoLink(location);
   if(direct.ok)return direct.value.provider===provider?direct:fail('video-resolution-failed');
   if(direct.code!=='video-link-needs-resolution')return fail('video-resolution-failed');
   const next=shortTarget(location);
   if(!next||next.provider!==provider)return fail('video-resolution-failed');
   target=next;
  }
 }catch{return fail('video-resolution-failed');}
 return fail('video-resolution-failed');
}
