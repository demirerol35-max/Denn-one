import test from 'node:test';
import assert from 'node:assert/strict';
import {dateInTimezone,offlinePrayerDay} from '../prayer-offline.mjs';
import {prayerCacheKey,savePrayerCalendar} from '../prayer-cache.mjs';
const timezone='Europe/Paris',endpoint='timingsByCity',params={city:'Mulhouse',country:'France',method:12};
test('local midnight advances before UTC midnight',()=>{
 assert.equal(dateInTimezone(timezone,new Date('2026-12-02T22:59:59Z')),'2026-12-02');
 assert.equal(dateInTimezone(timezone,new Date('2026-12-02T23:00:00Z')),'2026-12-03');
});
test('summer and winter midnight use the correct offset',()=>{
 assert.equal(dateInTimezone(timezone,new Date('2026-06-01T22:00:00Z')),'2026-06-02');
 assert.equal(dateInTimezone(timezone,new Date('2026-12-01T22:00:00Z')),'2026-12-01');
});
test('offline cache selects new local day and never another city',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const timings=Object.fromEntries(['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map(k=>[k,'06:30']));
 const days=['2026-12-02','2026-12-03'].map((date,i)=>({date,timezone,timings:{...timings,Fajr:i?'06:31':'06:30'}}));
 assert.ok(savePrayerCalendar(storage,prayerCacheKey(endpoint,params),days,'2026-12-02'));
 const options={storage,endpoint,params,timezone,now:new Date('2026-12-02T23:00:00Z')};
 assert.equal(offlinePrayerDay(options)?.timings.Fajr,'06:31');
 assert.equal(offlinePrayerDay({...options,params:{...params,city:'Paris'}}),null);
 assert.equal(offlinePrayerDay({...options,now:new Date('2026-12-04T12:00:00Z')}),null);
});

test('offline cache rejects a mismatched timezone',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const timings=Object.fromEntries(['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map(k=>[k,'06:30']));
 assert.ok(savePrayerCalendar(storage,prayerCacheKey(endpoint,params),[{date:'2026-12-02',timezone,timings}],'2026-12-02'));
 const options={storage,endpoint,params,timezone,now:new Date('2026-12-02T12:00:00Z')};
 assert.equal(offlinePrayerDay(options)?.timings.Fajr,'06:30');
 assert.equal(offlinePrayerDay({...options,timezone:'Europe/Istanbul'}),null);
});
