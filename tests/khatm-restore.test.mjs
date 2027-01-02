import {test} from 'node:test';
import assert from 'node:assert/strict';
import {KHATM_GOAL_KEY,KHATM_LOG_KEY,KHATM_DAY_KEY,saveKhatmGoal,saveKhatmTarget,confirmKhatmPages,undoKhatmPages,readKhatmProgram} from '../khatm-plan.mjs';
import {collectQuranProgress,restoreQuranProgress} from '../privacy/quran-progress.mjs';
import {khatmArchiveCandidate,restartKhatm} from '../khatm-progress.mjs';

const PAGES='deen-quran-plan-pages',START='deen-quran-plan-start',LENGTH='deen-quran-reading-plan';
const day=n=>new Date(Date.UTC(2027,0,4)+n*86400000).toISOString().slice(0,10);
const upTo=n=>Array.from({length:n},(_,i)=>i+1);
// A device that can be killed: after `killAfter` writes nothing more happens,
// not even a clean-up, exactly as when the system ends the application.
function device(entries=[]){
 const map=new Map(entries);let left=Infinity;
 const write=f=>{if(left<=0)throw Error('application killed');left--;f();};
 return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>write(()=>map.set(k,String(v))),removeItem:k=>write(()=>map.delete(k)),killAfter(n){left=n;},get killed(){return left<=0;}};
}
const view=(s,n=0)=>{const p=readKhatmProgram(s,{today:day(n)});return {pages:JSON.parse(s.getItem(PAGES)??'[]').length,done:p.forecast?.doneToday,target:p.forecast?.dailyTarget,next:p.forecast?.next,undo:p.undo,behind:p.forecast?.behind,missed:p.pace?.missed,week:p.pace?.week,goal:p.goal,end:p.forecast?.target};};
const plan=(duration=30,n=0)=>{const s=device();saveKhatmTarget(s,{today:day(n),duration});return s;};
const read=(s,from,to,n=0,when=n)=>confirmKhatmPages(s,{from,to,today:day(n),day:day(when)});
// What an r90 backup holds: no programme settings and no dated record.
const r90=(count,extra={})=>({reading:{[PAGES]:JSON.stringify(upTo(count)),...extra}});
const r91Log=(...entries)=>JSON.stringify({version:1,since:entries[0][0],entries});

test('defect 1: an r90 backup restored over today’s reading never lets the old record undo its pages',()=>{
 const s=plan();read(s,1,10);restoreQuranProgress(s,r90(100));
 const v=view(s);assert.equal(v.pages,100);assert.equal(v.undo,null);assert.equal(v.week,0,'the replaced record no longer applies');
});
test('defect 1b: pages brought by a backup are not counted as read today',()=>{
 const s=plan();read(s,1,10);restoreQuranProgress(s,r90(100,{[START]:day(0),[LENGTH]:'30'}));
 const v=view(s);assert.equal(v.done,0);assert.equal(v.target,Math.ceil(504/30));assert.equal(v.behind,0);
});
test('defect 2: today’s share survives a backup restored on an empty device',()=>{
 const s=plan();read(s,1,10);const before=view(s);assert.deepEqual([before.done,before.target,before.next],[10,21,[{from:11,to:21}]]);
 const t=device();restoreQuranProgress(t,collectQuranProgress(s));assert.deepEqual(view(t),before);
 read(t,11,12);assert.deepEqual([view(t).done,view(t).target],[12,21]);
});
test('an abrupt close at any write leaves the whole change or none of it',()=>{
 const changes={
  'first confirmation':[()=>plan(),s=>read(s,1,4)],
  'second day':[()=>{const s=plan();read(s,1,10);return s;},s=>read(s,11,14,1),1],
  'read yesterday':[()=>{const s=plan();read(s,1,10);read(s,11,14,1);return s;},s=>read(s,15,20,1,0),1],
  'undo':[()=>{const s=plan();read(s,1,10);read(s,11,14,1);return s;},s=>undoKhatmPages(s,{today:day(1),expected:readKhatmProgram(s,{today:day(1)}).undo}),1],
  'new date':[()=>{const s=plan();saveKhatmGoal(s,{mode:'pace'});read(s,1,10);return s;},s=>saveKhatmTarget(s,{today:day(2),duration:9}),2],
  'r90 backup':[()=>{const s=plan();read(s,1,10);return s;},s=>restoreQuranProgress(s,r90(100,{[START]:day(-3),[LENGTH]:'60'}))],
  'recent backup':[()=>{const s=plan();read(s,1,10);return s;},s=>{const t=plan(12);read(t,5,30);saveKhatmGoal(t,{max:40});restoreQuranProgress(s,collectQuranProgress(t));}]
 };
 for(const [name,[make,change,n=0]] of Object.entries(changes)){
  const origin=make(),before=view(origin,n),finished=device(origin.map);change(finished);const after=view(finished,n);assert.notDeepEqual(before,after,name);
  let complete=false;
  for(let k=0;k<40&&!complete;k++){
   const s=device(origin.map);s.killAfter(k);try{change(s);}catch{}complete=!s.killed;
   const seen=view(device(s.map),n);
   assert.ok([before,after].some(v=>JSON.stringify(v)===JSON.stringify(seen)),name+', closed after write '+k+': '+JSON.stringify(seen));
  }
  assert.ok(complete,name);
 }
});
test('the 20 % ceiling is never exceeded by rounding, even at one page a day',()=>{
 for(const pages of [1,2,3,4,5,8,10,15]){
  const s=plan(30);saveKhatmGoal(s,{auto:true});for(let n=0;n<4;n++)read(s,n*pages+1,(n+1)*pages,n);
  const p=readKhatmProgram(s,{today:day(4)}),share=p.forecast.dailyTarget;
  assert.equal(p.pace.whenReading,pages);assert.ok(share>=pages&&share<=pages*1.2+1e-9,pages+' → '+share);
 }
});
