import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareTilawaResources} from '../recitation-v251-prep.mjs';

const baseURL='https://example.test/noor/vision.html';
const failure=Error('fixture storage stop');
const options={baseURL,cryptoRef:globalThis.crypto,fetchImpl:()=>assert.fail('unexpected download')};

// Deterministic two-tab lock manager: only the holder can run its callback.
function queueLocks(){
 let tail=Promise.resolve(),queued=0;
 const manager={request(name,{signal,mode},callback){
  assert.equal(name,'noor-tilawa-v251-preparation');assert.equal(mode,'exclusive');
  queued++;
  const turn=tail.then(()=>{if(signal.aborted)throw signal.reason;return callback({name});});
  tail=turn.catch(()=>{});return turn;
 }};
 return {manager,count:()=>queued};
}
test('concurrent explicit preparation waits before opening caches',async()=>{
 const q=queueLocks(),entered=Promise.withResolvers(),release=Promise.withResolvers();
 let opens=0;
 const cacheStorage={async open(){
  opens++;if(opens===1){entered.resolve();await release.promise;}
  throw failure;
 }};
 const first=prepareTilawaResources({...options,cacheStorage,lockManager:q.manager});
 const firstResult=assert.rejects(first,error=>error===failure);
 await entered.promise;
 const second=prepareTilawaResources({...options,cacheStorage,lockManager:q.manager});
 const secondResult=assert.rejects(second,error=>error===failure);
 try{
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(opens,1);assert.equal(q.count(),2);
 }finally{release.resolve();await Promise.all([firstResult,secondResult]);}
 assert.equal(opens,2);
});
test('cancellation while waiting settles and no late cache operation or progress occurs',async()=>{
 let callback,capturedSignal,opens=0,progress=0;
 const requested=Promise.withResolvers(),controller=new AbortController();
 const lockManager={request(_name,{signal},cb){capturedSignal=signal;callback=cb;requested.resolve();return new Promise(()=>{});}};
 const pending=prepareTilawaResources({...options,lockManager,signal:controller.signal,cacheStorage:{open(){opens++;throw failure;}},onProgress:()=>{progress++;}});
 const rejection=assert.rejects(pending,{name:'AbortError'});
 await requested.promise;controller.abort();await rejection;
 assert.equal(capturedSignal.aborted,true);
 await assert.rejects(async()=>callback({name:'fixture'}),{name:'AbortError'});
 assert.equal(opens,0);assert.equal(progress,0);
});
test('a stalled lock acquisition is bounded, never falls back to duplicate download',async()=>{
 let callback,opens=0;
 const lockManager={request(_name,_opts,cb){callback=cb;return new Promise(()=>{});}};
 await assert.rejects(prepareTilawaResources({...options,lockManager,lockWaitMs:15,cacheStorage:{open(){opens++;throw failure;}}}),/preparation-busy/);
 await assert.rejects(async()=>callback({name:'fixture'}),{name:'AbortError'});
 assert.equal(opens,0);
});
test('missing or unavailable Web Locks falls back to the existing single-document preparation',async()=>{
 for(const lockManager of [null,{request(){throw new DOMException('unavailable','SecurityError');}}]){
  let opens=0;
  await assert.rejects(prepareTilawaResources({...options,lockManager,cacheStorage:{open(){opens++;throw failure;}}}),error=>error===failure);
  assert.equal(opens,1);
 }
});
test('an error from preparation itself never invokes the fallback again',async()=>{
 let opens=0;
 const lockManager={request(_name,_opts,callback){return callback({name:'fixture'});}};
 const denied=new DOMException('cache denied','SecurityError');
 await assert.rejects(prepareTilawaResources({...options,lockManager,cacheStorage:{open(){opens++;throw denied;}}}),error=>error===denied);
 assert.equal(opens,1);
});
test('aborting the holder releases the queue and ignores its late storage result',async()=>{
 const q=queueLocks(),entered=Promise.withResolvers(),oldOpen=Promise.withResolvers();
 const controller=new AbortController();let staleProgress=0,freshOpens=0;
 const old=prepareTilawaResources({...options,lockManager:q.manager,signal:controller.signal,cacheStorage:{open(){entered.resolve();return oldOpen.promise;}},onProgress:()=>{staleProgress++;}});
 const oldResult=assert.rejects(old,{name:'AbortError'});
 await entered.promise;
 const fresh=prepareTilawaResources({...options,lockManager:q.manager,cacheStorage:{open(){freshOpens++;throw failure;}}});
 const freshResult=assert.rejects(fresh,error=>error===failure);
 controller.abort();await oldResult;await freshResult;
 oldOpen.resolve({match:()=>assert.fail('stale operation must not continue')});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(freshOpens,1);assert.equal(staleProgress,0);
});
