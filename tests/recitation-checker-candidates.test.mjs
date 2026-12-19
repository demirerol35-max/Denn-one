import test from 'node:test';
import assert from 'node:assert/strict';
import {checkerProfile,checkerPolicyFor,comparisonOrder,CHECKER_PROFILES} from '../scripts/recitation-checker-candidates.mjs';
test('each frozen experiment differs from production in only one checker setting',()=>{
 assert.equal(checkerPolicyFor('baseline'),undefined);
 assert.equal(checkerPolicyFor(),undefined);
 assert.deepEqual(checkerPolicyFor('faster'),{confirm:{after:'delay',ms:1250}});
 assert.deepEqual(checkerPolicyFor('conservative'),{minConfidence:.75});
 for(const id of ['faster','conservative']){
  const baseline=checkerProfile().settings,settings=checkerProfile(id).settings;
  assert.equal(Object.keys(baseline).filter(k=>baseline[k]!==settings[k]).length,1);
 }
 const mutable=checkerPolicyFor('faster');mutable.confirm.ms=0;
 assert.equal(checkerPolicyFor('faster').confirm.ms,1250);
 assert.ok(Object.isFrozen(CHECKER_PROFILES));
 assert.ok(CHECKER_PROFILES.every(p=>Object.isFrozen(p)&&Object.isFrozen(p.settings)));
 for(const id of ['unknown','__proto__',null,{}])assert.throws(()=>checkerPolicyFor(id),/unknown checker profile/);
});
test('rotation is deterministic and balances ordinal positions over every three recordings',()=>{
 const orders=Array.from({length:6},(_,i)=>comparisonOrder(i).map(p=>p.id));
 assert.deepEqual(orders.slice(0,3),orders.slice(3));
 for(let position=0;position<3;position++)assert.deepEqual(new Set(orders.slice(0,3).map(o=>o[position])),new Set(CHECKER_PROFILES.map(p=>p.id)));
 for(const index of [-1,1.5,NaN])assert.throws(()=>comparisonOrder(index),/recording index/);
});
