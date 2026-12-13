import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localDay,shiftDay,normalizeJournal,updateJournal,PRAYERS,JOURNAL_KEY} from '../prayer-journal.mjs';
test('local dates and date shifts use calendar days across month and year boundaries',()=>{
 assert.equal(localDay(new Date(2026,11,13,23,59)),'2026-12-13');
 assert.equal(shiftDay('2027-01-01',-1),'2026-12-31');
 assert.equal(shiftDay('2024-03-01',-1),'2024-02-29');
 assert.equal(shiftDay('2026-02-30',0),'');
});
test('journal accepts only the five prayers and the previous 29 local calendar days',()=>{
 assert.deepEqual(normalizeJournal({'2026-11-13':['fajr'],'2026-11-14':['isha','isha','unknown'],'2026-12-13':['dhuhr','fajr'],'2026-12-14':['asr']},'2026-12-13'),{'2026-11-14':['isha'],'2026-12-13':['fajr','dhuhr']});
 assert.deepEqual(normalizeJournal(null,'2026-12-13'),{});
 assert.equal(PRAYERS.length,5);
 assert.equal(JOURNAL_KEY,'deen-prayer-journal-v1');
});
test('marks are reversible and empty days are removed; invalid or future entries are rejected',()=>{
 const today='2026-12-13';
 const first=updateJournal({},today,today,'isha',true);
 assert.deepEqual(first,{[today]:['isha']});
 assert.deepEqual(updateJournal(first,today,today,'isha',false),{});
 assert.deepEqual(first,{[today]:['isha']});
 assert.throws(()=>updateJournal({},today,'2026-12-14','fajr',true));
 assert.throws(()=>updateJournal({},today,'2026-11-13','fajr',true));
 assert.throws(()=>updateJournal({},today,today,'sunrise',true));
});
