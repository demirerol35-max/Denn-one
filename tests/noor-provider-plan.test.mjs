import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateCatalog,planModelPilot} from '../scripts/noor-provider-plan.mjs';

const now=Date.parse('2026-12-27T16:00:00Z');
const models=Object.fromEntries(candidateCatalog().map(x=>[x.provider,x.model]));
const approved=provider=>({provider,model:models[provider],approved:true,freeOnlyVerified:true,dataPolicyReviewed:true,paidFallbackDisabled:true,checkedAt:new Date(now-3600000).toISOString(),freeRequestsRemaining:1,freeTokensRemaining:5000});
const args={task:'synthetic-unit-test',classification:'synthetic-public',inputTokens:500,outputTokens:300,nowMs:now};

test('catalog is a fixed disabled candidate list, never an arbitrary model or live connection',()=>{
 assert.deepEqual(Object.keys(models),['groq','openrouter','gemini']);
 assert.ok(candidateCatalog().every(item=>item.activationAllowed===false));
 assert.match(models.openrouter,/:free$/);
 assert.equal(planModelPilot().route,'local');
 assert.equal(planModelPilot(args).route,'local');
});
test('private source, real recitation, personal history and unknown classifications stay local even when a provider is approved',()=>{
 for(const classification of ['private-source','personal-data','recitation-audio','religious-practice','unknown',undefined]){
  const r=planModelPilot({...args,classification,approvals:[approved('groq')]});
  assert.equal(r.route,'local');assert.equal(r.network,false);assert.equal(r.execution,'disabled');
 }
 for(const task of ['recitation','security-audit','user-chat','moderation','unknown']){
  assert.equal(planModelPilot({...args,task,approvals:[approved('groq')]}).route,'local');
 }
});
test('eligible synthetic tasks receive a bounded manual proposal, never a request',()=>{
 const approvals=[approved('groq'),approved('gemini')];
 const tests=planModelPilot({...args,approvals});
 assert.equal(tests.provider,'groq');assert.equal(tests.route,'candidate');assert.equal(tests.network,false);
 assert.equal(tests.execution,'disabled');assert.equal(tests.costCeilingUSD,0);assert.equal(tests.maxRequests,1);
 assert.equal(planModelPilot({...args,task:'synthetic-translation',approvals}).provider,'gemini');
});
test('missing approval, stale/free quota evidence or paid fallback never selects a provider',()=>{
 for(const change of [{approved:false},{freeOnlyVerified:false},{dataPolicyReviewed:false},{paidFallbackDisabled:false},{freeRequestsRemaining:0},{freeTokensRemaining:799},{checkedAt:'2026-12-25T16:00:00Z'},{checkedAt:'2026-12-28T16:00:00Z'},{model:'paid-model'}]){
  assert.equal(planModelPilot({...args,approvals:[{...approved('groq'),...change}]}).route,'local');
 }
 assert.equal(planModelPilot({...args,approvals:[{...approved('groq'),provider:'untrusted'}]}).route,'local');
 assert.equal(planModelPilot({...args,approvals:[approved('groq'),approved('groq')]}).route,'local');
});
test('budget is strict and an unavailable candidate does not send anything to a different model',()=>{
 for(const budget of [{inputTokens:2001},{outputTokens:1001},{inputTokens:0},{outputTokens:NaN}]){
  assert.equal(planModelPilot({...args,...budget,approvals:[approved('groq')]}).route,'local');
 }
 const alt=planModelPilot({...args,approvals:[{...approved('groq'),freeRequestsRemaining:0},approved('openrouter')]});
 assert.equal(alt.provider,'openrouter');assert.equal(alt.network,false);assert.equal(alt.execution,'disabled');
});
