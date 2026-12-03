import test from 'node:test';
import assert from 'node:assert/strict';
import {prayerInstant,nextHomePrayer} from '../home-prayer.mjs';
const zone='Europe/Paris';
test('prayer instants account for summer, winter and DST gaps',()=>{
 assert.equal(prayerInstant('2026-03-29','06:00',zone),Date.parse('2026-03-29T04:00Z'));
 assert.equal(prayerInstant('2026-10-25','06:00',zone),Date.parse('2026-10-25T05:00Z'));
 assert.equal(prayerInstant('2026-03-29','02:30',zone),null);
 assert.equal(prayerInstant('2026-10-25','02:30',zone),Date.parse('2026-10-25T00:30Z'));
 assert.equal(prayerInstant('2026-02-30','06:00',zone),null);
 assert.equal(prayerInstant('2026-12-03','25:00',zone),null);
});
test('prayer name and countdown advance together at the exact boundary',()=>{
 const s={date:'2026-12-03',timezone:zone,timings:{Fajr:'06:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'17:00',Isha:'19:00'}};
 assert.equal(nextHomePrayer(s,null,Date.parse('2026-12-03T10:59:59Z')).key,'Dhuhr');
 assert.equal(nextHomePrayer(s,null,Date.parse('2026-12-03T11:00:00Z')).key,'Asr');
 assert.equal(nextHomePrayer(s,null,Date.parse('2026-12-03T18:00:00Z')),null);
 const t={date:'2026-12-04',timezone:zone,time:'06:01'};
 assert.equal(nextHomePrayer(s,t,Date.parse('2026-12-03T18:00:00Z')).at,Date.parse('2026-12-04T05:01Z'));
 assert.equal(nextHomePrayer(s,t,Date.parse('2026-12-03T23:00:00Z')).tomorrow,false);
 assert.equal(nextHomePrayer(s,{...t,timezone:'Europe/Istanbul'},Date.parse('2026-12-03T18:00Z')),null);
 assert.equal(nextHomePrayer(s,{...t,date:'2026-12-05'},Date.parse('2026-12-03T18:00Z')),null);
 assert.equal(nextHomePrayer(s,t,Date.parse('2026-12-05T00:00Z')),null);
});
