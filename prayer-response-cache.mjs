import {prayerCacheKey,readPrayerDay} from './prayer-cache.mjs';
import {dateInTimezone} from './prayer-offline.mjs';
export function cachedPrayerResponse(storage,url,now=new Date()){
 try{
  const u=new URL(url);
  if(u.origin!=='https://api.aladhan.com')return null;
  const match=u.pathname.match(/^\/v1\/(timings|timingsByCity)(?:\/(\d{2})-(\d{2})-(\d{4}))?$/);
  if(!match)return null;
  const key=prayerCacheKey(match[1],u.searchParams);
  const days=JSON.parse(storage.getItem(key)||'[]');
  if(!Array.isArray(days)||!days.length)return null;
  const timezone=days[0]?.timezone;
  if(typeof timezone!=='string')return null;
  const date=match[2]?match[4]+'-'+match[3]+'-'+match[2]:dateInTimezone(timezone,now);
  const day=readPrayerDay(storage,key,date);
  if(!day||day.timezone!==timezone)return null;
  const [y,m,d]=date.split('-');
  return {code:200,data:{timings:day.timings,meta:{timezone},date:{gregorian:{date:d+'-'+m+'-'+y}}},offline:true};
 }catch{return null}
}
