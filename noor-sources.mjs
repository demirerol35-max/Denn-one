// Register of the texts Noor may show, and the only way to load them.
// Three kinds never mix: 'quran' (the Arabic text), 'translation' (its meaning in
// another language) and 'commentary' (tafsir). A pack is shown only when its bytes
// match the fingerprint reviewed here. Nothing is fetched from another site.
// The rules below are shared with the builder and the release gate.
import {NOOR_SURAH_LENGTHS} from './noor-surah-lengths.mjs';
// Waiting for a qualified religious reviewer. A held text is left out of the pack
// itself, so neither the screen nor the search can receive it. `edition` '*' = all.
export const NOOR_HOLDS=Object.freeze([
 {edition:'*',kind:'commentary',part:'text',surah:1,aya:7,reason:'names religious communities'},
 {edition:'*',kind:'translation',part:'notes',surah:1,aya:7,reason:'describes or names religious communities'}
].map(Object.freeze));
export const noorHeld=(entry,surah,aya,part)=>entry.kind!=='quran'&&NOOR_HOLDS.some(h=>h.part===part&&h.kind===entry.kind&&h.surah===surah&&h.aya===aya&&(h.edition==='*'||h.edition===entry.key));
// Errors found in a source. The whole surah stays out until the publisher answers
// and the corrected text has been reviewed. Noor never corrects a text itself.
export const NOOR_KNOWN_ERRORS=Object.freeze([
 Object.freeze({edition:'french_mokhtasar',version:'1.0.0',surah:79,aya:21,found:'2027-01-02',problem:'The commentary names Moses where the Arabic edition names Pharaoh',sha256:'8cdc6f8b10fbe3765335a5a16272c6d12020f2526df15c8cbb2ddded29b7fe70'})
]);
export const noorBlocked=(entry,surah)=>NOOR_KNOWN_ERRORS.find(x=>x.edition===entry.key&&x.surah===surah)??null;
const quranenc={source:'QuranEnc.com',terms:'https://quranenc.com/en/home/about'};
const rowwad='Rowwad Translation Center';
const mukhtasar='Tafsir Center for Quranic Studies';
// `surahs` is the exact content expected in the pack: nothing less, nothing more.
const edition=e=>Object.freeze({...e,...(e.status==='ready'?{surahs:Object.freeze([1])}:{}),...(e.status==='ready'?{path:'data/noor-'+e.key+'.json'}:{}),...(e.source?{}:{...quranenc,url:'https://quranenc.com/en/browse/'+e.key+'/1'})});
export const NOOR_EDITIONS=Object.freeze([
 // The application's existing Hafs reference, copied unchanged (a test compares them).
 edition({key:'quran_hafs',kind:'quran',lang:'ar',status:'ready',title:'القرآن الكريم · Hafs',publisher:'Noor Al-Imene',version:'1',source:'Noor Al-Imene',sha256:'d8147d7e5fe00a2df7585db8f073f56fc3c15292c7b43fa4a9e9b32c2e787f25'}),
 edition({key:'french_mokhtasar',kind:'commentary',lang:'fr',status:'ready',title:'Al-Mukhtasar (Abrégé de l’exégèse du Coran)',publisher:mukhtasar,version:'1.0.0',sha256:'00098eac4c72de3bea36a4d66160dfc8e833062e01990edc8a281f81f7a5dd71'}),
 edition({key:'arabic_mokhtasar',kind:'commentary',lang:'ar',status:'ready',title:'المختصر في تفسير القرآن الكريم',publisher:mukhtasar,version:'1.0.0',sha256:'4e121b778197beffe3c8dd6263f82e0ecee5f9aea7a59c51f3676c2b79c0161a'}),
 // The Turkish commentary exists under the same terms; it is not included yet.
 edition({key:'turkish_mokhtasar',kind:'commentary',lang:'tr',status:'planned',title:'El-Muhtasar',publisher:mukhtasar,version:'1.1.0'}),
 edition({key:'french_rashid',kind:'translation',lang:'fr',status:'ready',title:'Rachid Maach',publisher:'Rachid Maach',version:'1.0.6',sha256:'bed6121836d8083838f013c731f655870a09f95853da676a842fec8539deaace'}),
 edition({key:'english_rwwad',kind:'translation',lang:'en',status:'ready',title:rowwad,publisher:rowwad,version:'1.0.22',sha256:'44e6d6322b46cc95629dde4a111213011d5c95a93a96a7ddaed8f8a641158512'}),
 edition({key:'german_rwwad',kind:'translation',lang:'de',status:'ready',title:rowwad,publisher:rowwad,version:'1.0.16',sha256:'e530b284181277b5e48b761613a3aff1c614e7c5b5536f473c3cebe50b9e095d'}),
 edition({key:'turkish_rwwad',kind:'translation',lang:'tr',status:'ready',title:rowwad,publisher:rowwad,version:'1.0.4',sha256:'d5cf26c122fe530f4361df3dd589752432dbab15f882148a764bcfa4fab99570'})
]);
// Written answers of the publishers, added one by one after Erol has read each of them:
// {editions:[keys], uses:[...], answered:'YYYY-MM-DD', document:<SHA-256 of the answer>}.
// No answer is not an agreement. Until every ready edition is covered for every use,
// the panel stays closed and its texts are neither packaged nor downloaded.
export const NOOR_USES=Object.freeze(['extracts','withholding','public_repository']);
export const NOOR_AUTHORISATIONS=Object.freeze([]);
export const noorAuthorised=(entry,answers=NOOR_AUTHORISATIONS)=>entry.source==='Noor Al-Imene'||NOOR_USES.every(use=>answers.some(a=>Array.isArray(a?.editions)&&a.editions.includes(entry.key)&&Array.isArray(a.uses)&&a.uses.includes(use)&&/^\d{4}-\d\d-\d\d$/.test(a.answered??'')&&/^[0-9a-f]{64}$/.test(a.document??'')));
export const noorMayOpen=(answers=NOOR_AUTHORISATIONS)=>NOOR_EDITIONS.filter(e=>e.status==='ready').every(e=>noorAuthorised(e,answers));
// The ready edition of a kind in exactly this language, or null. Never a silent substitute.
export const noorEdition=(kind,lang)=>NOOR_EDITIONS.find(e=>e.kind===kind&&e.lang===lang&&e.status==='ready')??null;

const filled=value=>typeof value==='string'&&!!value.trim();
export function readNoorPack(text,entry){
 const pack=JSON.parse(text),fail=why=>{throw Error(why)};
 if(pack?.schema!==2||pack.edition!==entry.key||pack.version!==entry.version||!pack.surahs||typeof pack.surahs!=='object')fail('Unexpected Noor pack');
 const from=pack.provenance;
 if(!filled(from?.source)||!/^\d{4}-\d\d-\d\d$/.test(from.retrieved??'')||!from.sha256||typeof from.sha256!=='object')fail('Noor pack without provenance');
 const found=Object.keys(pack.surahs).map(Number),wanted=entry.surahs??[];
 if(found.length!==wanted.length||wanted.some(n=>!found.includes(n)))fail('Incomplete Noor pack');
 for(const surah of wanted){
  if(noorBlocked(entry,surah))fail('Noor pack contains a surah with a reported error');
  if(!/^[0-9a-f]{64}$/.test(from.sha256[surah]??''))fail('Noor pack without provenance');
  const verses=pack.surahs[surah];
  if(!Array.isArray(verses)||verses.length!==NOOR_SURAH_LENGTHS[surah-1])fail('Incomplete Noor pack');
  verses.forEach((v,i)=>{
   if(v?.aya!==i+1||(v.held!==undefined&&!Array.isArray(v.held)))fail('Incomplete Noor pack');
   for(const part of ['text','notes']){
    const held=noorHeld(entry,surah,v.aya,part),marked=!!v.held?.includes(part);
    if((held&&v[part]!==undefined)||(marked&&!held))fail('Noor pack shows a text waiting for review');
    if(part==='text'?(held?!marked:!filled(v.text)):v.notes!==undefined&&!filled(v.notes))fail('Incomplete Noor pack');
   }
  });
 }
 return pack;
}
export async function loadNoorPack(entry,{fetcher=globalThis.fetch,subtle=globalThis.crypto?.subtle}={}){
 if(entry?.status!=='ready'||!entry.sha256||!subtle)throw Error('Noor pack unavailable');
 const response=await fetcher('./'+entry.path,{credentials:'omit',redirect:'error'});
 if(!response.ok)throw Error('Noor pack unavailable');
 const bytes=await response.arrayBuffer();
 const hash=[...new Uint8Array(await subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==entry.sha256)throw Error('Noor pack does not match its reviewed version');
 return readNoorPack(new TextDecoder().decode(bytes),entry);
}
export const noorPassage=(pack,surah,aya)=>pack?.surahs[surah]?.[aya-1]??null;
