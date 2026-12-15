// Pinned Tilawa 1.0 RC lite model and reference, as declared by the vendored SDK.
// These are NOT the older ONNX files in tilawa-assets. No audio is accessed.
export const MODEL_RESOURCES=Object.freeze([
 Object.freeze({key:'spliced-clean-lite@1-int8/model.onnx',path:'models/spliced-clean-lite/1-int8/model.onnx',bytes:24650054,sha256:'4974de78d3c35d2542e7a24d99b747e1160d6e31e366fb68492b74a789890f1b'}),
 Object.freeze({key:'reference/ref-v2.json',path:'reference/ref-v2.json',bytes:4749281,sha256:'f236384ea91e81ad554ba2777bc4073c3ff41e34120343a8a474571c577b7727'})
]);
export const MODEL_BYTES=MODEL_RESOURCES.reduce((n,r)=>n+r.bytes,0);
const url=r=>'https://tilawa.models/'+r.key;
const abort=signal=>{if(signal?.aborted)throw new DOMException('Canceled','AbortError');};
async function verified(bytes,r,cryptoRef){
 if(bytes.byteLength!==r.bytes)return false;
 const digest=await cryptoRef.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')===r.sha256;
}
async function bounded(response,size,signal,onBytes){
 if(!response?.ok||response.redirected||!response.body?.getReader)throw Error('download');
 const reader=response.body.getReader(),out=new Uint8Array(size);
 let offset=0;
 try{
  for(;;){
   abort(signal);const {done,value}=await reader.read();if(done)break;
   if(offset+value.byteLength>size)throw Error('size');
   out.set(value,offset);offset+=value.byteLength;onBytes(offset);
  }
  if(offset!==size)throw Error('size');
  return out;
 }catch(e){try{await reader.cancel();}catch{}throw e;}finally{reader.releaseLock();}
}
// Only reports verified model bytes, NOT an offline-ready runtime or speech accuracy.
export async function prepareTilawaModel({signal,onProgress=()=>{},cacheStorage=globalThis.caches,cryptoRef=globalThis.crypto,fetchImpl=globalThis.fetch,storage=globalThis.navigator?.storage}={}){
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
  const response=await fetchImpl('https://tilawa.dev/v1/'+resource.path,{signal,credentials:'omit',redirect:'error',cache:'no-store'});
  const bytes=await bounded(response,resource.bytes,signal,n=>onProgress(complete+n,MODEL_BYTES));
  if(!await verified(bytes,resource,cryptoRef))throw Error('integrity');
  abort(signal);
  await cache.put(url(resource),new Response(bytes,{headers:{'content-length':String(bytes.length)}}));
  abort(signal);
  complete+=resource.bytes;onProgress(complete,MODEL_BYTES);
 }
 return {modelCached:true,bytes:complete};
}
