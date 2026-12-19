import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {RUNTIME_CACHE,RUNTIME_RESOURCES} from '../recitation-v251-prep.mjs';
test('worker serves only the exact prepared runtime paths, with no automatic download cache',async()=>{
 const scope='https://example.test/app/',handlers={},opened=[],fetched=[];
 const context={self:{registration:{scope},location:{origin:'https://example.test'},addEventListener:(name,fn)=>handlers[name]=fn},URL,Request,Response,Set,Promise,console,caches:{open:async name=>{opened.push(name);return {match:async url=>new Response('saved:'+url)};}},fetch:async r=>{fetched.push(r.url);return new Response('network');}};
 vm.runInNewContext(readFileSync(new URL('../service-worker.js',import.meta.url),'utf8'),context);
 function dispatch(url,init){let result;handlers.fetch({request:new Request(url,init),respondWith:p=>result=p});return result;}
 for(const r of RUNTIME_RESOURCES){const url=scope+r.path;assert.equal(await (await dispatch(url)).text(),'saved:'+url);}
 assert.deepEqual(opened,RUNTIME_RESOURCES.map(()=>RUNTIME_CACHE));
 assert.deepEqual(fetched,[]);
 assert.equal(dispatch(scope+'vendor/tilawa/tilawa.mjs'),undefined);
 assert.equal(dispatch(scope+'vendor/tilawa/runtime/ort-wasm-simd-threaded.jsep.wasm'),undefined);
 const target=scope+RUNTIME_RESOURCES[0].path;
 for(const [url,init] of [[target+'?private=1',{}],[target,{headers:{Range:'bytes=0-1'}}],[target,{method:'POST'}],['https://other.test/'+RUNTIME_RESOURCES[0].path,{}]])assert.equal(dispatch(url,init),undefined);
});
