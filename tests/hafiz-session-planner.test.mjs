import test from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY,DAILY_VERSE_GOAL_KEY} from '../recitation-core.mjs';
import {readHafizSessionPlan,fitHafizSessionPlan,hafizSessionText,HAFIZ_SESSION_MINUTES} from '../hafiz-session-planner.mjs';

const now=new Date(2026,0,5,12).getTime(),surah=112,counts=[4,2,4,5];
const device=(raw=null,goal='3')=>({
 getItem(key){return key===HISTORY_KEY?raw:key===DAILY_VERSE_GOAL_KEY?goal:null;},
 setItem(){throw Error('read only');}
});
test('available minutes limit the daily plan without changing the saved target or inventing work',()=>{
 const storage=device();
 for(const [minutes,expected] of [[5,1],[10,2],[15,3],[30,3]]){
  const plan=readHafizSessionPlan(storage,{surah,counts,now,minutes});
  assert.equal(plan.tasks.length,expected);
  assert.deepEqual(plan.tasks.map(r=>r.ayah),[1,2,3].slice(0,expected));
  assert.equal(plan.target,3);assert.equal(plan.done,0);assert.equal(plan.remaining,3);
  assert.equal(plan.estimatedMinutes,expected*4);assert.equal(plan.budgetMinutes,minutes);
  assert.equal(plan.deferred,3-expected);
 }
 assert.equal(storage.getItem(DAILY_VERSE_GOAL_KEY),'3');
 assert.equal(storage.getItem(HISTORY_KEY),null);
});

test('overdue priorities stay ahead of shorter tasks; an oversized priority is never silently bypassed',()=>{
 const longCounts=[128,2,4,5],last={id:'review',startedAt:now-50,endedAt:now-10};
 const raw=JSON.stringify({version:1,sessions:[],spaced:[{surah,counts:longCounts,entries:[[1,1,'2026-01-03'],[2,1,'2026-01-04']],last}]});
 const storage=device(raw);
 const short=readHafizSessionPlan(storage,{surah,counts:longCounts,now,minutes:5});
 assert.deepEqual(short.tasks,[]);assert.equal(short.estimatedMinutes,0);assert.equal(short.nextEstimatedMinutes,9);assert.equal(short.deferred,3);
 const medium=readHafizSessionPlan(storage,{surah,counts:longCounts,now,minutes:10});
 assert.deepEqual(medium.tasks.map(r=>[r.kind,r.ayah,r.estimatedMinutes]),[['review',1,9]]);
 const longer=readHafizSessionPlan(storage,{surah,counts:longCounts,now,minutes:15});
 assert.deepEqual(longer.tasks.map(r=>[r.kind,r.ayah,r.estimatedMinutes]),[['review',1,9],['review',2,3]]);
 assert.equal(longer.deferred,1);assert.equal(longer.nextEstimatedMinutes,4);
 assert.equal(storage.getItem(HISTORY_KEY),raw);
});

test('continuation estimates include the cue and exams cover their full range',()=>{
 const source={surah,day:'2026-01-05',target:3,done:1,remaining:2,tasks:[
  {kind:'transition',surah,ayah:2,endAyah:2,cueAyah:1,mode:'exam'},
  {kind:'exam',surah,ayah:3,endAyah:4,mode:'exam'}
 ]};
 const before=JSON.stringify(source);
 const plan=fitHafizSessionPlan(source,{counts:[40,1,25,20],minutes:10});
 assert.deepEqual(plan.tasks.map(r=>r.estimatedMinutes),[5,5]);
 assert.equal(plan.estimatedMinutes,10);assert.equal(plan.deferred,0);assert.equal(plan.nextEstimatedMinutes,null);
 assert.equal(JSON.stringify(source),before);
});

test('invalid durations, references and unreadable history do not generate a timed recommendation',()=>{
 for(const minutes of [0,6,60,'5',Infinity,null])assert.equal(readHafizSessionPlan(device(),{surah,counts,now,minutes}),null);
 for(const bad of [[],[4,2,4],[4,2,4,0],[4,2,4,1001],Array(4)])assert.equal(readHafizSessionPlan(device(),{surah,counts:bad,now,minutes:10}),null);
 for(const raw of ['{',JSON.stringify({version:1,sessions:[],hafiz:[{bad:true}]})]){
  const storage=device(raw);
  assert.deepEqual(readHafizSessionPlan(storage,{surah,counts,now,minutes:10}),{unavailable:true});
  assert.equal(storage.getItem(HISTORY_KEY),raw);
 }
 const malformed={surah,tasks:[{kind:'transition',surah,ayah:2,endAyah:2,cueAyah:2,mode:'exam'}]};
 assert.equal(fitHafizSessionPlan(malformed,{counts,minutes:10}),null);
 const empty=fitHafizSessionPlan({surah,tasks:[]},{counts,minutes:30});
 assert.deepEqual(empty.tasks,[]);assert.equal(empty.deferred,0);assert.equal(empty.estimatedMinutes,0);
});

test('all five languages format the four duration options and workload messages',()=>{
 assert.deepEqual(HAFIZ_SESSION_MINUTES,[5,10,15,30]);
 for(const lang of ['fr','en','tr','de','ar']){
  for(const key of ['duration','intro','summary','task','deferred','blocked','minutes']){
   const result=hafizSessionText(lang,key,{used:4,budget:5,minutes:4,count:2});
   assert.ok(result.length>0);assert.ok(!result.includes('{'));
  }
  assert.equal(new Set(HAFIZ_SESSION_MINUTES.map(minutes=>hafizSessionText(lang,'minutes',{minutes}))).size,4);
 }
});
