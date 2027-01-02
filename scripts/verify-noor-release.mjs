// Release gate for Noor's religious sources. Any doubt stops the delivery.
//   node scripts/verify-noor-release.mjs            packaged files only, no network
//   node scripts/verify-noor-release.mjs --online   also compares version and every text with QuranEnc
// The online part sends only the public edition key and the surah number.
import {readFileSync,readdirSync} from 'node:fs';
import {deepStrictEqual} from 'node:assert';
import {NOOR_EDITIONS,NOOR_KNOWN_ERRORS,NOOR_HOLDS,NOOR_AUTHORISATIONS,noorMayOpen,readNoorPack} from '../noor-sources.mjs';
import {NOOR_SURAH_LENGTHS} from '../noor-surah-lengths.mjs';
import {sha256,sourceUrl,sourceFingerprint,packVerses} from './build-noor-packs.mjs';

const root=new URL('../',import.meta.url),local=path=>readFileSync(new URL(path,root));
// Without the publishers' written answers the packs stay with the tests, out of every delivery.
const kept=path=>local(noorMayOpen()?path:path.replace(/^data\/(noor-)/,'tests/fixtures/noor-packs/$1'));
// Communities named in a commentary or a note: always for a qualified reviewer first.
export const COMMUNITIES=/\b(?:juifs?|juives?|chr[ée]tien\w*|jews?|jewish|christians?|jud(?:e|en|entum)|christ(?:en|entum)|yahudi\w*|h[ıi]ristiyan\w*|m[uü][şs]rik\w*|polyth[ée]is\w*|polytheis\w*|isra[ëe]lites?)\b|يهود|نصار|نصران|بني إسرائيل/iu;

export function offlineProblems({read=kept,names=readdirSync(new URL('data/',root)),editions=NOOR_EDITIONS,answers=NOOR_AUTHORISATIONS}={}){
 const problems=[],ready=editions.filter(e=>e.status==='ready');
 const check=(name,run)=>{try{run()}catch(error){problems.push(name+' : '+error.message.split('\n')[0])}};
 const need=(ok,why)=>{if(!ok)throw Error(why)};
 check('longueurs des sourates',()=>deepStrictEqual([...NOOR_SURAH_LENGTHS],JSON.parse(read('data/quran-divisions.json')).verseCounts));
 check('fichiers livrés',()=>deepStrictEqual(names.filter(n=>n.startsWith('noor-')).map(n=>'data/'+n).sort(),noorMayOpen(answers)?ready.map(e=>e.path).sort():[]));
 for(const e of ready)check(e.key,()=>{
  for(const field of ['title','publisher','version','source','kind','lang'])need(e[field],'champ manquant : '+field);
  const bytes=read(e.path);need(sha256(bytes)===e.sha256,'empreinte différente de la version relue');
  const pack=readNoorPack(bytes.toString('utf8'),e);
  for(const [surah,verses] of Object.entries(pack.surahs)){
   if(e.kind==='quran'){
    need(pack.provenance.source==='tilawa-assets/quran.json'&&sha256(read(pack.provenance.source))===pack.provenance.sha256[surah],'référence coranique différente');
    deepStrictEqual(verses.map(v=>v.text),JSON.parse(read(pack.provenance.source)).filter(v=>v.surah===Number(surah)).map(v=>v.text_uthmani.replace(/^\uFEFF/,'')));
   }else{
    need(e.url&&e.terms&&pack.provenance.source===sourceUrl(e.key,surah),'provenance non vérifiable');
    for(const v of verses)for(const part of ['text','notes'])need(!COMMUNITIES.test(v[part]??''),'verset '+surah+':'+v.aya+' à mettre en attente de relecture');
   }
  }
 });
 return problems;
}

async function ask(url,{fetcher,tries,wait}){
 let last;
 for(let n=0;n<tries;n++){
  if(n)await new Promise(ok=>setTimeout(ok,wait*n));
  try{const r=await fetcher(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('réponse '+r.status);return await r.json()}catch(error){last=error}
 }
 throw Error('source injoignable ('+last.message+')');
}
export async function onlineProblems({fetcher=globalThis.fetch,read=kept,editions=NOOR_EDITIONS,tries=4,wait=5000}={}){
 const problems=[],notes=[],get=url=>ask(url,{fetcher,tries,wait});
 for(const e of editions.filter(e=>e.status==='ready'&&e.kind!=='quran')){
  try{
   const now=await get('https://quranenc.com/api/v1/translations/updates?key='+e.key);
   if(typeof now?.version!=='string')throw Error('version de la source illisible');
   if(now.version!==e.version)throw Error('source obsolète : '+e.version+' livrée, '+now.version+' publiée');
   const pack=JSON.parse(read(e.path));
   for(const surah of e.surahs){
    const rows=(await get(sourceUrl(e.key,surah)))?.result,verses=packVerses(rows,surah,e);
    if(sourceFingerprint(rows)!==pack.provenance.sha256[surah])throw Error('sourate '+surah+' : texte différent de la source');
    deepStrictEqual(pack.surahs[surah],verses);
   }
   notes.push(e.key+' '+e.version+' : identique à la source');
  }catch(error){problems.push(e.key+' : '+error.message.split('\n')[0])}
 }
 // Information only: a blocked surah is not in the packs, whatever the answer.
 for(const x of NOOR_KNOWN_ERRORS){
  try{const row=(await get(sourceUrl(x.edition,x.surah))).result.find(r=>Number(r.aya)===x.aya);
   notes.push(x.edition+' '+x.surah+':'+x.aya+' : '+(sha256(row.translation)===x.sha256?'erreur toujours présente, sourate bloquée':'texte modifié par l’éditeur, à relire avant de débloquer'));
  }catch{notes.push(x.edition+' '+x.surah+':'+x.aya+' : non vérifié, sourate bloquée')}
 }
 return {problems,notes};
}

if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
 const problems=offlineProblems();
 if(process.argv.includes('--online')){const online=await onlineProblems();problems.push(...online.problems);for(const n of online.notes)console.log('·',n)}
 console.log(noorMayOpen()?'Accords écrits complets : textes livrés.':'Accords écrits incomplets : aucun texte de Noor livré, panneau fermé.');
 console.log(NOOR_HOLDS.length+' mises en attente, '+NOOR_KNOWN_ERRORS.length+' sourate(s) bloquée(s).');
 if(problems.length){for(const p of problems)console.error('::error::Noor '+p);process.exit(1)}
 console.log('Sources Noor vérifiées.');
}
