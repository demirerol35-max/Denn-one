import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createMetaPrivateTransport} from '../community/server/meta-private-transport.mjs';
import {createMetaEmbedDocument} from '../community/server/meta-embed-document.mjs';
import {videoConsentKey} from '../community/video-player.mjs';
const proof='a'.repeat(43),other='b'.repeat(43),digest=p=>createHash('sha256').update(p).digest('hex');
const post={id:'fixture',revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl:'https://www.facebook.com/reel/123456789'};
const doc=createMetaEmbedDocument(post,{enabled:true,online:true,consentKey:videoConsentKey(post),availability:{state:'embed-available',provider:'facebook',sourceUrl:post.videoUrl},appOrigin:'https://noor.example',embedOrigin:'https://isolated.example.net'});
function fixture(overrides={}){
 let time=100000,checks=0,allowed=true;
 const records=new Map();
 const store={async insertOnce(r){if(records.has(r.channelDigest))return false;records.set(r.channelDigest,r);return true;},async takeOnce(key,now){const r=records.get(key);if(!r||r.used||r.expiresAt<=now)return null;records.set(key,{...r,used:true});return r;}};
 const transport=createMetaPrivateTransport({enabled:true,secret:Buffer.alloc(32,7),store,authorizeClaim:async()=>{checks++;return allowed;},now:()=>time,...overrides});
 return {transport,records,advance:ms=>time+=ms,checks:()=>checks,revoke:()=>{allowed=false;}};
}
test('signed handoff uses only reader digest and expires after ten seconds',async()=>{
 const f=fixture(),envelope=f.transport.seal(doc,digest(proof));
 assert.ok(envelope);assert.equal(JSON.stringify(envelope).includes(proof),false);
 assert.equal(JSON.parse(envelope.payload).expiresAt,110000);
 assert.equal(await f.transport.accept(envelope),true);
 assert.equal(await f.transport.claim(other),null);
 assert.equal(f.checks(),0);
 assert.deepEqual(await f.transport.claim(proof),doc);
 assert.equal(await f.transport.claim(proof),null);
 assert.equal(await f.transport.accept(envelope),false);
});
test('tampering, different signer, malformed payload and expiry reject',async()=>{
 const f=fixture(),envelope=f.transport.seal(doc,digest(proof));
 assert.equal(await f.transport.accept({...envelope,payload:envelope.payload.replace('Facebook','Changed')}),false);
 assert.equal(await f.transport.accept({...envelope,signature:'0'.repeat(64)}),false);
 assert.equal(await fixture({secret:Buffer.alloc(32,8)}).transport.accept(envelope),false);
 assert.equal(await f.transport.accept({payload:'x'.repeat(16385),signature:envelope.signature}),false);
 f.advance(10000);assert.equal(await f.transport.accept(envelope),false);
 assert.equal(f.records.size,0);
});
test('exactly one concurrent claim wins and consent is checked before release',async()=>{
 const f=fixture();assert.equal(await f.transport.accept(f.transport.seal(doc,digest(proof))),true);
 const results=await Promise.all(Array.from({length:8},()=>f.transport.claim(proof)));
 assert.equal(results.filter(Boolean).length,1);assert.equal(f.checks(),1);
 const g=fixture();assert.equal(await g.transport.accept(g.transport.seal(doc,digest(proof))),true);
 g.revoke();assert.equal(await g.transport.claim(proof),null);assert.equal(await g.transport.claim(proof),null);
});
test('no delivery after claim expiry or expiry during authorization',async()=>{
 const f=fixture();await f.transport.accept(f.transport.seal(doc,digest(proof)));f.advance(10000);
 assert.equal(await f.transport.claim(proof),null);
 let release;const g=fixture({authorizeClaim:()=>new Promise(r=>release=r)});
 await g.transport.accept(g.transport.seal(doc,digest(proof)));
 const pending=g.transport.claim(proof);while(!release)await Promise.resolve();
 g.advance(10000);release(true);assert.equal(await pending,null);
});
test('disabled, missing secret, unsafe headers and missing authorization fail closed',async()=>{
 for(const patch of [{enabled:false},{secret:undefined},{secret:Buffer.alloc(16)}])assert.equal(fixture(patch).transport.seal(doc,digest(proof)),null);
 const f=fixture();
 assert.equal(f.transport.seal({...doc,headers:{...doc.headers,'Set-Cookie':'bad'}},digest(proof)),null);
 assert.equal(f.transport.seal({...doc,headers:{...doc.headers,'Cache-Control':'public'}},digest(proof)),null);
 assert.equal(f.transport.seal(doc,proof),null);
 const g=fixture({authorizeClaim:undefined});await g.transport.accept(g.transport.seal(doc,digest(proof)));assert.equal(await g.transport.claim(proof),null);
});
