// Explicit Quran progress allowlist: never export account, GPS, tokens or audio cache.
import {HISTORY_KEY,REMOTE_DRAFT_KEY,sanitizeRecitationBackup} from '../recitation-core.mjs';
import {MEMORY_KEY,SCHEDULE_KEY,sanitizeHafizMemory} from '../hafiz-memory.mjs';
import {KHATM_GOAL_KEY,KHATM_LOG_KEY,KHATM_RESTORE_KEYS,restoreKhatm,sanitizeKhatmPlan} from '../khatm-plan.mjs';
import {recoverKhatmWrites} from '../khatm-progress.mjs';
import {DUA_FAVORITES_KEY,sanitizeDuaFavorites} from '../duas-preferences.mjs';
import {PROPHET_BOOK_KEY,PROPHET_BOOK_SIZE_KEY,normalizeBookPage,normalizeBookSize} from '../prophet-book.mjs';
import {NUH_CHAPTERS,NUH_BOOK_KEY,NUH_BOOK_SIZE_KEY} from '../prophet-nuh.mjs';
import {IBRAHIM_CHAPTERS,IBRAHIM_BOOK_KEY,IBRAHIM_BOOK_SIZE_KEY} from '../prophet-ibrahim.mjs';
import {MUSA_CHAPTERS,MUSA_BOOK_KEY,MUSA_BOOK_SIZE_KEY} from '../prophet-musa.mjs';
import {ISA_CHAPTERS,ISA_BOOK_KEY,ISA_BOOK_SIZE_KEY} from '../prophet-isa.mjs';
import {YUSUF_CHAPTERS,YUSUF_BOOK_KEY,YUSUF_BOOK_SIZE_KEY} from '../prophet-yusuf.mjs';
import {YUNUS_CHAPTERS,YUNUS_BOOK_KEY,YUNUS_BOOK_SIZE_KEY} from '../prophet-yunus.mjs';
import {MUHAMMAD_CHAPTERS,MUHAMMAD_BOOK_KEY,MUHAMMAD_BOOK_SIZE_KEY} from '../prophet-muhammad.mjs';
import {SULAYMAN_CHAPTERS,SULAYMAN_BOOK_KEY,SULAYMAN_BOOK_SIZE_KEY} from '../prophet-sulayman.mjs';
import {DAWUD_CHAPTERS,DAWUD_BOOK_KEY,DAWUD_BOOK_SIZE_KEY} from '../prophet-dawud.mjs';
import {AYYUB_CHAPTERS,AYYUB_BOOK_KEY,AYYUB_BOOK_SIZE_KEY} from '../prophet-ayyub.mjs';
import {ZAKARIYA_CHAPTERS,ZAKARIYA_BOOK_KEY,ZAKARIYA_BOOK_SIZE_KEY} from '../prophet-zakariya.mjs';
import {SALIH_CHAPTERS,SALIH_BOOK_KEY,SALIH_BOOK_SIZE_KEY} from '../prophet-salih.mjs';
import {HUD_CHAPTERS,HUD_BOOK_KEY,HUD_BOOK_SIZE_KEY} from '../prophet-hud.mjs';
import {SHUAYB_CHAPTERS,SHUAYB_BOOK_KEY,SHUAYB_BOOK_SIZE_KEY} from '../prophet-shuayb.mjs';
import {ILYAS_CHAPTERS,ILYAS_BOOK_KEY,ILYAS_BOOK_SIZE_KEY} from '../prophet-ilyas.mjs';
// The review calendar choice, the derived estimates and the personal reading
// programme (goal and dated record, never the pages themselves) are optional. Damaged,
// they are left out and never block a backup or a restore of real progress.
const khatmKeys=new Set([KHATM_GOAL_KEY,KHATM_LOG_KEY]);
const optionalKeys=new Set([MEMORY_KEY,SCHEDULE_KEY,...khatmKeys]);
const sanitizeOptional=(key,value)=>khatmKeys.has(key)?sanitizeKhatmPlan(key,value):sanitizeHafizMemory(key,value);
const readable=(key,value)=>{try{sanitizeOptional(key,value);return true;}catch{return false;}};
const recitationKeys=new Set([HISTORY_KEY,REMOTE_DRAFT_KEY]);
function sanitizeProgressEntry(key,value){
 if(key===DUA_FAVORITES_KEY)return sanitizeDuaFavorites(value);
 if(optionalKeys.has(key))return sanitizeOptional(key,value);
 if(recitationKeys.has(key))return sanitizeRecitationBackup(key,value);
 if(key===PROPHET_BOOK_KEY&&String(normalizeBookPage(value))!==value)throw Error('Invalid book page');
 if(key===NUH_BOOK_KEY&&String(normalizeBookPage(value,NUH_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===IBRAHIM_BOOK_KEY&&String(normalizeBookPage(value,IBRAHIM_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===MUSA_BOOK_KEY&&String(normalizeBookPage(value,MUSA_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===ISA_BOOK_KEY&&String(normalizeBookPage(value,ISA_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===YUSUF_BOOK_KEY&&String(normalizeBookPage(value,YUSUF_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===YUNUS_BOOK_KEY&&String(normalizeBookPage(value,YUNUS_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===MUHAMMAD_BOOK_KEY&&String(normalizeBookPage(value,MUHAMMAD_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===SULAYMAN_BOOK_KEY&&String(normalizeBookPage(value,SULAYMAN_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===DAWUD_BOOK_KEY&&String(normalizeBookPage(value,DAWUD_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===AYYUB_BOOK_KEY&&String(normalizeBookPage(value,AYYUB_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===ZAKARIYA_BOOK_KEY&&String(normalizeBookPage(value,ZAKARIYA_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===SALIH_BOOK_KEY&&String(normalizeBookPage(value,SALIH_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===HUD_BOOK_KEY&&String(normalizeBookPage(value,HUD_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===SHUAYB_BOOK_KEY&&String(normalizeBookPage(value,SHUAYB_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if(key===ILYAS_BOOK_KEY&&String(normalizeBookPage(value,ILYAS_CHAPTERS.length))!==value)throw Error('Invalid book page');
 if((key===PROPHET_BOOK_SIZE_KEY||key===NUH_BOOK_SIZE_KEY||key===IBRAHIM_BOOK_SIZE_KEY||key===MUSA_BOOK_SIZE_KEY||key===ISA_BOOK_SIZE_KEY||key===YUSUF_BOOK_SIZE_KEY||key===YUNUS_BOOK_SIZE_KEY||key===MUHAMMAD_BOOK_SIZE_KEY||key===SULAYMAN_BOOK_SIZE_KEY||key===DAWUD_BOOK_SIZE_KEY||key===AYYUB_BOOK_SIZE_KEY||key===ZAKARIYA_BOOK_SIZE_KEY||key===SALIH_BOOK_SIZE_KEY||key===HUD_BOOK_SIZE_KEY||key===SHUAYB_BOOK_SIZE_KEY||key===ILYAS_BOOK_SIZE_KEY)&&normalizeBookSize(value)!==value)throw Error('Invalid book text size');
 return value;
}
export const QURAN_PROGRESS_KEYS=Object.freeze([
 'deen-quran-auto-position','deen-quran-last','deen-quran-favorites',
 'deen-quran-listening','deen-quran-daily-goal','deen-quran-goal-history',
 'deen-quran-reading-plan','deen-quran-plan-pages','deen-quran-plan-start',
 'deen-quran-khatm-history',KHATM_GOAL_KEY,KHATM_LOG_KEY,'deen-quran-reciter','deen-quran-speed',
 'deen-quran-follow','deen-quran-font','deen-quran-translation-language',
 'deen-quran-selected-surah','deen-quran-view-position','deen-quran-view',
 'deen-mushaf-layout','deen-mushaf-bookmarks-hafs','deen-mushaf-bookmarks-warsh',
 'deen-mushaf-position-hafs','deen-mushaf-position-warsh',HISTORY_KEY,SCHEDULE_KEY,MEMORY_KEY,REMOTE_DRAFT_KEY,DUA_FAVORITES_KEY,PROPHET_BOOK_KEY,PROPHET_BOOK_SIZE_KEY,NUH_BOOK_KEY,NUH_BOOK_SIZE_KEY,IBRAHIM_BOOK_KEY,IBRAHIM_BOOK_SIZE_KEY,MUSA_BOOK_KEY,MUSA_BOOK_SIZE_KEY,ISA_BOOK_KEY,ISA_BOOK_SIZE_KEY,YUSUF_BOOK_KEY,YUSUF_BOOK_SIZE_KEY,YUNUS_BOOK_KEY,YUNUS_BOOK_SIZE_KEY,MUHAMMAD_BOOK_KEY,MUHAMMAD_BOOK_SIZE_KEY,SULAYMAN_BOOK_KEY,SULAYMAN_BOOK_SIZE_KEY,DAWUD_BOOK_KEY,DAWUD_BOOK_SIZE_KEY,AYYUB_BOOK_KEY,AYYUB_BOOK_SIZE_KEY,ZAKARIYA_BOOK_KEY,ZAKARIYA_BOOK_SIZE_KEY,SALIH_BOOK_KEY,SALIH_BOOK_SIZE_KEY,HUD_BOOK_KEY,HUD_BOOK_SIZE_KEY,SHUAYB_BOOK_KEY,SHUAYB_BOOK_SIZE_KEY,ILYAS_BOOK_KEY,ILYAS_BOOK_SIZE_KEY
]);
export function collectQuranProgress(storage){
 if(!recoverKhatmWrites(storage)||storage.getItem('deen-quran-khatm-pending'))throw new Error('Finish Khatm recovery before backup');
 const reading={};let memory=null;
 for(const key of QURAN_PROGRESS_KEYS){const value=storage.getItem(key);if(value!==null){
  if(optionalKeys.has(key)&&!readable(key,value))continue;
  if(key===MEMORY_KEY){memory=sanitizeProgressEntry(key,value);continue}
  reading[key]=sanitizeProgressEntry(key,value)}}
 if(memory!==null&&JSON.stringify({...reading,[MEMORY_KEY]:memory}).length<=450000)reading[MEMORY_KEY]=memory;
 return {reading};
}

 // Validate a decrypted backup without reading or writing device storage.
export function validateQuranProgress(progress){
 const reading=progress?.reading;
 if(!reading||typeof reading!=='object'||Array.isArray(reading))throw new Error('Invalid Quran progress');
 const entries=Object.entries(reading).filter(([key,value])=>!optionalKeys.has(key)||readable(key,value));
 if(JSON.stringify(Object.fromEntries(entries)).length>500000)throw new Error('Backup too large');
 const allowed=new Set(QURAN_PROGRESS_KEYS);
 for(const [key,value] of entries){
  if(!allowed.has(key)||typeof value!=='string'||value.length>500000)throw new Error('Invalid Quran progress entry');
 }
 // Validate and canonicalize all incoming recitation data before any write.
 return entries.map(([key,value])=>[key,sanitizeProgressEntry(key,value)]);
}
// Restore only explicitly permitted keys; absent entries leave existing progress intact.
export function restoreQuranProgress(storage,progress){
 if(!recoverKhatmWrites(storage)||storage.getItem('deen-quran-khatm-pending'))throw new Error('Finish Khatm recovery before restore');
 const all=validateQuranProgress(progress),khatm=all.filter(([key])=>KHATM_RESTORE_KEYS.includes(key));
 const entries=all.filter(([key])=>!KHATM_RESTORE_KEYS.includes(key));
 const previous=new Map(entries.map(([key])=>[key,storage.getItem(key)]));
 const written=[];
 try{
  for(const [key,value] of entries){
   if(previous.get(key)===value)continue;
   storage.setItem(key,value);written.push(key);
  }
  // Pages, programme and dated record change together, or not at all.
  restoreKhatm(storage,khatm);
  // Estimates computed from another history no longer apply.
  const restored=new Map(entries);
  if(restored.has(HISTORY_KEY)&&!restored.has(MEMORY_KEY)&&previous.get(HISTORY_KEY)!==restored.get(HISTORY_KEY)&&
     storage.getItem(MEMORY_KEY)!==null)storage.removeItem(MEMORY_KEY);
 }catch(error){
  // A failed Storage.setItem is atomic. Never remove untouched entries, even
  // if the first write failed. Free quota only for successful writes.
  const rollbackErrors=[];
  for(const key of written)try{storage.removeItem(key)}catch(e){rollbackErrors.push(e)}
  for(const key of written)if(previous.get(key)!==null)try{storage.setItem(key,previous.get(key))}catch(e){rollbackErrors.push(e)}
  if(rollbackErrors.length)throw new AggregateError([error,...rollbackErrors],'Backup restore rollback incomplete');
  throw error;
 }
 return all.length;
}
