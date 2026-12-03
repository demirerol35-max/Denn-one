import {validPrayerDay,mergePrayerCalendar} from './prayer-cache.mjs';
export async function fetchPrayerCalendar(endpoint,params,today,{fetcher=fetch,signal}={}){
 if(!['timings','timingsByCity'].includes(endpoint))throw new Error('Invalid endpoint');
 const start=new Date(today+'T00:00:00Z');
 if(!Number.isFinite(start.getTime())||start.toISOString().slice(0,10)!==today)throw new Error('Invalid date');
 const months=new Set(Array.from({length:30},(_,i)=>new Date(start.getTime()+i*86400000).toISOString().slice(0,7)));
 const days=[];
 for(const month of months){
  const [year,m]=month.split('-');
  const route=endpoint==='timings'?'calendar':'calendarByCity';
  const url=new URL('https://api.aladhan.com/v1/'+route+'/'+year+'/'+Number(m));
  url.search=new URLSearchParams(params).toString();
  const response=await fetcher(url,{signal});
  if(!response.ok)throw new Error('Prayer calendar unavailable');
  const json=await response.json();
  if(json.code!==200||!Array.isArray(json.data))throw new Error('Invalid calendar response');
  for(const item of json.data){
   const parts=String(item.date?.gregorian?.date||'').match(/^(\d{2})-(\d{2})-(\d{4})$/);
   if(!parts)continue;
   const timings=Object.fromEntries(['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map(k=>[k,String(item.timings?.[k]||'').match(/^([01]\d|2[0-3]):[0-5]\d(?=\s|$)/)?.[0]||'']));
   const day={date:parts[3]+'-'+parts[2]+'-'+parts[1],timezone:item.meta?.timezone,timings};
   // Preserve the configured provider's Hijri date when available.
   // Missing or malformed optional metadata must not discard prayer timings.
   const h=item.date?.hijri;
   const hy=Number(h?.year),hm=Number(h?.month?.number),hd=Number(h?.day);
   if(Number.isInteger(hy)&&hy>0&&hy<=9999&&Number.isInteger(hm)&&hm>=1&&hm<=12&&Number.isInteger(hd)&&hd>=1&&hd<=30){
    day.hijri={year:hy,month:hm,day:hd};
   }
   if(validPrayerDay(day)&&day.date.startsWith(month+'-'))days.push(day);
  }
 }
 const result=mergePrayerCalendar([],days,today);
 if(result.length!==30||new Set(result.map(d=>d.timezone)).size!==1)throw new Error('Incomplete or inconsistent prayer calendar');
 return result;
}
