// Pinned Tilawa 1.0 RC lite model and reference, as declared by the vendored SDK.
// These are NOT the older ONNX files in tilawa-assets. No audio is accessed.
export const MODEL_RESOURCES=Object.freeze([
 Object.freeze({key:'spliced-clean-lite@1-int8/model.onnx',path:'models/spliced-clean-lite/1-int8/model.onnx',bytes:24650054,sha256:'4974de78d3c35d2542e7a24d99b747e1160d6e31e366fb68492b74a789890f1b'}),
 Object.freeze({key:'reference/ref-v2.json',path:'reference/ref-v2.json',bytes:4749281,sha256:'f236384ea91e81ad554ba2777bc4073c3ff41e34120343a8a474571c577b7727'})
]);
export const MODEL_BYTES=MODEL_RESOURCES.reduce((n,r)=>n+r.bytes,0);
// The pinned all-provider ORT bundle selects the JSEP pair even for WASM.
export const RUNTIME_CACHE='deen-tilawa-runtime-rc1';
export const RUNTIME_RESOURCES=Object.freeze([
 Object.freeze({path:'vendor/tilawa/tilawa.mjs',bytes:1431833,sha256:'4458fbdf2e212f4222704dc7d566d553da61b90fb431596c7808b561d8cf1573',type:'text/javascript'}),
 Object.freeze({path:'vendor/tilawa/runtime/ort-wasm-simd-threaded.jsep.mjs',bytes:47250,sha256:'7838b4b2e77d6f1a739cd0de800e7f18a089328b365e6af4d416a88a94fd7fd3',type:'text/javascript'}),
 Object.freeze({path:'vendor/tilawa/runtime/ort-wasm-simd-threaded.jsep.wasm',bytes:29520971,sha256:'5ab8361783822d02a57d1e97cf2514bceb451a628f2b29ae0d7b6e618201ff8f',type:'application/wasm'})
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
export async function prepareTilawaModel({signal,onProgress=()=>{},cacheStorage=globalThis.caches,cryptoRef=globalThis.crypto,fetchImpl=globalThis.fetch,storage=globalThis.navigator?.storage,idleTimeoutMs=30000}={}){
 abort(signal);
 if(!cacheStorage?.open||!cryptoRef?.subtle||typeof fetchImpl!=='function')throw Error('storage');
 const cache=await cacheStorage.open('tilawa-models');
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
  const bytes=await download('https://tilawa.dev/v1/'+resource.path,resource.bytes,{signal,fetchImpl,idleTimeoutMs,onBytes:n=>onProgress(complete+n,MODEL_BYTES)});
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
  ...MODEL_RESOURCES.map(resource=>({resource,target:url(resource),cacheName:'tilawa-models'})),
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
