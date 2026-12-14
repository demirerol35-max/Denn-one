import test from 'node:test';
import assert from 'node:assert/strict';
import {WebQuranPlayer,validAudioUrl,validQueue,normalizeSettings,saveListening,readHistory,shouldSaveListening,downloadAudio,AUDIO_CACHE} from '../quran-audio.mjs';
import {READER_WORDS} from '../quran-reader-i18n.mjs';
const queue={surah:112,title:'112 · Al-Ikhlas',reciter:'ar.alafasy',tracks:[1,2,3,4].map(verse=>({verse,url:'https://cdn.islamic.network/quran/audio/128/ar.alafasy/'+(6221+verse)+'.mp3'}))};
class FakeAudio {
 constructor(){this.currentTime=0;this.paused=true;this.ended=false;this.events={};this.duration=20}
 addEventListener(name,fn){this.events[name]=fn}
 async play(){this.paused=false;this.events.loadedmetadata?.();this.onplay?.()}
 pause(){this.paused=true;this.onpause?.()}
 end(){this.currentTime=20;this.ended=true;this.onended?.()}
}
function player(t,options={}){const sounds=[];const p=new WebQuranPlayer({audioFactory:()=>{const a=new FakeAudio();sounds.push(a);return a},cacheStorage:null,...options});t.after(()=>p.stop());return {p,sounds}}
const flush=()=>new Promise(r=>setImmediate(r));
test('audio boundary rejects credentials, arbitrary paths, ports, schemes and mismatched reciters',()=>{
 assert.equal(validQueue(queue),true);
 for(const url of ['http://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3','https://cdn.islamic.network.evil.test/quran/audio/128/ar.alafasy/1.mp3','https://u@cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3','https://cdn.islamic.network:444/quran/audio/128/ar.alafasy/1.mp3','https://cdn.islamic.network/quran/audio/128/ar.alafasy/0.mp3','https://cdn.islamic.network/quran/audio/128/ar.alafasy/6237.mp3','https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3?private=1','file:///data/secret'])assert.equal(validAudioUrl(url),false,url);
 assert.equal(validQueue({...queue,reciter:'ar.husary'}),false);assert.equal(validQueue({...queue,tracks:[queue.tracks[1]]}),false);
 assert.deepEqual(normalizeSettings({speed:NaN,gap:200,repeatCount:-1}),{speed:1,gap:0,repeatCount:1,repeat:false});
});
test('pause preserves milliseconds and resume never overlaps two audio objects',async t=>{
 const {p,sounds}=player(t);await p.load(queue,2,5000);assert.equal(sounds[0].currentTime,5);sounds[0].currentTime=8.5;p.pause();assert.equal(p.state().position,8500);await p.play();assert.equal(sounds[1].currentTime,8.5);assert.equal(sounds.filter(a=>!a.paused).length,1);p.stop();assert.equal(p.state().position,0);
});
test('three repetitions and gaps advance once; pause during a gap cancels its callback',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});const {p,sounds}=player(t);p.configure({repeatCount:3,gap:3});await p.load(queue);
 sounds.at(-1).end();t.mock.timers.tick(3000);await flush();assert.equal(p.index,0);assert.equal(sounds.length,2);
 sounds.at(-1).end();p.pause();t.mock.timers.tick(30000);await flush();assert.equal(sounds.length,2);assert.equal(p.playing,false);
 await p.load(queue);for(let i=0;i<3;i++){sounds.at(-1).end();t.mock.timers.tick(3000);await flush()}assert.equal(p.index,1);
});
test('stop and a newer request cancel asynchronous cache lookups before audio starts',async t=>{
 let finish;const cache={open:()=>new Promise(r=>finish=r)};const {p,sounds}=player(t,{cacheStorage:cache});const pending=p.load(queue);p.stop();finish({match:async()=>null});await pending;assert.equal(sounds.length,0);
 let first;cache.open=()=>new Promise(r=>first=r);const old=p.load(queue,0);cache.open=async()=>({match:async()=>null});await p.load(queue,2);first({match:async()=>null});await old;assert.equal(p.index,2);assert.equal(sounds.length,1);
});
test('sleep expiry cancels infinite repeats and never restarts after stop',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});const {p,sounds}=player(t);p.configure({repeat:true,gap:10});await p.load(queue);p.setSleep(1);sounds[0].end();t.mock.timers.tick(60000);await flush();assert.equal(p.playing,false);assert.equal(p.reason,'sleep');const count=sounds.length;t.mock.timers.tick(60000);await flush();assert.equal(sounds.length,count);
});
test('natural completion, errors and speed changes have explicit state',async t=>{
 const {p,sounds}=player(t);await p.load(queue,3);p.configure({speed:.75});assert.equal(sounds[0].playbackRate,.75);sounds[0].end();assert.equal(p.reason,'ended');await p.play();assert.equal(p.index,0);sounds.at(-1).onerror();assert.equal(p.playing,false);assert.equal(p.reason,'error');
});
test('listening history is bounded, validated and keeps distinct reciters',()=>{
 const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
 for(let s=1;s<=60;s++)saveListening({surah:s,title:'Surah '+s,reciter:'ar.alafasy',index:0,position:0},storage);
 assert.equal(readHistory(storage).length,50);saveListening({surah:60,title:'Surah 60',reciter:'ar.husary',index:2,position:1200},storage);assert.equal(readHistory(storage)[0].reciter,'ar.husary');assert.equal(readHistory(storage)[1].reciter,'ar.alafasy');storage.setItem('deen-quran-listening','[null,{"surah":999}]');assert.deepEqual(readHistory(storage),[]);
});
test('downloads are explicit, reusable, cancellable and reject non-audio content',async()=>{
 const map=new Map(),cache={keys:async()=>[...map.keys()],match:async k=>map.get(k)?.clone(),put:async(k,v)=>map.set(k,v)},cacheStorage={open:async name=>{assert.equal(name,AUDIO_CACHE);return cache}};let calls=0;
 const fetcher=async()=>{calls++;return new Response(new Uint8Array([1,2,3]),{headers:{'content-type':'audio/mpeg'}})};
 await downloadAudio(queue,{cacheStorage,fetcher});assert.equal(calls,4);await downloadAudio(queue,{cacheStorage,fetcher});assert.equal(calls,4);
 const abort=new AbortController();abort.abort();await assert.rejects(downloadAudio(queue,{cacheStorage,fetcher,signal:abort.signal}));
 map.clear();await assert.rejects(downloadAudio(queue,{cacheStorage,fetcher:async()=>new Response('<html>',{headers:{'content-type':'text/html'}})}));assert.equal(map.size,0);
});
test('every reader label has a nonempty translation in the five languages',()=>{
 const keys=Object.keys(READER_WORDS.fr).sort();for(const lang of ['fr','en','tr','de','ar']){assert.deepEqual(Object.keys(READER_WORDS[lang]).sort(),keys);for(const value of Object.values(READER_WORDS[lang]))assert.ok(value.trim())}
});
test('progress reports duration and seeking preserves play or pause',async t=>{
 const {p,sounds}=player(t);await p.load(queue);assert.equal(p.state().duration,20000);
 p.seek(7500);assert.equal(sounds[0].currentTime,7.5);assert.equal(p.state().playing,true);
 p.pause();p.seek(9500);assert.equal(p.state().position,9500);assert.equal(p.state().playing,false);
 await p.play();assert.equal(sounds.at(-1).currentTime,9.5);p.seek(99999);assert.equal(p.state().position,20000);
});

test('paused duplicates do not rewrite listening history; real changes are persisted',()=>{
 const playing={surah:112,reciter:'ar.alafasy',index:0,position:1000,reason:'playing',playing:true};
 assert.equal(shouldSaveListening(playing,null,0),true);
 assert.equal(shouldSaveListening({...playing},playing,60000),false);
 assert.equal(shouldSaveListening({...playing,position:2000},playing,4999),false);
 assert.equal(shouldSaveListening({...playing,position:2000},playing,5000),true);
 const paused={...playing,reason:'paused',playing:false};
 assert.equal(shouldSaveListening(paused,playing,100),true);
 assert.equal(shouldSaveListening({...paused},paused,100000),false);
 assert.equal(shouldSaveListening({...paused,position:5000},paused,100),true);
 assert.equal(shouldSaveListening({...playing,index:1},playing,100),true);
 assert.equal(shouldSaveListening({...playing,reciter:'ar.husary'},playing,100),true);
});
test('replaced web media releases its source while retaining resume position',async t=>{
 const sounds=[];
 class ReleasableAudio extends FakeAudio{
  removeAttribute(name){assert.equal(name,'src');this.src='';this.detached=true}
  load(){assert.equal(this.src,'');this.released=true;this.currentTime=0}
 }
 const p=new WebQuranPlayer({audioFactory:()=>{const a=new ReleasableAudio();sounds.push(a);return a},cacheStorage:null});t.after(()=>p.stop());
 await p.load(queue);sounds[0].currentTime=8.5;p.pause();
 assert.equal(sounds[0].released,true);assert.equal(p.state().position,8500);
 await p.play();assert.equal(sounds[1].currentTime,8.5);await p.skip(1);
 assert.equal(sounds[1].released,true);assert.equal(sounds[2].released,undefined);
 p.stop();assert.equal(sounds[2].released,true);
});
