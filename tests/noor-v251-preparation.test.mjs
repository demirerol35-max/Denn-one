import test from 'node:test';
import assert from 'node:assert/strict';
import {
 MODEL_RESOURCES,RUNTIME_RESOURCES,PREPARATION_BYTES,RUNTIME_CACHE,
 prepareTilawaModel,prepareTilawaRuntime,prepareTilawaResources,checkTilawaResources
} from '../recitation-v251-prep.mjs';

const baseURL='https://example.test/noor/';
const firstRuntime=RUNTIME_RESOURCES[0];
const firstModel=MODEL_RESOURCES[0];
const never=()=>new Promise(()=>{});
const forbidden=()=>{assert.fail('unexpected operation');};
const resources=[...MODEL_RESOURCES,...RUNTIME_RESOURCES];
// Synthetic bytes/digest only: this tests the preparation protocol, not the
// integrity or inference quality of the actual assets.
const cryptoRef={subtle:{digest:async (algorithm,bytes)=>{
 assert.equal(algorithm,'SHA-256');
 const resource=resources.find(r=>r.bytes===bytes.byteLength);
 assert.ok(resource);
 return Uint8Array.from(Buffer.from(resource.sha256,'hex')).buffer;
}}};
const cached=r=>new Response(new Uint8Array(r.bytes));
const base={baseURL,cryptoRef,fetchImpl:forbidden,storage:{},idleTimeoutMs:1000};
const stalled=(onCancel)=>new Response(new ReadableStream({pull:never,cancel:onCancel}));
const singleCache=cache=>({open:async()=>cache});
const tick=()=>new Promise(resolve=>setImmediate(resolve));

for(const [name,prepare] of [['model',prepareTilawaModel],['runtime',prepareTilawaRuntime]]){
 test(name+' preparation bounds a stalled cache open',async()=>{
  await assert.rejects(prepare({...base,idleTimeoutMs:25,cacheStorage:{open:never},onProgress:forbidden}),/storage-timeout/);
 });
 test(name+' preparation aborts a pending match without network or progress',async()=>{
  const controller=new AbortController();let started;
  const entered=new Promise(resolve=>{started=resolve;});
  let resume;
  const result=prepare({...base,signal:controller.signal,onProgress:forbidden,cacheStorage:singleCache({
   match:()=>{started();return new Promise(resolve=>{resume=resolve;});},delete:forbidden,put:forbidden
  })});
  await entered;controller.abort();
  await assert.rejects(result,{name:'AbortError'});
  resume(undefined);await tick();
 });
}
test('audit bounds a stalled exact-cache lookup without creating a cache',async()=>{
 await assert.rejects(checkTilawaResources({...base,idleTimeoutMs:25,cacheStorage:{match:never,open:forbidden},onProgress:forbidden}),/storage-timeout/);
});
test('audit bounds a stalled cache body and cancels its reader',async()=>{
 let canceled=0;
 await assert.rejects(checkTilawaResources({...base,idleTimeoutMs:25,cacheStorage:{match:async()=>stalled(()=>canceled++),open:forbidden},onProgress:forbidden}),/storage-timeout/);
 assert.equal(canceled,1);
});
test('audit distinguishes invalid and absent entries without mutation',async()=>{
 const keys=[],progress=[];
 const result=await checkTilawaResources({...base,cacheStorage:{match:async (target,{cacheName})=>{
  keys.push([target,cacheName]);
  if(keys.length===1)return new Response('truncated');
  if(keys.length===4)return cached(firstRuntime);
  return undefined;
 },open:forbidden},onProgress:(n,total)=>progress.push([n,total])});
 assert.deepEqual(result,{total:6,verified:1,missing:4,invalid:1,bytes:firstRuntime.bytes});
 assert.deepEqual(keys,[...MODEL_RESOURCES.map(r=>['https://tilawa.models/'+r.key,'noor-tilawa-v251-models']),...RUNTIME_RESOURCES.map(r=>[baseURL+r.path,RUNTIME_CACHE])]);
 assert.deepEqual(progress,[1,2,3,4,5,6].map(n=>[n,6]));
});
test('model and runtime reuse all verified cached resources without downloading',async()=>{
 const opened=[],progress=[];
 const result=await prepareTilawaResources({...base,cacheStorage:{open:async name=>{
  opened.push(name);let i=0;
  const list=name===RUNTIME_CACHE?RUNTIME_RESOURCES:MODEL_RESOURCES;
  return {match:async()=>cached(list[i++]),delete:forbidden,put:forbidden};
 }},onProgress:(n,total)=>progress.push([n,total])});
 let bytes=0;
 assert.deepEqual(progress,resources.map(r=>[bytes+=r.bytes,PREPARATION_BYTES]));
 assert.deepEqual(opened,['noor-tilawa-v251-models',RUNTIME_CACHE]);
 assert.deepEqual(result,{modelCached:true,runtimeCached:true,bytes:PREPARATION_BYTES});
});
test('oversized cache data is discarded, and a short replacement is never saved',async()=>{
 let canceled=0,deleted=0,requests=0;
 const overlong=new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array(firstRuntime.bytes+1));},cancel(){canceled++;}}));
 await assert.rejects(prepareTilawaRuntime({...base,cacheStorage:singleCache({
  match:async()=>overlong,delete:async()=>{deleted++;},put:forbidden
 }),fetchImpl:async()=>{requests++;return new Response('short');}}),/size/);
 assert.deepEqual([canceled,deleted,requests],[1,1,1]);
});
test('a hanging cache digest fails closed without deleting the resource',async()=>{
 await assert.rejects(prepareTilawaRuntime({...base,idleTimeoutMs:25,cryptoRef:{subtle:{digest:never}},
  cacheStorage:singleCache({match:async()=>cached(firstRuntime),delete:forbidden,put:forbidden}),onProgress:forbidden}),/storage-timeout/);
});
test('a hanging model quota estimate is bounded before any fetch',async()=>{
 await assert.rejects(prepareTilawaModel({...base,idleTimeoutMs:25,storage:{estimate:never},
  cacheStorage:singleCache({match:async()=>undefined,delete:forbidden,put:forbidden}),onProgress:forbidden}),/storage-timeout/);
});
test('a stalled network read still emits download-timeout and cancels the reader',async()=>{
 let canceled=0;
 await assert.rejects(prepareTilawaRuntime({...base,idleTimeoutMs:25,
  cacheStorage:singleCache({match:async()=>undefined,delete:forbidden,put:forbidden}),
  fetchImpl:async()=>stalled(()=>canceled++),onProgress:forbidden}),/download-timeout/);
 assert.equal(canceled,1);
});
test('cancel during a verified cache put stops the task even if storage finishes later',async()=>{
 const controller=new AbortController();let entered,finish,put=0;const progress=[];
 const reached=new Promise(resolve=>{entered=resolve;});
 const result=prepareTilawaRuntime({...base,signal:controller.signal,fetchImpl:async()=>cached(firstRuntime),
  cacheStorage:singleCache({match:async()=>undefined,delete:forbidden,put:(_target,response)=>{
   put++;assert.equal(response.headers.get('Content-Length'),String(firstRuntime.bytes));
   entered();return new Promise(resolve=>{finish=resolve;});
  }}),onProgress:n=>progress.push(n)});
 await reached;controller.abort();await assert.rejects(result,{name:'AbortError'});
 const before=[...progress];finish();await tick();
 assert.deepEqual(progress,before);assert.equal(put,1);
});
test('cancel from final progress cannot yield a successful audit',async()=>{
 const controller=new AbortController();
 await assert.rejects(checkTilawaResources({...base,signal:controller.signal,
  cacheStorage:{match:async()=>undefined},onProgress:(n,total)=>{if(n===total)controller.abort();}}),{name:'AbortError'});
});
