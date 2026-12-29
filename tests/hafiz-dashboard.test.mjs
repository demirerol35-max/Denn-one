import test from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY,RecitationAttempt,HAFIZ_VERSE_TOTALS} from '../recitation-core.mjs';
import * as review from '../hafiz-review-availability.mjs';
import * as planner from '../hafiz-session-planner.mjs';
const now=new Date(2026,0,28,12).getTime(),current={surah:112,counts:[4,2,4,5]};
const at=(day=0,hour=10)=>{const d=new Date(now);d.setDate(d.getDate()+day);d.setHours(hour,0,0,0);return d.getTime();};
const ref=(surah,counts)=>({surah,counts});
const other=ref(113,[4,4,4,4,4]),third=ref(114,[4,4,4,4,4,4]),unknown=ref(110,[4,4,4]);
const last={id:'saved',startedAt:at(-60)-1000,endedAt:at(-60)};
const hafiz=(r,learned=[1],overrides={})=>({...r,learned,passed:[],chapterPassed:false,last,...overrides});
const spaced=(r,entries,overrides={})=>({...r,entries,last,...overrides});
const attempt=(id,r=current,{from=1,to=from,mode='exam',when=at(-1),reason='stopped',cueAyah=null,words=Infinity}={})=>{
 const a=new RecitationAttempt({...r,id,now:when-1000,from,to,mode,cueAyah});
 for(let ayah=from;ayah<=to;ayah++)for(let word=1;word<=r.counts[ayah-1]&&words>0;word++,words--){
  const w={surah:r.surah,ayah,word};a.position({type:'position',state:'locked',expected:w,observed:[{word:w}]});
 }
 return a.finish(reason,when);
};
const device=input=>({getItem:key=>key===HISTORY_KEY?JSON.stringify({version:1,sessions:[],...input}):null,setItem(){throw Error('read only');}});
const journey=(input,options={})=>review.readHafizJourney(device(input),{current,now,...options});
const row=(d,surah)=>d.rows[surah-1];

test('dashboard keeps compatible recent attempts, persistent milestones and canonical due dates separate across 114 chapters',()=>{
 const j=journey({sessions:[attempt('current'),attempt('other',other,{when:at(-27)}),attempt('old',third,{when:at(-28)}),attempt('no-ref',unknown)],
  hafiz:[hafiz(other,[1,2]),hafiz(third,[1])],
  spaced:[spaced(other,[[1,1,'2026-01-20'],[2,1,'2026-01-28'],[3,1,'2026-01-29']]),spaced(third,[[1,1,'2026-01-27']])]});
 const d=j.dashboard;
 assert.equal(d.rows.length,114);
 assert.deepEqual(d.summary,{dueChapters:2,dueVerses:3,recentChapters:2,milestoneChapters:2,verifyChapters:1});
 assert.equal(row(d,112).recent.attempts,1);assert.equal(row(d,112).milestone,null);
 assert.deepEqual(row(d,113).review,{due:2,firstDueDay:'2026-01-20',firstAyah:1});
 assert.equal(row(d,113).milestone.learned,2);
 assert.equal(row(d,114).recent.attempts,0);assert.equal(row(d,114).milestone.learned,1);
 assert.equal(row(d,110).reference,'verify');assert.equal(row(d,110).recent,null);assert.equal(row(d,110).review,null);
 assert.equal(row(d,1).reference,'none');assert.equal(row(d,1).recent,null);
 assert.equal(j.overview.rows[112].learned,d.rows[112].learned);
});
test('conflicting saved references suspend compatibility until the full current chapter resolves them; future checkpoints do not create evidence',()=>{
 const conflict=ref(113,[5,4,4,4,4]);
 const input={sessions:[attempt('other',other)],hafiz:[hafiz(conflict),hafiz(third,[1],{last:{...last,endedAt:now+1}})],
  spaced:[spaced(other,[[1,1,'2026-01-20']])]};
 const blocked=journey(input).dashboard;
 assert.equal(row(blocked,113).reference,'verify');assert.equal(row(blocked,113).review,null);
 assert.equal(row(blocked,113).milestone,null);assert.equal(row(blocked,113).recent,null);
 assert.equal(row(blocked,114).reference,'verify');assert.equal(row(blocked,114).milestone,null);
 const resolved=journey(input,{current:other}).dashboard;
 assert.equal(row(resolved,113).reference,'loaded');assert.equal(row(resolved,113).review.due,1);
 assert.equal(row(resolved,113).recent.attempts,1);assert.equal(row(resolved,113).milestone,null);
});
test('recent activity deduplicates before validating compatible reference, mode, cue, dates and civil 28-day boundary',()=>{
 const mismatch=ref(112,[5,2,4,5]);
 const invalidCue={...attempt('bad-cue',current,{from:2,mode:'exam',cueAyah:1}),cueAyah:3};
 const d=journey({sessions:[attempt('old',current,{when:at(-28,23)}),attempt('edge',current,{when:at(-27,0)}),
  attempt('future',current,{when:at(0,13)}),attempt('reading',current,{mode:'reading'}),attempt('wrong',mismatch),
  attempt('duplicate'),attempt('duplicate',current,{mode:'reading'}),invalidCue,
  attempt('partial',current,{words:1}),attempt('interrupted',current,{reason:'interrupted'})]}).dashboard;
 assert.deepEqual(row(d,112).recent,{attempts:3,activeDays:2,lastDay:'2026-01-27'});
 const dst=journey({sessions:[attempt('one')]},{now:new Date(2026,2,31,12).getTime()}).dashboard;
 assert.equal(row(dst,112).recent.attempts,0);
});
test('filters preserve chapter rows, sort due dates and recent days without ranking difficulty, and distinguish missing evidence',()=>{
 const input={sessions:[attempt('current'),attempt('other',other,{when:at(-5)}),attempt('unknown',unknown)],
  hafiz:[hafiz(other),hafiz(third)],spaced:[spaced(other,[[1,1,'2026-01-28']]),spaced(third,[[1,0,'2026-01-22']])]};
 const d=journey(input).dashboard,rows=filter=>review.selectHafizDashboardRows(d,filter).map(r=>r.surah);
 assert.deepEqual(rows('due'),[114,113]);assert.deepEqual(rows('recent'),[112,113]);
 assert.deepEqual(rows('milestone'),[113,114]);assert.deepEqual(rows('verify'),[110]);
 assert.equal(rows('all').length,114);assert.deepEqual(rows('unexpected'),[]);
 assert.ok(rows('active').includes(113));assert.equal(d.rows[112].surah,113);
});
test('dashboard derives all evidence from a single validated read and never reports zeros when history is unavailable',()=>{
 let reads=0;
 const raw=JSON.stringify({version:1,sessions:[attempt('test')],spaced:[spaced(other,[[1,1,'2026-01-28']])]});
 const j=review.readHafizJourney({getItem(k){return k===HISTORY_KEY?(++reads===1?raw:'{bad'):null;},setItem(){throw Error('read only');}},{current,now});
 assert.equal(reads,1);assert.equal(j.dashboard.summary.dueChapters,1);
 assert.deepEqual(review.readHafizJourney({getItem(){throw Error('blocked');}},{current,now}),{unavailable:true});
});
test('all five languages describe source-limited dashboard filters and due dates',()=>{
 for(const lang of ['fr','en','tr','de','ar'])for(const key of ['summary','due','recent','milestone','verify','dueDetail','recentDetail','milestoneDetail','verifyDetail','savedReference','note','incomplete']){
  const text=planner.hafizDashboardText(lang,key,{dueChapters:2,dueVerses:3,recentChapters:1,milestoneChapters:1,verifyChapters:1,due:2,firstDueDay:'2026-01-20',firstAyah:2,attempts:2,activeDays:1,lastDay:'2026-01-27',learned:2});
  assert.ok(text&&!text.includes('{'),lang+': '+key);
 }
});
test('partitioning is equivalent to the canonical scheduler and deduplicates ids across chapters before counting',()=>{
 const sessions=[attempt('old-current',current,{mode:'memorization',when:at(-5)}),
  attempt('moved',current,{mode:'memorization',from:2,when:at(-4)}),
  attempt('moved',other,{mode:'memorization',from:2,when:at(-3)})];
 const input={sessions,hafiz:[hafiz(other)]},storage=device(input),d=journey(input).dashboard;
 for(const r of [current,other]){
  const expected=review.readSpacedVerseReview(storage,{...r,now}).filter(x=>x.due);
  assert.deepEqual(row(d,r.surah).review,{due:expected.length,firstDueDay:expected[0]?.dueDay??null,firstAyah:expected[0]?.ayah??null});
  assert.equal(row(d,r.surah).recent.attempts,1);
 }
});
test('a complete saved schedule counts every due verse, not just the daily lesson budget',()=>{
 const spaced=HAFIZ_VERSE_TOTALS.map((n,i)=>({surah:i+1,counts:Array(n).fill(5),entries:Array.from({length:n},(_,j)=>[j+1,1,'2026-01-20']),last}));
 const d=journey({spaced},{current:null}).dashboard;
 assert.equal(d.summary.dueChapters,114);assert.equal(d.summary.dueVerses,6236);
 assert.equal(review.selectHafizDashboardRows(d,'due').length,114);
 assert.ok(d.rows.every(r=>r.review.due===r.total));
});

test('dashboard due action captures the first canonical due verse, reference, level and civil day',()=>{
 const input={spaced:[spaced(current,[[1,1,'2026-01-27'],[2,0,'2026-01-20']]),spaced(other,[[2,1,'2026-01-20']])]};
 const d=journey(input).dashboard;
 const candidate=row(d,112).dueAction;
 assert.deepEqual(candidate,{surah:112,counts:current.counts,ayah:2,dueDay:'2026-01-20',level:0,day:'2026-01-28'});
 assert.deepEqual(review.readHafizDashboardDueAction(device(input),{current,candidate,now}),
  {kind:'prepare',surah:112,ayah:2,dueDay:'2026-01-20'});
 assert.equal(row(d,1).dueAction,null);
});
test('a remote chapter can only be opened first; incomplete loaded reference cannot prepare, and the same proposal is checked after load',()=>{
 const input={spaced:[spaced(other,[[3,1,'2026-01-20']])]},candidate=row(journey(input).dashboard,113).dueAction;
 assert.deepEqual(review.readHafizDashboardDueAction(device(input),{current,candidate,now}),{kind:'open',surah:113});
 assert.deepEqual(review.readHafizDashboardDueAction(device(input),{current:{surah:113,counts:[]},candidate,now}),{kind:'wait',surah:113});
 assert.deepEqual(review.readHafizDashboardDueAction(device(input),{current:other,candidate,now}),
  {kind:'prepare',surah:113,ayah:3,dueDay:'2026-01-20'});
 const mismatch=ref(113,[5,4,4,4,4]);
 assert.equal(review.readHafizDashboardDueAction(device(input),{current:mismatch,candidate,now}),null);
});
test('stale due action rejects changed oldest verse, due date, level, day, reference and conflicts even if another review is now due',()=>{
 const input={spaced:[spaced(other,[[2,1,'2026-01-20'],[3,1,'2026-01-22']])]},candidate=row(journey(input).dashboard,113).dueAction;
 const action=(data,opts={})=>review.readHafizDashboardDueAction(device(data),{current,candidate,now,...opts});
 for(const entries of [[[3,1,'2026-01-22']],[[2,1,'2026-01-21'],[3,1,'2026-01-22']],[[2,0,'2026-01-20']],
   [[1,1,'2026-01-19'],[2,1,'2026-01-20']],[[2,1,'2026-01-29']]])
  assert.equal(action({spaced:[spaced(other,entries)]}),null);
 assert.equal(action(input,{now:at(1)}),null);
 assert.equal(action(input,{candidate:{...candidate,ayah:3}}),null);
 assert.equal(action({spaced:[spaced(ref(113,[5,4,4,4,4]),[[2,1,'2026-01-20']])]}),null);
 assert.equal(action({...input,hafiz:[hafiz(ref(113,[5,4,4,4,4]))]}),null);
 assert.equal(row(journey({...input,hafiz:[hafiz(ref(113,[5,4,4,4,4]))]}).dashboard,113).dueAction,null);
});
test('due action rereads one valid snapshot, can reject a stale or unreadable schedule and never writes',()=>{
 const input={spaced:[spaced(current,[[2,1,'2026-01-20']])]},candidate=row(journey(input).dashboard,112).dueAction;
 const raw=JSON.stringify({version:1,sessions:[],...input});let reads=0;
 const storage={getItem(k){return k===HISTORY_KEY?(++reads===1?raw:'{bad'):null;},setItem(){throw Error('read only');}};
 assert.equal(review.readHafizDashboardDueAction(storage,{current,candidate,now}).kind,'prepare');assert.equal(reads,1);
 assert.deepEqual(review.readHafizDashboardDueAction({getItem(){throw Error('blocked');}},{current,candidate,now}),{unavailable:true});
 assert.equal(review.readHafizDashboardDueAction(device(input),{current,candidate:null,now}),null);
});
test('dashboard due actions are explicit and localized in all five languages',()=>{
 for(const lang of ['fr','en','tr','de','ar'])for(const key of ['openDue','prepareDue','waitDue']){
  const label=planner.hafizDashboardText(lang,key,{ayah:3});
  assert.ok(label.length>0&&!label.includes('{'),lang+': '+key);
 }
});

test('daily review balance counts retained individual memorization attempts and distinct observed successes separately from due work',()=>{
 const sessions=[
  attempt('one',current,{mode:'memorization',from:2,when:at(0,8)}),
  attempt('repeat',current,{mode:'memorization',from:2,when:at(0,9)}),
  attempt('partial',current,{mode:'memorization',from:3,words:1,when:at(0,10)}),
  attempt('interrupted',current,{mode:'memorization',from:4,reason:'interrupted',when:at()}),
  attempt('exam',current,{mode:'exam',when:at()}),attempt('range',current,{mode:'memorization',from:1,to:2,when:at()}),
  attempt('future',current,{mode:'memorization',when:at(0,13)}),attempt('reading',current,{mode:'reading',when:at()}),
  attempt('old',current,{mode:'exam',when:at(-1)}),attempt('unverified',unknown,{mode:'memorization',when:at()})
 ];
 const d=journey({sessions,spaced:[spaced(current,[[1,1,'2026-01-20'],[2,1,'2026-01-20'],[3,1,'2026-01-20'],[4,1,'2026-01-20']]),
  spaced(other,[[2,1,'2026-01-20']])]}).dashboard;
 assert.equal(d.today.day,'2026-01-28');
 assert.deepEqual(d.today.activity,{attempts:4,covered:2,successes:2,partial:1,unassessed:0,interrupted:1,flaggedAttempts:0});
 assert.deepEqual([d.today.workedVerses,d.today.successfulVerses,d.today.laterScheduled,d.today.successfulStillDue,d.today.successfulUnscheduled],[3,1,1,0,0]);
 assert.equal(d.today.dueVerses,4);assert.equal(d.today.attemptedDue,2);assert.equal(d.today.dueVerses,d.summary.dueVerses);
 assert.equal(row(d,112).today.dueVerses,3);assert.equal(row(d,113).today.activity.attempts,0);
 assert.equal(row(d,110).today,null);assert.equal(row(d,1).today,null);
});
test('today compares observed success with current schedule, not assumed previous deadlines or proof of progression',()=>{
 const sessions=[1,2,3].map(ayah=>attempt('good'+ayah,current,{from:ayah,mode:'memorization',when:at(0,8)}));
 const todayLast={...last,startedAt:at(0,11)-1000,endedAt:at(0,11)};
 const d=journey({sessions,spaced:[spaced(current,[[1,1,'2026-01-29'],[2,0,'2026-01-28']],{last:todayLast})]}).dashboard;
 assert.equal(d.today.successfulVerses,3);
 assert.deepEqual([d.today.laterScheduled,d.today.successfulStillDue,d.today.successfulUnscheduled],[1,1,1]);
 assert.equal(d.today.attemptedDue,1);assert.equal(d.today.dueVerses,1);
 assert.equal(d.today.rescheduledToday,undefined,'there is no durable before/after schedule to establish a move today');
});
test('today excludes incompatible or replaced results before counting, even across chapters or at the local day boundary',()=>{
 const conflict=ref(114,[5,4,4,4,4,4]);
 const sessions=[
  attempt('prior',current,{mode:'memorization',when:at(-1,23)}),
  attempt('midnight',current,{mode:'memorization',when:at(0,0)}),
  attempt('wrong-size',ref(112,[5,2,4,5]),{mode:'memorization',when:at()}),
  attempt('silent',current,{from:3,words:0,mode:'memorization',when:at()}),
  attempt('move',current,{mode:'memorization',from:2,when:at()}),
  attempt('move',other,{mode:'memorization',from:2,when:at()}),
  attempt('bad-ref',third,{mode:'memorization',when:at()}),
  attempt('unknown',unknown,{mode:'memorization',when:at()})
 ];
 const d=journey({sessions,hafiz:[hafiz(other),hafiz(conflict)],spaced:[spaced(third,[[1,1,'2026-01-20']])]}).dashboard;
 assert.equal(d.today.workedVerses,3);assert.equal(d.today.successfulVerses,2);
 assert.equal(d.today.activity.unassessed,1);assert.equal(row(d,112).today.activity.attempts,2);
 assert.equal(row(d,113).today.activity.attempts,1);assert.equal(row(d,114).today,null);
 assert.deepEqual(review.selectHafizDashboardRows(d,'today').map(r=>r.surah),[112,113]);
});
test('empty or retained daily balance differs from unavailable history and uses the same validated snapshot',()=>{
 let reads=0;
 const raw=JSON.stringify({version:1,sessions:[attempt('one',current,{mode:'memorization',when:at()})]});
 const a=review.readHafizJourney({getItem(k){return k===HISTORY_KEY?(++reads===1?raw:'{bad'):null;},setItem(){throw Error('read only');}},{current,now});
 assert.equal(reads,1);assert.equal(a.dashboard.today.workedVerses,1);
 const empty=journey({}).dashboard;
 assert.equal(empty.today.activity.attempts,0);assert.equal(empty.today.dueVerses,0);
 assert.equal(review.selectHafizDashboardRows(empty,'today').length,0);
 const full=journey({sessions:Array.from({length:200},(_,i)=>attempt('id'+i,current,{mode:'memorization',when:at()}))}).dashboard;
 assert.equal(full.possiblyIncomplete,true);assert.equal(full.today.workedVerses,1);assert.equal(full.today.activity.attempts,200);
 assert.deepEqual(review.readHafizJourney({getItem(){throw Error('blocked');}},{current,now}),{unavailable:true});
});
test('daily review copy is explicit about current scheduling, retention and scope in five languages',()=>{
 for(const lang of ['fr','en','tr','de','ar'])for(const key of ['today','todayHeading','todayTitle','todayWork','todayDue','todaySchedule','todayScope','todayLimit','todayIncomplete','todayVerify']){
  const label=planner.hafizDashboardText(lang,key,{day:'2026-01-28',workedVerses:3,successfulVerses:2,dueVerses:4,attemptedDue:1,
   laterScheduled:1,successfulStillDue:1,successfulUnscheduled:0,verifyChapters:1});
  assert.ok(label.length>0&&!label.includes('{'),lang+': '+key);
 }
});

test('all schedules omit conflicting and unverifiable chapters, and resume only with a compatible full loaded reference',()=>{
 const conflict=ref(113,[5,4,4,4,4]);
 const input={sessions:[attempt('unreferenced',unknown,{mode:'memorization'})],
  hafiz:[hafiz(conflict),hafiz(third,[],{last:{...last,endedAt:now+1}})],
  spaced:[spaced(other,[[1,1,'2026-01-20']]),spaced(current,[[2,1,'2026-01-27']])]};
 const storage=device(input),cfg={current,now};
 assert.deepEqual(review.readSpacedOverview(storage,cfg),{total:1,due:1,chapters:1});
 assert.equal(review.readHafizWeek(storage,cfg)[0].count,1);
 assert.equal(review.readNoorHafizWeek(storage,cfg).due,1);
 const week=planner.readHafizWeeklyProgram(storage,cfg);
 assert.equal(week.due,journey(input).dashboard.summary.dueVerses);
 assert.equal(week.pending,3);
 assert.deepEqual(week.firstDue,{surah:112,ayah:2});
 assert.equal(week.canEstimate,false);
 const resolved={current:other,now};
 assert.equal(review.readSpacedOverview(storage,resolved).due,2);
 assert.equal(review.readHafizWeek(storage,resolved)[0].first.surah,113);
 assert.equal(review.readSpacedOverview(storage,{current:conflict,now}).due,1);
});

test('retained attempts with only a Hafiz checkpoint or transition reference feed all schedules, without inventing a spaced checkpoint',()=>{
 const input={hafiz:[hafiz(other)],transitions:[{...third,entries:[],last}],
  sessions:[attempt('retained-hafiz',other,{mode:'memorization',when:at(-5)}),
   attempt('retained-transition',third,{mode:'memorization',when:at(-5)})]};
 const storage=device(input),cfg={now};
 assert.deepEqual(review.readSpacedOverview(storage,cfg),{total:2,due:2,chapters:2});
 assert.equal(review.readHafizWeek(storage,cfg)[0].count,2);
 assert.equal(journey(input,{current:null}).dashboard.summary.dueVerses,2);
});

test('calendar, spaced overview and coach fail closed when any reference checkpoint cannot be validated',()=>{
 for(const field of ['hafiz','transitions']){
  const storage=device({[field]:[{bad:true}],spaced:[spaced(current,[[1,1,'2026-01-20']])]});
  const cfg={current,now};
  assert.equal(review.readSpacedOverview(storage,cfg),null);
  assert.equal(review.readHafizWeek(storage,cfg),null);
  assert.equal(review.readNoorHafizWeek(storage,cfg),null);
  assert.equal(review.readSpacedVerseReview(storage,{...current,now}),null);
 }
});

test('one spaced snapshot reports only compatible totals and never treats an incomplete loaded chapter as empty',()=>{
 const input={hafiz:[hafiz(ref(113,[5,4,4,4,4]))],spaced:[spaced(other,[[1,1,'2026-01-20']]),spaced(current,[[2,1,'2026-01-27']])]};
 const raw=JSON.stringify({version:1,sessions:[],...input});
 let reads=0;
 const unstable={getItem(key){assert.equal(key,HISTORY_KEY);return ++reads===1?raw:'{bad';},setItem(){throw Error('read only');}};
 const view=review.readSpacedSchedule(unstable,{current,now});
 assert.equal(reads,1);
 assert.deepEqual(view.pending,[113]);assert.equal(view.overview.due,1);
 assert.deepEqual(view.selected,[{surah:112,ayah:2,level:1,dueDay:'2026-01-27',due:true}]);
 const partial=review.readSpacedSchedule(device(input),{current:{surah:113,counts:[4,4]},now});
 assert.equal(partial.selected,null);assert.deepEqual(partial.pending,[113]);assert.equal(partial.overview.due,1);
 for(const lang of ['fr','en','tr','de','ar'])assert.ok(!review.spacedPendingText(lang,1).includes('{count}'));
});

test('reference checks distinguish missing and conflicting evidence and remain conditional on a fully loaded chapter',()=>{
 const conflict=ref(113,[5,4,4,4,4]);
 const input={sessions:[attempt('unreferenced',unknown)],hafiz:[hafiz(conflict),hafiz(third,[],{last:{...last,endedAt:now+1}})],
  spaced:[spaced(other,[[1,1,'2026-01-20']])]};
 const blocked=journey(input).dashboard;
 assert.equal(row(blocked,110).referenceCheck,'missing');
 assert.equal(row(blocked,113).referenceCheck,'conflict');
 assert.equal(row(blocked,114).referenceCheck,'missing');
 assert.equal(row(blocked,1).referenceCheck,null);
 const partial=journey(input,{current:{surah:113,counts:[4,4]}}).dashboard;
 assert.equal(row(partial,113).reference,'verify');
 assert.equal(row(partial,113).referenceCheck,'conflict');
 const resolved=journey(input,{current:other}).dashboard;
 assert.equal(row(resolved,113).reference,'loaded');
 assert.equal(row(resolved,113).referenceCheck,'conflict');
 assert.equal(row(resolved,113).review.due,1);
 assert.equal(row(resolved,113).milestone,null);
 assert.equal(row(journey(input,{current:unknown}).dashboard,110).referenceCheck,'missing');
 assert.equal(row(journey(input).dashboard,113).reference,'verify');
 assert.equal(row(journey({hafiz:[hafiz(conflict)]},{current:other}).dashboard,113).referenceCheck,'different');
 assert.equal(row(journey({hafiz:[hafiz(other)]},{current:other}).dashboard,113).referenceCheck,null);
});
test('all supported languages explain reference checks and temporary use of loaded data',()=>{
 for(const lang of ['fr','en','tr','de','ar'])for(const key of ['showChecks','checkMissing','checkConflict','checkDifferent','checkLoaded','checkWaiting','openCheck']){
  const label=planner.hafizDashboardText(lang,key,{surah:113,verifyChapters:2});
  assert.ok(label&&!label.includes('{'),lang+': '+key);
 }
});

test('calendar offers the same exact oldest due candidate for each chapter as the dashboard, only today',()=>{
 const input={spaced:[spaced(current,[[1,1,'2026-01-27'],[2,0,'2026-01-20'],[3,1,'2026-01-29']]),
  spaced(other,[[2,1,'2026-01-19'],[4,1,'2026-01-28']]),spaced(third,[[1,1,'2026-01-29']])]};
 const storage=device(input),dashboard=journey(input).dashboard;
 const calendar=planner.readHafizWeeklyProgram(storage,{current,now});
 assert.deepEqual(calendar.days[0].reviewActions,[row(dashboard,113).dueAction,row(dashboard,112).dueAction]);
 assert.ok(calendar.days.slice(1).every(d=>d.reviewActions.length===0));
 const [remote,loaded]=calendar.days[0].reviewActions;
 assert.deepEqual(review.readHafizDashboardDueAction(storage,{current,candidate:remote,now}),{kind:'open',surah:113});
 assert.deepEqual(review.readHafizDashboardDueAction(storage,{current:{surah:113,counts:[]},candidate:remote,now}),{kind:'wait',surah:113});
 assert.deepEqual(review.readHafizDashboardDueAction(storage,{current:other,candidate:remote,now}),{kind:'prepare',surah:113,ayah:2,dueDay:'2026-01-19'});
 assert.deepEqual(review.readHafizDashboardDueAction(storage,{current,candidate:loaded,now}),{kind:'prepare',surah:112,ayah:2,dueDay:'2026-01-20'});
 assert.equal(review.readHafizDashboardDueAction(storage,{current,candidate:remote,now:at(1)}),null);
});
test('calendar chapter actions exclude unresolved references and reject a stale exact proposal after changes',()=>{
 const input={spaced:[spaced(current,[[2,1,'2026-01-24']]),spaced(other,[[3,1,'2026-01-20']])],
  hafiz:[hafiz(ref(113,[5,4,4,4,4]))]};
 const storage=device(input),calendar=planner.readHafizWeeklyProgram(storage,{current,now});
 const actions=calendar.days[0].reviewActions;
 assert.deepEqual(actions.map(a=>[a.surah,a.ayah]),[[112,2]]);
 const changed={...input,spaced:[spaced(current,[[2,1,'2026-01-25']]),input.spaced[1]]};
 assert.equal(review.readHafizDashboardDueAction(device(changed),{current,candidate:actions[0],now}),null);
 assert.deepEqual(review.readHafizDashboardDueAction({getItem(){throw Error('blocked');}},{current,candidate:actions[0],now}),{unavailable:true});
});

test('calendar separates still-due verses by recorded individual attempts today without treating a trial as completion',()=>{
 const todayLast={...last,startedAt:at(0,11)-1000,endedAt:at(0,11)};
 const conflict=ref(114,[5,4,4,4,4,4]);
 const sessions=[
  attempt('partial',current,{mode:'memorization',from:1,words:1,when:at(0,8)}),
  attempt('repeat',current,{mode:'memorization',from:1,words:1,when:at(0,9)}),
  attempt('success',current,{mode:'memorization',from:2,when:at(0,9)}),
  attempt('multi',current,{mode:'memorization',from:3,to:4,when:at(0,9)}),
  attempt('exam',current,{mode:'exam',from:3,when:at(0,9)}),
  attempt('old',current,{mode:'memorization',from:4,when:at(-1,23)}),
  attempt('future',current,{mode:'memorization',from:4,when:at(0,13)}),
  attempt('move',current,{mode:'memorization',from:3,when:at(0,10)}),
  attempt('move',other,{mode:'memorization',from:2,reason:'interrupted',when:at(0,10)}),
  attempt('mismatch',ref(112,[4,2,5,5]),{mode:'memorization',from:3,when:at(0,10)}),
  attempt('unresolved',third,{mode:'memorization',from:1,when:at(0,10)})
 ];
 const input={sessions,spaced:[
  spaced(current,[[1,1,'2026-01-20'],[2,1,'2026-01-28'],[3,1,'2026-01-28'],[4,1,'2026-01-28']],{last:todayLast}),
  spaced(other,[[1,1,'2026-01-28'],[2,1,'2026-01-28'],[3,1,'2026-01-29']],{last:todayLast}),
  spaced(third,[[1,1,'2026-01-28']],{last:todayLast})
 ],hafiz:[hafiz(conflict)]};
 const calendar=planner.readHafizWeeklyProgram(device(input),{current,now});
 const day=calendar.days[0],balance=journey(input).dashboard.today;
 assert.deepEqual(day.reviewActivity,{attemptedDue:3,withoutRecordedAttempt:3,possiblyIncomplete:false,chapters:[
  {surah:112,attemptedDue:2,withoutRecordedAttempt:2,attemptedRanges:[[1,2]],withoutRecordedAttemptRanges:[[3,4]]},
  {surah:113,attemptedDue:1,withoutRecordedAttempt:1,attemptedRanges:[[2,2]],withoutRecordedAttemptRanges:[[1,1]]}
 ]});
 assert.equal(day.reviewActivity.attemptedDue,balance.attemptedDue);
 assert.equal(day.reviewActivity.attemptedDue+day.reviewActivity.withoutRecordedAttempt,day.count);
 assert.equal(calendar.pending,1);
 assert.ok(calendar.days.slice(1).every(d=>d.reviewActivity===null));
 assert.deepEqual(day.reviewActions.map(r=>[r.surah,r.ayah]),[[112,1],[113,1]]);
});
test('calendar marks retained-history limits and distinguishes no recorded attempt from unknown data',()=>{
 const input={sessions:Array.from({length:200},(_,i)=>attempt('id'+i,current,{mode:'exam',when:at(0,8)})),
  spaced:[spaced(current,[[1,1,'2026-01-20']])]};
 const today=planner.readHafizWeeklyProgram(device(input),{current,now}).days[0];
 assert.equal(today.reviewActivity.possiblyIncomplete,true);
 assert.equal(today.reviewActivity.attemptedDue,0);assert.equal(today.reviewActivity.withoutRecordedAttempt,1);
 const empty=planner.readHafizWeeklyProgram(device({}),{current,now}).days[0];
 assert.deepEqual(empty.reviewActivity,{attemptedDue:0,withoutRecordedAttempt:0,possiblyIncomplete:false,chapters:[]});
 assert.deepEqual(planner.readHafizWeeklyProgram({getItem(){throw Error('blocked');}},{current,now}),{unavailable:true});
});
test('calendar attempt details are translated without interpreting missing history as failure',()=>{
 for(const lang of ['fr','en','tr','de','ar'])for(const key of ['reviewActivitySummary','reviewActivityScope','reviewActivityIncomplete','reviewAttempted','reviewNoAttempt']){
  const value=planner.hafizWeekText(lang,key,{attemptedDue:2,withoutRecordedAttempt:1});
  assert.ok(value&&!value.includes('{'),lang+': '+key);
 }
});

test('calendar exposes each exactly due verse for an explicit choice without changing the oldest recommendation',()=>{
 const input={spaced:[spaced(current,[[1,1,'2026-01-27'],[2,0,'2026-01-20'],[3,1,'2026-01-29']]),
  spaced(other,[[2,1,'2026-01-19'],[4,1,'2026-01-28']]),spaced(third,[[1,1,'2026-01-28']])],
  hafiz:[hafiz(ref(114,[5,4,4,4,4,4]))]};
 const storage=device(input),calendar=planner.readHafizWeeklyProgram(storage,{current,now}),today=calendar.days[0];
 assert.deepEqual(today.reviewChoices,[
  {surah:113,verses:[{ayah:2,dueDay:'2026-01-19',level:1},{ayah:4,dueDay:'2026-01-28',level:1}]},
  {surah:112,verses:[{ayah:1,dueDay:'2026-01-27',level:1},{ayah:2,dueDay:'2026-01-20',level:0}]}
 ]);
 assert.equal(today.reviewChoices.reduce((n,r)=>n+r.verses.length,0),today.count);
 assert.deepEqual(today.reviewActions.map(r=>[r.surah,r.ayah]),[[113,2],[112,2]]);
 assert.ok(calendar.days.slice(1).every(d=>d.reviewChoices.length===0));
 const selected={...today.reviewActions[0],...today.reviewChoices[0].verses[1]};
 assert.equal(review.readHafizDashboardDueAction(storage,{current,candidate:selected,now}),null);
 assert.deepEqual(review.readHafizCalendarDueAction(storage,{current,candidate:selected,now}),{kind:'open',surah:113});
 assert.deepEqual(review.readHafizCalendarDueAction(storage,{current:{surah:113,counts:[]},candidate:selected,now}),{kind:'wait',surah:113});
 assert.deepEqual(review.readHafizCalendarDueAction(storage,{current:other,candidate:selected,now}),{kind:'prepare',surah:113,ayah:4,dueDay:'2026-01-28'});
 const loaded={...today.reviewActions[1],...today.reviewChoices[1].verses[0]};
 assert.deepEqual(review.readHafizCalendarDueAction(storage,{current,candidate:loaded,now}),{kind:'prepare',surah:112,ayah:1,dueDay:'2026-01-27'});
});
test('exact selected calendar verse is independently revalidated, never silently replaced or prepared from a saved reference',()=>{
 const input={spaced:[spaced(other,[[2,1,'2026-01-19'],[4,1,'2026-01-28'],[5,1,'2026-01-29']])]};
 const today=planner.readHafizWeeklyProgram(device(input),{current,now}).days[0];
 const candidate={...today.reviewActions[0],...today.reviewChoices[0].verses[1]};
 const verify=(data,opts={})=>review.readHafizCalendarDueAction(device(data),{current:other,candidate,now,...opts});
 assert.deepEqual(verify({spaced:[spaced(other,[[1,1,'2020-01-01'],[4,1,'2026-01-28']])]}),{kind:'prepare',surah:113,ayah:4,dueDay:'2026-01-28'});
 for(const entries of [[[2,1,'2026-01-19']],[[4,1,'2026-01-29']],[[4,2,'2026-01-28']],[[4,1,'2026-01-27']]])
  assert.equal(verify({spaced:[spaced(other,entries)]}),null);
 assert.equal(verify(input,{now:at(1)}),null);
 assert.equal(verify(input,{candidate:{...candidate,ayah:5,dueDay:'2026-01-29'}}),null);
 assert.equal(verify(input,{current:ref(113,[5,4,4,4,4])}),null);
 assert.equal(verify({...input,hafiz:[hafiz(ref(113,[5,4,4,4,4]))]},{current}),null);
 assert.deepEqual(review.readHafizCalendarDueAction({getItem(){throw Error('blocked');}},{current:other,candidate,now}),{unavailable:true});
});
test('calendar exact choice labels are available in all five languages',()=>{
 for(const lang of ['fr','en','tr','de','ar'])for(const key of ['reviewChooseVerse','reviewChoiceVerse','reviewChoiceChanged']){
  const value=planner.hafizWeekText(lang,key,{ayah:4});
  assert.ok(value&&!value.includes('{'),lang+': '+key);
 }
});

test('seven-day individual review history counts compatible retained attempts, distinct verses and successful days without reconstructing deadlines',()=>{
 const conflict=ref(114,[5,4,4,4,4,4]);
 const sessions=[
  attempt('edge',current,{mode:'memorization',when:at(-6,0)}),
  attempt('repeat',current,{mode:'memorization',when:at(-6,8)}),
  attempt('other',other,{mode:'memorization',when:at(-6,9)}),
  attempt('partial',current,{mode:'memorization',from:2,words:1,when:at(-3,9)}),
  attempt('interrupt',current,{mode:'memorization',from:3,reason:'interrupted',when:at(-3,10)}),
  attempt('today',current,{mode:'memorization',when:at(0,0)}),
  attempt('move',current,{mode:'memorization',from:4,when:at(0,9)}),
  attempt('move',other,{mode:'memorization',from:2,when:at(0,10)}),
  attempt('unassessed',other,{mode:'memorization',from:3,words:0,when:at(0,11)}),
  attempt('out',current,{mode:'memorization',from:4,when:at(-7,23)}),
  attempt('future',current,{mode:'memorization',from:4,when:at(0,13)}),
  attempt('reading',current,{mode:'reading',from:4,when:at(0,10)}),
  attempt('exam',current,{mode:'exam',from:4,when:at(0,10)}),
  attempt('multi',current,{mode:'memorization',from:3,to:4,when:at(0,10)}),
  attempt('mismatch',ref(112,[4,2,4,6]),{mode:'memorization',from:4,when:at(0,10)}),
  attempt('unresolved',third,{mode:'memorization',when:at(0,10)}),
  attempt('missing',unknown,{mode:'memorization',when:at(0,10)})
 ];
 const dashboard=journey({sessions,hafiz:[hafiz(other),hafiz(conflict)],spaced:[spaced(third,[[1,1,'2026-01-20']])]}).dashboard;
 const history=dashboard.reviewHistory;
 assert.deepEqual(history.days.map(d=>d.day),['2026-01-22','2026-01-23','2026-01-24','2026-01-25','2026-01-26','2026-01-27','2026-01-28']);
 assert.deepEqual(history.days.map(d=>[d.activity.attempts,d.workedVerses,d.successfulVerses]),[[3,2,2],[0,0,0],[0,0,0],[2,2,0],[0,0,0],[0,0,0],[3,3,2]]);
 assert.deepEqual(history.summary,{activeDays:3,successDays:2,attempts:8,workedVerses:6,successfulVerses:3});
 assert.equal(history.days[3].activity.partial,1);assert.equal(history.days[3].activity.interrupted,1);
 assert.equal(history.days[6].activity.unassessed,1);
 assert.deepEqual(history.days[6].activity,dashboard.today.activity);
 assert.equal(history.days[6].workedVerses,dashboard.today.workedVerses);
 assert.equal(history.days[6].successfulVerses,dashboard.today.successfulVerses);
 assert.ok(history.days.slice(0,6).every(d=>!d.today));assert.equal(history.days[6].today,true);
 assert.ok(history.days.every(d=>!Object.hasOwn(d,'dueVerses')&&!Object.hasOwn(d,'rescheduled')));
 assert.equal(history.possiblyIncomplete,false);
 assert.equal(dashboard.summary.verifyChapters,2);
});
test('individual review history is derived from one read, distinguishes empty and unavailable, and warns at retention limit',()=>{
 let reads=0;
 const raw=JSON.stringify({version:1,sessions:[attempt('one',current,{mode:'memorization',when:at(-1)})]});
 const a=review.readHafizJourney({getItem(k){return k===HISTORY_KEY?(++reads===1?raw:'{bad'):null;},setItem(){throw Error('read only');}},{current,now});
 assert.equal(reads,1);assert.equal(a.dashboard.reviewHistory.days[5].workedVerses,1);
 const empty=journey({}).dashboard.reviewHistory;
 assert.deepEqual(empty.summary,{activeDays:0,successDays:0,attempts:0,workedVerses:0,successfulVerses:0});
 assert.equal(empty.days.length,7);assert.equal(empty.possiblyIncomplete,false);
 const full=journey({sessions:Array.from({length:200},(_,i)=>attempt('id'+i,current,{mode:'memorization',when:at()}))}).dashboard.reviewHistory;
 assert.equal(full.possiblyIncomplete,true);assert.equal(full.summary.attempts,200);assert.equal(full.summary.workedVerses,1);
 assert.deepEqual(review.readHafizJourney({getItem(){throw Error('blocked');}},{current,now}),{unavailable:true});
});
test('individual review history keeps seven civil dates across daylight saving and month boundaries',()=>{
 const end=new Date(2026,3,2,12).getTime(),edge=new Date(2026,2,27,0).getTime();
 const sessions=[attempt('edge',current,{mode:'memorization',when:edge}),
  attempt('before',current,{mode:'memorization',when:edge-1}),
  attempt('dst',current,{mode:'memorization',when:new Date(2026,2,29,23,59).getTime()})];
 const history=journey({sessions},{now:end}).dashboard.reviewHistory;
 assert.deepEqual(history.days.map(d=>d.day),['2026-03-27','2026-03-28','2026-03-29','2026-03-30','2026-03-31','2026-04-01','2026-04-02']);
 assert.deepEqual(history.days.map(d=>d.activity.attempts),[1,0,1,0,0,0,0]);
 assert.equal(history.summary.workedVerses,1);assert.equal(history.summary.activeDays,2);
});
test('seven-day review history copy is localized and does not infer previous due dates',()=>{
 for(const lang of ['fr','en','tr','de','ar'])for(const key of ['reviewHistoryTitle','reviewHistorySummary','reviewHistoryDay','reviewHistoryToday','reviewHistoryEmpty','reviewHistoryScope','reviewHistoryIncomplete']){
  const value=planner.hafizDashboardText(lang,key,{day:'2026-01-28',activeDays:3,successDays:2,attempts:7});
  assert.ok(value&&!value.includes('{'),lang+': '+key);
 }
});

test('individual review history groups exact verse ranges by civil day and chapter without treating later partial attempts as failures',()=>{
 const sessions=[
  attempt('other-2',other,{mode:'memorization',from:2,when:at(-1,9)}),
  attempt('other-1',other,{mode:'memorization',from:1,when:at(-1,10)}),
  attempt('other-4',other,{mode:'memorization',from:4,words:0,when:at(-1,11)}),
  attempt('current-3',current,{mode:'memorization',from:3,when:at(-1,8)}),
  attempt('current-1',current,{mode:'memorization',when:at(-1,9)}),
  attempt('current-2',current,{mode:'memorization',from:2,words:1,when:at(-1,10)}),
  attempt('current-3-repeat',current,{mode:'memorization',from:3,words:1,when:at(-1,11)}),
  attempt('current-4',current,{mode:'memorization',from:4,reason:'interrupted',when:at(-1,12)}),
  attempt('today-1',current,{mode:'memorization',words:1,when:at(0,0)}),
  attempt('today-3',current,{mode:'memorization',from:3,when:at(0,10)}),
  attempt('outside',current,{mode:'memorization',when:at(-7,23)})
 ];
 const history=journey({sessions,hafiz:[hafiz(other)]}).dashboard.reviewHistory;
 const [a,b]=history.days[5].chapters;
 assert.deepEqual([a.surah,b.surah],[112,113]);
 assert.deepEqual([a.workedVerses,a.successfulVerses,a.activity.attempts],[4,2,5]);
 assert.deepEqual(a.successfulRanges,[[1,1],[3,3]]);
 assert.deepEqual(a.withoutObservedSuccessRanges,[[2,2],[4,4]]);
 assert.deepEqual(a.activity,{attempts:5,covered:2,successes:2,partial:2,unassessed:0,interrupted:1,flaggedAttempts:0});
 assert.deepEqual([b.workedVerses,b.successfulVerses,b.activity.attempts],[3,2,3]);
 assert.deepEqual(b.successfulRanges,[[1,2]]);assert.deepEqual(b.withoutObservedSuccessRanges,[[4,4]]);
 assert.deepEqual(history.days[6].chapters.map(r=>[r.surah,r.successfulRanges,r.withoutObservedSuccessRanges]),[[112,[[3,3]],[[1,1]]]]);
 assert.ok(history.days.slice(0,5).every(d=>d.chapters.length===0));
 for(const day of history.days){
  for(const key of ['workedVerses','successfulVerses'])assert.equal(day.chapters.reduce((n,r)=>n+r[key],0),day[key]);
  for(const key of Object.keys(day.activity))assert.equal(day.chapters.reduce((n,r)=>n+r.activity[key],0),day.activity[key]);
  for(const chapter of day.chapters){
   const count=ranges=>ranges.reduce((n,[a,b])=>n+b-a+1,0);
   assert.equal(count(chapter.successfulRanges),chapter.successfulVerses);
   assert.equal(count(chapter.withoutObservedSuccessRanges),chapter.workedVerses-chapter.successfulVerses);
   assert.ok(!Object.hasOwn(chapter,'dueDay')&&!Object.hasOwn(chapter,'dueAction'));
  }
 }
});
test('history chapter details exclude unresolved and overwritten evidence and tolerate retained duplicate verses',()=>{
 const sessions=[
  attempt('replace',current,{mode:'memorization',from:3,when:at()}),
  attempt('replace',other,{mode:'memorization',from:1,when:at()}),
  attempt('missing',unknown,{mode:'memorization',when:at()}),
  attempt('conflict',third,{mode:'memorization',when:at()}),
  attempt('bad-count',ref(112,[4,2,5,5]),{mode:'memorization',from:3,when:at()}),
  attempt('multi',current,{mode:'memorization',from:2,to:3,when:at()}),
  attempt('exam',current,{mode:'exam',when:at()}),
  ...Array.from({length:193},(_,i)=>attempt('one-'+i,current,{mode:'memorization',from:2,when:at()}))
 ];
 const d=journey({sessions,hafiz:[hafiz(other),hafiz(ref(114,[5,4,4,4,4,4]))],
  spaced:[spaced(third,[[1,1,'2026-01-20']])]}).dashboard;
 assert.equal(d.reviewHistory.possiblyIncomplete,true);
 const chapters=d.reviewHistory.days[6].chapters;
 assert.deepEqual(chapters.map(c=>[c.surah,c.activity.attempts,c.successfulRanges,c.withoutObservedSuccessRanges]),[[112,193,[[2,2]],[]],[113,1,[[1,1]],[]]]);
 assert.equal(d.reviewHistory.days[6].activity.attempts,194);
 assert.equal(d.today.activity.attempts,194);
});
test('history chapter details and localized verse ranges are available in all five languages',()=>{
 for(const lang of ['fr','en','tr','de','ar']){
  const title=planner.hafizDashboardText(lang,'reviewHistoryChapters',{chapters:2});
  assert.ok(title&&!title.includes('{'),lang);
  for(const key of ['reviewHistorySuccessRanges','reviewHistoryOtherRanges']){
   const copy=planner.hafizDashboardText(lang,key,{ranges:'1–3'});
   assert.ok(copy.includes('1–3')&&!copy.includes('{'),lang+': '+key);
  }
 }
});

test('historical verse replay exposes exact individual attempts and prepares only an explicitly chosen compatible verse',()=>{
 const sessions=[
  attempt('other-1',other,{mode:'memorization',when:at(-2,8)}),
  attempt('other-1-retry',other,{mode:'memorization',words:1,when:at(-2,9)}),
  attempt('other-3',other,{mode:'memorization',from:3,when:at(-2,10)}),
  attempt('other-2-exam',other,{mode:'exam',from:2,when:at(-2,11)}),
  attempt('other-2-range',other,{mode:'memorization',from:2,to:3,when:at(-2,11)}),
  attempt('other-3-old',other,{mode:'memorization',from:3,when:at(-3,10)}),
  attempt('current-2',current,{mode:'memorization',from:2,when:at(-2)})
 ];
 const input={sessions,hafiz:[hafiz(other)],spaced:[spaced(other,[[1,1,'2026-02-01'],[3,1,'2026-02-03']])]};
 const storage=device(input),history=journey(input).dashboard.reviewHistory,day=history.days[4];
 const chapter=day.chapters.find(c=>c.surah===113);
 assert.deepEqual(chapter.reference,other);
 assert.deepEqual(chapter.choices.map(c=>[c.ayah,c.attemptIds]),[[1,['other-1','other-1-retry']],[3,['other-3']]]);
 const selected=chapter.choices[1],candidate={...chapter.reference,day:day.day,viewDay:history.days.at(-1).day,choice:selected};
 assert.deepEqual(review.readHafizHistoryReplayAction(storage,{current,candidate,now}),{kind:'open',surah:113});
 assert.deepEqual(review.readHafizHistoryReplayAction(storage,{current:{surah:113,counts:[]},candidate,now}),{kind:'wait',surah:113});
 const ready=review.readHafizHistoryReplayAction(storage,{current:other,candidate,now});
 assert.equal(ready.kind,'prepare');
 assert.deepEqual(ready.prepared.exercise,{kind:'passage',surah:113,ayah:3,endAyah:3,mode:'memorization',cueAyah:null});
 assert.deepEqual(ready.prepared.baselineIds,['other-3']);
 assert.deepEqual(ready.prepared.period,{fromDay:day.day,toDay:day.day});
 assert.equal(ready.prepared.baselineEnd,new Date(2026,0,27,0).getTime()-1);
 const follow=review.readTargetedPracticeFollowup(storage,ready.prepared,{current:other,now});
 assert.equal(follow.outcome,'waiting');assert.equal(follow.baseline.successes,1);
 const retest=attempt('new-retest',other,{mode:'memorization',from:3,when:now+2000});
 const after=review.readTargetedPracticeFollowup(device({...input,sessions:[...sessions,retest]}),ready.prepared,{current:other,now:now+3000});
 assert.equal(after.outcome,'success');assert.equal(after.baseline.attempts,1);assert.equal(after.activity.attempts,1);
});
test('historical replay rejects stale evidence and dates, conflicting references and missing records without substituting a verse',()=>{
 const sessions=[attempt('first',other,{mode:'memorization',when:at(-1,8)}),
  attempt('second',other,{mode:'memorization',from:3,words:1,when:at(-1,9)})];
 const input={sessions,hafiz:[hafiz(other)]},history=journey(input).dashboard.reviewHistory;
 const day=history.days[5],chapter=day.chapters[0],candidate={...chapter.reference,day:day.day,viewDay:history.days.at(-1).day,choice:chapter.choices[1]};
 const verify=(data,opts={})=>review.readHafizHistoryReplayAction(device(data),{current:other,candidate,now,...opts});
 assert.equal(verify({...input,sessions:[sessions[0]]}),null);
 assert.equal(verify({...input,sessions:[sessions[0],attempt('second',other,{mode:'memorization',from:3,when:at(-1,9)})]}),null);
 assert.equal(verify({...input,sessions:[...sessions,attempt('new',other,{mode:'memorization',from:3,when:at(-1,10)})]}),null);
 assert.equal(verify({...input,sessions:[...sessions,attempt('second',current,{mode:'memorization',from:3,when:at(-1,9)})]}),null);
 assert.equal(verify(input,{now:at(1)}),null);
 assert.equal(verify(input,{candidate:{...candidate,day:'2026-01-21'}}),null);
 assert.equal(verify(input,{candidate:{...candidate,choice:{...candidate.choice,ayah:2}}}),null);
 assert.equal(verify(input,{current:ref(113,[5,4,4,4,4])}),null);
 assert.equal(verify({...input,spaced:[spaced(ref(113,[5,4,4,4,4]),[[1,1,'2026-01-20']])]},{current}),null);
 assert.deepEqual(review.readHafizHistoryReplayAction({getItem(){throw Error('blocked');}},{current:other,candidate,now}),{unavailable:true});
});
test('history replay selection labels are available in all five languages and use the exact verse',()=>{
 for(const lang of ['fr','en','tr','de','ar'])for(const key of ['historyChooseVerse','historyReplayOpen','historyReplayPrepare','historyReplayWait','historyReplayChanged']){
  const value=planner.hafizDashboardText(lang,key,{ayah:3});
  assert.ok(value&&!value.includes('{'),lang+': '+key);
 }
});
