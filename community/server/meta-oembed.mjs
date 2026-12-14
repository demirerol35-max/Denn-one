// Server-only oEmbed availability adapter. Never render remote HTML here.
// Caller must obtain the post from an authorized server query, enforce per-user
// and global rate limits, and pass an explicit, current playback consent.
import {videoPlaybackPlan} from '../video-player.mjs';
const endpoints=Object.freeze({facebook:'oembed_video',instagram:'instagram_oembed'});
const maxBytes=128*1024;
async function boundedJSON(response){
 if(!response.body?.getReader)return null;
 const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let size=0,body='';
 try{
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   size+=value.byteLength;if(size>maxBytes){await reader.cancel();return null;}
   body+=decoder.decode(value,{stream:true});
  }
  body+=decoder.decode();
  return JSON.parse(body);
 }finally{reader.releaseLock();}
}
export async function resolveMetaVideo(post,{enabled=false,online=false,consentKey=null,fetchImpl=globalThis.fetch}={}){
 const plan=videoPlaybackPlan(post,{enabled,online,consentKey});
 if(plan.state!=='provider-resolution-required')return {state:plan.state};
 const provider=plan.provider,endpoint=endpoints[provider];
 if(!endpoint||typeof fetchImpl!=='function')return {state:'unavailable',provider};
 const url=new URL('https://graph.facebook.com/v27.0/'+endpoint);
 url.searchParams.set('url',plan.sourceUrl);
 url.searchParams.set('omitscript','true');
 url.searchParams.set('maxwidth','480');
 if(provider==='facebook')url.searchParams.set('useiframe','true');
 try{
  const response=await fetchImpl(url.href,{method:'GET',redirect:'error',credentials:'omit',cache:'no-store',headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000)});
  if(response.status===429)return {state:'rate-limited',provider};
  if(!response.ok||response.redirected)return {state:'unavailable',provider};
  if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||''))return {state:'unavailable',provider};
  const data=await boundedJSON(response);
  const expected=provider==='facebook'?'facebook':'instagram';
  if(!data||data.error||typeof data.provider_name!=='string'||data.provider_name.toLowerCase()!==expected
     ||!['rich','video'].includes(data.type)||typeof data.html!=='string'||!data.html.trim())return {state:'unavailable',provider};
  // This is availability metadata, not proof of video type, moderation or playback.
  // Never send provider HTML, scripts, thumbnails, or arbitrary URLs to clients.
  return {state:'embed-available',provider,sourceUrl:plan.sourceUrl,requiresIsolatedRenderer:true};
 }catch{return {state:'unavailable',provider};}
}
