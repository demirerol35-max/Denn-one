// Stable source identifiers only. No account data, free text or timestamps.
import {QURAN_DUAS} from './duas-quran.mjs';
import {DAILY_DUAS} from './duas-daily.mjs';
export const DUA_FAVORITES_KEY='deen-dua-favorites';
export const DUA_REFS=Object.freeze(['20:114','2:201','7:23','2:250','14:41','21:87','23:118','28:24','25:74','3:8',...QURAN_DUAS.map(item=>item.ref),...DAILY_DUAS.map(item=>item.ref)]);
export const LEGACY_DUA_REFS=Object.freeze({duasFull0:'20:114',duasFull3:'2:201',duasFull6:'7:23',duasFull9:'2:250',duasFull12:'14:41'});
export function sanitizeDuaFavorites(raw){
 if(typeof raw!=='string'||raw.length>10000)throw Error('Invalid invocation favorites');
 const parsed=JSON.parse(raw);
 if(!Array.isArray(parsed)||parsed.length>114*286||parsed.some(ref=>typeof ref!=='string'||! /^(?:\d{1,3}:\d{1,3}|(?:bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah|hisn):\d{1,5}[a-z]?-[a-z]{1,24})$/.test(ref)))throw Error('Invalid invocation favorites');
 return JSON.stringify([...new Set(parsed.filter(ref=>DUA_REFS.includes(ref)))]);
}
export function readDuaFavorites(storage){
 try{return JSON.parse(sanitizeDuaFavorites(storage?.getItem(DUA_FAVORITES_KEY)??'[]'))}catch{return []}
}
export function toggleDuaFavorite(storage,ref){
 if(!DUA_REFS.includes(ref)||!storage)throw Error('Unknown invocation');
 const favorites=readDuaFavorites(storage),next=favorites.includes(ref)?favorites.filter(x=>x!==ref):[...favorites,ref];
 storage.setItem(DUA_FAVORITES_KEY,JSON.stringify(next));return next;
}
export const DUA_LATIN=Object.freeze({
 ...Object.fromEntries(QURAN_DUAS.map(item=>[item.ref,item.latin])),
 ...Object.fromEntries(DAILY_DUAS.map(item=>[item.ref,item.latin])),
 '20:114':'Rabbi zidnī ʿilmā',
 '2:201':'Rabbanā ātinā fī d-dunyā ḥasanatan wa fī l-ākhirati ḥasanatan wa qinā ʿadhāba n-nār',
 '7:23':'Rabbanā ẓalamnā anfusanā wa in lam taghfir lanā wa tarḥamnā lanakūnanna mina l-khāsirīn',
 '2:250':'Rabbanā afrigh ʿalaynā ṣabran wa thabbit aqdāmanā wanṣurnā ʿalā l-qawmi l-kāfirīn',
 '14:41':'Rabbanā ghfir lī wa li-wālidayya wa li-l-muʾminīna yawma yaqūmu l-ḥisāb',
 '21:87':'Lā ilāha illā anta subḥānaka innī kuntu mina ẓ-ẓālimīn',
 '23:118':'Rabbi ghfir warḥam wa anta khayru r-rāḥimīn',
 '28:24':'Rabbi innī limā anzalta ilayya min khayrin faqīr',
 '25:74':'Rabbanā hab lanā min azwājinā wa dhurriyyātinā qurrata aʿyunin wajʿalnā li-l-muttaqīna imāmā',
 '3:8':'Rabbanā lā tuzigh qulūbanā baʿda idh hadaytanā wa hab lanā min ladunka raḥmatan innaka anta l-wahhāb'
});
