import {reflections, reflectionLanguages} from './home-reflections.mjs';

export function dailyMessages(language='fr'){
 const index=Math.max(0,reflectionLanguages.indexOf(language));
 return reflections.map(row=>row[index]);
}

const friday={fr:"Vendredi béni",en:"Blessed Friday",tr:"Hayırlı cumalar",de:"Gesegneter Freitag",ar:"جمعة مباركة"};
export function homeDaily({language='fr',timezone,now=new Date(),authenticated=false,name=''}={}){
 const lang=reflectionLanguages.includes(language)?language:'fr';
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const part=k=>Number(parts.find(p=>p.type===k).value);
 const day=new Date(Date.UTC(part('year'),part('month')-1,part('day')));
 const ordinal=Math.floor(day.getTime()/86400000);
 const isFriday=day.getUTCDay()===5;
 const index=((ordinal%365)+365)%365;
 const greeting=({fr:'As-salam alaykoum',tr:'Selamün aleyküm',ar:'السلام عليكم',en:'Assalamu alaikum',de:'Assalamu alaikum'})[lang];
 return {greeting:greeting+(authenticated&&typeof name==='string'&&name.trim()?' '+name.trim():''),message:dailyMessages(lang)[index],isFriday,fridayGreeting:isFriday?friday[lang]:'',direction:lang==='ar'?'rtl':'ltr'};
}
