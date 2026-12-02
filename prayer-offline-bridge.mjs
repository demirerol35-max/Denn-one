import {refreshOfflinePrayers} from './prayer-offline.mjs';
let active=null;
export function schedulePrayerCalendarRefresh(options){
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
