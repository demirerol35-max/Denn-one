import {test} from 'node:test';
import assert from 'node:assert/strict';
import {schedulePrayerCalendarRefresh} from '../prayer-offline-bridge.mjs';
import {prayerCacheKey,savePrayerCalendar} from '../prayer-cache.mjs';
test('complete thirty-day calendar requires no network refresh',async()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const endpoint='timingsByCity',params={city:'Mulhouse',country:'France',method:12},timezone='Europe/Paris';
 const days=Array.from({length:30},(_,i)=>({date:new Date(Date.UTC(2026,11,2+i)).toISOString().slice(0,10),timezone,hijri:{year:1448,month:i<29?6:7,day:i<29?i+1:1},timings:Object.fromEntries(['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map(k=>[k,'06:30']))}));
 assert.ok(savePrayerCalendar(storage,prayerCacheKey(endpoint,params),days,'2026-12-02'));
 let calls=0;
 assert.equal(await schedulePrayerCalendarRefresh({storage,endpoint,params,timezone,now:new Date('2026-12-02T12:00:00Z'),fetcher:async()=>{calls++;throw Error('unexpected network')}}),true);
 assert.equal(calls,0);
});
