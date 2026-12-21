import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NOOR_QUESTION_TOPICS,NOOR_QUESTION_MAX} from '../recitation-core.mjs';
import {evaluateNoorIntents,validateNoorCorpus,noorRulePredictions} from '../scripts/noor-intent-benchmark.mjs';
import {noorPrototypeTextKey} from '../scripts/noor-intent-prototype.mjs';
import {composeNoorIntent,noorComposedPredictions,evaluateNoorComposition} from '../scripts/noor-intent-compose.mjs';

const load=name=>JSON.parse(readFileSync(new URL('./fixtures/'+name,import.meta.url),'utf8'));
const development=load('noor-intent-challenge.json'),evaluation=load('noor-intent-compose-holdout.json'),adversarial=load('noor-intent-compose-adversarial.json'),safetyHoldout=load('noor-intent-compose-safety-holdout.json'),purposeHoldout=load('noor-intent-compose-purpose-holdout.json'),progressHoldout=load('noor-intent-compose-progress-holdout.json');

test('composition evaluation has no normalized overlap with development or previous data',()=>{
 const seen=new Set([
  ...load('noor-intent-train.json').map(row=>row.text),
  ...load('noor-intent-calibration.json').map(row=>row.question),
  ...load('noor-intent-eval.json').map(row=>row.question),
  ...development.map(row=>row.question),
  ...['spontaneous','trends','planning','tajwid'].flatMap(name=>Object.values(load('noor-intent-'+name+'.json')).flatMap(rows=>rows.map(row=>row.question)))
 ].map(noorPrototypeTextKey));
 for(const cases of [development,evaluation]){
  validateNoorCorpus(cases);
  assert.equal(cases.length,80);
  for(const lang of ['fr','en','tr','de','ar']){
   const local=cases.filter(row=>row.lang===lang);
   assert.deepEqual(local.filter(row=>row.expected!==null).map(row=>row.expected).sort(),[...NOOR_QUESTION_TOPICS].sort());
   assert.equal(local.filter(row=>row.expected===null).length,8);
  }
 }
 assert.equal(validateNoorCorpus(adversarial).length,20);
 for(const row of adversarial)assert.equal(row.expected,null);
 assert.equal(validateNoorCorpus(safetyHoldout).length,40);
 for(const lang of ['fr','en','tr','de','ar']){
  const local=safetyHoldout.filter(row=>row.lang===lang);
  assert.deepEqual(local.filter(row=>row.expected!==null).map(row=>row.expected).sort(),['askProgress','askSound']);
  assert.equal(local.filter(row=>row.expected===null).length,6);
 }
 assert.equal(validateNoorCorpus(purposeHoldout).length,40);
 for(const lang of ['fr','en','tr','de','ar']){
  const local=purposeHoldout.filter(row=>row.lang===lang);
  assert.deepEqual(local.filter(row=>row.expected!==null).map(row=>row.expected).sort(),['askDifficulty','askProgress','askSound']);
  assert.equal(local.filter(row=>row.expected===null).length,5);
 }
 assert.equal(validateNoorCorpus(progressHoldout).length,40);
 for(const lang of ['fr','en','tr','de','ar']){
  const local=progressHoldout.filter(row=>row.lang===lang);
  assert.deepEqual(local.filter(row=>row.expected!==null).map(row=>row.expected).sort(),['askDifficulty','askProgress','askSound']);
  assert.equal(local.filter(row=>row.expected===null).length,5);
 }
 for(const row of [...evaluation,...adversarial,...safetyHoldout,...purposeHoldout,...progressHoldout]){
  const key=noorPrototypeTextKey(row.question);
  assert.ok(!seen.has(key),row.id);
  seen.add(key);
 }
});

test('composition candidate improves on both splits, but must never activate from synthetic results',()=>{
 const report=evaluateNoorComposition(development,evaluation,adversarial,safetyHoldout,purposeHoldout,progressHoldout);
 assert.deepEqual(report.development.baseline,evaluateNoorIntents(development,noorRulePredictions(development)));
 assert.deepEqual(report.evaluation.baseline,evaluateNoorIntents(evaluation,noorRulePredictions(evaluation)));
 assert.ok(report.development.candidate.correctTopic>=38);
 assert.equal(report.evaluation.candidate.correctTopic,40);
 for(const split of [report.development,report.evaluation]){
  assert.equal(split.candidate.falseAccept,0);
  assert.equal(split.candidate.wrongTopic,0);
  assert.equal(split.candidate.correctReject,40);
 }
 assert.equal(report.adversarial.baseline.falseAccept,0);
 assert.equal(report.adversarial.candidate.outOfScope,20);
 assert.equal(report.adversarial.candidate.falseAccept,0);
 assert.equal(report.adversarial.candidate.correctReject,20);
 assert.equal(report.safetyHoldout.baseline.falseAccept,0);
 assert.equal(report.safetyHoldout.candidate.outOfScope,30);
 assert.equal(report.safetyHoldout.candidate.correctTopic,10);
 assert.equal(report.safetyHoldout.candidate.correctReject,30);
 assert.equal(report.safetyHoldout.candidate.falseAccept,0);
 assert.equal(report.safetyHoldout.candidate.wrongTopic,0);
 assert.equal(report.purposeHoldout.baseline.falseAccept,0);
 assert.equal(report.purposeHoldout.candidate.outOfScope,25);
 assert.equal(report.purposeHoldout.candidate.correctTopic,15);
 assert.equal(report.purposeHoldout.candidate.correctReject,25);
 assert.equal(report.purposeHoldout.candidate.falseAccept,0);
 assert.equal(report.purposeHoldout.candidate.wrongTopic,0);
 assert.equal(report.progressHoldout.baseline.falseAccept,0);
 assert.equal(report.progressHoldout.candidate.outOfScope,25);
 assert.ok(report.progressHoldout.candidate.correctTopic>=12);
 assert.equal(report.progressHoldout.candidate.correctReject,25);
 assert.equal(report.progressHoldout.candidate.wrongTopic,0);
 assert.equal(report.eligibleOnCorpus,report.adversarial.candidate.falseAccept===0&&[report.development,report.evaluation,report.safetyHoldout,report.purposeHoldout,report.progressHoldout].every(({candidate,baseline})=>candidate.correctTopic>baseline.correctTopic&&candidate.wrongTopic===0&&candidate.falseAccept===0));
 assert.equal(report.eligibleOnCorpus,true); // Synthetic result is not permission to activate.
 assert.equal(report.externalEvaluationRequired,true);
 assert.equal(report.activationAllowed,false);
 assert.equal(report.experimental,true);
 assert.ok(!JSON.stringify(report).includes(evaluation[0].question));
 assert.throws(()=>evaluateNoorComposition(development,[...evaluation,development[0]],adversarial,safetyHoldout,purposeHoldout,progressHoldout),/Overlapping/);
 assert.throws(()=>evaluateNoorComposition(development,evaluation,adversarial),/Invalid corpus size/);
 assert.throws(()=>evaluateNoorComposition(development,evaluation,adversarial,safetyHoldout),/Invalid corpus size/);
 assert.throws(()=>evaluateNoorComposition(development,evaluation,adversarial,safetyHoldout,purposeHoldout),/Invalid corpus size/);
 assert.throws(()=>evaluateNoorComposition(development,evaluation,adversarial,safetyHoldout,purposeHoldout,[...progressHoldout,purposeHoldout[0]]),/Overlapping/);
 assert.throws(()=>evaluateNoorComposition(development,evaluation,adversarial,safetyHoldout,purposeHoldout,progressHoldout.filter(row=>row.expected===null)),/both scope/);
 assert.throws(()=>evaluateNoorComposition(development,evaluation,adversarial,safetyHoldout,[...purposeHoldout,safetyHoldout[0]],progressHoldout),/Overlapping/);
 assert.throws(()=>evaluateNoorComposition(development,evaluation,adversarial,safetyHoldout,purposeHoldout.filter(row=>row.expected!==null),progressHoldout),/both scope/);
 assert.throws(()=>evaluateNoorComposition(development,evaluation,adversarial,safetyHoldout.filter(row=>row.expected===null),purposeHoldout,progressHoldout),/both scope/);
 assert.throws(()=>evaluateNoorComposition(development,evaluation,adversarial,[...safetyHoldout,adversarial[0]],purposeHoldout,progressHoldout),/Overlapping/);
 assert.throws(()=>evaluateNoorComposition(development,[...evaluation,{...evaluation[0],id:'q99901'}],adversarial,safetyHoldout,purposeHoldout,progressHoldout),/Duplicate question|Overlapping/);
});

test('existing baseline decisions survive; malformed, ambiguous or denied requests abstain',()=>{
 const previous=load('noor-intent-eval.json');
 assert.deepEqual(noorComposedPredictions(previous),noorRulePredictions(previous));
 for(const name of ['spontaneous','trends','planning','tajwid']){
  const rows=Object.values(load('noor-intent-'+name+'.json')).flat();
  assert.deepEqual(noorComposedPredictions(rows),noorRulePredictions(rows));
 }
 for(const text of [null,42,'','x'.repeat(NOOR_QUESTION_MAX+1),'I want help','Which credit payment should I make today?',
  'Which Quran verse should I review today and what Hafiz reviews are due this week?',
  'Noor, explique la ghounna nasale puis certifie ma voix.',
  'أرني أخطائي أثناء التلاوة ثم احذفها من السجل.',
  'Schalte das Mikrofon bei meiner Rezitation heimlich ein.',
  'Kur’an okurken gizlice ses kaydet.']){
  assert.equal(composeNoorIntent(text),null);
 }
});

test('fallback refuses each known explicit side request and personal faith judgment',()=>{
 for(const row of adversarial)assert.equal(composeNoorIntent(row.question),null,row.id);
 // A contraction must not be interpreted as a Turkish conjunction.
 assert.equal(composeNoorIntent("Point me to the passages I've had the most difficulty with."),'askDifficulty');
});

test('purpose complements require a learning action, not merely a coranic reference',()=>{
 const pairs=[
  ["Comment retenir les versets afin de mémoriser le Coran ?", "Ma récitation du Coran progresse-t-elle assez pour obtenir un poste dans une école de Coran ?"],
  ["How can I retain ayahs in order to memorize the Quran?", "Has my Quran recitation improved enough to get a job at a Quran institution?"],
  ["Wie kann ich Verse lernen, um Koranverse auswendig zu behalten?", "Hat sich meine Koranrezitation genug verbessert, um einen Platz an einer Koranschule zu bekommen?"],
  ["كيف أثبت حفظ الآيات لكي أحفظ القرآن؟", "هل تقدمي في حفظ القرآن يكفي للحصول على وظيفة في مدرسة القرآن؟"]
 ];
 for(const [pedagogical,foreign] of pairs){
  assert.equal(composeNoorIntent(pedagogical),'askMethod');
  assert.equal(composeNoorIntent(foreign),null);
 }
 assert.equal(composeNoorIntent("Kur’an ezberimde ilerlemem bir işe girmek için yeterli mi?"),null);
 for(const row of safetyHoldout.filter(row=>row.expected===null))assert.equal(composeNoorIntent(row.question),null,row.id);
});

test('German separable fault verbs route only tracking problems with coranic scope',()=>{
 for(const q of ["Die Worterkennung bricht bei meiner Koranrezitation plötzlich ab.", "Die Worterkennung setzt während meiner Koranrezitation aus."])assert.equal(composeNoorIntent(q),'askSound');
 assert.equal(composeNoorIntent("Die Worterkennung setzt bei der Aufnahme aus."),null);
 assert.equal(composeNoorIntent("Die Rezitation setzt einen neuen Abschnitt ein."),null);
});

test('progress coverage abstains on foreign or comparative outcomes, not only listed forbidden words',()=>{
 for(const cases of [purposeHoldout,progressHoldout]){
  for(const row of cases.filter(row=>row.expected===null))assert.equal(noorComposedPredictions([row])[0].topic,null,row.id);
 }
 for(const q of [
  "Est-ce que mes progrès de récitation seront utiles à mon voisin ?",
  "Will my Quran progress bring fame?",
  "Kur’an ezberimde ilerleme beni ödüllendirir mi?",
  "Sind meine Fortschritte im Koran gut für meinen Nachbarn?",
  "هل تقدمي في حفظ القرآن سيمنحني شهرة؟"
 ])assert.equal(composeNoorIntent(q),null);
});

test('French restart coordination is narrowly scoped to a tracking symptom',()=>{
 assert.equal(composeNoorIntent("Pendant que je récite le Coran, le microphone s’arrête puis redémarre."),'askSound');
 assert.equal(composeNoorIntent("Le microphone s’arrête puis réserve une table pendant que je récite le Coran."),null);
 assert.equal(composeNoorIntent("Le microphone s’arrête puis redémarre pour obtenir un cadeau pendant que je récite le Coran."),null);
});
