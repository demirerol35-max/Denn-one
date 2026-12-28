import test from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY,DAILY_VERSE_GOAL_KEY,RecitationAttempt} from '../recitation-core.mjs';
import * as planner from '../hafiz-session-planner.mjs';
const now=new Date(2026,2,30,12).getTime(),current={surah:112,counts:[4,2,4,5]};
const opts={current,now,minutes:30};
function clean(id,day,ayah=1){
 const date=new Date(now);date.setDate(date.getDate()+day);date.setHours(8,0,0,0);
 const end=date.getTime(),a=new RecitationAttempt({...current,id,mode:'memorization',from:ayah,to:ayah,now:end-1000});
 for(let word=1;word<=current.counts[ayah-1];word++){
  const ref={surah:current.surah,ayah,word};a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
 }
 return a.finish('stopped',end);
}
const sessions=[clean('past7',-7),clean('past5',-5),clean('past3',-3)];
const last={id:'checkpoint',startedAt:now-2000,endedAt:now-1000};
const data={version:1,sessions,hafiz:[{...current,learned:[1],passed:[],chapterPassed:false,last}],
 spaced:[{...current,entries:[[1,1,'2026-04-04']],last}]};
const device=(value=data,goal='3')=>{
 const raw=JSON.stringify(value);
 return {getItem:k=>k===HISTORY_KEY?raw:k===DAILY_VERSE_GOAL_KEY?goal:null,setItem(){throw Error('read only');}};
};
const read=(value=data,options=opts)=>planner.readHafizPracticePlans(device(value),options);
const learn=plan=>plan.tasks.filter(t=>t.kind==='learn');
const priority=plan=>plan.tasks.filter(t=>t.kind!=='learn').map(({kind,surah,ayah,endAyah})=>({kind,surah,ayah,endAyah}));

test('daily and global scope use the weekly allowance; full goal restores the original list, priorities remain',()=>{
 assert.equal(typeof planner.readHafizPracticePlans,'function');
 const adapted=read(),full=read(data,{...opts,adaptive:false});
 assert.equal(adapted.weekly.days[0].newSlots,1);
 for(const key of ['daily','global']){
  assert.equal(learn(adapted[key]).length,1);
  assert.ok(learn(full[key]).length>1);
  assert.equal(adapted[key].paceDeferred,learn(full[key]).length-1);
  assert.equal(full[key].paceDeferred,0);
  assert.deepEqual(priority(adapted[key]),priority(full[key]));
  assert.equal(adapted[key].target,3);
  assert.equal(adapted[key].remaining,3);
 }
 assert.equal(adapted.noor.task.kind,'learn');
 assert.equal(adapted.noor.task.ayah,learn(adapted.daily)[0].ayah);
 assert.deepEqual(adapted.weekly,full.weekly);
});

test('today consumes the observed allowance; Noor cannot recommend a deferred new verse and can retain an exam',()=>{
 const today={...data,sessions:[...sessions,clean('today',0)]};
 const adapted=read(today),full=read(today,{...opts,adaptive:false});
 assert.equal(adapted.weekly.days[0].newSlots,0);
 assert.equal(learn(adapted.daily).length,0);assert.equal(learn(adapted.global).length,0);
 assert.ok(learn(full.daily).length>0);assert.equal(full.noor.task.kind,'learn');
 assert.equal(adapted.noor.task?.kind,'exam');
 assert.deepEqual(priority(adapted.daily),priority(full.daily));
 assert.deepEqual(priority(adapted.global),priority(full.global));
});

test('a due review in another chapter consumes capacity but is preserved with every priority action',()=>{
 const other={surah:113,counts:[4,4,4,4,4]};
 const input={...data,spaced:[...data.spaced,{...other,entries:[[2,1,'2026-03-29']],last}]};
 const adapted=read(input),full=read(input,{...opts,adaptive:false});
 assert.equal(adapted.weekly.days[0].newSlots,0);assert.equal(adapted.weekly.due,1);
 assert.equal(learn(adapted.daily).length,0);
 assert.ok(adapted.global.tasks.some(t=>t.kind==='review'&&t.surah===113&&t.ayah===2));
 assert.deepEqual(priority(adapted.global),priority(full.global));
 assert.notEqual(adapted.noor.task?.kind,'learn');
});

test('insufficient or missing reference history does not silently reduce the original plan; corrupt history fails closed',()=>{
 const short={...data,sessions:sessions.slice(0,2)},adapted=read(short),full=read(short,{...opts,adaptive:false});
 assert.equal(adapted.pace,null);assert.deepEqual(adapted.daily,full.daily);assert.deepEqual(adapted.global,full.global);
 const foreign={...sessions[0],id:'foreign',surah:114};
 const missing=read({...data,sessions:[...sessions,foreign]});
 assert.equal(missing.weekly.canEstimate,false);assert.equal(missing.pace,null);
 assert.deepEqual(planner.readHafizPracticePlans({getItem(){throw Error('blocked');}},opts),{unavailable:true});
});

test('time budget applies after adapting only new tasks, and reading the complete bundle is atomic and read-only',()=>{
 let historyReads=0,goalReads=0;
 const storage={getItem(key){
  if(key===HISTORY_KEY)return ++historyReads===1?JSON.stringify(data):'{bad';
  if(key===DAILY_VERSE_GOAL_KEY)return ++goalReads===1?'3':'10';
  return null;
 },setItem(){throw Error('read only');}};
 const bundle=planner.readHafizPracticePlans(storage,{...opts,minutes:5});
 assert.equal(bundle.daily.target,3);assert.equal(bundle.global.target,3);assert.equal(bundle.noor.goal.target,3);
 assert.equal(bundle.weekly.target,3);assert.equal(bundle.daily.budgetMinutes,5);
 assert.equal(bundle.daily.paceDeferred,2);
 assert.equal(bundle.daily.deferred,1,'the remaining exam is deferred by time, independently of pace');
 assert.equal(historyReads,1);assert.equal(goalReads,1);
});

test('an unloadable current chapter still permits valid global reviews without a guessed local reference',()=>{
 const bundle=planner.readHafizPracticePlans(device(),{...opts,current:{surah:112,counts:[]}});
 assert.equal(bundle.daily,null);assert.equal(bundle.noor,null);
 assert.ok(bundle.global);assert.ok(bundle.weekly);assert.equal(bundle.weekly.canEstimate,true);
});

test('a completed exam is not artificially reintroduced when no new task fits',()=>{
 const today=clean('today',0),exam={...today,id:'exam-today',mode:'exam'};
 const input={...data,sessions:[...sessions,today,exam]};
 const adapted=read(input),full=read(input,{...opts,adaptive:false});
 assert.equal(full.noor.task.kind,'learn');
 assert.equal(adapted.noor.task,null);
 assert.equal(learn(adapted.daily).length,0);
 assert.ok(!adapted.daily.tasks.some(t=>t.kind==='exam'));
});

test('the two choices, global scope and deferred learning messages are localized',()=>{
 for(const lang of ['fr','en','tr','de','ar']){
  for(const key of ['choice','adaptive','full','active','override','paceDeferred']){
   const label=planner.hafizSessionText(lang,key,{newSlots:1,count:2});
   assert.ok(label.length>0);assert.ok(!label.includes('{'));
  }
  assert.notEqual(planner.hafizSessionText(lang,'adaptive'),planner.hafizSessionText(lang,'full'));
 }
 assert.equal(read(data,{...opts,adaptive:'false'}),null);
 assert.equal(read(data,{...opts,minutes:6}),null);
});
