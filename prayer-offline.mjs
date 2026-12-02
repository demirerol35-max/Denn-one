import {prayerCacheKey,readPrayerDay,savePrayerCalendar} from './prayer-cache.mjs';
import {fetchPrayerCalendar} from './prayer-calendar.mjs';
export function dateInTimezone(timezone,now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');
}
export async function refreshOfflinePrayers({storage,endpoint,params,timezone,now=new Date(),fetcher=fetch,signal}){
 const today=dateInTimezone(timezone,now);
 const key=prayerCacheKey(endpoint,params);
 const days=await fetchPrayerCalendar(endpoint,params,today,{fetcher,signal});
 if(signal?.aborted)throw new DOMException('Aborted','AbortError');
 if(days.some(day=>day.timezone!==timezone))throw new Error('Prayer timezone mismatch');
 return savePrayerCalendar(storage,key,days,today);
}
export function offlinePrayerDay({storage,endpoint,params,timezone,now=new Date(),date}){
 const day=readPrayerDay(storage,prayerCacheKey(endpoint,params),date||dateInTimezone(timezone,now));
 return day?.timezone===timezone?day:null;
}
