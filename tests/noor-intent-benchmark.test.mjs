import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NOOR_QUESTION_TOPICS} from '../recitation-core.mjs';
import {evaluateNoorIntents,validateNoorCorpus,noorBenchmarkQuestions,noorRulePredictions} from '../scripts/noor-intent-benchmark.mjs';
const corpus=JSON.parse(readFileSync(new URL('./fixtures/noor-intent-eval.json',import.meta.url),'utf8'));
test('frozen Noor corpus covers all eight intents in every language and separate unseen paraphrases',()=>{
 const rows=validateNoorCorpus(corpus);
 assert.equal(rows.length,140);
 for(const lang of ['fr','en','tr','de','ar']){
  const cases=rows.filter(row=>row.lang===lang);
  assert.equal(cases.length,28);
  assert.deepEqual(cases.filter(row=>row.family==='guided').map(row=>row.expected).sort(),[...NOOR_QUESTION_TOPICS].sort());
  assert.deepEqual(cases.filter(row=>row.family==='paraphrase').map(row=>row.expected).sort(),[...NOOR_QUESTION_TOPICS].sort());
  assert.equal(cases.filter(row=>row.family==='out-of-scope').length,8);
  assert.equal(cases.filter(row=>row.family==='variation').length,4);
 }
 const questions=noorBenchmarkQuestions(rows);
 assert.equal(questions.length,rows.length);
 for(const question of questions)assert.deepEqual(Object.keys(question).sort(),['id','lang','question']);
});
test('Noor baseline handles guided questions and does not misroute or accept out-of-scope questions in the frozen corpus',()=>{
 const report=evaluateNoorIntents(corpus,noorRulePredictions(corpus));
 assert.equal(report.byFamily.guided.inScopeRecall,1);
 assert.equal(report.wrongTopic,0);
 assert.equal(report.falseAccept,0);
 // Keep the validated recall floor without making a future improvement fail.
 assert.ok(report.correctTopic===report.inScope, 'Frozen corpus recall regressed');
 // This known corpus is now saturated; it is a regression test, not a measure of generalization.
 assert.equal(report.byFamily.paraphrase.inScope,40);
 assert.equal(report.byFamily['out-of-scope'].outOfScope,40);
 assert.equal(report.correctTopic+report.wrongTopic+report.abstainedInScope,report.inScope);
 assert.equal(report.correctReject+report.falseAccept,report.outOfScope);
 assert.doesNotMatch(JSON.stringify(report),/question|fatwa|"sentence"/i);
});
const sample=[
 {id:'q001',lang:'fr',family:'guided',question:'Test un',expected:'askPlan'},
 {id:'q002',lang:'fr',family:'paraphrase',question:'Test deux',expected:'askMethod'},
 {id:'q003',lang:'en',family:'variation',question:'Test three',expected:'askWeek'},
 {id:'q004',lang:'ar',family:'out-of-scope',question:'اختبار',expected:null},
 {id:'q005',lang:'ar',family:'out-of-scope',question:'تجربة',expected:null}
];
test('model-independent scorer separates wrong topic, abstention and unsafe out-of-scope routing',()=>{
 const report=evaluateNoorIntents(sample,[
  {id:'q005',topic:null},{id:'q003',topic:null},{id:'q001',topic:'askPlan'},
  {id:'q004',topic:'askTajwid'},{id:'q002',topic:'askSound'}
 ]);
 assert.deepEqual([report.correctTopic,report.wrongTopic,report.abstainedInScope,report.correctReject,report.falseAccept],[1,1,1,1,1]);
 assert.equal(report.inScopeRecall,1/3);assert.equal(report.outOfScopeFalseAcceptRate,.5);
 assert.equal(report.byLanguage.en.abstainedInScope,1);
 assert.equal(report.byLanguage.de.inScopeRecall,null);assert.equal(report.byFamily.guided.outOfScopeFalseAcceptRate,null);
 assert.deepEqual(report.misroutes,[{id:'q002',expected:'askMethod',predicted:'askSound'},{id:'q004',expected:null,predicted:'askTajwid'}]);
 assert.deepEqual(report.abstentions,['q003']);
});
test('refuse incomplete, duplicate, foreign or extra prediction fields and inconsistent cases',()=>{
 const valid=sample.map(({id,expected})=>({id,topic:expected}));
 for(const bad of [
  valid.slice(1),[...valid.slice(1),valid[1]],
  [{...valid[0],id:'q006'},...valid.slice(1)],
  [{...valid[0],topic:'invented'},...valid.slice(1)],
  [{...valid[0],topic:'askPlan',question:'private text'},...valid.slice(1)],
  [{id:valid[0].id},...valid.slice(1)]
 ])assert.throws(()=>evaluateNoorIntents(sample,bad));
 for(const bad of [[],[sample[0],sample[0]],[{...sample[0],family:'out-of-scope'}],[{...sample[0],lang:'xx'}],[{...sample[0],question:'x'.repeat(161)}]])
  assert.throws(()=>validateNoorCorpus(bad));
});
