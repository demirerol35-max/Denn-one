// Resolve a prayer wall-clock time in its location timezone, including DST.
export function prayerInstant(date,time,zone){
 const m=String(time||'').match(/^([01]?\d|2[0-3]):([0-5]\d)(?:\s|$)/);
 if(!m||!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return null;
 const wall=Date.parse(date+'T'+m[1].padStart(2,'0')+':'+m[2]+':00Z');
 if(!Number.isFinite(wall)||new Date(wall).toISOString().slice(0,10)!==date)return null;
 try{
  const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  function local(t){const p=fmt.formatToParts(t),v=k=>+p.find(x=>x.type===k).value;return Date.UTC(v('year'),v('month')-1,v('day'),v('hour'),v('minute'),v('second'))}
  const offsets=new Set([-86400000,0,86400000].map(d=>local(wall+d)-(wall+d)));
  return [...offsets].map(o=>wall-o).filter(t=>local(t)===wall).sort((a,b)=>a-b)[0]??null;
 }catch{return null}
}
export function nextHomePrayer(schedule,tomorrow,now=Date.now()){
 if(!schedule)return null;
 try{
  const p=new Intl.DateTimeFormat('en-CA',{timeZone:schedule.timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const date=['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-');
  const nextDate=new Date(schedule.date+'T00:00:00Z');nextDate.setUTCDate(nextDate.getUTCDate()+1);
  const candidates=date===schedule.date?['Fajr','Dhuhr','Asr','Maghrib','Isha'].map(key=>({key,time:schedule.timings?.[key],date:schedule.date})):[];
  if(tomorrow?.timezone===schedule.timezone&&nextDate.toISOString().slice(0,10)===tomorrow.date&&(date===schedule.date||date===tomorrow.date))candidates.push({key:'Fajr',time:tomorrow.time,date:tomorrow.date});
  return candidates.map(x=>({...x,at:prayerInstant(x.date,x.time,schedule.timezone),tomorrow:x.date!==date})).filter(x=>x.at!==null&&x.at>now).sort((a,b)=>a.at-b.at)[0]||null;
 }catch{return null}
}
