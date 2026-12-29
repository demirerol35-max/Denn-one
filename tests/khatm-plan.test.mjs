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
