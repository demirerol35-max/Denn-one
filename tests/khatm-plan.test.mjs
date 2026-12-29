import test from 'node:test';
import assert from 'node:assert/strict';
import {khatmDuration,khatmForecast} from '../quran-reader.mjs';
test('Khatm uses inclusive calendar days across leap dates and DST',()=>{
 assert.equal(khatmDuration('2028-02-28','2028-03-01'),3);
 assert.equal(khatmDuration('2026-03-28','2026-03-30'),3);
 assert.equal(khatmDuration('2026-02-30','2026-03-01'),null);
 assert.equal(khatmDuration('2026-01-02','2026-01-01'),null);
 assert.equal(khatmDuration('2026-01-01','2027-01-02'),null);
});
test('Khatm suggests only unconfirmed pages and adjusts remaining pace',()=>{
 const cfg={start:'2026-12-01',duration:10,today:'2026-12-01',pages:[1,3,604,1,0,605]};
 const plan=khatmForecast(cfg);
 assert.equal(plan.remaining,601);assert.equal(plan.perDay,61);assert.deepEqual(plan.next,[{from:2,to:2},{from:4,to:63}]);
 assert.equal(khatmForecast({...cfg,today:'2026-12-06'}).perDay,121);
 const overdue=khatmForecast({...cfg,today:'2026-12-11'});
 assert.equal(overdue.overdue,true);assert.equal(overdue.perDay,null);assert.deepEqual(overdue.next,[]);
 const completed=khatmForecast({...cfg,today:'2026-12-11',pages:Array.from({length:604},(_,i)=>i+1)});
 assert.equal(completed.complete,true);assert.equal(completed.overdue,false);assert.equal(completed.perDay,0);
});

test('Khatm daily quota stops moving after confirmations, without changing the overall pace',()=>{
 const today='2026-12-18',cfg={start:today,today,duration:3};
 const pages=Array.from({length:599},(_,i)=>i+1),baseline={start:today,day:today,duration:3,pages};
 const plan=khatmForecast({...cfg,pages:[...pages,601,601],baseline});
 assert.equal(plan.dailyTarget,2);assert.equal(plan.doneToday,1);
 assert.deepEqual(plan.next,[{from:600,to:600}]);
 const done=khatmForecast({...cfg,pages:[...pages,601,604],baseline});
 assert.equal(done.remaining,3);assert.equal(done.perDay,1);
 assert.equal(done.doneToday,2);assert.deepEqual(done.next,[]);assert.equal(done.complete,false);
 const tomorrow=khatmForecast({...cfg,today:'2026-12-19',pages:[...pages,601,604],baseline});
 assert.equal(tomorrow.doneToday,0);assert.equal(tomorrow.dailyTarget,2);
 assert.deepEqual(tomorrow.next,[{from:600,to:600},{from:602,to:602}]);
 for(const bad of [{...baseline,duration:5},{...baseline,pages:[604]},{...baseline,pages:[1,1]},{...baseline,pages:null}]){
  assert.equal(khatmForecast({...cfg,pages,baseline:bad}).doneToday,0);
 }
});

test('Khatm confirmations preserve the distinction between absent, valid and unavailable snapshots',async()=>{
 const {readKhatmPages}=await import('../khatm-progress.mjs');
 const key='deen-quran-plan-pages',pending='deen-quran-khatm-pending';
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem(){throw Error('read only');}};
 assert.deepEqual(readKhatmPages(storage),[]);
 values.set(key,'[604,2,2,0,"1",605]');
 assert.deepEqual(readKhatmPages(storage),[604,2]);
 for(const malformed of ['{','null','false','1','{}','']){
  values.set(key,malformed);assert.equal(readKhatmPages(storage),null);
 }
 values.set(key,'[1,2]');
 values.set(pending,'');
 assert.equal(readKhatmPages(storage),null);
 values.set(pending,'{"history":[],"pages":[],"start":"2026-12-29"}');
 assert.equal(readKhatmPages(storage),null);
 values.delete(pending);
 assert.deepEqual(readKhatmPages(storage),[1,2]);
 assert.equal(readKhatmPages({getItem(){throw Error('blocked');}}),null);
});

const archiveHistory='deen-quran-khatm-history',archivePages='deen-quran-plan-pages',archiveStart='deen-quran-plan-start',archivePending='deen-quran-khatm-pending',archiveDay='deen-khatm-day-v1';
const completePages=JSON.stringify(Array.from({length:604},(_,i)=>i+1));
const oldArchive=[{completed:'2026-01-31',started:'2026-01-01'}];
function archiveStorage(initial={}){
 const values=new Map(Object.entries(initial));let failAt=Infinity,operations=0;
 const attempt=()=>{if(++operations===failAt)throw Error('simulated storage interruption');};
 return {values,getItem:k=>values.get(k)??null,setItem(k,v){attempt();values.set(k,String(v));},removeItem(k){attempt();values.delete(k);},
  failOn(n){failAt=n;operations=0;}};
}
test('Khatm history is unavailable, not empty, when the stored archive is malformed',async()=>{
 const {readKhatmHistory}=await import('../khatm-progress.mjs');
 const s=archiveStorage();
 assert.deepEqual(readKhatmHistory(s),[]);
 for(const raw of ['{','null','{}','[null]','[{"completed":"2026-02-30"}]']){
  s.values.set(archiveHistory,raw);const before=[...s.values];assert.equal(readKhatmHistory(s),null);assert.deepEqual([...s.values],before);
 }
 s.values.set(archiveHistory,JSON.stringify(oldArchive));assert.deepEqual(readKhatmHistory(s),oldArchive);
});
test('Khatm recovery rejects a stale pending archive without erasing partially read pages',async()=>{
 const {recoverKhatmRestart}=await import('../khatm-progress.mjs');
 const pending=JSON.stringify({history:oldArchive,pages:[],start:'2026-02-01'});
 const s=archiveStorage({[archivePages]:'[1,2]',[archivePending]:pending,[archiveStart]:'2026-02-01',[archiveHistory]:JSON.stringify(oldArchive)});
 const before=[...s.values];assert.throws(()=>recoverKhatmRestart(s));assert.deepEqual([...s.values],before);
});

test('Khatm archive requires a current complete consent snapshot and a readable history',async()=>{
 const {khatmArchiveCandidate,restartKhatm,readKhatmHistory}=await import('../khatm-progress.mjs');
 const day='2026-12-29',initial={[archiveHistory]:JSON.stringify(oldArchive),[archivePages]:completePages,[archiveStart]:'2026-12-01',[archiveDay]:'{"saved":true}'};
 for(const [key,value] of [[archiveHistory,'{broken'],[archivePages,'[1]'],[archiveStart,'2026-02-30'],[archiveDay,'{"changed":true}'],['deen-quran-reading-plan','60'],[archivePending,'{broken']]){
  const s=archiveStorage(initial),candidate=khatmArchiveCandidate(s);
  assert.ok(candidate);
  s.values.set(key,value);const before=[...s.values];
  assert.throws(()=>restartKhatm(s,candidate,day));assert.deepEqual([...s.values],before);
 }
 const s=archiveStorage({...initial,[archiveHistory]:'[null]'});
 assert.equal(khatmArchiveCandidate(s),null);assert.equal(readKhatmHistory(s),null);
 const valid=archiveStorage(initial);
 assert.throws(()=>restartKhatm(valid,khatmArchiveCandidate(valid),'2026-02-30'));
 assert.deepEqual([...valid.values],Object.entries(initial));
});
test('Khatm archive interruption at each storage write can recover exactly once',async()=>{
 const {khatmArchiveCandidate,restartKhatm,recoverKhatmRestart,readKhatmHistory,readKhatmPages}=await import('../khatm-progress.mjs');
 const day='2026-12-29',start='2026-12-01',initial={[archiveHistory]:JSON.stringify(oldArchive),[archivePages]:completePages,[archiveStart]:start,[archiveDay]:'{"saved":true}','deen-quran-reading-plan':'30'};
 for(let failAt=1;failAt<=6;failAt++){
  const s=archiveStorage(initial),candidate=khatmArchiveCandidate(s);
  s.failOn(failAt);
  assert.throws(()=>restartKhatm(s,candidate,day),'interruption '+failAt);
  s.failOn(Infinity);
  if(failAt===1){
   assert.deepEqual([...s.values],Object.entries(initial));
   assert.equal(recoverKhatmRestart(s),false);
   restartKhatm(s,candidate,day);
  }else{
   assert.equal(readKhatmPages(s),null);assert.equal(readKhatmHistory(s),null);
   assert.ok(s.getItem(archivePending));
   assert.equal(recoverKhatmRestart(s),true);
  }
  assert.equal(recoverKhatmRestart(s),false);
  assert.deepEqual(readKhatmHistory(s),[...oldArchive,{completed:day,started:start}]);
  assert.deepEqual(readKhatmPages(s),[]);
  assert.equal(s.getItem(archiveDay),null);assert.equal(s.getItem(archiveStart),day);assert.equal(s.getItem('deen-quran-reading-plan'),'30');
  assert.equal(s.getItem(archivePending),null);
  assert.equal(khatmArchiveCandidate(s),null);
 }
});
test('Khatm pending journal rejects changed data or tampering without any further writes',async()=>{
 const {khatmArchiveCandidate,restartKhatm,recoverKhatmRestart}=await import('../khatm-progress.mjs');
 const initial={[archiveHistory]:JSON.stringify(oldArchive),[archivePages]:completePages,[archiveStart]:'2026-12-01',[archiveDay]:'{}'};
 for(const change of [
  s=>s.values.set(archivePages,'[1,2]'),
  s=>s.values.set(archiveHistory,'[]'),
  s=>s.values.set(archiveStart,'2026-12-15'),
  s=>s.values.set(archiveDay,'{"new":true}'),
  s=>s.values.set('deen-quran-reading-plan','7'),
  s=>{const v=JSON.parse(s.getItem(archivePending));v.history[0].completed='2026-02-01';s.values.set(archivePending,JSON.stringify(v));},
  s=>{const v=JSON.parse(s.getItem(archivePending));v.version=3;s.values.set(archivePending,JSON.stringify(v));},
  s=>s.values.set(archivePending,'')
 ]){
  const s=archiveStorage(initial);s.failOn(2);
  assert.throws(()=>restartKhatm(s,khatmArchiveCandidate(s),'2026-12-29'));
  s.failOn(Infinity);change(s);const before=[...s.values];
  assert.throws(()=>recoverKhatmRestart(s));assert.deepEqual([...s.values],before);
 }
});
test('legacy Khatm archive recovers across all valid write stages without discarding history',async()=>{
 const {recoverKhatmRestart,readKhatmHistory}=await import('../khatm-progress.mjs');
 const start='2026-12-01',day='2026-12-29',history=[...oldArchive,{completed:day,started:start}];
 const pending=JSON.stringify({history,pages:[],start:day});
 for(const stage of [0,1,2,3,4]){
  const s=archiveStorage({[archiveHistory]:JSON.stringify(stage===0?oldArchive:history),[archivePages]:stage<2?completePages:'[]',[archiveStart]:stage<3?start:day,[archivePending]:pending,...(stage<4?{[archiveDay]:'{}'}:{})});
  assert.equal(recoverKhatmRestart(s),true);assert.equal(recoverKhatmRestart(s),false);
  assert.deepEqual(readKhatmHistory(s),history);assert.equal(s.getItem(archivePages),'[]');assert.equal(s.getItem(archiveStart),day);
 }
 const archivedFirst=archiveStorage({[archiveHistory]:JSON.stringify(oldArchive),[archivePages]:completePages,[archivePending]:JSON.stringify({history:oldArchive,pages:[],start:'2026-02-01'})});
 assert.equal(recoverKhatmRestart(archivedFirst),true);assert.deepEqual(readKhatmHistory(archivedFirst),oldArchive);
 for(const v of [{history:[],pages:[],start:day},{history:[{completed:'2026-02-30'}],pages:[],start:day},{history,pages:[],start:'invalid'},{history:[{completed:day,started:start}],pages:[],start:day}]){
  const s=archiveStorage({[archiveHistory]:JSON.stringify(oldArchive),[archivePages]:completePages,[archiveStart]:start,[archivePending]:JSON.stringify(v)});
  const before=[...s.values];assert.throws(()=>recoverKhatmRestart(s));assert.deepEqual([...s.values],before);
 }
});

test('Khatm archive preserves the existing 366-entry bound and all retained records',async()=>{
 const {khatmArchiveCandidate,restartKhatm,readKhatmHistory}=await import('../khatm-progress.mjs');
 const history=Array.from({length:366},(_,i)=>({completed:new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10)}));
 const s=archiveStorage({[archivePages]:completePages,[archiveHistory]:JSON.stringify(history)});
 restartKhatm(s,khatmArchiveCandidate(s),'2026-12-29');
 assert.deepEqual(readKhatmHistory(s),[...history.slice(1),{completed:'2026-12-29',started:null}]);
});

test('Khatm archive consultation retains exact stored dates, order and distinct same-day entries',async()=>{
 const {khatmArchiveHistoryPage}=await import('../khatm-progress.mjs');
 const history=[{completed:'2026-03-29',started:'2026-03-01'},
  {completed:'2026-02-01'}, // device clock or restored order need not match date order
  {completed:'2026-02-01',started:null},{completed:'2026-02-01',started:'2026-01-30'}];
 const before=JSON.stringify(history);
 assert.deepEqual(khatmArchiveHistoryPage(history,3),{total:4,remaining:1,entries:[
  {archived:'2026-02-01',planStart:'2026-01-30'},{archived:'2026-02-01',planStart:null},{archived:'2026-02-01',planStart:null}
 ]});
 assert.deepEqual(khatmArchiveHistoryPage(history,4).entries.at(-1),{archived:'2026-03-29',planStart:'2026-03-01'});
 assert.equal(JSON.stringify(history),before);
});
test('Khatm archive consultation exposes no rows for an unavailable journal and bounds the visible prefix',async()=>{
 const {khatmArchiveHistoryPage,readKhatmHistory}=await import('../khatm-progress.mjs');
 const history=Array.from({length:366},(_,i)=>({completed:new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10)}));
 const s=archiveStorage({[archiveHistory]:JSON.stringify(history)});
 assert.deepEqual(khatmArchiveHistoryPage([]),{total:0,remaining:0,entries:[]});
 assert.equal(khatmArchiveHistoryPage(readKhatmHistory(s)).entries.length,10);
 assert.equal(khatmArchiveHistoryPage(readKhatmHistory(s),20).remaining,346);
 assert.equal(khatmArchiveHistoryPage(readKhatmHistory(s),Infinity).entries.length,10);
 assert.equal(khatmArchiveHistoryPage(readKhatmHistory(s),10000).entries.length,366);
 assert.equal(khatmArchiveHistoryPage([{completed:'2026-02-30'}]),null);
 s.values.set(archivePending,'{broken');
 const before=[...s.values];assert.equal(khatmArchiveHistoryPage(readKhatmHistory(s)),null);assert.deepEqual([...s.values],before);
});
