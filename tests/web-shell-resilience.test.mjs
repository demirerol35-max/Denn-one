import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const worker=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
const scope='https://example.test/noor/',origin='https://example.test';
const name=worker.match(/const CACHE = '([^']+)';/)[1];
const never=()=>new Promise(()=>{});
function fixture({network=never,seed={}}={}){
 const handlers={},opened=[],fetched=[],writes=[],deleted=[],timers=new Map(),stores=new Map();
 let id=0,skipWaiting=0,claimed=0;
 const url=key=>new URL(key.url||key,scope).href;
 const storage=name=>{
  if(!stores.has(name)){
   const entries=new Map();
   stores.set(name,{entries,
    async match(key){return entries.get(url(key))?.clone();},
    async put(key,response){writes.push([name,url(key)]);entries.set(url(key),response.clone());},
    async add(key){await this.put(key,new Response('installed '+url(key)));},
   });
  }
  return stores.get(name);
 };
 for(const [key,body] of Object.entries(seed))storage(name).entries.set(url(key),new Response(body));
 const ctx={URL,Request,Response,AbortController,Set,Promise,console,
  self:{registration:{scope},location:{origin},addEventListener:(event,handler)=>handlers[event]=handler,
   skipWaiting:async()=>{skipWaiting++;},clients:{claim:async()=>{claimed++;}}},
  caches:{open:async n=>{opened.push(n);return storage(n);},keys:async()=>[...stores.keys()],delete:async n=>{deleted.push(n);return stores.delete(n);}},
  fetch:request=>{fetched.push(request);return network(request);},
  setTimeout:(callback,ms)=>{timers.set(++id,{callback,ms});return id;},
  clearTimeout:id=>timers.delete(id)
 };
 vm.runInNewContext(worker,ctx);
 const dispatch=(path,options={})=>{let response;handlers.fetch({request:new Request(new URL(path,scope),options),respondWith:p=>{response=p;},waitUntil(){}});return response;};
 const lifecycle=async event=>{let p;handlers[event]({waitUntil:value=>p=value});await p;};
 const tick=()=>{for(const t of [...timers.values()])t.callback();};
 return {dispatch,lifecycle,storage,timers,tick,fetched,writes,opened,deleted,stores,counts:()=>({skipWaiting,claimed})};
}
test('installed app opens immediately from the current snapshot when the network never responds',async()=>{
 const f=fixture({seed:{'vision.html':'installed page','index.html':'installed entry'}});
 const response=f.dispatch('vision.html');
 let resolved=false;response.then(()=>{resolved=true;});
 // The fake network never settles. The cache-only lookup must complete
 // before the next task, without waiting for any real wall-clock deadline.
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(resolved,true);
 assert.equal(await (await response).text(),'installed page');
 assert.equal(await (await f.dispatch('index.html')).text(),'installed entry');
 assert.equal(f.fetched.length,0);
});
test('cache miss has a three-second deadline even if fetch ignores cancellation',async()=>{
 const f=fixture(),response=f.dispatch('deen-one-icon.svg');
 // Allow the asynchronous cache lookup and fetch start to settle.
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual([...f.timers.values()].map(t=>t.ms),[3000]);
 assert.equal(f.fetched.length,1);
 f.tick();
 assert.equal((await response).type,'error');
 assert.equal(f.fetched[0].signal.aborted,true);
 assert.equal(f.timers.size,0);
 assert.equal(f.writes.length,0);
});
test('fast network miss is usable but never mutates the immutable installed snapshot',async()=>{
 const f=fixture({network:async()=>{const r=new Response('network asset');Object.defineProperty(r,'type',{value:'basic'});return r;}});
 assert.equal(await (await f.dispatch('deen-one-icon.svg')).text(),'network asset');
 assert.equal(f.fetched[0].cache,'reload');
 assert.equal(f.writes.length,0);
 assert.equal(f.timers.size,0);
});
test('while an update installs, an old shell cache stays intact and activation is not forced',async()=>{
 const f=fixture();
 const old='deen-one-shell-v335';
 assert.notEqual(name,old,'cache generation must differ from the previously deployed worker');
 f.storage(old).entries.set(new URL('vision.html',scope).href,new Response('previous snapshot'));
 f.storage('deen-one-personal-data');
 await f.lifecycle('install');
 assert.equal(f.counts().skipWaiting,0);
 assert.equal(await (await f.storage(old).match('vision.html')).text(),'previous snapshot');
 assert.ok(f.writes.every(([cache])=>cache===name));
 assert.ok(f.stores.has(old));
 await f.lifecycle('activate');
 assert.deepEqual(f.counts(),{skipWaiting:0,claimed:1});
 assert.ok(f.deleted.includes(old));
 assert.ok(f.stores.has('deen-one-personal-data'));
 assert.ok(f.stores.has(name));
});
test('old stamps, private query strings, other origins and partial requests are not intercepted',()=>{
 const f=fixture();
 for(const path of ['recitation-core.mjs?shell=V1','vision.html?private=1','https://other.example/vision.html'])assert.equal(f.dispatch(path),undefined);
 assert.equal(f.dispatch('vision.html',{headers:{range:'bytes=0-8'}}),undefined);
 assert.equal(f.fetched.length,0);
});
