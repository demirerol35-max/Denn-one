import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dateInTimezone,offlinePrayerDay} from '../prayer-offline.mjs';
import {prayerCacheKey,savePrayerCalendar} from '../prayer-cache.mjs';
test('local calendar date differs from UTC near midnight',()=>{
 const now=new Date('2026-12-02T23:30:00Z');
 assert.equal(dateInTimezone('Europe/Paris',now),'2026-12-03');
 assert.equal(dateInTimezone('America/New_York',now),'2026-12-02');
});
test('offline lookup never substitutes another city or timezone',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const endpoint='timingsByCity',params={city:'Mulhouse',country:'France',method:2};
 const day={date:'2026-12-03',timezone:'Europe/Paris',timings:Object.fromEntries(['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map(k=>[k,'06:30']))};
 assert.ok(savePrayerCalendar(storage,prayerCacheKey(endpoint,params),[day],day.date));
 const options={storage,endpoint,params,timezone:day.timezone,date:day.date};
 assert.deepEqual(offlinePrayerDay(options),day);
 assert.equal(offlinePrayerDay({...options,params:{...params,city:'Basel'}}),null);
 assert.equal(offlinePrayerDay({...options,timezone:'Europe/London'}),null);
 assert.equal(offlinePrayerDay({...options,date:'2026-12-04'}),null);
});
