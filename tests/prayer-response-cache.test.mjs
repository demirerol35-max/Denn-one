import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cachedPrayerResponse} from '../prayer-response-cache.mjs';
import {prayerCacheKey,savePrayerCalendar} from '../prayer-cache.mjs';
test('offline response never substitutes another city, method or day',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const params='city=Mulhouse&country=France&method=12';
 const timezone='Europe/Paris';
 const timings=Object.fromEntries(['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map(k=>[k,'06:30']));
 assert.ok(savePrayerCalendar(storage,prayerCacheKey('timingsByCity',params),[{date:'2026-12-03',timezone,timings}],'2026-12-03'));
 const base='https://api.aladhan.com/v1/timingsByCity';
 const now=new Date('2026-12-02T23:30:00Z');
 assert.deepEqual(cachedPrayerResponse(storage,base+'?'+params,now),{code:200,data:{timings,meta:{timezone},date:{gregorian:{date:'03-12-2026'}}},offline:true});
 assert.equal(cachedPrayerResponse(storage,base+'/03-12-2026?'+params,now)?.offline,true);
 assert.equal(cachedPrayerResponse(storage,base+'/04-12-2026?'+params,now),null);
 assert.equal(cachedPrayerResponse(storage,base+'?'+params.replace('Mulhouse','Paris'),now),null);
 assert.equal(cachedPrayerResponse(storage,base+'?'+params.replace('12','3'),now),null);
 assert.equal(cachedPrayerResponse(storage,base.replace('api.aladhan.com','example.org')+'?'+params,now),null);
});
