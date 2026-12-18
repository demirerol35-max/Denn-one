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
