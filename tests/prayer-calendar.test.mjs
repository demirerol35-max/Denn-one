import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fetchPrayerCalendar} from '../prayer-calendar.mjs';
function fixture({omit='',mixed=false}={}){
 const calls=[];
 const fetcher=async(url)=>{
  calls.push(url);
  const [, , ,year,month]=url.pathname.split('/');
  const count=new Date(Date.UTC(+year,+month,0)).getUTCDate();
  const data=Array.from({length:count},(_,i)=>{
   const date=String(i+1).padStart(2,'0')+'-'+String(month).padStart(2,'0')+'-'+year;
   return {date:{gregorian:{date}},meta:{timezone:mixed&&i===0?'Europe/London':'Europe/Paris'},timings:Object.fromEntries(['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map(k=>[k,'06:30 (CET)']))};
  }).filter(d=>d.date.gregorian.date!==omit);
  return {ok:true,json:async()=>({code:200,data})};
 };
 return {calls,fetcher};
}
test('downloads thirty days spanning December and January',async()=>{
 const {calls,fetcher}=fixture();
 const days=await fetchPrayerCalendar('timingsByCity',{city:'Mulhouse',country:'France',method:2},'2026-12-20',{fetcher});
 assert.equal(days.length,30);
 assert.equal(days[0].date,'2026-12-20');
 assert.equal(days.at(-1).date,'2027-01-18');
 assert.equal(days[0].timings.Fajr,'06:30');
 assert.deepEqual(calls.map(u=>u.pathname),['/v1/calendarByCity/2026/12','/v1/calendarByCity/2027/1']);
 assert.equal(calls[0].searchParams.get('method'),'2');
});
test('rejects missing dates and inconsistent timezones',async()=>{
 for(const options of [{omit:'21-12-2026'},{mixed:true}]){
  await assert.rejects(fetchPrayerCalendar('timings',{latitude:47,longitude:7},'2026-12-20',fixture(options)),/Incomplete or inconsistent/);
 }
});
test('rejects HTTP failure',async()=>{
 await assert.rejects(fetchPrayerCalendar('timings',{},'2026-12-20',{fetcher:async()=>({ok:false})}),/unavailable/);
});
