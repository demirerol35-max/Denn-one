import test from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY,RecitationAttempt} from '../recitation-core.mjs';
import {readNoorCoach,readPracticePlanningSnapshot,readTargetedPracticeFollowup} from '../hafiz-review-availability.mjs';
import * as review from '../hafiz-review-availability.mjs';
import * as planner from '../hafiz-session-planner.mjs';

const surah=112,counts=[4,2,4,5],current={surah,counts},now=new Date(2026,0,5,12).getTime();
const at=(day=0,hour=10)=>{const d=new Date(now);d.setDate(d.getDate()+day);d.setHours(hour,0,0,0);return d.getTime();};
function attempt(id,{chapter=surah,reference=counts,from=2,to=from,mode='memorization',cueAyah=null,words=Infinity,
 error=null,word=2,hint=false,reason='stopped',duration=1000,endedAt=at()}={}){
 const a=new RecitationAttempt({id,surah:chapter,counts:reference,from,to,mode,cueAyah,now:endedAt-duration});
 for(let v=from;v<=to;v++)for(let w=1;w<=reference[v-1]&&words>0;w++,words--){
  const ref={surah:chapter,ayah:v,word:w};
  a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
 }
 if(error)a.checker({type:'checker',id:'flag',errorClass:error,state:'confirmed',location:{surah:chapter,ayah:from,word},timeMs:1});
 if(hint)a.hint({surah:chapter,ayah:from,word:1});
 return a.finish(reason,endedAt);
}
const device=sessions=>({getItem:key=>key===HISTORY_KEY?JSON.stringify({version:1,sessions}):null,setItem(){throw Error('read only');}});
const journal=(sessions,at=now)=>readNoorCoach(device(sessions),{...current,now:at}).journal;
const activity=(attempts,covered,successes,partial,unassessed,interrupted,flaggedAttempts)=>({attempts,covered,successes,partial,unassessed,interrupted,flaggedAttempts});

test('seven civil days separate practice, successes, partial, unevaluated, interrupted and flagged sessions',()=>{
 const rows=[
  attempt('old',{endedAt:at(-7)}),attempt('first',{endedAt:at(-6)}),
  attempt('helped',{hint:true,endedAt:at(-6,11)}),
  attempt('partial',{words:1,endedAt:at(-2)}),
  attempt('flag',{error:'wrong_word',endedAt:at(-2,11)}),
  attempt('silent',{words:0}),attempt('interrupted',{reason:'interrupted',endedAt:at(0,11)}),
  attempt('future',{endedAt:at(0,13)})
 ];
 const j=journal(rows);
 assert.equal(j.surah,surah);
 assert.deepEqual(j.days.map(d=>d.day),['2025-12-30','2025-12-31','2026-01-01','2026-01-02','2026-01-03','2026-01-04','2026-01-05']);
 assert.deepEqual(j.activity,activity(6,3,1,1,1,1,1));
 assert.equal(j.activeDays,3);
 assert.deepEqual(j.days[0].activity,activity(2,2,1,0,0,0,0));
 assert.deepEqual(j.days[4].activity,activity(2,1,0,1,0,0,1));
 assert.deepEqual(j.days[6].activity,activity(2,0,0,0,1,1,0));
 assert.ok(j.days.slice(0,6).every(d=>!d.today));assert.equal(j.days[6].today,true);
});
test('journal uses compatible current chapter results and deduplicates before filtering',()=>{
 const invalidCue={...attempt('cue',{mode:'exam',cueAyah:1}),cueAyah:2};
 const invalidWord=attempt('bad-index',{reference:[3,3,4,5],from:1,to:2,error:'wrong_word',word:3});
 // Equal total in verses 1–2 but a word in verse 2 exceeds the loaded count.
 const badPosition={...invalidWord,errors:invalidWord.errors.map(e=>({...e,location:{surah,ayah:2,word:3}}))};
 const replaced=attempt('replaced');
 const rows=[attempt('wrong-chapter',{chapter:113,reference:[4,4,4,4,4]}),attempt('reading',{mode:'reading'}),
  attempt('teacher',{mode:'teacher'}),attempt('bad-size',{reference:[4,3,4,5]}),invalidCue,badPosition,
  replaced,attempt('replaced',{mode:'reading'}),attempt('compatible')];
 assert.deepEqual(journal(rows).activity,activity(1,1,1,0,0,0,0));
});
test('repeated passages group only same range, mode and cue on distinct days and count active signals without equating them to errors',()=>{
 const flagged=attempt('flag',{error:'wrong_word',endedAt:at(-2)});
 const disputed={...attempt('disputed',{error:'wrong_word',endedAt:at(-1)}),
  errors:attempt('disputed',{error:'wrong_word',endedAt:at(-1)}).errors.map(e=>({...e,disputed:true}))};
 const resolved={...flagged,id:'resolved',endedAt:at(-3),startedAt:at(-3)-1000,errors:flagged.errors.map(e=>({...e,state:'resolved'}))};
 const rows=[flagged,disputed,resolved,attempt('again',{error:'omitted_word'}),attempt('same-day',{endedAt:at(0,11)}),
  attempt('exam',{mode:'exam',endedAt:at(-1)}),attempt('cue1',{mode:'exam',cueAyah:1,endedAt:at(-2)}),
  attempt('cue2',{mode:'exam',cueAyah:1}),attempt('range1',{from:1,to:2,endedAt:at(-3)}),attempt('range2',{from:1,to:2}),
  attempt('one-day',{from:3}),attempt('one-day2',{from:3,endedAt:at(0,11)})];
 const j=journal(rows);
 assert.equal(j.repeated.length,3);
 const m=j.repeated.find(r=>r.from===2&&r.mode==='memorization');
 assert.equal(m.days,4);assert.equal(m.flagDays,2);assert.equal(m.activity.attempts,5);assert.equal(m.activity.flaggedAttempts,2);
 const cue=j.repeated.find(r=>r.cueAyah===1);
 assert.equal(cue.days,2);assert.equal(cue.activity.attempts,2);assert.equal(cue.activity.successes,2);
 assert.ok(j.repeated.some(r=>r.from===1&&r.to===2));
 assert.ok(!j.repeated.some(r=>r.from===3||r.mode==='exam'&&r.cueAyah==null));
 assert.equal(j.repeated[0].from,2,'most recently practised repeated passage first');
});
test('empty journal, local DST dates, retention warning and unreadable history are distinct',()=>{
 const j=journal([]);
 assert.equal(j.activeDays,0);assert.equal(j.days.length,7);assert.equal(j.repeated.length,0);assert.equal(j.possiblyIncomplete,false);
 const dst=journal([],new Date(2026,2,31,12).getTime());
 assert.deepEqual(dst.days.map(d=>d.day),['2026-03-25','2026-03-26','2026-03-27','2026-03-28','2026-03-29','2026-03-30','2026-03-31']);
 const full=Array.from({length:200},(_,i)=>attempt('id'+i));
 assert.equal(journal(full).possiblyIncomplete,true);
 assert.equal(journal([...full.slice(1),attempt('older',{endedAt:at(-7)})]).possiblyIncomplete,true);
 assert.deepEqual(readNoorCoach({getItem(){throw Error('blocked');}},{...current,now}),{unavailable:true});
 assert.equal(readNoorCoach(device([]),{surah,counts:[4],now}),null);
});
test('the journal is part of the one validated snapshot used by Noor and planners',()=>{
 let reads=0;
 const raw=JSON.stringify({version:1,sessions:[attempt('one')]});
 const storage={getItem(key){return key===HISTORY_KEY?(++reads===1?raw:'{bad'):null;},setItem(){throw Error('read only');}};
 const plans=readPracticePlanningSnapshot(storage,{current,now});
 assert.equal(reads,1);assert.ok(plans.noor.journal);assert.deepEqual(plans.noor.journal,journal([attempt('one')]));
});
test('journal copy is localized and civil-date labels do not shift by timezone',()=>{
 for(const lang of ['fr','en','tr','de','ar']){
  for(const key of ['title','summary','day','dailySummary','emptyDay','outcomes','signals','repeatedTitle','noRepeated','memory','exam','continuation','passageSummary','incomplete','limit']){
   const label=planner.hafizJournalText(lang,key,{surah,day:'2026-01-05',attempts:5,successes:2,activeDays:3,coveredOnly:1,partial:1,
    unassessed:1,interrupted:0,flaggedAttempts:1,from:1,to:2,cueAyah:1,days:2,flagDays:1});
   assert.ok(label.length>0&&!label.includes('{'),lang+': '+key);
  }
  assert.notEqual(planner.hafizJournalText(lang,'day',{day:'2026-01-05'}),planner.hafizJournalText(lang,'day',{day:'2026-01-06'}));
 }
});

const replayRows=(opts={})=>[attempt('old1',{...opts,endedAt:at(-2)}),attempt('old2',{...opts,endedAt:at(-1)})];
function beginReplay(rows,options={}){
 const j=journal(rows);
 return review.beginJournalReplay(device(rows),{current,journal:j,passage:j.repeated[0],now,...options});
}
const after=(prepared,rows,options={})=>readTargetedPracticeFollowup(device(rows),prepared,{current,now:now+1000,...options});
test('journal replay prepares the exact prior range in memory, ordinary exam and continuation without writing',()=>{
 for(const [opts,expected] of [
  [{from:1,to:3},{kind:'passage',surah,ayah:1,endAyah:3,mode:'memorization',cueAyah:null}],
  [{from:2,to:3,mode:'exam'},{kind:'passage',surah,ayah:2,endAyah:3,mode:'exam',cueAyah:null}],
  [{from:2,to:3,mode:'exam',cueAyah:1},{kind:'passage',surah,ayah:2,endAyah:3,mode:'exam',cueAyah:1}]
 ]){
  const rows=replayRows(opts),prepared=beginReplay(rows);
  assert.deepEqual(prepared.exercise,expected);assert.equal(prepared.source,'journal');
  assert.equal(after(prepared,rows).outcome,'waiting');
  assert.deepEqual(after(prepared,rows).baseline,activity(2,2,2,0,0,0,0));
 }
});
test('journal preparation rejects a changed reference, expired day, stale row or unreadable history',()=>{
 const rows=replayRows(),j=journal(rows),passage=j.repeated[0],args={current,journal:j,passage,now};
 assert.equal(review.beginJournalReplay(device([...rows,attempt('new')]),args),null);
 assert.equal(review.beginJournalReplay(device(rows.slice(1)),args),null);
 assert.equal(review.beginJournalReplay(device(rows),{...args,current:{surah,counts:[5,2,4,5]}}),null);
 assert.equal(review.beginJournalReplay(device(rows),{...args,now:at(1)}),null);
 assert.equal(review.beginJournalReplay(device(rows),{...args,passage:{...passage,to:3}}),null);
 assert.deepEqual(review.beginJournalReplay({getItem(){throw Error('blocked');}},args),{unavailable:true});
});
test('the replay comparison separates retained baseline from new matching attempts and excludes historical imports, duplicates and incompatible prompts',()=>{
 const opts={from:2,to:3,mode:'exam',cueAyah:1},rows=[...replayRows({...opts,error:'wrong_word'}),attempt('unrelated-existing',{...opts,cueAyah:null,endedAt:at(-1)})],prepared=beginReplay(rows);
 const newer=[
  attempt('old1',{...opts,endedAt:now+500}), // existing id cannot count as new
  attempt('imported-old',{...opts,endedAt:at(-3)}),
  attempt('unrelated-existing',{...opts,endedAt:at(-1)}), // prior different prompt cannot join baseline
  attempt('no-cue',{...opts,cueAyah:null,endedAt:now+500}),
  attempt('other-range',{...opts,to:2,endedAt:now+600}),
  attempt('old-start',{...opts,endedAt:now+10}), // duration begins before preparation
  attempt('new-good',{...opts,duration:100,endedAt:now+700}),
  attempt('new-flag',{...opts,duration:100,error:'omitted_word',endedAt:now+800})
 ];
 const report=after(prepared,[...rows,...newer]);
 assert.deepEqual(report.baseline,activity(1,1,0,0,0,0,1));
 assert.deepEqual(report.activity,activity(2,2,1,0,0,0,1));
 assert.equal(report.outcome,'covered');assert.equal(report.advice,'repeat');
 assert.equal(report.sameSignal,0,'journal does not imply the same word or error type');
});
test('baseline is recalculated from retained records and disappears after removal or incompatible reference rather than retaining stale success',()=>{
 const rows=replayRows({error:'wrong_word'}),prepared=beginReplay(rows);
 const disputed={...rows[0],errors:rows[0].errors.map(e=>({...e,disputed:true}))};
 assert.equal(after(prepared,[...rows,disputed]).baseline.flaggedAttempts,1);
 assert.deepEqual(after(prepared,[]).baseline,activity(0,0,0,0,0,0,0));
 assert.equal(after(prepared,rows,{current:{surah,counts:[5,2,4,5]}}),null);
 assert.deepEqual(readTargetedPracticeFollowup({getItem(){throw Error('blocked');}},prepared,{current,now:now+1000}),{unavailable:true});
});
test('journal replay text distinguishes the prior window and the new exercise in every locale',()=>{
 for(const lang of ['fr','en','tr','de','ar'])for(const key of ['replayAction','replayTitle','replayBefore','replayLimit']){
  const label=planner.hafizJournalText(lang,key,{attempts:2,successes:1});
  assert.ok(label.length>0&&!label.includes('{'),lang+': '+key);
 }
});
