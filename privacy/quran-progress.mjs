// Explicit Quran progress allowlist: never export account, GPS, tokens or audio cache.
import {HISTORY_KEY,REMOTE_DRAFT_KEY,sanitizeRecitationBackup} from '../recitation-core.mjs';
import {DUA_FAVORITES_KEY,sanitizeDuaFavorites} from '../duas-preferences.mjs';
const recitationKeys=new Set([HISTORY_KEY,REMOTE_DRAFT_KEY]);
export const QURAN_PROGRESS_KEYS=Object.freeze([
 'deen-quran-auto-position','deen-quran-last','deen-quran-favorites',
 'deen-quran-listening','deen-quran-daily-goal','deen-quran-goal-history',
 'deen-quran-reading-plan','deen-quran-plan-pages','deen-quran-plan-start',
 'deen-quran-khatm-history','deen-quran-reciter','deen-quran-speed',
 'deen-quran-follow','deen-quran-font','deen-quran-translation-language',
 'deen-quran-selected-surah','deen-quran-view-position','deen-quran-view',
 'deen-mushaf-layout','deen-mushaf-bookmarks-hafs','deen-mushaf-bookmarks-warsh',
 'deen-mushaf-position-hafs','deen-mushaf-position-warsh',HISTORY_KEY,REMOTE_DRAFT_KEY,DUA_FAVORITES_KEY
]);
export function collectQuranProgress(storage){
 if(storage.getItem('deen-quran-khatm-pending'))throw new Error('Finish Khatm recovery before backup');
 const reading={};
 for(const key of QURAN_PROGRESS_KEYS){const value=storage.getItem(key);if(value!==null)reading[key]=key===DUA_FAVORITES_KEY?sanitizeDuaFavorites(value):recitationKeys.has(key)?sanitizeRecitationBackup(key,value):value}
 return {reading};
}

 // Restore only explicitly permitted keys; absent entries leave existing progress intact.
export function restoreQuranProgress(storage,progress){
 if(storage.getItem('deen-quran-khatm-pending'))throw new Error('Finish Khatm recovery before restore');
 const reading=progress?.reading;
 if(!reading||typeof reading!=='object'||Array.isArray(reading))throw new Error('Invalid Quran progress');
 let entries=Object.entries(reading);
 if(JSON.stringify(reading).length>500000)throw new Error('Backup too large');
 const allowed=new Set(QURAN_PROGRESS_KEYS);
 for(const [key,value] of entries){
  if(!allowed.has(key)||typeof value!=='string'||value.length>500000)throw new Error('Invalid Quran progress entry');
 }
 // Validate and canonicalize all incoming recitation data before any write.
 entries=entries.map(([key,value])=>[key,key===DUA_FAVORITES_KEY?sanitizeDuaFavorites(value):recitationKeys.has(key)?sanitizeRecitationBackup(key,value):value]);
 const previous=entries.map(([key])=>[key,storage.getItem(key)]);
 try{for(const [key,value] of entries)storage.setItem(key,value)}
 catch(error){
  // Remove newly written values first to release quota before restoring originals.
  for(const [key] of previous)storage.removeItem(key);
  for(const [key,value] of previous)if(value!==null)storage.setItem(key,value);
  throw error;
 }
 return entries.length;
}
