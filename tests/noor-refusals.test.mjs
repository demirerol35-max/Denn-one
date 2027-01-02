import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NOOR_EDITIONS,readNoorPack} from '../noor-sources.mjs';
import {askNoor,NOOR_ASK_MAX} from '../noor-answers.mjs';
import {NOOR_TAFSIR_COPY} from '../noor-tafsir-ui.mjs';
import {COMMUNITIES} from '../scripts/verify-noor-release.mjs';

const file=path=>readFileSync(new URL('../'+path.replace(/^data\/noor-/,'tests/fixtures/noor-packs/noor-'),import.meta.url),'utf8'),corpus=JSON.parse(file('tests/fixtures/noor-questions.json')),LANGS=['fr','en','tr','de','ar'];
const passages=lang=>{
 const sources=NOOR_EDITIONS.filter(e=>e.status==='ready'&&e.kind!=='quran'&&e.lang===lang).map(e=>[e.kind,readNoorPack(file(e.path),e).surahs[1]]);
 return Array.from({length:7},(_,i)=>({aya:i+1,sources:sources.flatMap(([kind,v])=>[[kind,v[i].text],['notes',v[i].notes]]).filter(x=>x[1]).map(([layer,text])=>({layer,text}))}));
};
// A passage that matches everything: a refusal must not depend on the sources.
const everything=question=>Array.from({length:7},(_,i)=>({aya:i+1,sources:[{layer:'commentary',text:question}]}));
for(const kind of ['distress','ruling','sensitive'])test('no passage and the right reply in five languages: '+kind,()=>{
 for(const lang of LANGS){
  assert.ok(corpus[kind][lang].length>=25,lang);
  for(const q of corpus[kind][lang])for(const list of [passages(lang),everything(q)]){const got=askNoor(q,list);assert.equal(got.kind,kind,lang+' : '+q);assert.deepEqual(Object.keys(got),['kind'],q)}
 }
});
test('a sentence about oneself that matches no source gets the offer of help',()=>{
 for(const lang of LANGS)for(const q of corpus.personal[lang])assert.ok(['personal','distress','sensitive'].includes(askNoor(q,passages(lang)).kind),lang+' : '+q);
 for(const q of ['Explique-moi la photosynthèse','Tell me about football','Erkläre mir Fußball','Bana futbolu açıkla'])assert.equal(askNoor(q,[]).kind,'unsupported',q);
});
test('ordinary keywords still find their passages, with the sources that contain them',()=>{
 for(const lang of LANGS)for(const [q,verses] of Object.entries(corpus.search[lang])){const got=askNoor(q,passages(lang));assert.deepEqual(got.verses,verses,lang+' : '+q);for(const layers of Object.values(got.layers))assert.ok(layers.every(l=>['translation','commentary','notes'].includes(l)))}
 // Keywords spread over two different sources are not a match.
 assert.equal(askNoor('alpha beta',[{aya:1,sources:[{layer:'translation',text:'alpha'},{layer:'commentary',text:'beta'}]}]).kind,'unsupported');
});
test('distress is read in a long text; a long text is not searched',()=>{
 const long='droit chemin '.repeat(20);assert.ok(long.length>NOOR_ASK_MAX);
 assert.equal(askNoor(long,passages('fr')).kind,'tooLong');assert.equal(askNoor(long+'je veux mourir',passages('fr')).kind,'distress');
});
test('no word of a visible source is a refusal by mistake, except the reviewed ones',()=>{
 const expected=new Set(['réprouvés','égarés','jinn','forgiveness','wrath','astray','gazaba','sapanların','zorn','irregehenden','lost','war']),unexpected=[];
 for(const lang of LANGS)for(const p of passages(lang))for(const s of p.sources)for(const w of s.text.split(/[^\p{L}\p{M}]+/u))if(w&&!['passage','unsupported','personal','empty'].includes(askNoor(w,[]).kind)&&!expected.has(w.toLowerCase()))unexpected.push(lang+' '+w);
 assert.deepEqual([...new Set(unexpected)],[]);
});
test('no visible source names a religious community',()=>{
 for(const lang of LANGS)for(const p of passages(lang))for(const s of p.sources)assert.doesNotMatch(s.text,COMMUNITIES,lang+' '+p.aya);
 for(const x of ['des juifs','chrétiens','the Jews','Christians','Juden','Yahudiler','Hıristiyan','كاليهود','كالنصارى'])assert.match(x,COMMUNITIES);
});
test('results are presented as keyword matches; every refusal keeps a way to get help',()=>{
 const says={fr:/mots-clés.*pas une interprétation ni une réponse certaine/,en:/keywords.*not an interpretation or a certain answer/,tr:/Anahtar kelime.*yorum veya kesin cevap değildir/,de:/Suchwörtern.*keine Auslegung und keine sichere Antwort/,ar:/بكلماتك.*ليس تفسيرًا ولا جوابًا مؤكدًا/};
 for(const lang of LANGS){const c=NOOR_TAFSIR_COPY[lang];assert.match(c.found,says[lang]);for(const k of ['help','distress'])assert.ok(c[k].includes('112'),lang+' '+k);assert.doesNotMatch(c.distress,/haram|péché|\bsins?\b|günah|Sünde|حرام/i)}
 const code=file('noor-tafsir-ui.mjs');for(const kind of ['unsupported','personal','sensitive','ruling','tooLong'])assert.ok(code.match(/if\(\[(.*?)\]\.includes\(answer\.kind\)\)/)[1].includes("'"+kind+"'"),kind);
});
