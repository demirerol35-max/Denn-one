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
