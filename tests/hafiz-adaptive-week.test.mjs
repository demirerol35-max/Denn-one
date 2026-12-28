import test from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY,DAILY_VERSE_GOAL_KEY,RecitationAttempt} from '../recitation-core.mjs';
import {readWeeklyPlanningSnapshot} from '../hafiz-review-availability.mjs';
import {balanceHafizWeek,readHafizWeeklyProgram} from '../hafiz-session-planner.mjs';

// The previous seven completed days straddle the DST transition in Europe.
const now=new Date(2026,2,30,12).getTime(),current={surah:112,counts:[4,2,4,5]},options={current,now};
function date(offset,hour=12){
 const d=new Date(now);d.setDate(d.getDate()+offset);d.setHours(hour,0,0,0);return d.getTime();
}
function attempt(id,offset,{ayah=1,to=ayah,mode='memorization',words=Infinity,hint=false,reason='stopped',endedAt=date(offset)}={}){
 const a=new RecitationAttempt({...current,id,mode,from:ayah,to,now:endedAt-1000});
 let remaining=words;
 for(let v=ayah;v<=to;v++)for(let word=1;word<=current.counts[v-1]&&remaining>0;word++,remaining--){
  const ref={surah:current.surah,ayah:v,word};
  a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
 }
 if(hint)a.hint({surah:current.surah,ayah,word:1});
 return a.finish(reason,endedAt);
}
const successes=[
 attempt('day7',-7,{endedAt:date(-7,0)}),
 attempt('day5a',-5),attempt('day5b',-5,{ayah:2}),attempt('day5repeat',-5),
 attempt('day3a',-3),attempt('day3b',-3,{ayah:2}),attempt('day3c',-3,{ayah:3}),
 attempt('day3d',-3,{ayah:4})
];
const device=(sessions=[],goal='5')=>{
 const raw=JSON.stringify({version:1,sessions});
 return {getItem:key=>key===HISTORY_KEY?raw:key===DAILY_VERSE_GOAL_KEY?goal:null,setItem(){throw Error('read only');}};
};

test('weekly capacity uses the lower middle of observed distinct daily successes from completed days, never planned or repeated attempts',()=>{
 const rows=[...successes,attempt('exam',-2,{mode:'exam'}),attempt('multi',-2,{to:2}),
  attempt('help',-2,{hint:true}),attempt('partial',-2,{words:1}),
  attempt('interrupted',-1,{reason:'interrupted'}),attempt('silent',-1,{words:0}),
  attempt('replaced',-1),attempt('replaced',-1,{mode:'reading'}),
  attempt('old',-8),attempt('today',0),attempt('future',1)];
 const storage=device(rows);
 const snapshot=readWeeklyPlanningSnapshot(storage,options);
 const program=readHafizWeeklyProgram(storage,options);
 assert.deepEqual(program.recent,{attempts:14,covered:11,successes:10,partial:1,unassessed:1,interrupted:1,
  activeDays:5,successDays:3,verseTotal:7,median:2,possiblyIncomplete:false});
 assert.equal(program.practiceLimit,2);
 assert.equal(program.target,5);assert.equal(program.done,1);assert.equal(program.remaining,4);
 const original=balanceHafizWeek({days:snapshot.days,plan:snapshot.plan});
 assert.deepEqual(program.trainingPlan,original.trainingPlan);
 assert.deepEqual(program.days.map(d=>d.count),original.days.map(d=>d.count));
 assert.equal(program.due,original.due);
 assert.deepEqual(program.firstDue,original.firstDue);
 assert.ok(program.days[0].newSlots<=original.days[0].newSlots);
 assert.deepEqual(program.days.slice(1).map(d=>d.newSlots),program.days.slice(1).map(d=>Math.max(0,2-d.count)));
 assert.equal(storage.getItem(DAILY_VERSE_GOAL_KEY),'5');
});

test('one or two observed days are not enough; unassessed, interrupted and exam-only days never lower the allowance',()=>{
 const rows=[attempt('one',-7),attempt('two',-6),attempt('exam',-5,{mode:'exam'}),
  attempt('silence',-4,{words:0}),attempt('partial',-3,{words:1}),attempt('interrupted',-2,{reason:'interrupted'}),
  attempt('today',0),attempt('future',1)];
 const program=readHafizWeeklyProgram(device(rows),options);
 assert.equal(program.recent.successDays,2);assert.equal(program.recent.median,1);
 assert.equal(program.practiceLimit,null);
 assert.deepEqual(program.days.slice(1).map(d=>d.newSlots),program.days.slice(1).map(d=>Math.max(0,5-d.count)));
});

test('even-size sample takes the lower middle; the selected goal is an upper bound and today consumes the allowance',()=>{
 const rows=[...successes,attempt('day1',-1),attempt('today1',0),attempt('today2',0,{ayah:2})];
 const program=readHafizWeeklyProgram(device(rows),options);
 assert.equal(program.recent.successDays,4);assert.equal(program.recent.median,1);
 assert.equal(program.practiceLimit,1);assert.equal(program.days[0].newSlots,0);
 const lower=readHafizWeeklyProgram(device(rows,'1'),options);
 assert.equal(lower.practiceLimit,1);assert.equal(lower.target,1);
 const ambitious=readHafizWeeklyProgram(device(successes,'1'),options);
 assert.equal(ambitious.recent.median,2);assert.equal(ambitious.practiceLimit,1);
});

test('a possibly truncated week, missing references or inaccessible history never creates a personalized allowance',()=>{
 const interrupted=attempt('interrupted',-1,{reason:'interrupted'});
 const rows=[...successes,...Array.from({length:200-successes.length},(_,i)=>({...interrupted,id:'extra'+i}))];
 const limited=readHafizWeeklyProgram(device(rows),options);
 assert.equal(limited.recent.possiblyIncomplete,true);assert.equal(limited.practiceLimit,null);
 const older=[...rows.slice(0,-1),attempt('boundary',-8)];
 const usable=readHafizWeeklyProgram(device(older),options);
 assert.equal(usable.recent.possiblyIncomplete,false);assert.equal(usable.practiceLimit,2);
 const missing=readHafizWeeklyProgram(device(successes),{now});
 assert.equal(missing.canEstimate,false);assert.equal(missing.practiceLimit,null);
 assert.ok(missing.days.every(d=>d.newSlots===null));
 assert.deepEqual(readHafizWeeklyProgram({getItem(){throw Error('blocked');}},options),{unavailable:true});
});

test('weekly history, goal and adaptation share a single validated read',()=>{
 let historyReads=0,goalReads=0;
 const raw=JSON.stringify({version:1,sessions:successes});
 const storage={getItem(key){
  if(key===HISTORY_KEY)return ++historyReads===1?raw:'{bad';
  if(key===DAILY_VERSE_GOAL_KEY)return ++goalReads===1?'5':'1';
  return null;
 },setItem(){throw Error('read only');}};
 const program=readHafizWeeklyProgram(storage,options);
 assert.equal(program.practiceLimit,2);assert.equal(program.target,5);
 assert.equal(historyReads,1);assert.equal(goalReads,1);
});

test('all five languages explain the observation window, sample limit, lower median and unchanged goal',async()=>{
 const {hafizWeekText}=await import('../hafiz-session-planner.mjs');
 for(const lang of ['fr','en','tr','de','ar']){
  for(const key of ['recentTitle','recentSummary','pace','sampleShort','sampleIncomplete']){
   const label=hafizWeekText(lang,key,{attempts:14,activeDays:5,verseTotal:7,limit:2,median:2,successDays:3});
   assert.ok(label.length>0);assert.ok(!label.includes('{'));
  }
  assert.notEqual(hafizWeekText(lang,'sampleShort'),hafizWeekText(lang,'sampleIncomplete'));
 }
});
