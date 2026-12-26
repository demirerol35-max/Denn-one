import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadLiveHafsIndex} from '../recitation-live-panel.mjs';
const meta=readFileSync(new URL('../data/recitation-live-page-index.json',import.meta.url));
const options={baseURL:'https://example.test/vision.html',cacheStorage:null,idleTimeoutMs:30};
const never=()=>new Promise(()=>{});

test('stalled reference fetch times out even if fetcher ignores abort',async()=>{
 let request;
 await assert.rejects(loadLiveHafsIndex({...options,fetcher:(url,opt)=>{request=opt;return never();}}),{name:'TimeoutError'});
 assert.equal(request.signal.aborted,true);
 assert.equal(request.credentials,'omit');
 assert.equal(request.redirect,'error');
});

test('oversized page index is canceled before buffering the remaining response',async()=>{
 let canceled=0;
 const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(meta.length+1));},cancel(){canceled++;}});
 await assert.rejects(loadLiveHafsIndex({...options,fetcher:async()=>new Response(stream)}),/integrity/);
 assert.equal(canceled,1);
});

test('a short response cannot be parsed or used for the next reference request',async()=>{
 let requests=0;
 await assert.rejects(loadLiveHafsIndex({...options,fetcher:async()=>{requests++;return new Response(meta.subarray(0,meta.length-1));}}),/integrity/);
 assert.equal(requests,1);
});

test('abort during streaming settles immediately even if the body never supplies data',async()=>{
 const controller=new AbortController();let canceled=0,request;
 let started;
 const startedPromise=new Promise(r=>{started=r;});
 const stream=new ReadableStream({pull(){started();return never();},cancel(){canceled++;}},{highWaterMark:0});
 const loading=loadLiveHafsIndex({...options,idleTimeoutMs:10000,signal:controller.signal,fetcher:async(url,opt)=>{request=opt;return new Response(stream);}});
 await startedPromise;controller.abort();
 await assert.rejects(loading,{name:'AbortError'});
 assert.equal(request.signal.aborted,true);
 assert.equal(canceled,1);
});

test('a hung prepared cache falls back only to verified same-origin reference bytes',async()=>{
 const calls=[];
 await assert.rejects(loadLiveHafsIndex({...options,cacheStorage:{match:never},fetcher:async(url,opt)=>{
  calls.push([url.pathname,opt.credentials,opt.redirect]);return new Response(url.pathname.includes('page-index')?meta:'corrupt');
 }}),/integrity/);
 assert.deepEqual(calls,[
  ['/data/recitation-live-page-index.json','omit','error'],
  ['/vendor/tilawa/v251/assets/reference/ref-v3.json','omit','error']
 ]);
});

test('cancellation of a pending cache read cannot trigger a fallback fetch',async()=>{
 const controller=new AbortController();let matches=0,fetches=0,started;
 const waiting=new Promise(r=>{started=r;});
 const loading=loadLiveHafsIndex({...options,idleTimeoutMs:10000,signal:controller.signal,
  cacheStorage:{match(){matches++;started();return never();}},
  fetcher:async()=>{fetches++;return new Response(meta);}});
 await waiting;controller.abort();
 await assert.rejects(loading,{name:'AbortError'});
 assert.equal(matches,1);assert.equal(fetches,1);
});

test('page index digest is bounded before any reference request',async()=>{
 let digests=0,fetches=0;
 await assert.rejects(loadLiveHafsIndex({...options,cryptoRef:{subtle:{digest(){digests++;return never();}}},
  fetcher:async()=>{fetches++;return new Response(meta);}}),{name:'TimeoutError'});
 assert.equal(digests,1);assert.equal(fetches,1);
});

test('abort during metadata digest prevents parsing and reference lookup',async()=>{
 const controller=new AbortController();let entered,resolveDigest,fetches=0,matches=0;
 const reached=new Promise(r=>{entered=r;});
 const loading=loadLiveHafsIndex({...options,signal:controller.signal,idleTimeoutMs:10000,
  cryptoRef:{subtle:{digest(){entered();return new Promise(r=>{resolveDigest=r;});}}},
  cacheStorage:{match(){matches++;return undefined;}},
  fetcher:async()=>{fetches++;return new Response(meta);}});
 await reached;controller.abort();
 await assert.rejects(loading,{name:'AbortError'});
 resolveDigest(await crypto.subtle.digest('SHA-256',meta));await new Promise(r=>setImmediate(r));
 assert.equal(fetches,1);assert.equal(matches,0);
});

test('empty chunks cannot indefinitely postpone reference verification',async()=>{
 let reads=0,cancels=0;
 const response={ok:true,redirected:false,body:{getReader:()=>({
  read:async()=>{reads++;return reads>40?new Promise(()=>{}):{done:false,value:new Uint8Array(0)};},
  cancel(){cancels++;},releaseLock(){}
 })}};
 await assert.rejects(loadLiveHafsIndex({...options,fetcher:async()=>response}),/integrity/);
 assert.equal(cancels,1);assert.ok(reads<=32);
});

const {createLiveGraphicReader}=await import('../recitation-live-panel.mjs');
function graphicFixture(overrides={}){
 const states=[],revoked=[],signals=[];let id=0;
 const manifest={source:'Synthetic',license:'Test only',pages:Array.from({length:604},(_,i)=>({number:i+1,image:'fixture.png'}))};
 const reader=createLiveGraphicReader({idleTimeoutMs:30,
  loadManifest:async signal=>{signals.push(signal);return manifest;},
  loadPage:async (entry,signal)=>{signals.push(signal);return {bytes:new Uint8Array([0]).buffer};},
  createURL:()=>String(++id),revokeURL:u=>revoked.push(u),decodeImage:async url=>({url}),
  onState:s=>states.push(s),...overrides});
 return {reader,states,revoked,signals,manifest};
}
test('graphic manifest stall settles as unavailable; text reading can continue',async()=>{
 let signal;
 const f=graphicFixture({loadManifest:s=>{signal=s;return never();}});
 await f.reader.show(42);
 assert.equal(signal.aborted,true);
 assert.deepEqual(f.states.map(s=>s.state),['loading','unavailable']);
 assert.deepEqual(f.revoked,[]);
});
test('graphic page stall settles without an image URL',async()=>{
 let signal;
 const f=graphicFixture({loadPage:(_,s)=>{signal=s;return never();}});
 await f.reader.show(42);
 assert.equal(signal.aborted,true);assert.equal(f.states.at(-1).state,'unavailable');
 assert.deepEqual(f.revoked,[]);
});
test('stalled image decode releases the URL; retry of the same page can recover',async()=>{
 let resolveOld,shouldStall=true;
 const f=graphicFixture({decodeImage:url=>shouldStall?new Promise(r=>{resolveOld=r;}):Promise.resolve({url})});
 await f.reader.show(42);
 assert.equal(f.states.at(-1).state,'unavailable');assert.deepEqual(f.revoked,['1']);
 shouldStall=false;await f.reader.show(42);
 resolveOld({url:'1'});await new Promise(r=>setImmediate(r));
 assert.deepEqual(f.states.filter(s=>s.state==='ready').map(s=>s.image.url),['2']);
 f.reader.clear();assert.deepEqual(f.revoked,['1','2']);
});
test('changing page immediately settles the previous non-cooperative graphic request',async()=>{
 let entered;
 const received=new Promise(r=>{entered=r;});
 const f=graphicFixture({idleTimeoutMs:10000,decodeImage:url=>url==='1'?(entered(),never()):Promise.resolve({url})});
 const old=f.reader.show(42);await received;await f.reader.show(604);await old;
 assert.deepEqual(f.revoked,['1']);
 assert.deepEqual(f.states.filter(s=>s.state==='ready').map(s=>s.number),[604]);
 f.reader.clear();assert.deepEqual(f.revoked,['1','2']);
});

test('cancellation of a pending cached reference digest cannot trigger a fallback fetch',async()=>{
 const controller=new AbortController();let entered,resolveDigest,fetches=0,matches=0;
 const reached=new Promise(r=>{entered=r;});
 const loading=loadLiveHafsIndex({...options,signal:controller.signal,idleTimeoutMs:10000,
  cryptoRef:{subtle:{digest(algorithm,bytes){
   if(bytes.byteLength===meta.length)return crypto.subtle.digest(algorithm,bytes);
   entered();return new Promise(r=>{resolveDigest=r;});
  }}},
  cacheStorage:{match(){matches++;return new Response(new Uint8Array(8517268));}},
  fetcher:async()=>{fetches++;return new Response(meta);}});
 await reached;controller.abort();await assert.rejects(loading,{name:'AbortError'});
 resolveDigest(new ArrayBuffer(32));await new Promise(r=>setImmediate(r));
 assert.equal(fetches,1);assert.equal(matches,1);
});

test('reference integrity failure never opens the shared model cache',async()=>{
 let opens=0;const cacheStorage={match:async()=>undefined,open:async()=>{opens++;}};
 const corrupt=new Uint8Array(8517268);
 await assert.rejects(loadLiveHafsIndex({...options,idleTimeoutMs:1000,cacheStorage,
  fetcher:async url=>new Response(url.pathname.includes('page-index')?meta:corrupt)}),/integrity/);
 assert.equal(opens,0);
});
test('structural validation precedes any cache write even after a simulated digest success',async()=>{
 // Deliberately invalid synthetic JSON, never a substitute for the real reference.
 const invalid=new Uint8Array(8517268).fill(32);invalid.set(new TextEncoder().encode('{}'));
 const {MODEL_RESOURCES}=await import('../recitation-v251-prep.mjs');
 const hash=MODEL_RESOURCES.find(r=>r.path==='reference/ref-v3.json').sha256;
 let opens=0;
 const cryptoRef={subtle:{digest:(algorithm,bytes)=>bytes.byteLength===meta.length?
  crypto.subtle.digest(algorithm,bytes):Promise.resolve(Uint8Array.from(hash.match(/../g),v=>parseInt(v,16)).buffer)}};
 await assert.rejects(loadLiveHafsIndex({...options,idleTimeoutMs:1000,cryptoRef,
  cacheStorage:{match:async()=>undefined,open:async()=>{opens++;}},
  fetcher:async url=>new Response(url.pathname.includes('page-index')?meta:invalid)}),/Invalid Hafs sources/);
 assert.equal(opens,0);
});
