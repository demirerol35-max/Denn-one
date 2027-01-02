// Register of the texts Noor may show, and the only way to load them.
// Three kinds never mix: 'quran' (the Arabic text), 'translation' (its meaning in
// another language) and 'commentary' (tafsir). A pack is shown only when its bytes
// match the fingerprint reviewed here. Nothing is fetched from another site.
const quranenc={source:'QuranEnc.com',terms:'https://quranenc.com/en/home/about'};
const rowwad='Rowwad Translation Center';
const mukhtasar='Tafsir Center for Quranic Studies';
const edition=e=>Object.freeze({...e,...(e.status==='ready'?{path:'data/noor-'+e.key+'.json'}:{}),...(e.source?{}:{...quranenc,url:'https://quranenc.com/en/browse/'+e.key+'/1'})});
export const NOOR_EDITIONS=Object.freeze([
 // The application's existing Hafs reference, copied unchanged (a test compares them).
 edition({key:'quran_hafs',kind:'quran',lang:'ar',status:'ready',title:'القرآن الكريم · Hafs',publisher:'Noor Al-Imene',version:'1',source:'Noor Al-Imene',sha256:'dc37df96486d5036a97dd47282faf768e43754d01098827f1ff1262c44d93752'}),
 edition({key:'french_mokhtasar',kind:'commentary',lang:'fr',status:'ready',title:'Al-Mukhtasar (Abrégé de l’exégèse du Coran)',publisher:mukhtasar,version:'1.0.0',sha256:'efd729170bc3b7f661aa85fa93d3beb3cd0a9f18bad683a339ed3c609c7f5f48'}),
 edition({key:'arabic_mokhtasar',kind:'commentary',lang:'ar',status:'ready',title:'المختصر في تفسير القرآن الكريم',publisher:mukhtasar,version:'1.0.0',sha256:'3f7b97aed38a20529bfbbc548ff908f04eaa6f749f73ba2dfdd0e6a63b87690e'}),
 // The Turkish commentary exists under the same terms; it is not included yet.
 edition({key:'turkish_mokhtasar',kind:'commentary',lang:'tr',status:'planned',title:'El-Muhtasar',publisher:mukhtasar,version:'1.1.0'}),
 edition({key:'french_rashid',kind:'translation',lang:'fr',status:'ready',title:'Rachid Maach',publisher:'Rachid Maach',version:'1.0.6',sha256:'e50f1fff9405971e3c2d415341f0071d9b037fee77979f0fa247f14db3a0ef1c'}),
 edition({key:'english_rwwad',kind:'translation',lang:'en',status:'ready',title:rowwad,publisher:rowwad,version:'1.0.22',sha256:'90a5ff97a92b305b0730cf9b00aa0a2502282455307c43bc60443acd05049ea4'}),
 edition({key:'german_rwwad',kind:'translation',lang:'de',status:'ready',title:rowwad,publisher:rowwad,version:'1.0.16',sha256:'e776f8f012be1e3032b108e7d9daa7ca8c17b6bb15519c5b6f399f924224a5ef'}),
 edition({key:'turkish_rwwad',kind:'translation',lang:'tr',status:'ready',title:rowwad,publisher:rowwad,version:'1.0.4',sha256:'c27fea4eb54c8e2e7cf8c08daf7290a90e485039387d3f97accd6352ce09380e'})
]);
// The ready edition of a kind in exactly this language, or null. Never a silent substitute.
export const noorEdition=(kind,lang)=>NOOR_EDITIONS.find(e=>e.kind===kind&&e.lang===lang&&e.status==='ready')??null;

export function readNoorPack(text,entry){
 const pack=JSON.parse(text);
 if(pack?.schema!==1||pack.edition!==entry.key||pack.version!==entry.version||!pack.surahs||typeof pack.surahs!=='object')throw Error('Unexpected Noor pack');
 for(const verses of Object.values(pack.surahs))if(!Array.isArray(verses)||!verses.length||verses.some((v,i)=>v?.aya!==i+1||typeof v.text!=='string'||!v.text.trim()||(v.notes!==undefined&&typeof v.notes!=='string')))throw Error('Incomplete Noor pack');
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
