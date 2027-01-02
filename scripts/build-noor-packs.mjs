// Builds Noor content packs from official QuranEnc API answers, verbatim.
//   node scripts/build-noor-packs.mjs <folder with <key>.json> <YYYY-MM-DD retrieved>
//     writes data/noor-*.json (tests/fixtures/noor-packs/ without the publishers' answers) and prints the SHA-256 to review in noor-sources.mjs
// Run by hand only: the application and its tests never call QuranEnc.
// Freshness is checked by scripts/verify-noor-release.mjs --online.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {NOOR_EDITIONS,noorHeld,noorBlocked,noorMayOpen} from '../noor-sources.mjs';
import {NOOR_SURAH_LENGTHS} from '../noor-surah-lengths.mjs';

export const sha256=value=>createHash('sha256').update(value).digest('hex');
export const sourceUrl=(key,surah)=>'https://quranenc.com/api/v1/translation/sura/'+key+'/'+surah;
// Fingerprint of everything the publisher wrote for a surah, held parts included.
export const sourceFingerprint=rows=>sha256(JSON.stringify(rows.map(r=>[Number(r.sura),Number(r.aya),r.translation,r.footnotes||''])));
export function packVerses(rows,surah,entry){
 if(noorBlocked(entry,surah))throw Error(entry.key+' '+surah+': reported error not resolved by the publisher');
 if(!Array.isArray(rows)||rows.length!==NOOR_SURAH_LENGTHS[surah-1])throw Error('Wrong number of verses in surah '+surah);
 return rows.map((row,i)=>{
  if(Number(row.sura)!==surah||Number(row.aya)!==i+1||typeof row.translation!=='string'||!row.translation.trim())throw Error('Unexpected verse in '+surah+':'+(i+1));
  const parts={text:row.translation,...(row.footnotes?{notes:row.footnotes}:{})},held=Object.keys(parts).filter(part=>noorHeld(entry,surah,i+1,part));
  for(const part of held)delete parts[part];
  return {aya:i+1,...parts,...(held.length?{held}:{})};
 });
}
export const packText=(entry,provenance,surahs)=>JSON.stringify({schema:2,edition:entry.key,version:entry.version,provenance,surahs},null,1)+'\n';

if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
 const [folder,retrieved]=process.argv.slice(2);
 if(!folder||!/^\d{4}-\d\d-\d\d$/.test(retrieved??''))throw Error('Folder and retrieval date expected');
 const write=(entry,provenance,surahs)=>{const text=packText(entry,provenance,surahs);writeFileSync(new URL('../'+(noorMayOpen()?entry.path:entry.path.replace('data/','tests/fixtures/noor-packs/')),import.meta.url),text);console.log(entry.key,sha256(text))};
 for(const entry of NOOR_EDITIONS.filter(e=>e.status==='ready'&&e.kind!=='quran')){
  const rows=JSON.parse(readFileSync(folder+'/'+entry.key+'.json','utf8')).result;
  write(entry,{source:sourceUrl(entry.key,1),retrieved,sha256:{1:sourceFingerprint(rows)}},{1:packVerses(rows,1,entry)});
 }
 // The Quran text comes from the application's own pinned reference, never from a network.
 const quran=NOOR_EDITIONS.find(e=>e.kind==='quran'),reference=readFileSync(new URL('../tilawa-assets/quran.json',import.meta.url));
 write(quran,{source:'tilawa-assets/quran.json',retrieved,sha256:{1:sha256(reference)}},{1:JSON.parse(reference).filter(v=>v.surah===1).map((v,i)=>({aya:i+1,text:v.text_uthmani.replace(/^\uFEFF/,'')}))});
}
