import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collectQuranProgress,restoreQuranProgress} from './quran-progress.mjs';
function storage(initial={},failKey=null){
 const map=new Map(Object.entries(initial));let failed=false;
 return {getItem:k=>map.get(k)??null,removeItem:k=>map.delete(k),setItem(k,v){if(k===failKey&&!failed){failed=true;throw Error('quota')}map.set(k,v)}};
}
test('export excludes private account data and caches',()=>{
 const s=storage({'deen-quran-favorites':'[1]','deen-mushaf-position-hafs':'{"page":5}','token':'secret','deen-quran-audio-queues-v1':'cache'});
 assert.deepEqual(collectQuranProgress(s),{reading:{'deen-quran-favorites':'[1]','deen-mushaf-position-hafs':'{"page":5}'}});
});
test('partial restore preserves absent entries',()=>{
 const s=storage({'deen-quran-favorites':'[1]','deen-quran-last':'2'});
 assert.equal(restoreQuranProgress(s,{reading:{'deen-quran-favorites':'[2]'}}),1);
 assert.equal(s.getItem('deen-quran-last'),'2');
 assert.equal(s.getItem('deen-quran-favorites'),'[2]');
});
test('invalid keys or values rejected before writes',()=>{
 const s=storage({'deen-quran-favorites':'[1]'});
 for(const reading of [{'deen-quran-favorites':'[2]',token:'secret'},{'deen-quran-favorites':[]}]){
  assert.throws(()=>restoreQuranProgress(s,{reading}));
  assert.equal(s.getItem('deen-quran-favorites'),'[1]');
 }
});
test('failed write rolls back earlier changes',()=>{
 const s=storage({'deen-quran-favorites':'[1]'},'deen-quran-last');
 assert.throws(()=>restoreQuranProgress(s,{reading:{'deen-quran-favorites':'[2]','deen-quran-last':'3'}}));
 assert.equal(s.getItem('deen-quran-favorites'),'[1]');
 assert.equal(s.getItem('deen-quran-last'),null);
});
test('pending Khatm recovery cannot overwrite a restored backup or export inconsistent state',()=>{
 const s=storage({'deen-quran-khatm-pending':'{}','deen-quran-plan-pages':'[1]'});
 assert.throws(()=>collectQuranProgress(s));
 assert.throws(()=>restoreQuranProgress(s,{reading:{'deen-quran-plan-pages':'[2]'}}));
 assert.equal(s.getItem('deen-quran-plan-pages'),'[1]');
});
