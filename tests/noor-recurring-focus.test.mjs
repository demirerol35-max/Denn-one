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
