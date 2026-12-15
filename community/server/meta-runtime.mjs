// Composition of the existing Meta components, not an installed server.
// All network adapters must use private HTTPS with verified peer identity
// (e.g. mTLS); verifyPeer receives trusted server context, never a header flag.
// No provider credentials or default network access are supplied.
import {createMetaRenderGrantService} from './meta-render-grants.mjs';
import {createMetaChannelRegistry,createMetaChannelDelivery} from './meta-channel-registry.mjs';
import {createMetaPrivateTransport} from './meta-private-transport.mjs';
import {createPrivateMetaRenderRoutes} from './meta-render-route.mjs';
import {createMetaReaderRoute} from './meta-reader-route.mjs';
import {createPostgresMetaRenderStore} from './meta-render-store.mjs';
import {createPostgresMetaChannelStore} from './meta-channel-store.mjs';
import {createPostgresMetaHandoffStore} from './meta-handoff-store.mjs';
const origin=v=>{try{const u=new URL(v);return u.protocol==='https:'&&u.origin===v?v:null;}catch{return null;}};
const callable=(...v)=>v.every(f=>typeof f==='function');
const hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const empty=status=>new Response(null,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
const disabled=async()=>empty(503);
function configuration(c){
 const hosts=[c.appOrigin,c.embedOrigin,c.appPrivateOrigin,c.rendererPrivateOrigin];
 return c.enabled===true&&c.isolatedSiteConfirmed===true&&hosts.every(origin)&&new Set(hosts.map(v=>new URL(v).hostname)).size===4&&Buffer.isBuffer(c.secret)&&c.secret.length===32;
}
function exact(request,expected,path){
 try{const u=new URL(request.url);return u.origin===expected&&u.pathname===path&&!u.search&&!u.hash;}catch{return false;}
}
async function boundedJSON(request,limit){
 const declared=request.headers.get('content-length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>limit))return null;
 const reader=request.body?.getReader();if(!reader)return null;
 let count=0,text='';const decoder=new TextDecoder('utf-8',{fatal:true});
 try{for(;;){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>limit){await reader.cancel();return null;}text+=decoder.decode(value,{stream:true});}return JSON.parse(text+decoder.decode());}finally{reader.releaseLock();}
}
function internalRoute({host,path,peer,verifyPeer,allowInternal,limit,handle}){
 return async(request,context)=>{
  try{
   if(!exact(request,host,path))return empty(404);
   if(request.method!=='POST'||request.headers.has('cookie')||request.headers.has('authorization')||request.headers.has('origin')||!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return empty(403);
   if(await verifyPeer(context,peer)!==true||await allowInternal(context,path)!==true)return empty(403);
   const body=await boundedJSON(request,limit);
   return empty(await handle(body)===true?204:403);
  }catch{return empty(503);}
 };
}
function privatePost(fetchPeer,host,path,body){
 return fetchPeer(host+path,{method:'POST',redirect:'error',cache:'no-store',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(3000)}).then(r=>r?.status===204&&r.redirected!==true);
}
export function createMetaAppRuntime(c={}){
 if(!configuration(c)||!callable(c.grantQuery,c.channelQuery,c.authenticate,c.authorizePost,c.authorizeChannel,c.resolveMeta,c.allowPublic,c.allowInternal,c.verifyPeer,c.fetchPeer))return {enabled:false,publicRoute:disabled,privateRoute:disabled};
 const registry=createMetaChannelRegistry({enabled:true,store:createPostgresMetaChannelStore({query:c.channelQuery}),authorize:c.authorizeChannel,now:c.now});
 const sender=createMetaPrivateTransport({enabled:true,secret:c.secret,now:c.now});
 const service=createMetaRenderGrantService({enabled:true,store:createPostgresMetaRenderStore({query:c.grantQuery}),authorize:c.authorizePost,resolveMeta:c.resolveMeta,appOrigin:c.appOrigin,embedOrigin:c.embedOrigin,now:c.now});
 const routes=createPrivateMetaRenderRoutes({enabled:true,origin:c.appOrigin,authenticate:c.authenticate,allowRequest:c.allowPublic,service,createPrivateDelivery:createMetaChannelDelivery({registry,transport:sender,sendEnvelope:e=>privatePost(c.fetchPeer,c.rendererPrivateOrigin,'/internal/meta/handoff',e)})});
 const publicRoute=async request=>{
  if(exact(request,c.appOrigin,'/api/community/meta-render/issue'))return routes.issue(request);
  if(exact(request,c.appOrigin,'/api/community/meta-render/exchange'))return routes.exchange(request);
  return empty(404);
 };
 const privateRoute=internalRoute({host:c.appPrivateOrigin,path:'/internal/meta/claim',peer:'renderer',verifyPeer:c.verifyPeer,allowInternal:c.allowInternal,limit:256,handle:body=>body&&Object.keys(body).length===1&&hex(body.channelDigest)?registry.authorizeClaim(body.channelDigest):false});
 return {enabled:true,publicRoute,privateRoute};
}
export function createMetaRendererRuntime(c={}){
 if(!configuration(c)||!callable(c.handoffQuery,c.allowReader,c.allowInternal,c.verifyPeer,c.fetchPeer))return {enabled:false,publicRoute:disabled,privateRoute:disabled};
 const receiver=createMetaPrivateTransport({enabled:true,secret:c.secret,store:createPostgresMetaHandoffStore({query:c.handoffQuery}),authorizeClaim:d=>privatePost(c.fetchPeer,c.appPrivateOrigin,'/internal/meta/claim',{channelDigest:d}),now:c.now});
 const publicRoute=createMetaReaderRoute({enabled:true,appOrigin:c.appOrigin,embedOrigin:c.embedOrigin,transport:receiver,allowRequest:c.allowReader});
 const privateRoute=internalRoute({host:c.rendererPrivateOrigin,path:'/internal/meta/handoff',peer:'app',verifyPeer:c.verifyPeer,allowInternal:c.allowInternal,limit:32768,handle:body=>body&&Object.keys(body).length===2?receiver.accept(body):false});
 return {enabled:true,publicRoute,privateRoute};
}
