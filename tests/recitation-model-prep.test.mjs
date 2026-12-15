import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MODEL_RESOURCES,MODEL_BYTES,prepareTilawaModel,RUNTIME_RESOURCES,RUNTIME_BYTES,RUNTIME_CACHE,prepareTilawaRuntime} from '../recitation-model-prep.mjs';
test('resource manifest follows pinned SDK rather than legacy assets',()=>{
 const sdk=readFileSync(new URL('../vendor/tilawa/tilawa.mjs',import.meta.url),'utf8');
 for(const r of MODEL_RESOURCES){assert.ok(sdk.includes(r.sha256));assert.ok(sdk.includes(String(r.bytes)));}
 assert.equal(MODEL_BYTES,29399335);
});
test('existing valid cached resources require no network; corrupt resources fail closed',async()=>{
 const entries=new Map(MODEL_RESOURCES.map(r=>['https://tilawa.models/'+r.key,new Uint8Array(r.bytes)]));
 const cache={match:async k=>entries.has(k)?new Response(entries.get(k)):undefined,delete:async k=>entries.delete(k),put:async()=>assert.fail('unexpected write')};
 const cryptoRef={subtle:{digest:async(_,bytes)=>Uint8Array.from(MODEL_RESOURCES.find(r=>r.bytes===bytes.byteLength).sha256.match(/../g),v=>parseInt(v,16)).buffer}};
 const opt={cacheStorage:{open:async()=>cache},cryptoRef,fetchImpl:async()=>assert.fail('unexpected network')};
 assert.deepEqual(await prepareTilawaModel(opt),{modelCached:true,bytes:MODEL_BYTES});
 const key='https://tilawa.models/'+MODEL_RESOURCES[0].key;entries.set(key,new Uint8Array(1));
 await assert.rejects(prepareTilawaModel({...opt,fetchImpl:async()=>new Response(new Uint8Array(2))}),/size/);
 assert.equal(entries.has(key),false);
});
test('aborted preparation never opens cache; lack of storage refuses download',async()=>{
 const c=new AbortController();c.abort();
 await assert.rejects(prepareTilawaModel({signal:c.signal,cacheStorage:{open:async()=>assert.fail()}}),{name:'AbortError'});
 await assert.rejects(prepareTilawaModel({cacheStorage:{open:async()=>({match:async()=>undefined})},cryptoRef:{subtle:{}},storage:{estimate:async()=>({quota:100,usage:99})},fetchImpl:async()=>assert.fail()}),/storage/);
});

test('runtime files match the pinned manifest and actual byte lengths',()=>{
 const manifest=readFileSync(new URL('../vendor/tilawa/SHA256SUMS',import.meta.url),'utf8');
 for(const r of RUNTIME_RESOURCES){
  assert.ok(manifest.includes(r.sha256+'  ./'+r.path.slice('vendor/tilawa/'.length)));
  assert.equal(readFileSync(new URL('../'+r.path,import.meta.url)).byteLength,r.bytes);
 }
 assert.equal(RUNTIME_BYTES,31000054);
});
test('runtime preparation verifies cached bytes and keeps the model cache separate',async()=>{
 const base='https://example.test/app/',entries=new Map(RUNTIME_RESOURCES.map(r=>[base+r.path,new Uint8Array(r.bytes)]));
 const cache={match:async k=>entries.has(k)?new Response(entries.get(k)):undefined,delete:async k=>entries.delete(k),put:async()=>assert.fail('unexpected write')};
 const cryptoRef={subtle:{digest:async(_,bytes)=>Uint8Array.from(RUNTIME_RESOURCES.find(r=>r.bytes===bytes.byteLength).sha256.match(/../g),v=>parseInt(v,16)).buffer}};
 const options={baseURL:base,cacheStorage:{open:async key=>{assert.equal(key,RUNTIME_CACHE);return cache;}},cryptoRef,fetchImpl:async()=>assert.fail('unexpected network')};
 assert.deepEqual(await prepareTilawaRuntime(options),{runtimeCached:true,bytes:RUNTIME_BYTES});
 const key=base+RUNTIME_RESOURCES[0].path;entries.set(key,new Uint8Array(2));
 await assert.rejects(prepareTilawaRuntime({...options,fetchImpl:async url=>{assert.equal(url,key);return new Response(new Uint8Array(1));}}),/size/);
 assert.equal(entries.has(key),false);
});
