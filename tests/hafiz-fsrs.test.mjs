import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FSRS_WEIGHTS,AGAIN,HARD,GOOD,EASY,recallAfter,intervalFor,reviewMemory} from '../hafiz-fsrs.mjs';

const reference=JSON.parse(readFileSync(new URL('./fixtures/fsrs-6-reference.json',import.meta.url)));
const near=(a,b,label)=>assert.ok(Math.abs(a-b)<=1e-5*Math.max(1,Math.abs(b)),`${label}: ${a} / ${b}`);
test('the formulas give the same values as the public ts-fsrs implementation',()=>{
 assert.deepEqual([...FSRS_WEIGHTS],reference.weights);let n=0;
 for(const [c,steps] of reference.cases.entries()){
  let m=null;
  for(const [i,[days,g,recall,stability,difficulty,d90,d95]] of steps.entries()){
   const at=`case ${c} step ${i}`;
   if(m)near(recallAfter(days,m.stability),recall,at+' recall');
   m=reviewMemory(m,days,g);near(m.stability,stability,at+' stability');near(m.difficulty,difficulty,at+' difficulty');
   assert.equal(intervalFor(m.stability,.9),d90,at);assert.equal(intervalFor(m.stability,.95),d95,at);n++;
  }
 }
 assert.equal(n,540);
});
test('a better answer never shortens the next interval and a failure never lengthens it',()=>{
 for(const stability of [.3,2,9,40,300])for(const difficulty of [1,3,5.5,8,10])for(const days of [1,3,15,90,500]){
  const s=[AGAIN,HARD,GOOD,EASY].map(g=>reviewMemory({stability,difficulty},days,g).stability);
  assert.ok(s[0]<=stability);assert.ok(s[1]>=stability);assert.ok(s[1]<=s[2]&&s[2]<=s[3]);
 }
});
test('recall decreases with time, reaches 90 percent at the stability and a higher aim means shorter intervals',()=>{
 assert.equal(recallAfter(0,5),1);near(recallAfter(12,12),.9,'stability');
 let last=1;for(let d=1;d<400;d++){const r=recallAfter(d,20);assert.ok(r<last&&r>0);last=r;}
 for(const s of [1,5,30,200])assert.ok(intervalFor(s,.95)<=intervalFor(s,.9)&&intervalFor(s,.9)<=intervalFor(s,.85));
 assert.equal(intervalFor(500,.9,60),60);assert.equal(intervalFor(.01,.9),1);
});
test('invalid values are refused instead of producing a date',()=>{
 for(const g of [0,5,2.5,'3',null,NaN])assert.equal(reviewMemory(null,0,g),null);
 for(const days of [0,-1,1.5,NaN,Infinity])assert.equal(reviewMemory({stability:3,difficulty:5},days,GOOD),null);
 for(const m of [{},{stability:0,difficulty:5},{stability:3,difficulty:11},{stability:NaN,difficulty:5}])assert.equal(reviewMemory(m,2,GOOD),null);
 assert.equal(recallAfter(-1,3),null);assert.equal(recallAfter(1,0),null);
 for(const r of [0,.5,1,NaN])assert.equal(intervalFor(3,r),null);
});
