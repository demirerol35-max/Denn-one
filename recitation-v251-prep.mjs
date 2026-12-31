// Pinned Tilawa 2.5.1 lite tracker, reference and word verifier, as declared by the vendored SDK.
// These are NOT the older ONNX files in tilawa-assets. No audio is accessed.
export const MODEL_RESOURCES=Object.freeze([
 Object.freeze({"path":"models/tilawa-v3-lite-c16-l256-int8/1/model.onnx","bytes":24869045,"sha256":"532f6195f75e4801ce4f99797de891debc5dc6bde27d9cfc4d9a8ab87409533a","key":"tilawa-v3-lite-c16-l256-int8@1/model.onnx"}),
 Object.freeze({"path":"reference/ref-v3.json","bytes":8517268,"sha256":"9e9cdfa8e6cf394306b0980d9a0db33040aa187fbb1ad2c797271eaf555ed077","key":"reference/ref-v3.json"}),
 Object.freeze({"path":"models/tilawa-v5-word-microscope-int8/1/model.onnx","bytes":2293351,"sha256":"419d9d508b8898e015043e64611961d63cbcee956f963f965b62f63827058013","key":"tilawa-v5-word-microscope-int8@1/model.onnx"})
]);
export const MODEL_CACHE='noor-tilawa-v251-models';
// Quick, read-only presence check: no fetch, no hashing, no cache creation.
export async function tilawaModelStored(cacheStorage=globalThis.caches){
 try{
  const found=await Promise.all(MODEL_RESOURCES.map(r=>cacheStorage.match(url(r),{cacheName:MODEL_CACHE})));
  return found.every(Boolean);
 }catch{return false;}
}
export const MODEL_BYTES=MODEL_RESOURCES.reduce((n,r)=>n+r.bytes,0);
// The pinned all-provider ORT bundle selects the JSEP pair even for WASM.
export const RUNTIME_CACHE='deen-tilawa-runtime-v251';
export const RUNTIME_RESOURCES=Object.freeze([
 Object.freeze({"path":"vendor/tilawa/v251/tilawa.mjs","bytes":1683034,"sha256":"5646f05d1997a58c62cf86123a46746afbd5faab03a046fb0645f0be1d4d9903","type":"text/javascript"}),
 Object.freeze({"path":"vendor/tilawa/v251/runtime/ort-wasm-simd-threaded.jsep.mjs","bytes":46851,"sha256":"709853412fd1ffc34247af1e73569227b5b79629c5ca3f59cc39cf7e500e4947","type":"text/javascript"}),
 Object.freeze({"path":"vendor/tilawa/v251/runtime/ort-wasm-simd-threaded.jsep.wasm","bytes":28312028,"sha256":"3ad23231b5bd6d9dda55a7f84606315e0bf35b6750c28ee993c987c54cacab0f","type":"application/wasm"})
]);
export const RUNTIME_BYTES=RUNTIME_RESOURCES.reduce((n,r)=>n+r.bytes,0);
export const PREPARATION_BYTES=MODEL_BYTES+RUNTIME_BYTES;
const url=r=>'https://tilawa.models/'+r.key;
const abort=signal=>{if(signal?.aborted)throw new DOMException('Canceled','AbortError');};
async function verified(bytes,r,cryptoRef){
 if(bytes.byteLength!==r.bytes)return false;
 const digest=await cryptoRef.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')===r.sha256;
}
// Limit inactivity, not total download time: slow connections can continue
// as long as data arrives. Cancellation also settles non-cooperative readers.
function abortable(action,signal){
 return new Promise((resolve,reject)=>{
  const canceled=()=>reject(signal.reason||new DOMException('Canceled','AbortError'));
  if(signal.aborted){canceled();return;}
  signal.addEventListener('abort',canceled,{once:true});
  Promise.resolve().then(()=>{abort(signal);return action();}).then(resolve,reject)
   .finally(()=>signal.removeEventListener('abort',canceled));
 });
}
// Bound every asynchronous phase, including CacheStorage and digest. A
// browser operation may finish after cancellation, but cannot advance this task.
async function withDeadline({signal,idleTimeoutMs},errorName,task){
 abort(signal);
 const controller=new AbortController();
 const limit=Number.isFinite(idleTimeoutMs)&&idleTimeoutMs>0?Math.min(idleTimeoutMs,120000):30000;
 let timer;
 const cancel=()=>controller.abort(new DOMException('Canceled','AbortError'));
 const refresh=()=>{
  clearTimeout(timer);
  timer=setTimeout(()=>controller.abort(new Error(errorName)),limit);
 };
 signal?.addEventListener('abort',cancel,{once:true});
 if(signal?.aborted)cancel();
 try{
  refresh();
  return await task(controller.signal,refresh);
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);}
}
const guarded=(action,options)=>withDeadline(options,'storage-timeout',signal=>abortable(action,signal));
async function download(target,size,{signal,fetchImpl,idleTimeoutMs,onBytes}){
 return withDeadline({signal,idleTimeoutMs},'download-timeout',async (guard,refresh)=>{
  const response=await abortable(()=>fetchImpl(target,{signal:guard,credentials:'omit',redirect:'error',cache:'no-store'}),guard);
  refresh();
  let last=0;
  return bounded(response,size,guard,n=>{if(n>last)refresh();last=n;abort(signal);onBytes(n);});
 });
}
async function bounded(response,size,signal,onBytes){
 if(!response?.ok||response.redirected||!response.body?.getReader)throw Error('download');
 const reader=response.body.getReader(),out=new Uint8Array(size);
 let offset=0;
 try{
  for(;;){
   abort(signal);const {done,value}=await abortable(()=>reader.read(),signal);abort(signal);if(done)break;
   if(offset+value.byteLength>size)throw Error('size');
   out.set(value,offset);offset+=value.byteLength;onBytes(offset);
  }
  if(offset!==size)throw Error('size');
  return out;
 }catch(e){try{Promise.resolve(reader.cancel()).catch(()=>{});}catch{}throw e;}finally{try{reader.releaseLock();}catch{}}
}
// A corrupt cache entry may be repaired; a stalled cache operation is a
// storage failure, not proof that the entry is missing or invalid.
async function cachedValid(response,resource,cryptoRef,options){
 if(!response)return false;
 let bytes;
 try{
  bytes=await withDeadline(options,'storage-timeout',(signal,refresh)=>{
   let last=0;
   return bounded(response,resource.bytes,signal,n=>{if(n>last)refresh();last=n;});
  });
 }catch(error){
  abort(options.signal);
  if(error?.message==='storage-timeout')throw error;
  return false;
 }
 return guarded(()=>verified(bytes,resource,cryptoRef),options);
}
async function estimateStorage(storage,options){
 if(typeof storage?.estimate!=='function')return null;
 try{return await guarded(()=>storage.estimate(),options);}
 catch(error){
  abort(options.signal);
  if(error?.message==='storage-timeout')throw error;
  return null;
 }
}
// Only reports verified model bytes, NOT an offline-ready runtime or speech accuracy.
export async function prepareTilawaModel({baseURL=globalThis.document?.baseURI,signal,onProgress=()=>{},cacheStorage=globalThis.caches,cryptoRef=globalThis.crypto,fetchImpl=globalThis.fetch,storage=globalThis.navigator?.storage,idleTimeoutMs=30000}={}){
 abort(signal);
 if(!cacheStorage?.open||!cryptoRef?.subtle||typeof fetchImpl!=='function')throw Error('storage');
 const options={signal,idleTimeoutMs};
 const cache=await guarded(()=>cacheStorage.open(MODEL_CACHE),options);
 let complete=0;
 for(const resource of MODEL_RESOURCES){
  abort(signal);
  const old=await guarded(()=>cache.match(url(resource)),options);
  if(await cachedValid(old,resource,cryptoRef,options)){
   abort(signal);
   complete+=resource.bytes;onProgress(complete,MODEL_BYTES);continue;
  }
  if(old)await guarded(()=>cache.delete(url(resource)),options);
  const estimate=await estimateStorage(storage,options);
  if(Number.isFinite(estimate?.quota)&&Number.isFinite(estimate?.usage)&&estimate.quota-estimate.usage<resource.bytes)throw Error('storage');
  const bytes=await download(new URL('vendor/tilawa/v251/assets/'+resource.path,runtimeBase(baseURL)).href,resource.bytes,{signal,fetchImpl,idleTimeoutMs,onBytes:n=>onProgress(complete+n,MODEL_BYTES)});
  if(!await guarded(()=>verified(bytes,resource,cryptoRef),options))throw Error('integrity');
  abort(signal);
  await guarded(()=>cache.put(url(resource),new Response(bytes,{headers:{'content-length':String(bytes.length)}})),options);
  abort(signal);
  complete+=resource.bytes;onProgress(complete,MODEL_BYTES);
 }
 abort(signal);
 return {modelCached:true,bytes:complete};
}

// Runtime resources are explicitly prepared, not preloaded on installation.
// The service worker serves only these exact static paths from this cache.
function runtimeBase(baseURL){
 const base=new URL('./',baseURL);
 if(!['https:','http:'].includes(base.protocol)||base.username||base.password||base.search||base.hash)throw Error('runtime');
 return base;
}
export async function prepareTilawaRuntime({baseURL,signal,onProgress=()=>{},cacheStorage=globalThis.caches,cryptoRef=globalThis.crypto,fetchImpl=globalThis.fetch,storage=globalThis.navigator?.storage,idleTimeoutMs=30000}={}){
 abort(signal);
 if(!cacheStorage?.open||!cryptoRef?.subtle||typeof fetchImpl!=='function')throw Error('storage');
 const base=runtimeBase(baseURL);
 const options={signal,idleTimeoutMs};
 const cache=await guarded(()=>cacheStorage.open(RUNTIME_CACHE),options);
 let complete=0;
 for(const resource of RUNTIME_RESOURCES){
  abort(signal);
  const target=new URL(resource.path,base).href;
  const old=await guarded(()=>cache.match(target),options);
  if(await cachedValid(old,resource,cryptoRef,options)){
   abort(signal);
   complete+=resource.bytes;onProgress(complete,RUNTIME_BYTES);continue;
  }
  if(old)await guarded(()=>cache.delete(target),options);
  const estimate=await estimateStorage(storage,options);
  if(Number.isFinite(estimate?.quota)&&Number.isFinite(estimate?.usage)&&estimate.quota-estimate.usage<resource.bytes)throw Error('storage');
  const bytes=await download(target,resource.bytes,{signal,fetchImpl,idleTimeoutMs,onBytes:n=>onProgress(complete+n,RUNTIME_BYTES)});
  if(!await guarded(()=>verified(bytes,resource,cryptoRef),options))throw Error('integrity');
  abort(signal);
  await guarded(()=>cache.put(target,new Response(bytes,{headers:{'Content-Type':resource.type,'Content-Length':String(bytes.length),'X-Content-Type-Options':'nosniff'}})),options);
  abort(signal);
  complete+=resource.bytes;onProgress(complete,RUNTIME_BYTES);
 }
 abort(signal);
 return {runtimeCached:true,bytes:complete};
}
// Explicit preparation may be requested in two tabs sharing the same cache.
// Supported browsers serialize complete preparations; the second caller checks
// the newly filled cache instead of fetching the same 65 MB again.
export const PREPARATION_LOCK='noor-tilawa-v251-preparation';
async function withPreparationLock(options,task){
 abort(options.signal);
 let locks;
 try{locks=options.lockManager===undefined?globalThis.navigator?.locks:options.lockManager;}
 catch(_){return task();}
 if(typeof locks?.request!=='function')return task();
 const gate=new AbortController();
 const cancel=()=>gate.abort(new DOMException('Canceled','AbortError'));
 options.signal?.addEventListener('abort',cancel,{once:true});
 if(options.signal?.aborted)cancel();
 // The wait has a deadline of its own; once acquired, each existing
 // storage/download inactivity deadline applies instead.
 const wait=Number.isFinite(options.lockWaitMs)&&options.lockWaitMs>0?Math.min(options.lockWaitMs,120000):120000;
 const timer=setTimeout(()=>gate.abort(new Error('preparation-busy')),wait);
 let entered=false;
 try{
  return await abortable(()=>locks.request(PREPARATION_LOCK,{mode:'exclusive',signal:gate.signal},async lock=>{
   abort(gate.signal);
   if(!lock)throw Error('preparation-busy');
   entered=true;clearTimeout(timer);
   return task();
  }),gate.signal);
 }catch(error){
  // Some WebViews expose an unusable Locks API. Never retry a failed task
  // or bypass a queued/aborted lock: that would permit competing downloads.
  if(!entered&&!gate.signal.aborted&&['SecurityError','NotSupportedError'].includes(error?.name))return task();
  throw error;
 }finally{clearTimeout(timer);options.signal?.removeEventListener('abort',cancel);}
}
export async function prepareTilawaResources(options={}){
 return withPreparationLock(options,async()=>{
  const onProgress=options.onProgress||(()=>{});
  await prepareTilawaModel({...options,onProgress:n=>onProgress(n,PREPARATION_BYTES)});
  await prepareTilawaRuntime({...options,onProgress:n=>onProgress(MODEL_BYTES+n,PREPARATION_BYTES)});
  abort(options.signal);
  return {modelCached:true,runtimeCached:true,bytes:PREPARATION_BYTES};
 });
}

// Explicit read-only cache audit. Use CacheStorage.match with the exact cache
// name (opening a nonexistent cache would create it). No fetch, no writes,
// microphone, service-worker registration or offline-recognition claim.
export async function checkTilawaResources({baseURL,signal,onProgress=()=>{},cacheStorage=globalThis.caches,cryptoRef=globalThis.crypto,idleTimeoutMs=30000}={}){
 abort(signal);
 if(typeof cacheStorage?.match!=='function'||typeof cryptoRef?.subtle?.digest!=='function')throw Error('storage');
 const base=runtimeBase(baseURL);
 const targets=[
  ...MODEL_RESOURCES.map(resource=>({resource,target:url(resource),cacheName:MODEL_CACHE})),
  ...RUNTIME_RESOURCES.map(resource=>({resource,target:new URL(resource.path,base).href,cacheName:RUNTIME_CACHE}))
 ];
 const options={signal,idleTimeoutMs};
 const result={total:targets.length,verified:0,missing:0,invalid:0,bytes:0};
 for(const {resource,target,cacheName} of targets){
  abort(signal);
  const response=await guarded(()=>cacheStorage.match(target,{cacheName}),options);
  abort(signal);
  if(!response)result.missing++;
  else if(await cachedValid(response,resource,cryptoRef,options)){
   abort(signal);
   result.verified++;result.bytes+=resource.bytes;
  }else{abort(signal);result.invalid++;}
  abort(signal);
  onProgress(result.verified+result.missing+result.invalid,result.total);
 }
 abort(signal);
 return result;
}
