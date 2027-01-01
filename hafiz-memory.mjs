// Verse memory estimates and an optional adaptive review schedule (FSRS).
// The classic 1-3-7-14-30 calendar stays the default and is never rewritten:
// the adaptive dates are computed beside it, so the choice is reversible.
// Everything stays on the device. Estimates only, not a certification.
import {HISTORY_KEY,HAFIZ_VERSE_TOTALS,classifyAttempt,spacedVerseReview,validRef} from './recitation-core.mjs';
import {AGAIN,HARD,GOOD,recallAfter,intervalFor,reviewMemory} from './hafiz-fsrs.mjs';

export const MEMORY_KEY='deen-hafiz-memory-v1',SCHEDULE_KEY='deen-hafiz-schedule-v1';
// Classic, or the recall level aimed at just before a review.
export const HAFIZ_SCHEDULES=Object.freeze(['classic','adaptive90','adaptive95']);
const RETENTION={adaptive90:.9,adaptive95:.95};
// Our own prudent ceiling, not an FSRS rule: every verse comes back within it.
export const MAX_REVIEW_DAYS=60;
const CLASSIC_DAYS=[1,3,7,14,30],DAY=86400000,RAW_LIMIT=400000,HISTORY_LIMIT=200;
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

// What is stored is not the current estimate. Attempts still in the history are
// always replayed, so a later comment, dispute or cancellation applies at any
// age. Only what the kept attempts can no longer tell is saved: the state left
// by attempts that were pushed out of the history.
// Per verse: [ayah, stability x1000, difficulty x1000, day, grade, settled, then,
// while that day may still have kept attempts, the state before it (0 for none)].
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
function pack([ayah,e],oldest){
 const row=[ayah,milli(e.stability),milli(e.difficulty),e.day,e.grade,e.settled?1:0];
 if(e.before!==undefined&&e.day>=oldest)row.push(...(e.before?[milli(e.before.stability),milli(e.before.difficulty),e.before.day]:[0,0,0]));
 return row;
}
// `first` names the oldest kept attempt the saved state is followed by. When it
// does not match, the state belongs to another history or missed an eviction.
// `repeats` keeps errors already seen on the same word in an evicted attempt.
const emptyState=()=>({first:null,repeats:[],chapters:new Map()});
function parseMemory(raw){
 if(typeof raw!=='string'||raw.length>RAW_LIMIT)throw Error('Invalid Hafiz memory');
 const data=JSON.parse(raw),{first,repeats}=data??{};
 if(data?.version!==2||!Array.isArray(data.chapters)||data.chapters.length>114||
    !(first===null||Array.isArray(first)&&first.length===2&&typeof first[0]==='string'&&first[0].length>0&&first[0].length<=160&&Number.isFinite(first[1]))||
    !Array.isArray(repeats)||repeats.length>2000||!repeats.every(r=>Array.isArray(r)&&r.length===2&&typeof r[0]==='string'&&r[0].length>0&&r[0].length<=160&&
     typeof r[1]==='string'&&/^[a-z_]{1,40}:\d{1,3}:(\d{1,4}|verse)$/.test(r[1])))throw Error('Invalid Hafiz memory');
 const chapters=new Map();
 for(const c of data.chapters){
  if(!validCounts(c?.surah,c?.counts)||chapters.has(c.surah)||!Array.isArray(c.verses)||c.verses.length>c.counts.length)throw Error('Invalid Hafiz memory');
  const verses=c.verses.map(row=>unpack(row,c.counts.length));
  if(verses.some(([a],i)=>i>0&&a<=verses[i-1][0]))throw Error('Invalid Hafiz memory');
  chapters.set(c.surah,{counts:[...c.counts],verses:new Map(verses)});
 }
 return {first:first&&[...first],repeats:repeats.map(r=>[...r]),chapters};
}
const serialize=({first,repeats,chapters},oldest=0)=>JSON.stringify({version:2,first,repeats,chapters:[...chapters].sort(([a],[b])=>a-b)
 .filter(([,c])=>c.verses.size).map(([surah,c])=>({surah,counts:c.counts,verses:[...c.verses].sort(([a],[b])=>a-b).map(v=>pack(v,oldest))}))});
// Backup validation: same shape, no unknown field, throws when damaged.
export function sanitizeHafizMemory(key,raw){
 if(key===SCHEDULE_KEY){if(!HAFIZ_SCHEDULES.includes(raw))throw Error('Invalid Hafiz schedule');return raw;}
 if(key!==MEMORY_KEY)throw Error('Invalid Hafiz memory key');
 return serialize(parseMemory(raw));
}

// Graded evidence of one chapter, per verse and per civil day. Only results
// the existing rules call clean or to be redone count; doubtful ones do not.
const distinct=sessions=>{const byId=new Map();for(const r of sessions){byId.delete(r.id);byId.set(r.id,r);}return [...byId.values()];};
const assessed=(sessions,{surah,counts,now})=>distinct(sessions).filter(r=>r.surah===surah&&['memorization','exam'].includes(r.mode)&&r.to<=counts.length&&
  r.endedAt<=now&&Number.isFinite(new Date(r.endedAt).getTime())&&r.score!==null&&['stopped','completed'].includes(r.reason)&&
  r.total===counts.slice(r.from-1,r.to).reduce((a,b)=>a+b,0)&&r.errors.every(e=>validRef(e.location,surah,counts,r.from,r.to))).sort(order);
// Same grouping of error positions as the existing review rules.
const pointOf=e=>e.errorClass+':'+e.location.ayah+':'+(['added_word','skipped_passage'].includes(e.errorClass)?'verse':e.location.word);
// `only` restricts the result to some attempts, still graded in their context.
function evidence(rows,repeats,only=null){
 const verses=new Map(),single=new Set(),seen=new Set(repeats.map(r=>r.join('|')));
 rows.forEach((r,i)=>{
  if(only&&!only.has(r.id))return;
  let {grade,reason,targets}=classifyAttempt(r,{prior:rows.slice(0,i)});const alone=r.from===r.to;
  if(reason==='single-flag-to-verify'){
   const flag=r.errors.find(e=>e.state==='confirmed'&&e.disputed!==true);
   if(seen.has(r.id+'|'+pointOf(flag))){grade='again';targets=[flag.location.ayah];}
  }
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
// Apply graded days on top of a state. The day shared with evicted attempts is
// recomputed from the state before it; older days are already included.
function replay(entry,days){
 for(const [day,result] of [...(days??[])].sort(([a],[b])=>a-b)){
  if(!entry||day>entry.day)entry=applyDay(entry,day,result)??entry;
  else if(day===entry.day&&entry.before!==undefined)
   entry=applyDay(entry.before,day,{grade:Math.min(entry.grade,result.grade),settled:result.settled})??entry;
 }
 return entry??null;
}
const markOf=sessions=>sessions.length?[sessions[0].id,sessions[0].endedAt]:null;
const rowsOf=history=>(history?.spaced??[]).filter(row=>validCounts(row.surah,row.counts));
// No usable saved state, and older attempts are gone: start from the classic
// calendar, so that months of reviews are not thrown away. What the kept
// attempts already explain is not counted twice.
function classicStart(history,now){
 const sessions=history?.sessions??[],chapters=new Map();
 for(const {surah,counts,entries,last} of rowsOf(history)){
  if(last.endedAt>now)continue;
  const rows=assessed(sessions,{surah,counts,now}),{verses}=evidence(rows,[]),verseStates=new Map();
  const kept=new Map(spacedVerseReview(sessions,{surah,counts,now}).map(r=>[r.ayah,r.level]));
  for(const [ayah,level,due] of entries){
   const alone=rows.filter(r=>r.mode==='memorization'&&r.from===ayah&&r.to===ayah),days=verses.get(ayah);
   if(alone.length&&sessions.length<HISTORY_LIMIT)continue;
   let day=dayOfText(due)-(level?CLASSIC_DAYS[level-1]:0);
   if(!level){
    if(alone.some(r=>dayNumber(r.endedAt)===day))continue;
    verseStates.set(ayah,{stability:exact(reviewMemory(null,0,AGAIN).stability),difficulty:exact(reviewMemory(null,0,AGAIN).difficulty),day,grade:AGAIN,settled:false});
    continue;
   }
   const known=kept.get(ayah)??0,lost=level-known;
   // A kept failure alone already restarted the classic count.
   if(lost<1||days&&alone.some(r=>days.get(dayNumber(r.endedAt))?.grade===AGAIN))continue;
   const stability=CLASSIC_DAYS[lost-1];
   if(known&&days)day=Math.min(...days.keys())-stability;
   verseStates.set(ayah,{stability,difficulty:exact(reviewMemory(null,0,GOOD).difficulty),day,grade:GOOD,settled:true});
  }
  chapters.set(surah,{counts:[...counts],verses:verseStates});
 }
 return {...emptyState(),first:markOf(sessions),chapters};
}
function savedState(history,raw,now){
 let state=null;try{state=raw==null?null:parseMemory(raw);}catch{} // rebuilt
 return state&&JSON.stringify(state.first)===JSON.stringify(markOf(history?.sessions??[]))?state:classicStart(history,now);
}
const startOf=(state,{surah,counts})=>{const c=state.chapters.get(surah);return c&&sameCounts(c.counts,counts)?c.verses:new Map();};
// The history has already been checked by the caller.
function buildMemory(history,raw,now){
 const state=savedState(history,raw,now),today=dayNumber(now),chapters=new Map();
 let classic=null;
 for(const row of rowsOf(history)){
  if(row.last.endedAt>now)continue;
  const {verses,single}=evidence(assessed(history.sessions,{...row,now}),state.repeats),start=startOf(state,row),result=new Map();
  for(const ayah of [...new Set([...start.keys(),...row.entries.map(e=>e[0]),...single])].sort((a,b)=>a-b)){
   // A state dated after today (clock set back, damage) cannot be continued.
   let old=start.get(ayah);
   if(old&&old.day>today){classic??=classicStart(history,now);old=startOf(classic,row).get(ayah);}
   const entry=replay(old&&old.day<=today?old:null,verses.get(ayah));
   if(entry)result.set(ayah,entry);
  }
  chapters.set(row.surah,{counts:[...row.counts],verses:result});
 }
 return chapters;
}
// Move attempts that just left the history into the saved state.
function advanceState(before,after,raw,now){
 const state=savedState(before,raw,now),ids=new Set(after.sessions.map(r=>r.id));
 const gone=new Set((before?.sessions??[]).filter(r=>!ids.has(r.id)).map(r=>r.id)),chapters=new Map(state.chapters);
 const repeats=state.repeats.filter(([id])=>ids.has(id)),seen=new Set(repeats.map(r=>r.join('|')));
 // The save may just have added the reference this chapter lacked.
 const references=new Map([...rowsOf(before),...rowsOf(after)].map(row=>[row.surah,row]));
 if(gone.size)for(const row of references.values()){
  const rows=assessed(before.sessions,{...row,now});
  if(!rows.some(r=>gone.has(r.id)))continue;
  const {single}=evidence(rows,state.repeats),{verses}=evidence(rows,state.repeats,gone),start=startOf(state,row),result=new Map(start);
  for(const ayah of new Set([...start.keys(),...row.entries.map(e=>e[0]),...single])){
   const entry=replay(start.get(ayah),verses.get(ayah));
   if(entry)result.set(ayah,entry);
  }
  chapters.set(row.surah,{counts:[...row.counts],verses:result});
  // A kept error that repeats an evicted one stays a repetition, also when
  // it is disputed now and the dispute is cancelled later.
  rows.forEach((r,i)=>{
   if(gone.has(r.id))return;
   const prior=rows.slice(0,i).filter(p=>gone.has(p.id)||!p.errors.length);
   if(!prior.some(p=>gone.has(p.id)))return;
   for(const e of r.errors){
    if(e.state!=='confirmed')continue;
    const {disputed,...flag}=e,point=pointOf(e);
    if(seen.has(r.id+'|'+point)||classifyAttempt({...r,errors:[flag]},{prior}).reason!=='repeated-point')continue;
    seen.add(r.id+'|'+point);repeats.push([r.id,point]);
   }
  });
 }
 return {first:markOf(after.sessions),repeats,chapters};
}
const dueDay=(entry,retention)=>entry.settled?entry.day+intervalFor(entry.stability,retention,MAX_REVIEW_DAYS):entry.day;

// Called after the history itself is saved; `previous` is the history it
// replaced. A failure only costs precision: the state is then rebuilt from the
// classic calendar, and the saved attempt is never put at risk.
export function updateHafizMemory(storage,{previous=null,now=Date.now()}={}){
 try{
  const raw=storage.getItem(HISTORY_KEY);if(raw==null)return false;
  const after=JSON.parse(raw),saved=storage.getItem(MEMORY_KEY);
  const state=advanceState(previous===null?after:JSON.parse(previous),after,saved,now);
  const next=serialize(state,Math.min(...after.sessions.map(r=>dayNumber(r.endedAt))));
  if(next.length>RAW_LIMIT)return false;
  if(next!==saved)storage.setItem(MEMORY_KEY,next);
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
