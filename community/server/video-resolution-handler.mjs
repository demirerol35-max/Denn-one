// Framework-neutral server handler, not a deployed HTTP route.
// bindMember must authenticate the actual request and supply a caller-bound
// reserveQuota RPC using that member's session; never a service-role identity.
// Caller must enforce request size, origin/CSRF, and additional IP abuse limits.
import {parseVideoLink} from '../video-link.mjs';
import {resolveVideoShareLink} from './video-share-resolver.mjs';
const reply=(status,code,value)=>({status,body:value?{ok:true,value}:{ok:false,code}});
export function createVideoResolutionHandler({enabled=false,bindMember,resolve=resolveVideoShareLink}={}){
 return async function handle(request){
  if(enabled!==true)return reply(503,'video-resolution-disabled');
  if(request?.method!=='POST')return reply(405,'method-not-allowed');
  const body=request.body;
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['url','consent'].includes(k))
   ||typeof body.url!=='string'||body.url.length>2048||body.consent!==true)return reply(400,'invalid-video-request');
  try{
   if(typeof bindMember!=='function')return reply(503,'video-resolution-disabled');
   const member=await bindMember(request);
   if(member?.eligible!==true||member?.rulesAccepted!==true||typeof member.reserveQuota!=='function')return reply(403,'community-access-denied');
   const parsed=parseVideoLink(body.url);
   if(parsed.ok)return reply(200,null,parsed.value);
   if(parsed.code!=='video-link-needs-resolution')return reply(400,parsed.code);
   const reserved=await member.reserveQuota();
   if(reserved===false)return reply(429,'video-resolution-rate-limited');
   if(reserved!==true)return reply(503,'video-resolution-unavailable');
   const result=await resolve(body.url,{enabled:true,authorized:true,consent:true});
   if(!result?.ok)return reply(422,'video-resolution-failed');
   const canonical=parseVideoLink(result.value?.url);
   if(!canonical.ok||canonical.value.url!==result.value.url)return reply(422,'video-resolution-failed');
   return reply(200,null,canonical.value);
  }catch{return reply(503,'video-resolution-unavailable');}
 };
}
