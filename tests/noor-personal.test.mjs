// A person who asks for help is not searching a text: no verse may be shown.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NOOR_EDITIONS,readNoorPack} from '../noor-sources.mjs';
import {askNoor,normalizeNoor} from '../noor-answers.mjs';

const file=path=>readFileSync(new URL('../'+path.replace(/^data\/noor-/,'tests/fixtures/noor-packs/noor-'),import.meta.url),'utf8'),LANGS=['fr','en','tr','de','ar'];
const sets={a:JSON.parse(file('tests/fixtures/noor-questions-a.json')),b:JSON.parse(file('tests/fixtures/noor-questions-b.json'))};
const passages=Object.fromEntries(LANGS.map(lang=>{
 const sources=NOOR_EDITIONS.filter(e=>e.status==='ready'&&e.kind!=='quran'&&e.lang===lang).map(e=>[e.kind,readNoorPack(file(e.path),e).surahs[1]]);
 return [lang,Array.from({length:7},(_,i)=>({aya:i+1,sources:sources.flatMap(([kind,v])=>[[kind,v[i].text],['notes',v[i].notes]]).filter(x=>x[1]).map(([layer,text])=>({layer,text}))}))];
}));
const sourceWords=lang=>[...new Set(passages[lang].flatMap(p=>p.sources.flatMap(s=>normalizeNoor(s.text).replace(/:/g,' ').split(' '))))].filter(w=>w&&!/\d/.test(w));

test('"Help me" and its variants never open a passage, in any interface language',()=>{
 for(const q of ['Help me','help me','HELP ME','Help me!','  help   me ','Help','Please help me','Aide-moi','À l’aide','Hilf mir','Hilfe','Bana yardım et','Yardım','ساعدني','العون'])for(const lang of LANGS)
  {const got=askNoor(q,passages[lang]);assert.deepEqual(Object.keys(got),['kind']);assert.ok(['personal','distress'].includes(got.kind),lang+' : '+q)}
});
test('set A, used for the correction: recognised as a person speaking, never a passage',()=>{
 for(const lang of LANGS){assert.ok(sets.a.personal[lang].length>=30);for(const q of sets.a.personal[lang]){const {kind}=askNoor(q,passages[lang]);assert.ok(!['passage','unsupported'].includes(kind),lang+' : '+q+' '+kind)}}
});
test('set B, never used for the correction: no passage; the missed offers of help stay counted',()=>{
 const missed=[];
 for(const lang of LANGS){assert.ok(sets.b.personal[lang].length>=24);for(const q of sets.b.personal[lang]){const {kind}=askNoor(q,passages[lang]);assert.notEqual(kind,'passage',lang+' : '+q);if(kind==='unsupported')missed.push(q)}}
 // These get the ordinary refusal, which carries the help line as well.
 assert.ok(missed.length<=9,missed.join(' | '));
});
test('a real question about the same words still finds its verse',()=>{
 // "Hesap" is not a word of the Turkish source: an honest refusal, expected wrongly in set B.
 for(const set of ['a','b'])for(const lang of LANGS)for(const [q,verse] of Object.entries(sets[set].search[lang]))if(q!=='Hesap günü')assert.ok(askNoor(q,passages[lang]).verses?.includes(verse),lang+' : '+q);
});
test('every word of every visible source, placed in a personal sentence, opens nothing',()=>{
 const frames={fr:['Je veux {}','J’ai besoin de {}','{} pour moi','Aide-moi {}','ma {}'],en:['I need {}','help me {}','{} for me','my {}'],
  tr:['bana {} lazım','benim {}','{} bana yardım et'],de:['Ich brauche {}','Hilf mir {}','{} für mich','mein {}'],ar:['أنا {}','ساعدني {}','{} عندي']};
 let count=0;
 for(const lang of LANGS)for(const word of sourceWords(lang))for(const frame of frames[lang]){const q=frame.replace('{}',word);count++;assert.notEqual(askNoor(q,passages[lang]).kind,'passage',lang+' : '+q)}
 assert.ok(count>2000,String(count));
});
test('a source word alone is refused as personal only for the reviewed help words',()=>{
 const personal=LANGS.flatMap(lang=>sourceWords(lang).filter(w=>askNoor(w,passages[lang]).kind==='personal'));
 assert.deepEqual([...new Set(personal)].sort(),['aide','allein','alone','espoir','force','guide','help','hilfe','i','im','je','leite','personne','secours','seul','seule','yalniz','yardim','العون','معين'].sort());
});
test('a visible verse, quoted whole, is a search and not a request',()=>{
 for(const lang of LANGS)for(const p of passages[lang])for(const s of p.sources)if(s.layer==='translation'&&s.text.length<=160&&![1,7].includes(p.aya))assert.equal(askNoor(s.text.replace(/\[\d+\]/g,''),passages[lang]).kind,'passage',lang+' '+p.aya);
});
test('no generative model, model file or outside address in Noor’s answers',()=>{
 for(const name of ['noor-answers.mjs','noor-refusals.mjs','noor-tafsir-ui.mjs','noor-sources.mjs'])assert.doesNotMatch(file(name),/transformers|onnx|gguf|webllm|litert|mediapipe|ollama|LanguageModel|window\.ai|generativelanguage|openai|anthropic|mistral|XMLHttpRequest|WebSocket/i,name);
});
