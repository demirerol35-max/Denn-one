// An absent list is a new reading; malformed or pending storage is not.
export function normalizeKhatmPages(pages){
 return [...new Set(pages.filter(n=>Number.isInteger(n)&&n>=1&&n<=604))];
}
export function readKhatmPages(storage){
 try{
  if(storage.getItem('deen-quran-khatm-pending')!==null)return null;
  const raw=storage.getItem('deen-quran-plan-pages');
  if(raw===null)return [];
  const pages=JSON.parse(raw);
  return Array.isArray(pages)?normalizeKhatmPages(pages):null;
 }catch{return null;}
}


const HISTORY='deen-quran-khatm-history',PAGES='deen-quran-plan-pages',
 START='deen-quran-plan-start',PENDING='deen-quran-khatm-pending',
 BASELINE='deen-khatm-day-v1',DURATION='deen-quran-reading-plan';
const FIELDS={history:HISTORY,pages:PAGES,start:START,baseline:BASELINE};
const validDay=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&
 Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
const validStart=value=>value===null||validDay(value);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function validHistory(history){
 return Array.isArray(history)&&history.length<=366&&history.every(entry=>entry&&typeof entry==='object'&&
  !Array.isArray(entry)&&validDay(entry.completed)&&(!Object.hasOwn(entry,'started')||validStart(entry.started)));
}
function parseHistory(raw){
 const history=raw===null?[]:JSON.parse(raw);
 if(!validHistory(history))throw Error('Khatm history unavailable');
 return history;
}
function complete(raw){
 const pages=JSON.parse(raw);
 return Array.isArray(pages)&&normalizeKhatmPages(pages).length===604;
}
function rawState(storage){
 return {...Object.fromEntries(Object.entries(FIELDS).map(([field,key])=>[field,storage.getItem(key)])),duration:storage.getItem(DURATION)};
}
function validBefore(before){
 return before&&Object.keys(before).length===5&&['history','pages','start','baseline','duration'].every(k=>Object.hasOwn(before,k)&&
  (before[k]===null||typeof before[k]==='string'))&&complete(before.pages)&&validStart(before.start);
}
export function hasKhatmPending(storage){
 try{return storage.getItem(PENDING)!==null;}catch{return false;}
}
export function readKhatmHistory(storage){
 try{
  if(storage.getItem(PENDING)!==null)return null;
  return parseHistory(storage.getItem(HISTORY));
 }catch{return null;}
}
// The stored "completed" date is the date the archive was created, not
// necessarily the day the last page was read. Keep save order and duplicates.
export const KHATM_HISTORY_BATCH=10;
export function khatmArchiveHistoryPage(history,limit=KHATM_HISTORY_BATCH){
 if(!validHistory(history))return null;
 const n=Number.isInteger(limit)&&limit>0?Math.min(limit,366):KHATM_HISTORY_BATCH;
 const entries=history.slice(-n).reverse().map(entry=>({archived:entry.completed,planStart:entry.started??null}));
 return {total:history.length,remaining:history.length-entries.length,entries};
}
// Raw values are a short-lived consent snapshot, not an additional data store.
export function khatmArchiveCandidate(storage){
 try{
  if(storage.getItem(PENDING)!==null)return null;
  const before=rawState(storage);
  if(!validBefore(before))return null;
  parseHistory(before.history);
  return before;
 }catch{return null;}
}
function appendArchive(history,entry){return [...history,entry].slice(-366);}
function expectedHistory(before,day){
 return appendArchive(parseHistory(before.history),{completed:day,started:before.start});
}
const invalid=()=>Error('Invalid or conflicting Khatm recovery');
// Validate the entire pending transaction and the current storage before writing.
// The prefix check recognizes every interrupted write in the original order.
function recoverVersion2(current,v){
 if(!validBefore(v.before)||!same(expectedHistory(v.before,v.start),v.history)||current.duration!==v.before.duration)throw invalid();
 const after={...current,history:JSON.stringify(v.history),pages:'[]',start:v.start,baseline:null};
 const fields=Object.keys(FIELDS);
 const compatible=Array.from({length:fields.length+1},(_,i)=>i).some(i=>
  fields.every((field,j)=>current[field]===(j<i?after[field]:v.before[field])));
 if(!compatible)throw invalid();
 return after;
}
function recoverLegacy(current,v){
 // Legacy records contain only the intended result, so accept only the two
 // possible history states and a complete list or an already-reset empty list.
 const history=parseHistory(current.history),last=v.history.at(-1),pages=JSON.parse(current.pages);
 const sameHistory=same(history,v.history);
 const alreadyReset=Array.isArray(pages)&&pages.length===0;
 if(!Array.isArray(pages)||(!complete(current.pages)&&!alreadyReset)||
  (!sameHistory&&!same(appendArchive(history,last),v.history))||
  (alreadyReset&&!sameHistory)||!validStart(current.start)||
  (current.start!==null&&current.start!==v.start&&current.start!==(last.started??null)))throw invalid();
 return {...current,history:JSON.stringify(v.history),pages:'[]',start:v.start,baseline:null};
}
export function recoverKhatmRestart(storage){
 const raw=storage.getItem(PENDING);if(raw===null)return false;
 const v=JSON.parse(raw);
 if(!v||!validHistory(v.history)||v.history.length===0||!Array.isArray(v.pages)||v.pages.length!==0||!validDay(v.start))throw invalid();
 const current=rawState(storage);
 const after=v.version===2?recoverVersion2(current,v):v.version===undefined?recoverLegacy(current,v):null;
 if(!after)throw invalid();
 const expected={...current};
 for(const [field,key] of Object.entries(FIELDS)){
  if(storage.getItem(PENDING)!==raw||!same(rawState(storage),expected))throw invalid();
  if(expected[field]===after[field])continue;
  if(after[field]===null)storage.removeItem(key);else storage.setItem(key,after[field]);
  expected[field]=after[field];
 }
 if(storage.getItem(PENDING)!==raw||!same(rawState(storage),after))throw invalid();
 storage.removeItem(PENDING);return true;
}
export function restartKhatm(storage,before,day){
 const current=khatmArchiveCandidate(storage);
 if(!current||!before||!validDay(day)||!same(current,before))throw Error('Khatm changed before confirmation');
 // A durable journal is written first. Failure at any subsequent write leaves
 // a recoverable record, never another completion or a blank history.
 const next={version:2,before:current,history:expectedHistory(current,day),pages:[],start:day};
 storage.setItem(PENDING,JSON.stringify(next));
 recoverKhatmRestart(storage);
}
