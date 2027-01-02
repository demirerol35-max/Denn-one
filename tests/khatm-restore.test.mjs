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
 const v=view(s);assert.equal(v.done,0);assert.equal(v.target,Math.ceil(504/30));assert.ok(!v.behind);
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

test('a restored identical reading keeps its record, and an r91 backup keeps today’s share too',()=>{
 const s=plan();read(s,1,10);const before=view(s);restoreQuranProgress(s,r90(10,{[START]:day(0),[LENGTH]:'30'}));assert.deepEqual(view(s),before);
 const old={reading:{[PAGES]:JSON.stringify(upTo(10)),[START]:day(0),[LENGTH]:'30',[KHATM_LOG_KEY]:r91Log([day(0),1,10])}};
 for(const t of [device(),(()=>{const x=plan(7);read(x,200,260);return x;})()]){restoreQuranProgress(t,old);assert.deepEqual(view(t),before);}
});
test('a device already damaged by r91 is not offered a false undo',()=>{
 const s=device([[PAGES,JSON.stringify(upTo(100))],[START,day(0)],[LENGTH,'30'],[KHATM_LOG_KEY,r91Log([day(0),1,10])]]);
 let v=view(s);assert.equal(v.undo,null);assert.equal(v.done,0);
 read(s,101,103);v=view(s);assert.deepEqual([v.undo.from,v.undo.count,v.done],[101,3,3]);
 undoKhatmPages(s,{today:day(0),expected:v.undo});v=view(s);assert.deepEqual([v.pages,v.undo,v.done],[100,null,0]);
});
test('a damaged record in a backup is dropped together with the record it cannot replace',()=>{
 const s=plan();read(s,1,10);restoreQuranProgress(s,r90(50,{[KHATM_LOG_KEY]:'{broken'}));
 assert.equal(s.getItem(KHATM_LOG_KEY),null);assert.equal(s.getItem(KHATM_DAY_KEY),null);assert.equal(view(s).undo,null);
});
test('a new Khatm never inherits today’s count or undo, and a backup of it restores the same view',()=>{
 const s=plan(7);for(let n=0;n<7;n++)read(s,n*87+1,Math.min(604,(n+1)*87),n);
 restartKhatm(s,khatmArchiveCandidate(s),day(6));let v=view(s,6);assert.deepEqual([v.pages,v.done,v.undo,v.behind],[0,0,null,0]);
 read(s,1,5,6);v=view(s,6);assert.deepEqual([v.done,v.undo.count],[5,5]);assert.ok(v.week>500,'the real pace is kept');
 const t=device();restoreQuranProgress(t,collectQuranProgress(s));assert.deepEqual(view(t,6),v);
 undoKhatmPages(t,{today:day(6),expected:v.undo});assert.deepEqual([view(t,6).pages,view(t,6).undo],[0,null]);
});
test('a changed date restarts today’s count, also after a restore',()=>{
 const s=plan();read(s,1,10);saveKhatmTarget(s,{today:day(0),duration:20});read(s,11,13);
 const v=view(s);assert.equal(v.done,3);const t=device();restoreQuranProgress(t,collectQuranProgress(s));assert.deepEqual(view(t),v);
});
test('pages counted today by r90 are kept when the record starts',()=>{
 const s=device([[PAGES,JSON.stringify(upTo(46))],[START,day(-5)],[LENGTH,'30'],[KHATM_DAY_KEY,JSON.stringify({start:day(-5),duration:30,day:day(0),pages:upTo(40)})]]);
 const target=view(s).target;read(s,47,48);const v=view(s);assert.deepEqual([v.done,v.target,v.undo.count],[8,target,2]);
 const t=device();restoreQuranProgress(t,collectQuranProgress(s));assert.deepEqual([view(t).done,view(t).target],[8,target]);
});
test('an unfinished write is completed before any use, and never overwrites newer data',()=>{
 const origin=plan();read(origin,1,10);
 const stopped=()=>{const s=device(origin.map);s.killAfter(2);assert.throws(()=>read(s,11,12,1));assert.ok(s.getItem('deen-khatm-write-v1'));return device(s.map);};
 let s=stopped();assert.equal(JSON.parse(collectQuranProgress(s).reading[PAGES]).length,12);assert.equal(s.getItem('deen-khatm-write-v1'),null);
 s=stopped();restoreQuranProgress(s,r90(300));assert.deepEqual([view(s,1).pages,view(s,1).undo],[300,null]);
 s=stopped();saveKhatmGoal(s,{max:9});assert.deepEqual([view(s,1).pages,view(s,1).goal.max],[12,9]);
 s=stopped();s.map.set(PAGES,'[7,8]');assert.deepEqual([view(s,1).pages,view(s,1).undo],[2,null]);
 s=stopped();s.killAfter(0);assert.equal(readKhatmProgram(s,{today:day(1)}).unavailable,true,'no guess while the storage refuses to finish');
 for(const bad of ['','{}','null','{"version":1,"changes":[["deen-recitation-history-v1","none","x"]]}']){s=device(origin.map);s.map.set('deen-khatm-write-v1',bad);assert.equal(view(s).pages,10);assert.equal(s.getItem('deen-recitation-history-v1'),null);assert.equal(s.getItem('deen-khatm-write-v1'),null);}
});
test('random restores between devices always give the view of the saved device',()=>{
 let seed=11;const rnd=n=>(seed=(seed*48271)%2147483647)%n;
 const life=days=>{const s=plan(20+rnd(60));if(rnd(2))saveKhatmGoal(s,{catchUp:'fast',auto:!rnd(2)});
  for(let n=0;n<=days;n++)for(let i=rnd(3);i>0;i--){const from=1+rnd(600);if(rnd(5))read(s,from,Math.min(604,from+rnd(20)),n,n-(n&&!rnd(4)?1:0));else{const u=view(s,n).undo;if(u)undoKhatmPages(s,{today:day(n),expected:u});else saveKhatmTarget(s,{today:day(n),duration:30+rnd(50)});}}
  return s;};
 for(let run=0;run<80;run++){
  const n=rnd(12),a=life(n),b=life(n);if(a.getItem(PAGES)===null)read(a,1,3,n);const before=view(a,n);saveKhatmGoal(a,{});saveKhatmGoal(b,{});
  restoreQuranProgress(b,collectQuranProgress(a));assert.deepEqual(view(b,n),before);
  const bare=rnd(604);restoreQuranProgress(b,r90(bare));const v=view(b,n);assert.equal(v.pages,bare);if(JSON.stringify(upTo(bare))!==a.getItem(PAGES))assert.deepEqual([v.undo,v.done],[null,0]);
 }
});
test('a backup without any page never erases the pages of the device, and their record still applies',()=>{
 const s=plan();read(s,1,10);restoreQuranProgress(s,{reading:{[START]:day(-2),[LENGTH]:'40'}});
 const v=view(s);assert.deepEqual([v.pages,v.done,v.undo.count,v.target],[10,10,10,Math.ceil(604/38)]);
});
const HISTORY='deen-quran-khatm-history';
const cycles=[{completed:day(-40),started:day(-70)}];
// Same pages, but not the same Khatm: the record of this device is not theirs.
const otherCycle={
 'start and archives':{[START]:day(-9),[LENGTH]:'30',[HISTORY]:JSON.stringify(cycles)},
 'start only':{[START]:day(-9),[LENGTH]:'30'},
 'archives only':{[START]:day(0),[LENGTH]:'30',[HISTORY]:JSON.stringify(cycles)},
 'length only':{[START]:day(0),[LENGTH]:'60'},
 'no programme at all':{}
};
for(const [name,cycle] of Object.entries(otherCycle))for(const [kind,log] of [['absent',{}],['damaged',{[KHATM_LOG_KEY]:'{broken'}]])
 test('the same pages from another Khatm ('+name+', record '+kind+') cannot be undone by the local record',()=>{
  const s=plan();read(s,1,10);restoreQuranProgress(s,r90(10,{...cycle,...log}));const v=view(s);
  assert.deepEqual([v.pages,v.undo,v.done],[10,null,0]);assert.ok(!v.behind);assert.equal(v.week,0);
  for(const k of [KHATM_LOG_KEY,KHATM_DAY_KEY])assert.equal(s.getItem(k),null);
  assert.throws(()=>undoKhatmPages(s,{today:day(0),expected:{day:day(0),count:10,from:1,to:10}}));
  read(s,11,12);assert.deepEqual([view(s).undo.count,view(s).done],[2,2]);
 });
test('archives of this device that the backup does not know also mean another Khatm',()=>{
 const s=plan();s.setItem(HISTORY,JSON.stringify(cycles));read(s,1,10);restoreQuranProgress(s,r90(10,{[START]:day(0),[LENGTH]:'30'}));
 assert.deepEqual([view(s).pages,view(s).undo,view(s).done],[10,null,0]);assert.equal(s.getItem(HISTORY),JSON.stringify(cycles));
});
test('a damaged record never destroys the valid local one when the whole Khatm is identical',()=>{
 for(const bad of ['{broken','','null','{"version":2,"since":"2027-01-04","entries":[]}','{"version":9}']){
  const s=plan();s.setItem(HISTORY,JSON.stringify(cycles));read(s,1,10);const before=view(s),backup=collectQuranProgress(s);
  backup.reading[KHATM_LOG_KEY]=bad;restoreQuranProgress(s,backup);assert.deepEqual(view(s),before);
  const t=device();restoreQuranProgress(t,backup);assert.deepEqual([view(t).pages,view(t).undo,view(t).done],[10,null,0]);
 }
});
