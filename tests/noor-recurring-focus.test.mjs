import test from 'node:test';
import assert from 'node:assert/strict';
import {readNoorCoach,recitationCoach,HISTORY_KEY} from '../recitation-core.mjs';

const opts={surah:112,counts:[4,2,4,5],now:1700000000000};
function attempt(n,flags,ayah=1){
 const total=opts.counts[ayah-1],startedAt=opts.now-100000+n*2000;
 return {id:'attempt-'+n,surah:112,from:ayah,to:ayah,mode:'memorization',reason:'completed',
  total,complete:true,recognized:total,score:flags.length?60:100,hints:0,startedAt,endedAt:startedAt+1000,durationMs:1000,
  errors:flags.map(([errorClass,word,state='confirmed',extra={}],i)=>({id:'f'+i,errorClass,state,...extra,location:{surah:112,ayah,word}}))};
}
function advice(sessions){
 const data=JSON.stringify({version:1,sessions});
 return readNoorCoach({getItem:key=>key===HISTORY_KEY?data:null},opts);
}
const repeated=['omitted_word',2];
const history=[attempt(1,[repeated]),attempt(2,[repeated]),... [1,3,4].map((w,i)=>attempt(3+i,[['wrong_word',w]]))];

test('the point that makes a verse recur also drives its preview and coaching method',()=>{
 const expected={difficulty:{surah:112,ayah:1,errorClass:'omitted_word',sessions:2},word:2,count:2};
 for(const sessions of [history,[...history].reverse()]){
  const report=advice(sessions);
  assert.deepEqual(report.priorities[0],expected);
  assert.deepEqual(report.difficulty,expected.difficulty);
  assert.deepEqual(recitationCoach(sessions,opts),expected.difficulty);
 }
});
test('duplicates, resolved and disputed flags do not manufacture a recurring difficulty',()=>{
 const sessions=[attempt(1,[repeated,repeated]),attempt(2,[['omitted_word',2,'resolved']]),
  attempt(3,[['omitted_word',2,'confirmed',{disputed:true}]]),attempt(4,[['wrong_word',1]]),attempt(5,[['wrong_word',3]])];
 const item=advice(sessions).priorities[0];
 assert.equal(item.count,1);assert.equal(item.difficulty.sessions,2);assert.equal(item.word,3);
});
test('a clean targeted retry retires the old focus without clearing another verse',()=>{
 const sessions=[...history,attempt(6,[['wrong_word',1]],2),attempt(7,[])];
 assert.deepEqual(advice(sessions).priorities.map(x=>x.difficulty.ayah),[2]);
 const renewed=advice([...sessions,attempt(8,[repeated])]).priorities.find(x=>x.difficulty.ayah===1);
 assert.equal(renewed.count,1);assert.equal(renewed.difficulty.sessions,1);
});
test('a later corrected or disputed flag cannot replace the repeated position',()=>{
 const sessions=[...history,attempt(6,[['wrong_word',4,'confirmed',{disputed:true}]]),
  attempt(7,[['wrong_word',4,'resolved']]),attempt(8,[['wrong_word',4,'uncertain']])];
 assert.deepEqual(advice(sessions).priorities,advice(history).priorities);
 assert.equal(advice([...sessions,sessions[0]]).priorities[0].count,2);
});

for(const kind of ['skipped_passage','added_word']){
 test(kind+' follows the verse across changing anchors and counts each session once',()=>{
  const sessions=[attempt(1,[[kind,1]],2),attempt(2,[[kind,2]],2),
   attempt(3,[['wrong_word',1],['wrong_word',2]],1)];
  const expected={difficulty:{surah:112,ayah:2,errorClass:kind,sessions:2},word:null,count:2};
  for(const rows of [sessions,[...sessions].reverse()]){
   assert.deepEqual(advice(rows).priorities[0],expected);
   assert.deepEqual(recitationCoach(rows,opts),expected.difficulty);
  }
  assert.deepEqual(advice([...sessions,attempt(4,[],2)]).priorities.map(p=>p.difficulty.ayah),[1]);
 });
 test(kind+' does not inflate priority from multiple anchors in one attempt',()=>{
  const rows=[attempt(1,[[kind,1],[kind,2],[kind,3]]),attempt(2,[[kind,4,'resolved']]),
   attempt(3,[[kind,1,'confirmed',{disputed:true}]]),attempt(4,[['wrong_word',1]],2)];
  const priorities=advice(rows).priorities;
  assert.deepEqual(priorities.map(p=>[p.difficulty.ayah,p.count]),[[2,1],[1,1]]);
 });
}
test('distinct word positions and distinct verse-level categories remain separate',()=>{
 const rows=[attempt(1,[['wrong_word',1],['added_word',1]]),attempt(2,[['wrong_word',2],['skipped_passage',1]])];
 const item=advice(rows).priorities[0];
 assert.equal(item.difficulty.errorClass,'wrong_word');assert.equal(item.count,1);assert.equal(item.word,2);
});
test('a stable verse anchor survives, but disagreement within a single session removes precision',()=>{
 const flag=['added_word',2];
 assert.equal(advice([attempt(1,[flag]),attempt(2,[flag])]).priorities[0].word,2);
 const changed=advice([attempt(1,[flag,['added_word',1]])]).priorities[0];
 assert.equal(changed.word,null);assert.equal(changed.count,1);
});

import {classifyAttempt,progression,reviewPlan,spacedVerseReview,setFlagDisputed} from '../recitation-core.mjs';
for(const kind of ['added_word','skipped_passage']){
 test(kind+' moving anchor alone never triggers an immediate Hafiz retry',()=>{
  const row=attempt(1,[[kind,1],[kind,3]]);
  assert.equal(classifyAttempt(row).grade,'hard');
  assert.deepEqual(spacedVerseReview([row],opts),[]);
  assert.equal(reviewPlan([row])[0].points,1);
  assert.equal(progression([row],opts.now).review.length,1);
 });
 test(kind+' moving anchor in a separate attempt counts as recurrence',()=>{
  const first=attempt(1,[[kind,1]]),next=attempt(2,[[kind,4]]);
  const rows=[next,first,next];
  assert.equal(classifyAttempt(next,{prior:[first]}).reason,'repeated-point');
  assert.equal(spacedVerseReview(rows,opts)[0]?.due,true);
  assert.equal(reviewPlan(rows)[0].recurrence,2);
  assert.equal(advice(rows).priorities[0].count,2);
  assert.equal(progression(rows,opts.now).review[0].count,2);
  assert.equal(classifyAttempt(next,{prior:[{...first,endedAt:next.startedAt}]}).grade,'hard');
  assert.equal(classifyAttempt(attempt(3,[[kind,2]]),{prior:[first,attempt(2,[])]}).grade,'hard');
 });
}
test('different words, categories and chapters remain independent review points',()=>{
 for(const flags of [[['wrong_word',1],['wrong_word',2]],[['omitted_word',1],['omitted_word',2]],[['added_word',1],['skipped_passage',1]]]){
  const row=attempt(1,flags);
  assert.equal(classifyAttempt(row).reason,'multiple-points');
  assert.equal(reviewPlan([row])[0].points,2);
 }
 const row=attempt(1,[['added_word',1]]);
 const other={...row,surah:113,id:'other',errors:row.errors.map(e=>({...e,location:{...e.location,surah:113}}))};
 assert.equal(progression([row,other],opts.now).review.length,2);
});
test('a learner dispute remains scoped to the original location even for verse-level scheduling',()=>{
 const row=attempt(1,[['added_word',1],['added_word',3]]);
 let data=JSON.stringify({version:1,sessions:[row]});
 const storage={getItem:()=>data,setItem:(_,v)=>{data=v;}};
 assert.ok(setFlagDisputed(storage,{...row,errorId:'f0'},true));
 const saved=JSON.parse(data).sessions[0];
 assert.equal(saved.errors[0].disputed,true);assert.equal(saved.errors[1].disputed,undefined);
 assert.equal(saved.score,row.score);assert.equal(reviewPlan([saved])[0].points,1);
});
