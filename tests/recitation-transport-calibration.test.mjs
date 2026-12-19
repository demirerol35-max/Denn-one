import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeReplayWav} from '../scripts/recitation-replay.mjs';
import {TRANSPORT_PROBE_POLICY as P,makeTransportProbeWav,evaluateTransportProbe,summarizeTransportProbes} from '../scripts/recitation-transport-calibration.mjs';
function fixture({rate=48000,offsets=[20,21,19],callbacks=[10,11,12]}={}){
 const start=5;
 return {transport:{source:'file_replay',sampleCount:16000,inputRate:16000,contextRate:rate,
   audioDurationMs:1000,contextStartSeconds:start,tailMs:250},
  timing:{hostDurationMs:1008,contextDurationMs:1010},
  markers:P.burstsMs.map((ms,i)=>({frame:Math.round((start+(ms+offsets[i])/1000)*rate),sampleRate:rate,
   receivedElapsedMs:ms+offsets[i]+callbacks[i]}))};
}
test('exact synthetic probe WAV contains only scheduled tone bursts and silence',()=>{
 const pcm=decodeReplayWav(makeTransportProbeWav());
 assert.equal(pcm.length,16000);
 for(let i=0;i<pcm.length;i++){
  const inPulse=P.burstsMs.some(start=>i>=start*16&&i<(start+P.burstDurationMs)*16);
  if(!inPulse)assert.equal(pcm[i],0);
 }
 for(const start of P.burstsMs)assert.ok(pcm.subarray(start*16,(start+P.burstDurationMs)*16).some(v=>Math.abs(v)>.4));
});
test('probe separates worklet render offset and host arrival without exposing absolute clock times',()=>{
 const report=evaluateTransportProbe(fixture());
 assert.equal(report.passed,true);
 assert.equal(report.markers.length,3);
 assert.ok(Math.abs(report.markers[0].renderOffsetMs-20)<.001);
 assert.ok(Math.abs(report.markers[0].hostMinusRenderMs-10)<.001);
 assert.ok(Math.abs(report.renderSpreadMs-2)<.001);
 assert.equal(report.durationErrorMs,10);
 assert.equal(report.sampleOnsetCalibrated,false);assert.equal(report.modelClockCalibrated,false);
 assert.equal(report.acousticAccuracyVerified,false);
 assert.doesNotMatch(JSON.stringify(report),/contextStartSeconds|"frame"|receivedElapsedMs/);
 const at441=evaluateTransportProbe(fixture({rate:44100}));
 assert.equal(at441.passed,true);assert.equal(at441.contextRate,44100);
});
test('detect constant render offset, jitter, delayed callbacks and end-clock mismatch independently',()=>{
 const delayed=evaluateTransportProbe(fixture({offsets:[200,200,200]}));
 assert.equal(delayed.passed,false);assert.ok(delayed.reasons.includes('render-offset'));
 const jitter=evaluateTransportProbe(fixture({offsets:[10,130,20]}));
 assert.equal(jitter.passed,false);assert.ok(jitter.reasons.includes('render-jitter'));
 const callback=evaluateTransportProbe(fixture({callbacks:[10,280,10]}));
 assert.equal(callback.passed,false);assert.ok(callback.reasons.includes('callback-delivery'));
 const long=fixture();long.timing.hostDurationMs=1300;
 assert.ok(evaluateTransportProbe(long).reasons.includes('duration-clock'));
});
test('missing, extra, malformed and non-monotonic markers cannot pass as a clean probe',()=>{
 const cases=[
  f=>f.markers.pop(),
  f=>f.markers.push(f.markers[2]),
  f=>f.markers[1].frame=f.markers[0].frame,
  f=>f.markers[1].sampleRate=16000,
  f=>f.markers[1].receivedElapsedMs=null,
  f=>f.markers[1].receivedElapsedMs=NaN,
  f=>f.markers[1].receivedElapsedMs=1,
  f=>f.transport.sampleCount=15999,
  f=>f.transport.tailMs=0
 ];
 for(const change of cases){
  const f=fixture();change(f);assert.equal(evaluateTransportProbe(f).passed,false);
 }
});
test('three fresh successful trials are required: failures, missing and forged out-of-limit summaries do not pass',()=>{
 const reports=[fixture(),fixture({offsets:[12,15,12]}),fixture({rate:44100})].map(evaluateTransportProbe);
 const summary=summarizeTransportProbes(reports);
 assert.equal(summary.transportProbePassed,true);assert.equal(summary.passedTrials,3);
 assert.equal(summary.failedTrials,0);assert.equal(summary.missingTrials,0);
 assert.equal(summary.sampleOnsetCalibrated,false);assert.equal(summary.modelClockCalibrated,false);
 assert.equal(summarizeTransportProbes([]).summary,null);
 const missing=summarizeTransportProbes(reports.slice(0,2));assert.equal(missing.transportProbePassed,false);assert.equal(missing.missingTrials,1);
 const failed=summarizeTransportProbes([reports[0],null,reports[2]]);assert.equal(failed.transportProbePassed,false);assert.equal(failed.failedTrials,1);
 const forged=summarizeTransportProbes([reports[0],{...reports[1],maxAbsoluteRenderOffsetMs:999},reports[2]]);
 assert.equal(forged.transportProbePassed,false);assert.equal(forged.failedTrials,1);
 assert.throws(()=>summarizeTransportProbes([...reports,reports[0]]),/invalid calibration/);
});
