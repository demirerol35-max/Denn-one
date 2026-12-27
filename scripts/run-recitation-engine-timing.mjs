// Local developer-only WASM timing runner. No arguments, private corpus,
// browser profile, microphone, HTTP request or persistent CacheStorage.
import {readFile,realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import {runEngineTimingProbe} from './recitation-engine-timing.mjs';
const rootURL=new URL('../vendor/tilawa/v251/',import.meta.url);
const savedFetch=globalThis.fetch;
const savedCaches=Object.getOwnPropertyDescriptor(globalThis,'caches');
const memory=new Map();
try{
 if(process.argv.length!==2)throw Error('unexpected arguments');
 const root=await realpath(fileURLToPath(rootURL));
 const lines=(await readFile(new URL('SHA256SUMS',rootURL),'utf8')).trim().split(/\r?\n/);
 const pinned=new Map();
 for(const line of lines){
  const row=/^([0-9a-f]{64})  \.\/(.+)$/.exec(line);
  if(!row)throw Error('invalid vendor inventory');
  const path=await realpath(resolve(root,row[2]));
  if(!path.startsWith(root+sep)||pinned.has(path))throw Error('unexpected vendor path');
  if(createHash('sha256').update(await readFile(path)).digest('hex')!==row[1])throw Error('vendor integrity failure');
  pinned.set(path,row[1]);
 }
 if(!pinned.has(await realpath(fileURLToPath(new URL('tilawa.mjs',rootURL)))))throw Error('SDK not pinned');
 // The web SDK uses fetch for assets. Adapt only pinned local files; never
 // fall back to the original network-capable implementation.
 globalThis.fetch=async (input,init={})=>{
  const url=new URL(typeof input==='string'||input instanceof URL?String(input):input.url);
  if(url.protocol!=='file:'||url.search||url.hash||((init.method??input?.method??'GET')!=='GET'))throw Error('nonlocal resource blocked');
  const path=await realpath(fileURLToPath(url));
  if(!pinned.has(path))throw Error('non-pinned resource blocked');
  const bytes=await readFile(path,{signal:init.signal});
  if(createHash('sha256').update(bytes).digest('hex')!==pinned.get(path))throw Error('vendor integrity failure');
  return new Response(bytes,{headers:{'content-length':String(bytes.length),
   'content-type':path.endsWith('.wasm')?'application/wasm':path.endsWith('.json')?'application/json':'application/octet-stream'}});
 };
 // SDK CacheStorage is modeled in memory only. Its cache key URLs are
 // never requested; they are used solely as Map keys.
 const key=value=>{
  const url=new URL(String(value));
  if(url.origin!=='https://tilawa.models')throw Error('unexpected model cache key');
  return url.href;
 };
 Object.defineProperty(globalThis,'caches',{configurable:true,value:{async open(name){
  if(name!=='noor-tilawa-v251-models')throw Error('unexpected model cache');
  return {async match(k){const b=memory.get(key(k));return b?new Response(b):undefined;},
   async put(k,r){memory.set(key(k),new Uint8Array(await r.arrayBuffer()));},
   async delete(k){return memory.delete(key(k));},
   async keys(){return [...memory.keys()].map(url=>({url}));}};
 }}});
 const {createTilawa}=await import('../vendor/tilawa/v251/tilawa.mjs');
 const report=await runEngineTimingProbe({createEngine:signal=>createTilawa({signal})});
 console.log(JSON.stringify({environment:'node_local_pinned_file_adapter',...report},null,2));
}catch{
 console.error('Engine timing probe failed; check pinned vendor resources and local runtime. No measurement certified.');
 process.exitCode=1;
}finally{
 globalThis.fetch=savedFetch;
 if(savedCaches)Object.defineProperty(globalThis,'caches',savedCaches);
 else delete globalThis.caches;
 memory.clear();
}
