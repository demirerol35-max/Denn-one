// Production candidate: detached frame only. Caller must revalidate the
// approved visible revision with the server, require an actual user action,
// configure a dedicated frame-src CSP, and remove on navigation/revocation.
// Never import this into the disconnected demo. No Meta HTML is accepted.
import {videoPlaybackPlan} from './video-player.mjs';
export function createOfficialVideoFrame(post,options,{documentRef=globalThis.document,title}={}){
 const plan=videoPlaybackPlan(post,options);
 if(plan.state!=='player'||!documentRef||typeof title!=='string'||!title.trim())return null;
 const frame=documentRef.createElement('iframe');
 frame.title=title.trim();
 frame.referrerPolicy=plan.referrerPolicy;
 frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
 frame.setAttribute('allow','encrypted-media; fullscreen');
 frame.setAttribute('allowfullscreen','');
 frame.setAttribute('loading','lazy');
 frame.className=plan.provider==='tiktok'?'official-video-frame vertical':'official-video-frame';
 // No autoplay permission, popups, forms, top navigation or arbitrary src.
 frame.src=plan.src;
 return frame;
}
