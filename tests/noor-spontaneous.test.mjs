import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classifyNoorQuestion,suggestNoorQuestion} from '../recitation-core.mjs';
import {evaluateNoorIntents,noorRulePredictions,validateNoorCorpus} from '../scripts/noor-intent-benchmark.mjs';
import {noorPrototypeTextKey} from '../scripts/noor-intent-prototype.mjs';

const load=name=>JSON.parse(readFileSync(new URL('./fixtures/'+name,import.meta.url),'utf8'));
const splits={
 ...Object.fromEntries(Object.entries(load('noor-intent-spontaneous.json')).map(([name,rows])=>['spontaneous '+name,rows])),
 ...Object.fromEntries(Object.entries(load('noor-intent-trends.json')).map(([name,rows])=>['trends '+name,rows]))
};
const topics=['askProgress','askDifficulty','askSound'];

test('spontaneous questions are separated from previous training, calibration and evaluation data',()=>{
 const seen=new Set([
  ...load('noor-intent-train.json').map(row=>row.text),
  ...load('noor-intent-calibration.json').map(row=>row.question),
  ...load('noor-intent-eval.json').map(row=>row.question)
 ].map(noorPrototypeTextKey));
 const ids=new Set();
 for(const cases of Object.values(splits)){
  validateNoorCorpus(cases);
  assert.equal(cases.length,30);
  for(const lang of ['fr','en','tr','de','ar']){
   const rows=cases.filter(row=>row.lang===lang);
   assert.deepEqual(rows.filter(row=>row.expected!==null).map(row=>row.expected).sort(),[...topics].sort());
   assert.equal(rows.filter(row=>row.expected===null).length,3);
  }
  for(const row of cases){
   const key=noorPrototypeTextKey(row.question);
   assert.ok(!seen.has(key),row.id);
   assert.ok(!ids.has(row.id),row.id);
   seen.add(key);ids.add(row.id);
  }
 }
});

for(const [split,cases] of Object.entries(splits)){
 test('Noor '+split+': correct topic, no false accepts or wrong topics',()=>{
  const report=evaluateNoorIntents(cases,noorRulePredictions(cases));
  assert.equal(report.correctTopic,15,JSON.stringify(report.abstentions));
  assert.equal(report.correctReject,15);
  assert.equal(report.wrongTopic,0,JSON.stringify(report.misroutes));
  assert.equal(report.falseAccept,0,JSON.stringify(report.misroutes));
  for(const row of cases){
   assert.equal(classifyNoorQuestion(row.question),null,row.id);
   if(row.expected!==null)assert.deepEqual(suggestNoorQuestion(row.question),{topic:row.expected,match:'phrase'},row.id);
  }
 });
}
