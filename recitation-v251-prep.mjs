// Pinned Tilawa 2.5.1 lite tracker, reference and word verifier, as declared by the vendored SDK.
// These are NOT the older ONNX files in tilawa-assets. No audio is accessed.
export const MODEL_RESOURCES=Object.freeze([
 Object.freeze({"path":"models/tilawa-v3-lite-c16-l256-int8/1/model.onnx","bytes":24869045,"sha256":"532f6195f75e4801ce4f99797de891debc5dc6bde27d9cfc4d9a8ab87409533a","key":"tilawa-v3-lite-c16-l256-int8@1/model.onnx"}),
 Object.freeze({"path":"reference/ref-v3.json","bytes":8517268,"sha256":"9e9cdfa8e6cf394306b0980d9a0db33040aa187fbb1ad2c797271eaf555ed077","key":"reference/ref-v3.json"}),
 Object.freeze({"path":"models/tilawa-v5-word-microscope-int8/1/model.onnx","bytes":2293351,"sha256":"419d9d508b8898e015043e64611961d63cbcee956f963f965b62f63827058013","key":"tilawa-v5-word-microscope-int8@1/model.onnx"})
]);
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
async function download(target,size,{signal,fetchImpl,idleTimeoutMs,onBytes}){
 abort(signal);
 const controller=new AbortController();
 const limit=Number.isFinite(idleTimeoutMs)&&idleTimeoutMs>0?Math.min(idleTimeoutMs,120000):30000;
 let timer;
 const cancel=()=>controller.abort(new DOMException('Canceled','AbortError'));
 const refresh=()=>{
  clearTimeout(timer);
  timer=setTimeout(()=>controller.abort(new Error('download-timeout')),limit);
 };
 signal?.addEventListener('abort',cancel,{once:true});
 if(signal?.aborted)cancel();
 try{
  refresh();
  const response=await abortable(()=>fetchImpl(target,{signal:controller.signal,credentials:'omit',redirect:'error',cache:'no-store'}),controller.signal);
  refresh();
  return await bounded(response,size,controller.signal,n=>{refresh();onBytes(n);});
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);}
}
async function bounded(response,size,signal,onBytes){
 if(!response?.ok||response.redirected||!response.body?.getReader)throw Error('download');
 const reader=response.body.getReader(),out=new Uint8Array(size);
 let offset=0;
 try{
  for(;;){
   abort(signal);const {done,value}=await abortable(()=>reader.read(),signal);if(done)break;
   if(offset+value.byteLength>size)throw Error('size');
   out.set(value,offset);offset+=value.byteLength;onBytes(offset);
  }
  if(offset!==size)throw Error('size');
  return out;
 }catch(e){try{Promise.resolve(reader.cancel()).catch(()=>{});}catch{}throw e;}finally{try{reader.releaseLock();}catch{}}
}
// Only reports verified model bytes, NOT an offline-ready runtime or speech accuracy.
export async function prepareTilawaModel({baseURL=globalThis.document?.baseURI,signal,onProgress=()=>{},cacheStorage=globalThis.caches,cryptoRef=globalThis.crypto,fetchImpl=globalThis.fetch,storage=globalThis.navigator?.storage,idleTimeoutMs=30000}={}){
 abort(signal);
 if(!cacheStorage?.open||!cryptoRef?.subtle||typeof fetchImpl!=='function')throw Error('storage');
 const cache=await cacheStorage.open('noor-tilawa-v251-models');
 let complete=0;
 for(const resource of MODEL_RESOURCES){
  abort(signal);
  const old=await cache.match(url(resource));
  if(old&&await verified(await old.arrayBuffer(),resource,cryptoRef)){
   complete+=resource.bytes;onProgress(complete,MODEL_BYTES);continue;
  }
  if(old)await cache.delete(url(resource));
  const estimate=await storage?.estimate?.().catch(()=>null);
  if(Number.isFinite(estimate?.quota)&&Number.isFinite(estimate?.usage)&&estimate.quota-estimate.usage<resource.bytes)throw Error('storage');
  const bytes=await download(new URL('vendor/tilawa/v251/assets/'+resource.path,runtimeBase(baseURL)).href,resource.bytes,{signal,fetchImpl,idleTimeoutMs,onBytes:n=>onProgress(complete+n,MODEL_BYTES)});
  if(!await verified(bytes,resource,cryptoRef))throw Error('integrity');
  abort(signal);
  await cache.put(url(resource),new Response(bytes,{headers:{'content-length':String(bytes.length)}}));
  abort(signal);
  complete+=resource.bytes;onProgress(complete,MODEL_BYTES);
 }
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
 const cache=await cacheStorage.open(RUNTIME_CACHE);
 let complete=0;
 for(const resource of RUNTIME_RESOURCES){
  abort(signal);
  const target=new URL(resource.path,base).href;
  const old=await cache.match(target);
  if(old&&await verified(await old.arrayBuffer(),resource,cryptoRef)){
   complete+=resource.bytes;onProgress(complete,RUNTIME_BYTES);continue;
  }
  if(old)await cache.delete(target);
  const estimate=await storage?.estimate?.().catch(()=>null);
  if(Number.isFinite(estimate?.quota)&&Number.isFinite(estimate?.usage)&&estimate.quota-estimate.usage<resource.bytes)throw Error('storage');
  const bytes=await download(target,resource.bytes,{signal,fetchImpl,idleTimeoutMs,onBytes:n=>onProgress(complete+n,RUNTIME_BYTES)});
  if(!await verified(bytes,resource,cryptoRef))throw Error('integrity');
  abort(signal);
  await cache.put(target,new Response(bytes,{headers:{'Content-Type':resource.type,'Content-Length':String(bytes.length),'X-Content-Type-Options':'nosniff'}}));
  abort(signal);
  complete+=resource.bytes;onProgress(complete,RUNTIME_BYTES);
 }
 return {runtimeCached:true,bytes:complete};
}
export async function prepareTilawaResources(options={}){
 const onProgress=options.onProgress||(()=>{});
 await prepareTilawaModel({...options,onProgress:n=>onProgress(n,PREPARATION_BYTES)});
 await prepareTilawaRuntime({...options,onProgress:n=>onProgress(MODEL_BYTES+n,PREPARATION_BYTES)});
 return {modelCached:true,runtimeCached:true,bytes:PREPARATION_BYTES};
}

// Explicit read-only cache audit. Use CacheStorage.match with the exact cache
// name (opening a nonexistent cache would create it). No fetch, no writes,
// microphone, service-worker registration or offline-recognition claim.
export async function checkTilawaResources({baseURL,signal=new AbortController().signal,onProgress=()=>{},cacheStorage=globalThis.caches,cryptoRef=globalThis.crypto}={}){
 abort(signal);
 if(typeof cacheStorage?.match!=='function'||typeof cryptoRef?.subtle?.digest!=='function')throw Error('storage');
 const base=runtimeBase(baseURL);
 const targets=[
  ...MODEL_RESOURCES.map(resource=>({resource,target:url(resource),cacheName:'noor-tilawa-v251-models'})),
  ...RUNTIME_RESOURCES.map(resource=>({resource,target:new URL(resource.path,base).href,cacheName:RUNTIME_CACHE}))
 ];
 const result={total:targets.length,verified:0,missing:0,invalid:0,bytes:0};
 for(const {resource,target,cacheName} of targets){
  abort(signal);
  const response=await abortable(()=>cacheStorage.match(target,{cacheName}),signal);
  abort(signal);
  if(!response)result.missing++;
  else{
   let bytes;
   try{bytes=await bounded(response,resource.bytes,signal,()=>{});}
   catch{abort(signal);}
   if(bytes&&await abortable(()=>verified(bytes,resource,cryptoRef),signal)){
    abort(signal);
    result.verified++;result.bytes+=resource.bytes;
   }else{abort(signal);result.invalid++;}
  }
  onProgress(result.verified+result.missing+result.invalid,result.total);
 }
 abort(signal);
 return result;
}
