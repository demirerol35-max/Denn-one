// Explicit Quran progress allowlist: never export account, GPS, tokens or audio cache.
export const QURAN_PROGRESS_KEYS=Object.freeze([
 'deen-quran-auto-position','deen-quran-last','deen-quran-favorites',
 'deen-quran-listening','deen-quran-daily-goal','deen-quran-goal-history',
 'deen-quran-reading-plan','deen-quran-plan-pages','deen-quran-plan-start',
 'deen-quran-khatm-history','deen-quran-reciter','deen-quran-speed',
 'deen-quran-follow','deen-quran-font','deen-quran-translation-language',
 'deen-quran-selected-surah','deen-quran-view-position','deen-quran-view',
 'deen-mushaf-layout'
]);
export function collectQuranProgress(storage){
 const reading={};
 for(const key of QURAN_PROGRESS_KEYS){const value=storage.getItem(key);if(value!==null)reading[key]=value}
 return {reading};
}
