// Khatm programme: personal goals, daily share, missed days and adaptation.
// Reading only. Nothing here reads or writes memorization, and a confirmed page
// is never evidence that a verse is memorized. Verified 604-page Hafs numbering.
import {normalizeKhatmPages,readKhatmPages} from './khatm-progress.mjs';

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
 const goal={version:1,...readKhatmGoal(storage),...change};
 goal.rest=[...new Set(goal.rest)].sort((a,b)=>a-b);
 storage.setItem(KHATM_GOAL_KEY,JSON.stringify({version:1,...normalizeGoal(goal)}));
}
// One entry per confirmation: [day, from, to, from, to…]. `since` is the first
// day this record existed: earlier days are unknown, not missed.
function normalizeLog(v){
 if(!v||typeof v!=='object'||v.version!==1||khatmDayNumber(v.since)===null||!Array.isArray(v.entries)||v.entries.length>LOG_LIMIT)throw Error('Invalid Khatm log');
 return {since:v.since,entries:v.entries.map(e=>{
  if(!Array.isArray(e)||e.length<3||e.length%2===0||e.length>KHATM_PAGES+1||khatmDayNumber(e[0])===null)throw Error('Invalid Khatm log entry');
  for(let i=1;i<e.length;i+=2)if(!pageCount(e[i])||!pageCount(e[i+1])||e[i+1]<e[i]||i>1&&e[i]<=e[i-1])throw Error('Invalid Khatm log entry');
  return [...e];
 })};
}
export function readKhatmLog(storage){
 try{return normalizeLog(JSON.parse(storage.getItem(KHATM_LOG_KEY)));}catch{return {since:null,entries:[]};}
}
// Backup validation: throws when damaged, keeps no unknown field.
export function sanitizeKhatmPlan(key,raw){
 if(typeof raw!=='string'||raw.length>100000)throw Error('Invalid Khatm data');
 if(key===KHATM_GOAL_KEY)return JSON.stringify({version:1,...normalizeGoal(JSON.parse(raw))});
 if(key===KHATM_LOG_KEY)return JSON.stringify({version:1,...normalizeLog(JSON.parse(raw))});
 throw Error('Invalid Khatm key');
}
const entryPages=e=>{const r=[];for(let i=1;i<e.length;i+=2)for(let p=e[i];p<=e[i+1];p++)r.push(p);return r;};
function rangesOf(pages){
 const r=[];for(const p of pages){const t=r.at(-1);if(t&&t.to===p-1)t.to=p;else r.push({from:p,to:p});}return r;
}
function pagesByDay(log){
 const days=new Map();
 for(const e of log?.entries??[]){const n=khatmDayNumber(e[0]);if(!days.has(n))days.set(n,new Set());for(const p of entryPages(e))days.get(n).add(p);}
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
function behindOf({a,b,targetDay,read,log,rest}){
 const since=khatmDayNumber(log?.since);if(since===null||since>a)return null;
 const before=new Set(),all=new Set();
 for(const [d,pages] of pagesByDay(log))if(d>=a&&d<=b)for(const p of pages)if(read.has(p)){all.add(p);if(d<b)before.add(p);}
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
 const read=new Set(normalizeKhatmPages(pages)),remaining=KHATM_PAGES-read.size;
 if(g.mode==='pace'){
  const doneToday=[...(pagesByDay(log).get(b)??[])].filter(p=>read.has(p)).length,atStart=remaining+doneToday;
  const restToday=isRest(b,rest),dailyTarget=restToday?0:Math.min(g.perDay,atStart);
  const finish=finishDay(b,atStart-Math.max(dailyTarget,doneToday),g.perDay,rest);
  return {mode:'pace',target:text(finish),planned:null,days:null,remaining,perDay:remaining?g.perDay:0,doneToday,dailyTarget,
   next:share(read,dailyTarget,doneToday),complete:remaining===0,overdue:false,restToday,extended:false,behind:null};
 }
 if(a===null||a>b||!Number.isInteger(duration)||duration<1||duration>366)return null;
 const targetDay=a+duration-1,left=Math.max(0,targetDay-b+1);
 if(khatmDayNumber(text(targetDay))===null)return null;
 const doneToday=validBaseline(baseline,start,duration,today,read)?read.size-baseline.pages.length:0,atStart=remaining+doneToday;
 const open=left?readingDays(b,targetDay,rest):0,days=open||left;
 // Rest days give way when no other day is left before the date.
 const restToday=open>0&&isRest(b,rest),spread=days?Math.ceil(atStart/days):null;
 const gap=behindOf({a,b,targetDay,read,log,rest}),pace=khatmPace({log,today,rest});
 const limits=[g.max,g.auto&&pace?.whenReading?Math.max(1,Math.ceil(pace.whenReading*MARGIN)):null].filter(Boolean);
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
 return {unavailable:false,goal,forecast,pace,projection,proposal,undo:undoCandidate(new Set(pages),log,b)};
}

// Write several values or none: an interrupted save puts back what it changed.
function commit(storage,changes){
 const done=[];
 try{
  for(const [key,value] of changes){const old=storage.getItem(key);if(old===value)continue;storage.setItem(key,value);done.push([key,old]);}
 }catch(error){
  for(const [key,old] of done.reverse())try{if(old===null)storage.removeItem(key);else storage.setItem(key,old);}catch{}
  throw error;
 }
}
const strictPages=storage=>{const pages=readKhatmPages(storage);if(pages===null)throw Error('Khatm confirmations unavailable');return pages;};
// The day's starting point. Pages dated yesterday belong to it, not to today.
function dayChange(storage,pages,today,change){
 const start=storage.getItem(START),duration=Number(storage.getItem(DURATION)),saved=json(storage,KHATM_DAY_KEY);
 if(!start||!(duration>0))return [];
 const base=validBaseline(saved,start,duration,today,new Set(pages))?saved.pages:pages;
 return [[KHATM_DAY_KEY,JSON.stringify({start,duration,day:today,pages:change(base)})]];
}
function trimmed(log,today){
 const first=text(khatmDayNumber(today)-LOG_DAYS);
 let entries=log.entries.filter(e=>e[0]>=first),since=log.since>first?log.since:first;
 if(entries.length>LOG_LIMIT){entries=entries.slice(-LOG_LIMIT);since=text(khatmDayNumber(entries[0][0])+1);}
 return JSON.stringify({version:1,since,entries});
}
// Confirm pages really read, today or yesterday when it was forgotten.
export function confirmKhatmPages(storage,{from,to=from,today,day=today}){
 const b=khatmDayNumber(today),d=khatmDayNumber(day);
 if(!pageCount(from)||!pageCount(to)||to<from||b===null||d===null||d>b||d<b-1)throw Error('Invalid Khatm pages');
 const pages=strictPages(storage),read=new Set(pages),fresh=[];
 for(let p=from;p<=to;p++)if(!read.has(p))fresh.push(p);
 if(!fresh.length)return {added:0};
 const log=readKhatmLog(storage),since=log.since===null||log.since>day?day:log.since;
 const entry=[day,...rangesOf(fresh).flatMap(r=>[r.from,r.to])];
 commit(storage,[...dayChange(storage,pages,today,base=>d<b?[...base,...fresh]:base),
  [PAGES,JSON.stringify([...pages,...fresh])],[KHATM_LOG_KEY,trimmed({since,entries:[...log.entries,entry]},today)]]);
 return {added:fresh.length};
}
function undoCandidate(read,log,b){
 const entry=log.entries.at(-1),day=entry?khatmDayNumber(entry[0]):null;
 if(day===null||day>b||day<b-1)return null;
 const pages=entryPages(entry);
 return pages.every(p=>read.has(p))?{day:entry[0],count:pages.length,from:pages[0],to:pages.at(-1)}:null;
}
// Take back the last confirmation only, while it is still recent.
export function undoKhatmPages(storage,{today,expected}){
 const pages=strictPages(storage),log=readKhatmLog(storage),candidate=undoCandidate(new Set(pages),log,khatmDayNumber(today));
 if(!candidate||JSON.stringify(candidate)!==JSON.stringify(expected))throw Error('Khatm changed before undo');
 const removed=new Set(entryPages(log.entries.at(-1))),keep=list=>list.filter(p=>!removed.has(p));
 commit(storage,[...dayChange(storage,pages,today,keep),[PAGES,JSON.stringify(keep(pages))],
  [KHATM_LOG_KEY,JSON.stringify({version:1,since:log.since,entries:log.entries.slice(0,-1)})]]);
 return {removed:removed.size};
}
// A new end date or length. Confirmed pages and the dated record stay.
export function saveKhatmTarget(storage,{today,duration}){
 if(khatmDayNumber(today)===null||!Number.isInteger(duration)||duration<0||duration>366)throw Error('Invalid Khatm target');
 strictPages(storage);
 const goal=readKhatmGoal(storage);
 commit(storage,[[START,today],[DURATION,String(duration)],...(goal.mode==='date'?[]:[[KHATM_GOAL_KEY,JSON.stringify({version:1,...goal,mode:'date'})]])]);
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
