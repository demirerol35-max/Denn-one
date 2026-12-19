import test from 'node:test';
import assert from 'node:assert/strict';
import {MODEL_RESOURCES,RUNTIME_CACHE,RUNTIME_RESOURCES,PREPARATION_BYTES,checkTilawaResources} from '../recitation-model-prep.mjs';

const baseURL='https://example.test/noor/vision.html';
const targets=[
 ...MODEL_RESOURCES.map(resource=>({resource,target:'https://tilawa.models/'+resource.key,cacheName:'tilawa-models'})),
 ...RUNTIME_RESOURCES.map(resource=>({resource,target:new URL(resource.path,baseURL).href,cacheName:RUNTIME_CACHE}))
];
const fakeDigest={subtle:{digest:async(_,bytes)=>{
 const resource=targets.find(t=>t.resource.bytes===bytes.byteLength)?.resource;
 return Uint8Array.from((resource?.sha256||'00'.repeat(32)).match(/../g),v=>parseInt(v,16)).buffer;
}}};
test('offline cache check inspects only five exact pinned cache keys, without creating or changing caches',async()=>{
 const matches=[],progress=[];
 const cacheStorage={match:async(target,{cacheName})=>{
  matches.push({target,cacheName});const entry=targets.find(t=>t.target===target&&t.cacheName===cacheName);
  return new Response(new Uint8Array(entry.resource.bytes));
 },open:async()=>assert.fail('must not open/create caches'),delete:async()=>assert.fail('must not delete caches')};
 const result=await checkTilawaResources({baseURL,cacheStorage,cryptoRef:fakeDigest,onProgress:(done,total)=>progress.push([done,total])});
 assert.deepEqual(result,{total:5,verified:5,missing:0,invalid:0,bytes:PREPARATION_BYTES});
 assert.deepEqual(matches,targets.map(({target,cacheName})=>({target,cacheName})));
 assert.deepEqual(progress,[[1,5],[2,5],[3,5],[4,5],[5,5]]);
});
test('cache audit distinguishes missing resources, wrong length, unreadable response and digest mismatch',async()=>{
 const cacheStorage={match:async target=>{
  const i=targets.findIndex(t=>t.target===target);
  if(i===0)return undefined;
  if(i===1)return new Response(new Uint8Array(2));
  if(i===2)return new Response(new Uint8Array(1),{status:404});
  return new Response(new Uint8Array(targets[i].resource.bytes));
 }};
 const cryptoRef={subtle:{digest:async(_,bytes)=>bytes.byteLength===targets[3].resource.bytes?new Uint8Array(32).buffer:fakeDigest.subtle.digest(_,bytes)}};
 const r=await checkTilawaResources({baseURL,cacheStorage,cryptoRef});
 assert.deepEqual(r,{total:5,verified:1,missing:1,invalid:3,bytes:targets[4].resource.bytes});
});
test('an empty cache stays untouched and unsupported storage never attempts a network request',async()=>{
 let count=0;
 const r=await checkTilawaResources({baseURL,cacheStorage:{match:async()=>{count++;}},cryptoRef:fakeDigest});
 assert.deepEqual(r,{total:5,verified:0,missing:5,invalid:0,bytes:0});
 assert.equal(count,5);
 await assert.rejects(checkTilawaResources({baseURL,cacheStorage:{},cryptoRef:fakeDigest}),/storage/);
 await assert.rejects(checkTilawaResources({baseURL,cacheStorage:{match:async()=>{throw Error('unavailable')}},cryptoRef:fakeDigest}),/unavailable/);
});
test('cancelled cache audit terminates a stalled cache lookup and reports no stale progress',async()=>{
 const controller=new AbortController(),entered=Promise.withResolvers();let progress=0,matches=0;
 const pending=checkTilawaResources({baseURL,signal:controller.signal,cacheStorage:{match:async()=>{matches++;entered.resolve();return new Promise(()=>{});}},cryptoRef:fakeDigest,onProgress:()=>{progress++;}});
 await entered.promise;controller.abort();
 await assert.rejects(pending,{name:'AbortError'});
 assert.equal(matches,1);assert.equal(progress,0);
 await assert.rejects(checkTilawaResources({baseURL,signal:controller.signal,cacheStorage:{match:async()=>assert.fail()},cryptoRef:fakeDigest}),{name:'AbortError'});
});
test('cancelled verification cannot report a successfully checked resource',async()=>{
 const controller=new AbortController(),entered=Promise.withResolvers();let progress=0;
 const pending=checkTilawaResources({baseURL,signal:controller.signal,cacheStorage:{match:async()=>new Response(new Uint8Array(targets[0].resource.bytes))},cryptoRef:{subtle:{digest:async()=>{entered.resolve();return new Promise(()=>{});}}},onProgress:()=>{progress++;}});
 await entered.promise;controller.abort();
 await assert.rejects(pending,{name:'AbortError'});assert.equal(progress,0);
});
