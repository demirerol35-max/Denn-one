// Pure allowlist parser, no fetch, redirects, provider HTML or iframe creation.
// Only canonical long links and YouTube's direct ID short link are supported.
// Recognition is NOT proof that the content is public, safe or embeddable.
export const VIDEO_PROVIDERS=Object.freeze(['youtube','tiktok','facebook','instagram']);
const ytId=/^[A-Za-z0-9_-]{11}$/;
const decimalId=/^[1-9][0-9]{0,24}$/;
const igId=/^[A-Za-z0-9_-]{1,64}$/;
const fail=code=>({ok:false,code});
const pass=(provider,id,url,format)=>({ok:true,value:{provider,id,url,format}});
const exact=(host,allowed)=>allowed.includes(host);
export function parseVideoLink(input){
 if(typeof input!=='string'||input.length>2048)return fail('invalid-video-link');
 const raw=input.trim();
 // Reject parser ambiguities, encoded path characters, credentials, explicit ports,
 // control characters and whitespace. Query parameters are discarded, except IDs.
 if(!/^https:\/\/[A-Za-z0-9.-]+(?:\/|[?#]|$)/.test(raw)||/[\s\\\u0000-\u001f\u007f]/u.test(raw))return fail('invalid-video-link');
 let u;try{u=new URL(raw);}catch{return fail('invalid-video-link');}
 if(u.protocol!=='https:'||u.username||u.password||u.port)return fail('invalid-video-link');
 const authority=raw.slice(8).split(/[/?#]/,1)[0].toLowerCase();
 if(authority!==u.hostname||raw.split(/[?#]/,1)[0].includes('%')||/(?:^|\/)\.{1,2}(?:\/|[?#]|$)/.test(raw.slice(8)))return fail('invalid-video-link');
 const host=u.hostname,p=u.pathname;
 if(exact(host,['youtube.com','www.youtube.com','m.youtube.com','youtu.be'])){
   let id,format='video';
   if(host==='youtu.be'){id=p.match(/^\/([A-Za-z0-9_-]{11})\/?$/)?.[1];}
   else if(p==='/watch'){const values=u.searchParams.getAll('v');if(values.length===1)id=values[0];}
   else {const m=p.match(/^\/(shorts|live)\/([A-Za-z0-9_-]{11})\/?$/);if(m){format=m[1];id=m[2];}}
   if(!id||!ytId.test(id))return fail('invalid-video-link');
   return pass('youtube',id,format==='shorts'?'https://www.youtube.com/shorts/'+id:'https://www.youtube.com/watch?v='+id,format);
 }
 if(exact(host,['vm.tiktok.com','vt.tiktok.com','fb.watch']))return fail('video-link-needs-resolution');
 if(exact(host,['tiktok.com','www.tiktok.com','m.tiktok.com'])){
   if(/^\/t\//.test(p))return fail('video-link-needs-resolution');
   const m=p.match(/^\/@([A-Za-z0-9._]{1,64})\/video\/([1-9][0-9]{0,24})\/?$/);
   if(!m)return fail('invalid-video-link');
   return pass('tiktok',m[2],'https://www.tiktok.com/@'+m[1]+'/video/'+m[2],'video');
 }
 if(exact(host,['facebook.com','www.facebook.com','m.facebook.com'])){
   if(/^\/share\//.test(p))return fail('video-link-needs-resolution');
   const reel=p.match(/^\/reel\/([1-9][0-9]{0,24})\/?$/);
   if(reel)return pass('facebook',reel[1],'https://www.facebook.com/reel/'+reel[1],'reel');
   const video=p.match(/^\/(?:[A-Za-z0-9._-]{1,100}\/)?videos\/([1-9][0-9]{0,24})\/?$/);
   let id=video?.[1];
   if(p==='/watch'||p==='/watch/'||p==='/video.php'){const values=u.searchParams.getAll('v');if(values.length===1)id=values[0];}
   if(id&&decimalId.test(id))return pass('facebook',id,'https://www.facebook.com/watch/?v='+id,'video');
   return fail('invalid-video-link');
 }
 if(exact(host,['instagram.com','www.instagram.com','m.instagram.com'])){
   const m=p.match(/^\/(reel|p|tv)\/([A-Za-z0-9_-]{1,64})\/?$/);
   if(!m||!igId.test(m[2]))return fail('invalid-video-link');
   return pass('instagram',m[2],'https://www.instagram.com/'+m[1]+'/'+m[2]+'/',m[1]==='reel'?'reel':m[1]==='p'?'post':'video');
 }
 return fail('unsupported-video-provider');
}
// Derive a descriptor from a canonical source URL, never trust submitted provider,
// player URL, ID or HTML. No remote resource is requested by this operation.
export function videoAttachment(input){
 if(input===undefined||input===null||input==='')return {ok:true,value:null};
 return parseVideoLink(input);
}
