// Khatm programme: personal goals, daily share, missed days and adaptation.
// Reading only. Nothing here reads or writes memorization, and a confirmed page
// is never evidence that a verse is memorized. Verified 604-page Hafs numbering.
import {normalizeKhatmPages,readKhatmPages,recoverKhatmWrites,commitKhatm,khatmStamp} from './khatm-progress.mjs';

export const KHATM_GOAL_KEY='deen-khatm-goal-v1',KHATM_LOG_KEY='deen-khatm-log-v1',KHATM_DAY_KEY='deen-khatm-day-v1';
const PAGES='deen-quran-plan-pages',START='deen-quran-plan-start',DURATION='deen-quran-reading-plan';
export const KHATM_PAGES=604;
const DAY=86400000,LOG_DAYS=120,LOG_LIMIT=1500,WINDOW=28;
// Our own prudent margins. Automatic adaptation never asks for more than 20 %
// above what the reader does on reading days; faster catch-up spreads over 7.
const MARGIN=1.2,CATCH_UP_DAYS=7,KNOWN_DAYS=3;

export function khatmDayNumber(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const n=Date.parse(value+'T00:00:00Z');
 return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n/DAY:null;
}
const text=n=>new Date(n*DAY).toISOString().slice(0,10);
export const khatmWeekday=n=>((n+4)%7+7)%7; // 0 is Sunday
// Calendar-day arithmetic is independent of DST.
export function khatmDuration(start,target){
 const a=khatmDayNumber(start),b=khatmDayNumber(target);
 if(a===null||b===null||b<a||b-a>=366)return null;
 return b-a+1;
}

export const defaultKhatmGoal=()=>({mode:'date',perDay:5,max:null,rest:[],catchUp:'spread',auto:false});
const pageCount=n=>Number.isInteger(n)&&n>=1&&n<=KHATM_PAGES;
function normalizeGoal(v){
 if(!v||typeof v!=='object'||v.version!==1||!['date','pace'].includes(v.mode)||!pageCount(v.perDay)||!(v.max===null||pageCount(v.max))||
  !Array.isArray(v.rest)||v.rest.length>6||!v.rest.every((d,i)=>Number.isInteger(d)&&d>=0&&d<=6&&(i===0||d>v.rest[i-1]))||
  !['spread','fast'].includes(v.catchUp)||typeof v.auto!=='boolean')throw Error('Invalid Khatm goal');
 return {mode:v.mode,perDay:v.perDay,max:v.max,rest:[...v.rest],catchUp:v.catchUp,auto:v.auto};
}
export function readKhatmGoal(storage){
 try{return normalizeGoal(JSON.parse(storage.getItem(KHATM_GOAL_KEY)));}catch{return defaultKhatmGoal();}
}
export function saveKhatmGoal(storage,change){
 if(!recoverKhatmWrites(storage))throw Error('Khatm recovery unavailable');
 const goal={version:1,...readKhatmGoal(storage),...change};
 goal.rest=[...new Set(goal.rest)].sort((a,b)=>a-b);
 storage.setItem(KHATM_GOAL_KEY,JSON.stringify({version:1,...normalizeGoal(goal)}));
}
// One entry per confirmation: [day, from, to, from, to…]. `since` is the first
// day this record existed: earlier days are unknown, not missed.
// Version 2 ties the record to the confirmed pages it describes. `mark` is their
// fingerprint, `first` the first entry of this Khatm, `counted` the first one
// counted by the current programme, `covers` the day from which it is complete.
// Entries before `first` only describe the pace of an earlier Khatm.
function normalizeLog(v){
 if(!v||typeof v!=='object'||![1,2].includes(v.version)||khatmDayNumber(v.since)===null||!Array.isArray(v.entries)||v.entries.length>LOG_LIMIT)throw Error('Invalid Khatm log');
 const log={since:v.since,entries:v.entries.map(e=>{
  if(!Array.isArray(e)||e.length<3||e.length%2===0||e.length>KHATM_PAGES+1||khatmDayNumber(e[0])===null)throw Error('Invalid Khatm log entry');
  for(let i=1;i<e.length;i+=2)if(!pageCount(e[i])||!pageCount(e[i+1])||e[i+1]<e[i]||i>1&&e[i]<=e[i-1])throw Error('Invalid Khatm log entry');
  return [...e];
 })};
 if(v.version===1)return log;
 const index=(n,from)=>Number.isInteger(n)&&n>=from&&n<=log.entries.length;
 if(typeof v.mark!=='string'||!/^\d{1,3}:[0-9a-z]{1,7}$/.test(v.mark)||!index(v.first,0)||!index(v.counted,v.first)||khatmDayNumber(v.covers)===null)throw Error('Invalid Khatm log');
 return {...log,mark:v.mark,first:v.first,counted:v.counted,covers:v.covers};
}
const writeLog=log=>JSON.stringify({version:log.mark===undefined?1:2,...log});
export function readKhatmLog(storage){
 try{return normalizeLog(JSON.parse(storage.getItem(KHATM_LOG_KEY)));}catch{return {since:null,entries:[]};}
}
// Backup validation: throws when damaged, keeps no unknown field.
export function sanitizeKhatmPlan(key,raw){
 if(typeof raw!=='string'||raw.length>100000)throw Error('Invalid Khatm data');
 if(key===KHATM_GOAL_KEY)return JSON.stringify({version:1,...normalizeGoal(JSON.parse(raw))});
 if(key===KHATM_LOG_KEY)return writeLog(normalizeLog(JSON.parse(raw)));
 throw Error('Invalid Khatm key');
}
const entryPages=e=>{const r=[];for(let i=1;i<e.length;i+=2)for(let p=e[i];p<=e[i+1];p++)r.push(p);return r;};
function rangesOf(pages){
 const r=[];for(const p of pages){const t=r.at(-1);if(t&&t.to===p-1)t.to=p;else r.push({from:p,to:p});}return r;
}
const fingerprint=pages=>pages.length+':'+khatmStamp([...pages].sort((a,b)=>a-b).join()).split(':')[1];
// The part of the record that describes exactly these pages, or null when they
// come from elsewhere: an older backup, a new Khatm, another version of the app.
function linkLog(log,pages,start){
 const entries=log?.entries??[],end=entries.length;
 if(log?.mark!==undefined){
  if(log.mark===fingerprint(pages))return {first:log.first,counted:log.counted,covers:log.covers};
 }else if(end&&pages.length){
  // Version 1 had no fingerprint. Pages are stored in confirmation order, so a
  // record that still applies ends exactly like the list of pages.
  let first=end,left=pages.length;
  while(first>0){
   const last=entryPages(entries[first-1]);
   if(last.length>left||last.some((p,i)=>p!==pages[left-last.length+i]))break;
   left-=last.length;first--;
  }
  if(first<end)return {first,counted:first,covers:first===0?log.since:left===0&&khatmDayNumber(start)!==null?start:entries[first][0]};
 }
 // No page at all: nothing is missing from the record.
 return pages.length===0&&khatmDayNumber(start)!==null?{first:end,counted:end,covers:start}:null;
}
// Pages confirmed before today, from the saved starting point or the record.
function startOfDay(pages,log,link,baseline,start,duration,today){
 if(validBaseline(baseline,start,duration,today,new Set(pages)))return baseline.pages;
 const counted=link&&log?new Set(log.entries.slice(link.counted).filter(e=>e[0]===today).flatMap(entryPages)):new Set();
 return pages.filter(p=>!counted.has(p));
}
function pagesByDay(log,from=0){
 const days=new Map();
 for(const e of log?.entries.slice(from)??[]){const n=khatmDayNumber(e[0]);if(!days.has(n))days.set(n,new Set());for(const p of entryPages(e))days.get(n).add(p);}
 return days;
}
// Keep the first same-day pace stable. A new plan, day or incompatible
// restore invalidates the snapshot. It never writes to the confirmed list.
export function validBaseline(baseline,start,duration,today,read){
 return baseline?.start===start&&baseline.duration===duration&&baseline.day===today&&
  Array.isArray(baseline.pages)&&baseline.pages.length<=read.size&&
  new Set(baseline.pages).size===baseline.pages.length&&baseline.pages.every(n=>read.has(n));
}
const isRest=(day,rest)=>rest.includes(khatmWeekday(day));
function readingDays(from,to,rest){let n=0;for(let d=from;d<=to;d++)if(!isRest(d,rest))n++;return n;}
// Day on which `left` pages are finished, starting the day after `from`.
function finishDay(from,left,rate,rest){
 if(left<=0)return from;
 if(!(rate>0))return null;
 const needed=Math.ceil(left/rate-1e-9);if(needed>3660)return null;
 let day=from,n=0;while(n<needed){day++;if(!isRest(day,rest))n++;}
 return day;
}
// What really happened, from the dated confirmations. Today is left out of the
// averages because it is not over. Null when too few days are known.
export function khatmPace({log,today,rest=[],from=null}={}){
 const b=khatmDayNumber(today),since=khatmDayNumber(log?.since);
 if(b===null)return null;
 const days=pagesByDay(log),count=d=>days.get(d)?.size??0;
 let week=0,weekDays=0;for(let d=b-6;d<=b;d++){week+=count(d);if(count(d))weekDays++;}
 const first=since===null?b:Math.max(since,b-WINDOW);
 let pages=0,active=0;for(let d=first;d<b;d++){pages+=count(d);if(count(d))active++;}
 const known=first<b?readingDays(first,b-1,rest):0,missed=[];
 const begin=Math.max(since??b,b-7,khatmDayNumber(from)??-Infinity);
 for(let d=begin;d<b;d++)if(!count(d)&&!isRest(d,rest))missed.push(text(d));
 return {today:count(b),week,weekDays,known,missed,
  average:known>=KNOWN_DAYS?pages/known:null,whenReading:active>=KNOWN_DAYS?pages/active:null};
}
// Gap with an even programme since its start. Unknown, not zero, when the
// dated record does not cover the whole programme.
function behindOf({a,b,targetDay,read,log,link,rest}){
 const since=khatmDayNumber(link?.covers);if(since===null||since>a)return null;
 const before=new Set(),all=new Set();
 for(const [d,pages] of pagesByDay(log,link.first))if(d>=a&&d<=b)for(const p of pages)if(read.has(p)){all.add(p);if(d<b)before.add(p);}
 const planned=KHATM_PAGES-(read.size-all.size),total=readingDays(a,targetDay,rest)||targetDay-a+1;
 const elapsed=Math.min(total,readingDays(a,b-1,rest)),rate=planned/total;
 return {rate,pages:Math.max(0,Math.floor(rate*elapsed+1e-9)-before.size)};
}
function share(read,quota,done){
 const next=[];for(let p=1;p<=KHATM_PAGES&&next.length<quota-done;p++)if(!read.has(p))next.push(p);
 return rangesOf(next);
}
// The plan for today. Without personal goals it is the original programme:
// remaining pages spread evenly until the chosen date.
export function khatmForecast({start,duration,today,pages,baseline,goal,log}={}){
 const a=khatmDayNumber(start),b=khatmDayNumber(today),g=goal??defaultKhatmGoal(),rest=g.rest;
 if(b===null||!Array.isArray(pages))return null;
 const list=normalizeKhatmPages(pages),read=new Set(list),remaining=KHATM_PAGES-read.size,link=linkLog(log,list,start);
 if(g.mode==='pace'){
  const doneToday=link?[...(pagesByDay(log,link.first).get(b)??[])].filter(p=>read.has(p)).length:0,atStart=remaining+doneToday;
  const restToday=isRest(b,rest),dailyTarget=restToday?0:Math.min(g.perDay,atStart);
  const finish=finishDay(b,atStart-Math.max(dailyTarget,doneToday),g.perDay,rest);
  return {mode:'pace',target:text(finish),planned:null,days:null,remaining,perDay:remaining?g.perDay:0,doneToday,dailyTarget,
   next:share(read,dailyTarget,doneToday),complete:remaining===0,overdue:false,restToday,extended:false,behind:null};
 }
 if(a===null||a>b||!Number.isInteger(duration)||duration<1||duration>366)return null;
 const targetDay=a+duration-1,left=Math.max(0,targetDay-b+1);
 if(khatmDayNumber(text(targetDay))===null)return null;
 const doneToday=read.size-startOfDay(list,log,link,baseline,start,duration,today).length,atStart=remaining+doneToday;
 const open=left?readingDays(b,targetDay,rest):0,days=open||left;
 // Rest days give way when no other day is left before the date.
 const restToday=open>0&&isRest(b,rest),spread=days?Math.ceil(atStart/days):null;
 const gap=behindOf({a,b,targetDay,read,log,link,rest}),pace=khatmPace({log,today,rest});
 const limits=[g.max,g.auto&&pace?.whenReading?Math.max(1,Math.floor(pace.whenReading*MARGIN+1e-9)):null].filter(Boolean);
 const cap=limits.length?Math.min(...limits):null;
 const extended=cap!==null&&remaining>0&&(days?spread>cap:true);
 let quota=extended?cap:spread;
 if(!extended&&days&&g.catchUp==='fast'&&gap?.pages)quota=Math.min(atStart,cap??Infinity,Math.max(quota,Math.ceil(gap.rate+gap.pages/CATCH_UP_DAYS)));
 const dailyTarget=quota===null?null:restToday?0:Math.min(quota,atStart);
 const finish=extended?finishDay(b,atStart-Math.max(dailyTarget,doneToday),cap,rest):targetDay;
 return {mode:'date',target:text(finish),planned:text(targetDay),days,remaining,
  perDay:remaining===0?0:extended?cap:days?Math.ceil(remaining/days):null,doneToday,dailyTarget,
  next:share(read,dailyTarget??0,doneToday),complete:remaining===0,overdue:remaining>0&&days===0&&!extended,restToday,extended,behind:gap?.pages??null};
}
const json=(storage,key)=>{try{return JSON.parse(storage.getItem(key));}catch{return null;}};
export function readKhatmProgram(storage,{today}){
 const pages=readKhatmPages(storage),goal=readKhatmGoal(storage),log=readKhatmLog(storage);
 let start=null,duration=0;try{start=storage.getItem(START);duration=Number(storage.getItem(DURATION));}catch{}
 if(pages===null||khatmDayNumber(today)===null)return {unavailable:true,goal,forecast:null,pace:null,projection:null,proposal:null,undo:null};
 const forecast=khatmForecast({start,duration,today,pages,baseline:json(storage,KHATM_DAY_KEY),goal,log});
 const pace=khatmPace({log,today,rest:goal.rest,from:goal.mode==='date'?start:null}),b=khatmDayNumber(today),remaining=KHATM_PAGES-pages.length;
 const at=rate=>{const d=remaining&&rate>0?finishDay(b,remaining,rate,goal.rest):null;return d===null?null:text(d);};
 const projection=at(pace.average);let proposal=null;
 if(forecast?.mode==='date'&&remaining&&!forecast.extended){
  const date=forecast.overdue?projection??at(Math.max(1,KHATM_PAGES/duration)):
   projection&&khatmDayNumber(projection)>khatmDayNumber(forecast.target)+2?projection:null;
  if(date&&khatmDuration(today,date)!==null)proposal=date;
 }
 return {unavailable:false,goal,forecast,pace,projection,proposal,undo:undoCandidate(pages,log,linkLog(log,pages,start),b)};
}

const strictPages=storage=>{const pages=readKhatmPages(storage);if(pages===null)throw Error('Khatm confirmations unavailable');return pages;};
const planOf=storage=>({start:storage.getItem(START),duration:Number(storage.getItem(DURATION))});
// The day's starting point. Pages dated yesterday belong to it, not to today.
function dayChange({start,duration},today,pages){
 return start&&duration>0?[[KHATM_DAY_KEY,JSON.stringify({start,duration,day:today,pages})]]:[];
}
function trimmed(log,today){
 const first=text(khatmDayNumber(today)-LOG_DAYS),keep=log.entries.map(e=>e[0]>=first);
 let since=log.since>first?log.since:first,extra=keep.filter(Boolean).length-LOG_LIMIT;
 for(let i=0;extra>0;i++)if(keep[i]){keep[i]=false;extra--;since=text(khatmDayNumber(log.entries[i][0])+1);}
 const moved=n=>keep.slice(0,n).filter(Boolean).length,cut=keep.slice(log.first).includes(false);
 return writeLog({since,entries:log.entries.filter((e,i)=>keep[i]),mark:log.mark,first:moved(log.first),counted:moved(log.counted),covers:cut&&log.covers<since?since:log.covers});
}
// Confirm pages really read, today or yesterday when it was forgotten.
export function confirmKhatmPages(storage,{from,to=from,today,day=today}){
 const b=khatmDayNumber(today),d=khatmDayNumber(day);
 if(!pageCount(from)||!pageCount(to)||to<from||b===null||d===null||d>b||d<b-1)throw Error('Invalid Khatm pages');
 const pages=strictPages(storage),read=new Set(pages),fresh=[];
 for(let p=from;p<=to;p++)if(!read.has(p))fresh.push(p);
 if(!fresh.length)return {added:0};
 const log=readKhatmLog(storage),plan=planOf(storage),linked=linkLog(log,pages,plan.start);
 const base=startOfDay(pages,log,linked,json(storage,KHATM_DAY_KEY),plan.start,plan.duration,today),entries=[...log.entries];
 const link=linked??{first:entries.length,counted:entries.length,covers:pages.length||!(plan.start<=day)?day:plan.start};
 const entry=(when,list)=>[when,...rangesOf([...list].sort((x,y)=>x-y)).flatMap(r=>[r.from,r.to])];
 // Pages already counted today before this record existed.
 if(!linked&&base.length<pages.length){const known=new Set(base);entries.push(entry(today,pages.filter(p=>!known.has(p))));}
 entries.push(entry(day,fresh));
 const all=[...pages,...fresh];
 commitKhatm(storage,[[PAGES,JSON.stringify(all)],...dayChange(plan,today,d<b?[...base,...fresh]:base),
  [KHATM_LOG_KEY,trimmed({since:log.since===null||log.since>day?day:log.since,entries,mark:fingerprint(all),first:link.first,counted:link.counted,covers:link.covers>day?day:link.covers},today)]]);
 return {added:fresh.length};
}
function undoCandidate(pages,log,link,b){
 const entry=link&&log.entries.length>link.first?log.entries.at(-1):null,day=entry?khatmDayNumber(entry[0]):null;
 if(day===null||day>b||day<b-1)return null;
 const read=new Set(pages),list=entryPages(entry);
 return list.every(p=>read.has(p))?{day:entry[0],count:list.length,from:list[0],to:list.at(-1)}:null;
}
// Take back the last confirmation only, while it is still recent.
export function undoKhatmPages(storage,{today,expected}){
 const pages=strictPages(storage),log=readKhatmLog(storage),plan=planOf(storage),link=linkLog(log,pages,plan.start);
 const candidate=undoCandidate(pages,log,link,khatmDayNumber(today));
 if(!candidate||JSON.stringify(candidate)!==JSON.stringify(expected))throw Error('Khatm changed before undo');
 const removed=new Set(entryPages(log.entries.at(-1))),keep=list=>list.filter(p=>!removed.has(p)),left=keep(pages),entries=log.entries.slice(0,-1);
 commitKhatm(storage,[[PAGES,JSON.stringify(left)],...dayChange(plan,today,keep(startOfDay(pages,log,link,json(storage,KHATM_DAY_KEY),plan.start,plan.duration,today))),
  [KHATM_LOG_KEY,writeLog({since:log.since,entries,mark:fingerprint(left),first:link.first,counted:Math.min(link.counted,entries.length),covers:link.covers})]]);
 return {removed:removed.size};
}
// A new end date or length. Confirmed pages and the dated record stay, and
// today's count starts again with the new programme.
export function saveKhatmTarget(storage,{today,duration}){
 if(khatmDayNumber(today)===null||!Number.isInteger(duration)||duration<0||duration>366)throw Error('Invalid Khatm target');
 const pages=strictPages(storage),goal=readKhatmGoal(storage),log=readKhatmLog(storage),old=planOf(storage),link=linkLog(log,pages,old.start);
 const changed=old.start!==today||old.duration!==duration;
 commitKhatm(storage,[[START,today],[DURATION,String(duration)],...(goal.mode==='date'?[]:[[KHATM_GOAL_KEY,JSON.stringify({version:1,...goal,mode:'date'})]]),
  ...(changed?dayChange({start:today,duration},today,pages):[]),
  ...(changed&&link&&log.since?[[KHATM_LOG_KEY,writeLog({since:log.since,entries:log.entries,mark:fingerprint(pages),...link,counted:log.entries.length})]]:[])]);
}
// Restoring a backup replaces the reading as one change. What described the
// previous reading on this device (dated record, today's count) describes the
// restored pages only if the whole Khatm is the same: pages, programme and
// archives. The same pages may belong to another one. Without a readable record
// of its own, a backup of another Khatm therefore drops the local record.
const KHATM_CYCLE_KEYS=['deen-quran-khatm-history',PAGES,START,DURATION];
export const KHATM_RESTORE_KEYS=Object.freeze([...KHATM_CYCLE_KEYS,KHATM_GOAL_KEY,KHATM_LOG_KEY]);
export function restoreKhatm(storage,entries){
 const incoming=new Map(entries),differs=key=>incoming.has(key)&&incoming.get(key)!==storage.getItem(key);
 // A value the backup lacks was absent when it was made: also another Khatm.
 const other=incoming.has(PAGES)&&KHATM_CYCLE_KEYS.some(key=>(incoming.get(key)??null)!==storage.getItem(key)),changes=[...incoming];
 if(other&&!incoming.has(KHATM_LOG_KEY))changes.push([KHATM_LOG_KEY,null]);
 if(other||differs(START)||differs(DURATION)||differs(KHATM_LOG_KEY))changes.push([KHATM_DAY_KEY,null]);
 commitKhatm(storage,changes);
}

// Verses of today's suggested pages that the Hafiz path wants reviewed. A
// pointer between two separate activities: reading them reviews nothing.
export function dueOnPages(index,rows,ranges){
 const starts=index?.pages;
 if(!Array.isArray(starts)||starts.length!==KHATM_PAGES)return null;
 const order=(s,a)=>s*1000+a,pageOf=(s,a)=>{let lo=0,hi=starts.length-1;while(lo<hi){const m=lo+hi+1>>1;if(order(...starts[m])<=order(s,a))lo=m;else hi=m-1;}return lo+1;};
 return rows.filter(r=>r.due).map(r=>({surah:r.surah,ayah:r.ayah,page:pageOf(r.surah,r.ayah)}))
  .filter(r=>ranges.some(x=>r.page>=x.from&&r.page<=x.to)).sort((x,y)=>order(x.surah,x.ayah)-order(y.surah,y.ayah));
}
