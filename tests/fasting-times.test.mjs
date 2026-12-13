import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fastingTimetable,followingDay} from '../fasting-times.mjs';
const day={date:'2026-12-13',timezone:'Europe/Paris',timings:{Fajr:'06:00',Maghrib:'17:00'}};
const at=s=>Date.parse('2026-12-13T'+s+'Z');
test('fasting countdown transitions exactly at local Fajr and Maghrib',()=>{
 const before=fastingTimetable(day,null,at('04:59:59'));
 assert.equal(before.next.kind,'suhoor');assert.equal(before.next.at,at('05:00:00'));
 const during=fastingTimetable(day,null,at('05:00:00'));
 assert.equal(during.next.kind,'iftar');assert.equal(during.next.at,at('16:00:00'));
 assert.equal(fastingTimetable(day,null,at('16:00:00')).next,null);
});
test('after Maghrib use only verified tomorrow Fajr in the same timezone',()=>{
 const tomorrow={date:'2026-12-14',timezone:'Europe/Paris',time:'06:02'};
 assert.equal(fastingTimetable(day,tomorrow,at('16:00:00')).next.at,Date.parse('2026-12-14T05:02:00Z'));
 assert.equal(fastingTimetable(day,{...tomorrow,timezone:'UTC'},at('16:00:00')).next,null);
 assert.equal(fastingTimetable(day,{...tomorrow,date:'2026-12-15'},at('16:00:00')).next,null);
});
test('reject stale, missing, reversed or malformed times; preserve offline status and DST',()=>{
 assert.equal(fastingTimetable(day,null,Date.parse('2026-12-14T00:00:00Z')),null);
 assert.equal(fastingTimetable({...day,timings:{Fajr:'06:00'}},null,at('10:00:00')),null);
 assert.equal(fastingTimetable({...day,timings:{Fajr:'18:00',Maghrib:'17:00'}},null,at('10:00:00')),null);
 assert.equal(fastingTimetable({...day,timings:{Fajr:'25:00',Maghrib:'17:00'}},null,at('10:00:00')),null);
 const summer=fastingTimetable({...day,date:'2026-07-01',offline:true},null,Date.parse('2026-07-01T04:00:00Z'));
 assert.equal(summer.next.at,Date.parse('2026-07-01T15:00:00Z'));assert.equal(summer.offline,true);
 assert.equal(followingDay('2026-12-31'),'2027-01-01');
});
