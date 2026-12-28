import test from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY,DAILY_VERSE_GOAL_KEY,RecitationAttempt} from '../recitation-core.mjs';
import {readDailyTrainingPlan,readNoorCoach} from '../hafiz-review-availability.mjs';
import {readHafizSessionPlan} from '../hafiz-session-planner.mjs';

const now=new Date(2026,0,5,12).getTime(),surah=112,counts=[4,2,4,5];
const options={surah,counts,now};
function attempt(id,{ayah=1,to=ayah,mode='memorization',cueAyah=null,words=Infinity,hint=false,reason='stopped',endedAt=now-1000,reference=counts,chapter=surah}={}){
 const a=new RecitationAttempt({id,surah:chapter,counts:reference,from:ayah,to,mode,cueAyah,now:endedAt-1000});
 let remaining=words;
 for(let v=ayah;v<=to;v++)for(let word=1;word<=reference[v-1]&&remaining>0;word++,remaining--){
  const ref={surah:chapter,ayah:v,word};
  a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
 }
 if(hint)a.hint({surah:chapter,ayah,word:1});
 return a.finish(reason,endedAt);
}
const device=(sessions=[],goal='3')=>{
 const raw=JSON.stringify({version:1,sessions});
 return {getItem:key=>key===HISTORY_KEY?raw:key===DAILY_VERSE_GOAL_KEY?goal:null,setItem(){throw Error('read only');}};
};
const summary=(attempts,covered,successes,partial,unassessed,interrupted)=>({attempts,covered,successes,partial,unassessed,interrupted});
test('daily evidence separates recorded attempts, coverage, help-free success, partial, silence and interruption',()=>{
 const rows=[
  attempt('clean'),attempt('repeat'),attempt('exam',{mode:'exam'}),
  attempt('partial',{ayah:2,words:1}),attempt('help',{ayah:3,hint:true}),
  attempt('interrupted',{ayah:4,reason:'interrupted'}),attempt('silent',{ayah:4,words:0}),
  attempt('teacher',{mode:'teacher'}),attempt('reading',{mode:'reading'}),
  attempt('yesterday',{endedAt:new Date(2026,0,4,23,59).getTime()}),attempt('future',{endedAt:now+1})
 ];
 const expected=summary(7,4,3,1,1,1),storage=device(rows);
 for(const plan of [readDailyTrainingPlan(storage,options),readHafizSessionPlan(storage,options),readNoorCoach(storage,options)]){
  assert.deepEqual(plan.activity,expected);
  assert.equal(plan.goal?.done??plan.done,1,'goal counts distinct single-verse memorization successes, not attempts');
 }
});
test('latest valid record wins before date and mode filtering; midnight uses local end day',()=>{
 const yesterday=new Date(2026,0,4,23,59,59).getTime(),midnight=new Date(2026,0,5,0,0,0).getTime();
 const rows=[attempt('old'),attempt('old',{endedAt:yesterday}),attempt('replaced'),attempt('replaced',{mode:'reading'}),
  attempt('updated'),attempt('updated',{words:1}),attempt('midnight',{endedAt:midnight}),
  attempt('other-chapter',{chapter:113,reference:[4,4,4,4,4]})];
 assert.deepEqual(readDailyTrainingPlan(device(rows),options).activity,summary(3,2,2,1,0,0));
});
test('exercise status describes only the latest compatible recorded attempt today, not preparation or other modes',()=>{
 const rows=[
  attempt('first',{words:1,endedAt:now-6000}),attempt('last',{words:0,endedAt:now-5000}),
  attempt('wrong-size',{reference:[5,2,4,5],words:1,endedAt:now-4000}),
  attempt('other-mode',{mode:'exam',words:1,endedAt:now-3000}),
  attempt('other-range',{to:2,words:1,endedAt:now-2000}),
  attempt('future',{words:1,endedAt:now+5000})
 ];
 for(const plan of [readDailyTrainingPlan(device(rows),options),readHafizSessionPlan(device(rows),options)]){
  const first=plan.tasks.find(t=>t.mode==='memorization'&&t.ayah===1);
  assert.ok(first);assert.deepEqual(first.lastAttempt,{outcome:'unassessed',endedAt:now-5000});
  assert.ok(plan.tasks.filter(t=>t.ayah!==1).every(t=>t.lastAttempt===null));
 }
 assert.ok(readDailyTrainingPlan(device(),options).tasks.every(t=>t.lastAttempt===null));
});
test('unreadable history never produces a zero activity report; valid empty history does',()=>{
 for(const getItem of [()=>{throw Error('blocked');},key=>key===HISTORY_KEY?'{':null,
  key=>key===HISTORY_KEY?JSON.stringify({version:1,sessions:[{id:'invalid'}]}):null]){
  const storage={getItem};
  assert.deepEqual(readDailyTrainingPlan(storage,options),{unavailable:true});
  assert.deepEqual(readNoorCoach(storage,options),{unavailable:true});
 }
 assert.deepEqual(readDailyTrainingPlan(device(),options).activity,summary(0,0,0,0,0,0));
});

test('all five languages describe today, the bounds of the history and each possible outcome',async()=>{
 const {hafizPracticeText}=await import('../hafiz-session-planner.mjs');
 for(const lang of ['fr','en','tr','de','ar']){
  for(const key of ['title','recorded','remaining','limit','success','covered','partial','unassessed','interrupted']){
   const label=hafizPracticeText(lang,key,summary(7,4,3,1,1,1));
   assert.ok(label.length>0);assert.ok(!label.includes('{'));
  }
  assert.equal(new Set(['success','covered','partial','unassessed','interrupted'].map(key=>hafizPracticeText(lang,key))).size,5);
 }
});

test('continuation evidence requires the same cue and excludes the cue from the scored interval',()=>{
 const rows=[
  attempt('right',{mode:'exam',ayah:2,cueAyah:1,words:0,endedAt:now-6000}),
  attempt('no-cue',{mode:'exam',ayah:2,words:1,endedAt:now-4000}),
  attempt('memory',{ayah:2,words:1,endedAt:now-3000})
 ];
 const raw=JSON.stringify({version:1,sessions:rows,transitions:[{surah,counts,
  entries:[[2,1,now-2000]],last:{id:'checkpoint',startedAt:now-2100,endedAt:now-2000}}]});
 const storage={getItem:key=>key===HISTORY_KEY?raw:null,setItem(){throw Error('read only');}};
 const task=readDailyTrainingPlan(storage,options).tasks.find(t=>t.kind==='transition');
 assert.ok(task);assert.equal(task.cueAyah,1);
 assert.deepEqual(task.lastAttempt,{outcome:'unassessed',endedAt:now-6000});
});

test('each report uses one snapshot for the activity, goal and plan even when storage changes',()=>{
 for(const read of [readDailyTrainingPlan,readNoorCoach]){
  let historyReads=0,goalReads=0;
  const raw=JSON.stringify({version:1,sessions:[attempt('clean')]});
  const storage={getItem(key){
   if(key===HISTORY_KEY)return ++historyReads===1?raw:'{bad';
   if(key===DAILY_VERSE_GOAL_KEY)return ++goalReads===1?'2':'10';
   return null;
  },setItem(){throw Error('read only');}};
  const report=read(storage,options);
  assert.deepEqual(report.activity,summary(1,1,1,0,0,0));
  assert.equal(report.goal?.done??report.done,1);
  assert.equal(report.goal?.target??report.target,2);
  assert.equal(historyReads,1);assert.equal(goalReads,1);
 }
});
