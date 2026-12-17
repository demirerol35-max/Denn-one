import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateRecitation} from '../scripts/recitation-benchmark.mjs';
import {RecitationAttempt} from '../recitation-core.mjs';
const e=(timeMs=1000,extra={})=>({surah:112,ayah:1,word:2,errorClass:'wrong_word',timeMs,...extra});
const p=(timeMs,extra={})=>({...e(timeMs),state:'confirmed',...extra});
const c=(expected,detected,edition='hafs',id='a')=>({id,edition,expected,detected});
test('one-to-one matches count duplicate alerts as false positives and uncertainty as a missed label',()=>{
 const r=evaluateRecitation([c([e(),e(5000)],[p(1100),p(1150),p(5100,{state:'uncertain'})])]);
 assert.equal(r.tp,1);assert.equal(r.fp,1);assert.equal(r.fn,1);assert.equal(r.uncertain,1);
 assert.equal(r.precision,.5);assert.equal(r.recall,.5);assert.equal(r.latencyMs.p95,100);
});
test('never match across cases, word coordinates or error categories',()=>{
 const r=evaluateRecitation([c([e()],[p(1000,{word:3}),p(1000,{errorClass:'added_word'})]),c([],[p(1000)],'warsh','b')]);
 assert.equal(r.tp,0);assert.equal(r.fp,3);assert.equal(r.fn,1);assert.equal(r.byEdition.warsh.fp,1);assert.equal(r.byClass.added_word.fp,1);
});
test('time window is inclusive and repeated occurrences are paired in chronological order',()=>{
 const r=evaluateRecitation([c([e(5000),e(1000)],[p(7000),p(700)])]);
 assert.equal(r.tp,2);assert.equal(r.latencyMs.p50,-300);assert.equal(r.latencyMs.p95,2000);
 const missed=evaluateRecitation([c([e()],[p(699),p(3001)])]);
 assert.equal(missed.tp,0);assert.equal(missed.fp,2);assert.equal(missed.fn,1);
});
test('clean recitations and no evidence do not imply perfect precision or recall',()=>{
 const r=evaluateRecitation([c([],[])]);assert.equal(r.precision,null);assert.equal(r.recall,null);assert.equal(r.f1,null);assert.equal(r.latencyMs.p95,null);
});
test('reject malformed events and repeated case IDs',()=>{
 for(const cases of [[c([e(-1)],[])],[c([],[p(1000,{state:'resolved'})])],[c([],[],'unknown')],[c([],[]),c([],[])]])assert.throws(()=>evaluateRecitation(cases));
});
test('same-timestamp uncertainty cannot undo a recorded self-correction',()=>{
 const a=new RecitationAttempt({surah:112,counts:[4],mode:'memorization'});
 const event={type:'checker',id:'error',errorClass:'wrong_word',location:{surah:112,ayah:1,word:2}};
 assert.equal(a.checker({...event,state:'confirmed',timeMs:100}),true);
 assert.equal(a.checker({...event,state:'resolved',timeMs:200}),true);
 assert.equal(a.checker({...event,state:'uncertain',timeMs:200}),false);
 assert.equal(a.checker({...event,state:'confirmed',timeMs:200}),false);
 assert.equal(a.summary().corrections,1);
 assert.equal(a.checker({...event,state:'uncertain',timeMs:201}),true);
 assert.equal(a.summary().corrections,0);
});
