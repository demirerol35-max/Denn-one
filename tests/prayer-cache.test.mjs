import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prayerCacheKey,validPrayerDay,mergePrayerCalendar,readPrayerDay,savePrayerCalendar} from '../prayer-cache.mjs';
const day=date=>({date,timezone:'Europe/Paris',timings:{Fajr:'06:00',Sunrise:'07:30',Dhuhr:'12:00',Asr:'15:00',Maghrib:'17:00',Isha:'18:30'}});
test('cache separates location and calculation method',()=>{
 const key=prayerCacheKey('timingsByCity',{city:'Mulhouse',method:2});
 assert.equal(key,prayerCacheKey('timingsByCity',{method:2,city:'Mulhouse'}));
 assert.notEqual(key,prayerCacheKey('timingsByCity',{city:'Mulhouse',method:3}));
 assert.notEqual(key,prayerCacheKey('timings',{latitude:47,longitude:7}));
});
test('rejects invalid dates, timezones and prayer times',()=>{
 assert.ok(validPrayerDay(day('2026-12-02')));
 assert.equal(validPrayerDay(day('2026-02-30')),false);
 assert.equal(validPrayerDay({...day('2026-12-02'),timezone:'Invalid/Zone'}),false);
 const invalid=day('2026-12-02');invalid.timings.Fajr='25:00';
 assert.equal(validPrayerDay(invalid),false);
});
test('retains exactly thirty calendar days across year boundary',()=>{
 const days=Array.from({length:35},(_,i)=>day(new Date(Date.UTC(2026,11,1+i)).toISOString().slice(0,10)));
 const result=mergePrayerCalendar([],days,'2026-12-02');
 assert.equal(result.length,30);
 assert.equal(result[0].date,'2026-12-02');
 assert.equal(result.at(-1).date,'2026-12-31');
});
test('storage reads exact day and handles malformed data',()=>{
 const map=new Map();const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 assert.ok(savePrayerCalendar(storage,'a',[day('2026-12-02')],'2026-12-02'));
 assert.deepEqual(readPrayerDay(storage,'a','2026-12-02'),day('2026-12-02'));
 assert.equal(readPrayerDay(storage,'a','2026-12-03'),null);
 map.set('a','{');assert.equal(readPrayerDay(storage,'a','2026-12-02'),null);
});
