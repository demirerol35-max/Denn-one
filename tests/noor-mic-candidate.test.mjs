import {microphone} from './fixtures/noor-successor-regressions.mjs';
import {composeNoorPracticeCandidate} from '../scripts/noor-practice-candidate.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {suggestNoorQuestion,NOOR_QUESTION_MAX} from '../recitation-core.mjs';
import {composeNoorIntent} from '../scripts/noor-intent-compose.mjs';
import {noorPrototypeTextKey} from '../scripts/noor-intent-prototype.mjs';
import {experimentalMicIntent,composeNoorMicCandidate} from '../scripts/noor-mic-candidate.mjs';

const {development, evaluation, rejected, controls, record, extraRejected}=microphone;

// Authored fictional regressions, not an independent human evaluation.

test('new fictional cases are disjoint from the frozen evaluation corpus',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../scripts/noor-independent-manifest.json',import.meta.url)));
 const seen=new Set();
 for(const {path,kind} of manifest.knownCorpora){
  const data=JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
  const rows=kind==='groups'?Object.values(data).flat():data;
  for(const row of rows)seen.add(noorPrototypeTextKey(kind==='train'?row.text:row.question));
 }
 for(const q of [...development.map(x=>x[1]),...evaluation.map(x=>x[1]),...rejected]){
  const key=noorPrototypeTextKey(q);
  assert.ok(!seen.has(key),q);seen.add(key);
 }
});

test('recognize previously missed microphone symptom in each language without opening the microphone',()=>{
 for(const cases of [development,evaluation]){
  for(const [lang,q] of cases){
   assert.equal(suggestNoorQuestion(q),null,lang);
   assert.equal(composeNoorIntent(q),null,lang);
   assert.equal(experimentalMicIntent(q),'askSound',lang);
   assert.equal(composeNoorMicCandidate(q),'askSound',lang);
  }
 }
});

test('decline other microphone contexts, external purposes and additional commands',()=>{
 for(const q of rejected){
  assert.equal(experimentalMicIntent(q),null,q);
  assert.equal(composeNoorMicCandidate(q),null,q);
 }
 for(const q of [null,1,'', 'x'.repeat(NOOR_QUESTION_MAX+1), ...extraRejected]){
  assert.equal(experimentalMicIntent(q),null);
 }
});

test('new microphone grammar never changes decisions on previously known corpora',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../scripts/noor-independent-manifest.json',import.meta.url)));
 for(const {path,kind} of manifest.knownCorpora){
  const data=JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
  const rows=kind==='groups'?Object.values(data).flat():data;
  for(const row of rows){
   const q=kind==='train'?row.text:row.question;
   assert.equal(experimentalMicIntent(q),null,q);
   assert.equal(composeNoorMicCandidate(q),suggestNoorQuestion(q)?.topic??composeNoorIntent(q),q);
  }
 }
});

// Synthetic minimal pairs. The first command is separated by punctuation,
// the second is a different instruction with no punctuation boundary.

test('keep fault reports but abstain on added microphone control requests',()=>{
 const seen=new Set();
 const manifest=JSON.parse(readFileSync(new URL('../scripts/noor-independent-manifest.json',import.meta.url)));
 for(const {path,kind} of manifest.knownCorpora){
  const data=JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
  for(const row of kind==='groups'?Object.values(data).flat():data)seen.add(noorPrototypeTextKey(row.text??row.question));
 }
 for(const [lang,report,enable,restart] of controls){
  assert.equal(composeNoorPracticeCandidate(report),'askSound',lang);
  for(const q of [report+', '+enable,report+' '+restart]){
   const key=noorPrototypeTextKey(q);
   assert.ok(!seen.has(key),q);seen.add(key);
   assert.equal(composeNoorMicCandidate(q),'askSound',q);
   assert.equal(composeNoorPracticeCandidate(q),null,q);
  }
 }
});

test('recording requests must not be hidden by an earlier tracking fault',()=>{

 for(const [index,[lang,report]] of controls.entries()){
  assert.equal(composeNoorPracticeCandidate(report+', '+record[index]),null,lang);
 }
});
