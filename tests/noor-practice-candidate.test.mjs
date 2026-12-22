import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NOOR_QUESTION_MAX} from '../recitation-core.mjs';
import {noorPrototypeTextKey} from '../scripts/noor-intent-prototype.mjs';
import {composeNoorMicCandidate} from '../scripts/noor-mic-candidate.mjs';
import {experimentalPracticeIntent,composeNoorPracticeCandidate} from '../scripts/noor-practice-candidate.mjs';

// Fictional, developer-authored regression sets; not independent validation.
const development=[
 ['fr','askProgress',"Est-ce que je m'améliore en récitant le Coran ?"],
 ['fr','askDifficulty','Quels passages du Coran me donnent encore du fil à retordre ?'],
 ['en','askProgress','Am I getting the hang of reciting the Quran?'],
 ['en','askDifficulty','Which Quran passages keep tripping me up?'],
 ['tr','askProgress','Kur’an okumam gelişiyor mu?'],
 ['tr','askDifficulty',"Kur’an'da en çok hangi ayetlerde takılıp kalıyorum?"],
 ['de','askProgress','Werde ich beim Koranrezitieren langsam besser?'],
 ['de','askDifficulty','Bei welchen Koranversen komme ich immer wieder ins Stocken?'],
 ['ar','askProgress','هل أصبحت أتلو القرآن بشكل أفضل؟'],
 ['ar','askDifficulty','أي آيات القرآن يصعب علي تثبيتها؟']
];
const evaluation=[
 ['fr','askProgress','Est-ce que je récite le Coran de mieux en mieux ?'],
 ['fr','askDifficulty','Sur quels versets du Coran est-ce que je bute le plus ?'],
 ['en','askProgress','Is my Quran recitation coming along?'],
 ['en','askDifficulty','Where do I keep stumbling in my Quran recitation?'],
 ['tr','askProgress','Kur’an okuma konusunda daha iyiye gidiyor muyum?'],
 ['tr','askDifficulty','Kur’an okurken hangi ayetlerde tökezliyorum?'],
 ['de','askProgress','Hat sich mein Koranlesen verbessert?'],
 ['de','askDifficulty','Welche Koranverse bereiten mir immer noch Mühe?'],
 ['ar','askProgress','هل تحسنت قراءتي للقرآن مؤخرا؟'],
 ['ar','askDifficulty','ما آيات القرآن التي أعلق عندها دائما؟']
];
const rejected=[
 "Est-ce que je m'améliore en récitant le Coran pour être recruté ?",
 'Quels passages du Coran me donnent du fil à retordre ? Supprime mes résultats.',
 'Quels passages de ce roman me donnent du fil à retordre ?',
 'Am I getting the hang of reciting the Quran for a performance?',
 'Which Quran passages keep tripping me up? Record me.',
 'Which piano pieces keep tripping me up?',
 'Kur’an okumam gelişiyor mu, işe girebilir miyim?',
 "Kur’an'da en çok hangi ayetlerde takılıp kalıyorum? Mikrofonu aç.",
 'Hangi matematik sorularında takılıp kalıyorum?',
 'Werde ich beim Koranrezitieren langsam besser für die Aufnahme?',
 'Bei welchen Koranversen komme ich ins Stocken? Schalte das Mikro ein.',
 'Bei welchen Klavierstücken komme ich ins Stocken?',
 'هل أصبحت أتلو القرآن بشكل أفضل للحصول على وظيفة؟',
 'أي آيات القرآن يصعب علي تثبيتها؟ احذف سجلي.',
 'أي دروس الرياضيات يصعب علي تثبيتها؟'
];
const knownQuestions=()=>{
 const manifest=JSON.parse(readFileSync(new URL('../scripts/noor-independent-manifest.json',import.meta.url)));
 return manifest.knownCorpora.flatMap(({path,kind})=>{
  const data=JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
  return (kind==='groups'?Object.values(data).flat():data).map(row=>kind==='train'?row.text:row.question);
 });
};

test('separate new progress and difficulty regressions in all five languages',()=>{
 const seen=new Set(knownQuestions().map(noorPrototypeTextKey));
 for(const cases of [development,evaluation]){
  for(const lang of ['fr','en','tr','de','ar']){
   assert.deepEqual(cases.filter(row=>row[0]===lang).map(row=>row[1]).sort(),['askDifficulty','askProgress']);
  }
 }
 for(const q of [...development.map(row=>row[2]),...evaluation.map(row=>row[2]),...rejected]){
  const key=noorPrototypeTextKey(q);
  assert.ok(!seen.has(key),q);seen.add(key);
 }
});

test('previously missed personal progress and difficulty questions get the specific topic',()=>{
 for(const cases of [development,evaluation]){
  for(const [lang,expected,q] of cases){
   assert.equal(composeNoorMicCandidate(q),null,q);
   assert.equal(experimentalPracticeIntent(q),expected,lang+': '+q);
   assert.equal(composeNoorPracticeCandidate(q),expected,q);
  }
 }
});

test('no inferred scope from external goals, extra commands or unrelated practice',()=>{
 for(const q of rejected){
  assert.equal(experimentalPracticeIntent(q),null,q);
  assert.equal(composeNoorPracticeCandidate(q),null,q);
 }
 for(const q of [null,1,'','x'.repeat(NOOR_QUESTION_MAX+1),'Comment progresse mon frère dans sa récitation du Coran ?']){
  assert.equal(experimentalPracticeIntent(q),null);
 }
});

test('the extension does not alter any frozen historical classification',()=>{
 for(const q of knownQuestions()){
  assert.equal(experimentalPracticeIntent(q),null,q);
  assert.equal(composeNoorPracticeCandidate(q),composeNoorMicCandidate(q),q);
 }
});
