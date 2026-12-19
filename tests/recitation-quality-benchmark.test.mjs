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


const paired=()=>({version:1,source:'synthetic',corpusId:'fixture-v1',recordings:[
 {id:'clean',edition:'hafs',condition:'quiet',durationMs:60000,expected:[]},
 {id:'error',edition:'hafs',condition:'background_noise',durationMs:120000,expected:[e(1000)]},
 {id:'warsh',edition:'warsh',condition:'quiet',durationMs:60000,expected:[]}
],engines:[
 {id:'engine-a',results:[{recordingId:'clean',detected:[p(1000)]},{recordingId:'error',detected:[p(1500)]},{recordingId:'warsh',detected:[]}]},
 {id:'engine-b',results:[{recordingId:'warsh',detected:[]},{recordingId:'error',detected:[]},{recordingId:'clean',detected:[]}]}
]});
test('paired benchmark reports exposure-normalized false alarms on exactly the same recordings',async()=>{
 const {evaluatePairedStudy}=await import('../scripts/recitation-benchmark.mjs');
 const r=evaluatePairedStudy(paired());
 assert.equal(r.source,'synthetic');assert.equal(r.acousticAccuracyVerified,false);
 const [a,b]=r.reports;
 assert.equal(a.overall.tp,1);assert.equal(a.overall.fp,1);assert.equal(a.overall.fn,0);
 assert.equal(a.overall.durationMs,240000);assert.equal(a.overall.falseAlertsPerHour,15);
 assert.equal(a.overall.sessionsWithFalseAlerts,1);assert.equal(a.overall.falseAlertSessionRate,1/3);
 assert.equal(a.overall.cleanSessions,2);assert.equal(a.overall.cleanFalseAlertSessionRate,.5);
 assert.equal(a.overall.cleanFalseAlertsPerHour,30);assert.equal(a.overall.latencyMs.p95,500);
 assert.equal(a.byCondition.background_noise.cleanFalseAlertsPerHour,null);
 assert.equal(a.byEdition.warsh.precision,null);
 assert.equal(b.overall.recall,0);assert.equal(b.overall.precision,null);
 assert.equal(b.overall.durationMs,a.overall.durationMs);
});
test('paired benchmark refuses missing, duplicated, unknown or out-of-duration records',async()=>{
 const {evaluatePairedStudy}=await import('../scripts/recitation-benchmark.mjs');
 for(const mutate of [
  s=>s.engines[0].results.pop(),
  s=>s.engines[0].results[1].recordingId='clean',
  s=>s.engines[0].results[1].recordingId='unknown',
  s=>s.engines[0].results[0].detected[0].timeMs=60001,
  s=>s.recordings[0].durationMs=0,
  s=>s.recordings[1].expected[0].timeMs=120001,
  s=>s.recordings[0].condition='unspecified',
  s=>s.engines[1].id=s.engines[0].id
 ]){const s=paired();mutate(s);assert.throws(()=>evaluatePairedStudy(s));}
});
test('paired report contains aggregate metrics only and cannot certify real audio accuracy',async()=>{
 const {evaluatePairedStudy}=await import('../scripts/recitation-benchmark.mjs');
 const s=paired();s.source='annotated_audio';s.recordings[0].privateNote='private-marker';
 const report=evaluatePairedStudy(s);
 assert.equal(report.acousticAccuracyVerified,false);
 assert.doesNotMatch(JSON.stringify(report),/private-marker|recordingId|expected|detected/);
});

test('declared post-audio window admits late callbacks but not late annotations or exposure padding',async()=>{
 const {evaluatePairedStudy}=await import('../scripts/recitation-benchmark.mjs');
 const s=paired();s.postAudioMs=4500;s.recordings[0].durationMs=60000.25;s.engines[0].results[0].detected[0].timeMs=64500.25;
 const r=evaluatePairedStudy(s);assert.equal(r.postAudioMs,4500);assert.equal(r.reports[0].overall.fp,1);assert.equal(r.reports[0].overall.durationMs,240000.25);
 for(const mutate of [s=>s.postAudioMs=5001,s=>s.postAudioMs=null,s=>s.engines[0].results[0].detected[0].timeMs=64500.26,s=>s.recordings[1].expected[0].timeMs=120001]){
  const copy=structuredClone(s);mutate(copy);assert.throws(()=>evaluatePairedStudy(copy));
 }
});
