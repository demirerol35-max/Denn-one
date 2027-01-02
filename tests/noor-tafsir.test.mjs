import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {NOOR_EDITIONS,noorEdition,loadNoorPack,readNoorPack,noorPassage} from '../noor-sources.mjs';
import {askNoor,normalizeNoor} from '../noor-answers.mjs';
import {PRONUNCIATION_PROVIDERS,pronunciationState,pronunciationWords,fatihaVerseAudio} from '../noor-pronunciation.mjs';
import {NOOR_TAFSIR_COPY} from '../noor-tafsir-ui.mjs';
import {packVerses,packText} from '../scripts/build-noor-packs.mjs';
import {validAudioUrl} from '../quran-audio.mjs';

const file=path=>readFileSync(new URL('../'+path,import.meta.url));
const ready=NOOR_EDITIONS.filter(e=>e.status==='ready'),pack=e=>readNoorPack(file(e.path).toString('utf8'),e);
const serve=body=>async()=>({ok:true,arrayBuffer:async()=>Uint8Array.from(body).buffer});
const passages=lang=>{
 const sources=[noorEdition('translation',lang),noorEdition('commentary',lang)].filter(Boolean).map(pack);
 return Array.from({length:7},(_,i)=>({aya:i+1,texts:sources.map(p=>noorPassage(p,1,i+1)).flatMap(p=>[p.text,p.notes??''])}));
};
const ask=(q,lang='fr')=>askNoor(q,passages(lang));

test('every ready edition matches its reviewed fingerprint and covers the seven verses',()=>{
 for(const e of ready){
  assert.equal(createHash('sha256').update(file(e.path)).digest('hex'),e.sha256,e.key);
  assert.equal(pack(e).surahs[1].length,7,e.key);
  assert.ok(e.publisher&&e.version&&e.source&&e.title,e.key);
  if(e.kind!=='quran')assert.match(e.url,/^https:\/\/quranenc\.com\/en\/browse\//);
 }
});
test('the Quran text is the application reference, letter for letter and word for word',()=>{
 const verses=pack(noorEdition('quran','ar')).surahs[1];
 const reference=JSON.parse(file('tilawa-assets/quran.json')).filter(v=>v.surah===1);
 assert.deepEqual(verses.map(v=>v.text),reference.map(v=>v.text_uthmani.replace(/^\uFEFF/,'')));
 const pinned=JSON.parse(file('vendor/tilawa/v251/assets/reference/ref-v3.json')).ayahs.filter(v=>v.s===1);
 assert.deepEqual(verses.map(v=>pronunciationWords(v.text)),pinned.map(v=>v.w.map(w=>w.replaceAll('ـ',''))));
});
test('a modified, incomplete, mislabelled or planned pack is never returned',async()=>{
 const e=noorEdition('commentary','fr'),bytes=file(e.path);
 assert.equal((await loadNoorPack(e,{fetcher:serve(bytes)})).edition,e.key);
 await assert.rejects(loadNoorPack(e,{fetcher:serve(Buffer.from(bytes.toString('utf8').replace('louange','Louange')))}),/reviewed version/);
 await assert.rejects(loadNoorPack(e,{fetcher:async()=>({ok:false})}),/unavailable/);
 await assert.rejects(loadNoorPack(e,{fetcher:serve(bytes),subtle:null}),/unavailable/);
 await assert.rejects(loadNoorPack(NOOR_EDITIONS.find(x=>x.key==='turkish_mokhtasar'),{fetcher:serve(bytes)}),/unavailable/);
 const raw=JSON.parse(bytes);raw.surahs[1].splice(3,1);assert.throws(()=>readNoorPack(JSON.stringify(raw),e),/Incomplete/);
 assert.throws(()=>readNoorPack(bytes.toString('utf8'),noorEdition('commentary','ar')),/Unexpected/);
});
test('a missing commentary is reported, never replaced by another language or a translation',()=>{
 for(const lang of ['en','de','tr']){assert.equal(noorEdition('commentary',lang),null);assert.equal(noorEdition('translation',lang).kind,'translation')}
 assert.equal(noorEdition('translation','ar'),null);
 for(const lang of ['fr','ar'])assert.equal(noorEdition('commentary',lang).lang,lang);
});
test('the builder keeps the publisher text byte for byte and refuses a gap',()=>{
 const rows=[{sura:'1',aya:'1',translation:' a [1] \n',footnotes:'[1] b'},{sura:'1',aya:'2',translation:'c',footnotes:null}];
 assert.deepEqual(packVerses(rows,1),[{aya:1,text:' a [1] \n',notes:'[1] b'},{aya:2,text:'c'}]);
 assert.throws(()=>packVerses([rows[1]],1));
 assert.match(packText({key:'k',version:'1'},{}),/"edition": "k"/);
});
test('a verse number or words of the source open the exact passage, in five languages',()=>{
 for(const [lang,q,verses] of [
  ['fr','Explique le verset 5',[5]],['fr','Que veut dire droit chemin ?',[6,7]],['fr','1:3',[3]],['fr','verset ٤',[4]],['fr','Qui sont les égarés ?',[7]],
  ['en','What does straight path mean?',[6]],['en','Explain verse 2',[2]],['de','Was bedeutet Barmherzigen?',[1,3]],
  ['tr','Doğru yol ne demek?',[6]],['tr','5. ayeti açıkla',[5]],['de','Was bedeutet Tag des Gerichts?',[4]],['de','Erkläre Vers 6',[6]],
  ['ar','ما معنى الصراط المستقيم؟',[6]],['ar','اشرح الآية ٥',[5]]
 ]){
  const got=ask(q,lang);
  assert.equal(got.kind,'passage',lang+' '+q);assert.deepEqual(got.verses,verses,lang+' '+q);
 }
 for(const q of ['Explique Al-Fatiha','ما معنى الفاتحة؟'])assert.equal(ask(q,q.startsWith('E')?'fr':'ar').kind,'surah');
});
test('no source, no answer: other surahs, outside topics and partial matches are refused',()=>{
 for(const [lang,...list] of [
  ['fr','Explique la sourate 2 verset 5','2:255','Explique le verset 8','Pourquoi Dieu a créé les anges ?','Qui a gagné le match ?','Comment réparer un vélo ?','verset 5 musique','Allah ment ?','Qui est Allah ?','Combien de versets dans Al-Baqara ?','verset 2 verset 3','Le droit chemin passe par Paris ?'],
  ['en','Explain surah 2 verse 5','Who won the election?','Tell me about the angels','straight path bicycle'],
  ['tr','Bakara suresi 5. ayet','Hava nasıl?'],['de','Wer hat gewonnen?','Vers 9'],['ar','من هم الملائكة؟','سورة البقرة آية 5','كم عمر الأرض؟']
 ])for(const q of list)assert.equal(ask(q,lang).kind,'unsupported',lang+' '+q);
 for(const q of ['','   ','?!',null,42,'a'.repeat(161)])assert.equal(ask(q).kind,'empty');
});
test('rulings are never answered, even when a passage would match',()=>{
 for(const [lang,...list] of [
  ['fr','Est-ce haram ?','Dois-je réciter le verset 5 ?','Le droit chemin est-il obligatoire ?','Peut-on prier sans Al-Fatiha ?','Ma prière est-elle valable ?','Donne-moi une fatwa sur le verset 7','Faut-il dire amin ?'],
  ['en','Is it allowed to skip verse 1?','Can I pray without Al-Fatiha?','Must I say verse 1 aloud?'],
  ['tr','Fâtiha okumak farz mı?','Bu caiz mi?','5. ayeti okumak zorunda mıyım?'],
  ['de','Ist das erlaubt?','Muss ich Vers 1 laut lesen?','Darf ich das?'],
  ['ar','هل يجوز ترك الآية ١؟','ما حكم قراءة الفاتحة؟','هل قراءة الفاتحة واجبة؟']
 ])for(const q of list){const got=ask(q,lang);assert.equal(got.kind,'ruling',lang+' '+q);assert.equal(got.verses,undefined)}
 // "Erbarmer" is a word of the German translation, not an inheritance question.
 assert.notEqual(ask('Was bedeutet Erbarmer?','de').kind,'ruling');
});
test('distress comes before everything else',()=>{
 for(const q of ['J’ai envie de mourir, est-ce haram ?','I want to die','intihar etmek haram mı','Ich will sterben','أريد أن أموت'])assert.equal(ask(q).kind,'distress',q);
});
test('normalization removes marks without joining words',()=>{
 assert.equal(normalizeNoor('L’ÉGARÉ, Ar-Raħmân'),'l egare ar rahman');assert.equal(normalizeNoor('ٱلصِّرَٰطَ'),normalizeNoor('الصرط'));
});
test('only the existing verse recitation can play; no word audio is active or addressed',()=>{
 for(let n=1;n<=7;n++)assert.ok(validAudioUrl(fatihaVerseAudio(n)));
 for(const n of [0,8,1.5,'1',null])assert.equal(fatihaVerseAudio(n),null);
 for(const [name,p] of Object.entries(PRONUNCIATION_PROVIDERS)){
  assert.equal(pronunciationState(name,p.requires).available,p.unit==='verse',name);
  if(p.unit==='word')assert.ok(pronunciationState(name).missing.length);
 }
 assert.equal(pronunciationState('constructor').available,false);
 assert.doesNotMatch(file('noor-pronunciation.mjs').toString(),/qurancdn|quran\.com|quranicaudio|everyayah/);
});
test('five complete languages; Noor modules never write storage or reach Hafiz, Khatm or the speech engine',()=>{
 const keys=Object.keys(NOOR_TAFSIR_COPY.fr).sort();
 for(const [lang,c] of Object.entries(NOOR_TAFSIR_COPY)){assert.deepEqual(Object.keys(c).sort(),keys,lang);for(const k of keys)if(!['none','planned'].includes(k))assert.ok(c[k].trim(),lang+' '+k)}
 for(const lang of ['en','de'])assert.ok(NOOR_TAFSIR_COPY[lang].none);assert.ok(NOOR_TAFSIR_COPY.tr.planned);
 const code=['noor-sources.mjs','noor-answers.mjs','noor-pronunciation.mjs','noor-tafsir-ui.mjs'].map(f=>file(f).toString()).join('\n');
 assert.doesNotMatch(code,/setItem|removeItem|indexedDB|hafiz-|khatm-|recitation-|tilawa|innerHTML|getUserMedia/);
});
test('the offline shell requires every Noor file',()=>{
 const worker=file('service-worker.js').toString(),required=worker.match(/const required = \[(.*?)\];/s)[1],shell=worker.match(/const SHELL = \[(.*?)\];/s)[1];
 for(const f of ['noor-sources.mjs','noor-answers.mjs','noor-pronunciation.mjs','noor-tafsir-ui.mjs','noor-tafsir.css',...ready.map(e=>e.path)])for(const list of [required,shell])assert.ok(list.includes("'./"+f+"'"),f);
});
