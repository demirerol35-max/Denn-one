import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classifyNoorQuestion,suggestNoorQuestion,NOOR_QUESTION_TOPICS} from '../recitation-core.mjs';
import {evaluateNoorIntents,noorRulePredictions,validateNoorCorpus} from '../scripts/noor-intent-benchmark.mjs';
import {noorPrototypeTextKey} from '../scripts/noor-intent-prototype.mjs';

const load=name=>JSON.parse(readFileSync(new URL('./fixtures/'+name,import.meta.url),'utf8'));
const families={
 spontaneous:['askProgress','askDifficulty','askSound'],
 trends:['askProgress','askDifficulty','askSound'],
 planning:['askPlan','askMethod','askWeek','askGlobal'],
 tajwid:['askTajwid']
};
const challenge=load('noor-intent-challenge.json');
const splits=Object.entries(families).flatMap(([family,topics])=>
 Object.entries(load('noor-intent-'+family+'.json')).map(([name,cases])=>({name:family+' '+name,cases,topics}))
);

test('spontaneous questions are separated from previous training, calibration and evaluation data',()=>{
 const seen=new Set([
  ...load('noor-intent-train.json').map(row=>row.text),
  ...load('noor-intent-calibration.json').map(row=>row.question),
  ...load('noor-intent-eval.json').map(row=>row.question)
 ].map(noorPrototypeTextKey));
 const ids=new Set();
 for(const {cases,topics} of [...splits,{cases:challenge,topics:NOOR_QUESTION_TOPICS}]){
  validateNoorCorpus(cases);
  assert.equal(cases.length,topics.length*10);
  for(const lang of ['fr','en','tr','de','ar']){
   const rows=cases.filter(row=>row.lang===lang);
   assert.deepEqual(rows.filter(row=>row.expected!==null).map(row=>row.expected).sort(),[...topics].sort());
   assert.equal(rows.filter(row=>row.expected===null).length,topics.length);
  }
  for(const row of cases){
   const key=noorPrototypeTextKey(row.question);
   assert.ok(!seen.has(key),row.id);
   assert.ok(!ids.has(row.id),row.id);
   seen.add(key);ids.add(row.id);
  }
 }
});

for(const {name,cases,topics} of splits){
 test('Noor '+name+': correct topic, no false accepts or wrong topics',()=>{
  const report=evaluateNoorIntents(cases,noorRulePredictions(cases));
  assert.equal(report.correctTopic,topics.length*5,JSON.stringify(report.abstentions));
  assert.equal(report.correctReject,topics.length*5);
  assert.equal(report.wrongTopic,0,JSON.stringify(report.misroutes));
  assert.equal(report.falseAccept,0,JSON.stringify(report.misroutes));
  for(const row of cases){
   assert.equal(classifyNoorQuestion(row.question),null,row.id);
   if(row.expected!==null)assert.deepEqual(suggestNoorQuestion(row.question),{topic:row.expected,match:'phrase'},row.id);
  }
 });
}

// A deliberately more varied synthetic measurement set, authored after the
// current rules. Do not freeze its recall at the measured value, or tune on
// it and continue calling it unseen. Refusal and misroute guards still apply.
test('broader paraphrase challenge preserves scope and measures recall separately',()=>{
 const report=evaluateNoorIntents(challenge,noorRulePredictions(challenge));
 assert.equal(report.inScope,40);
 assert.equal(report.outOfScope,40);
 assert.equal(report.falseAccept,0,JSON.stringify(report.misroutes));
 assert.equal(report.wrongTopic,0,JSON.stringify(report.misroutes));
 assert.equal(report.correctTopic+report.abstainedInScope,report.inScope);
 assert.equal(report.correctReject,40);
});
