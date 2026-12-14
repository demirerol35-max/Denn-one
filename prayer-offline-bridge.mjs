import {prayerCacheKey,validPrayerDay} from './prayer-cache.mjs';
import {dateInTimezone,refreshOfflinePrayers,offlinePrayerDay} from './prayer-offline.mjs';
let active=null;
const retries=new WeakMap();
const RETRY_DELAY_MS=60000;
export function schedulePrayerCalendarRefresh(options){
 const today=dateInTimezone(options.timezone,options.now);
 const key=prayerCacheKey(options.endpoint,options.params);
 let days=[];
 try{const parsed=JSON.parse(options.storage.getItem(key)||'[]');if(Array.isArray(parsed))days=parsed}catch{}
 const valid=new Set(days.filter(d=>validPrayerDay(d)&&d.timezone===options.timezone&&d.hijri).map(d=>d.date));
 const complete=Array.from({length:30},(_,i)=>{
  const date=new Date(today+'T00:00:00Z');date.setUTCDate(date.getUTCDate()+i);
  return valid.has(date.toISOString().slice(0,10));
 }).every(Boolean);
 const identity=JSON.stringify([key,options.timezone,today]);
 if(active?.identity===identity&&active.storage===options.storage)return active.promise;
 active?.controller.abort();
 if(complete)return Promise.resolve(true);
 const retry=retries.get(options.storage);
 if(retry?.identity===identity&&Date.now()-retry.at<RETRY_DELAY_MS)return Promise.resolve(false);
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),20000);
 const promise=refreshOfflinePrayers({...options,signal:controller.signal}).catch(()=>false).then(ok=>{
  if(!controller.signal.aborted&&active?.controller===controller){
   if(ok)retries.delete(options.storage);
   else retries.set(options.storage,{identity,at:Date.now()});
  }
  return ok;
 }).finally(()=>{
  clearTimeout(timeout);
  if(active?.controller===controller)active=null;
 });
 active={identity,storage:options.storage,controller,promise};
 return promise;
}

if(typeof window!=='undefined'){
 let current=null,lastDate=null;
 function publish(options){
  if(current!==options)return;
  const date=dateInTimezone(options.timezone);
  const day=offlinePrayerDay(options);
  lastDate=date;
  window.dispatchEvent(new CustomEvent('deen-home-calendar',{detail:{timezone:options.timezone,date,hijri:day?.hijri||null}}));
 }
 window.addEventListener('deen-prayer-calendar-source',event=>{
  const {endpoint,params,timezone,offline}=event.detail||{};
  if(!['timings','timingsByCity'].includes(endpoint)||!params||typeof timezone!=='string')return;
  try{
   const options={storage:window.localStorage,endpoint,params,timezone};
   current=options;window.deenEventPrayerSource={endpoint,params,timezone};publish(options);
   if(!offline)schedulePrayerCalendarRefresh(options).then(()=>publish(options)).catch(()=>{});
  }catch{}
 });
 function rollover(){try{if(current&&dateInTimezone(current.timezone)!==lastDate){const options=current;publish(options);const day=offlinePrayerDay(options);if(day?.timings)window.dispatchEvent(new CustomEvent('deen-home-offline-rollover',{detail:{date:lastDate,timezone:options.timezone,timings:day.timings}}));}}catch{}}
 window.addEventListener('deen-prayer-schedule-cleared',()=>{current=null;lastDate=null;window.deenEventPrayerSource=null;});
 setInterval(rollover,15000);
 document.addEventListener('visibilitychange',rollover);
}
