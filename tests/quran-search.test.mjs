import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeQuranSearch,matchesQuranSearch,parseQuranReference} from '../quran-search.mjs';
test('search ignores accents and Arabic vowel marks without changing source',()=>{
 const source='رَحْمَٰن';
 assert.equal(normalizeQuranSearch(source),'رحمن');
 assert.equal(source,'رَحْمَٰن');
 assert.equal(normalizeQuranSearch('Miséricorde'),'misericorde');
 assert.equal(normalizeQuranSearch('FÂTIHA'),'fatiha');
 assert.equal(normalizeQuranSearch('Işık'),'isik');
});
test('search supports multiple tokens and rejects missing terms',()=>{
 assert.equal(matchesQuranSearch('fatiha misericorde',['Al-Fâtiha','Miséricorde']),true);
 assert.equal(matchesQuranSearch('رحمن',['رَحْمَٰن']),true);
 assert.equal(matchesQuranSearch('fatiha absent',['Al-Fâtiha']),false);
});
test('references accept Western and Eastern digits and reject invalid bounds',()=>{
 for(const q of ['2:255','٢:٢٥٥','۲:۲۵۵','2 . 255'])assert.deepEqual(parseQuranReference(q),{surah:2,verse:255});
 for(const q of ['0:1','115:1','2:0','2:287','abc','2:1:3'])assert.equal(parseQuranReference(q),null);
});

import {recitationSearchPosition} from '../quran-search.mjs';
import {readFileSync} from 'node:fs';
const counts=JSON.parse(readFileSync(new URL('../data/quran-divisions.json',import.meta.url),'utf8')).verseCounts;
const position=(surah,ayah,word=1,state='locked')=>({type:'position',state,observed:[{word:{surah,ayah,word}}]});
test('free recitation accepts locked positions across different surahs',()=>{
 assert.deepEqual(recitationSearchPosition(position(112,1),counts),{surah:112,verse:1,word:1});
 assert.deepEqual(recitationSearchPosition(position(2,255,3),counts),{surah:2,verse:255,word:3});
});
test('free recitation rejects uncertain or invalid positions',()=>{
 for(const event of [position(112,1,1,'uncertain'),position(112,5),position(115,1),position(1,0),position(1,1,0),position(1,1,1.5),{type:'checker',state:'locked'},null])assert.equal(recitationSearchPosition(event,counts),null);
 assert.equal(recitationSearchPosition(position(1,1),[]),null);
});

import {startRecitationSearch} from '../quran-search.mjs';
function fakeRecitation(){
 const calls=[];let emit;
 const session={subscribe(fn){emit=fn},dispose(){calls.push('session')}};
 const engine={startFreeRecitation:()=>session,listen:async()=>({stop:async()=>{calls.push('mic')}}),dispose:async()=>{calls.push('engine')}};
 // Page input boundary: the search owns this stream, not the SDK.
 const tracks=[],contexts=[];
 const devices={async getUserMedia(){const track=Object.assign(new EventTarget(),{readyState:'live',stop(){this.readyState='ended'}});tracks.push(track);return {getAudioTracks:()=>[track],getTracks:()=>[track]}}};
 class Context{constructor(){this.state='running';contexts.push(this)}async close(){this.state='closed'}}
 return {calls,engine,tracks,contexts,emit:e=>emit(e),options:{devices,Context,load:async()=>({createTilawa:async()=>engine}),fetcher:async()=>({ok:true,json:async()=>({verseCounts:counts})})}};
}
test('recitation search stops microphone and disposes resources exactly once',async()=>{
 const f=fakeRecitation(),positions=[];const handle=await startRecitationSearch({...f.options,onPosition:p=>positions.push(p)});
 f.emit(position(112,1));f.emit(position(112,1,2));f.emit(position(112,2));assert.equal(positions.length,2);
 await Promise.all([handle.stop(),handle.stop()]);f.emit(position(112,3));assert.equal(positions.length,2);assert.ok(f.tracks.length===1&&f.tracks[0].readyState==='ended'&&f.contexts.every(c=>c.state==='closed'));assert.deepEqual(f.calls,['mic','session','engine']);
});
test('abort while microphone permission is pending releases late microphone',async()=>{
 const f=fakeRecitation(),controller=new AbortController();let release,entered;const ready=new Promise(r=>entered=r);
 f.engine.listen=()=>new Promise(r=>{release=r;entered()});
 const pending=startRecitationSearch({...f.options,signal:controller.signal});await ready;controller.abort();release({stop:async()=>{f.calls.push('mic')}});
 await assert.rejects(pending,{name:'AbortError'});
 // Cancellation no longer waits for the prompt: only the order may differ.
 assert.deepEqual([...f.calls].sort(),['engine','mic','session']);assert.ok(f.tracks.every(t=>t.readyState==='ended'));
});
test('already aborted search never loads engine',async()=>{
 const controller=new AbortController();controller.abort();await assert.rejects(startRecitationSearch({signal:controller.signal,load:()=>{throw Error('unexpected load')}}),{name:'AbortError'});
});

// R2: the real SDK stops the tracks first, then waits for every queued
// inference. A processor that never settles must not hold the search open,
// because the page keeps Smart Recitation blocked until stop() returns.
const settles=(promise,ms)=>Promise.race([promise.then(()=>'settled',()=>'settled'),new Promise(r=>setTimeout(()=>r('blocked'),ms))]);
test('a hung inference drain is bounded and still disposes the session and engine once',async()=>{
 const f=fakeRecitation();f.engine.listen=async()=>({stop:()=>{f.calls.push('mic');return new Promise(()=>{});}});
 const handle=await startRecitationSearch({...f.options,cleanupTimeoutMs:20});
 assert.equal(await settles(handle.stop(),1000),'settled');
 assert.deepEqual(f.calls,['mic','session','engine']);
});
test('a failed microphone stop or session disposal cannot prevent engine disposal',async()=>{
 const f=fakeRecitation();f.engine.listen=async()=>({stop:async()=>{f.calls.push('mic');throw Error('stop');}});
 const session=f.engine.startFreeRecitation();session.dispose=()=>{f.calls.push('session');throw Error('dispose');};
 const handle=await startRecitationSearch({...f.options,cleanupTimeoutMs:20});
 assert.equal(await settles(handle.stop(),1000),'settled');assert.deepEqual(f.calls,['mic','session','engine']);
});
test('a second search never allocates an engine before the previous disposal is confirmed',async()=>{
 const f=fakeRecitation(),gate=Promise.withResolvers();let created=0;
 f.engine.dispose=()=>gate.promise;f.options.load=async()=>({createTilawa:async()=>{created++;return f.engine;}});
 const first=await startRecitationSearch({...f.options,cleanupTimeoutMs:20});
 try{
  assert.equal(await settles(first.stop(),1000),'settled');
  await assert.rejects(startRecitationSearch({...f.options,cleanupTimeoutMs:20}),/engine-release-pending/);
  assert.equal(created,1);
 }finally{gate.resolve();}
 await new Promise(r=>setTimeout(r,0));
 const third=await startRecitationSearch({...f.options,cleanupTimeoutMs:20});assert.equal(created,2);await third.stop();
});
test('search audio waiting for a slow processor is bounded and reported instead of growing',async()=>{
 const f=fakeRecitation(),session=f.engine.startFreeRecitation();let accepted=0,errors=0,push;
 session.pushAudio=()=>{accepted++;return new Promise(()=>{});};
 f.engine.listen=async s=>{push=samples=>s.pushAudio(samples,16000);return {stop:async()=>{f.calls.push('mic');}};};
 const handle=await startRecitationSearch({...f.options,cleanupTimeoutMs:20,onError:()=>{errors++;}});
 for(let i=0;i<900;i++)push(new Float32Array(1600)).catch(()=>{}); // 90 s
 await new Promise(r=>setTimeout(r,0));
 assert.ok(accepted<=40,'accepted '+accepted/10+' s of unprocessed audio');assert.equal(errors,1);
 await handle.stop();
});

test('cancelling while audio start-up never settles frees the live microphone and the engine',async()=>{
 // Mobile browsers may leave AudioContext.resume() pending after a long load.
 const f=fakeRecitation(),controller=new AbortController(),entered=Promise.withResolvers();
 f.engine.listen=()=>{entered.resolve();return new Promise(()=>{});};
 const pending=startRecitationSearch({...f.options,signal:controller.signal,cleanupTimeoutMs:20});await entered.promise;controller.abort();
 assert.equal(await settles(pending,1000),'settled');assert.ok(f.calls.includes('engine'));
 assert.ok(f.tracks.every(t=>t.readyState==='ended'));
});

test('cancelling while the search model is still loading releases the UI but guards late disposal',async()=>{
 const f=fakeRecitation(),controller=new AbortController(),entered=Promise.withResolvers(),gate=Promise.withResolvers();let progress,progressEvents=0;
 const pending=startRecitationSearch({...f.options,signal:controller.signal,cleanupTimeoutMs:20,onProgress:()=>{progressEvents++},load:async()=>({createTilawa:options=>{progress=options.onProgress;entered.resolve();return gate.promise}})});
 await entered.promise;controller.abort();
 try{
  assert.equal(await settles(pending,150),'settled','model loading must not hold the search UI open');
  await assert.rejects(pending,{name:'AbortError'});assert.equal(f.tracks.length,0);assert.ok(f.contexts.every(c=>c.state==='closed'));
  progress?.({fraction:1});assert.equal(progressEvents,0,'cancelled progress must not update the page');
  let created=0;
  await assert.rejects(startRecitationSearch({...f.options,cleanupTimeoutMs:20,load:async()=>({createTilawa:async()=>{created++;return f.engine}})}),/engine-release-pending/);
  assert.equal(created,0);
 }finally{gate.resolve(f.engine);await pending.catch(()=>{});}
 await new Promise(r=>setTimeout(r,0));assert.deepEqual(f.calls,['engine']);
 const next=await startRecitationSearch({...f.options,cleanupTimeoutMs:20});await next.stop();
});

test('cancelling during a stalled index response releases the UI and never imports the model later',async()=>{
 const f=fakeRecitation(),controller=new AbortController(),requested=Promise.withResolvers(),gate=Promise.withResolvers();let imports=0;
 const pending=startRecitationSearch({...f.options,signal:controller.signal,cleanupTimeoutMs:20,fetcher:()=>{requested.resolve();return gate.promise},load:async()=>{imports++;return {createTilawa:async()=>f.engine}}});
 await requested.promise;controller.abort();
 try{
  assert.equal(await settles(pending,150),'settled');await assert.rejects(pending,{name:'AbortError'});assert.ok(f.contexts.every(c=>c.state==='closed'));
 }finally{gate.resolve({ok:true,json:async()=>({verseCounts:counts})});await pending.catch(()=>{});}
 await new Promise(r=>setTimeout(r,0));assert.equal(imports,0);assert.equal(f.tracks.length,0);
});

import {RecitationCapture,RecitationEngineKeeper,pageRecitationEngineKeeper} from '../recitation-capture.mjs';
test('search to smart recitation waits for actual disposal of the search model',async()=>{
 const shared=new RecitationEngineKeeper({cleanupTimeoutMs:25}),search=fakeRecitation(),practice=fakeRecitation(),gate=Promise.withResolvers();
 search.engine.dispose=()=>gate.promise;
 const handle=await startRecitationSearch({...search.options,engineKeeper:shared,cleanupTimeoutMs:25});
 const first=new RecitationCapture({engineKeeper:shared,nativeBridge:null,cleanupTimeoutMs:25});let allocated=0;
 try{
  await handle.stop();assert.ok(search.tracks.every(t=>t.readyState==='ended'));
  await assert.rejects(first.load(async()=>{allocated++;return practice.engine}),/engine-release-pending/);assert.equal(allocated,0);
 }finally{gate.resolve();await first.close();await handle.stop();await shared.release();}
 const next=new RecitationCapture({engineKeeper:shared,nativeBridge:null});await next.load(async()=>{allocated++;return practice.engine});assert.equal(allocated,1);await next.close();await shared.release();
});

test('smart recitation to search disposes the retained model before creating the different search model',async()=>{
 const shared=new RecitationEngineKeeper({cleanupTimeoutMs:25}),practice=fakeRecitation(),search=fakeRecitation(),gate=Promise.withResolvers();
 practice.engine.dispose=()=>gate.promise;
 const capture=new RecitationCapture({engineKeeper:shared,nativeBridge:null,cleanupTimeoutMs:25});await capture.load(async()=>practice.engine);await capture.close();assert.equal(shared.holding,true);
 let allocated=0;const options={...search.options,engineKeeper:shared,cleanupTimeoutMs:25,load:async()=>({createTilawa:async()=>{allocated++;return search.engine}})};
 let unexpected;try{
  await assert.rejects(async()=>{unexpected=await startRecitationSearch(options)},/engine-release-pending/);assert.equal(allocated,0);assert.equal(search.tracks.length,0);
 }finally{gate.resolve();await unexpected?.stop();await shared.release();}
 const handle=await startRecitationSearch(options);assert.equal(allocated,1);await handle.stop();assert.equal(shared.holding,false);assert.deepEqual(search.calls,['mic','session','engine']);
});


test('the actual default search and page keeper exclude each other while a capture is active',async()=>{
 const search=fakeRecitation(),practice=fakeRecitation();
 const handle=await startRecitationSearch(search.options);
 const first=new RecitationCapture({engineKeeper:pageRecitationEngineKeeper,nativeBridge:null});
 let allocated=0;try{
  await assert.rejects(first.load(async()=>{allocated++;return practice.engine}),/engine-release-pending/);assert.equal(allocated,0);assert.equal(search.tracks[0].readyState,'live');
 }finally{await first.close();await handle.stop();}
 const next=new RecitationCapture({engineKeeper:pageRecitationEngineKeeper,nativeBridge:null});await next.load(async()=>practice.engine);
 let unexpected;try{
  await assert.rejects(async()=>{unexpected=await startRecitationSearch({...search.options,load:async()=>({createTilawa:async()=>{allocated++;return search.engine}})})},/engine-release-pending/);
  assert.equal(allocated,0);
 }finally{await unexpected?.stop();await next.close();await pageRecitationEngineKeeper.release();}
});
