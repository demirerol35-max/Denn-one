// Explicit Quran progress allowlist: never export account, GPS, tokens or audio cache.
export const QURAN_PROGRESS_KEYS=Object.freeze([
 'deen-quran-auto-position','deen-quran-last','deen-quran-favorites',
 'deen-quran-listening','deen-quran-daily-goal','deen-quran-goal-history',
 'deen-quran-reading-plan','deen-quran-plan-pages','deen-quran-plan-start',
 'deen-quran-khatm-history','deen-quran-reciter','deen-quran-speed',
 'deen-quran-follow','deen-quran-font','deen-quran-translation-language',
 'deen-quran-selected-surah','deen-quran-view-position','deen-quran-view',
 'deen-mushaf-layout','deen-mushaf-bookmarks-hafs','deen-mushaf-bookmarks-warsh',
 'deen-mushaf-position-hafs','deen-mushaf-position-warsh'
]);
export function collectQuranProgress(storage){
 const reading={};
 for(const key of QURAN_PROGRESS_KEYS){const value=storage.getItem(key);if(value!==null)reading[key]=value}
 return {reading};
}

 // Restore only explicitly permitted keys; absent entries leave existing progress intact.
export function restoreQuranProgress(storage,progress){
 const reading=progress?.reading;
 if(!reading||typeof reading!=='object'||Array.isArray(reading))throw new Error('Invalid Quran progress');
 const entries=Object.entries(reading);
 const allowed=new Set(QURAN_PROGRESS_KEYS);
 for(const [key,value] of entries){
  if(!allowed.has(key)||typeof value!=='string'||value.length>500000)throw new Error('Invalid Quran progress entry');
 }
 const previous=entries.map(([key])=>[key,storage.getItem(key)]);
 try{for(const [key,value] of entries)storage.setItem(key,value)}
 catch(error){
  for(const [key,value] of previous){try{if(value===null)storage.removeItem(key);else storage.setItem(key,value)}catch{}}
  throw error;
 }
 return entries.length;
}
