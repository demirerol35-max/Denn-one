import {HAFIZ_VERSE_TOTALS} from './recitation-core.mjs';
import {localDay,shiftDay} from './prayer-journal.mjs';

export const QURAN_GOAL_KEY='deen-quran-daily-goal';
export const QURAN_GOAL_HISTORY_KEY='deen-quran-goal-history';
const validTarget=n=>Number.isInteger(n)&&n>=1&&n<=6236;
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function validGoalVerse(key){
 if(typeof key!=='string'||!/^([1-9]\d{0,2}):([1-9]\d{0,2})$/.test(key))return false;
 const [chapter,verse]=key.split(':').map(Number);
 return key===chapter+':'+verse&&verse<=HAFIZ_VERSE_TOTALS[chapter-1];
}

function boundedHistory(history){
 return Object.fromEntries(Object.entries(history).sort(([a],[b])=>b.localeCompare(a)).slice(0,366));
}

// Exact confirmed references take precedence over a summary for the same date.
// A summary alone cannot tell us whether the next verse was already counted.
export function readQuranGoal(storage,today=localDay()){
 let partial=false;
 function read(key){
  try{
   const raw=storage.getItem(key);
   if(raw===null)return null;
   const value=JSON.parse(raw);
   if(!record(value))throw Error('Invalid reading goal storage');
   return value;
  }catch{partial=true;return null;}
 }
 const saved=read(QURAN_GOAL_KEY),rawHistory=read(QURAN_GOAL_HISTORY_KEY);
 const history=Object.fromEntries(Object.entries(rawHistory||{}).filter(([day,n])=>shiftDay(day,0)&&Number.isInteger(n)&&n>=0&&n<=6236));
 let savedDay=null,verses=[];
 if(saved){
  if(typeof saved.day!=='string'||!shiftDay(saved.day,0)||!Array.isArray(saved.verses)||saved.day>today)partial=true;
  else{
   savedDay=saved.day;
   const exact=[...new Set(saved.verses.filter(validGoalVerse))];
   history[savedDay]=exact.length;
   if(savedDay===today)verses=exact;
  }
 }
 if(!shiftDay(today,0))partial=true;
 const count=history[today]||0;
 if(savedDay!==today&&count>0)partial=true;
 return {day:today,target:validTarget(saved?.target)?saved.target:10,verses,count,history,partial,writable:!partial,savedDay};
}

// Archive the previous exact day before replacing it. The daily record is
// authoritative if the subsequent summary write is interrupted. Never reset
// an unreadable record, or invent verse identities from a stored total.
export function updateQuranGoal(storage,change,today=localDay()){
 const state=readQuranGoal(storage,today);
 if(!state.writable)throw Error('Reading goal unavailable');
 const {target=state.target,verse}=change;
 if(!validTarget(target)||(verse!==undefined&&!validGoalVerse(verse)))throw Error('Invalid reading goal change');
 const verses=[...state.verses];
 if(verse!==undefined&&!verses.includes(verse))verses.push(verse);
 if(state.savedDay&&state.savedDay!==today){
  storage.setItem(QURAN_GOAL_HISTORY_KEY,JSON.stringify(boundedHistory(state.history)));
 }
 storage.setItem(QURAN_GOAL_KEY,JSON.stringify({target,day:today,verses}));
 state.history[today]=verses.length;
 storage.setItem(QURAN_GOAL_HISTORY_KEY,JSON.stringify(boundedHistory(state.history)));
}
