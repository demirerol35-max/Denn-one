// Longer views built on the chosen calendar: memory overview, four-week
// forecast, catching up, and passages to recite. Read only, on the device.
import {readHafizCalendarRows} from './hafiz-review-availability.mjs';
import {HISTORY_KEY} from './recitation-core.mjs';
import {readHafizMemory,readHafizSchedule,dayText} from './hafiz-memory.mjs';

export const REVIEW_CAPACITIES=Object.freeze([5,10,20,40]);
export const DEFAULT_REVIEW_CAPACITY=10;
// Display bands of our own, not FSRS categories.
export const FRAGILE_RECALL=.85,SOLID_DAYS=30;
const HORIZON=60,BLOCK=5,DAY=86400000;
const dayOf=text=>Math.round(Date.parse(text+'T00:00:00Z')/DAY);
export const memoryBand=m=>!m.settled||m.recall<FRAGILE_RECALL?'fragile':m.stability>=SOLID_DAYS?'solid':'building';
const average=rows=>rows.length?rows.reduce((n,r)=>n+r.recall,0)/rows.length:null;

export function summarizeMemory(memory,{limit=5}={}){
 const bands={solid:0,building:0,fragile:0},chapters=new Map();
 for(const m of memory){
  const band=memoryBand(m);bands[band]++;
  if(!chapters.has(m.surah))chapters.set(m.surah,{surah:m.surah,rows:[],fragile:0});
  const c=chapters.get(m.surah);c.rows.push(m);if(band==='fragile')c.fragile++;
 }
 const list=[...chapters.values()].map(({surah,rows,fragile})=>({surah,tracked:rows.length,fragile,average:average(rows)}));
 return {tracked:memory.length,average:average(memory),...bands,
  toConsolidate:list.filter(c=>c.fragile).sort((a,b)=>b.fragile-a.fragile||a.average-b.average||a.surah-b.surah).slice(0,limit)};
}
// Known dates only. Each review creates a new date that is not guessed here.
export function forecastReviews(rows,day,weeks=4){
 const start=dayOf(day);
 return Array.from({length:weeks},(_,i)=>{
  const from=start+i*7,to=from+6;
  return {from:dayText(from),to:dayText(to),count:rows.filter(r=>{const d=Math.max(start,dayOf(r.dueDay));return d>=from&&d<=to;}).length};
 });
}
const pair=r=>r.surah+':'+r.ayah;
// Most fragile first. No date is moved and nothing is skipped.
export function orderDue(rows,memory){
 const known=new Map(memory.map(m=>[pair(m),m]));
 const risk=r=>{const m=known.get(pair(r));return !m?1:m.settled?m.recall:0;};
 return rows.filter(r=>r.due).sort((a,b)=>risk(a)-risk(b)||a.dueDay.localeCompare(b.dueDay)||a.surah-b.surah||a.ayah-b.ayah);
}
export function catchUpPlan(rows,memory,day,capacity){
 if(!REVIEW_CAPACITIES.includes(capacity))return null;
 const start=dayOf(day),due=orderDue(rows,memory),arrivals=new Map();
 for(const r of rows)if(!r.due){const d=dayOf(r.dueDay);arrivals.set(d,(arrivals.get(d)??0)+1);}
 let left=due.length,finish=null;
 for(let i=0;i<HORIZON;i++){
  left=Math.max(0,left+(arrivals.get(start+i)??0)-capacity);
  if(!left){finish=dayText(start+i);break;}
 }
 return {due:due.length,overdue:due.filter(r=>r.dueDay<day).length,capacity,finish,
  first:due.slice(0,capacity).map(({surah,ayah})=>({surah,ayah}))};
}
// Due verses of the same five-verse block of the Hafiz path, recited in one
// go. Every verse in between must already be learned: nothing new is slipped in.
export function reviewPassages(rows,memory,{limit=4}={}){
 const known=new Set(memory.map(pair)),risk=new Map(orderDue(rows,memory).map((r,i)=>[pair(r),i])),blocks=new Map();
 for(const r of rows){
  if(!r.due)continue;
  const key=r.surah+':'+Math.ceil(r.ayah/BLOCK);
  if(!blocks.has(key))blocks.set(key,[]);blocks.get(key).push(r);
 }
 const passages=[];
 for(const due of blocks.values()){
  const surah=due[0].surah,ayahs=due.map(r=>r.ayah),from=Math.min(...ayahs),to=Math.max(...ayahs);
  const all=Array.from({length:to-from+1},(_,i)=>surah+':'+(from+i));
  if(from===to||!all.every(k=>known.has(k))||due.length*2<all.length)continue;
  passages.push({surah,ayah:from,endAyah:to,due:due.length,first:Math.min(...due.map(r=>risk.get(pair(r))))});
 }
 return passages.sort((a,b)=>a.first-b.first).slice(0,limit).map(({first,...p})=>p);
}
// After a chapter is completed the path has no next step. Offer the five-verse
// blocks holding its most fragile verses, unless already listed as passages.
export function consolidationBlocks(memory,path,day,{limit=3,skip=[]}={}){
 const finished=new Map(path.filter(r=>r.chapterPassed).map(r=>[r.surah,r.counts.length])),blocks=new Map();
 for(const m of memory){
  // A verse already recited today rests until tomorrow.
  if(!finished.has(m.surah)||memoryBand(m)!=='fragile'||m.settled&&m.lastDay>=day)continue;
  const ayah=(Math.ceil(m.ayah/BLOCK)-1)*BLOCK+1,endAyah=Math.min(ayah+BLOCK-1,finished.get(m.surah)),key=m.surah+':'+ayah;
  if(skip.some(p=>p.surah===m.surah&&p.ayah<=endAyah&&p.endAyah>=ayah))continue;
  const b=blocks.get(key)??{surah:m.surah,ayah,endAyah,fragile:0,risk:1};
  b.fragile++;b.risk=Math.min(b.risk,m.settled?m.recall:0);blocks.set(key,b);
 }
 return [...blocks.values()].sort((a,b)=>a.risk-b.risk||b.fragile-a.fragile||a.surah-b.surah||a.ayah-b.ayah)
  .slice(0,limit).map(({surah,ayah,endAyah,fragile})=>({surah,ayah,endAyah,fragile}));
}
export function readHafizMemoryPlan(storage,{current=null,now=Date.now(),capacity=DEFAULT_REVIEW_CAPACITY}={}){
 try{
  const calendar=readHafizCalendarRows(storage,{current,now});
  if(!calendar||!REVIEW_CAPACITIES.includes(capacity))return null;
  // Same verses as the calendar: an unverified reference is not estimated.
  const keys=new Set(calendar.rows.map(pair)),memory=readHafizMemory(storage,{now}).filter(m=>keys.has(pair(m)));
  const schedule=readHafizSchedule(storage);
  // In the classic calendar only verses recited alone move a date.
  const passages=schedule==='classic'?[]:reviewPassages(calendar.rows,memory);
  const path=(JSON.parse(storage.getItem(HISTORY_KEY)??'{}').hafiz??[]).filter(r=>r.last.endedAt<=now);
  return {day:calendar.day,schedule,pending:calendar.pending,summary:summarizeMemory(memory),forecast:forecastReviews(calendar.rows,calendar.day),
   catchUp:catchUpPlan(calendar.rows,memory,calendar.day,capacity),
   passages,consolidation:consolidationBlocks(memory,path,calendar.day,{skip:passages})};
 }catch{return null;}
}
