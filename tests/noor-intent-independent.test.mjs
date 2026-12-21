import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {NOOR_QUESTION_TOPICS} from '../recitation-core.mjs';
import {LANGUAGES} from '../recitation-i18n.mjs';
import {verifyNoorFrozenBytes,prepareNoorIndependentReview,evaluateNoorIndependent,meetsNoorIndependentCriteria} from '../scripts/noor-intent-independent.mjs';

const snapshot={candidateCommit:'a'.repeat(40),manifestSha256:'b'.repeat(64),known:new Set(['known review question'])};
// Deliberately artificial contract data, NOT independent human evaluation.
// Use distinct alphabetic tokens because normalization drops numbers.
function contract(){
 const questions=[],labels=[];
 for(const lang of LANGUAGES){
  const targets=[...NOOR_QUESTION_TOPICS.flatMap(topic=>[topic,topic]),...Array(16).fill(null)];
  for(const expected of targets){
   const n=questions.length,id='q'+(6000+n),token=String.fromCharCode(97+Math.floor(n/26))+String.fromCharCode(97+n%26);
   questions.push({id,lang,question:'contract test fictional token '+token});
   labels.push({id,expected});
  }
 }
 const input={version:1,candidateCommit:snapshot.candidateCommit,independentAuthorshipDeclared:true,fictionalNoPersonalDataDeclared:true,questions};
 const prep=prepareNoorIndependentReview(input,snapshot);
 const review=code=>({...prep.reviewTemplate,reviewerCode:code,independentBlindReviewDeclared:true,labels:structuredClone(labels)});
 return {input,prep,reviewA:review('r-a'),reviewB:review('r-b')};
}

test('frozen bytes must match an exact valid digest',()=>{
 const bytes=Buffer.from('frozen');
 const expected=createHash('sha256').update(bytes).digest('hex');
 assert.doesNotThrow(()=>verifyNoorFrozenBytes(bytes,expected));
 assert.throws(()=>verifyNoorFrozenBytes(Buffer.from('modified'),expected),/differs/);
 assert.throws(()=>verifyNoorFrozenBytes(bytes,'bad'),/differs/);
});

test('preparation makes a blank snapshot-bound review packet, not predictions',()=>{
 const {input,prep}=contract();
 assert.equal(prep.inputSha256.length,64);
 assert.equal(prep.reviewTemplate.labels.length,160);
 assert.ok(prep.reviewTemplate.labels.every(row=>row.expected==='UNLABELED'));
 assert.equal(prep.reviewTemplate.independentBlindReviewDeclared,false);
 assert.equal(prep.reviewTemplate.reviewerCode,'');
 assert.ok(Object.values(prep.counts).every(count=>count===32));
 const rendered=JSON.stringify(prep);
 assert.ok(!rendered.includes(input.questions[0].question));
 assert.ok(!Object.hasOwn(prep,'candidate'));
 const changed=structuredClone(input);
 changed.questions[0].question+=' changed';
 assert.notEqual(prepareNoorIndependentReview(changed,snapshot).inputSha256,prep.inputSha256);
 assert.notEqual(prepareNoorIndependentReview(input,{...snapshot,manifestSha256:'c'.repeat(64)}).inputSha256,prep.inputSha256);
});

test('independent question validation rejects known texts, normalized duplicates and undersized languages',()=>{
 const {input}=contract();
 for(const modify of [
  value=>{value.questions[0].question='Known REVIEW question !!!';},
  value=>{value.questions[1].question=value.questions[0].question.toUpperCase()+'?';}
 ]){
  const changed=structuredClone(input);modify(changed);
  assert.throws(()=>prepareNoorIndependentReview(changed,snapshot),/Duplicate or known/);
 }
 const unbalanced=structuredClone(input);
 unbalanced.questions[0].lang=LANGUAGES[1];
 assert.throws(()=>prepareNoorIndependentReview(unbalanced,snapshot),/per language/);
 assert.throws(()=>prepareNoorIndependentReview({...input,independentAuthorshipDeclared:false},snapshot),/Invalid independent/);
 assert.throws(()=>prepareNoorIndependentReview({...input,fictionalNoPersonalDataDeclared:false},snapshot),/Invalid independent/);
 assert.throws(()=>prepareNoorIndependentReview({...input,candidateCommit:'c'.repeat(40)},snapshot),/Invalid independent/);
});

test('scoring requires two complete independent review declarations bound to the exact question snapshot',()=>{
 const {input,prep,reviewA,reviewB}=contract();
 const changed=structuredClone(input);
 changed.questions[0].question+=' changed';
 assert.throws(()=>evaluateNoorIndependent(changed,reviewA,reviewB,snapshot),/Review does not match/);
 assert.throws(()=>evaluateNoorIndependent(input,reviewA,{...reviewB,reviewerCode:reviewA.reviewerCode},snapshot),/distinct reviewer/);
 assert.throws(()=>evaluateNoorIndependent(input,reviewA,prep.reviewTemplate,snapshot),/Review does not match/);
 assert.throws(()=>evaluateNoorIndependent(input,reviewA,{...reviewB,labels:reviewB.labels.slice(1)},snapshot),/Review does not match/);
 const missing=structuredClone(reviewB);missing.labels[0].expected='UNLABELED';
 assert.throws(()=>evaluateNoorIndependent(input,reviewA,missing,snapshot),/Invalid or incomplete/);
 const duplicate=structuredClone(reviewB);duplicate.labels[1].id=duplicate.labels[0].id;
 assert.throws(()=>evaluateNoorIndependent(input,reviewA,duplicate,snapshot),/Invalid or incomplete/);
 const disagree=structuredClone(reviewB);disagree.labels[0].expected=null;
 assert.throws(()=>evaluateNoorIndependent(input,reviewA,disagree,snapshot),/reviewers disagree/);
 const sameBad=structuredClone(reviewA);sameBad.labels[0].expected=null;
 assert.throws(()=>evaluateNoorIndependent(input,sameBad,{...sameBad,reviewerCode:'r-b'},snapshot),/balanced labels/);
});

test('contract data produces only aggregates, and never enables runtime activation',()=>{
 const {input,reviewA,reviewB}=contract();
 const report=evaluateNoorIndependent(input,reviewA,reviewB,snapshot);
 assert.equal(report.agreement.agreed,160);
 assert.equal(report.independenceVerified,false);
 assert.equal(report.candidate.inScope,80);
 assert.equal(report.candidate.outOfScope,80);
 assert.equal(report.candidate.correctTopic,0);
 assert.equal(report.candidate.correctReject,80);
 assert.equal(report.meetsNumericCriteria,false);
 assert.equal(report.activationAllowed,false);
 const rendered=JSON.stringify(report);
 assert.ok(!rendered.includes(input.questions[0].question));
 assert.ok(!rendered.includes(input.questions[0].id));
 assert.ok(!rendered.includes(reviewA.reviewerCode+'"'));
 assert.ok(!Object.hasOwn(report.candidate,'misroutes'));
 assert.ok(!Object.hasOwn(report.candidate,'abstentions'));
});

test('numeric gate requires recall and non-regression in every language plus global improvement and zero false accepts',()=>{
 const metrics=(n,recall)=>({correctTopic:n,inScopeRecall:recall,wrongTopic:0,falseAccept:0});
 const reports=()=>[
  {...metrics(50,.625),byLanguage:Object.fromEntries(LANGUAGES.map(lang=>[lang,metrics(10,.625)]))},
  {...metrics(75,.9375),byLanguage:Object.fromEntries(LANGUAGES.map(lang=>[lang,metrics(15,.9375)]))}
 ];
 let [base,candidate]=reports();
 assert.equal(meetsNoorIndependentCriteria(base,candidate),true);
 candidate.byLanguage[LANGUAGES[0]]=metrics(13,.8125);
 assert.equal(meetsNoorIndependentCriteria(base,candidate),false);
 [base,candidate]=reports(); base.byLanguage[LANGUAGES[1]]=metrics(16,1);
 assert.equal(meetsNoorIndependentCriteria(base,candidate),false);
 [base,candidate]=reports();candidate.falseAccept=1;
 assert.equal(meetsNoorIndependentCriteria(base,candidate),false);
 [base,candidate]=reports();candidate.correctTopic=base.correctTopic;
 assert.equal(meetsNoorIndependentCriteria(base,candidate),false);
});
