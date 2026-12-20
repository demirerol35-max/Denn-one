import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadLiveHafsIndex} from '../recitation-live-panel.mjs';
const meta=readFileSync(new URL('../data/recitation-live-page-index.json',import.meta.url));
const ref=readFileSync(new URL('../vendor/tilawa/v251/assets/reference/ref-v3.json',import.meta.url));
const options={baseURL:'https://example.test/vision.html',cacheStorage:null};
const fake=(metaBytes=meta,refBytes=ref)=>{const calls=[];return {calls,fetcher:async url=>{calls.push(url.href);return new Response(url.pathname.endsWith('.json')&&url.pathname.includes('page-index')?metaBytes:refBytes);}};};
test('verified real index and reference loaded from same-origin pinned paths',async()=>{const f=fake();const index=await loadLiveHafsIndex({...options,fetcher:f.fetcher});assert.equal(index.verse(2,255).page,42);assert.equal(index.verse(113,1).page,604);assert.deepEqual(f.calls,['https://example.test/data/recitation-live-page-index.json','https://example.test/vendor/tilawa/v251/assets/reference/ref-v3.json']);});
test('offline prepared model cache is verified and reused without a model fetch',async()=>{const f=fake();const cacheStorage={match:async(url,opt)=>{assert.equal(url,'https://tilawa.models/reference/ref-v3.json');assert.equal(opt.cacheName,'noor-tilawa-v251-models');return new Response(ref);}};assert.equal((await loadLiveHafsIndex({...options,fetcher:f.fetcher,cacheStorage})).verse(1,1).page,1);assert.equal(f.calls.length,1);});
test('corrupt page index or reference is rejected, never rendered',async()=>{const corruptMeta=Buffer.from(meta);corruptMeta[120]^=1;const corruptRef=Buffer.from(ref);corruptRef[120]^=1;await assert.rejects(loadLiveHafsIndex({...options,...fake(corruptMeta)}),/integrity/);await assert.rejects(loadLiveHafsIndex({...options,...fake(meta,corruptRef)}),/integrity/);});
test('bad cached reference falls back only to a newly verified same-origin reference',async()=>{const f=fake();const index=await loadLiveHafsIndex({...options,fetcher:f.fetcher,cacheStorage:{match:async()=>new Response('invalid')}});assert.equal(f.calls.length,2);assert.equal(index.page(604).at(-1).surah,114);});
test('an already-aborted load never requests data',async()=>{const f=fake();const controller=new AbortController();controller.abort();await assert.rejects(loadLiveHafsIndex({...options,...f,signal:controller.signal}),{name:'AbortError'});assert.equal(f.calls.length,0);});
test('free navigation does not consume an armed consented passage trace',async()=>{
 const {armBetaTrace,betaTraceStatus,clearBetaTrace,readBetaTrace}=await import('../recitation-core.mjs');const {LiveMushaf}=await import('../recitation-live-mushaf.mjs');const f=fake();const index=await loadLiveHafsIndex({...options,fetcher:f.fetcher});const live=new LiveMushaf(index);
 try{armBetaTrace();assert.equal(betaTraceStatus(),'armed');assert.equal(live.accept({type:'position',v:1,referenceVersion:'ref-v3',timeMs:1,state:'locked',observed:[{word:{surah:1,ayah:1,word:1},confidence:.9}]}),true);assert.equal(betaTraceStatus(),'armed');assert.equal(readBetaTrace(),null);}finally{clearBetaTrace();}
});
