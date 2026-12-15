// Private playback lifecycle; no network or activation by default.
// The feed supplies trusted metadata and a caller-bound authorization query.
// Only an explicit user gesture may call open(). Close on logout/navigation,
// offline, visibility changes, block/removal events, or revision replacement.
import {videoConsentKey,videoPlaybackPlan,PLAYER_NAMES} from './video-player.mjs';
import {createOfficialVideoFrame} from './video-frame.mjs';
import {mountMetaReader} from './meta-reader-frame.mjs';
import {parseVideoLink} from './video-link.mjs';
const providers=new Set(Object.keys(PLAYER_NAMES));
function metadata(value){
 if(!value||typeof value.id!=='string'||!value.id||!Number.isSafeInteger(value.revision)||value.revision<1||!providers.has(value.provider))return null;
 return {id:value.id,revision:value.revision,provider:value.provider};
}
export function createVideoMountController({container,enabled=false,authorize,resolveMeta,prepareMeta,metaReaderOrigin,appOrigin,documentRef=globalThis.document,onChange=()=>{}}={}){
 let generation=0,active=null,selected=null,record=null,opened=false;
 let state={phase:'closed'};
 const publish=next=>{state=next;onChange({...next});return {...next};};
 function clear(){
  generation++;active?.abort();active=null;record=null;opened=false;
  container?.replaceChildren();
 }
 function close(){clear();return publish({phase:'closed'});}
 function setPost(post){close();selected=metadata(post);return {...state};}
 async function open({consent=false,online=false,title,language='fr'}={}){
  clear();
  if(enabled!==true||!container||!selected||typeof authorize!=='function')return publish({phase:'disabled'});
  if(consent!==true)return publish({phase:'consent-required'});
  if(online!==true)return publish({phase:'offline'});
  if(typeof title!=='string'||!title.trim())return publish({phase:'unavailable'});
  const ticket=generation,expected={...selected},abort=new AbortController();active=abort;
  const current=()=>ticket===generation&&!abort.signal.aborted;
  publish({phase:'checking',provider:expected.provider});
  try{
   // The authorized response must correspond to this exact selected revision.
   const response=await authorize({id:expected.id,revision:expected.revision,signal:abort.signal});
   if(!current())return {...state};
   const parsed=parseVideoLink(response?.videoUrl);
   if(response?.id!==expected.id||response?.revision!==expected.revision||!parsed.ok||parsed.value.provider!==expected.provider||!videoConsentKey(response)){
    clear();return publish({phase:'unavailable'});
   }
   record={id:response.id,revision:response.revision,status:response.status,videoReviewedRevision:response.videoReviewedRevision,visible:response.visible,videoUrl:response.videoUrl};
   const options={enabled:true,online:true,consentKey:videoConsentKey(record)};
   const plan=videoPlaybackPlan(record,options);
   if(plan.state==='player'){
    const frame=createOfficialVideoFrame(record,options,{documentRef,title});
    if(!frame||!current()){if(current()){clear();return publish({phase:'unavailable'});}return {...state};}
    container.replaceChildren(frame);opened=true;active=null;
    // Mounting is not proof of playback. Cross-origin failures cannot be
    // reliably detected from iframe load events.
    return publish({phase:'mounted',provider:plan.provider});
   }
   if(plan.state==='provider-resolution-required'){
    if(typeof prepareMeta==='function'&&metaReaderOrigin&&appOrigin){
     const result=await prepareMeta({id:expected.id,revision:expected.revision,consent:true,language,signal:abort.signal});
     if(!current())return {...state};
     if(result?.ok!==true){clear();return publish({phase:result?.code==='rate-limited'?'rate-limited':'unavailable',provider:plan.provider});}
     if(!mountMetaReader({container,documentRef,appOrigin,embedOrigin:metaReaderOrigin,proof:result.proof,title,signal:abort.signal})){
      clear();return publish({phase:'unavailable',provider:plan.provider});
     }
     opened=true;active=null;
     // POST submission is not evidence that the remote player actually loaded.
     return publish({phase:'mounted',provider:plan.provider});
    }
    if(typeof resolveMeta!=='function'){clear();return publish({phase:'meta-pending',provider:plan.provider});}
    const result=await resolveMeta({id:expected.id,revision:expected.revision,consent:true,signal:abort.signal});
    if(!current())return {...state};
    // Do not insert Meta-supplied HTML or iframe URLs into the application.
    clear();
    return publish({phase:result?.state==='embed-available'&&result.provider===plan.provider?'meta-pending':result?.state==='rate-limited'?'rate-limited':'unavailable',provider:plan.provider});
   }
   clear();return publish({phase:'unavailable'});
  }catch{if(!current())return {...state};clear();return publish({phase:'unavailable'});}
 }
 async function revalidate(){
  if(!opened||!record||!selected)return {...state};
  const ticket=generation,prior=record;
  try{
   const next=await authorize({id:prior.id,revision:prior.revision});
   if(ticket!==generation)return {...state};
   if(videoConsentKey(next)!==videoConsentKey(prior)){clear();return publish({phase:'unavailable'});}
   return {...state};
  }catch{if(ticket===generation){clear();return publish({phase:'unavailable'});}return {...state};}
 }
 return {setPost,open,close,revalidate,getState:()=>({...state})};
}
