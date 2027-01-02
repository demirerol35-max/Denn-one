// Builds Noor content packs from official QuranEnc API answers, verbatim.
//   node scripts/build-noor-packs.mjs <folder with <key>.json>   writes data/noor-*.json, prints SHA-256
//   node scripts/build-noor-packs.mjs --check-updates            asks QuranEnc for the current versions
// Run by hand only: the application and its tests never call QuranEnc.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {NOOR_EDITIONS} from '../noor-sources.mjs';

export function packVerses(rows,surah){
 return rows.map((row,i)=>{
  if(Number(row.sura)!==surah||Number(row.aya)!==i+1||typeof row.translation!=='string'||!row.translation.trim())throw Error('Unexpected verse in '+surah+':'+(i+1));
  return {aya:i+1,text:row.translation,...(row.footnotes?{notes:row.footnotes}:{})};
 });
}
export const packText=(edition,surahs)=>JSON.stringify({schema:1,edition:edition.key,version:edition.version,surahs},null,1)+'\n';

if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
 const arg=process.argv[2],remote=NOOR_EDITIONS.filter(e=>e.source==='QuranEnc.com');
 if(arg==='--check-updates'){
  for(const e of remote){
   const now=await (await fetch('https://quranenc.com/api/v1/translations/updates?key='+e.key)).json();
   console.log(now.version===e.version?'à jour    ':'À ACTUALISER',e.key,e.version,'→',now.version);
  }
 }else if(arg){
  for(const e of remote.filter(e=>e.status==='ready')){
   const text=packText(e,{1:packVerses(JSON.parse(readFileSync(arg+'/'+e.key+'.json','utf8')).result,1)});
   writeFileSync(new URL('../'+e.path,import.meta.url),text);console.log(e.key,createHash('sha256').update(text).digest('hex'));
  }
 }else throw Error('Folder or --check-updates expected');
}
