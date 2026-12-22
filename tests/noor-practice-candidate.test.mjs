import {practice} from './fixtures/noor-successor-regressions.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NOOR_QUESTION_MAX} from '../recitation-core.mjs';
import {noorPrototypeTextKey} from '../scripts/noor-intent-prototype.mjs';
import {composeNoorMicCandidate} from '../scripts/noor-mic-candidate.mjs';
import {experimentalPracticeIntent,composeNoorPracticeCandidate} from '../scripts/noor-practice-candidate.mjs';

const {development, evaluation, rejected, extraRejected}=practice;

// Fictional, developer-authored regression sets; not independent validation.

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
 for(const q of [null,1,'','x'.repeat(NOOR_QUESTION_MAX+1),...extraRejected]){
  assert.equal(experimentalPracticeIntent(q),null);
 }
});

test('the extension does not alter any frozen historical classification',()=>{
 for(const q of knownQuestions()){
  assert.equal(experimentalPracticeIntent(q),null,q);
  assert.equal(composeNoorPracticeCandidate(q),composeNoorMicCandidate(q),q);
 }
});
