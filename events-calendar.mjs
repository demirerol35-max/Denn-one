// Civil dates are ISO strings, never UTC conversions of a user's local midnight.
// Published month starts checked 2026-12-08. Beyond them: labelled Umm al-Qura estimates.
import {prayerInstant} from './home-prayer.mjs';
export const SOURCES=Object.freeze({
 diyanet:{name:'Diyanet',url:'https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=154',checked:'2026-12-08'},
 muis:{name:'MUIS · Singapore',url:'https://www.muis.gov.sg/resources/islamic-calendar/',checked:'2026-12-08'},
 local:{name:'Umm al-Qura',url:'https://www.grandemosqueedeparis.fr/post/communique-debut-du-mois-de-ramadan-2026-1447-h-18-fevrier-2026',checked:'2026-12-08'}
});
const starts={
 diyanet:[['2025-12-21',1447,7],['2026-01-20',1447,8],['2026-02-19',1447,9],['2026-03-20',1447,10],['2026-04-18',1447,11],['2026-05-18',1447,12],['2026-06-16',1448,1],['2026-07-15',1448,2],['2026-08-14',1448,3],['2026-09-12',1448,4],['2026-10-12',1448,5],['2026-11-10',1448,6],['2026-12-10',1448,7],['2027-01-09',1448,8],['2027-02-08',1448,9],['2027-03-09',1448,10],['2027-04-08',1448,11],['2027-05-07',1448,12],['2027-06-06',1449,1],['2027-07-05',1449,2],['2027-08-03',1449,3],['2027-09-02',1449,4],['2027-10-01',1449,5],['2027-10-31',1449,6],['2027-11-29',1449,7],['2027-12-29',1449,8],['2028-01-28',1449,9],['2028-02-26',1449,10],['2028-03-27',1449,11],['2028-04-26',1449,12],['2028-05-25',1450,1],['2028-06-24',1450,2],['2028-07-23',1450,3],['2028-08-21',1450,4],['2028-09-20',1450,5],['2028-10-19',1450,6],['2028-11-18',1450,7],['2028-12-17',1450,8]],
 muis:[['2026-01-20',1447,8],['2026-02-19',1447,9],['2026-03-21',1447,10],['2026-04-19',1447,11],['2026-05-18',1447,12],['2026-06-17',1448,1],['2026-07-16',1448,2],['2026-08-14',1448,3],['2026-09-13',1448,4],['2026-10-12',1448,5],['2026-11-11',1448,6],['2026-12-11',1448,7],['2027-01-10',1448,8],['2027-02-08',1448,9],['2027-03-10',1448,10],['2027-04-09',1448,11],['2027-05-08',1448,12],['2027-06-06',1449,1],['2027-07-06',1449,2],['2027-08-04',1449,3],['2027-09-02',1449,4],['2027-10-02',1449,5],['2027-10-31',1449,6],['2027-11-30',1449,7],['2027-12-30',1449,8]]
};
// Same civil date can contain several events. Religious nights start on the preceding evening.
export const EVENT_RULES=Object.freeze([
 {id:'rajab',month:7,day:1,theme:'garden'},
 {id:'regaip',firstFriday:true,night:true,tradition:'kandil',theme:'lantern'},
 {id:'miraj',month:7,day:27,night:true,tradition:'commemoration',theme:'stars'},
 {id:'shaban',month:8,day:1,theme:'garden'},
 {id:'baraat',month:8,day:15,night:true,tradition:'commemoration',theme:'lantern'},
 {id:'ramadan',month:9,day:1,theme:'crescent'},
 {id:'nuzul',month:9,day:17,tradition:'regional',theme:'book'},
 {id:'lastTen',month:9,day:21,night:true,theme:'stars'},
 ...[21,23,25,27,29].map(day=>({id:'qadr'+day,month:9,day,night:true,theme:'stars'})),
 {id:'fitrEve',month:10,day:1,night:true,theme:'crescent'},
 {id:'fitr',month:10,day:1,duration:3,theme:'celebration'},
 {id:'dhulHijjah',month:12,day:1,theme:'mountain'},
 {id:'arafah',month:12,day:9,theme:'mountain'},
 {id:'adha',month:12,day:10,duration:4,theme:'celebration'},
 {id:'tashriq',month:12,day:11,duration:3,theme:'mountain'},
 {id:'newYear',month:1,day:1,theme:'crescent'},
 {id:'tasua',month:1,day:9,theme:'water'},
 {id:'ashura',month:1,day:10,theme:'water'},
 {id:'mawlid',month:3,day:12,night:true,tradition:'commemoration',theme:'rose'}
]);
export function addDays(date,days){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
export function civilDate(now=new Date(),zone=Intl.DateTimeFormat().resolvedOptions().timeZone){return new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now)}
const hijriFormatter=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'});
function parts(date,authority){
 const table=starts[authority]||[];
 // A final published start covers that day only: do not invent its month length.
 for(let i=table.length-1;i>=0;i--){const [start,year,month]=table[i];if(date<start)continue;const day=1+Math.round((Date.parse(date+'T12:00Z')-Date.parse(start+'T12:00Z'))/86400000);
 if(day===1||(i<table.length-1&&date<table[i+1][0]&&day<=30))return {year,month,day,published:true};break}
 const p=hijriFormatter.formatToParts(new Date(date+'T12:00Z')),n=k=>Number(p.find(x=>x.type===k).value);
 return {year:n('year'),month:n('month'),day:n('day'),published:false};
}
export function normalizeSettings(raw={}){
 return {authority:['diyanet','muis','local'].includes(raw.authority)?raw.authority:'diyanet',tradition:['all','common','kandil'].includes(raw.tradition)?raw.tradition:'all',offset:Number.isInteger(raw.offset)&&Math.abs(raw.offset)<=2?raw.offset:0,
 reminders:raw.reminders===true,days:[7,3,1].filter(n=>Array.isArray(raw.days)?raw.days.includes(n):true),maghrib:raw.maghrib!==false,time:/^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time||'')?raw.time:'09:00',hidden:Array.isArray(raw.hidden)?raw.hidden.filter(id=>EVENT_RULES.some(e=>e.id===id)):[],overrides:Object.fromEntries(Object.entries(raw.overrides||{}).filter(([k,v])=>/^\d{4}:[a-zA-Z0-9]+$/.test(k)&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00Z'))&&addDays(v,0)===v))};
}
export function eventsForYear(year,raw={}){
 if(!Number.isInteger(year)||year<1900||year>2100)throw Error('Unsupported calendar year');
 const s=normalizeSettings(raw),events=[];
 for(let date=(year-1)+'-12-29';date<=(year+1)+'-01-02';date=addDays(date,1)){
  const effective=addDays(date,-s.offset),day=parts(effective,s.authority),next=parts(addDays(effective,1),s.authority);
  for(const rule of EVENT_RULES){
   if(s.hidden.includes(rule.id)||(s.tradition==='common'&&rule.tradition)||(s.tradition==='kandil'&&rule.tradition==='regional'))continue;
   const h=rule.night?next:day;
   const hit=rule.firstFriday?next.month===7&&next.day<=7&&new Date(addDays(date,1)+'T12:00Z').getUTCDay()===5:h.month===rule.month&&h.day===rule.day;
   if(!hit)continue;
   const override=s.overrides[h.year+':'+rule.id],actual=override||date;
   if(!actual.startsWith(year+'-'))continue;
   events.push({...rule,date:actual,until:addDays(actual,rule.night?1:(rule.duration||1)),hijriYear:h.year,key:h.year+':'+rule.id,authority:s.authority,status:override?'local':s.offset?'adjusted':h.published?'published':'estimated',source:s.authority==='diyanet'?'https://vakithesaplama.diyanet.gov.tr/'+(year===2026?'dinigunler.php?yil=2026':year===2027?'icerik.php?icerik=154':'icerik.php?icerik=185'):SOURCES[s.authority].url});
  }
 }
 return events.sort((a,b)=>a.date.localeCompare(b.date)||Number(!!a.night)-Number(!!b.night)||a.id.localeCompare(b.id));
}
export function eventInstant(event,{zone,maghrib}={}){
 if(event.night){const day=maghrib?.(event.date);return day?.date===event.date&&day.timezone===zone?prayerInstant(event.date,day.timings?.Maghrib,zone):null}
 return prayerInstant(event.date,'00:00',zone);
}
export function reminderPlan(events,raw,{zone,maghrib,now=Date.now()}={}){
 const s=normalizeSettings(raw);if(!s.reminders)return [];
 const result=[];
 for(const event of events){
  for(const days of s.days){const date=addDays(event.date,-days),at=prayerInstant(date,s.time,zone);if(at!==null&&at>now)result.push({id:event.key+':'+days,event,days,at,date,time:s.time,zone})}
  if(s.maghrib&&event.night){const at=eventInstant(event,{zone,maghrib});if(at!==null&&at>now)result.push({id:event.key+':maghrib',event,days:0,at,date:event.date,time:maghrib(event.date).timings.Maghrib,zone})}
 }
 return result.sort((a,b)=>a.at-b.at);
}
