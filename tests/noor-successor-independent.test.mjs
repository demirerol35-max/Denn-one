import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {NOOR_QUESTION_TOPICS} from '../recitation-core.mjs';
import {LANGUAGES} from '../recitation-i18n.mjs';
import {noorPrototypeTextKey} from '../scripts/noor-intent-prototype.mjs';
import {loadNoorIndependentSnapshot,prepareNoorIndependentReview,evaluateNoorIndependent} from '../scripts/noor-intent-independent.mjs';
import {loadNoorSuccessorSnapshot,successorKnownQuestions} from '../scripts/noor-intent-successor-independent.mjs';
import {microphone,practice} from './fixtures/noor-successor-regressions.mjs';

const cli=new URL('../scripts/run-noor-independent-eval.mjs',import.meta.url);
const fixture=JSON.parse(readFileSync(new URL('./fixtures/noor-successor-regressions.json',import.meta.url)));
const base=await loadNoorIndependentSnapshot();
const successor=await loadNoorSuccessorSnapshot();

// Artificial contract data, not an independent review.
function contract(snapshot){
 const questions=[],labels=[];
 for(const lang of LANGUAGES){
  const targets=[...NOOR_QUESTION_TOPICS.flatMap(topic=>[topic,topic]),...Array(16).fill(null)];
  for(const expected of targets){
   const n=questions.length,id='q'+(6000+n),token=String.fromCharCode(97+Math.floor(n/26))+String.fromCharCode(97+n%26);
   questions.push({id,lang,question:'successor contract fictional token '+token});
   labels.push({id,expected});
  }
 }
 return {
  input:{version:1,candidateCommit:snapshot.candidateCommit,independentAuthorshipDeclared:true,fictionalNoPersonalDataDeclared:true,questions},
  labels
 };
}

test('successor pins the new candidate and excludes every latest known regression on top of the original corpus',()=>{
 assert.notEqual(successor.candidateCommit,base.candidateCommit);
 assert.notEqual(successor.manifestSha256,base.manifestSha256);
 assert.equal(successor.known.size,972);
 assert.ok([...base.known].every(key=>successor.known.has(key)));
 for(const q of successorKnownQuestions(fixture)){
  assert.ok(successor.known.has(noorPrototypeTextKey(q)),q);
 }
 for(const q of [microphone.development[0][1],practice.evaluation[1][2],microphone.controls[2][1]+', '+microphone.record[2]]){
  assert.ok(!base.known.has(noorPrototypeTextKey(q)),q);
  const {input}=contract(successor);input.questions[0].question=q.toUpperCase()+' ?';
  assert.throws(()=>prepareNoorIndependentReview(input,successor),/Duplicate or known/);
 }
});

test('scoring dispatches to the selected candidate, and review packets cannot be transferred between candidates',()=>{
 // This synthetic unit test intentionally bypasses the known-case exclusion
 // using a mock snapshot. The actual CLI rejects this known example.
 const mock={...successor,known:new Set()},old={...base,known:new Set()};
 const {input,labels}=contract(mock);
 const i=labels.findIndex(row=>row.expected==='askSound'&&input.questions.find(q=>q.id===row.id).lang==='fr');
 input.questions[i].question=microphone.development[0][1];
 const prep=prepareNoorIndependentReview(input,mock);
 const review=code=>({...prep.reviewTemplate,reviewerCode:code,independentBlindReviewDeclared:true,labels});
 const report=evaluateNoorIndependent(input,review('r-a'),review('r-b'),mock);
 assert.equal(report.candidate.correctTopic,1);
 assert.equal(report.activationAllowed,false);
 assert.equal(report.independenceVerified,false);
 const oldInput={...input,candidateCommit:old.candidateCommit};
 assert.throws(()=>evaluateNoorIndependent(oldInput,review('r-a'),review('r-b'),old),/Review does not match/);
 const oldPrep=prepareNoorIndependentReview(oldInput,old);
 const oldReview=code=>({...oldPrep.reviewTemplate,reviewerCode:code,independentBlindReviewDeclared:true,labels});
 assert.equal(evaluateNoorIndependent(oldInput,oldReview('r-a'),oldReview('r-b'),old).candidate.correctTopic,0);
});

test('CLI verification explicitly selects the successor while default still verifies the original',()=>{
 const run=(...args)=>JSON.parse(execFileSync(process.execPath,[cli.pathname,...args],{encoding:'utf8'}));
 assert.equal(run('--verify').candidateCommit,base.candidateCommit);
 const result=run('--successor','--verify');
 assert.equal(result.candidateCommit,successor.candidateCommit);
 assert.equal(result.excludedKnownQuestions,972);
 assert.equal(result.activationAllowed,false);
});

test('CLI can prepare and score a successor contract locally without emitting question text',()=>{
 const dir=mkdtempSync(join(tmpdir(),'noor-successor-contract-'));
 const run=(...args)=>JSON.parse(execFileSync(process.execPath,[cli.pathname,'--successor',...args],{encoding:'utf8'}));
 try{
  const {input,labels}=contract(successor),q=join(dir,'questions.json'),a=join(dir,'a.json'),b=join(dir,'b.json');
  writeFileSync(q,JSON.stringify(input));
  const prep=run('--prepare',q);
  assert.equal(prep.candidateCommit,successor.candidateCommit);
  assert.ok(prep.reviewTemplate.labels.every(row=>row.expected==='UNLABELED'));
  assert.ok(!JSON.stringify(prep).includes(input.questions[0].question));
  const review=code=>({...prep.reviewTemplate,reviewerCode:code,independentBlindReviewDeclared:true,labels});
  writeFileSync(a,JSON.stringify(review('r-a')));writeFileSync(b,JSON.stringify(review('r-b')));
  const report=run('--score',q,a,b);
  assert.equal(report.candidateCommit,successor.candidateCommit);
  assert.equal(report.agreement.agreed,160);
  assert.equal(report.independenceVerified,false);
  assert.equal(report.activationAllowed,false);
  assert.ok(!JSON.stringify(report).includes(input.questions[0].question));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
