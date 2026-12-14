// Pure playback plan. No DOM, fetch, storage, navigation or third-party HTML.
// The trusted feed must verify visibility/revision on the server before calling.
// Consent is ephemeral and scoped to the exact post revision and canonical link.
import {parseVideoLink} from './video-link.mjs';
export const PLAYER_NAMES=Object.freeze({youtube:'YouTube',tiktok:'TikTok',facebook:'Facebook',instagram:'Instagram'});
function approved(post){
 if(!post||typeof post!=='object'||typeof post.id!=='string'||!post.id||!Number.isSafeInteger(post.revision)||post.revision<1||post.status!=='approved'||post.videoReviewedRevision!==post.revision||post.visible!==true)return null;
 const parsed=parseVideoLink(post.videoUrl);
 return parsed.ok&&parsed.value.url===post.videoUrl?parsed.value:null;
}
export function videoConsentKey(post){
 const video=approved(post);
 return video?JSON.stringify([post.id,post.revision,video.url]):null;
}
export function videoPlaybackPlan(post,{online=false,consentKey=null,enabled=false}={}){
 const video=approved(post);
 if(!video)return {state:'unavailable'};
 const provider=video.provider;
 if(enabled!==true)return {state:'disabled',provider};
 if(online!==true)return {state:'offline',provider};
 const key=videoConsentKey(post);
 if(consentKey!==key)return {state:'consent-required',provider,consentKey:key};
 // URLs are constructed exclusively from the validated ID, not user HTML.
 if(provider==='youtube')return {state:'player',provider,src:'https://www.youtube-nocookie.com/embed/'+video.id+'?autoplay=0&playsinline=1',sourceUrl:video.url,aspectRatio:'16:9',referrerPolicy:'strict-origin-when-cross-origin',autoplay:false};
 if(provider==='tiktok')return {state:'player',provider,src:'https://www.tiktok.com/player/v1/'+video.id+'?autoplay=0',sourceUrl:video.url,aspectRatio:'9:16',referrerPolicy:'strict-origin-when-cross-origin',autoplay:false};
 // Meta's official oEmbed response requires a separately reviewed server adapter.
 // Never interpolate returned HTML, invent an embed URL, or silently open a link.
 return {state:'provider-resolution-required',provider,sourceUrl:video.url,autoplay:false};
}
