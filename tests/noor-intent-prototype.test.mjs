import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateNoorIntents,noorRulePredictions} from '../scripts/noor-intent-benchmark.mjs';
import {trainNoorPrototype,calibrateNoorPrototype,noorPrototypePredictions,assertNoorPrototypeSplit} from '../scripts/noor-intent-prototype.mjs';
const load=name=>JSON.parse(readFileSync(new URL('./fixtures/'+name,import.meta.url),'utf8'));
const training=load('noor-intent-train.json'),calibration=load('noor-intent-calibration.json'),evaluation=load('noor-intent-eval.json');
test('the offline Noor intent prototype calibrates on separate examples and reports the frozen comparison',()=>{
 assertNoorPrototypeSplit(training,calibration,evaluation);
 const model=trainNoorPrototype(training),threshold=calibrateNoorPrototype(model,calibration);
 assert.deepEqual(calibrateNoorPrototype(model,calibration),threshold);
 const report=evaluateNoorIntents(calibration,noorPrototypePredictions(model,calibration,threshold));
 assert.equal(report.wrongTopic,0);assert.equal(report.falseAccept,0);
 const score=evaluateNoorIntents(evaluation,noorPrototypePredictions(model,evaluation,threshold));
 const baseline=evaluateNoorIntents(evaluation,noorRulePredictions(evaluation));
 assert.equal(score.cases,140);
 assert.equal(score.byFamily.guided.inScopeRecall,baseline.byFamily.guided.inScopeRecall);
 // Frozen results are reported even when the candidate is not eligible.
 assert.equal(score.correctTopic+score.wrongTopic+score.abstainedInScope,score.inScope);
});
test('prototype abstention falls back to baseline, rejects invalid model threshold and detects overlap',()=>{
 const model=trainNoorPrototype(training);
 assert.deepEqual(noorPrototypePredictions(model,evaluation,null),noorRulePredictions(evaluation));
 assert.throws(()=>noorPrototypePredictions(model,evaluation,{score:0,margin:0}));
 assert.throws(()=>trainNoorPrototype([{topic:'askPlan',text:'bonjour'}]));
 assert.throws(()=>assertNoorPrototypeSplit(training,[{...calibration[0],question:training[0].text}],evaluation));
 assert.equal(model.rank(''),null);
});
