// Versioned release configuration, not a remote flag or a browser preference.
// No credentials here. No endpoint is enabled on GitHub Pages or by default.
import {createVideoResolutionClient} from './video-resolution-client.mjs';
import {createMetaRenderClient} from './meta-render-client.mjs';
export const COMMUNITY_VIDEO_DEPLOYMENT=Object.freeze({
 enabled:false,appOrigin:null,shortLinksReady:false,metaReady:false,
 isolatedSiteConfirmed:false,readerOrigin:null
});
function httpsOrigin(value){
 try{const u=new URL(value);return u.protocol==='https:'&&u.origin===value?u:null;}catch{return null;}
}
export function createCommunityVideoServices({config=COMMUNITY_VIDEO_DEPLOYMENT,appOrigin,sessionKey,getAccessToken,fetchImpl=globalThis.fetch,cryptoRef=globalThis.crypto}={}){
 const app=httpsOrigin(appOrigin);
 if(config?.enabled!==true||!app||config.appOrigin!==app.origin||typeof sessionKey!=='function'||typeof getAccessToken!=='function'||typeof fetchImpl!=='function')return Object.freeze({});
 const reader=httpsOrigin(config.readerOrigin);
 const guarded=(make,unavailable)=>(...args)=>{
  const owner=sessionKey(),signal=args.at(-1)?.signal;
  const current=()=>!!owner&&sessionKey()===owner&&!signal?.aborted;
  if(!current())return Promise.resolve({ok:false,code:unavailable});
  const options={enabled:true,cryptoRef,
   getAccessToken:async()=>{
    if(!current())return null;
    const token=await getAccessToken(owner);
    return current()?token:null;
   },
   fetchImpl:(path,init)=>{
    if(!current()||!['/api/community/video-resolution','/api/community/meta-render/issue','/api/community/meta-render/exchange'].includes(path))throw Error('community transport unavailable');
    return fetchImpl(path,init);
   }};
  return Promise.resolve(make(options)(...args)).then(result=>current()?result:{ok:false,code:unavailable}).catch(()=>({ok:false,code:unavailable}));
 };
 const result={};
 if(config.shortLinksReady===true)result.resolveVideoLink=guarded(createVideoResolutionClient,'video-resolution-canceled');
 if(config.metaReady===true&&config.isolatedSiteConfirmed===true&&reader&&reader.hostname!==app.hostname){
  result.metaPlayback=Object.freeze({enabled:true,readerOrigin:reader.origin,prepare:guarded(createMetaRenderClient,'render-canceled')});
 }
 return Object.freeze(result);
}
