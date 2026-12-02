import {prayerCacheKey,readPrayerDay} from './prayer-cache.mjs';
import {dateInTimezone,refreshOfflinePrayers,offlinePrayerDay} from './prayer-offline.mjs';
let active=null;
export function schedulePrayerCalendarRefresh(options){
 const today=dateInTimezone(options.timezone,options.now);
 const key=prayerCacheKey(options.endpoint,options.params);
 const complete=Array.from({length:30},(_,i)=>{
  const date=new Date(today+'T00:00:00Z');date.setUTCDate(date.getUTCDate()+i);
  const cached=readPrayerDay(options.storage,key,date.toISOString().slice(0,10));
  return cached?.timezone===options.timezone && !!cached.hijri;
 }).every(Boolean);
 if(complete)return Promise.resolve(true);
 const identity=JSON.stringify([options.endpoint,[...new URLSearchParams(options.params)].sort(),options.timezone]);
 if(active?.identity===identity)return active.promise;
 active?.controller.abort();
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),20000);
 const promise=refreshOfflinePrayers({...options,signal:controller.signal}).catch(()=>false).finally(()=>{
  clearTimeout(timeout);
  if(active?.controller===controller)active=null;
 });
 active={identity,controller,promise};
 return promise;
}

if(typeof window!=='undefined'){
 window.addEventListener('deen-prayer-calendar-source',event=>{
  const {endpoint,params,timezone}=event.detail||{};
  if(!['timings','timingsByCity'].includes(endpoint)||!params||typeof timezone!=='string')return;
  try{
   const options={storage:window.localStorage,endpoint,params,timezone};
   const publish=()=>{
    const day=offlinePrayerDay(options);
    window.dispatchEvent(new CustomEvent('deen-home-calendar',{detail:{timezone,date:dateInTimezone(timezone),hijri:day?.hijri||null}}));
   };
   publish();
   schedulePrayerCalendarRefresh(options).then(publish).catch(()=>{});
  }catch{}
 });
}
