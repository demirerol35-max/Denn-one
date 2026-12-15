import test from 'node:test';
import assert from 'node:assert/strict';
import {createMetaAppRuntime,createMetaRendererRuntime} from '../community/server/meta-runtime.mjs';
import {createMetaRenderClient} from '../community/meta-render-client.mjs';
import {webcrypto,createHash} from 'node:crypto';
const hash=v=>createHash('sha256').update(v).digest('hex');
const appOrigin='https://noor.example',embedOrigin='https://isolated.example.net',appPrivateOrigin='https://private-app.example',rendererPrivateOrigin='https://private-renderer.example.net';
const post={id:'fixture',revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl:'https://www.facebook.com/reel/123456789'};
const time=100000,session='verified-session',token='test-token';
const args={id:post.id,revision:1,consent:true,language:'fr'};
function fixture(){
 const grants=new Map(),channels=new Map(),docs=new Map();
 let consent=true,app,renderer;
 const grantQuery=async(sql,p)=>{
  if(sql.includes('issue_grant')){const [digest,session_digest,post_id,revision,key_digest,expires_at_ms]=p;grants.set(digest,{digest,session_digest,post_id,revision,key_digest,expires_at_ms});return {rows:[{issued:true}]};}
  const r=grants.get(p[0]);if(!r||r.session_digest!==p[1])return {rows:[]};grants.delete(p[0]);return {rows:[r]};
 };
 const channelQuery=async(sql,p)=>{
  if(sql.includes('insert_once')){const [channel_digest,session_digest,post_id,revision,key_digest,expires_at_ms]=p;if(channels.has(channel_digest))return {rows:[{inserted:false}]};channels.set(channel_digest,{channel_digest,session_digest,post_id,revision,key_digest,expires_at_ms});return {rows:[{inserted:true}]};}
  const r=channels.get(p[0]);if(!r||r.used)return {rows:[]};channels.set(p[0],{used:true});return {rows:[r]};
 };
 const handoffQuery=async(sql,p)=>{
  if(sql.includes('insert_once')){const [channel_digest,expires_at_ms,document]=p;if(docs.has(channel_digest))return {rows:[{inserted:false}]};docs.set(channel_digest,{channel_digest,expires_at_ms,document:JSON.parse(document)});return {rows:[{inserted:true}]};}
  const r=docs.get(p[0]);if(!r||r.used)return {rows:[]};docs.set(p[0],{used:true});return {rows:[r]};
 };
 const c={enabled:true,isolatedSiteConfirmed:true,appOrigin,embedOrigin,appPrivateOrigin,rendererPrivateOrigin,secret:Buffer.alloc(32,7),now:()=>time,verifyPeer:async(ctx,peer)=>ctx?.peer===peer,allowInternal:async()=>true};
 app=createMetaAppRuntime({...c,grantQuery,channelQuery,authenticate:async t=>t===token?{sessionId:session,eligible:true,rulesAccepted:true}:null,authorizePost:async()=>consent?post:null,authorizeChannel:async r=>({eligible:r.sessionDigest===hash(session),rulesAccepted:true,consent,post}),resolveMeta:async p=>({state:'embed-available',provider:'facebook',sourceUrl:p.videoUrl}),allowPublic:async()=>true,fetchPeer:async(url,init)=>renderer.privateRoute(new Request(url,init),{peer:'app'})});
 renderer=createMetaRendererRuntime({...c,handoffQuery,allowReader:async()=>true,fetchPeer:async(url,init)=>app.privateRoute(new Request(url,init),{peer:'renderer'})});
 const client=createMetaRenderClient({enabled:true,cryptoRef:webcrypto,getAccessToken:async()=>token,fetchImpl:async(path,init)=>app.publicRoute(new Request(appOrigin+path,{...init,headers:{...init.headers,Origin:appOrigin}}))});
 return {app,renderer,client,revoke:()=>{consent=false;}};
}
const readerRequest=proof=>new Request(embedOrigin+'/community/meta-reader',{method:'POST',body:'proof='+proof,headers:{Origin:appOrigin,'Content-Type':'application/x-www-form-urlencoded','Sec-Fetch-Dest':'iframe'}});
test('complete split runtime passes through actual adapters with simulated database and authenticated peers',async()=>{
 const f=fixture();assert.equal(f.app.enabled,true);assert.equal(f.renderer.enabled,true);
 const p=await f.client(args);assert.equal(p.ok,true);
 const r=await f.renderer.publicRoute(readerRequest(p.proof));assert.equal(r.status,200);assert.match(await r.text(),/class="fb-video"/);
 assert.equal((await f.renderer.publicRoute(readerRequest(p.proof))).status,403);
});
test('revocation still enforced across the private server boundary',async()=>{
 const f=fixture(),p=await f.client(args);assert.equal(p.ok,true);f.revoke();
 assert.equal((await f.renderer.publicRoute(readerRequest(p.proof))).status,403);
});
test('private routes reject public origin, missing peer and spoofed header',async()=>{
 const f=fixture();
 const req=()=>new Request(rendererPrivateOrigin+'/internal/meta/handoff',{method:'POST',body:'{}',headers:{'Content-Type':'application/json','X-Peer':'app'}});
 assert.equal((await f.renderer.privateRoute(req(),{})).status,403);
 assert.equal((await f.renderer.privateRoute(req(),{peer:'renderer'})).status,403);
 assert.equal((await f.renderer.publicRoute(req())).status,403);
 assert.equal((await f.app.publicRoute(new Request(appOrigin+'/internal/meta/claim',{method:'POST'}))).status,404);
});
test('incomplete configuration stays disabled',async()=>{
 for(const create of [createMetaAppRuntime,createMetaRendererRuntime]){
  for(const config of [{},{enabled:true},{enabled:true,isolatedSiteConfirmed:true,appOrigin,embedOrigin,appPrivateOrigin,rendererPrivateOrigin,secret:Buffer.alloc(32)}]){
   const runtime=create(config);assert.equal(runtime.enabled,false);
   assert.equal((await runtime.publicRoute(new Request(appOrigin))).status,503);
  }
 }
});
