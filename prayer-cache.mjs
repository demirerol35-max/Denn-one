const KEYS=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'];
export function prayerCacheKey(endpoint,params){
 if(!['timings','timingsByCity'].includes(endpoint))throw new Error('Invalid endpoint');
 return 'deen-prayer-calendar-v1:'+endpoint+':'+JSON.stringify([...new URLSearchParams(params)].sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1])));
}
export function validPrayerDay(day){
 if(!day||typeof day.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day.date))return false;
 const date=new Date(day.date+'T00:00:00Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==day.date)return false;
 try{new Intl.DateTimeFormat('en',{timeZone:day.timezone}).format(date)}catch{return false}
 return typeof day.timezone==='string'&&day.timezone.length>0&&KEYS.every(k=>typeof day.timings?.[k]==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(day.timings[k]));
}
export function mergePrayerCalendar(existing,incoming,today){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(today))throw new Error('Invalid date');
 const start=new Date(today+'T00:00:00Z');
 if(!Number.isFinite(start.getTime())||start.toISOString().slice(0,10)!==today)throw new Error('Invalid date');
 const end=new Date(start.getTime()+29*86400000).toISOString().slice(0,10);
 const days=new Map();
 for(const day of [...existing,...incoming])if(validPrayerDay(day)&&day.date>=today&&day.date<=end)days.set(day.date,day);
 return [...days.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
export function readPrayerDay(storage,key,date){
 try{const days=JSON.parse(storage.getItem(key)||'[]');return Array.isArray(days)?days.find(day=>validPrayerDay(day)&&day.date===date)||null:null}catch{return null}
}
export function savePrayerCalendar(storage,key,incoming,today){
 try{const old=JSON.parse(storage.getItem(key)||'[]');const days=mergePrayerCalendar(Array.isArray(old)?old:[],incoming,today);storage.setItem(key,JSON.stringify(days));return true}catch{return false}
}
