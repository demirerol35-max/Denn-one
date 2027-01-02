import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {KHATM_COPY,khatmText,khatmTodayText} from '../khatm-plan-ui.mjs';
import {saveKhatmGoal,saveKhatmTarget,confirmKhatmPages,readKhatmProgram,KHATM_GOAL_KEY,KHATM_LOG_KEY} from '../khatm-plan.mjs';
import {collectQuranProgress,restoreQuranProgress,validateQuranProgress,QURAN_PROGRESS_KEYS} from '../privacy/quran-progress.mjs';
const device=()=>{const m=new Map();return {map:m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
const today='2027-01-04';
const reader=()=>{const s=device();saveKhatmTarget(s,{today,duration:30});saveKhatmGoal(s,{rest:[5],max:12});confirmKhatmPages(s,{from:1,to:4,today});return s;};
test('every Khatm text exists in the five languages with the same placeholders',()=>{
 const keys=Object.keys(KHATM_COPY.fr).sort(),holes=v=>(v.match(/\{\w+\}/g)??[]).sort();
 assert.deepEqual(Object.keys(KHATM_COPY).sort(),['ar','de','en','fr','tr']);
 for(const [lang,texts] of Object.entries(KHATM_COPY)){assert.deepEqual(Object.keys(texts).sort(),keys,lang);for(const k of keys){assert.ok(texts[k].trim(),lang+k);assert.deepEqual(holes(texts[k]),holes(KHATM_COPY.fr[k]),lang+' '+k);}}
 assert.equal(khatmText('xx','added',{count:2}),khatmText('fr','added',{count:2}));
});
test('Noor states today’s reading only from confirmed pages',()=>{
 const s=reader();assert.equal(khatmTodayText('fr',readKhatmProgram(s,{today})),'Lecture du jour (Khatm) : 4 / 12 pages.');
 assert.equal(khatmTodayText('fr',readKhatmProgram(s,{today:'2027-01-08'})),KHATM_COPY.fr.noorRest);
 assert.equal(khatmTodayText('fr',readKhatmProgram(device(),{today})),null);
});
test('the private backup carries the programme, and a damaged one never blocks real progress',()=>{
 const s=reader(),saved=collectQuranProgress(s),t=device();
 for(const k of [KHATM_GOAL_KEY,KHATM_LOG_KEY]){assert.ok(k.startsWith('deen-'));assert.ok(QURAN_PROGRESS_KEYS.includes(k));assert.ok(saved.reading[k]);}
 restoreQuranProgress(t,saved);assert.deepEqual(readKhatmProgram(t,{today}).goal,readKhatmProgram(s,{today}).goal);assert.equal(readKhatmProgram(t,{today}).pace.week,4);
 s.setItem(KHATM_LOG_KEY,'{broken');s.setItem(KHATM_GOAL_KEY,'{"version":9}');
 const partial=collectQuranProgress(s);assert.equal(partial.reading[KHATM_LOG_KEY],undefined);assert.equal(partial.reading[KHATM_GOAL_KEY],undefined);assert.equal(partial.reading['deen-quran-plan-pages'],'[1,2,3,4]');
 assert.ok(!validateQuranProgress({reading:{...saved.reading,[KHATM_LOG_KEY]:'x'}}).some(([k])=>k===KHATM_LOG_KEY));
});
test('the reading programme and memorization never write into each other',()=>{
 const code=['khatm-plan.mjs','khatm-plan-ui.mjs'].map(f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')).join('\n');
 assert.doesNotMatch(code,/hafiz-memory|hafiz-fsrs|recitation-core|saveResult|deen-recitation|deen-hafiz|getUserMedia/);
 for(const f of ['hafiz-fsrs.mjs','hafiz-memory.mjs','hafiz-memory-plan.mjs','hafiz-history-storage.mjs','recitation-core.mjs'])assert.doesNotMatch(readFileSync(new URL('../'+f,import.meta.url),'utf8'),/khatm/i,f);
});
