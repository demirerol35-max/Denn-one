import test from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY,DAILY_VERSE_GOAL_KEY,RecitationAttempt} from '../recitation-core.mjs';
import {readHafizPracticePlans} from '../hafiz-session-planner.mjs';
const now=new Date(2026,2,30,12).getTime(),current={surah:112,counts:[4,2,4,5]},options={current,now,minutes:30};
const last={id:'checkpoint',startedAt:now-2200,endedAt:now-2000};
const other={surah:113,counts:[4,4,4,4,4]};
const device=(value,goal='5')=>{
 const raw=JSON.stringify(value);
 return {getItem:k=>k===HISTORY_KEY?raw:k===DAILY_VERSE_GOAL_KEY?goal:null,setItem(){throw Error('read only');}};
};
function flag(id,time,{reference=current.counts,ayah=3,disputed=false}={}){
 const a=new RecitationAttempt({id,surah:112,counts:reference,from:ayah,to:ayah,mode:'memorization',now:time-1000});
 const ref={surah:112,ayah,word:1};
 a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
 a.checker({type:'checker',id:'flag',errorClass:'wrong_word',state:'confirmed',location:ref,timeMs:1});
 const r=a.finish('stopped',time);
 if(disputed)r.errors[0].disputed=true;
 return r;
}
const tasks=plan=>plan?.tasks?.map(t=>[t.kind,t.ayah,t.explanation]);
const fixtures={version:1,sessions:[flag('first',now-8000),flag('second',now-6000),
 flag('duplicate',now-5000),flag('duplicate',now-4000,{disputed:true}),
 flag('incompatible',now-3000,{reference:[4,2,5,5]}),flag('future',now+1000)],
 spaced:[{...current,entries:[[1,1,'2026-03-29']],last}],
 transitions:[{...current,entries:[[2,3,now-3000]],last}]};
test('each planned exercise explains its exact source, keeping due dates, distinct flags and the continuation cue separate',()=>{
 const plan=readHafizPracticePlans(device(fixtures),options);
 const expected=[
  ['review',1,{kind:'reviewDate',dueDay:'2026-03-29'}],
  ['transition',2,{kind:'transitionCount',count:3,cueAyah:1}],
  ['repair',3,{kind:'repairPoint',count:2}],
  ['learn',4,{kind:'learn'}]];
 assert.deepEqual(tasks(plan.daily),expected);
 assert.deepEqual(tasks(plan.global),expected);
 assert.deepEqual(plan.noor.task.explanation,{kind:'reviewDate',dueDay:'2026-03-29'});
});
test('a different chapter uses only a compatible stored reference; conflicting or absent references remain pending',()=>{
 const input={version:1,sessions:[],spaced:[{...other,entries:[[2,1,'2026-03-30']],last}]};
 const plan=readHafizPracticePlans(device(input),options);
 assert.deepEqual(plan.global.tasks.find(t=>t.surah===113).explanation,{kind:'reviewDate',dueDay:'2026-03-30'});
 const conflict={...input,hafiz:[{surah:113,counts:[5,4,4,4,4],learned:[],passed:[],chapterPassed:false,last}]};
 const blocked=readHafizPracticePlans(device(conflict),options);
 assert.ok(blocked.global.pending.includes(113));
 assert.ok(!blocked.global.tasks.some(t=>t.surah===113));
 assert.equal(blocked.weekly.canEstimate,false);
 const resolved=readHafizPracticePlans(device(conflict),{...options,current:other});
 assert.ok(!resolved.global.pending.includes(113));
 assert.deepEqual(resolved.global.tasks.find(t=>t.surah===113).explanation,{kind:'reviewDate',dueDay:'2026-03-30'});
 assert.deepEqual(resolved.noor.task.explanation,{kind:'reviewDate',dueDay:'2026-03-30'});
});
test('Noor continuation and repair distinguish the exact count from the generic type of exercise',()=>{
 const input={...fixtures,spaced:[],sessions:[]};
 const transition=readHafizPracticePlans(device(input),options);
 assert.deepEqual(transition.noor.task.explanation,{kind:'transitionCount',count:3,cueAyah:1});
 const onlyFlags={...fixtures,spaced:[],transitions:[]};
 const repair=readHafizPracticePlans(device(onlyFlags),options);
 assert.equal(repair.noor.task.kind,'repair');
 assert.deepEqual(repair.noor.task.explanation,{kind:'repairType',count:2});
});
test('ordinary learning and exams describe the planning evidence without claiming mastery',()=>{
 const input={version:1,sessions:[],hafiz:[{...current,learned:[1,2],passed:[],chapterPassed:false,last}]};
 const plan=readHafizPracticePlans(device(input,'1'),options);
 assert.deepEqual(tasks(plan.daily),[['learn',3,{kind:'learn'}],['exam',1,{kind:'exam'}]]);
 assert.equal(plan.daily.tasks[1].endAyah,2);
 assert.deepEqual(plan.noor.task.explanation,{kind:'learn'});
});
test('explanations and recommendations share a single validated snapshot without exposing session IDs',()=>{
 let reads=0;
 const storage={getItem(key){return key===HISTORY_KEY?(++reads===1?JSON.stringify(fixtures):'{not readable'):key===DAILY_VERSE_GOAL_KEY?'5':null;},setItem(){throw Error('read only');}};
 const plan=readHafizPracticePlans(storage,options);
 assert.equal(reads,1);
 assert.deepEqual(plan.daily.tasks[2].explanation,{kind:'repairPoint',count:2});
 assert.ok(!JSON.stringify(plan.daily.tasks.map(t=>t.explanation)).includes('checkpoint'));
 assert.deepEqual(readHafizPracticePlans({getItem(){throw Error('blocked');}},options),{unavailable:true});
});

test('all five languages format civil dates and counts and acknowledge unavailable evidence',async()=>{
 const {hafizExplanationText}=await import('../hafiz-session-planner.mjs');
 for(const lang of ['fr','en','tr','de','ar']){
  for(const kind of ['reviewDate','review','transitionCount','transition','repairPoint','repairType','repair','learn','exam','self','pending','unknown']){
   const result=hafizExplanationText(lang,{kind,dueDay:'2026-03-29',count:3,cueAyah:2});
   assert.ok(result.length>0);assert.ok(!result.includes('{'));
  }
  assert.equal(hafizExplanationText(lang,{kind:'reviewDate',dueDay:'2026-02-31'}),hafizExplanationText(lang,{kind:'review'}));
  assert.equal(hafizExplanationText(lang,{kind:'repairPoint',count:0}),hafizExplanationText(lang,{kind:'repair'}));
  assert.equal(hafizExplanationText(lang,{kind:'transitionCount',count:3,cueAyah:0}),hafizExplanationText(lang,{kind:'transition'}));
  assert.notEqual(hafizExplanationText(lang,{kind:'repairPoint',count:3}),hafizExplanationText(lang,{kind:'repairType',count:3}));
 }
 assert.match(hafizExplanationText('fr',{kind:'reviewDate',dueDay:'2026-03-29'}),/29 mars 2026/);
 assert.match(hafizExplanationText('fr',{kind:'repairPoint',count:2}),/pas une preuve de faute/);
 assert.match(hafizExplanationText('fr',{kind:'learn'}),/pas marqué comme acquis/);
});

test('Noor describes a subjective learner rating separately from tracker evidence',()=>{
 const end=now-8000,a=new RecitationAttempt({...current,id:'self',now:end-1000,from:1,to:1,mode:'memorization'});
 for(let word=1;word<=4;word++){
  const ref={surah:112,ayah:1,word};a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
 }
 const session={...a.finish('stopped',end),selfAssessment:'hard'};
 const input={version:1,sessions:[session],spaced:[{...current,entries:[[1,1,'2026-04-04']],last}]};
 const plan=readHafizPracticePlans(device(input),options);
 assert.equal(plan.noor.task.kind,'self');
 assert.deepEqual(plan.noor.task.explanation,{kind:'self'});
});
