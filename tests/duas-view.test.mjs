import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {DUA_TOPICS,EXTRA_DUAS,normalizeDua,matchesDua} from '../duas-view.mjs';
test('the five existing invocation topics remain distinct',()=>{
 assert.equal(Object.keys(DUA_TOPICS).length,5);
 assert.equal(new Set(Object.values(DUA_TOPICS)).size,5);
});
test('search handles Arabic vocalization and European accents',()=>{
 assert.equal(normalizeDua('رَبِّ زِدْنِي عِلْمًا','ar'),'رب زدني علما');
 assert.equal(normalizeDua('PARDÓN','fr'),'pardon');
 assert.equal(normalizeDua('İLİM','tr'),'ilim');
 assert.equal(matchesDua('Demander le pardon et la miséricorde','forgiveness','pardon misericorde','all','fr'),true);
 assert.equal(matchesDua('Demander le pardon et la miséricorde','forgiveness','pardon','family','fr'),false);
 assert.equal(matchesDua('رَبِّ زِدْنِي عِلْمًا','knowledge','زدني علما','all','ar'),true);
 assert.equal(matchesDua('Famille','family','','all','fr'),true);
});

test('new Quranic excerpts have unique references and five complete language entries',()=>{
 assert.ok(EXTRA_DUAS.length>=5);
 assert.equal(new Set(EXTRA_DUAS.map(x=>x.ref)).size,EXTRA_DUAS.length);
 for(const entry of EXTRA_DUAS){
  assert.match(entry.ref,/^\d+:\d+$/);assert.match(entry.arabic,/\p{Script=Arabic}/u);
  for(const lang of ['fr','en','tr','de','ar']){assert.ok(entry.title[lang]?.trim());assert.ok(entry.meaning[lang]?.trim())}
 }
});

import {DUA_REFS,DUA_LATIN,DUA_FAVORITES_KEY,sanitizeDuaFavorites,readDuaFavorites,toggleDuaFavorite} from '../duas-preferences.mjs';
import {collectQuranProgress,restoreQuranProgress} from '../privacy/quran-progress.mjs';
function memoryStorage(initial={}){
 const data=new Map(Object.entries(initial));return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key)};
}
test('all catalogue invocations have stable references and optional Latin reading aids',()=>{
 assert.ok(DUA_REFS.length>=24);assert.equal(DUA_REFS.length,5+EXTRA_DUAS.length+DAILY_DUAS.length);
 assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
 for(const ref of DUA_REFS)assert.ok(DUA_LATIN[ref]?.trim());
 assert.equal(DUA_LATIN['20:114'],'Rabbi zidnī ʿilmā');
});
test('favorites toggle locally, de-duplicate and reject invalid data',()=>{
 const storage=memoryStorage();
 assert.deepEqual(readDuaFavorites(storage),[]);
 assert.deepEqual(toggleDuaFavorite(storage,'20:114'),['20:114']);
 assert.deepEqual(readDuaFavorites(storage),['20:114']);
 assert.deepEqual(toggleDuaFavorite(storage,'21:87'),['20:114','21:87']);
 assert.deepEqual(toggleDuaFavorite(storage,'20:114'),['21:87']);
 assert.throws(()=>toggleDuaFavorite(storage,'unknown'));
 assert.equal(sanitizeDuaFavorites('["21:87","21:87","99:99"]'),'["21:87"]');
 assert.throws(()=>sanitizeDuaFavorites('[{"ref":"21:87"}]'));
 assert.throws(()=>sanitizeDuaFavorites('["<script>"]'));
});
test('private progress backup includes favorites, validates restore and preserves old backups',()=>{
 const original=memoryStorage({[DUA_FAVORITES_KEY]:'["21:87","21:87"]','deen-quran-last':'2','deen-account-token':'secret'});
 const backup=collectQuranProgress(original);
 assert.equal(backup.reading[DUA_FAVORITES_KEY],'["21:87"]');
 assert.equal(backup.reading['deen-account-token'],undefined);
 const target=memoryStorage({[DUA_FAVORITES_KEY]:'["20:114"]'});
 restoreQuranProgress(target,{reading:{'deen-quran-last':'3'}});
 assert.deepEqual(readDuaFavorites(target),['20:114']);
 restoreQuranProgress(target,backup);
 assert.deepEqual(readDuaFavorites(target),['21:87']);
 assert.throws(()=>restoreQuranProgress(target,{reading:{'deen-quran-last':'4',[DUA_FAVORITES_KEY]:'["bad"]'}}));
 assert.equal(target.getItem('deen-quran-last'),'2');
 assert.deepEqual(readDuaFavorites(target),['21:87']);
});

import {DAILY_DUAS,DAILY_DUA_TOPICS,dailyDuaUrl,dailyDuaSourceLabel} from '../duas-daily.mjs';
test('daily invocations have unique stable IDs, verified collection references and all languages',()=>{
 assert.ok(DAILY_DUAS.length>=14);
 assert.ok(Object.keys(DAILY_DUA_TOPICS).length>=7);
 for(const item of DAILY_DUAS){
  assert.ok(DUA_REFS.includes(item.ref));
  assert.ok(Object.hasOwn(DAILY_DUA_TOPICS,item.topic));
  assert.match(dailyDuaUrl(item),/^https:\/\/sunnah\.com\/(bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah|hisn):\d+[a-z]?$/);
  for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]?.trim());assert.ok(item.meaning[lang]?.trim())}
 }
 assert.equal(dailyDuaUrl({source:'https://example.com'}),null);
 assert.equal(DAILY_DUAS.find(x=>x.ref==='bukhari:5376-meal').instruction,true);
});
test('daily favorites survive private backup alongside existing Quran favorites',()=>{
 const storage=memoryStorage({[DUA_FAVORITES_KEY]:'["21:87"]'});
 assert.deepEqual(toggleDuaFavorite(storage,'bukhari:6325-wake'),['21:87','bukhari:6325-wake']);
 const target=memoryStorage();restoreQuranProgress(target,collectQuranProgress(storage));
 assert.deepEqual(readDuaFavorites(target),['21:87','bukhari:6325-wake']);
 assert.throws(()=>sanitizeDuaFavorites('["https://example.com"]'));
});

test('new daily references keep the source type and exact collection number',()=>{
 for(const [id,url] of [['muslim:2734a-meal','https://sunnah.com/muslim:2734a'],['bukhari:6369-worry','https://sunnah.com/bukhari:6369'],['muslim:2721a-guidance','https://sunnah.com/muslim:2721a']]){const item=DAILY_DUAS.find(x=>x.ref===id);assert.ok(item);assert.equal(dailyDuaUrl(item),url);assert.ok(DUA_REFS.includes(id))}
});

import {duaRecording,DUA_RECORDINGS,matchedRecording,normalizeRecordingText} from '../duas-audio.mjs';
test('licensed audio preserves reviewed recordings, fixed sources and licence',()=>{
 assert.ok(Object.keys(DUA_RECORDINGS).length>=8);
 for(const [ref,file] of [['bukhari:6325-wake','OD-001'],['muslim:2708a-stay','OD-216'],['2:201','OD-235'],['muslim:2691-praise','OD-254'],['bukhari:6115-anger','OD-193'],['21:87','OD-124'],['muslim:2726a-morning','OD-094'],['bukhari:834-pardon','OD-057']]){
  const recording=duaRecording(ref);
  assert.equal(recording.url,'https://audio.opendua.org/hisn/v0.0.3/'+file+'.mp3');
  assert.equal(recording.license,'https://opendua.org/licence/audio');
  assert.equal(recording.credit,'Recitation by Muhammad Jumah for OpenDua.');
  assert.ok(DUA_REFS.includes(ref));
  assert.equal(matchedRecording(ref,recording.arabic),recording);
  assert.equal(matchedRecording(ref,'غير مطابق'),null);
 }
 assert.equal(duaRecording('bukhari:6325-wake').source,'https://opendua.org/dua/when-you-wake-up-1');
 for(const ref of ['__proto__','constructor','https://evil.example','unknown'])assert.equal(duaRecording(ref),null);
});
test('audio matching ignores typography but rejects differences in words or order',()=>{
 assert.equal(normalizeRecordingText('﴿رَبَّنَا آتِنَا﴾'),'ربناآتنا');
 for(const item of DAILY_DUAS.filter(x=>['bukhari:6325-wake','muslim:2708a-stay','muslim:2691-praise','bukhari:6115-anger'].includes(x.ref)))assert.ok(matchedRecording(item.ref,item.arabic));
 assert.ok(matchedRecording('2:201','رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ'));
 assert.equal(matchedRecording('2:201','رَبَّنَا وَقِنَا عَذَابَ النَّارِ'),null);
});

import {DUA_AUDIO_CACHE,MAX_DUA_AUDIO_BYTES,savedDuaAudio,downloadDuaAudio,removeDuaAudio} from '../duas-audio.mjs';
function fakeAudioCache(){
 const files=new Map();
 return {files,storage:{open:async name=>{assert.equal(name,DUA_AUDIO_CACHE);return {match:async url=>files.get(url)?.clone(),put:async(url,response)=>{files.set(url,response.clone())},delete:async url=>files.delete(url)}}}};
}
// Synthetic header fixture: verifies caching, not real MP3 decoding or recitation.
const fixture=()=>new Response(new Uint8Array([73,68,51,3,0,0,0,0,0,0]),{headers:{'content-type':'audio/mpeg'}});
test('explicit dua audio download uses fixed URL and can be reopened and removed',async()=>{
 const {files,storage}=fakeAudioCache(),ref='bukhari:6325-wake';
 assert.equal(await savedDuaAudio(ref,storage),null);
 let requests=0;
 const blob=await downloadDuaAudio(ref,{cacheStorage:storage,fetcher:async(url,options)=>{
  requests++;assert.equal(url,duaRecording(ref).url);assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.mode,'cors');assert.equal(options.referrerPolicy,'no-referrer');return fixture();
 }});
 assert.equal(requests,1);assert.equal(blob.type,'audio/mpeg');assert.equal(files.size,1);
 assert.equal((await savedDuaAudio(ref,storage)).size,blob.size);
 assert.equal(await savedDuaAudio('2:201',storage),null);
 assert.equal(await removeDuaAudio(ref,storage),true);
 assert.equal(await savedDuaAudio(ref,storage),null);
});
test('dua audio refuses unknown, oversized, invalid and cancelled downloads without storing them',async()=>{
 const {files,storage}=fakeAudioCache(),ref='2:201';
 await assert.rejects(downloadDuaAudio('https://evil.example',{cacheStorage:storage,fetcher:()=>{throw Error('must not fetch')}}),/Unknown recording/);
 for(const response of [
  new Response('html',{headers:{'content-type':'text/html'}}),
  new Response('not mp3',{headers:{'content-type':'audio/mpeg'}}),
  new Response(new Uint8Array(MAX_DUA_AUDIO_BYTES+1),{headers:{'content-type':'audio/mpeg'}}),
  new Response('too large',{headers:{'content-type':'audio/mpeg','content-length':String(MAX_DUA_AUDIO_BYTES+1)}}),
  new Response(null,{status:503})
 ])await assert.rejects(downloadDuaAudio(ref,{cacheStorage:storage,fetcher:async()=>response}));
 const abort=new AbortController();abort.abort();
 await assert.rejects(downloadDuaAudio(ref,{cacheStorage:storage,signal:abort.signal,fetcher:async()=>fixture()}),{name:'AbortError'});
 assert.equal(files.size,0);
});

test('new daily texts preserve existing source identifiers and repetition guidance',()=>{
 for(const [id,url] of [['bukhari:6115-anger','https://sunnah.com/bukhari:6115'],['muslim:918a-trial','https://sunnah.com/muslim:918a'],['bukhari:614-adhan','https://sunnah.com/bukhari:614'],['muslim:2691-praise','https://sunnah.com/muslim:2691']]){const item=DAILY_DUAS.find(x=>x.ref===id);assert.ok(item);assert.equal(dailyDuaUrl(item),url);assert.ok(DUA_REFS.includes(id))}
 assert.match(DAILY_DUAS.find(x=>x.ref==='muslim:2691-praise').meaning.fr,/cent fois/);
});

test('V75 adds four distinct prayer and forgiveness references without losing older entries',()=>{
 for(const [id,topic] of [['muslim:591-peace','prayer'],['bukhari:6306-forgiveness','forgiveness'],['muslim:2722-purify','faith'],['muslim:2702a-repent','forgiveness']]){
  const item=DAILY_DUAS.find(x=>x.ref===id);assert.ok(item);assert.equal(item.topic,topic);assert.ok(DUA_REFS.includes(id));assert.ok(item.latin);
 }
 assert.ok(DUA_REFS.length>=28);
 assert.equal(DAILY_DUAS.find(x=>x.ref==='muslim:2702a-repent').instruction,true);
});


test('V76 anger and Yunus recordings retain exact text and distinct source URLs',()=>{
 const anger=DAILY_DUAS.find(x=>x.ref==='bukhari:6115-anger');
 assert.equal(matchedRecording(anger.ref,anger.arabic)?.source,'https://opendua.org/dua/anger');
 assert.equal(matchedRecording('21:87','لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ')?.source,'https://opendua.org/dua/anguish-3');
 assert.equal(matchedRecording('21:87','لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ'),null);
});


test('V77 preserves 32 invocations and adds health, children and faith with authentic references',()=>{
 assert.ok(DUA_REFS.length>=32);
 for(const [id,topic,source] of [["bukhari:5743-healing","health","bukhari:5743"],["bukhari:3371-children","protection","bukhari:3371"],["muslim:2720-life","faith","muslim:2720"],["muslim:2739-blessings","health","muslim:2739"]]){
 const item=DAILY_DUAS.find(x=>x.ref===id);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(id));assert.ok(item.latin);for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);}if(duaRecording(id))assert.equal(matchedRecording(id,item.arabic),duaRecording(id));
 }
});


test('V78 preserves 36 invocations and the morning audio matches its Arabic formula',()=>{
 assert.ok(DUA_REFS.length>=36);
 for(const [id,topic,source] of [["bukhari:1166-istikhara","faith","bukhari:1166"],["muslim:2713a-debt","protection","muslim:2713a"],["muslim:2726a-morning","morning","muslim:2726a"],["muslim:2725a-guidance","faith","muslim:2725a"]]){const item=DAILY_DUAS.find(x=>x.ref===id);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(id));for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);}}
 const morning=DAILY_DUAS.find(x=>x.ref==='muslim:2726a-morning');assert.equal(matchedRecording(morning.ref,morning.arabic)?.url,'https://audio.opendua.org/hisn/v0.0.3/OD-094.mp3');assert.match(morning.meaning.fr,/trois répétitions/);assert.match(DAILY_DUAS.find(x=>x.ref==='bukhari:1166-istikhara').meaning.fr,/deux unités/);assert.match(DAILY_DUAS.find(x=>x.ref==='muslim:2713a-debt').meaning.fr,/Extrait/);
});


test('V79 retains 40 invocations with morning, evening and bedtime provenance',()=>{
 assert.ok(DUA_REFS.length>=40);
 for(const [id,topic,source] of [["muslim:2723a-evening","evening","muslim:2723a"],["muslim:2723b-morning","morning","muslim:2723b"],["bukhari:6311-surrender","sleep","bukhari:6311"],["bukhari:6320-bed","sleep","bukhari:6320"]]){const item=DAILY_DUAS.find(x=>x.ref===id);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(id));assert.ok(item.latin);for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);}if(duaRecording(id))assert.equal(matchedRecording(id,item.arabic),duaRecording(id));}
 assert.match(DAILY_DUAS.find(x=>x.ref==='muslim:2723a-evening').meaning.fr,/Début/);assert.match(DAILY_DUAS.find(x=>x.ref==='muslim:2723b-morning').meaning.fr,/Extrait/);assert.match(DAILY_DUAS.find(x=>x.ref==='bukhari:6311-surrender').arabic,/وَبِنَبِيِّكَ/);
});

import {DHIKR_TARGETS,DHIKR_STORAGE_KEY,dhikrLocalDay,normalizeDhikrDay,changeDhikrDay} from '../duas-view.mjs';
test('V80 daily manual dhikr targets are limited to three sourced catalogue entries',()=>{
 assert.deepEqual(DHIKR_TARGETS,{'muslim:2691-praise':100,'muslim:2702a-repent':100,'muslim:2726a-morning':3});
 for(const ref of Object.keys(DHIKR_TARGETS))assert.ok(DUA_REFS.includes(ref));
 assert.equal(dhikrLocalDay(new Date(2026,11,10,23,59)),'2026-12-10');
 assert.equal(dhikrLocalDay(new Date(2026,11,11,0,0)),'2026-12-11');
});
test('V80 count clamps, undoes, resets only the chosen counter and discards prior-day progress',()=>{
 const day='2026-12-10',morning='muslim:2726a-morning',praise='muslim:2691-praise';
 let state=normalizeDhikrDay(null,day);
 for(let i=0;i<5;i++)state=changeDhikrDay(state,day,morning,'add');
 assert.equal(state.counts[morning],3);
 state=changeDhikrDay(state,day,praise,'add');state=changeDhikrDay(state,day,morning,'undo');
 assert.equal(state.counts[morning],2);assert.equal(state.counts[praise],1);
 state=changeDhikrDay(state,day,morning,'reset');state=changeDhikrDay(state,day,morning,'undo');
 assert.equal(state.counts[morning],0);assert.equal(state.counts[praise],1);
 const storage=memoryStorage();storage.setItem(DHIKR_STORAGE_KEY,JSON.stringify(state));
 assert.deepEqual(normalizeDhikrDay(storage.getItem(DHIKR_STORAGE_KEY),day),state);
 assert.equal(normalizeDhikrDay(storage.getItem(DHIKR_STORAGE_KEY),'2026-12-11').counts[praise],0);
 assert.throws(()=>changeDhikrDay(state,day,'unknown','add'));
 assert.throws(()=>changeDhikrDay(state,day,praise,'auto'));
});
test('V80 malformed local dhikr state cannot inject counters or invalid numbers',()=>{
 const day='2026-12-10',ref='muslim:2691-praise';
 for(const value of [-1,101,1.5,'1',null])assert.equal(normalizeDhikrDay(JSON.stringify({day,counts:{[ref]:value,evil:100}}),day).counts[ref],0);
 const state=normalizeDhikrDay(JSON.stringify({day,counts:{[ref]:10,evil:100}}),day);
 assert.equal(state.counts[ref],10);assert.equal(Object.hasOwn(state.counts,'evil'),false);
 assert.equal(normalizeDhikrDay('{invalid',day).counts[ref],0);
});

import {TASBIH_SERIES,TASBIH_FREE_LIMIT,tasbihLimit,tasbihStage,normalizeTasbih,changeTasbih} from '../duas-view.mjs';
test('V81 two authenticated after-prayer series retain distinct stage targets',()=>{
 assert.deepEqual(TASBIH_SERIES.prayer34.map(s=>s.target),[33,33,34]);assert.deepEqual(TASBIH_SERIES.prayer99.map(s=>s.target),[33,33,33,1]);
 assert.equal(tasbihLimit('prayer34'),100);assert.equal(tasbihLimit('prayer99'),100);
 assert.equal(tasbihStage('prayer34',32).count,32);assert.equal(tasbihStage('prayer34',33).index,1);assert.equal(tasbihStage('prayer34',66).step.target,34);
 assert.equal(tasbihStage('prayer99',99).step.target,1);assert.match(tasbihStage('prayer99',99).step.arabic,/شَرِيكَ/);assert.equal(tasbihStage('prayer99',100).complete,true);
 assert.equal(tasbihStage('free',100).complete,false);assert.throws(()=>tasbihStage('prayer99',101));
});
test('V81 manual series switch, undo and reset do not erase other modes',()=>{
 let s=normalizeTasbih(null);for(let n=0;n<34;n++)s=changeTasbih(s,'prayer34','add');
 s=changeTasbih(s,'prayer34','undo');s=changeTasbih(s,'prayer34','undo');assert.equal(tasbihStage('prayer34',s.counts.prayer34).index,0);
 s=changeTasbih(s,'free','add');s=changeTasbih(s,'prayer99','add');s=changeTasbih(s,'prayer34','reset');
 assert.deepEqual(s.counts,{prayer34:0,prayer99:1,free:1});assert.deepEqual(normalizeTasbih(JSON.stringify(s)),s);
 assert.equal(changeTasbih({mode:'free',counts:{free:TASBIH_FREE_LIMIT}},'free','add').counts.free,TASBIH_FREE_LIMIT);
 assert.deepEqual(normalizeTasbih('{"mode":"__proto__","counts":{"free":-1,"prayer34":101,"prayer99":"4"}}').counts,{prayer34:0,prayer99:0,free:0});
 assert.throws(()=>changeTasbih(s,'unknown','add'));
});

import {tasbihVibration} from '../duas-view.mjs';
test('V82 haptic patterns are opt-in and only for accepted increments',()=>{
 assert.equal(tasbihVibration('prayer34',0,1,false),null);assert.equal(tasbihVibration('free',1,0,true),null);
 assert.equal(tasbihVibration('free',0,1,true),12);assert.deepEqual(tasbihVibration('prayer34',32,33,true),[20,45,20]);assert.deepEqual(tasbihVibration('prayer99',99,100,true),[30,65,50]);assert.equal(tasbihVibration('prayer34',100,100,true),null);
});

import {ROUTINE_OPTIONS,DHIKR_ROUTINE_KEY,normalizeRoutine,changeRoutine} from '../duas-view.mjs';
test('V83 routines use only existing catalogue references and independent personal selections',()=>{
 for(const period of ['morning','evening'])for(const ref of ROUTINE_OPTIONS[period])assert.ok(DAILY_DUAS.some(x=>x.ref===ref));
 const day='2026-12-10',shared='muslim:2691-praise',m='muslim:2726a-morning';
 let s=normalizeRoutine(null,day);assert.deepEqual(s.selected.morning,['muslim:2723b-morning',m]);assert.deepEqual(s.selected.evening,['muslim:2723a-evening']);
 s=changeRoutine(s,day,'morning',shared,'select');s=changeRoutine(s,day,'morning',shared,'check');
 assert.deepEqual(s.done.morning,[shared]);assert.deepEqual(s.done.evening,[]);
 s=changeRoutine(s,day,'evening',shared,'select');assert.ok(s.selected.evening.includes(shared));assert.deepEqual(s.done.evening,[]);
 const storage=memoryStorage();storage.setItem(DHIKR_ROUTINE_KEY,JSON.stringify(s));assert.deepEqual(normalizeRoutine(storage.getItem(DHIKR_ROUTINE_KEY),day),s);
 const tomorrow=normalizeRoutine(storage.getItem(DHIKR_ROUTINE_KEY),'2026-12-11');assert.deepEqual(tomorrow.selected,s.selected);assert.deepEqual(tomorrow.done,{morning:[],evening:[]});
 s=changeRoutine(s,day,'morning',shared,'select');assert.deepEqual(s.done.morning,[]);assert.ok(s.selected.evening.includes(shared));
 assert.throws(()=>changeRoutine(s,day,'morning','unknown','select'));assert.throws(()=>changeRoutine(s,day,'__proto__',shared,'select'));
});
test('V83 routine state filters forged, duplicate and unselected references, preserves empty selections',()=>{
 const day='2026-12-10',ref='muslim:2691-praise';
 const s=normalizeRoutine(JSON.stringify({day,selected:{morning:[ref,ref,'evil'],evening:[]},done:{morning:[ref,'muslim:2726a-morning','evil'],evening:[ref]}}),day);
 assert.deepEqual(s.selected,{morning:[ref],evening:[]});assert.deepEqual(s.done,{morning:[ref],evening:[]});
 assert.deepEqual(normalizeRoutine('bad',day).done,{morning:[],evening:[]});
});


test('V85 four sourced additions retain Arabic, source IDs, five languages and private favorites',()=>{
 for(const [ref,source,topic] of [["bukhari:834-pardon","bukhari:834","forgiveness"],["bukhari:6345-distress","bukhari:6345","patience"],["muslim:2723c-night","muslim:2723c","evening"],["bukhari:6406-praise","bukhari:6406","faith"]]){
  const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.match(item.arabic,/\p{Script=Arabic}/u);assert.ok(DUA_LATIN[ref]);
  for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang])}
  const storage=memoryStorage();assert.deepEqual(toggleDuaFavorite(storage,ref),[ref]);if(ref==='bukhari:834-pardon'){assert.equal(matchedRecording(ref,item.arabic)?.url,'https://audio.opendua.org/hisn/v0.0.3/OD-057.mp3')}else if(duaRecording(ref))assert.equal(matchedRecording(ref,item.arabic),duaRecording(ref));
 }
 assert.ok(ROUTINE_OPTIONS.evening.includes('muslim:2723c-night'));assert.ok(!ROUTINE_OPTIONS.morning.includes('muslim:2723c-night'));assert.ok(ROUTINE_OPTIONS.morning.includes('bukhari:6406-praise'));
 assert.ok(DUA_REFS.length>=44);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V86 forgiveness audio matches the catalogue exactly and rejects alternate wording',()=>{
 const item=DAILY_DUAS.find(x=>x.ref==='bukhari:834-pardon');const recording=matchedRecording(item.ref,item.arabic);assert.ok(recording);assert.equal(recording.source,'https://opendua.org/dua/after-the-final-tash-ahhud-and-before-ending-the-prayer-3');assert.equal(recording.url,'https://audio.opendua.org/hisn/v0.0.3/OD-057.mp3');assert.equal(matchedRecording(item.ref,item.arabic+' الله'),null);
});


test('V87 six sourced additions and prayer context are retained in all languages',()=>{
 for(const [ref,source,topic] of [["muslim:484a-bowing","muslim:484a","inprayer"],["muslim:487a-holiness","muslim:487a","inprayer"],["muslim:486-prostration","muslim:486","inprayer"],["muslim:588a-refuge","muslim:588a","inprayer"],["muslim:2715-gratitude","muslim:2715","sleep"],["bukhari:1154-nightwake","bukhari:1154","sleep"]]){
 const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.match(item.arabic,/\p{Script=Arabic}/u);assert.ok(DUA_LATIN[ref]);if(duaRecording(ref))assert.equal(matchedRecording(ref,item.arabic),duaRecording(ref));
 for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);assert.ok(DAILY_DUA_TOPICS[topic][lang])}
 const storage=memoryStorage();assert.deepEqual(toggleDuaFavorite(storage,ref),[ref]);
 }
 assert.ok(DUA_REFS.length>=50);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);assert.notEqual(DAILY_DUA_TOPICS.inprayer.fr,DAILY_DUA_TOPICS.prayer.fr);
});


test('V88 ten contextual entries preserve source identifiers and all five languages',()=>{
 for(const [ref,source,topic] of [["bukhari:6224-sneeze","bukhari:6224","everyday"],["bukhari:6224-mercy","bukhari:6224","everyday"],["bukhari:6224-reply","bukhari:6224","everyday"],["muslim:2018a-home","muslim:2018a","everyday"],["bukhari:142-toilet","bukhari:142","everyday"],["muslim:2202-pain","muslim:2202","health"],["bukhari:1032-rain","bukhari:1032","nature"],["muslim:899b-wind","muslim:899b","nature"],["muslim:2718-dawntravel","muslim:2718","travel"],["bukhari:6384-strength","bukhari:6384","faith"]]){
 const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.match(item.arabic,/\p{Script=Arabic}/u);assert.ok(DUA_LATIN[ref]);if(duaRecording(ref))assert.equal(matchedRecording(ref,item.arabic),duaRecording(ref));
 for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);assert.ok(DAILY_DUA_TOPICS[topic][lang])}
 const storage=memoryStorage();assert.deepEqual(toggleDuaFavorite(storage,ref),[ref]);
 }
 assert.ok(DAILY_DUAS.find(x=>x.ref==='muslim:2018a-home').instruction);assert.match(DAILY_DUAS.find(x=>x.ref==='muslim:2202-pain').meaning.fr,/trois fois.*sept fois/);assert.ok(DUA_REFS.length>=60);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('every audio remains an explicit catalogue reference with the licensed provider and exact text',()=>{
 for(const [ref,recording] of Object.entries(DUA_RECORDINGS)){
 assert.ok(DUA_REFS.includes(ref));assert.match(recording.url,/^https:\/\/audio\.opendua\.org\/hisn\/v0\.0\.3\/OD-\d{3}(?:-\d+)?\.mp3$/);assert.match(recording.source,/^https:\/\/opendua\.org\/dua\/[a-z0-9-]+$/);assert.equal(recording.license,'https://opendua.org/licence/audio');assert.equal(recording.credit,'Recitation by Muhammad Jumah for OpenDua.');
 const item=[...DAILY_DUAS,...EXTRA_DUAS].find(x=>x.ref===ref);if(item)assert.equal(matchedRecording(ref,item.arabic),recording);else assert.ok(['20:114','2:201','7:23','2:250','14:41'].includes(ref));
 assert.equal(matchedRecording(ref,recording.arabic+' الله'),null);
 }
});


test('V90 preserves seventy contextual cards and ten individually sourced additions',()=>{
 for(const [ref,source,topic] of [["muslim:483-allpardon","muslim:483","inprayer"],["muslim:2716b-deeds","muslim:2716b","protection"],["muslim:2697b-provision","muslim:2697b","faith"],["bukhari:141-spouses","bukhari:141","family"],["muslim:2042a-host","muslim:2042a","meals"],["bukhari:6398-mistakes","bukhari:6398","forgiveness"],["muslim:770-nightprayer","muslim:770","inprayer"],["muslim:1373a-fruit","muslim:1373a","nature"],["bukhari:6330-gifts","bukhari:6330","prayer"],["muslim:234a-ablution","muslim:234a","purification"]]){
 const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.match(item.arabic,/\p{Script=Arabic}/u);assert.ok(DUA_LATIN[ref]);if(duaRecording(ref))assert.equal(matchedRecording(ref,item.arabic),duaRecording(ref));
 for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]?.trim());assert.ok(item.meaning[lang]?.trim());assert.ok(DAILY_DUA_TOPICS[topic][lang])}
 const storage=memoryStorage();assert.deepEqual(toggleDuaFavorite(storage,ref),[ref]);}
 assert.ok(DUA_REFS.length>=70);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);assert.match(DAILY_DUAS.find(x=>x.ref==='bukhari:6398-mistakes').meaning.fr,/Extrait/);assert.match(DAILY_DUAS.find(x=>x.ref==='muslim:1373a-fruit').meaning.fr,/Extrait/);
});

test('all twenty audio mappings retain real-file decoding evidence and exact catalogue provenance',()=>{
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 assert.ok(Object.keys(DUA_RECORDINGS).length>=20);
 for(const [ref,recording] of Object.entries(DUA_RECORDINGS)){
  const evidence=report.recordings.find(r=>r.ref===ref);assert.ok(evidence,ref);
  assert.equal(evidence.url,recording.url);assert.equal(evidence.arabic,recording.arabic);
  assert.equal(recording.source,'https://opendua.org/dua/'+evidence.slug);
  assert.match(evidence.sha256,/^[a-f0-9]{64}$/);assert.ok(evidence.bytes>1000&&evidence.bytes<=MAX_DUA_AUDIO_BYTES);
  assert.ok(evidence.seconds>0&&evidence.seconds<120);assert.equal(evidence.cors,'*');
  assert.equal(evidence.decode,'ffmpeg full decode passed');assert.equal(evidence.listeningReview,'pending');
 }
 assert.equal(report.licenceId,'CC-BY-4.0');
});


test('V95 five additional hadith invocations retain their sources and all languages',()=>{
 const expected=[["muslim:2717-trust","faith","muslim:2717"],["muslim:2724-victory","faith","muslim:2724"],["bukhari:6390-refuge","protection","bukhari:6390"],["bukhari:6376-trials","protection","bukhari:6376"],["muslim:600-praise","inprayer","muslim:600"]];
 for(const [ref,topic,source] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);}}
 assert.ok(DUA_REFS.length>=105);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V96 wedding, light and protection cards retain exact sources and five languages',()=>{
 const expected=[["bukhari:6386-wedding","family","bukhari:6386"],["bukhari:6316-light","faith","bukhari:6316"],["muslim:2706a-weakness","protection","muslim:2706a"]];
 for(const [ref,topic,source] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);}}
 assert.ok(DUA_REFS.length>=108);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V97 sleep, rising from bowing and oppressed believers cards retain all languages and provenance',()=>{
 const expected=[["muslim:2712-soul","sleep","muslim:2712"],["muslim:477-rising","inprayer","muslim:477"],["bukhari:6393-oppressed","protection","bukhari:6393"]];
 for(const [ref,topic,source] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);}}
 assert.ok(DUA_REFS.length>=111);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V98 salawat, funeral and heart purification cards retain provenance and localized context',()=>{
 const expected=[["muslim:406a-salawat","inprayer","muslim:406a"],["muslim:963a-deceased","inprayer","muslim:963a"],["muslim:920a-grave","family","muslim:920a"],["bukhari:6368-heart","forgiveness","bukhari:6368"]];
 for(const [ref,topic,source] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);}}
 assert.ok(DUA_REFS.length>=115);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V99 distinct praise and prayer formulas retain source identifiers and all languages',()=>{
 const expected=[["muslim:2696-glorification","faith","muslim:2696"],["muslim:771a-ruku","inprayer","muslim:771a"],["muslim:771a-sujud","inprayer","muslim:771a"],["bukhari:6335-mercy","everyday","bukhari:6335"]];
 for(const [ref,topic,source] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);}}
 assert.ok(DUA_REFS.length>=119);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V100 rain, character, beneficial knowledge and pre-salam cards retain Arabic, provenance and localization',()=>{
 const expected=[["bukhari:6342-heavyrain","nature","bukhari:6342"],["muslim:771a-manners","inprayer","muslim:771a"],["muslim:2722-benefit","faith","muslim:2722"],["muslim:771a-beforetaslim","inprayer","muslim:771a"]];
 for(const [ref,topic,source] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);assert.match(item.arabic,/\p{Script=Arabic}/u);for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);}}
 assert.ok(DUA_REFS.length>=123);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V101 family, graveyard, pilgrimage and sick visit cards retain their references and five languages',()=>{
 const expected=[["bukhari:6344-blessing","family","bukhari:6344"],["muslim:975-graveyard","everyday","muslim:975"],["muslim:1184a-talbiyah","travel","muslim:1184a"],["bukhari:5656-sickvisit","health","bukhari:5656"]];
 for(const [ref,topic,source] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);assert.match(item.arabic,/\p{Script=Arabic}/u);for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);}}
 assert.ok(DUA_REFS.length>=127);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V102 tahlil, charity, meals and opening prayer cards preserve exact Arabic and localized provenance',()=>{
 const expected=[["bukhari:6403-tahlil","faith","bukhari:6403","لاَ إِلَهَ إِلاَّ اللَّهُ، وَحْدَهُ لاَ شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَىْءٍ قَدِيرٌ"],["muslim:1078a-charity","everyday","muslim:1078a","اللَّهُمَّ صَلِّ عَلَيْهِمْ"],["bukhari:5458-thanksmeal","meals","bukhari:5458","الْحَمْدُ لِلَّهِ كَثِيرًا طَيِّبًا مُبَارَكًا فِيهِ، غَيْرَ مَكْفِيٍّ، وَلاَ مُوَدَّعٍ وَلاَ مُسْتَغْنًى عَنْهُ، رَبَّنَا"],["muslim:601-opening","inprayer","muslim:601","اللَّهُ أَكْبَرُ كَبِيرًا وَالْحَمْدُ لِلَّهِ كَثِيرًا وَسُبْحَانَ اللَّهِ بُكْرَةً وَأَصِيلاً"]];
 for(const [ref,topic,source,arabic] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(item.arabic,arabic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);}}
 assert.ok(DUA_REFS.length>=131);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V103 twenty sourced invocations preserve Arabic, grades, five languages and favorites',()=>{
 const expected=[["abudawud:5095-leave","everyday","abudawud:5095","بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ لاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ","sahih","Al-Albani"],["abudawud:5094-justice","everyday","abudawud:5094","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ أَنْ أَضِلَّ أَوْ أُضَلَّ أَوْ أَزِلَّ أَوْ أُزَلَّ أَوْ أَظْلِمَ أَوْ أُظْلَمَ أَوْ أَجْهَلَ أَوْ يُجْهَلَ عَلَىَّ","sahih","Al-Albani"],["abudawud:1522-worship","prayer","abudawud:1522","اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ","sahih","Al-Albani"],["abudawud:5074-wellbeing","protection","abudawud:5074","اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ فِي الدُّنْيَا وَالآخِرَةِ اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَاىَ وَأَهْلِي وَمَالِي","sahih","Al-Albani"],["abudawud:5068-morning","morning","abudawud:5068","اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ","sahih","Al-Albani"],["abudawud:5068-evening","evening","abudawud:5068","اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ","sahih","Al-Albani"],["abudawud:4023-clothing","everyday","abudawud:4023","الْحَمْدُ لِلَّهِ الَّذِي كَسَانِي هَذَا الثَّوْبَ وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلاَ قُوَّةٍ","hasan","Al-Albani"],["abudawud:4023-meal","meals","abudawud:4023","الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا الطَّعَامَ وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلاَ قُوَّةٍ","hasan","Al-Albani"],["tirmidhi:3513-qadr","forgiveness","tirmidhi:3513","اللَّهُمَّ إِنَّكَ عَفُوٌّ كَرِيمٌ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي","sahih","Darussalam"],["abudawud:2130-marriage","family","abudawud:2130","بَارَكَ اللَّهُ لَكَ وَبَارَكَ عَلَيْكَ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ","sahih","Al-Albani"],["abudawud:2602-mount","travel","abudawud:2602","سُبْحَانَكَ إِنِّي ظَلَمْتُ نَفْسِي فَاغْفِرْ لِي فَإِنَّهُ لاَ يَغْفِرُ الذُّنُوبَ إِلاَّ أَنْتَ","sahih","Al-Albani"],["abudawud:5054-bed","sleep","abudawud:5054","بِسْمِ اللَّهِ وَضَعْتُ جَنْبِي اللَّهُمَّ اغْفِرْ لِي ذَنْبِي وَأَخْسِئْ شَيْطَانِي وَفُكَّ رِهَانِي وَاجْعَلْنِي فِي النَّدِيِّ الأَعْلَى","sahih","Al-Albani"],["abudawud:5088-protection","protection","abudawud:5088","بِسْمِ اللَّهِ الَّذِي لاَ يَضُرُّ مَعَ اسْمِهِ شَىْءٌ فِي الأَرْضِ وَلاَ فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ","sahih","Al-Albani"],["abudawud:5090-health","health","abudawud:5090","اللَّهُمَّ عَافِنِي فِي بَدَنِي اللَّهُمَّ عَافِنِي فِي سَمْعِي اللَّهُمَّ عَافِنِي فِي بَصَرِي لاَ إِلَهَ إِلاَّ أَنْتَ","hasan-chain","Al-Albani"],["abudawud:1516-repent","forgiveness","abudawud:1516","رَبِّ اغْفِرْ لِي وَتُبْ عَلَىَّ إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ","sahih","Al-Albani"],["abudawud:1554-illness","health","abudawud:1554","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْبَرَصِ وَالْجُنُونِ وَالْجُذَامِ وَمِنْ سَيِّئِ الأَسْقَامِ","sahih","Al-Albani"],["abudawud:3106-recovery","health","abudawud:3106","أَسْأَلُ اللَّهَ الْعَظِيمَ رَبَّ الْعَرْشِ الْعَظِيمِ أَنْ يَشْفِيَكَ","sahih","Al-Albani"],["abudawud:2357-iftar","meals","abudawud:2357","ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الأَجْرُ إِنْ شَاءَ اللَّهُ","hasan","Al-Albani"],["tirmidhi:3522-heart","faith","tirmidhi:3522","يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ","hasan","Darussalam"],["tirmidhi:3444-traveler","travel","tirmidhi:3444","زَوَّدَكَ اللَّهُ التَّقْوَى","hasan","Darussalam"]];
 for(const [ref,topic,source,arabic,grade,grader] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(item.arabic,arabic);assert.equal(item.grade,grade);assert.equal(item.grader,grader);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);assert.equal(sanitizeDuaFavorites(JSON.stringify([ref])),JSON.stringify([ref]));for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);assert.ok(dailyDuaSourceLabel(item,lang).includes(source.split(':')[1]));}}
 assert.equal(expected.length,20);assert.ok(DUA_REFS.length>=151);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);assert.equal(new Set(expected.map(x=>x[3])).size,20);assert.throws(()=>sanitizeDuaFavorites('["unknown:123-fake"]'));
 assert.match(dailyDuaSourceLabel(DAILY_DUAS.find(x=>x.ref==='abudawud:5095-leave'),'fr'),/Sunan Abi Dawud 5095.*Sahih.*Al-Albani/);assert.match(dailyDuaSourceLabel(DAILY_DUAS.find(x=>x.ref==='tirmidhi:3522-heart'),'ar'),/جامع الترمذي.*حسن.*دار السلام/);
});


test('V104 twenty new invocations preserve Arabic, provenance, grades and favorites',()=>{
 const expected=[["abudawud:3767-forgotmeal","meals","abudawud:3767","بِسْمِ اللَّهِ أَوَّلَهُ وَآخِرَهُ","sahih","Al-Albani"],["abudawud:4020-newclothes","everyday","abudawud:4020","اللَّهُمَّ لَكَ الْحَمْدُ أَنْتَ كَسَوْتَنِيهِ أَسْأَلُكَ مِنْ خَيْرِهِ وَخَيْرِ مَا صُنِعَ لَهُ وَأَعُوذُ بِكَ مِنْ شَرِّهِ وَشَرِّ مَا صُنِعَ لَهُ","sahih","Al-Albani"],["abudawud:5045-resurrection","sleep","abudawud:5045","اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ","sahih-excerpt","Al-Albani"],["abudawud:5067-selfevil","protection","abudawud:5067","اللَّهُمَّ فَاطِرَ السَّمَوَاتِ وَالأَرْضِ عَالِمَ الْغَيْبِ وَالشَّهَادَةِ رَبَّ كُلِّ شَىْءٍ وَمَلِيكَهُ أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ أَنْتَ أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي وَشَرِّ الشَّيْطَانِ وَشِرْكِهِ","sahih","Al-Albani"],["abudawud:4859-gathering","everyday","abudawud:4859","سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ أَنْتَ أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ","hasan-sahih","Al-Albani"],["tirmidhi:3502-certainty","faith","tirmidhi:3502","اللَّهُمَّ اقْسِمْ لَنَا مِنْ خَشْيَتِكَ مَا يَحُولُ بَيْنَنَا وَبَيْنَ مَعَاصِيكَ وَمِنْ طَاعَتِكَ مَا تُبَلِّغُنَا بِهِ جَنَّتَكَ وَمِنَ الْيَقِينِ مَا تُهَوِّنُ بِهِ عَلَيْنَا مُصِيبَاتِ الدُّنْيَا","sahih","Darussalam"],["tirmidhi:3524-distress","patience","tirmidhi:3524","يَا حَىُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ","hasan","Darussalam"],["tirmidhi:3443-farewell","travel","tirmidhi:3443","أَسْتَوْدِعُ اللَّهَ دِينَكَ وَأَمَانَتَكَ وَخَوَاتِيمَ عَمَلِكَ","hasan","Darussalam"],["abudawud:1425-witr","inprayer","abudawud:1425","اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ وَعَافِنِي فِيمَنْ عَافَيْتَ وَتَوَلَّنِي فِيمَنْ تَوَلَّيْتَ وَبَارِكْ لِي فِيمَا أَعْطَيْتَ وَقِنِي شَرَّ مَا قَضَيْتَ إِنَّكَ تَقْضِي وَلاَ يُقْضَى عَلَيْكَ وَإِنَّهُ لاَ يَذِلُّ مَنْ وَالَيْتَ وَلاَ يَعِزُّ مَنْ عَادَيْتَ تَبَارَكْتَ رَبَّنَا وَتَعَالَيْتَ","sahih","Al-Albani"],["tirmidhi:3501-witness","morning","tirmidhi:3501","اللَّهُمَّ أَصْبَحْنَا نُشْهِدُكَ وَنُشْهِدُ حَمَلَةَ عَرْشِكَ وَمَلاَئِكَتَكَ وَجَمِيعَ خَلْقِكَ بِأَنَّكَ الله لاَ إِلَهَ إِلاَّ أَنْتَ وَحْدَكَ لاَ شَرِيكَ لَكَ وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ","hasan","Darussalam"],["tirmidhi:3551-heart","faith","tirmidhi:3551","رَبِّ تَقَبَّلْ تَوْبَتِي وَاغْسِلْ حَوْبَتِي وَأَجِبْ دَعْوَتِي وَثَبِّتْ حُجَّتِي وَسَدِّدْ لِسَانِي وَاهْدِ قَلْبِي وَاسْلُلْ سَخِيمَةَ صَدْرِي","sahih","Darussalam"],["tirmidhi:3563-lawful","protection","tirmidhi:3563","اللَّهُمَّ اكْفِنِي بِحَلاَلِكَ عَنْ حَرَامِكَ وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ","hasan","Darussalam"],["tirmidhi:3475-oneness","faith","tirmidhi:3475","اللَّهُمَّ إِنِّي أَسْأَلُكَ بِأَنِّي أَشْهَدُ أَنَّكَ أَنْتَ اللَّهُ لاَ إِلَهَ إِلاَّ أَنْتَ الأَحَدُ الصَّمَدُ الَّذِي لَمْ يَلِدْ وَلَمْ يُولَدْ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ","sahih","Darussalam"],["tirmidhi:3591-desires","protection","tirmidhi:3591","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ مُنْكَرَاتِ الأَخْلاَقِ وَالأَعْمَالِ وَالأَهْوَاءِ","sahih","Darussalam"],["abudawud:5051-lord","sleep","abudawud:5051","اللَّهُمَّ رَبَّ السَّمَوَاتِ وَرَبَّ الأَرْضِ وَرَبَّ كُلِّ شَىْءٍ فَالِقَ الْحَبِّ وَالنَّوَى مُنَزِّلَ التَّوْرَاةِ وَالإِنْجِيلِ وَالْقُرْآنِ أَعُوذُ بِكَ مِنْ شَرِّ كُلِّ ذِي شَرٍّ أَنْتَ آخِذٌ بِنَاصِيَتِهِ أَنْتَ الأَوَّلُ فَلَيْسَ قَبْلَكَ شَىْءٌ وَأَنْتَ الآخِرُ فَلَيْسَ بَعْدَكَ شَىْءٌ وَأَنْتَ الظَّاهِرُ فَلَيْسَ فَوْقَكَ شَىْءٌ وَأَنْتَ الْبَاطِنُ فَلَيْسَ دُونَكَ شَىْءٌ","sahih","Al-Albani"],["muslim:2695-fourwords","faith","muslim:2695","سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَلاَ إِلَهَ إِلاَّ اللَّهُ وَاللَّهُ أَكْبَرُ",null,null],["abudawud:850-between","inprayer","abudawud:850","اللَّهُمَّ اغْفِرْ لِي وَارْحَمْنِي وَعَافِنِي وَاهْدِنِي وَارْزُقْنِي","hasan","Al-Albani"],["abudawud:1537-danger","protection","abudawud:1537","اللَّهُمَّ إِنَّا نَجْعَلُكَ فِي نُحُورِهِمْ وَنَعُوذُ بِكَ مِنْ شُرُورِهِمْ","sahih","Al-Albani"],["tirmidhi:3418-nightpraise","inprayer","tirmidhi:3418","اللَّهُمَّ لَكَ الْحَمْدُ أَنْتَ نُورُ السَّمَوَاتِ وَالأَرْضِ وَلَكَ الْحَمْدُ أَنْتَ قَيَّامُ السَّمَوَاتِ وَالأَرْضِ وَلَكَ الْحَمْدُ أَنْتَ رَبُّ السَّمَوَاتِ وَالأَرْضِ وَمَنْ فِيهِنَّ أَنْتَ الْحَقُّ وَوَعْدُكَ الْحَقُّ وَلِقَاؤُكَ حَقٌّ وَالْجَنَّةُ حَقٌّ وَالنَّارُ حَقٌّ وَالسَّاعَةُ حَقٌّ","sahih","Darussalam"],["tirmidhi:2035-thanks","everyday","tirmidhi:2035","جَزَاكَ اللَّهُ خَيْرًا","hasan","Darussalam"]];
 for(const [ref,topic,source,arabic,grade,grader] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(item.arabic,arabic);assert.equal(item.grade??null,grade);assert.equal(item.grader??null,grader);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);assert.equal(sanitizeDuaFavorites(JSON.stringify([ref])),JSON.stringify([ref]));for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);assert.ok(dailyDuaSourceLabel(item,lang).includes(source.split(':')[1]));}}
 assert.equal(expected.length,20);assert.ok(DUA_REFS.length>=171);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);assert.equal(new Set(expected.map(x=>x[3])).size,20);
 assert.match(dailyDuaSourceLabel(DAILY_DUAS.find(x=>x.ref==='abudawud:5045-resurrection'),'fr'),/hors nombre de répétitions/);assert.match(dailyDuaSourceLabel(DAILY_DUAS.find(x=>x.ref==='abudawud:4859-gathering'),'ar'),/حسن صحيح/);
});


test('V105 twenty checked source passages preserve Arabic, provenance, translations and favorites',()=>{
 const expected=[["muslim:402a-tashahhud","inprayer","muslim:402a","التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ السَّلاَمُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ السَّلاَمُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ",null,null],["muslim:594a-exclusive","prayer","muslim:594a","لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَىْءٍ قَدِيرٌ لاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ لاَ إِلَهَ إِلاَّ اللَّهُ وَلاَ نَعْبُدُ إِلاَّ إِيَّاهُ لَهُ النِّعْمَةُ وَلَهُ الْفَضْلُ وَلَهُ الثَّنَاءُ الْحَسَنُ لاَ إِلَهَ إِلاَّ اللَّهُ مُخْلِصِينَ لَهُ الدِّينَ وَلَوْ كَرِهَ الْكَافِرُونَ",null,null],["muslim:593a-gifts","prayer","muslim:593a","اللَّهُمَّ لاَ مَانِعَ لِمَا أَعْطَيْتَ وَلاَ مُعْطِيَ لِمَا مَنَعْتَ وَلاَ يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ",null,null],["bukhari:6372-madinah","travel","bukhari:6372","اللَّهُمَّ حَبِّبْ إِلَيْنَا الْمَدِينَةَ، كَمَا حَبَّبْتَ إِلَيْنَا مَكَّةَ أَوْ أَشَدَّ",null,null],["bukhari:6360-familyblessing","inprayer","bukhari:6360","اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَأَزْوَاجِهِ وَذُرِّيَّتِهِ، كَمَا صَلَّيْتَ عَلَى آلِ إِبْرَاهِيمَ، وَبَارِكْ عَلَى مُحَمَّدٍ وَأَزْوَاجِهِ وَذُرِّيَّتِهِ، كَمَا بَارَكْتَ عَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ",null,null],["bukhari:6385-return","travel","bukhari:6385","لاَ إِلَهَ إِلاَّ اللَّهُ، وَحْدَهُ لاَ شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَىْءٍ قَدِيرٌ، آيِبُونَ تَائِبُونَ، عَابِدُونَ لِرَبِّنَا، حَامِدُونَ، صَدَقَ اللَّهُ وَعْدَهُ، وَنَصَرَ عَبْدَهُ، وَهَزَمَ الأَحْزَابَ وَحْدَهُ",null,null],["muslim:2186-ruqyah","health","muslim:2186","بِاسْمِ اللَّهِ أَرْقِيكَ مِنْ كُلِّ شَىْءٍ يُؤْذِيكَ مِنْ شَرِّ كُلِّ نَفْسٍ أَوْ عَيْنِ حَاسِدٍ اللَّهُ يَشْفِيكَ بِاسْمِ اللَّهِ أَرْقِيكَ",null,null],["muslim:2185-ruqyah","health","muslim:2185","بِاسْمِ اللَّهِ يُبْرِيكَ وَمِنْ كُلِّ دَاءٍ يَشْفِيكَ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ وَشَرِّ كُلِّ ذِي عَيْنٍ",null,null],["abudawud:1430-afterwitr","prayer","abudawud:1430","سُبْحَانَ الْمَلِكِ الْقُدُّوسِ","sahih","Al-Albani"],["abudawud:1525-distress","patience","abudawud:1525","اللَّهُ اللَّهُ رَبِّي لاَ أُشْرِكُ بِهِ شَيْئًا","sahih","Al-Albani"],["abudawud:5058-gratitude","sleep","abudawud:5058","الْحَمْدُ لِلَّهِ الَّذِي كَفَانِي وَآوَانِي وَأَطْعَمَنِي وَسَقَانِي وَالَّذِي مَنَّ عَلَىَّ فَأَفْضَلَ وَالَّذِي أَعْطَانِي فَأَجْزَلَ الْحَمْدُ لِلَّهِ عَلَى كُلِّ حَالٍ اللَّهُمَّ رَبَّ كُلِّ شَىْءٍ وَمَلِيكَهُ وَإِلَهَ كُلِّ شَىْءٍ أَعُوذُ بِكَ مِنَ النَّارِ","sahih-chain","Al-Albani"],["tirmidhi:3445-ease","travel","tirmidhi:3445","اللَّهُمَّ اطْوِ لَهُ الأَرْضَ وَهَوِّنْ عَلَيْهِ السَّفَرَ","hasan","Darussalam"],["abudawud:1495-greatname","faith","abudawud:1495","اللَّهُمَّ إِنِّي أَسْأَلُكَ بِأَنَّ لَكَ الْحَمْدَ لاَ إِلَهَ إِلاَّ أَنْتَ الْمَنَّانُ بَدِيعُ السَّمَوَاتِ وَالأَرْضِ يَا ذَا الْجَلاَلِ وَالإِكْرَامِ يَا حَىُّ يَا قَيُّومُ","sahih","Al-Albani"],["abudawud:5085-hardship","inprayer","abudawud:5085","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ ضِيقِ الدُّنْيَا وَضِيقِ يَوْمِ الْقِيَامَةِ","hasan-sahih","Al-Albani"],["abudawud:5112-whispers","faith","abudawud:5112","اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ الْحَمْدُ لِلَّهِ الَّذِي رَدَّ كَيْدَهُ إِلَى الْوَسْوَسَةِ","sahih","Al-Albani"],["abudawud:1510-guidance","faith","abudawud:1510","رَبِّ أَعِنِّي وَلاَ تُعِنْ عَلَىَّ وَانْصُرْنِي وَلاَ تَنْصُرْ عَلَىَّ وَامْكُرْ لِي وَلاَ تَمْكُرْ عَلَىَّ وَاهْدِنِي وَيَسِّرْ هُدَاىَ إِلَىَّ وَانْصُرْنِي عَلَى مَنْ بَغَى عَلَىَّ","sahih","Al-Albani"],["abudawud:1544-poverty","protection","abudawud:1544","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْفَقْرِ وَالْقِلَّةِ وَالذِّلَّةِ وَأَعُوذُ بِكَ مِنْ أَنْ أَظْلِمَ أَوْ أُظْلَمَ","sahih","Al-Albani"],["abudawud:1547-hunger","protection","abudawud:1547","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْجُوعِ فَإِنَّهُ بِئْسَ الضَّجِيعُ وَأَعُوذُ بِكَ مِنَ الْخِيَانَةِ فَإِنَّهَا بِئْسَتِ الْبِطَانَةُ","hasan","Al-Albani"],["abudawud:1549-beneficialprayer","faith","abudawud:1549","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ صَلاَةٍ لاَ تَنْفَعُ","sahih","Al-Albani"],["abudawud:1552-accidents","protection","abudawud:1552","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَدْمِ وَأَعُوذُ بِكَ مِنَ التَّرَدِّي وَأَعُوذُ بِكَ مِنَ الْغَرَقِ وَالْحَرَقِ وَالْهَرَمِ","sahih","Al-Albani"]];
 const normalize=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}]/gu,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي');
 for(const [ref,topic,source,arabic,grade,grader] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(item.arabic,arabic);assert.equal(item.grade??null,grade);assert.equal(item.grader??null,grader);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);assert.equal(sanitizeDuaFavorites(JSON.stringify([ref])),JSON.stringify([ref]));assert.equal(DAILY_DUAS.filter(x=>normalize(x.arabic)===normalize(arabic)).length,1);for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);assert.ok(dailyDuaSourceLabel(item,lang).includes(source.split(':')[1]));}}
 assert.equal(expected.length,20);assert.ok(DUA_REFS.length>=191);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);assert.match(dailyDuaSourceLabel(DAILY_DUAS.find(x=>x.ref==='abudawud:5058-gratitude'),'ar'),/صحيح الإسناد/);
});


test('V106 twenty new source passages preserve Arabic, provenance, translations and favorites',()=>{
 const expected=[["muslim:1342-piety","travel","muslim:1342","اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى وَمِنَ الْعَمَلِ مَا تَرْضَى",null,null],["muslim:1342-family","travel","muslim:1342","اللَّهُمَّ أَنْتَ الصَّاحِبُ فِي السَّفَرِ وَالْخَلِيفَةُ فِي الأَهْلِ",null,null],["muslim:1342-hardship","travel","muslim:1342","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ وَعْثَاءِ السَّفَرِ وَكَآبَةِ الْمَنْظَرِ وَسُوءِ الْمُنْقَلَبِ فِي الْمَالِ وَالأَهْلِ",null,null],["muslim:963a-paradise","inprayer","muslim:963a","وَأَدْخِلْهُ الْجَنَّةَ وَأَعِذْهُ مِنْ عَذَابِ الْقَبْرِ أَوْ مِنْ عَذَابِ النَّارِ",null,null],["abudawud:5074-guard","protection","abudawud:5074","اللَّهُمَّ احْفَظْنِي مِنْ بَيْنِ يَدَىَّ وَمِنْ خَلْفِي وَعَنْ يَمِينِي وَعَنْ شِمَالِي وَمِنْ فَوْقِي وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي","sahih","Al-Albani"],["abudawud:5090-poverty","protection","abudawud:5090","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ لاَ إِلَهَ إِلاَّ أَنْتَ","hasan-chain","Al-Albani"],["abudawud:5090-distress","patience","abudawud:5090","اللَّهُمَّ رَحْمَتَكَ أَرْجُو فَلاَ تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ وَأَصْلِحْ لِي شَأْنِي كُلَّهُ لاَ إِلَهَ إِلاَّ أَنْتَ","hasan-chain","Al-Albani"],["tirmidhi:3444-goodness","travel","tirmidhi:3444","وَيَسَّرَ لَكَ الْخَيْرَ حَيْثُمَا كُنْتَ","hasan","Darussalam"],["abudawud:1510-devotion","faith","abudawud:1510","اللَّهُمَّ اجْعَلْنِي لَكَ شَاكِرًا لَكَ ذَاكِرًا لَكَ رَاهِبًا لَكَ مِطْوَاعًا إِلَيْكَ مُخْبِتًا أَوْ مُنِيبًا","sahih","Al-Albani"],["tirmidhi:3502-senses","health","tirmidhi:3502","وَمَتِّعْنَا بِأَسْمَاعِنَا وَأَبْصَارِنَا وَقُوَّتِنَا مَا أَحْيَيْتَنَا وَاجْعَلْهُ الْوَارِثَ مِنَّا","sahih","Darussalam"],["tirmidhi:3502-priorities","faith","tirmidhi:3502","وَلاَ تَجْعَلْ مُصِيبَتَنَا فِي دِينِنَا وَلاَ تَجْعَلِ الدُّنْيَا أَكْبَرَ هَمِّنَا وَلاَ مَبْلَغَ عِلْمِنَا وَلاَ تُسَلِّطْ عَلَيْنَا مَنْ لاَ يَرْحَمُنَا","sahih","Darussalam"],["bukhari:6397-guidance","faith","bukhari:6397","اللَّهُمَّ اهْدِ دَوْسًا وَأْتِ بِهِمْ",null,null],["bukhari:6336-moses","patience","bukhari:6336","يَرْحَمُ اللَّهُ مُوسَى",null,null],["tirmidhi:3490-love","faith","tirmidhi:3490","اللَّهُمَّ إِنِّي أَسْأَلُكَ حُبَّكَ وَحُبَّ مَنْ يُحِبُّكَ وَالْعَمَلَ الَّذِي يُبَلِّغُنِي حُبَّكَ اللَّهُمَّ اجْعَلْ حُبَّكَ أَحَبَّ إِلَىَّ مِنْ نَفْسِي وَأَهْلِي وَمِنَ الْمَاءِ الْبَارِدِ","hasan","Darussalam"],["muslim:485-glorify","inprayer","muslim:485","سُبْحَانَكَ وَبِحَمْدِكَ لاَ إِلَهَ إِلاَّ أَنْتَ",null,null],["muslim:771a-king","inprayer","muslim:771a","اللَّهُمَّ أَنْتَ الْمَلِكُ لاَ إِلَهَ إِلاَّ أَنْتَ أَنْتَ رَبِّي وَأَنَا عَبْدُكَ ظَلَمْتُ نَفْسِي وَاعْتَرَفْتُ بِذَنْبِي فَاغْفِرْ لِي ذُنُوبِي جَمِيعًا إِنَّهُ لاَ يَغْفِرُ الذُّنُوبَ إِلاَّ أَنْتَ",null,null],["muslim:771a-dedication","inprayer","muslim:771a","وَجَّهْتُ وَجْهِيَ لِلَّذِي فَطَرَ السَّمَوَاتِ وَالأَرْضَ حَنِيفًا وَمَا أَنَا مِنَ الْمُشْرِكِينَ إِنَّ صَلاَتِي وَنُسُكِي وَمَحْيَاىَ وَمَمَاتِي لِلَّهِ رَبِّ الْعَالَمِينَ لاَ شَرِيكَ لَهُ وَبِذَلِكَ أُمِرْتُ وَأَنَا مِنَ الْمُسْلِمِينَ",null,null],["muslim:771a-good","inprayer","muslim:771a","لَبَّيْكَ وَسَعْدَيْكَ وَالْخَيْرُ كُلُّهُ فِي يَدَيْكَ وَالشَّرُّ لَيْسَ إِلَيْكَ أَنَا بِكَ وَإِلَيْكَ تَبَارَكْتَ وَتَعَالَيْتَ أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ",null,null],["muslim:2655-obedience","faith","muslim:2655","اللَّهُمَّ مُصَرِّفَ الْقُلُوبِ صَرِّفْ قُلُوبَنَا عَلَى طَاعَتِكَ",null,null],["muslim:920a-abusalama","family","muslim:920a","اللَّهُمَّ اغْفِرْ لأَبِي سَلَمَةَ وَارْفَعْ دَرَجَتَهُ فِي الْمَهْدِيِّينَ وَاخْلُفْهُ فِي عَقِبِهِ فِي الْغَابِرِينَ",null,null]];
 const normalize=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}]/gu,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي');
 for(const [ref,topic,source,arabic,grade,grader] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.topic,topic);assert.equal(item.arabic,arabic);assert.equal(item.grade??null,grade);assert.equal(item.grader??null,grader);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);assert.equal(sanitizeDuaFavorites(JSON.stringify([ref])),JSON.stringify([ref]));assert.equal(DAILY_DUAS.filter(x=>normalize(x.arabic)===normalize(arabic)).length,1);for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);assert.ok(dailyDuaSourceLabel(item,lang).includes(source.split(':')[1]));}}
 assert.equal(expected.length,20);assert.ok(DUA_REFS.length>=211);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V107 catalogue audit: shared texts are explicit and new duplicates require review',()=>{
 const normalize=s=>s.normalize('NFC').replace(/[\p{M}\p{P}\s\u0640]/gu,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي');
 const allowed=new Set(['bukhari:5376-meal|muslim:2018a-home','bukhari:6224-sneeze|muslim:2734a-meal']);
 const pairs=new Set();
 for(let i=0;i<DAILY_DUAS.length;i++)for(let j=i+1;j<DAILY_DUAS.length;j++){
  const a=DAILY_DUAS[i],b=DAILY_DUAS[j];
  if(normalize(a.arabic)===normalize(b.arabic)){
   const key=[a.ref,b.ref].sort().join('|');assert.ok(allowed.has(key),'Unreviewed same-text cards: '+key);pairs.add(key);
  }
 }
 assert.deepEqual([...pairs].sort(),[...allowed].sort());
 assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
 assert.ok(DUA_REFS.length>=211);
});

test('V107 grades are not misrepresented by the generic hadith caption',()=>{
 const source=fs.readFileSync(new URL('../duas-view.mjs',import.meta.url),'utf8');
 assert.ok(source.includes("hadith:tr('Hadith — extrait et résumé du sens','Hadith — excerpt and summary of meaning','Hadis — alıntı ve anlam özeti','Hadith — Auszug und sinngemäße Zusammenfassung','حديث — مقتطف وخلاصة المعنى')"));
 assert.ok(!source.includes("hadith:tr('Hadith authentique — extrait et résumé du sens','Authentic hadith — excerpt and summary of meaning','Sahih hadis — alıntı ve anlam özeti','Authentischer Hadith — Auszug und sinngemäße Zusammenfassung','حديث صحيح — مقتطف وخلاصة المعنى')"));
 const item=DAILY_DUAS.find(x=>x.ref==='tirmidhi:3501-witness');
 assert.equal(item.grade,'hasan');
 assert.match(dailyDuaSourceLabel(item,'tr'),/Hasen/);
 assert.match(dailyDuaSourceLabel(item,'ar'),/حسن/);
 assert.doesNotMatch(dailyDuaSourceLabel(item,'ar'),/صحيح/);
});

test('V107 audio inventory: every evidence record corresponds to an existing supported card',()=>{
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 const refs=Object.keys(DUA_RECORDINGS).sort();
 assert.deepEqual(report.recordings.map(x=>x.ref).sort(),refs);
 for(const row of report.recordings){
  assert.ok(DUA_REFS.includes(row.ref),row.ref);
  const item=[...DAILY_DUAS,...EXTRA_DUAS].find(x=>x.ref===row.ref);
  if(item)assert.equal(matchedRecording(row.ref,item.arabic),DUA_RECORDINGS[row.ref]);
  else assert.ok(['20:114','2:201','7:23','2:250','14:41'].includes(row.ref),row.ref);
  assert.match(row.sha256,/^[a-f0-9]{64}$/);assert.equal(row.url,DUA_RECORDINGS[row.ref].url);
 }
});


test('V110 manually selected audio candidates preserve exact text and CI evidence',()=>{
 const refs=["bukhari:6224-mercy","muslim:899b-wind","muslim:2696-glorification","muslim:771a-sujud","muslim:771a-beforetaslim","muslim:1184a-talbiyah","bukhari:5656-sickvisit","abudawud:1522-worship","abudawud:5068-morning","abudawud:2130-marriage","abudawud:2357-iftar","abudawud:4020-newclothes","abudawud:5045-resurrection","tirmidhi:3443-farewell","tirmidhi:3563-lawful","tirmidhi:3475-oneness","abudawud:1537-danger","tirmidhi:2035-thanks","muslim:402a-tashahhud"];
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 assert.equal(refs.length,19);assert.ok(Object.keys(DUA_RECORDINGS).length>=39);
 for(const ref of refs){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording,ref);const e=report.recordings.find(x=>x.ref===ref);assert.equal(e.technicalRun,48836920429);assert.equal(e.listeningReview,'pending');assert.equal(e.url,recording.url);assert.equal(matchedRecording(ref,item.arabic+' الله'),null);}
 assert.equal(duaRecording('abudawud:4023-clothing'),null);
});


test('V111 two additional distress recordings have exact matching texts and traceable evidence',()=>{
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 for(const ref of ["abudawud:1525-distress","abudawud:5090-distress"]){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording);const e=report.recordings.find(x=>x.ref===ref);assert.equal(e.technicalRun,48839223109);assert.equal(e.listeningReview,'pending');assert.equal(e.url,recording.url);assert.equal(matchedRecording(ref,item.arabic+' الله'),null);}
 assert.ok(Object.keys(DUA_RECORDINGS).length>=41);
});


test('V112 five source-reviewed invocation cards preserve references and reading aids',()=>{
 const expected=[["abudawud:30-exittoilet","abudawud:30","غُفْرَانَكَ"],["abudawud:873-majesty","abudawud:873","سُبْحَانَ ذِي الْجَبَرُوتِ، وَالْمَلَكُوتِ، وَالْكِبْرِيَاءِ، وَالْعَظَمَةِ"],["bukhari:799-hears","bukhari:799","سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ"],["bukhari:799-blessedpraise","bukhari:799","رَبَّنَا وَلَكَ الْحَمْدُ، حَمْداً كَثيراً طَيِّباً مُبارَكاً فِيهِ"],["tirmidhi:3424-recitation","tirmidhi:3424","اللَّهُمَّ اكْتُبْ لِي بِهَا عِنْدَكَ أَجْراً، وَضَعْ عَنِّي بِهَا وِزْراً، وَاجْعَلْهَا لِي عِنْدَكَ ذُخْراً، وَتَقَبَّلْهَا مِنِّي كَمَا تَقَبَّلْتَهَا مِنْ عَبْدِكَ دَاوُدَ"]];
 for(const [ref,source,arabic] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.arabic,arabic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]);assert.ok(item.meaning[l]);}}
 assert.ok(DUA_REFS.length>=216);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V113 ten technically verified recordings retain source and exact text',()=>{
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 const refs=["bukhari:5376-meal","muslim:2734a-meal","bukhari:6224-sneeze","bukhari:6224-reply","abudawud:4859-gathering","muslim:2695-fourwords","abudawud:30-exittoilet","bukhari:799-hears","bukhari:799-blessedpraise","tirmidhi:3424-recitation"];
 assert.equal(refs.length,10);assert.ok(Object.keys(DUA_RECORDINGS).length>=51);
 for(const ref of refs){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording,ref);const e=report.recordings.find(x=>x.ref===ref);assert.equal(e.technicalRun,48844906487);assert.equal(e.listeningReview,'pending');assert.equal(e.url,recording.url);assert.equal(matchedRecording(ref,item.arabic+' الله'),null);}
});

test('V113 four new source-checked prayers have stable references and five languages',()=>{
 const expected=[["tirmidhi:3401-wake","tirmidhi:3401","الْحَمْدُ لِلَّهِ الَّذِي عَافَانِي فِي جَسَدِي، وَرَدَّ عَلَيَّ رُوحِي، وَأَذِنَ لي بِذِكْرِهِ"],["abudawud:775-opening","abudawud:775","سُبْحانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلاَ إِلَهَ غَيْرُكَ"],["abudawud:874-between","abudawud:874","رَبِّ اغْفِرْ لِي، رَبِّ اغْفِرْ لِي"],["abudawud:792-paradise","abudawud:792","اللَّهُمَّ إِنِّي أَسْأَلُكَ الْجَنَّةَ وَأَعُوذُ بِكَ مِنَ النَّارِ"]];
 for(const [ref,source,arabic] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.arabic,arabic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]);assert.ok(item.meaning[l]);}}
 assert.ok(DUA_REFS.length>=220);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V114 five verified audio files retain exact matching and provenance',()=>{
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 const refs=["abudawud:873-majesty","tirmidhi:3401-wake","abudawud:775-opening","abudawud:874-between","abudawud:792-paradise"];
 assert.equal(refs.length,5);assert.ok(Object.keys(DUA_RECORDINGS).length>=56);
 for(const ref of refs){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording,ref);const e=report.recordings.find(x=>x.ref===ref);assert.equal(e.technicalRun,48847415333);assert.equal(e.listeningReview,'pending');assert.equal(e.url,recording.url);assert.equal(matchedRecording(ref,item.arabic+' الله'),null);}
});

test('V114 two independently sourced variants preserve earlier readings and all languages',()=>{
 const expected=[["muslim:234b-testimony","muslim:234b","أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ"],["bukhari:3370-ibrahim","bukhari:3370","اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ"]];
 for(const [ref,source,arabic] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.arabic,arabic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]);assert.ok(item.meaning[l]);}}
 assert.ok(DUA_REFS.includes('muslim:234a-ablution'));assert.ok(DUA_REFS.includes('muslim:406a-salawat'));assert.ok(DUA_REFS.length>=222);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V115 two verified recordings retain exact text and provenance',()=>{
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 const refs=["muslim:234b-testimony","bukhari:3370-ibrahim"];
 assert.ok(Object.keys(DUA_RECORDINGS).length>=58);
 for(const ref of refs){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording,ref);const e=report.recordings.find(x=>x.ref===ref);assert.equal(e.technicalRun,48855019975);assert.equal(e.listeningReview,'pending');assert.equal(e.url,recording.url);assert.equal(matchedRecording(ref,item.arabic+' الله'),null);}
});

test('V115 five source-checked cards preserve wording, contexts and five languages',()=>{
 const expected=[["abudawud:4020-wearwell","abudawud:4020","تُبْلِي وَيُخْلِفُ اللَّهُ تَعَالَى"],["bukhari:6324-sleep","bukhari:6324","بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا"],["bukhari:4563-reliance","bukhari:4563","حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ"],["muslim:3005-protection","muslim:3005","اللَّهُمَّ اكْفِنِيهِمْ بِمَا شِئْتَ"],["muslim:2664-decree","muslim:2664","قَدَرُ اللَّهِ وَمَا شَاءَ فَعَلَ"]];
 for(const [ref,source,arabic] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.arabic,arabic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]);assert.ok(item.meaning[l]);}}
 assert.match(DAILY_DUAS.find(x=>x.ref==='abudawud:4020-wearwell').meaning.fr,/Compagnons/);assert.ok(DUA_REFS.includes('bukhari:6325-sleep'));assert.ok(DUA_REFS.length>=227);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V116 five recordings retain exact text and CI evidence',()=>{
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 const refs=["abudawud:4020-wearwell","bukhari:6324-sleep","bukhari:4563-reliance","muslim:3005-protection","muslim:2664-decree"];
 assert.equal(refs.length,5);assert.ok(Object.keys(DUA_RECORDINGS).length>=63);
 for(const ref of refs){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording,ref);const e=report.recordings.find(x=>x.ref===ref);assert.equal(e.technicalRun,48857361150);assert.equal(e.listeningReview,'pending');assert.equal(e.url,recording.url);assert.equal(matchedRecording(ref,item.arabic+' الله'),null);}
});


test('V116 source-checked additions retain precise context and all languages',()=>{
 const expected=[["bukhari:5674-mercy","bukhari:5674","اللَّهُمَّ اغْفِرْ لِي وَارْحَمْنِي وَأَلْحِقْنِي بِالرَّفِيقِ الأَعْلَى"],["muslim:2730a-distress","muslim:2730a","لاَ إِلَهَ إِلاَّ اللَّهُ الْعَظِيمُ الْحَلِيمُ لاَ إِلَهَ إِلاَّ اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ لاَ إِلَهَ إِلاَّ اللَّهُ رَبُّ السَّمَوَاتِ وَرَبُّ الأَرْضِ وَرَبُّ الْعَرْشِ الْكَرِيمِ"],["abudawud:1427-refuge","abudawud:1427","اللَّهُمَّ إِنِّي أَعُوذُ بِرِضَاكَ مِنْ سَخَطِكَ وَبِمُعَافَاتِكَ مِنْ عُقُوبَتِكَ وَأَعُوذُ بِكَ مِنْكَ لاَ أُحْصِي ثَنَاءً عَلَيْكَ أَنْتَ كَمَا أَثْنَيْتَ عَلَى نَفْسِكَ"]];
 for(const [ref,source,arabic] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.arabic,arabic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]);assert.ok(item.meaning[l]);}}
 assert.ok(DUA_REFS.length>=230);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V117 two verified recordings retain matching texts and CI evidence',()=>{
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 const refs=["bukhari:5674-mercy","muslim:2730a-distress"];
 assert.equal(refs.length,2);assert.ok(Object.keys(DUA_RECORDINGS).length>=65);
 for(const ref of refs){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording,ref);const e=report.recordings.find(x=>x.ref===ref);assert.equal(e.technicalRun,48867801839);assert.equal(e.listeningReview,'pending');assert.equal(e.url,recording.url);assert.equal(matchedRecording(ref,item.arabic+' الله'),null);}
});


test('V117 sourced prayers preserve reference, wording, context and all languages',()=>{
 const expected=[["bukhari:846-rainthanks","bukhari:846","مُطِرْنَا بِفَضْلِ اللَّهِ وَرَحْمَتِهِ"],["bukhari:1014-rain","bukhari:1014","اللَّهُمَّ أَغِثْنَا اللَّهُمَّ أَغِثْنَا اللَّهُمَّ أَغِثْنَا"],["bukhari:1014-heavy","bukhari:1014","اللَّهُمَّ حَوَالَيْنَا وَلاَ عَلَيْنَا اللَّهُمَّ عَلَى الآكَامِ وَالظِّرَابِ وَبُطُونِ الأَوْدِيَةِ وَمَنَابِتِ الشَّجَرِ"],["muslim:1151a-fasting","muslim:1151a","إِنِّي صَائِمٌ إِنِّي صَائِمٌ"],["abudawud:5125-love","abudawud:5125","أَحَبَّكَ الَّذِي أَحْبَبْتَنِي لَهُ"]];
 for(const [ref,source,arabic] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.arabic,arabic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]);assert.ok(item.meaning[l]);}}
 assert.ok(DUA_REFS.length>=235);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V118 six verified audio files retain exact text and provenance',()=>{
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 const refs=["abudawud:1427-refuge","bukhari:846-rainthanks","bukhari:1014-rain","bukhari:1014-heavy","muslim:1151a-fasting","abudawud:5125-love"];
 assert.equal(refs.length,6);assert.ok(Object.keys(DUA_RECORDINGS).length>=71);
 for(const ref of refs){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording,ref);const e=report.recordings.find(x=>x.ref===ref);assert.equal(e.technicalRun,48871189569);assert.equal(e.listeningReview,'pending');assert.equal(e.url,recording.url);assert.equal(matchedRecording(ref,item.arabic+' الله'),null);}
 assert.equal(duaRecording('abudawud:1427-refuge').url,'https://audio.opendua.org/hisn/v0.0.3/OD-117.mp3');
});


test('V118 sourced prayers preserve reference, wording, context and all languages',()=>{
 const expected=[["abudawud:3854-hospitality","abudawud:3854","أَفْطَرَ عِنْدَكُمُ الصَّائِمُونَ وَأَكَلَ طَعَامَكُمُ الأَبْرَارُ وَصَلَّتْ عَلَيْكُمُ الْمَلاَئِكَةُ"],["abudawud:3213-burial","abudawud:3213","بِسْمِ اللَّهِ وَعَلَى سُنَّةِ رَسُولِ اللَّهِ"],["bukhari:3780-generosity","bukhari:3780","بَارَكَ اللَّهُ لَكَ فِي أَهْلِكَ وَمَالِكَ"],["abudawud:1169-beneficialrain","abudawud:1169","اللَّهُمَّ اسْقِنَا غَيْثًا مُغِيثًا مَرِيئًا مَرِيعاً نَافِعًا غَيْرَ ضَارٍّ عَاجِلاً غَيْرَ آجِلٍ"]];
 for(const [ref,source,arabic] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.arabic,arabic);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]);assert.ok(item.meaning[l]);}}
 assert.ok(DUA_REFS.length>=239);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V119 four verified recordings retain exact text and provenance',()=>{
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 const refs=["abudawud:3854-hospitality","abudawud:3213-burial","bukhari:3780-generosity","abudawud:1169-beneficialrain"];
 assert.equal(refs.length,4);assert.ok(Object.keys(DUA_RECORDINGS).length>=75);
 for(const ref of refs){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording,ref);const e=report.recordings.find(x=>x.ref===ref);assert.equal(e.technicalRun,48876037396);assert.equal(e.listeningReview,'pending');assert.equal(e.url,recording.url);assert.equal(matchedRecording(ref,item.arabic+' الله'),null);}
});

test('V119 travel wishes preserve the dialogue context and five languages',()=>{
 const item=DAILY_DUAS.find(x=>x.ref==='tirmidhi:3444-fulltravel');assert.ok(item);assert.equal(item.arabic,"زَوَّدَكَ اللَّهُ التَّقْوَى، وَغَفَرَ ذَنْبَكَ، وَيَسَّرَ لَكَ الْخَيْرَ حَيْثُمَا كُنْتَ");assert.equal(dailyDuaUrl(item),'https://sunnah.com/tirmidhi:3444');assert.ok(DUA_REFS.includes(item.ref));assert.ok(DUA_LATIN[item.ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]);assert.ok(item.meaning[l]);}
 assert.match(item.meaning.fr,/dialogue/);assert.ok(DUA_REFS.includes('tirmidhi:3444-traveler'));assert.ok(DUA_REFS.includes('tirmidhi:3444-goodness'));assert.ok(DUA_REFS.length>=240);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V120 travel recording retains exact text and technical evidence',()=>{
 const ref='tirmidhi:3444-fulltravel';const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording);assert.equal(recording.url,'https://audio.opendua.org/hisn/v0.0.3/OD-213.mp3');assert.equal(matchedRecording(ref,item.arabic+' الله'),null);
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));const e=report.recordings.find(x=>x.ref===ref);assert.equal(e.technicalRun,48878376407);assert.equal(e.technicalJob,150313047828);assert.equal(e.sha256,'bcf63adcf7951cb408bed77a254172206652ab7872fa221bf67d8c16cd6c1e3f');assert.equal(e.listeningReview,'pending');assert.equal(e.url,recording.url);assert.ok(Object.keys(DUA_RECORDINGS).length>=76);
});


test('V121 new collections preserve source, Arabic, grade, all languages and favorite backup',()=>{
 const expected=[["nasai:1301-forgiveness","nasai:1301","اللَّهُمَّ إِنِّي أَسْأَلُكَ يَا اللَّهُ بِأَنَّكَ الْوَاحِدُ الأَحَدُ الصَّمَدُ الَّذِي لَمْ يَلِدْ وَلَمْ يُولَدْ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ أَنْ تَغْفِرَ لِي ذُنُوبِي إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ","sahih","Al-Albani"],["ibnmajah:3878-nightwake","ibnmajah:3878","لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَىْءٍ قَدِيرٌ سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَلاَ إِلَهَ إِلاَّ اللَّهُ وَاللَّهُ أَكْبَرُ وَلاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ الْعَلِيِّ الْعَظِيمِ رَبِّ اغْفِرْ لِي","sahih","Darussalam"],["ibnmajah:2825-farewell","ibnmajah:2825","أَسْتَوْدِعُكَ اللَّهَ الَّذِي لاَ تَضِيعُ وَدَائِعُهُ","sahih","Darussalam"]];
 const storage=memoryStorage({[DUA_FAVORITES_KEY]:'["21:87"]'});
 for(const [ref,source,arabic,grade,grader] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.arabic,arabic);assert.equal(item.grade,grade);assert.equal(item.grader,grader);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]);assert.ok(item.meaning[l]);}toggleDuaFavorite(storage,ref);}
 const target=memoryStorage();restoreQuranProgress(target,collectQuranProgress(storage));assert.deepEqual(readDuaFavorites(target),['21:87',...expected.map(x=>x[0])]);assert.throws(()=>sanitizeDuaFavorites('["other:1-test"]'));assert.equal(sanitizeDuaFavorites('["nasai:99999-unknown"]'),'[]');
 assert.match(dailyDuaSourceLabel(DAILY_DUAS.find(x=>x.ref==='nasai:1301-forgiveness'),'ar'),/سنن النسائي.*صحيح/);assert.match(dailyDuaSourceLabel(DAILY_DUAS.find(x=>x.ref==='ibnmajah:3878-nightwake'),'fr'),/Sunan Ibn Majah 3878.*Sahih.*Darussalam/);assert.ok(DUA_REFS.length>=243);
});


test('V122 source-checked cards retain references, context, languages and audio verification gate',()=>{
 const expected=[["muslim:407-familyblessings","muslim:407","اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى أَزْوَاجِهِ وَذُرِّيَّتِهِ كَمَا صَلَّيْتَ عَلَى آلِ إِبْرَاهِيمَ وَبَارِكْ عَلَى مُحَمَّدٍ وَعَلَى أَزْوَاجِهِ وَذُرِّيَّتِهِ كَمَا بَارَكْتَ عَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ",null,null],["tirmidhi:3458-foodthanks","tirmidhi:3458","الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلاَ قُوَّةٍ","hasan","Darussalam"],["nasai:4683-loanthanks","nasai:4683","بَارَكَ اللَّهُ لَكَ فِي أَهْلِكَ وَمَالِكَ إِنَّمَا جَزَاءُ السَّلَفِ الْحَمْدُ وَالأَدَاءُ","hasan","Darussalam"]];
 for(const [ref,source,arabic,grade,grader] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.arabic,arabic);assert.equal(item.grade??null,grade);assert.equal(item.grader??null,grader);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]);assert.ok(item.meaning[l]);}if(duaRecording(ref))assert.equal(matchedRecording(ref,item.arabic),duaRecording(ref));}
 assert.ok(DUA_REFS.length>=246);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V123 three source-matched recordings retain technical evidence and exact text gate',()=>{
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 const expected=[["muslim:407-familyblessings","https://audio.opendua.org/hisn/v0.0.3/OD-054.mp3","873237d7e93ac0450894bd0781da415ad3b7b9a7419f9eee32af903af0380dc0",385832,38.544],["tirmidhi:3458-foodthanks","https://audio.opendua.org/hisn/v0.0.3/OD-180.mp3","8e4625f842f92725023762f1447bf9c75a7bb8dc9bb8a258b3819198165dabc3",149432,14.904],["nasai:4683-loanthanks","https://audio.opendua.org/hisn/v0.0.3/OD-202.mp3","be75183abe2791ace962131138977a63f7b779c776874dafd2edb5e16a6e476b",118952,11.856]];
 for(const [ref,url,sha256,bytes,seconds] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording);assert.equal(recording.url,url);assert.equal(matchedRecording(ref,item.arabic+' الله'),null);const e=report.recordings.find(x=>x.ref===ref);assert.ok(e);assert.equal(e.url,url);assert.equal(e.sha256,sha256);assert.equal(e.bytes,bytes);assert.equal(e.seconds,seconds);assert.equal(e.technicalRun,48993407660);assert.equal(e.technicalJob,150692906158);assert.equal(e.cors,'*');assert.equal(e.decode,'ffmpeg full decode passed');assert.equal(e.listeningReview,'pending');}
 assert.ok(Object.keys(DUA_RECORDINGS).length>=79);
});


test('V124 source-matched variants preserve context and strict recording gate',()=>{
 const expected=[["bukhari:6363-worry","bukhari:6363","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ",null,null],["ibnmajah:1498-funeral","ibnmajah:1498","اللَّهُمَّ اغْفِرْ لِحَيِّنَا وَمَيِّتِنَا وَشَاهِدِنَا وَغَائِبِنَا وَصَغِيرِنَا وَكَبِيرِنَا وَذَكَرِنَا وَأُنْثَانَا اللَّهُمَّ مَنْ أَحْيَيْتَهُ مِنَّا فَأَحْيِهِ عَلَى الإِسْلاَمِ وَمَنْ تَوَفَّيْتَهُ مِنَّا فَتَوَفَّهُ عَلَى الإِيمَانِ اللَّهُمَّ لاَ تَحْرِمْنَا أَجْرَهُ وَلاَ تُضِلَّنَا بَعْدَهُ","hasan","Darussalam"],["ibnmajah:1499-funeral","ibnmajah:1499","اللَّهُمَّ إِنَّ فُلاَنَ بْنَ فُلاَنٍ فِي ذِمَّتِكَ وَحَبْلِ جِوَارِكَ فَقِهِ مِنْ فِتْنَةِ الْقَبْرِ وَعَذَابِ النَّارِ وَأَنْتَ أَهْلُ الْوَفَاءِ وَالْحَقِّ فَاغْفِرْ لَهُ وَارْحَمْهُ إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ","hasan","Darussalam"]];
 for(const [ref,source,arabic,grade,grader] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(item.arabic,arabic);assert.equal(item.grade??null,grade);assert.equal(item.grader??null,grader);assert.equal(dailyDuaUrl(item),'https://sunnah.com/'+source);assert.ok(DUA_REFS.includes(ref));assert.ok(DUA_LATIN[ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]);assert.ok(item.meaning[l]);}if(duaRecording(ref))assert.equal(matchedRecording(ref,arabic),duaRecording(ref));}
 assert.ok(DUA_REFS.includes('bukhari:6369-worry'));assert.match(DAILY_DUAS.find(x=>x.ref==='ibnmajah:1499-funeral').meaning.fr,/nom du défunt/);assert.ok(DUA_REFS.length>=249);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V125 funeral recordings preserve the exact text gate and technical evidence',()=>{
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 const expected=[["ibnmajah:1498-funeral","https://audio.opendua.org/hisn/v0.0.3/OD-157.mp3","f53c1b1f394ffb1ac457f99f5c6e897a54a3a613118ef13577a36ed2bd41b759",501512,50.112],["ibnmajah:1499-funeral","https://audio.opendua.org/hisn/v0.0.3/OD-158.mp3","63191b1bcef112bfa66a21428a5feee90f737bfbb6e6140f1f446bba605a2b2e",298472,29.808]];
 for(const [ref,url,sha256,bytes,seconds] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording);assert.equal(recording.url,url);assert.equal(matchedRecording(ref,item.arabic+' الله'),null);const e=report.recordings.find(x=>x.ref===ref);assert.ok(e);assert.equal(e.url,url);assert.equal(e.sha256,sha256);assert.equal(e.bytes,bytes);assert.equal(e.seconds,seconds);assert.equal(e.technicalRun,48998747073);assert.equal(e.technicalJob,150710112771);assert.equal(e.cors,'*');assert.equal(e.decode,'ffmpeg full decode passed');assert.equal(e.listeningReview,'pending');}
 assert.ok(Object.keys(DUA_RECORDINGS).length>=81);
});


test('V126 verified worry recording and source-checked prayer refuge preserve exact text and evidence',()=>{
 const ref='bukhari:6363-worry',item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording);assert.equal(recording.url,"https://audio.opendua.org/hisn/v0.0.3/OD-121.mp3");assert.equal(matchedRecording(ref,item.arabic+' الله'),null);assert.equal(matchedRecording(ref,DAILY_DUAS.find(x=>x.ref==='bukhari:6369-worry').arabic),null);
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));const e=report.recordings.find(x=>x.ref===ref);assert.equal(e.url,recording.url);assert.equal(e.sha256,"c305ed04b4db27a6c5589e1864090c11f4eb49bc21ef0db81e6023dc1f8b29f7");assert.equal(e.bytes,204152);assert.equal(e.seconds,20.376);assert.equal(e.technicalRun,49001810207);assert.equal(e.technicalJob,150720090120);assert.equal(e.listeningReview,'pending');
 const prayer=DAILY_DUAS.find(x=>x.ref==='nasai:1309-refuge');assert.ok(prayer);assert.equal(prayer.arabic,"اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ وَأَعُوذُ بِكَ مِنْ فِتْنَةِ الْمَسِيحِ الدَّجَّالِ وَأَعُوذُ بِكَ مِنْ فِتْنَةِ الْمَحْيَا وَالْمَمَاتِ اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْمَأْثَمِ وَالْمَغْرَمِ");assert.equal(prayer.grade,'sahih');assert.equal(prayer.grader,'Darussalam');assert.equal(dailyDuaUrl(prayer),'https://sunnah.com/nasai:1309');assert.ok(DUA_REFS.includes(prayer.ref));assert.ok(DUA_LATIN[prayer.ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(prayer.title[l]);assert.ok(prayer.meaning[l]);}if(duaRecording(prayer.ref))assert.equal(matchedRecording(prayer.ref,prayer.arabic),duaRecording(prayer.ref));assert.ok(DUA_REFS.length>=250);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);assert.ok(Object.keys(DUA_RECORDINGS).length>=82);
});


test('V127 verified prayer refuge audio retains evidence and strict text matching',()=>{
 const ref='nasai:1309-refuge',item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);const recording=matchedRecording(ref,item.arabic);assert.ok(recording);assert.equal(recording.url,"https://audio.opendua.org/hisn/v0.0.3/OD-056.mp3");assert.equal(matchedRecording(ref,item.arabic+' الله'),null);
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));const e=report.recordings.find(x=>x.ref===ref);assert.equal(e.url,recording.url);assert.equal(e.sha256,"28dc6e39bf7b6fbe4a7426266b37a808c9b18f86799d7abdd29268c9dfca93fb");assert.equal(e.bytes,256712);assert.equal(e.seconds,25.632);assert.equal(e.technicalRun,49004203045);assert.equal(e.technicalJob,150727793663);assert.equal(e.listeningReview,'pending');assert.ok(Object.keys(DUA_RECORDINGS).length>=83);
});


test('V127 Nasai 5479 end-of-prayer context and five languages',()=>{
 const item=DAILY_DUAS.find(x=>x.ref==='nasai:5479-refuge');assert.ok(item);assert.equal(item.arabic,"اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْبُخْلِ وَأَعُوذُ بِكَ مِنَ الْجُبْنِ وَأَعُوذُ بِكَ مِنْ أَنْ أُرَدَّ إِلَى أَرْذَلِ الْعُمُرِ وَأَعُوذُ بِكَ مِنْ فِتْنَةِ الدُّنْيَا وَعَذَابِ الْقَبْرِ");assert.equal(item.grade,'sahih');assert.equal(item.grader,'Darussalam');assert.equal(item.topic,'prayer');assert.equal(dailyDuaUrl(item),'https://sunnah.com/nasai:5479');assert.ok(DUA_REFS.includes(item.ref));assert.ok(DUA_LATIN[item.ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]);assert.ok(item.meaning[l]);}if(duaRecording(item.ref))assert.equal(matchedRecording(item.ref,item.arabic),duaRecording(item.ref));assert.ok(DUA_REFS.length>=251);
});


test('V128 bulk preflight evidence remains separate from approved recordings',()=>{
 const archive=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-editorial-preflight-v127.json',import.meta.url)));assert.equal(archive.status,'technical-evidence-not-playback-approval');assert.equal(archive.technicalRun,49004564346);assert.equal(archive.verified.length,62);assert.equal(archive.rejected.length,1);assert.equal(new Set(archive.verified.map(x=>x.url)).size,62);assert.ok(archive.verified.every(x=>x.status==='editorial-technical-only'&&x.religiousReview==='pending'&&x.listeningReview==='pending'&&/^[a-f0-9]{64}$/.test(x.sha256)));assert.ok(!Object.values(DUA_RECORDINGS).some(x=>x.url===archive.rejected[0].url));
 const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));const expected=[["nasai:5479-refuge","https://audio.opendua.org/hisn/v0.0.3/OD-060.mp3","0ebcd8101b9fd203aeae5ed1a5d3419349d59a004c48d90177d63dea7b8ee0d6",235592,23.52],["bukhari:115-subhanallah","https://audio.opendua.org/hisn/v0.0.3/OD-240.mp3","9447189125a07d06a65e1549aa508deb24e456843c0364daa6605ff477ac6114",25352,2.496],["bukhari:6218-takbir","https://audio.opendua.org/hisn/v0.0.3/OD-241.mp3","52da9f6ef5853117f05681595f37ac5741d784386fd98ba64252010dd2ccdcbb",19352,1.896],["bukhari:3346-tawhid","https://audio.opendua.org/hisn/v0.0.3/OD-245.mp3","b2ba829e248d42583c84be17e7dc9fe7caf6de33db89227612f82beb41417803",46472,4.608]];
 for(const [ref,url,hash,bytes,seconds] of expected){const item=DAILY_DUAS.find(x=>x.ref===ref);assert.ok(item);assert.equal(matchedRecording(ref,item.arabic)?.url,url);assert.equal(matchedRecording(ref,item.arabic+' الله'),null);const e=report.recordings.find(x=>x.ref===ref);assert.equal(e.sha256,hash);assert.equal(e.bytes,bytes);assert.equal(e.seconds,seconds);assert.equal(e.technicalRun,49004564346);assert.equal(e.technicalJob,150728972769);assert.equal(e.listeningReview,'pending');for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.meaning[lang]);}assert.ok(DUA_REFS.includes(ref));}
 assert.ok(Object.keys(DUA_RECORDINGS).length>=87);assert.ok(DUA_REFS.length>=254);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);
});


test('V129 bulk Hisn compilation cards preserve five languages, source type, favorites and archived audio evidence',()=>{
 const decisions=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-hisn-v129.json',import.meta.url)));const archived=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-editorial-preflight-v127.json',import.meta.url)));const report=JSON.parse(fs.readFileSync(new URL('../docs/duas-audio-verification.json',import.meta.url)));
 assert.equal(decisions.recordings.length,30);assert.equal(new Set(decisions.recordings.map(x=>x.url)).size,30);assert.equal(decisions.dataAttribution.licenceId,'CC-BY-4.0');
 for(const row of decisions.recordings){const item=DAILY_DUAS.find(x=>x.ref===row.ref);assert.ok(item?.compilation);assert.ok(!item.grade);assert.equal(dailyDuaUrl(item),row.source);assert.match(row.source,/^https:\/\/sunnah\.com\/hisn:\d+$/);assert.equal(item.underlying,row.underlying);assert.equal(item.arabic,row.arabic);assert.ok(DUA_REFS.includes(row.ref));assert.equal(sanitizeDuaFavorites(JSON.stringify([row.ref])),JSON.stringify([row.ref]));assert.ok(DUA_LATIN[row.ref]);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]);assert.ok(item.meaning[l]);assert.match(dailyDuaSourceLabel(item,l),/Hisn al-Muslim|حصن المسلم/);}
 const proof=archived.verified.find(x=>x.url===row.url),e=report.recordings.find(x=>x.ref===row.ref);assert.ok(proof);assert.equal(proof.sha256,row.sha256);assert.equal(proof.arabic,row.arabic);assert.equal(e.sha256,row.sha256);assert.equal(e.technicalRun,49004564346);assert.equal(e.technicalJob,150728972769);assert.equal(e.listeningReview,'pending');assert.equal(row.independentReligiousReview,'pending');assert.equal(matchedRecording(row.ref,item.arabic)?.url,row.url);assert.equal(matchedRecording(row.ref,item.arabic+' الله'),null);}
 assert.ok(Object.keys(DUA_RECORDINGS).length>=117);assert.ok(DUA_REFS.length>=284);assert.equal(new Set(DUA_REFS).size,DUA_REFS.length);assert.equal(new Set(Object.values(DUA_RECORDINGS).map(x=>x.url)).size,Object.keys(DUA_RECORDINGS).length);
});


import {ALLAH_NAMES,findAllahNames,allahNameSource} from '../duas-view.mjs';
test('divine names have unique identifiers, Quranic references and five original explanations',()=>{assert.equal(ALLAH_NAMES.length,99);assert.equal(new Set(ALLAH_NAMES.map(x=>x.id)).size,99);assert.equal(new Set(ALLAH_NAMES.map(x=>x.arabic)).size,99);for(const item of ALLAH_NAMES){assert.ok(allahNameSource(item).url.startsWith('https://'));assert.match(item.arabic,/\p{Script=Arabic}/u);assert.ok(item.latin);for(const l of ['fr','en','tr','de','ar'])assert.ok(item.meaning[l]?.trim());}assert.equal(findAllahNames('Ar-Raḥmān','fr')[0].id,'rahman');assert.ok(findAllahNames('الغفور','ar').some(x=>x.id==='ghafur'));assert.equal(findAllahNames('not-a-real-name').length,0);assert.equal(Object.keys(DUA_RECORDINGS).length,117);});


test('the 99-name scholarly selection keeps Quran and Sunnah references distinct',()=>{const sources=ALLAH_NAMES.map(allahNameSource);assert.equal(sources.filter(x=>x.type==='quran').length,81);assert.equal(sources.filter(x=>x.type==='sunnah').length,16);assert.equal(sources.filter(x=>x.type==='secondary').length,2);assert.equal(allahNameSource(ALLAH_NAMES.find(x=>x.id==='shafi')).url,'https://sunnah.com/bukhari:5675');assert.equal(allahNameSource(ALLAH_NAMES.find(x=>x.id==='jawad')).label,'Sahih al-Jamiʿ 1744 (Al-Albani)');assert.throws(()=>allahNameSource({ref:'https://example.com'}));assert.ok(findAllahNames('الشافي','ar').some(x=>x.id==='shafi'));});


import {QUDSI_HADITHS,qudsiSource,findQudsiHadiths} from '../duas-view.mjs';
test('40 Qudsi study summaries retain numbering, references, five languages and distinct classification',()=>{assert.equal(QUDSI_HADITHS.length,40);assert.deepEqual(QUDSI_HADITHS.map(x=>x.id),Array.from({length:40},(_,i)=>i+1));for(const item of QUDSI_HADITHS){assert.equal(item.format,'summary');assert.equal(qudsiSource(item),'https://sunnah.com/qudsi40:'+item.id);assert.ok(item.narrator);assert.ok(item.collections);for(const l of ['fr','en','tr','de','ar']){assert.ok(item.title[l]?.trim());assert.ok(item.summary[l]?.trim());}}assert.equal(findQudsiHadiths('réconciliation','all','fr')[0].id,20);assert.ok(findQudsiHadiths('','justice','en').every(x=>x.topic==='justice'));assert.equal(findQudsiHadiths('unfindable123').length,0);assert.throws(()=>qudsiSource({id:41,ref:'qudsi40:41'}));assert.equal(ALLAH_NAMES.length,99);assert.equal(Object.keys(DUA_RECORDINGS).length,117);assert.ok(DUA_REFS.length>=284);});


import {PRAYER_LESSONS,PRAYER_RAKATS,prayerLessonPlan,prayerLessonSource} from '../duas-view.mjs';
test('prayer learning contains sourced localized steps and correct complete obligatory prayer sequences',()=>{assert.equal(PRAYER_LESSONS.length,20);assert.equal(new Set(PRAYER_LESSONS.map(x=>x.id)).size,20);for(const item of PRAYER_LESSONS){assert.ok(prayerLessonSource(item.ref).startsWith('https://'));for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]);assert.ok(item.body[lang]);}}assert.equal(prayerLessonPlan('wudu').length,8);assert.equal(prayerLessonPlan('tips').length,3);for(const [prayer,n] of Object.entries(PRAYER_RAKATS)){const p=prayerLessonPlan('prayer',prayer);assert.equal(p.filter(x=>x.id==='sujud').length,2*n);assert.equal(p.filter(x=>x.id==='recite').length,n);assert.deepEqual(p.filter(x=>x.id==='tashahhud').map(x=>x.rakat),n===2?[2]:[2,n]);assert.equal(p.at(-1).id,'salam');assert.equal(p.at(-1).rakat,n);assert.ok(p.every(x=>PRAYER_LESSONS.some(y=>y.id===x.id)));}assert.throws(()=>prayerLessonPlan('prayer','invalid'));assert.throws(()=>prayerLessonSource('javascript:bad'));assert.equal(ALLAH_NAMES.length,99);assert.equal(QUDSI_HADITHS.length,40);assert.equal(Object.keys(DUA_RECORDINGS).length,117);});


import {prayerFormula,prayerFormulaPlan} from '../duas-view.mjs';
test('prayer learning reuses exact sourced formulas and only matching licensed audio',()=>{for(const id of ['takbir','opening','fatiha','ikhlas','ruku','rise','praise','sujud','between','tashahhud','salawat','refuge','salam']){const f=prayerFormula(id);assert.ok(f.arabic);assert.ok(f.latin);for(const l of ['fr','en','tr','de','ar'])assert.ok(f.meaning[l]);}for(const id of ['takbir','between','tashahhud','salawat']){const f=prayerFormula(id);assert.ok(matchedRecording(f.audioRef,f.arabic),id);}assert.equal(prayerFormula('ruku').audioRef,null);assert.deepEqual(prayerFormulaPlan('recite',3,4),['fatiha']);assert.deepEqual(prayerFormulaPlan('recite',1,2),['fatiha','ikhlas']);assert.deepEqual(prayerFormulaPlan('tashahhud',2,4),['takbir','tashahhud']);assert.deepEqual(prayerFormulaPlan('tashahhud',4,4),['takbir','tashahhud','salawat','refuge']);assert.equal(prayerFormula('fatiha').arabic.split('\n').length,7);assert.equal(Object.keys(DUA_RECORDINGS).length,117);});


import {PRAYER_SCHOOL_TOPICS,PRAYER_KIDS_QUIZ,prayerQuizResult} from '../duas-view.mjs';
test('school comparison and family quiz contain sourced five-language content with safe scoring',()=>{assert.equal(PRAYER_SCHOOL_TOPICS.length,4);for(const t of PRAYER_SCHOOL_TOPICS){assert.ok(t.source.startsWith('https://dorar.net/'));assert.deepEqual(Object.keys(t.schools),['hanafi','maliki','shafii','hanbali']);for(const l of ['fr','en','tr','de','ar']){assert.ok(t.title[l]);for(const v of Object.values(t.schools))assert.ok(v[l]);}}assert.equal(PRAYER_KIDS_QUIZ.length,20);assert.equal(new Set(PRAYER_KIDS_QUIZ.map(x=>x.id)).size,20);for(const q of PRAYER_KIDS_QUIZ){assert.ok(PRAYER_LESSONS.some(x=>x.id===q.lesson));assert.equal(q.options.length,3);assert.ok(q.correct>=0&&q.correct<3);for(const l of ['fr','en','tr','de','ar']){assert.ok(q.question[l]);for(const o of q.options)assert.ok(o[l]);}}assert.deepEqual(prayerQuizResult({}),{answered:0,correct:0,total:20});assert.deepEqual(prayerQuizResult(Object.fromEntries(PRAYER_KIDS_QUIZ.map(q=>[q.id,q.correct]))),{answered:20,correct:20,total:20});assert.deepEqual(prayerQuizResult({qibla:99,face:0,arms:2}),{answered:2,correct:1,total:20});});


import {prayerPoseFrame} from '../duas-view.mjs';
test('articulated prayer frames preserve exact endpoints, joints and clamped motion',()=>{const poses=['stand','takbir','bow','prostrate','sit'];for(const from of poses)for(const to of poses){const a=prayerPoseFrame(from,to,0),b=prayerPoseFrame(from,to,1),m=prayerPoseFrame(from,to,.5);assert.deepEqual(a,prayerPoseFrame(from,from));assert.deepEqual(b,prayerPoseFrame(to,to));assert.equal(m.length,8);for(let i=0;i<8;i++){assert.equal(m[i][0],(a[i][0]+b[i][0])/2);assert.equal(m[i][1],(a[i][1]+b[i][1])/2);}assert.deepEqual(prayerPoseFrame(from,to,-1),a);assert.deepEqual(prayerPoseFrame(from,to,2),b);}assert.throws(()=>prayerPoseFrame('unknown','stand'));assert.throws(()=>prayerPoseFrame('stand','bow',NaN));assert.equal(Object.keys(DUA_RECORDINGS).length,117);});

import {PROPHET_STORIES} from '../prophet-stories.mjs';
test('first family stories have unique identifiers, exact Quran anchors and five languages',()=>{assert.equal(PROPHET_STORIES.length,16);assert.equal(new Set(PROPHET_STORIES.map(x=>x.id)).size,16);assert.deepEqual(PROPHET_STORIES.map(x=>x.ref),['2:37','11:37','11:56','11:61','2:127','12:90','11:88','20:25','38:18','27:19','21:83','37:126','21:87','3:38','19:30','21:107']);for(const item of PROPHET_STORIES)for(const lang of ['fr','en','tr','de','ar'])for(const field of ['name','title','story','lesson'])assert.ok(item[field][lang]);});

import {ADAM_CHAPTERS,ADAM_QUIZ,normalizeBookPage} from '../prophet-book.mjs';
test('Adam launch book has six localized chapters, bounded local position and three questions',()=>{assert.equal(ADAM_CHAPTERS.length,6);assert.equal(new Set(ADAM_CHAPTERS.map(c=>c.id)).size,6);assert.equal(ADAM_QUIZ.length,3);for(const c of ADAM_CHAPTERS){assert.ok(c.refs.every(r=>/^\d+:\d+$/.test(r)));assert.match(c.image,/^prophet-adam-[a-z]+\.svg$/);for(const l of ['fr','en','tr','de','ar']){assert.ok(c.title[l]);assert.ok(c.body[l])}}for(const q of ADAM_QUIZ){assert.equal(q.a.length,3);assert.ok(q.correct>=0&&q.correct<3);for(const l of ['fr','en','tr','de','ar']){assert.ok(q.q[l]);assert.ok(q.a.every(a=>a[l]))}}assert.equal(normalizeBookPage('5'),5);for(const v of ['6','-1','1.5','NaN',null,{}])assert.equal(normalizeBookPage(v),0);});

import {normalizeBookSize} from '../prophet-book.mjs';
test('Adam reading preferences are bounded and reflections are localized',()=>{for(const s of ['normal','large','xlarge'])assert.equal(normalizeBookSize(s),s);for(const s of [null,'','huge',{}])assert.equal(normalizeBookSize(s),'normal');for(const c of ADAM_CHAPTERS)for(const l of ['fr','en','tr','de','ar'])assert.ok(c.reflection[l]);assert.ok(ADAM_CHAPTERS[0].refs.includes('38:71'));assert.ok(ADAM_CHAPTERS[3].refs.includes('20:120'));});

import {PROPHET_BOOK_KEY,PROPHET_BOOK_SIZE_KEY} from '../prophet-book.mjs';
import {encryptProgress,decryptProgress} from '../privacy/progress-backup.mjs';
test('Adam reading position and text size survive encrypted migration without exposing unrelated local data',async()=>{const original=memoryStorage({[PROPHET_BOOK_KEY]:'4',[PROPHET_BOOK_SIZE_KEY]:'xlarge','deen-quran-last':'2','deen-prayer-journal-v1':'private','deen-account-token':'secret'});const progress=collectQuranProgress(original);assert.deepEqual(progress.reading,{[PROPHET_BOOK_KEY]:'4',[PROPHET_BOOK_SIZE_KEY]:'xlarge','deen-quran-last':'2'});const pass='migration-test-password';const encrypted=await encryptProgress(progress,pass);const target=memoryStorage();restoreQuranProgress(target,await decryptProgress(encrypted,pass));assert.equal(target.getItem(PROPHET_BOOK_KEY),'4');assert.equal(target.getItem(PROPHET_BOOK_SIZE_KEY),'xlarge');restoreQuranProgress(target,{reading:{'deen-quran-last':'3'}});assert.equal(target.getItem(PROPHET_BOOK_KEY),'4');for(const invalid of ['-1','6','01','1.5','<script>'])assert.throws(()=>restoreQuranProgress(target,{reading:{'deen-quran-last':'9',[PROPHET_BOOK_KEY]:invalid}}));assert.throws(()=>restoreQuranProgress(target,{reading:{'deen-quran-last':'9',[PROPHET_BOOK_SIZE_KEY]:'huge'}}));assert.equal(target.getItem('deen-quran-last'),'3');assert.equal(target.getItem(PROPHET_BOOK_SIZE_KEY),'xlarge');});

import {validateQuranProgress} from '../privacy/quran-progress.mjs';
test('backup verification validates allowed entries without touching storage and rejects foreign or malformed data',async()=>{const pass='migration-test-password';const encrypted=await encryptProgress({reading:{[PROPHET_BOOK_KEY]:'4','deen-quran-last':'2'}},pass);assert.equal(validateQuranProgress(await decryptProgress(encrypted,pass)).length,2);await assert.rejects(()=>decryptProgress(encrypted,'incorrect-password'));for(const bad of [{reading:{'deen-account-token':'secret'}},{reading:{[PROPHET_BOOK_KEY]:'8'}},{reading:{[PROPHET_BOOK_SIZE_KEY]:'bad'}},{reading:[]},{}])assert.throws(()=>validateQuranProgress(bad));});

import {NUH_CHAPTERS,NUH_QUIZ,NUH_BOOK,NUH_BOOK_KEY,NUH_BOOK_SIZE_KEY} from '../prophet-nuh.mjs';
const BOOK_LANGS=['fr','en','tr','de','ar'];
test('Nuh book has eight complete chapters in five languages, local art and an answerable quiz',()=>{
 assert.deepEqual(NUH_CHAPTERS.map(c=>c.id),['call','patience','dignity','ark','boarding','flood','son','peace']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of NUH_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-nuh-${c.id}.svg`)}
 for(const field of [NUH_BOOK.name,NUH_BOOK.intro,NUH_BOOK.prayer.label])complete(field);
 assert.equal(NUH_QUIZ.length,3);
 for(const q of NUH_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(Number.isInteger(q.correct)&&q.a[q.correct])}
 assert.ok(NUH_CHAPTERS.some(c=>c.id===NUH_BOOK.prayer.chapter));
});
test('Nuh references exist, belong to his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 // Surah: first and last verse of the passage about Nuh.
 const passages={7:[59,64],11:[25,49],23:[23,30],26:[105,120],29:[14,15],37:[75,82],54:[9,15],71:[1,28]};
 for(const c of NUH_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.ok(verse('71:28').text_uthmani.startsWith(NUH_BOOK.prayer.text));
 assert.ok(NUH_CHAPTERS.find(c=>c.id===NUH_BOOK.prayer.chapter).refs.includes('71:28'));
 // Pinned words behind the key facts stated in the book.
 const words=[['29:14','أَلْفَ سَنَةٍ إِلَّا خَمْسِينَ'],['11:44','ٱلْجُودِىِّ'],['54:13','أَلْوَٰحٍ'],['37:79','سَلَٰمٌ عَلَىٰ نُوحٍ'],['11:40','إِلَّا قَلِيلٌ'],['11:47','وَتَرْحَمْنِىٓ']];
 for(const [ref,text] of words){assert.ok(verse(ref).text_uthmani.normalize('NFC').includes(text.normalize('NFC')),ref);assert.ok(NUH_CHAPTERS.some(c=>c.refs.includes(ref)),ref)}
});
test('Nuh book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-nuh.mjs',...NUH_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of NUH_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});
test('Nuh reading position is bounded, independent from Adam and kept in the private backup',()=>{
 assert.equal(normalizeBookPage('7',NUH_CHAPTERS.length),7);assert.equal(normalizeBookPage('8',NUH_CHAPTERS.length),0);assert.equal(normalizeBookPage('7'),0);
 const reading={[PROPHET_BOOK_KEY]:'2',[NUH_BOOK_KEY]:'7',[NUH_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 const target=memoryStorage();restoreQuranProgress(target,{reading});assert.equal(target.getItem(NUH_BOOK_KEY),'7');assert.equal(target.getItem(PROPHET_BOOK_KEY),'2');
 for(const bad of [{[NUH_BOOK_KEY]:'8'},{[NUH_BOOK_KEY]:'x'},{[NUH_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});

import {IBRAHIM_CHAPTERS,IBRAHIM_QUIZ,IBRAHIM_BOOK,IBRAHIM_BOOK_KEY,IBRAHIM_BOOK_SIZE_KEY} from '../prophet-ibrahim.mjs';
test('Ibrahim book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(IBRAHIM_CHAPTERS.map(c=>c.id),['sky','father','idols','fire','valley','trial','guests','house']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of IBRAHIM_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-ibrahim-${c.id}.svg`)}
 for(const field of [IBRAHIM_BOOK.name,IBRAHIM_BOOK.intro,IBRAHIM_BOOK.prayer.label])complete(field);
 assert.equal(IBRAHIM_QUIZ.length,3);for(const q of IBRAHIM_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[NUH_BOOK_KEY]:'3',[IBRAHIM_BOOK_KEY]:'7',[IBRAHIM_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[IBRAHIM_BOOK_KEY]:'8'},{[IBRAHIM_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Ibrahim references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={2:[124,132],4:[125,125],6:[74,83],11:[69,76],14:[35,41],19:[41,50],21:[51,73],22:[26,29],29:[16,27],37:[83,113],51:[24,30]};
 for(const c of IBRAHIM_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.ok(verse('2:127').text_uthmani.endsWith(IBRAHIM_BOOK.prayer.text));
 // The Quran does not name the son in 37:101–107: no language may add a name.
 const trial=IBRAHIM_CHAPTERS.find(c=>c.id==='trial');
 for(const l of BOOK_LANGS)assert.doesNotMatch(trial.title[l]+trial.body[l]+trial.reflection[l],/Isma|İsmail|Is[h]?aq|İshak|إسماعيل|إسحاق/i);
 for(let a=101;a<=107;a++)assert.doesNotMatch(verse('37:'+a).text_clean,/سماعيل|سحاق/);
});
test('Ibrahim book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-ibrahim.mjs',...IBRAHIM_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of IBRAHIM_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

import {MUSA_CHAPTERS,MUSA_QUIZ,MUSA_BOOK,MUSA_BOOK_KEY,MUSA_BOOK_SIZE_KEY} from '../prophet-musa.mjs';
test('Musa book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(MUSA_CHAPTERS.map(c=>c.id),['river','return','forgiveness','well','valley','mission','truth','sea','tablets','patience']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of MUSA_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-musa-${c.id}.svg`)}
 for(const field of [MUSA_BOOK.name,MUSA_BOOK.intro,MUSA_BOOK.prayer.label])complete(field);
 assert.equal(MUSA_QUIZ.length,3);for(const q of MUSA_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[IBRAHIM_BOOK_KEY]:'3',[MUSA_BOOK_KEY]:'9',[MUSA_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[MUSA_BOOK_KEY]:'10'},{[MUSA_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Musa references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={7:[103,155],10:[75,92],18:[60,82],20:[9,98],26:[10,68],28:[3,43]};
 for(const c of MUSA_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 const parts=MUSA_BOOK.prayer.text.split(' ۝ ');
 assert.ok(verse('20:25').text_uthmani.endsWith(' '+parts[0]));
 assert.deepEqual(parts.slice(1),['20:26','20:27','20:28'].map(ref=>verse(ref).text_uthmani));
 // French readers see "Moussa" everywhere; the other languages keep "Musa".
 const french=[];JSON.stringify([MUSA_CHAPTERS,MUSA_QUIZ,MUSA_BOOK,PROPHET_STORIES],(key,value)=>{if(key==='fr')french.push(value);return value});
 assert.doesNotMatch(french.join(' '),/\bMusa\b/);assert.match(MUSA_BOOK.name.fr,/^Moussa \(Moïse\)/);assert.match(MUSA_BOOK.name.en,/^Musa /);
 // The Quran names neither the father in Madyan nor the servant of 18:65: the book may not either.
 const all=JSON.stringify(MUSA_CHAPTERS);
 assert.doesNotMatch(all,/Khidr|Khadir|Hızır|Chidr|الخضر|Shu.?a[iy]b|Şuayb|شعيب/i);
});
test('Musa book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-musa.mjs',...MUSA_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of MUSA_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

import {ISA_CHAPTERS,ISA_QUIZ,ISA_BOOK,ISA_BOOK_KEY,ISA_BOOK_SIZE_KEY} from '../prophet-isa.mjs';
test('Issa book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(ISA_CHAPTERS.map(c=>c.id),['maryam', 'news', 'palm', 'cradle', 'message', 'signs', 'helpers', 'table', 'raised', 'servant']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of ISA_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-isa-${c.id}.svg`)}
 for(const field of [ISA_BOOK.name,ISA_BOOK.intro,ISA_BOOK.prayer.label])complete(field);
 assert.equal(ISA_QUIZ.length,3);for(const q of ISA_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[MUSA_BOOK_KEY]:'3',[ISA_BOOK_KEY]:'9',[ISA_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[ISA_BOOK_KEY]:'10'},{[ISA_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Issa references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={3:[35,59],4:[157,172],5:[46,118],19:[16,36],43:[57,65],57:[27,27],61:[6,14]};
 for(const c of ISA_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.ok(verse('5:114').text_uthmani.endsWith(' '+ISA_BOOK.prayer.text));
 // 19:17 and 19:24 do not name who speaks to Maryam: the book may not either.
 assert.doesNotMatch(JSON.stringify(ISA_CHAPTERS),/Gabriel|D?jibr|Cebrail|جبريل/i);
 // Signs are always attributed to Allah's permission, and 4:157-158 is always cited for the raising.
 const by=id=>ISA_CHAPTERS.find(c=>c.id===id),permission={fr:'permission d’Allah',en:'Allah’s permission',tr:'Allah’ın izniyle',de:'Allahs Erlaubnis',ar:'بإذن الله'};
 for(const l of BOOK_LANGS)assert.ok(by('signs').body[l].split(permission[l]).length>3,l);
 for(const ref of ['4:157','4:158'])assert.ok(by('raised').refs.includes(ref));
});
test('Issa book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-isa.mjs',...ISA_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of ISA_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

import {YUSUF_CHAPTERS,YUSUF_QUIZ,YUSUF_BOOK,YUSUF_BOOK_KEY,YUSUF_BOOK_SIZE_KEY} from '../prophet-yusuf.mjs';
test('Youssouf book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(YUSUF_CHAPTERS.map(c=>c.id),['dream', 'well', 'egypt', 'honesty', 'prison', 'harvest', 'storehouses', 'brothers', 'hope', 'reunion']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of YUSUF_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-yusuf-${c.id}.svg`)}
 for(const field of [YUSUF_BOOK.name,YUSUF_BOOK.intro,YUSUF_BOOK.prayer.label])complete(field);
 assert.equal(YUSUF_QUIZ.length,3);for(const q of YUSUF_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[MUSA_BOOK_KEY]:'3',[YUSUF_BOOK_KEY]:'9',[YUSUF_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[YUSUF_BOOK_KEY]:'10'},{[YUSUF_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Youssouf references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={12:[3,101]};
 for(const c of YUSUF_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.equal(verse('12:101').text_uthmani,'۞ '+YUSUF_BOOK.prayer.text);
 // The surah names neither the brother, the master nor his wife: the book may not either.
 assert.doesNotMatch(JSON.stringify(YUSUF_CHAPTERS),/Ben.?yamin|Benjamin|Bünyamin|Zul[ae][iy]kha|Züleyha|Suleika|Potiphar|بنيامين|زليخا/i);
 // The child-protection message and "only to Allah" stay in every language.
 const by=id=>YUSUF_CHAPTERS.find(c=>c.id===id),only={fr:'que pour Allah',en:'only to Allah',tr:'yalnızca Allah’a',de:'nur vor Allah',ar:'إلا لله'},no={fr:'dire non',en:'say no',tr:'hayır demeye',de:'Nein sagen',ar:'تقول لا'};
 for(const l of BOOK_LANGS){assert.ok(by('reunion').reflection[l].includes(only[l]),l);assert.ok(by('honesty').reflection[l].includes(no[l]),l)}
 const french=[];JSON.stringify([YUSUF_CHAPTERS,YUSUF_QUIZ,YUSUF_BOOK,PROPHET_STORIES],(key,value)=>{if(key==='fr')french.push(value);return value});
 assert.doesNotMatch(french.join(' '),/\bYusuf\b/);
});
test('Youssouf book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-yusuf.mjs',...YUSUF_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of YUSUF_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

import {YUNUS_CHAPTERS,YUNUS_QUIZ,YUNUS_BOOK,YUNUS_BOOK_KEY,YUNUS_BOOK_SIZE_KEY} from '../prophet-yunus.mjs';
test('Younous book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(YUNUS_CHAPTERS.map(c=>c.id),['messenger', 'departure', 'ship', 'darkness', 'shore', 'people']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of YUNUS_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-yunus-${c.id}.svg`)}
 for(const field of [YUNUS_BOOK.name,YUNUS_BOOK.intro,YUNUS_BOOK.prayer.label])complete(field);
 assert.equal(YUNUS_QUIZ.length,3);for(const q of YUNUS_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[MUSA_BOOK_KEY]:'3',[YUNUS_BOOK_KEY]:'5',[YUNUS_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[YUNUS_BOOK_KEY]:'6'},{[YUNUS_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Younous references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={4:[163,163],6:[86,86],10:[98,98],21:[87,88],37:[139,148],68:[48,50]};
 for(const c of YUNUS_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.ok(verse('21:87').text_uthmani.endsWith(' '+YUNUS_BOOK.prayer.text));assert.equal(YUNUS_BOOK.prayer.text.split(' ').length,9);
 // The Quran names neither his town nor a whale: the book may not either.
 assert.doesNotMatch(JSON.stringify(YUNUS_CHAPTERS),/Nin[ei]v|Ninova|نينوى|balein|whale|balina|\bWal\b/i);
 const french=[];JSON.stringify([YUNUS_CHAPTERS,YUNUS_QUIZ,YUNUS_BOOK,PROPHET_STORIES],(key,value)=>{if(key==='fr')french.push(value);return value});
 assert.doesNotMatch(french.join(' '),/\bYunus\b/);
});
test('Younous book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-yunus.mjs',...YUNUS_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of YUNUS_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

import {MUHAMMAD_CHAPTERS,MUHAMMAD_QUIZ,MUHAMMAD_BOOK,MUHAMMAD_BOOK_KEY,MUHAMMAD_BOOK_SIZE_KEY} from '../prophet-muhammad.mjs';
test('Muhammad book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(MUHAMMAD_CHAPTERS.map(c=>c.id),['orphan', 'read', 'call', 'patience', 'night', 'cave', 'medina', 'mercy', 'makkah', 'seal']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of MUHAMMAD_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-muhammad-${c.id}.svg`)}
 for(const field of [MUHAMMAD_BOOK.name,MUHAMMAD_BOOK.intro,MUHAMMAD_BOOK.prayer.label])complete(field);
 assert.equal(MUHAMMAD_QUIZ.length,3);for(const q of MUHAMMAD_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[MUSA_BOOK_KEY]:'3',[MUHAMMAD_BOOK_KEY]:'9',[MUHAMMAD_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[MUHAMMAD_BOOK_KEY]:'10'},{[MUHAMMAD_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Muhammad references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={2:[97,144],3:[144,159],5:[3,3],6:[33,34],7:[158,158],8:[30,30],9:[40,128],15:[94,95],17:[1,1],18:[110,110],20:[114,114],21:[107,107],26:[214,215],29:[48,48],33:[21,56],34:[28,28],42:[52,52],48:[18,27],53:[17,18],59:[8,9],68:[4,4],74:[1,3],93:[3,11],94:[1,6],96:[1,5],110:[1,3]};
 for(const c of MUHAMMAD_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.ok(verse('20:114').text_uthmani.endsWith(' '+MUHAMMAD_BOOK.prayer.text));assert.equal(MUHAMMAD_BOOK.prayer.text.split(' ').length,3);
 // Quran only: nothing from the sira may slip in, such as household, companions, places or battles.
 assert.doesNotMatch(JSON.stringify(MUHAMMAD_CHAPTERS),/Khadi|Hatice|Aisha|Aïcha|Bakr|Bekir|Bilal|Hira|Thawr|Buraq|Burak|Badr|Bedir|خديجة|عائشة|بكر|بلال|حراء|ثور|براق|بدر/i);
 // Every mention of his name carries the salutation, also after a Turkish case ending.
 const texts=[];JSON.stringify([MUHAMMAD_CHAPTERS,MUHAMMAD_QUIZ,MUHAMMAD_BOOK,PROPHET_STORIES.find(x=>x.id==='muhammad')],(key,value)=>{if(BOOK_LANGS.includes(key))texts.push(value);return value});
 for(const value of texts)assert.doesNotMatch(value,/(?:Muhamm[ae]d(?:’\p{L}+)?|محمدا?)(?![\p{L}’])(?! ﷺ)/u);
 const last=MUHAMMAD_CHAPTERS.at(-1).body,only={fr:'n’adorent qu’Allah',en:'worship only Allah',tr:'yalnızca Allah’a kulluk',de:'dienen aber nur Allah',ar:'ولا يعبدون إلا الله'};
 for(const l of BOOK_LANGS)assert.ok(last[l].includes(only[l]),l);
});
test('Muhammad book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-muhammad.mjs',...MUHAMMAD_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of MUHAMMAD_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

import {SULAYMAN_CHAPTERS,SULAYMAN_QUIZ,SULAYMAN_BOOK,SULAYMAN_BOOK_KEY,SULAYMAN_BOOK_SIZE_KEY} from '../prophet-sulayman.mjs';
test('Soulayman book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(SULAYMAN_CHAPTERS.map(c=>c.id),['gifts', 'judgement', 'wind', 'ants', 'hoopoe', 'letter', 'throne', 'palace', 'staff']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of SULAYMAN_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-sulayman-${c.id}.svg`)}
 for(const field of [SULAYMAN_BOOK.name,SULAYMAN_BOOK.intro,SULAYMAN_BOOK.prayer.label])complete(field);
 assert.equal(SULAYMAN_QUIZ.length,3);for(const q of SULAYMAN_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[MUSA_BOOK_KEY]:'3',[SULAYMAN_BOOK_KEY]:'8',[SULAYMAN_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[SULAYMAN_BOOK_KEY]:'9'},{[SULAYMAN_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Soulayman references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={2:[102,102],6:[84,84],21:[78,81],27:[15,44],34:[12,14],38:[30,40]};
 for(const c of SULAYMAN_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.ok(verse('27:19').text_uthmani.endsWith(' '+SULAYMAN_BOOK.prayer.text));assert.match(SULAYMAN_BOOK.prayer.text.normalize('NFD').replace(/[^\u0621-\u064a ]/g,''),/^رب /);
 // The surah names neither the queen nor the one who brought the throne.
 assert.doesNotMatch(JSON.stringify(SULAYMAN_CHAPTERS),/Bilq|Balq|Belk[iı]s|Asaf|Âsaf|بلقيس|آصف/i);
 // The disputed passage 38:31-34 is not told without a religious reviewer.
 assert.ok(!SULAYMAN_CHAPTERS.flatMap(c=>c.refs).some(ref=>['38:31','38:32','38:33','38:34'].includes(ref)));
 const french=[];JSON.stringify([SULAYMAN_CHAPTERS,SULAYMAN_QUIZ,SULAYMAN_BOOK,PROPHET_STORIES],(key,value)=>{if(key==='fr')french.push(value);return value});
 assert.doesNotMatch(french.join(' '),/\bSulayman\b/);
});
test('Soulayman book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-sulayman.mjs',...SULAYMAN_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of SULAYMAN_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

import {DAWUD_CHAPTERS,DAWUD_QUIZ,DAWUD_BOOK,DAWUD_BOOK_KEY,DAWUD_BOOK_SIZE_KEY} from '../prophet-dawud.mjs';
test('Dawud book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(DAWUD_CHAPTERS.map(c=>c.id),['river', 'courage', 'psalms', 'mountains', 'iron', 'ewe', 'justice', 'gratitude']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of DAWUD_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-dawud-${c.id}.svg`)}
 for(const field of [DAWUD_BOOK.name,DAWUD_BOOK.intro,DAWUD_BOOK.prayer.label])complete(field);
 assert.equal(DAWUD_QUIZ.length,3);for(const q of DAWUD_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[MUSA_BOOK_KEY]:'3',[DAWUD_BOOK_KEY]:'7',[DAWUD_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[DAWUD_BOOK_KEY]:'8'},{[DAWUD_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Dawud references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={2:[246,251],4:[163,163],17:[55,55],21:[78,105],27:[15,16],34:[10,13],38:[17,30]};
 for(const c of DAWUD_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.ok(verse('2:250').text_uthmani.endsWith(' '+DAWUD_BOOK.prayer.text));assert.equal(DAWUD_BOOK.prayer.text.split(' ').length,10);
 // Neither the weapon against Jalut nor a cause for 38:24 is in the Quran: the book may not add them.
 assert.doesNotMatch(JSON.stringify(DAWUD_CHAPTERS),/fronde|sling|sapan|Schleuder|مقلاع|Uri[ea]|Urie|Baths|Batseba|أوريا/i);
});
test('Dawud book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-dawud.mjs',...DAWUD_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of DAWUD_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

import {AYYUB_CHAPTERS,AYYUB_QUIZ,AYYUB_BOOK,AYYUB_BOOK_KEY,AYYUB_BOOK_SIZE_KEY} from '../prophet-ayyub.mjs';
test('Ayyoub book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(AYYUB_CHAPTERS.map(c=>c.id),['servant', 'hardship', 'prayer', 'spring', 'family', 'patience']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of AYYUB_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-ayyub-${c.id}.svg`)}
 for(const field of [AYYUB_BOOK.name,AYYUB_BOOK.intro,AYYUB_BOOK.prayer.label])complete(field);
 assert.equal(AYYUB_QUIZ.length,3);for(const q of AYYUB_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[MUSA_BOOK_KEY]:'3',[AYYUB_BOOK_KEY]:'5',[AYYUB_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[AYYUB_BOOK_KEY]:'6'},{[AYYUB_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Ayyoub references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={4:[163,163],6:[84,84],21:[83,84],38:[41,44]};
 for(const c of AYYUB_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.ok(verse('21:83').text_uthmani.endsWith(' '+AYYUB_BOOK.prayer.text));assert.equal(AYYUB_BOOK.prayer.text.split(' ').length,6);
 // A sick child must read, in every language, that it is not their fault and that treatment goes with prayer.
 const by=id=>AYYUB_CHAPTERS.find(c=>c.id===id).reflection,fault={fr:'pas ta faute',en:'not your fault',tr:'suçun değildir',de:'nicht deine Schuld',ar:'ليس ذنبك'},care={fr:'se faire soigner',en:'get treatment',tr:'tedavi olabiliriz',de:'behandeln lassen',ar:'ونتداوى'};
 for(const l of BOOK_LANGS){assert.ok(by('hardship')[l].includes(fault[l]),l);assert.ok(by('spring')[l].includes(care[l]),l)}
 const french=[];JSON.stringify([AYYUB_CHAPTERS,AYYUB_QUIZ,AYYUB_BOOK,PROPHET_STORIES],(key,value)=>{if(key==='fr')french.push(value);return value});
 assert.doesNotMatch(french.join(' '),/\bAyyub\b/);
});
test('Ayyoub book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-ayyub.mjs',...AYYUB_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of AYYUB_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

import {ZAKARIYA_CHAPTERS,ZAKARIYA_QUIZ,ZAKARIYA_BOOK,ZAKARIYA_BOOK_KEY,ZAKARIYA_BOOK_SIZE_KEY} from '../prophet-zakariya.mjs';
test('Zakariya book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(ZAKARIYA_CHAPTERS.map(c=>c.id),['care', 'call', 'news', 'sign', 'book', 'kindness', 'together']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of ZAKARIYA_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-zakariya-${c.id}.svg`)}
 for(const field of [ZAKARIYA_BOOK.name,ZAKARIYA_BOOK.intro,ZAKARIYA_BOOK.prayer.label])complete(field);
 assert.equal(ZAKARIYA_QUIZ.length,3);for(const q of ZAKARIYA_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[MUSA_BOOK_KEY]:'3',[ZAKARIYA_BOOK_KEY]:'6',[ZAKARIYA_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[ZAKARIYA_BOOK_KEY]:'7'},{[ZAKARIYA_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Zakariya references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={3:[37,41],6:[85,85],19:[3,15],21:[89,90]};
 for(const c of ZAKARIYA_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.ok(verse('3:38').text_uthmani.endsWith(' '+ZAKARIYA_BOOK.prayer.text));assert.ok(ZAKARIYA_BOOK.prayer.text.split(' ').length>=9);
});
test('Zakariya book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-zakariya.mjs',...ZAKARIYA_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of ZAKARIYA_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

import {SALIH_CHAPTERS,SALIH_QUIZ,SALIH_BOOK,SALIH_BOOK_KEY,SALIH_BOOK_SIZE_KEY} from '../prophet-salih.mjs';
test('Salih book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(SALIH_CHAPTERS.map(c=>c.id),['valley', 'call', 'doubt', 'camel', 'harm', 'saved', 'lesson']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of SALIH_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-salih-${c.id}.svg`)}
 for(const field of [SALIH_BOOK.name,SALIH_BOOK.intro,SALIH_BOOK.prayer.label])complete(field);
 assert.equal(SALIH_QUIZ.length,3);for(const q of SALIH_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[MUSA_BOOK_KEY]:'3',[SALIH_BOOK_KEY]:'6',[SALIH_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[SALIH_BOOK_KEY]:'7'},{[SALIH_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Salih references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={7:[73,79],11:[61,68],15:[80,84],26:[141,159],27:[45,53],54:[23,31],91:[11,15]};
 for(const c of SALIH_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.ok(verse('11:61').text_uthmani.endsWith(' '+SALIH_BOOK.prayer.text));assert.equal(SALIH_BOOK.prayer.text.split(' ').length,4);
 // The label must not present these words as a supplication.
 assert.doesNotMatch(JSON.stringify(SALIH_BOOK.prayer.label),/invocation|supplication|dua|Bittgebet|دعاء/i);
});
test('Salih book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-salih.mjs',...SALIH_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of SALIH_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

import {HUD_CHAPTERS,HUD_QUIZ,HUD_BOOK,HUD_BOOK_KEY,HUD_BOOK_SIZE_KEY} from '../prophet-hud.mjs';
test('Hud book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(HUD_CHAPTERS.map(c=>c.id),['strong', 'call', 'rain', 'words', 'trust', 'cloud', 'saved']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of HUD_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-hud-${c.id}.svg`)}
 for(const field of [HUD_BOOK.name,HUD_BOOK.intro,HUD_BOOK.prayer.label])complete(field);
 assert.equal(HUD_QUIZ.length,3);for(const q of HUD_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[MUSA_BOOK_KEY]:'3',[HUD_BOOK_KEY]:'6',[HUD_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[HUD_BOOK_KEY]:'7'},{[HUD_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Hud references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={7:[65,72],11:[50,60],26:[123,140],41:[15,16],46:[21,26],69:[6,8]};
 for(const c of HUD_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.ok(verse('11:56').text_uthmani.startsWith(HUD_BOOK.prayer.text+' '));assert.equal(HUD_BOOK.prayer.text.split(' ').length,6);
 // The label must not present these words as a supplication.
 assert.doesNotMatch(JSON.stringify(HUD_BOOK.prayer.label),/invocation|supplication|dua|Bittgebet|دعاء/i);
});
test('Hud book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-hud.mjs',...HUD_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of HUD_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

import {SHUAYB_CHAPTERS,SHUAYB_QUIZ,SHUAYB_BOOK,SHUAYB_BOOK_KEY,SHUAYB_BOOK_SIZE_KEY} from '../prophet-shuayb.mjs';
test('Shuayb book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(SHUAYB_CHAPTERS.map(c=>c.id),['market', 'call', 'scales', 'example', 'mercy', 'pressure', 'saved']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of SHUAYB_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-shuayb-${c.id}.svg`)}
 for(const field of [SHUAYB_BOOK.name,SHUAYB_BOOK.intro,SHUAYB_BOOK.prayer.label])complete(field);
 assert.equal(SHUAYB_QUIZ.length,3);for(const q of SHUAYB_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[MUSA_BOOK_KEY]:'3',[SHUAYB_BOOK_KEY]:'6',[SHUAYB_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[SHUAYB_BOOK_KEY]:'7'},{[SHUAYB_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Shuayb references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={7:[85,93],11:[84,95],26:[176,191],29:[36,37]};
 for(const c of SHUAYB_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.ok(verse('11:88').text_uthmani.endsWith(' '+SHUAYB_BOOK.prayer.text));assert.equal(SHUAYB_BOOK.prayer.text.split(' ').length,9);
 // The label must not present these words as a supplication.
 assert.doesNotMatch(JSON.stringify(SHUAYB_BOOK.prayer.label),/invocation|supplication|dua|Bittgebet|دعاء/i);
});
test('Shuayb book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-shuayb.mjs',...SHUAYB_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of SHUAYB_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

import {ILYAS_CHAPTERS,ILYAS_QUIZ,ILYAS_BOOK,ILYAS_BOOK_KEY,ILYAS_BOOK_SIZE_KEY} from '../prophet-ilyas.mjs';
test('Ilyas book is complete in five languages with bounded private progress',()=>{
 assert.deepEqual(ILYAS_CHAPTERS.map(c=>c.id),['messenger', 'question', 'lord', 'answer', 'peace']);
 const complete=o=>{assert.deepEqual(Object.keys(o).sort(),[...BOOK_LANGS].sort());for(const l of BOOK_LANGS)assert.ok(o[l].trim());assert.match(o.ar,/[\u0600-\u06ff]/)};
 for(const c of ILYAS_CHAPTERS){for(const field of ['title','body','reflection'])complete(c[field]);assert.equal(c.image,`prophet-ilyas-${c.id}.svg`)}
 for(const field of [ILYAS_BOOK.name,ILYAS_BOOK.intro,ILYAS_BOOK.prayer.label])complete(field);
 assert.equal(ILYAS_QUIZ.length,3);for(const q of ILYAS_QUIZ){complete(q.q);assert.equal(q.a.length,3);q.a.forEach(complete);assert.ok(q.a[q.correct])}
 const reading={[MUSA_BOOK_KEY]:'3',[ILYAS_BOOK_KEY]:'4',[ILYAS_BOOK_SIZE_KEY]:'large'};
 assert.deepEqual(collectQuranProgress(memoryStorage(reading)).reading,reading);
 for(const bad of [{[ILYAS_BOOK_KEY]:'5'},{[ILYAS_BOOK_SIZE_KEY]:'huge'}])assert.throws(()=>restoreQuranProgress(memoryStorage(),{reading:bad}));
});
test('Ilyas references exist, match his Quranic passages and quote the pinned text exactly',async()=>{
 const {readFile}=await import('node:fs/promises');
 const quran=JSON.parse(await readFile(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
 const verse=ref=>quran.find(v=>v.surah+':'+v.ayah===ref);
 const passages={6:[85,85],37:[123,132]};
 for(const c of ILYAS_CHAPTERS){
  assert.equal(new Set(c.refs).size,c.refs.length);
  for(const ref of c.refs){const [s,a]=ref.split(':').map(Number);assert.ok(verse(ref),ref);assert.ok(passages[s]&&a>=passages[s][0]&&a<=passages[s][1],ref)}
 }
 assert.equal(verse('37:126').text_uthmani,ILYAS_BOOK.prayer.text);
 // The label must not present these words as a supplication.
 assert.doesNotMatch(JSON.stringify(ILYAS_BOOK.prayer.label),/invocation|supplication|dua|Bittgebet|دعاء/i);
});
test('Ilyas book and its illustrations are part of the offline shell',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const file of ['prophet-ilyas.mjs',...ILYAS_CHAPTERS.map(c=>c.image)]){await access(new URL('../'+file,import.meta.url));assert.equal(worker.split(`'./${file}'`).length-1,2,file)}
 for(const c of ILYAS_CHAPTERS)assert.doesNotMatch(await readFile(new URL('../'+c.image,import.meta.url),'utf8'),/<script|<image|href=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});
