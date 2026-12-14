import {eventsForYear,normalizeSettings,civilDate,eventInstant,reminderPlan,SOURCES,EVENT_RULES,addDays} from './events-calendar.mjs';
import {words,eventContent,EVENT_NAMES} from './events-content.mjs';
import {readPrayerDay,prayerCacheKey} from './prayer-cache.mjs';
import {savePrivateFile} from './private-files.mjs';
const root=document.getElementById('events-list'),home=document.getElementById('home');
const KEY='deen-events-v1';
let settings;try{settings=normalizeSettings(JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{settings=normalizeSettings()}
let source=window.deenEventPrayerSource||null,year=new Date().getFullYear(),allYear=false,renderDay='',items=[],nativeId=0,nativeRequests=new Map();
const language=()=>document.getElementById('app-language')?.value||'fr',zone=()=>source?.timezone||window.deenHomePrayerSchedule?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone;
const el=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n};
function maghrib(date){
 if(source){try{const d=readPrayerDay(localStorage,prayerCacheKey(source.endpoint,source.params),date);if(d?.timezone===source.timezone)return d}catch{}}
 const day=window.deenHomePrayerSchedule;return day?.date===date?day:null;
}
function dateText(date){return new Intl.DateTimeFormat(language(),{calendar:'gregory',timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(date+'T12:00Z'))}
function badge(event){const w=words(language());return event.status==='published'?w.published:event.status==='adjusted'?w.adjusted:event.status==='local'?w.observed:w.estimated}
function eventDate(event){return dateText(event.date)+(event.night?' · '+words(language()).night:'')}
let annualKey='',annual=[];
function currentEvents(){const y=Number(civilDate(new Date(),zone()).slice(0,4));const key=y+JSON.stringify(settings);if(key!==annualKey){annual=[...eventsForYear(y,settings),...eventsForYear(y+1,settings)];annualKey=key}return annual}
function timerText(event,now=Date.now()){
 const w=words(language()),today=civilDate(new Date(now),zone()),at=eventInstant(event,{zone:zone(),maghrib});
 if(at===null){const days=Math.round((Date.parse(event.date+'T12:00Z')-Date.parse(today+'T12:00Z'))/86400000);return (days>0?days+' '+w.units[0]+' · ':'')+w.night+' · '+w.missingMaghrib}
 if(now>=at)return w.live;
 const seconds=Math.max(0,Math.floor((at-now)/1000));return [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map((n,i)=>new Intl.NumberFormat(language(),{minimumIntegerDigits:i?2:1,useGrouping:false}).format(n)+' '+w.units[i]).join(' · ');
}
const banner=el('aside','events-home');banner.id='deen-event-home';banner.hidden=true;
home?.querySelector('.prayer-home')?.after(banner);
function renderHome(){
 const today=civilDate(new Date(),zone()),w=words(language()),upcoming=currentEvents().filter(e=>e.until>today&&e.date<=addDays(today,7)).sort((a,b)=>a.date.localeCompare(b.date)||Number(!!b.night)-Number(!!a.night));
 banner.replaceChildren();banner.hidden=!upcoming.length;if(!upcoming.length)return;
 const event=upcoming[0],content=eventContent(event,language());banner.dataset.theme=event.theme;
 banner.append(el('span','events-eyebrow',w.next),el('h3','',content.name),el('p','events-date',eventDate(event)));
 // Both Rajab and Regaip remain visible when they share a civil date.
 const concurrent=upcoming.filter(e=>e.key!==event.key&&e.date===event.date);
 if(concurrent.length)banner.append(el('p','events-concurrent',concurrent.map(e=>eventContent(e,language()).name).join(' · ')));
 const counter=el('p','events-countdown',timerText(event));counter.dataset.event=event.key;counter.setAttribute('aria-label',w.countdown);banner.append(counter);
 const button=el('button','outline',w.explore);button.type='button';button.onclick=()=>{document.querySelector('[data-tab="events"]')?.click();document.getElementById('event-'+event.key.replace(':','-'))?.scrollIntoView({block:'start',behavior:'smooth'})};banner.append(button);
}
function card(event){
 const w=words(language()),c=eventContent(event,language()),article=el('article','event-card');article.id='event-'+event.key.replace(':','-');article.dataset.theme=event.theme;
 const head=el('div','event-card-head'),mark=el('span','event-mark','✦');mark.setAttribute('aria-hidden','true');head.append(mark,el('small','',eventDate(event)));article.append(head,el('h3','',c.name));
 const badges=el('p','event-badges');badges.append(el('span','',badge(event)),el('span','',SOURCES[event.authority].name));if(event.tradition)badges.append(el('span','',w.traditionTag));article.append(badges);
 const details=el('details','event-details');details.append(el('summary','',w.content));details.append(el('p','',c.body));if(c.tradition)details.append(el('p','note',c.tradition));
 details.append(el('h4','',w.dua));const arabic=el('p','event-dua',c.dua.arabic);arabic.dir='rtl';arabic.lang='ar';details.append(arabic,el('p','',c.dua.meaning));
 const refs=el('div','event-refs');refs.append(el('strong','',w.sources));for(const ref of c.refs){const a=el('a','',ref.label);a.href=ref.url;a.target='_blank';a.rel='noopener noreferrer';refs.append(a)}
 if(event.status==='published'){const a=el('a','',SOURCES[event.authority].name);a.href=event.source;a.target='_blank';a.rel='noopener noreferrer';refs.append(a)}details.append(refs);
 const button=el('button','outline',w.share),status=el('p','note');button.type='button';status.setAttribute('role','status');button.onclick=async()=>{try{await shareCard(event);status.textContent=''}catch(e){if(e.name!=='AbortError'&&e.message!=='Cancelled')status.textContent=w.error}};details.append(button,el('p','note',w.cardNote),status);article.append(details);return article;
}
function labelled(text,control){const label=el('label','event-field');label.append(el('span','',text),control);return label}
function select(id,options,value){const s=el('select');s.id=id;for(const [v,t]of options){const o=el('option','',t);o.value=v;s.append(o)}s.value=String(value);return s}
function renderSettings(){
 const w=words(language()),details=el('details','events-settings');details.id='events-settings';details.append(el('summary','',w.settings));const form=el('form','events-form');
 const authority=select('events-authority',[['diyanet','Diyanet'],['muis','MUIS · Singapore'],['local',w.local]],settings.authority),tradition=select('events-tradition',[['all',w.all],['common',w.common],['kandil',w.kandil]],settings.tradition),offset=select('events-offset',[-2,-1,0,1,2].map(n=>[n,String(n)]),settings.offset);
 form.append(labelled(w.authority,authority),labelled(w.tradition,tradition),labelled(w.adjustment,offset),el('p','note',w.offsetNote));
 const choices=el('details');choices.append(el('summary','',w.selectEvents));const checkboxes=[];
 for(const rule of EVENT_RULES){const input=el('input');input.type='checkbox';input.checked=!settings.hidden.includes(rule.id);input.value=rule.id;checkboxes.push(input);choices.append(labelled(EVENT_NAMES[rule.id][language()]||EVENT_NAMES[rule.id].fr,input))}form.append(choices);
 const enabled=el('input');enabled.type='checkbox';enabled.id='events-reminders';enabled.checked=settings.reminders;form.append(labelled(w.reminders,enabled));
 const days=el('fieldset');days.append(el('legend','',w.before));const offsets=[];for(const n of [7,3,1]){const input=el('input');input.type='checkbox';input.value=String(n);input.checked=settings.days.includes(n);offsets.push(input);days.append(labelled(String(n),input))}form.append(days);
 const time=el('input');time.type='time';time.required=true;time.value=settings.time;time.id='events-reminder-time';form.append(labelled(w.time,time));
 const night=el('input');night.type='checkbox';night.checked=settings.maghrib;night.id='events-maghrib';form.append(labelled(w.maghrib,night));
 const submit=el('button','',w.save);submit.type='submit';const status=el('p','note');status.id='events-save-status';status.setAttribute('role','status');form.append(submit,status,el('p','note',globalThis.DeenOneEvents?w.exactNote:w.webNote));
 form.onsubmit=async ev=>{ev.preventDefault();submit.disabled=true;const previous=settings;try{settings=normalizeSettings({...settings,authority:authority.value,tradition:tradition.value,offset:Number(offset.value),reminders:enabled.checked,days:offsets.filter(c=>c.checked).map(c=>Number(c.value)),maghrib:night.checked,time:time.value,hidden:checkboxes.filter(c=>!c.checked).map(c=>c.value)});localStorage.setItem(KEY,JSON.stringify(settings));renderList();renderHome();const result=await syncReminders(true);status.textContent=w.saved+(result?' · '+result:'')}catch{settings=previous;status.textContent=w.error}finally{submit.disabled=false}};
 details.append(form);return details;
}
function renderList(){
 const list=document.getElementById('events-timeline');if(!list)return;const today=civilDate(new Date(),zone());items=eventsForYear(year,settings).filter(e=>allYear||e.until>today);list.replaceChildren(...items.map(card));
 if(!items.length)list.append(el('p','note',words(language()).allYear));
}
function render(){
 if(!root)return;const w=words(language());renderDay=civilDate(new Date(),zone());root.replaceChildren();root.className='events-experience';
 const disclaimer=document.querySelector('#events [data-i18n="eventsDisclaimer"]');if(disclaimer){disclaimer.removeAttribute('data-i18n');disclaimer.textContent=w.sourceNote}
 root.append(renderSettings());const controls=el('div','events-controls'),y=select('events-year',Array.from({length:5},(_,i)=>Number(renderDay.slice(0,4))-1+i).map(y=>[y,String(y)]),year),filter=select('events-filter',[['upcoming',w.upcoming],['all',w.allYear]],allYear?'all':'upcoming');
 y.onchange=()=>{year=Number(y.value);renderList()};filter.onchange=()=>{allYear=filter.value==='all';renderList()};controls.append(labelled(w.year,y),labelled(w.title,filter));root.append(controls);const list=el('div','events-timeline');list.id='events-timeline';root.append(list);renderList();renderHome();
}
function nativeCall(type,payload){
 const bridge=globalThis.DeenOneEvents;if(!bridge?.postMessage)return Promise.resolve(null);
 bridge.onmessage=event=>{let r;try{r=JSON.parse(event.data)}catch{return}const p=nativeRequests.get(r.id);if(!p)return;nativeRequests.delete(r.id);clearTimeout(p.timer);r.ok?p.resolve(r):p.reject(Error('Native schedule failed'))};
 return new Promise((resolve,reject)=>{const id=++nativeId,timer=setTimeout(()=>{nativeRequests.delete(id);reject(Error('Native schedule timeout'))},30000);nativeRequests.set(id,{resolve,reject,timer});bridge.postMessage(JSON.stringify({id,type,payload}))});
}
let webPlan=[],lastPlan='';
async function syncReminders(ask=false){
 const w=words(language()),plan=reminderPlan(currentEvents(),settings,{zone:zone(),maghrib}).slice(0,180);
 webPlan=plan;
 if(globalThis.DeenOneEvents){
  const payload={enabled:settings.reminders,language:language(),nights:settings.reminders&&settings.maghrib?currentEvents().filter(e=>e.night&&e.date>=civilDate(new Date(),zone())).map(e=>({id:e.key+':maghrib',date:e.date,zone:zone(),title:eventContent(e,language()).name,body:w.night+' · '+badge(e)+' · '+w.reminderBody})):[],events:plan.map(p=>({id:p.id,at:p.at,date:p.date,time:p.time,zone:p.zone,title:eventContent(p.event,language()).name,body:(p.days?p.days+' '+w.dayBefore:w.night)+' · '+badge(p.event)+' · '+w.reminderBody}))};
  const fingerprint=JSON.stringify(payload);if(!ask&&lastPlan===fingerprint)return '';
  const result=await nativeCall(ask&&settings.reminders?'enable':'schedule',payload);lastPlan=fingerprint;
  return settings.reminders?(result?.allowed?w.nativeReady:w.nativeDenied):'';
 }
 return settings.reminders?w.webNote:'';
}
function wrapText(ctx,text,x,y,width,lineHeight){let line='';for(const word of text.split(' ')){const candidate=line?line+' '+word:word;if(ctx.measureText(candidate).width>width&&line){ctx.fillText(line,x,y);line=word;y+=lineHeight}else line=candidate}ctx.fillText(line,x,y);return y+lineHeight}
async function shareCard(event){
 const w=words(language()),c=eventContent(event,language()),canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;const ctx=canvas.getContext('2d');
 const gradient=ctx.createLinearGradient(0,0,1080,1350);gradient.addColorStop(0,'#083d33');gradient.addColorStop(1,'#021d19');ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,1350);ctx.strokeStyle='#c9a75b';ctx.lineWidth=3;ctx.strokeRect(45,45,990,1260);ctx.strokeRect(62,62,956,1226);
 ctx.fillStyle='#ddc18a';ctx.textAlign='center';ctx.direction=language()==='ar'?'rtl':'ltr';ctx.font='38px sans-serif';ctx.fillText('NOOR AL-IMENE',540,165);ctx.font='110px serif';ctx.fillText('✦',540,330);ctx.fillStyle='#fff5df';ctx.font='bold 64px sans-serif';let y=wrapText(ctx,c.name,540,470,860,85);ctx.font='30px sans-serif';y=wrapText(ctx,eventDate(event),540,y+55,860,45);ctx.fillStyle='#ddc18a';ctx.font='38px sans-serif';wrapText(ctx,w.wishes,540,Math.max(850,y+75),830,62);ctx.font='25px sans-serif';wrapText(ctx,badge(event)+' · '+SOURCES[event.authority].name,540,1150,860,38);ctx.font='22px sans-serif';wrapText(ctx,w.cardNote,540,1220,860,30);
 const data=canvas.toDataURL('image/png').split(',')[1],file=new File([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],'deen-one-event.png',{type:'image/png'});
 if(navigator.canShare?.({files:[file]}))return navigator.share({files:[file],title:c.name,text:w.wishes});
 return savePrivateFile(data,'card');
}
render();void syncReminders().catch(()=>{});
window.addEventListener('deen-prayer-calendar-source',e=>{source=e.detail;renderHome();void syncReminders().catch(()=>{})});
window.addEventListener('deen-home-calendar',()=>{source=window.deenEventPrayerSource||source;renderHome();void syncReminders().catch(()=>{})});
window.addEventListener('deen-prayer-schedule-cleared',()=>{source=null;renderHome();void syncReminders().catch(()=>{})});
window.addEventListener('deen-language-changed',()=>{render();void syncReminders().catch(()=>{})});
document.getElementById('app-language')?.addEventListener('change',()=>queueMicrotask(()=>{render();void syncReminders().catch(()=>{})}));
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();void syncReminders().catch(()=>{})}});
setInterval(()=>{
 // Native Android alarms are scheduled independently; the hidden WebView
 // need not recompute the visible countdown every second. Keep the existing
 // web-only reminder fallback, including while its document is hidden.
 if(document.hidden&&globalThis.DeenOneEvents)return;
 const today=civilDate(new Date(),zone());if(today!==renderDay){year=Number(today.slice(0,4));render();void syncReminders().catch(()=>{})}
 const target=document.hidden?null:banner.querySelector('[data-event]');if(target){const event=currentEvents().find(e=>e.key===target.dataset.event);if(event)target.textContent=timerText(event)}
 if(!globalThis.DeenOneEvents&&settings.reminders){for(const p of webPlan){if(p.at>Date.now()||Date.now()-p.at>60000)continue;const key='deen-event-notified:'+p.id;try{if(localStorage.getItem(key))continue;localStorage.setItem(key,String(p.at));const toast=el('p','events-toast',eventContent(p.event,language()).name+' · '+words(language()).reminderBody);toast.setAttribute('role','status');document.body.append(toast);setTimeout(()=>toast.remove(),15000)}catch{}}}
},1000);
