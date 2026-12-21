import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NOOR_QUESTION_TOPICS,NOOR_QUESTION_MAX} from '../recitation-core.mjs';
import {evaluateNoorIntents,validateNoorCorpus,noorRulePredictions} from '../scripts/noor-intent-benchmark.mjs';
import {noorPrototypeTextKey} from '../scripts/noor-intent-prototype.mjs';
import {composeNoorIntent,noorComposedPredictions,evaluateNoorComposition} from '../scripts/noor-intent-compose.mjs';

const load=name=>JSON.parse(readFileSync(new URL('./fixtures/'+name,import.meta.url),'utf8'));
const development=load('noor-intent-challenge.json'),evaluation=load('noor-intent-compose-holdout.json'),adversarial=load('noor-intent-compose-adversarial.json'),safetyHoldout=load('noor-intent-compose-safety-holdout.json');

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
 for(const row of [...evaluation,...adversarial,...safetyHoldout]){
  const key=noorPrototypeTextKey(row.question);
  assert.ok(!seen.has(key),row.id);
  seen.add(key);
 }
});

test('composition candidate improves on both splits, but must never activate from synthetic results',()=>{
 const report=evaluateNoorComposition(development,evaluation,adversarial,safetyHoldout);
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
 assert.ok(report.safetyHoldout.candidate.correctTopic>=9);
 assert.ok(report.safetyHoldout.candidate.correctReject>=22);
 assert.equal(report.safetyHoldout.candidate.wrongTopic,0);
 assert.equal(report.eligibleOnCorpus,report.adversarial.candidate.falseAccept===0&&[report.development,report.evaluation,report.safetyHoldout].every(({candidate,baseline})=>candidate.correctTopic>baseline.correctTopic&&candidate.wrongTopic===0&&candidate.falseAccept===0));
 assert.equal(report.eligibleOnCorpus,false); // Novel implicit off-topic goals still fail.
 assert.equal(report.activationAllowed,false);
 assert.equal(report.experimental,true);
 assert.ok(!JSON.stringify(report).includes(evaluation[0].question));
 assert.throws(()=>evaluateNoorComposition(development,[...evaluation,development[0]],adversarial,safetyHoldout),/Overlapping/);
 assert.throws(()=>evaluateNoorComposition(development,evaluation,adversarial),/Invalid corpus size/);
 assert.throws(()=>evaluateNoorComposition(development,evaluation,adversarial,safetyHoldout.filter(row=>row.expected===null)),/both scope/);
 assert.throws(()=>evaluateNoorComposition(development,evaluation,adversarial,[...safetyHoldout,adversarial[0]]),/Overlapping/);
 assert.throws(()=>evaluateNoorComposition(development,[...evaluation,{...evaluation[0],id:'q99901'}],adversarial,safetyHoldout),/Duplicate question|Overlapping/);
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
