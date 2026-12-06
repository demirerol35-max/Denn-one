// Search normalization only; never modify the displayed Quran text.
export function normalizeQuranSearch(value){
 return String(value??'').normalize('NFKD').toLowerCase().replace(/ı/g,'i').replace(/\p{M}/gu,'').replace(/[ـ]/g,'').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x6f0)).replace(/\s+/g,' ').trim();
}
export function matchesQuranSearch(query,fields){
 const tokens=normalizeQuranSearch(query).split(' ').filter(Boolean);
 const normalized=fields.map(normalizeQuranSearch);
 return tokens.every(token=>normalized.some(field=>field.includes(token)));
}
export function parseQuranReference(query){
 const match=normalizeQuranSearch(query).match(/^(\d{1,3})\s*[:.]\s*(\d{1,3})$/);
 if(!match)return null;
 const surah=Number(match[1]),verse=Number(match[2]);
 return surah>=1&&surah<=114&&verse>=1&&verse<=286?{surah,verse}:null;
}

// Search only validated records supplied by the existing Quran data layer.
export function searchQuranRecords(query,records,{limit=100}={}){
 if(!normalizeQuranSearch(query)||!Array.isArray(records))return [];
 const results=[],seen=new Set(),max=Math.min(200,Math.max(1,Number.isInteger(limit)?limit:100));
 for(const record of records){
  if(!Number.isInteger(record?.surah)||record.surah<1||record.surah>114||!Array.isArray(record.arabic?.ayahs))continue;
  for(const [i,ayah] of record.arabic.ayahs.entries()){
   const verse=ayah.numberInSurah;if(!Number.isInteger(verse)||verse!==i+1)continue;
   const arabic=ayah.text,transliteration=record.transliteration?.ayahs?.[i]?.text,translation=record.translation?.ayahs?.[i]?.text;
   const key=record.surah+':'+verse;if(seen.has(key)||!matchesQuranSearch(query,[arabic,transliteration,translation]))continue;
   seen.add(key);results.push({surah:record.surah,verse,arabic,transliteration,translation});if(results.length>=max)return results;
  }
 }
 return results;
}

export async function searchSavedQuran(query,language,{cacheStorage=globalThis.caches,limit=100}={}){
 const {listSavedSurahs,readSurahOffline}=await import('./quran-offline.mjs');
 const selected=language==='ar'?'fr':language;
 const entries=await listSavedSurahs({cacheStorage});
 const records=[];
 for(const entry of entries){if(!entry.valid||entry.language!==selected)continue;const copy=await readSurahOffline(entry.surah,entry.language,{cacheStorage});if(copy)records.push(language==='ar'?{surah:copy.record.surah,arabic:copy.record.arabic}:copy.record)}
 return {results:searchQuranRecords(query,records,{limit}),searchedSurahs:records.length,totalSurahs:114};
}
