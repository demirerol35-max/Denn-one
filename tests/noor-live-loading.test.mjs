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
