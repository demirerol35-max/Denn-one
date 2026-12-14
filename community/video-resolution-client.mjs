// Client transport for the private pilot, never enabled by default.
// No tokens in URLs or storage. The existing session manager supplies a
// short-lived bearer at request time. Only a fixed same-origin route is used.
import {parseVideoLink} from './video-link.mjs';
const fail=code=>({ok:false,code});
export function createVideoResolutionClient({enabled=false,getAccessToken,fetchImpl=globalThis.fetch}={}){
 return async function resolve(url,{consent=false,signal}={}){
  if(enabled!==true||consent!==true||typeof getAccessToken!=='function'||typeof fetchImpl!=='function')return fail('video-resolution-disabled');
  const parsed=parseVideoLink(url);
  if(parsed.ok)return parsed;
  if(parsed.code!=='video-link-needs-resolution')return parsed;
  try{
   if(signal?.aborted)return fail('video-resolution-canceled');
   const token=await getAccessToken();
   if(typeof token!=='string'||token.length>8192||!/^[A-Za-z0-9._~-]+$/.test(token))return fail('authentication-required');
   if(signal?.aborted)return fail('video-resolution-canceled');
   const response=await fetchImpl('/api/community/video-resolution',{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
    headers:{'Content-Type':'application/json','Authorization':'Bearer '+token,'Accept':'application/json'},
    body:JSON.stringify({url,consent:true}),signal});
   if(signal?.aborted)return fail('video-resolution-canceled');
   if(response.status===429)return fail('video-resolution-rate-limited');
   if(response.status===401||response.status===403)return fail('community-access-denied');
   if(!response.ok||response.redirected)return fail('video-resolution-failed');
   if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||''))return fail('video-resolution-failed');
   const reader=response.body?.getReader();
   if(!reader)return fail('video-resolution-failed');
   let size=0,text='';const decoder=new TextDecoder('utf-8',{fatal:true});
   try{
    for(;;){
     const {done,value}=await reader.read();if(done)break;
     size+=value.byteLength;
     if(size>8192){await reader.cancel();return fail('video-resolution-failed');}
     text+=decoder.decode(value,{stream:true});
    }
    text+=decoder.decode();
   }finally{reader.releaseLock();}
   const data=JSON.parse(text),canonical=parseVideoLink(data?.value?.url);
   if(signal?.aborted)return fail('video-resolution-canceled');
   if(data?.ok!==true||!canonical.ok||canonical.value.url!==data.value.url)return fail('video-resolution-failed');
   const expected=/^https:\/\/(?:vm\.tiktok\.com|vt\.tiktok\.com|(?:www\.|m\.)?tiktok\.com)\//i.test(url.trim())?'tiktok':'facebook';
   return canonical.value.provider===expected?canonical:fail('video-resolution-failed');
  }catch{return fail(signal?.aborted?'video-resolution-canceled':'video-resolution-failed');}
 };
}
