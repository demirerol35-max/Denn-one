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
