import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {videoConsentKey} from '../community/video-player.mjs';
import {createMetaChannelRegistry,createMetaChannelDelivery} from '../community/server/meta-channel-registry.mjs';
const hash=v=>createHash('sha256').update(v).digest('hex');
const post={id:'fixture',revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl:'https://www.facebook.com/reel/123456789'};
const sessionId='verified-session',channelDigest=hash('fixture-reader-proof');
const binding={sessionDigest:hash(sessionId),id:post.id,revision:1,keyDigest:hash(videoConsentKey(post)),expiresAt:130000};
const context={sessionId,channelDigest,binding};
function fixture(options={}){
 let time=100000,current={eligible:true,rulesAccepted:true,consent:true,post},checks=0;
 const records=new Map();
 const store={async insertOnce(r){if(records.has(r.channelDigest))return false;records.set(r.channelDigest,r);return true;},async takeOnce(k,t){const r=records.get(k);if(!r||r.used||r.expiresAt<=t)return null;records.set(k,{...r,used:true});return r;}};
 const registry=createMetaChannelRegistry({enabled:true,store,now:()=>time,authorize:async()=>{checks++;return current;},...options});
 return {registry,records,advance:ms=>time+=ms,change:patch=>{current={...current,...patch};},checks:()=>checks};
}
test('channel registration derives session binding from consumed grant and caps lifetime',async()=>{
 const f=fixture();
 assert.equal(await f.registry.register({...context,sessionId:'different-session'}),false);
 assert.equal(await f.registry.register({...context,channelDigest:'raw-proof'}),false);
 assert.equal(f.checks(),0);
 assert.equal(await f.registry.register(context),true);
 assert.equal(await f.registry.register(context),false);
 const r=f.records.get(channelDigest);
 assert.equal(r.expiresAt,110000);
 assert.equal(JSON.stringify(r).includes(sessionId),false);
 assert.equal(JSON.stringify(r).includes(post.videoUrl),false);
 const g=fixture();assert.equal(await g.registry.register({...context,binding:{...binding,expiresAt:103000}}),true);
 assert.equal(g.records.get(channelDigest).expiresAt,103000);
});
test('revocation, revision, URL, visibility and eligibility are checked at claim time',async()=>{
 for(const patch of [{consent:false},{eligible:false},{rulesAccepted:false},{post:{...post,revision:2}},{post:{...post,videoUrl:'https://www.facebook.com/reel/987654321'}},{post:{...post,visible:false}},{post:null}]){
  const f=fixture();assert.equal(await f.registry.register(context),true);f.change(patch);
  assert.equal(await f.registry.authorizeClaim(channelDigest),false);
  assert.equal(await f.registry.authorizeClaim(channelDigest),false);
 }
});
test('one claim wins, wrong channel cannot consume the correct record',async()=>{
 const f=fixture();await f.registry.register(context);
 assert.equal(await f.registry.authorizeClaim(hash('different')),false);
 const results=await Promise.all(Array.from({length:8},()=>f.registry.authorizeClaim(channelDigest)));
 assert.equal(results.filter(Boolean).length,1);
});
test('expired channels, disabled dependencies and authorization errors fail closed',async()=>{
 const f=fixture();await f.registry.register(context);f.advance(10000);assert.equal(await f.registry.authorizeClaim(channelDigest),false);
 for(const patch of [{enabled:false},{store:undefined},{authorize:undefined},{authorize:async()=>{throw Error('offline');}}]){
  const g=fixture(patch);assert.equal(await g.registry.register(context),false);assert.equal(await g.registry.authorizeClaim(channelDigest),false);
 }
});
test('delivery registers exact binding before signing and never sends session metadata',async()=>{
 const f=fixture(),calls=[];
 const delivery=createMetaChannelDelivery({registry:f.registry,transport:{seal:(document,digest)=>{calls.push(['seal',document,digest]);return {payload:'signed-document',signature:'fixture'};}},sendEnvelope:async envelope=>{calls.push(['send',envelope]);return true;}});
 const doc={body:'fixture'};
 assert.equal(await (await delivery({...context,sessionId:'wrong'}))(doc),false);
 assert.deepEqual(calls,[]);
 assert.equal(await (await delivery(context))(doc),true);
 assert.deepEqual(calls,[['seal',doc,channelDigest],['send',{payload:'signed-document',signature:'fixture'}]]);
 assert.equal(await (await delivery(context))(doc),false);
});
