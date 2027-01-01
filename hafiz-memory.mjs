// Verse memory estimates and an optional adaptive review schedule (FSRS).
// The classic 1-3-7-14-30 calendar stays the default and is never rewritten:
// the adaptive dates are computed beside it, so the choice is reversible.
// Everything stays on the device. Estimates only, not a certification.
import {HISTORY_KEY,HAFIZ_VERSE_TOTALS,classifyAttempt,validRef} from './recitation-core.mjs';
import {AGAIN,HARD,GOOD,recallAfter,intervalFor,reviewMemory} from './hafiz-fsrs.mjs';

export const MEMORY_KEY='deen-hafiz-memory-v1',SCHEDULE_KEY='deen-hafiz-schedule-v1';
// Classic, or the recall level aimed at just before a review.
export const HAFIZ_SCHEDULES=Object.freeze(['classic','adaptive90','adaptive95']);
const RETENTION={adaptive90:.9,adaptive95:.95};
// Our own prudent ceiling, not an FSRS rule: every verse comes back within it.
export const MAX_REVIEW_DAYS=60;
const CLASSIC_DAYS=[1,3,7,14,30],DAY=86400000,RAW_LIMIT=400000;
// Same conventions as the calendar: local civil days, not 24-hour periods.
export const dayNumber=time=>{const d=new Date(time);return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY);};
export const dayText=day=>new Date(day*DAY).toISOString().slice(0,10);
const dayOfText=text=>Math.round(Date.parse(text+'T00:00:00Z')/DAY);
const order=(a,b)=>a.endedAt-b.endedAt||a.startedAt-b.startedAt||a.id.localeCompare(b.id);
const sameCounts=(a,b)=>a.length===b.length&&a.every((n,i)=>n===b[i]);
const validCounts=(surah,c)=>Number.isInteger(surah)&&surah>=1&&surah<=114&&Array.isArray(c)&&
 c.length===HAFIZ_VERSE_TOTALS[surah-1]&&c.every(n=>Number.isInteger(n)&&n>=1&&n<=1000);

export function readHafizSchedule(storage){
 try{const v=storage.getItem(SCHEDULE_KEY);return HAFIZ_SCHEDULES.includes(v)?v:'classic';}catch{return 'classic';}
}
export function saveHafizSchedule(storage,value){
 if(!HAFIZ_SCHEDULES.includes(value))return false;
 try{storage.setItem(SCHEDULE_KEY,value);return true;}catch{return false;}
}

// Stored per verse: [ayah, stability x1000, difficulty x1000, day, grade, settled,
// then, for the latest days only, the state before that day (0 for none)].
// A day counts once, with its weakest result, so that repeating a verse
// several times the same day cannot push its next review further away.
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
function unpack(row,size){
 if(!Array.isArray(row)||![6,9].includes(row.length)||!int(row[0],1,size)||!int(row[1],1,36500000)||
    !int(row[2],1000,10000)||!int(row[3],1,100000)||!int(row[4],AGAIN,GOOD)||!int(row[5],0,1))throw Error('Invalid verse memory');
 const entry={stability:row[1]/1000,difficulty:row[2]/1000,day:row[3],grade:row[4],settled:row[5]===1};
 if(row.length===9){
  if(row[8]===0){if(row[6]!==0||row[7]!==0)throw Error('Invalid verse memory');entry.before=null;}
  else{
   if(!int(row[6],1,36500000)||!int(row[7],1000,10000)||!int(row[8],1,row[3]-1))throw Error('Invalid verse memory');
   entry.before={stability:row[6]/1000,difficulty:row[7]/1000,day:row[8]};
  }
 }
 return [row[0],entry];
}
const milli=v=>Math.max(1,Math.round(v*1000)),exact=v=>milli(v)/1000;
function pack([ayah,e],latest){
 const row=[ayah,milli(e.stability),milli(e.difficulty),e.day,e.grade,e.settled?1:0];
 // The last two practice days stay correctable (comment, disputed flag).
 if(e.before!==undefined&&e.day>=latest-1)row.push(...(e.before?[milli(e.before.stability),milli(e.before.difficulty),e.before.day]:[0,0,0]));
 return row;
}
function parseMemory(raw){
 if(raw==null)return new Map();
 if(typeof raw!=='string'||raw.length>RAW_LIMIT)throw Error('Invalid Hafiz memory');
 const data=JSON.parse(raw);
 if(data?.version!==1||!Array.isArray(data.chapters)||data.chapters.length>114)throw Error('Invalid Hafiz memory');
 const chapters=new Map();
 for(const c of data.chapters){
  if(!validCounts(c?.surah,c?.counts)||chapters.has(c.surah)||!Array.isArray(c.verses)||c.verses.length>c.counts.length)throw Error('Invalid Hafiz memory');
  const verses=c.verses.map(row=>unpack(row,c.counts.length));
  if(verses.some(([a],i)=>i>0&&a<=verses[i-1][0]))throw Error('Invalid Hafiz memory');
  chapters.set(c.surah,{counts:[...c.counts],verses:new Map(verses)});
 }
 return chapters;
}
const serialize=chapters=>{
 const latest=Math.max(0,...[...chapters.values()].flatMap(c=>[...c.verses.values()].map(e=>e.day)));
 return JSON.stringify({version:1,chapters:[...chapters].sort(([a],[b])=>a-b)
 .filter(([,c])=>c.verses.size).map(([surah,c])=>({surah,counts:c.counts,verses:[...c.verses].sort(([a],[b])=>a-b).map(v=>pack(v,latest))}))});
};
// Backup validation: same shape, no unknown field, throws when damaged.
export function sanitizeHafizMemory(key,raw){
 if(key===SCHEDULE_KEY){if(!HAFIZ_SCHEDULES.includes(raw))throw Error('Invalid Hafiz schedule');return raw;}
 if(key!==MEMORY_KEY)throw Error('Invalid Hafiz memory key');
 return serialize(parseMemory(raw));
}

// Graded evidence of one chapter, per verse and per civil day. Only results
// the existing rules call clean or to be redone count; doubtful ones do not.
function evidence(sessions,{surah,counts,now}){
 const byId=new Map();for(const r of sessions){byId.delete(r.id);byId.set(r.id,r);}
 const rows=[...byId.values()].filter(r=>r.surah===surah&&['memorization','exam'].includes(r.mode)&&r.to<=counts.length&&
  r.endedAt<=now&&Number.isFinite(new Date(r.endedAt).getTime())&&r.score!==null&&['stopped','completed'].includes(r.reason)&&
  r.total===counts.slice(r.from-1,r.to).reduce((a,b)=>a+b,0)&&r.errors.every(e=>validRef(e.location,surah,counts,r.from,r.to))).sort(order);
 const verses=new Map(),single=new Set();
 rows.forEach((r,i)=>{
  const {grade,reason,targets}=classifyAttempt(r,{prior:rows.slice(0,i)}),alone=r.from===r.to;
  if(grade!=='good'&&grade!=='again')return;
  // A hint in a longer passage does not say which verse was forgotten.
  if(grade==='again'&&reason==='hint'&&!alone)return;
  const g=grade==='again'?AGAIN:r.selfAssessment==='hard'?HARD:GOOD,day=dayNumber(r.endedAt);
  const ayahs=grade==='again'?targets:Array.from({length:r.to-r.from+1},(_,k)=>r.from+k);
  for(const ayah of ayahs){
   if(alone&&r.mode==='memorization')single.add(ayah);
   if(!verses.has(ayah))verses.set(ayah,new Map());
   const days=verses.get(ayah),old=days.get(day);
   days.set(day,{grade:Math.min(old?.grade??GOOD,g),settled:g!==AGAIN});
  }
 });
 return {verses,single};
}
function applyDay(before,day,{grade,settled}){
 const next=reviewMemory(before,before?day-before.day:0,grade);
 // Same precision as the stored form: saved or rebuilt, the result is equal.
 return next?{stability:exact(next.stability),difficulty:exact(next.difficulty),day,grade,settled,before:before?{stability:before.stability,difficulty:before.difficulty,day:before.day}:null}:null;
}
function verseMemory(stored,days,classic,whole){
 let entry=stored??null;
 const later=[...(days??[])].sort(([a],[b])=>a-b);
 if(entry){
  const same=days?.get(entry.day);
  // Today's result may have changed (new attempt, comment, disputed flag).
  if(entry.before!==undefined&&same){
   const grade=whole(entry.day)?same.grade:Math.min(same.grade,entry.grade);
   if(grade!==entry.grade)entry=applyDay(entry.before,entry.day,{grade,settled:same.settled});
   else entry={...entry,settled:same.settled};
  }else if(entry.before&&!same&&whole(entry.day))entry={...entry.before,grade:GOOD,settled:true};
 }
 for(const [day,result] of later)if(!entry||day>entry.day)entry=applyDay(entry,day,result)??entry;
 // First use, or history already shortened: start from the classic calendar,
 // so that choosing the adaptive one does not throw away months of reviews.
 if(!stored&&classic){
  const [,level,due]=classic,interval=CLASSIC_DAYS[level-1],dueDay=dayOfText(due);
  if(level>0&&(!entry||entry.settled&&entry.stability<interval))
   entry={...(entry??{difficulty:exact(reviewMemory(null,0,GOOD).difficulty),day:dueDay-interval,grade:GOOD,settled:true}),stability:interval};
  else if(level===0&&!entry)entry={stability:exact(reviewMemory(null,0,AGAIN).stability),difficulty:exact(reviewMemory(null,0,AGAIN).difficulty),day:dueDay,grade:AGAIN,settled:false};
 }
 return entry;
}
// The history has already been checked by the caller.
function buildMemory(history,raw,now){
 let stored;try{stored=parseMemory(raw);}catch{stored=new Map();} // rebuilt from the history
 const today=dayNumber(now),sessions=Array.isArray(history?.sessions)?history.sessions:[],chapters=new Map();
 const oldest=Math.min(...sessions.map(r=>dayNumber(r.endedAt)));
 // True when every attempt of that day is certainly still in the history.
 const whole=day=>sessions.length<200||oldest<day;
 const hafiz=new Map((history?.hafiz??[]).map(r=>[r.surah,r]));
 for(const row of history?.spaced??[]){
  const {surah,counts}=row;
  if(!validCounts(surah,counts)||row.last.endedAt>now)continue;
  const {verses,single}=evidence(sessions,{surah,counts,now});
  const previous=stored.get(surah),kept=previous&&sameCounts(previous.counts,counts)?previous.verses:new Map();
  const path=hafiz.get(surah),latest=Math.max(dayNumber(row.last.endedAt),
   path&&path.last.endedAt<=now?dayNumber(path.last.endedAt):0,...[...verses.values()].flatMap(d=>[...d.keys()]));
  const classic=new Map(row.entries.map(e=>[e[0],e])),result=new Map();
  for(const ayah of [...new Set([...classic.keys(),...single])].sort((a,b)=>a-b)){
   const old=kept.get(ayah);
   // A memory newer than all evidence belongs to another history (restore).
   const entry=verseMemory(old&&old.day<=latest&&old.day<=today?old:null,verses.get(ayah),classic.get(ayah),whole);
   if(entry)result.set(ayah,entry);
  }
  chapters.set(surah,{counts:[...counts],verses:result});
 }
 return chapters;
}
const dueDay=(entry,retention)=>entry.settled?entry.day+intervalFor(entry.stability,retention,MAX_REVIEW_DAYS):entry.day;

// Save after the history itself. A failure only costs precision later: the
// memory can be rebuilt, and the saved attempt is never put at risk.
export function updateHafizMemory(storage,{now=Date.now()}={}){
 try{
  const raw=storage.getItem(HISTORY_KEY);if(raw==null)return false;
  const before=storage.getItem(MEMORY_KEY),next=serialize(buildMemory(JSON.parse(raw),before,now));
  if(next.length>RAW_LIMIT)return false;
  if(next!==before)storage.setItem(MEMORY_KEY,next);
  return true;
 }catch{return false;}
}
// The history as the existing planners should read it. Classic: untouched.
// Adaptive: same content, only the next review dates are replaced in a copy.
export function scheduledHistory(storage,raw,now=Date.now()){
 const retention=RETENTION[readHafizSchedule(storage)];
 if(raw==null||!retention)return raw;
 const history=JSON.parse(raw),memory=buildMemory(history,storage.getItem(MEMORY_KEY),now);
 if(!history.spaced?.length)return raw;
 const spaced=history.spaced.map(row=>{
  const chapter=memory.get(row.surah);
  if(!chapter)return row;
  const levels=new Map(row.entries.map(e=>[e[0],e[1]]));
  const last=history.sessions.filter(r=>r.surah===row.surah&&r.endedAt<=now).concat(row.last).sort(order).at(-1);
  return {...row,last:{endedAt:last.endedAt,startedAt:last.startedAt,id:last.id},
   entries:[...chapter.verses].map(([ayah,e])=>[ayah,e.settled?levels.get(ayah)||1:0,dayText(dueDay(e,retention))])};
 });
 return JSON.stringify({...history,spaced});
}
// Estimates for display, whatever calendar is chosen.
export function readHafizMemory(storage,{now=Date.now()}={}){
 const raw=storage.getItem(HISTORY_KEY),today=dayNumber(now);
 if(raw==null)return [];
 return [...buildMemory(JSON.parse(raw),storage.getItem(MEMORY_KEY),now)].flatMap(([surah,{verses}])=>
  [...verses].map(([ayah,e])=>({surah,ayah,recall:recallAfter(Math.max(0,today-e.day),e.stability),stability:e.stability,difficulty:e.difficulty,
   lastDay:dayText(e.day),settled:e.settled})));
}
