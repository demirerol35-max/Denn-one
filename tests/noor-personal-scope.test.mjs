import {personalScope} from './fixtures/noor-successor-regressions.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {noorPrototypeTextKey} from '../scripts/noor-intent-prototype.mjs';
import {composeNoorMicCandidate} from '../scripts/noor-mic-candidate.mjs';
import {composeNoorPracticeCandidate} from '../scripts/noor-practice-candidate.mjs';

const {development, evaluation, personal}=personalScope;

// Fictional cases: these explicitly ask about a relative's difficulties,
// not the current user's own practice. No actual user information.

const historical=()=>{
 const manifest=JSON.parse(readFileSync(new URL('../scripts/noor-independent-manifest.json',import.meta.url)));
 return manifest.knownCorpora.flatMap(({path,kind})=>{
  const data=JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
  return (kind==='groups'?Object.values(data).flat():data).map(row=>kind==='train'?row.text:row.question);
 });
};

test('new third-person cases are unique and disjoint from frozen corpora',()=>{
 const seen=new Set(historical().map(noorPrototypeTextKey));
 for(const set of [development,evaluation]){
  assert.deepEqual(set.map(row=>row[0]).sort(),['ar','de','en','fr','tr']);
  for(const [,q] of set){
   const key=noorPrototypeTextKey(q);assert.ok(!seen.has(key),q);seen.add(key);
  }
 }
});

test('refuse explicit third-party difficulty requests instead of using personal history',()=>{
 for(const [,q] of [...development,...evaluation]){
  assert.equal(composeNoorMicCandidate(q),'askDifficulty',q);
  assert.equal(composeNoorPracticeCandidate(q),null,q);
 }
});

test('personal difficulty questions remain supported',()=>{
 for(const q of personal)assert.equal(composeNoorPracticeCandidate(q),'askDifficulty',q);
});
