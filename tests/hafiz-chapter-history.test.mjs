import test from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY,RecitationAttempt} from '../recitation-core.mjs';
import * as review from '../hafiz-review-availability.mjs';
import * as planner from '../hafiz-session-planner.mjs';

const surah=112,counts=[4,2,4,5],current={surah,counts},now=new Date(2026,0,28,12).getTime();
const at=(day=0,hour=10)=>{const d=new Date(now);d.setDate(d.getDate()+day);d.setHours(hour,0,0,0);return d.getTime();};
function attempt(id,{chapter=surah,reference=counts,from=2,to=from,mode='memorization',cueAyah=null,words=Infinity,
 error=null,hint=false,reason='stopped',endedAt=at()}={}){
 const a=new RecitationAttempt({id,surah:chapter,counts:reference,from,to,mode,cueAyah,now:endedAt-1000});
 for(let v=from;v<=to;v++)for(let w=1;w<=reference[v-1]&&words>0;w++,words--){
  const ref={surah:chapter,ayah:v,word:w};
  a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
 }
 if(error)a.checker({type:'checker',id:'flag',errorClass:error,state:'confirmed',location:{surah:chapter,ayah:from,word:1},timeMs:1});
 if(hint)a.hint({surah:chapter,ayah:from,word:1});
 return a.finish(reason,endedAt);
}
const device=(sessions=[],hafiz=[])=>({getItem:key=>key===HISTORY_KEY?JSON.stringify({version:1,sessions,hafiz}):null,setItem(){throw Error('read only');}});
const journey=(rows=[],cp=[],opts={})=>review.readHafizJourney(device(rows,cp),{current,now,...opts});
const activity=(attempts,covered,successes,partial,unassessed,interrupted,flaggedAttempts)=>({attempts,covered,successes,partial,unassessed,interrupted,flaggedAttempts});
const checkpoint={surah,counts,learned:[1,2],passed:[],chapterPassed:false,last:{id:'saved',startedAt:at(-60)-1000,endedAt:at(-60)}};

test('Hafiz presents four civil weeks and the entire retained compatible history separately',()=>{
 const rows=[attempt('old',{from:1,endedAt:at(-40)}),attempt('first',{endedAt:at(-27)}),
  attempt('helped',{hint:true,endedAt:at(-21)}),attempt('partial',{words:1,endedAt:at(-20)}),
  attempt('flag',{error:'wrong_word',endedAt:at(-13)}),attempt('silent',{words:0,endedAt:at(-6)}),
  attempt('interrupted',{reason:'interrupted'}),attempt('future',{endedAt:at(0,13)})];
 const j=journey(rows),c=j.chapter;
 assert.deepEqual(c.weeks.map(w=>[w.fromDay,w.toDay]),[['2026-01-01','2026-01-07'],['2026-01-08','2026-01-14'],['2026-01-15','2026-01-21'],['2026-01-22','2026-01-28']]);
 assert.deepEqual(c.weeks.map(w=>w.activity),[activity(2,2,1,0,0,0,0),activity(1,0,0,1,0,0,0),
  activity(1,1,0,0,0,0,1),activity(2,0,0,0,1,1,0)]);
 assert.deepEqual(c.retained.activity,activity(7,4,2,1,1,1,1));
 assert.equal(c.retained.activeDays,7);assert.equal(c.retained.firstDay,'2025-12-19');assert.equal(c.retained.lastDay,'2026-01-28');
 // A new count of sessions is not a new Hafiz milestone.
 assert.equal(c.path.learned,j.overview.rows[surah-1].learned);
});
test('retained history deduplicates before filtering chapter, reference, mode, cue, future and invalid dates',()=>{
 const invalidCue={...attempt('invalid-cue',{mode:'exam',cueAyah:1}),cueAyah:2};
 const invalidDate={...attempt('invalid-date'),startedAt:-9e15,endedAt:-9e15+1000};
 const rows=[attempt('other',{chapter:113,reference:[4,4,4,4,4]}),attempt('reading',{mode:'reading'}),attempt('teacher',{mode:'teacher'}),
  attempt('bad-count',{reference:[4,3,4,5]}),invalidCue,invalidDate,attempt('duplicate'),attempt('duplicate',{mode:'reading'}),
  attempt('compatible',{mode:'exam',cueAyah:1})];
 assert.deepEqual(journey(rows).chapter.retained.activity,activity(1,1,1,0,0,0,0));
});
test('durable compatible milestones survive missing attempt details; incompatible or future checkpoints never become current evidence',()=>{
 const j=journey([], [checkpoint]);
 assert.equal(j.chapter.path.learned,2);assert.equal(j.overview.rows[surah-1].learned,2);
 assert.equal(j.chapter.checkpoint,'compatible');assert.equal(j.chapter.retained.activity.attempts,0);
 assert.equal(j.chapter.retained.firstDay,null);assert.ok(j.chapter.weeks.every(w=>w.activity.attempts===0));
 const mismatch=journey([], [{...checkpoint,counts:[5,2,4,5]}]);
 assert.equal(mismatch.chapter.checkpoint,'incompatible');assert.equal(mismatch.chapter.path.learned,0);
 const future=journey([], [{...checkpoint,last:{...checkpoint.last,endedAt:now+1}}]);
 assert.equal(future.chapter.checkpoint,'future');assert.equal(future.chapter.path.learned,0);
 assert.equal(journey().chapter.checkpoint,'absent');
 assert.equal(journey([], [checkpoint],{current:{surah,counts:[4]}}).chapter,null);
});
test('DST preserves contiguous civil-week boundaries and retention warning does not turn empty periods into failures',()=>{
 const j=journey([],[],{now:new Date(2026,2,31,12).getTime()});
 assert.deepEqual(j.chapter.weeks.map(w=>[w.fromDay,w.toDay]),[['2026-03-04','2026-03-10'],['2026-03-11','2026-03-17'],['2026-03-18','2026-03-24'],['2026-03-25','2026-03-31']]);
 const full=Array.from({length:200},(_,i)=>attempt('id'+i,{endedAt:at(-60)}));
 const c=journey(full).chapter;
 assert.equal(c.possiblyIncomplete,true);assert.equal(c.retained.activity.attempts,200);
 assert.ok(c.weeks.every(w=>w.activity.attempts===0));
});
test('overview, chapter path and history use one validated read and unavailable is not an empty plan',()=>{
 let reads=0;
 const raw=JSON.stringify({version:1,sessions:[attempt('one')],hafiz:[checkpoint]});
 const a=review.readHafizJourney({getItem(key){return key===HISTORY_KEY?(++reads===1?raw:'{bad'):null;},setItem(){throw Error('read only');}},{current,now});
 assert.equal(reads,1);assert.equal(a.chapter.path.learned,a.overview.rows[surah-1].learned);assert.equal(a.chapter.retained.activity.attempts,1);
 for(const storage of [{getItem(){throw Error('blocked');}},{getItem:key=>key===HISTORY_KEY?'{bad':null},device([],[{...checkpoint,learned:[99]}])])
  assert.deepEqual(review.readHafizJourney(storage,{current,now}),{unavailable:true});
});
test('long-term chapter history copy is localized and civil dates are not shifted',()=>{
 for(const lang of ['fr','en','tr','de','ar'])for(const key of ['title','retained','noRetained','week','summary','empty','incomplete','incompatible','future','milestones','limit']){
  const label=planner.hafizChapterHistoryText(lang,key,{surah,fromDay:'2026-01-01',toDay:'2026-01-07',activeDays:2,attempts:3,successes:1});
  assert.ok(label.length>0&&!label.includes('{'),lang+': '+key);
 }
});

test('Hafiz period passages separate exact range, mode and cue and include single-day recorded practice',()=>{
 const rows=[attempt('old',{endedAt:at(-29)}),attempt('memory',{endedAt:at(-19)}),attempt('second',{endedAt:at(-20),hint:true}),
  attempt('exam',{mode:'exam',endedAt:at(-18)}),attempt('cue',{mode:'exam',cueAyah:1,endedAt:at(-17)}),
  attempt('range',{from:2,to:3,mode:'exam',cueAyah:1,endedAt:at(-16)}),attempt('latest',{from:3,endedAt:at(-1)})];
 const c=journey(rows).chapter,p=c.weeks[1].passages;
 assert.equal(p.length,4);assert.deepEqual(p.map(r=>[r.from,r.to,r.mode,r.cueAyah]),[[2,3,'exam',1],[2,2,'exam',1],[2,2,'exam',null],[2,2,'memorization',null]]);
 assert.equal(p.at(-1).days,2);assert.equal(p.at(-1).activity.attempts,2);assert.equal(p.at(-1).activity.successes,1);
 assert.deepEqual(p.at(-1).attemptIds,['memory','second']);
 assert.equal(c.weeks[0].passages.length,0);assert.equal(c.weeks[3].passages.length,1);
});
function periodArgs(rows,index=1){
 const chapter=journey(rows).chapter,period=chapter.weeks[index];
 return {current,chapter,period,passage:period.passages[0],now};
}
test('revision of an older Hafiz period prepares its exact exercise, not the current week, without writes',()=>{
 const opts={from:2,to:3,mode:'exam',cueAyah:1};
 const rows=[attempt('period',{...opts,endedAt:at(-19)}),attempt('outside',{...opts,endedAt:at(-2)})];
 const prepared=review.beginHafizPeriodReplay(device(rows),periodArgs(rows));
 assert.deepEqual(prepared.exercise,{kind:'passage',surah,ayah:2,endAyah:3,mode:'exam',cueAyah:1});
 assert.deepEqual(prepared.period,{fromDay:'2026-01-08',toDay:'2026-01-14'});
 assert.deepEqual(prepared.baselineIds,['period']);
 assert.equal(review.readTargetedPracticeFollowup(device(rows),prepared,{current,now}).baseline.attempts,1);
});
test('period replay rejects changed dates, reference, replaced attempts, stale passage or unavailable history',()=>{
 const rows=[attempt('old',{endedAt:at(-19)})],args=periodArgs(rows);
 assert.equal(review.beginHafizPeriodReplay(device(rows),{...args,now:at(1)}),null);
 assert.equal(review.beginHafizPeriodReplay(device(rows),{...args,current:{surah,counts:[5,2,4,5]}}),null);
 assert.equal(review.beginHafizPeriodReplay(device([attempt('other',{endedAt:at(-19)})]),args),null);
 assert.equal(review.beginHafizPeriodReplay(device(rows),{...args,passage:{...args.passage,to:3}}),null);
 assert.equal(review.beginHafizPeriodReplay(device([]),args),null);
 assert.deepEqual(review.beginHafizPeriodReplay({getItem(){throw Error('blocked');}},args),{unavailable:true});
});
test('older-period baseline stays restricted to retained preparation ids and dates while new matching attempts stay separate',()=>{
 const opts={from:2,to:3,mode:'exam',cueAyah:1};
 const old=attempt('old',{...opts,endedAt:at(-19),error:'wrong_word'}),outside=attempt('other-week',{...opts,endedAt:at(-1)});
 const prepared=review.beginHafizPeriodReplay(device([old,outside]),periodArgs([old,outside]));
 const fresh=attempt('new',{...opts,endedAt:now+2000});
 const updated={...old,errors:old.errors.map(e=>({...e,disputed:true}))};
 const report=(rows)=>review.readTargetedPracticeFollowup(device(rows),prepared,{current,now:now+3000});
 const added=report([updated,outside,fresh,attempt('late-import',{...opts,endedAt:at(-18)}),attempt('wrong-cue',{...opts,cueAyah:null,endedAt:now+2000})]);
 assert.equal(added.baseline.attempts,1);assert.equal(added.baseline.flaggedAttempts,0);
 assert.equal(added.activity.attempts,1);assert.equal(added.sameSignal,0);
 assert.equal(report([{...old,endedAt:at(-1),startedAt:at(-1)-1000},outside,fresh]).baseline.attempts,0);
 assert.equal(report([outside,fresh]).baseline.attempts,0);
});
test('period selection and literal historical baseline date copy exist in all five locales',()=>{
 for(const lang of ['fr','en','tr','de','ar'])for(const key of ['showPassages','hidePassages','periodReplayTitle','periodReplayBefore']){
  const label=planner.hafizChapterHistoryText(lang,key,{fromDay:'2026-01-08',toDay:'2026-01-14',attempts:2,successes:1});
  assert.ok(label.length>0&&!label.includes('{'),lang+': '+key);
 }
});
