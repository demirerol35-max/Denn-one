// UI-independent asynchronous share-link controller. No network by default.
// The injected resolve function must call an authenticated, consent-gated route.
import {videoAttachment,parseVideoLink} from './video-link.mjs';
export function createVideoResolutionController({resolve,onChange=()=>{}}={}){
 let raw='',generation=0,active=null,state={phase:'empty',value:null};
 const publish=next=>{state=next;onChange({...next});return next;};
 const invalidate=()=>{generation++;active?.abort();active=null;};
 const classify=()=>{
  const parsed=videoAttachment(raw.trim());
  return parsed.ok?{phase:parsed.value?'ready':'empty',value:parsed.value}:
   {phase:parsed.code==='video-link-needs-resolution'?'consent-required':'invalid',value:null};
 };
 return {
  setInput(value){invalidate();raw=typeof value==='string'?value:'';return publish(classify());},
  cancel(){invalidate();return publish(classify());},
  getState(){return {...state};},
  async start(consent){
   if(consent!==true||state.phase!=='consent-required'||typeof resolve!=='function')return state;
   const source=raw.trim(),ticket=++generation,abort=new AbortController();active=abort;
   publish({phase:'loading',value:null});
   let response;try{response=await resolve(source,{consent:true,signal:abort.signal});}catch{response=null;}
   if(ticket!==generation||abort.signal.aborted)return state;
   active=null;
   const expected=/^https:\/\/(?:vm\.tiktok\.com|vt\.tiktok\.com|(?:www\.|m\.)?tiktok\.com)\//i.test(source)?'tiktok':'facebook';
   const parsed=parseVideoLink(response?.value?.url);
   if(response?.ok===true&&parsed.ok&&parsed.value.provider===expected&&parsed.value.url===response.value.url){
    raw=parsed.value.url;return publish({phase:'ready',value:parsed.value,resolved:true});
   }
   return publish({phase:response?.code==='video-resolution-rate-limited'?'rate-limited':'unavailable',value:null});
  },
  retry(){invalidate();return publish(classify());}
 };
}
