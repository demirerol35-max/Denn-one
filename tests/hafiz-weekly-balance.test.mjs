import test from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY,DAILY_VERSE_GOAL_KEY} from '../recitation-core.mjs';
import {readHafizWeeklyProgram,balanceHafizWeek,hafizWeekText} from '../hafiz-session-planner.mjs';

const now=new Date(2026,2,27,12).getTime(),current={surah:112,counts:[4,2,4,5]};
const last={id:'week-fixture',startedAt:now-50,endedAt:now-10};
const other={surah:113,counts:[4,4,4,4,4]};
const data={version:1,sessions:[],spaced:[
 {...current,entries:[[1,1,'2026-03-26'],[2,1,'2026-03-28']],last},
 {...other,entries:[[1,1,'2026-03-28'],[2,1,'2026-03-28'],[3,1,'2026-03-28'],[4,1,'2026-03-30']],last}
],hafiz:[
 {...current,learned:[1,2],passed:[],chapterPassed:false,last},
 {...other,learned:[1,2,3,4],passed:[],chapterPassed:false,last}
]};
const raw=JSON.stringify(data);
const storage=(value=raw,goal='3')=>({getItem:key=>key===HISTORY_KEY?value:key===DAILY_VERSE_GOAL_KEY?goal:null,setItem(){throw Error('read only');}});

test('seven-day program reserves review capacity, includes overdue work and never invents future completions',()=>{
 const device=storage();
 const program=readHafizWeeklyProgram(device,{current,now});
 assert.equal(program.target,3);assert.equal(program.done,0);assert.equal(program.days.length,7);
 assert.deepEqual(program.days.map(d=>d.day),['2026-03-27','2026-03-28','2026-03-29','2026-03-30','2026-03-31','2026-04-01','2026-04-02']);
 assert.deepEqual(program.days.map(d=>d.count),[1,4,0,1,0,0,0]);
 assert.deepEqual(program.days.map(d=>d.newSlots),[2,0,3,2,3,3,3]);
 assert.equal(program.due,1);assert.equal(program.upcoming,5);
 assert.deepEqual(program.firstDue,{surah:112,ayah:1});
 assert.deepEqual(program.days.filter(d=>d.first?.due).map(d=>d.day),['2026-03-27']);
 assert.equal(device.getItem(HISTORY_KEY),raw);assert.equal(device.getItem(DAILY_VERSE_GOAL_KEY),'3');
});

test('today accounts for completed work, repair and transition priorities, but never moves future due dates',()=>{
 const original=readHafizWeeklyProgram(storage(),{current,now});
 const days=original.days.map(({newSlots,...day})=>day);
 const plan={day:days[0].day,target:5,done:1,remaining:4,referenceChapters:2,pending:[],
  tasks:[{kind:'review'},{kind:'repair'},{kind:'transition'},{kind:'learn'}]};
 const input={days,plan},before=JSON.stringify(input);
 const program=balanceHafizWeek(input);
 assert.equal(program.days[0].newSlots,1);
 assert.equal(program.days[1].newSlots,1);
 assert.equal(program.days[2].newSlots,5);
 assert.equal(program.days[1].count,4);
 assert.equal(program.next.day,'2026-03-28');
 assert.equal(JSON.stringify(input),before);
 const reached=balanceHafizWeek({days,plan:{...plan,done:7,remaining:0}});
 assert.equal(reached.days[0].newSlots,0);
 assert.equal(reached.days[0].count,1);
 assert.equal(reached.days[2].newSlots,5);
 const noCandidates=balanceHafizWeek({days,plan:{...plan,tasks:[]}});
 assert.equal(noCandidates.days[0].newSlots,0);
});

test('missing references suppress new-verse estimates while known due reviews remain visible',()=>{
 const noReference=readHafizWeeklyProgram(storage(null),{now});
 assert.equal(noReference.canEstimate,false);
 assert.equal(noReference.days.length,7);
 assert.ok(noReference.days.every(day=>day.newSlots===null));
 const existing=readHafizWeeklyProgram(storage(),{current,now});
 const plan={day:existing.day,target:3,done:0,remaining:3,referenceChapters:2,pending:[114],tasks:[{kind:'learn'}]};
 const partial=balanceHafizWeek({days:existing.days,plan});
 assert.equal(partial.pending,1);assert.equal(partial.canEstimate,false);
 assert.ok(partial.days.every(d=>d.newSlots===null));
 assert.equal(partial.due,1);assert.equal(partial.upcoming,5);
 assert.deepEqual(partial.firstDue,{surah:112,ayah:1});
});

test('weekly planning reads history and target once, validates all checkpoints, and recovers after storage errors',()=>{
 let historyReads=0,goalReads=0;
 const unstable={getItem(key){
  if(key===HISTORY_KEY)return ++historyReads===1?raw:'{bad';
  if(key===DAILY_VERSE_GOAL_KEY)return ++goalReads===1?'2':'10';
  return null;
 },setItem(){throw Error('read only');}};
 const result=readHafizWeeklyProgram(unstable,{current,now});
 assert.equal(result.target,2);assert.equal(result.days[0].newSlots,1);
 assert.equal(historyReads,1);assert.equal(goalReads,1);
 const invalid=['{','null',JSON.stringify({version:2,sessions:[]}),...['hafiz','spaced','transitions'].map(key=>JSON.stringify({version:1,sessions:[],[key]:[{bad:true}]}))];
 for(const value of invalid){
  const device=storage(value);
  assert.deepEqual(readHafizWeeklyProgram(device,{current,now}),{unavailable:true});
  assert.equal(device.getItem(HISTORY_KEY),value);
 }
 assert.deepEqual(readHafizWeeklyProgram({getItem(){throw Error('blocked');}},{current,now}),{unavailable:true});
 const recovered=readHafizWeeklyProgram(storage(),{current,now});
 assert.equal(recovered.days.length,7);assert.equal(recovered.days[0].newSlots,2);
 assert.equal(readHafizWeeklyProgram(storage(),{current,now:NaN}),null);
});

test('weekly plan texts are available in all five languages and localize dates and counts',()=>{
 for(const lang of ['fr','en','tr','de','ar']){
  for(const key of ['title','goal','intro','incomplete','day','slots','zero','today','todayZero']){
   const value=hafizWeekText(lang,key,{date:'27/03',reviews:4,target:3,done:1,count:2});
   assert.ok(value.length>0);assert.ok(!value.includes('{'));
  }
  assert.ok(hafizWeekText(lang,'day',{date:'27/03',reviews:4}).includes('27/03'));
 }
});
