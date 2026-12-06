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
 return {calls,engine,emit:e=>emit(e),options:{load:async()=>({createTilawa:async()=>engine}),fetcher:async()=>({ok:true,json:async()=>({verseCounts:counts})})}};
}
test('recitation search stops microphone and disposes resources exactly once',async()=>{
 const f=fakeRecitation(),positions=[];const handle=await startRecitationSearch({...f.options,onPosition:p=>positions.push(p)});
 f.emit(position(112,1));f.emit(position(112,1,2));f.emit(position(112,2));assert.equal(positions.length,2);
 await Promise.all([handle.stop(),handle.stop()]);f.emit(position(112,3));assert.equal(positions.length,2);assert.deepEqual(f.calls,['mic','session','engine']);
});
test('abort while microphone permission is pending releases late microphone',async()=>{
 const f=fakeRecitation(),controller=new AbortController();let release,entered;const ready=new Promise(r=>entered=r);
 f.engine.listen=()=>new Promise(r=>{release=r;entered()});
 const pending=startRecitationSearch({...f.options,signal:controller.signal});await ready;controller.abort();release({stop:async()=>{f.calls.push('mic')}});
 await assert.rejects(pending,{name:'AbortError'});assert.deepEqual(f.calls,['mic','session','engine']);
});
test('already aborted search never loads engine',async()=>{
 const controller=new AbortController();controller.abort();await assert.rejects(startRecitationSearch({signal:controller.signal,load:()=>{throw Error('unexpected load')}}),{name:'AbortError'});
});
