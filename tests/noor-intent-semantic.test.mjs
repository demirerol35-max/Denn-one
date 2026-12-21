import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NOOR_QUESTION_TOPICS} from '../recitation-core.mjs';
import {evaluateNoorIntents,noorRulePredictions} from '../scripts/noor-intent-benchmark.mjs';
import {evaluateNoorSemantic,noorSemanticInputs} from '../scripts/noor-intent-semantic.mjs';

const load=name=>JSON.parse(readFileSync(new URL('./fixtures/'+name,import.meta.url),'utf8'));
const training=load('noor-intent-train.json'),frozenCalibration=load('noor-intent-calibration.json'),frozenEvaluation=load('noor-intent-eval.json');
// Contract-only examples: preserve a reachable improvement branch in the
// evaluator even when the historical benchmark is saturated. These cases are
// not added to the historical benchmark or reported as model performance.
const calibration=[...frozenCalibration,{id:'q99001',lang:'en',family:'paraphrase',question:'I have time for a single verse from this surah today; where should I start?',expected:'askPlan'}];
const evaluation=[...frozenEvaluation,{id:'q99002',lang:'en',family:'paraphrase',question:'I can practise one passage in this surah before work; which one should I choose?',expected:'askPlan'}];
const topics=[null,...NOOR_QUESTION_TOPICS],dimension=topics.length;
const input=noorSemanticInputs(training,calibration,evaluation);
const oneHot=topic=>topics.map(candidate=>candidate===topic?1:0);
// Deliberately artificial oracle vectors, only for exercising the evaluator.
// Never report these as a model's measured recognition quality.
function fixture(cal=calibration,ev=evaluation){
 const packet=noorSemanticInputs(training,cal,ev);
 const labels=[...training.map(row=>row.topic),...cal.map(row=>row.expected),...ev.map(row=>row.expected)];
 return {version:1,inputSha256:packet.inputSha256,
  model:{id:'synthetic-test-only',revision:'a'.repeat(40),artifactSha256:'b'.repeat(64),encoder:'test-one-hot',dimension},
  vectors:packet.items.map(({id},index)=>({id,vector:oneHot(labels[index])}))};
}
const evaluate=bundle=>evaluateNoorSemantic(training,calibration,evaluation,bundle);
const evalOffset=training.length+calibration.length;
test('semantic input export is deterministic and label/split-free',()=>{
 assert.deepEqual(input,noorSemanticInputs(training,calibration,evaluation));
 assert.equal(input.items.length,398);
 assert.equal(new Set(input.items.map(item=>item.id)).size,398);
 for(const item of input.items)assert.deepEqual(Object.keys(item).sort(),['id','text']);
 assert.match(input.inputSha256,/^[a-f0-9]{64}$/);
 const changedEvaluation=evaluation.map((row,i)=>i===0?{...row,question:row.question+' ?'}:row);
 assert.notEqual(noorSemanticInputs(training,calibration,changedEvaluation).inputSha256,input.inputSha256);
});
test('oracle vectors exercise a passing corpus gate but cannot activate a model',()=>{
 const report=evaluate(fixture());
 // Compare the exact current baseline; its quality floor lives in the benchmark test.
 assert.deepEqual(report.baseline,evaluateNoorIntents(evaluation,noorRulePredictions(evaluation)));
 assert.equal(report.semantic.correctTopic,101);
 assert.equal(report.semantic.falseAccept,0);
 assert.equal(report.semantic.wrongTopic,0);
 assert.equal(report.eligibleOnCorpus,true);
 assert.equal(report.activationAllowed,false);
 assert.equal(report.semantic.byFamily.paraphrase.correctTopic,41);
 assert.equal(JSON.stringify(report).includes(evaluation[0].question),false);
 assert.deepEqual(evaluate({...fixture(),vectors:fixture().vectors.reverse()}),report);
});
test('a saturated historical benchmark cannot justify activation even with oracle vectors',()=>{
 const report=evaluateNoorSemantic(training,frozenCalibration,frozenEvaluation,fixture(frozenCalibration,frozenEvaluation));
 assert.equal(report.baseline.correctTopic,100);
 assert.equal(report.semantic.correctTopic,100);
 assert.equal(report.eligibleOnCorpus,false);
 assert.equal(report.activationAllowed,false);
});
test('holdout errors block the gate without changing the calibration threshold',()=>{
 const bundle=fixture(),clean=evaluate(bundle);
 const negative=evaluation.findIndex(row=>row.expected===null);
 bundle.vectors[evalOffset+negative].vector=oneHot('askPlan');
 const report=evaluate(bundle);
 assert.deepEqual(report.threshold,clean.threshold);
 assert.deepEqual(report.developmentSemantic,clean.developmentSemantic);
 assert.equal(report.semantic.falseAccept,1);
 assert.equal(report.eligibleOnCorpus,false);
 assert.equal(report.activationAllowed,false);
});
test('a wrong topic on an unrecognized holdout question rejects the candidate',()=>{
 const bundle=fixture(),baseline=noorRulePredictions(evaluation);
 const index=evaluation.findIndex((row,i)=>row.expected!==null&&baseline[i].topic===null);
 bundle.vectors[evalOffset+index].vector=oneHot(topics.find(topic=>topic!==null&&topic!==evaluation[index].expected));
 const report=evaluate(bundle);
 assert.equal(report.semantic.wrongTopic,1);
 assert.equal(report.eligibleOnCorpus,false);
});
test('abstention, a competing negative class and ties do not override the baseline',()=>{
 const bundle=fixture(),baseline=noorRulePredictions(evaluation);
 const index=evaluation.findIndex((row,i)=>row.expected!==null&&baseline[i].topic===null);
 const known=evaluation.findIndex((row,i)=>baseline[i].topic!==null&&row.expected!==null);
 bundle.vectors[evalOffset+index].vector=oneHot(null);
 bundle.vectors[evalOffset+known].vector=oneHot(null);
 const report=evaluate(bundle);
 assert.equal(report.semantic.abstainedInScope,1);
 assert.equal(report.semantic.wrongTopic,0);
 assert.equal(report.semantic.correctTopic,100);
 bundle.vectors[evalOffset+index].vector=topics.map(topic=>topic==='askPlan'||topic==='askMethod'?1:0);
 assert.equal(evaluate(bundle).semantic.abstainedInScope,1);
});
test('no useful safe calibration threshold falls back to baseline',()=>{
 const bundle=fixture();
 for(let i=training.length;i<evalOffset;i++)bundle.vectors[i].vector=oneHot(null);
 const report=evaluate(bundle);
 assert.equal(report.threshold,null);
 assert.deepEqual(report.semantic,report.baseline);
 assert.equal(report.eligibleOnCorpus,false);
});
test('strict import rejects stale input digests, unknown IDs, duplicates, extra fields and invalid vectors',()=>{
 for(const alter of [
  b=>b.inputSha256='0'.repeat(64),
  b=>b.vectors.pop(),
  b=>b.vectors[1].id=b.vectors[0].id,
  b=>b.vectors[0].id='unregistered',
  b=>b.vectors[0].topic='askPlan',
  b=>b.vectors[0].vector=Array(dimension).fill(0),
  b=>b.vectors[0].vector[0]=NaN,
  b=>b.vectors[0].vector[0]=Infinity,
  b=>b.vectors[0].vector[0]='1',
  b=>b.vectors[0].vector.pop(),
  b=>b.model.dimension=999999,
  b=>b.model.revision='main',
  b=>b.model.artifactSha256='not-a-hash'
 ]){
  const bundle=fixture();alter(bundle);
  assert.throws(()=>evaluate(bundle));
 }
});
test('finite extremes normalize without overflow or underflow',()=>{
 const bundle=fixture();
 for(const [index,row] of bundle.vectors.entries()){
  const scale=index%2?Number.MAX_VALUE:Number.MIN_VALUE;
  row.vector=row.vector.map(value=>value*scale);
 }
 assert.equal(evaluate(bundle).semantic.correctTopic,101);
});
