import test from 'node:test';
import assert from 'node:assert/strict';
import {RECITATION_BUILD,RecitationAttempt,armBetaTrace,clearBetaTrace,readBetaTrace,markBetaTraceTransport} from '../recitation-core.mjs';
import {inspectDeviceTrace,summarizeDeviceTiming} from '../scripts/recitation-device-timing.mjs';
const expected={build:RECITATION_BUILD,surah:112,from:1,to:1,mode:'memorization'};
const ref=word=>({surah:112,ayah:1,word});
const locked=(word,audioMs,hostElapsedMs)=>({type:'position',state:'locked',ayah:1,word,audioMs,...(hostElapsedMs===undefined?{}:{hostElapsedMs})});
function trace({model=1000,input=1400,events=[locked(1,500,1900)],omitted=0,untimed=0}={}){
 return {version:2,kind:'recitation-beta-trace',build:expected.build,passage:{surah:112,from:1,to:1,mode:'memorization'},
  reason:'stopped',transport:{modelReadyMs:model,inputReadyMs:input,sampleRateHz:48000},events,omitted,untimed};
}
test('trace separates model, input setup and host time to the actual accepted endpoint',()=>{
 const r=inspectDeviceTrace(trace(),expected);
 assert.equal(r.modelReadyMs,1000);assert.equal(r.inputReadyMs,1400);assert.equal(r.inputSetupAfterModelMs,400);
 assert.equal(r.firstLock,'target_endpoint');assert.equal(r.firstAcceptedEndpointDelayMs,500);assert.equal(r.firstTargetEndpointDelayMs,500);
});
test('a later target endpoint is not retroactively made the first accepted endpoint',()=>{
 const r=inspectDeviceTrace(trace({events:[locked(3,450,1800),locked(1,1000,2500)]}),expected);
 assert.equal(r.firstLock,'other_endpoint');assert.equal(r.firstAcceptedEndpointDelayMs,400);assert.equal(r.firstTargetEndpointDelayMs,1100);
 assert.equal(r.targetEndpointObserved,true);
});
test('startup callback without host timing is not replaced by a later repetition',()=>{
 const r=inspectDeviceTrace(trace({events:[locked(1,200),locked(1,1000,2200)]}),expected);
 assert.equal(r.firstLock,'target_endpoint');assert.equal(r.targetEndpointObserved,true);
 assert.equal(r.firstAcceptedEndpointDelayMs,null);assert.equal(r.firstTargetEndpointDelayMs,null);
});
test('omitted or untimed events prevent endpoint conclusions but retain valid setup times',()=>{
 for(const patch of [{omitted:1},{untimed:2}]){
  const r=inspectDeviceTrace(trace(patch),expected);
  assert.equal(r.status,'incomplete_trace');assert.equal(r.firstLock,'unknown');
  assert.equal(r.firstTargetEndpointDelayMs,null);assert.equal(r.targetEndpointObserved,null);
  assert.equal(r.modelReadyMs,1000);
 }
});
test('no recorded endpoint is not a missed word or zero latency',()=>{
 const r=inspectDeviceTrace(trace({events:[]}),expected);
 assert.equal(r.firstLock,'no_endpoint');assert.equal(r.targetEndpointObserved,false);assert.equal(r.firstTargetEndpointDelayMs,null);
 assert.doesNotMatch(JSON.stringify(r),/missed|incorrect|score/);
});
test('invalid build, passage, clocks, event bounds, rates and ordering reject the trace',()=>{
 for(const mutate of [
  r=>r.build='V1',r=>r.passage.surah=1,r=>r.passage.to=2,r=>r.reason='interrupted',
  r=>r.transport.inputReadyMs=900,r=>r.transport.modelReadyMs=1001,r=>delete r.transport.modelReadyMs,
  r=>r.transport.sampleRateHz=200000,r=>r.events[0].hostElapsedMs=1350,r=>r.events[0].audioMs=-1,
  r=>r.events[0].word=0,r=>r.events[0].ayah=2,r=>r.events.push(locked(2,600,1800)),r=>r.omitted=-1,
  r=>r.events=Array(501).fill(locked(1,10,1900))
 ]){
  const t=trace();mutate(t);
  const r=inspectDeviceTrace(t,expected);assert.equal(r.status,'invalid_trace');assert.equal(r.modelReadyMs,null);
 }
});
test('actual V335 diagnostic can have a later endpoint while initial span credits earlier words',()=>{
 let time=0;
 try{
  clearBetaTrace();armBetaTrace({clock:()=>time});
  const a=new RecitationAttempt({surah:112,counts:[4,2,5,4],from:1,to:1,mode:'memorization'});
  time=1000;markBetaTraceTransport(a,'modelReady');
  time=1400;markBetaTraceTransport(a,'inputReady',16000);
  time=1900;a.position({type:'position',state:'locked',v:1,referenceVersion:'ref-v3',timeMs:500,expected:ref(3),
   observed:[{word:ref(3),span:{start:ref(1),end:ref(3)},confidence:.65,cost:.08,per:.1}]});
  const session=a.finish('stopped',3000);
  assert.equal(session.recognized,3,'initial span really includes the first word');
  const r=inspectDeviceTrace(readBetaTrace(),expected);
  assert.equal(r.firstLock,'other_endpoint');
  assert.equal(r.targetEndpointObserved,false);
  assert.equal(r.firstTargetEndpointDelayMs,null);
  assert.doesNotMatch(JSON.stringify(r),/missed|incorrect|score/);
 }finally{clearBetaTrace();}
});
const attempt=(t,eligible=true)=>({outcome:'trace',eligible,trace:t});
test('paired summary preserves three trials, explicit failures, ineligibility and missing evidence separately',()=>{
 const study={version:1,source:'operator_declared_device_trace',expected,pairs:[
  {fresh:attempt(trace()),retainedCandidate:attempt(trace({model:50,input:200,events:[locked(1,400,700)]}))},
  {fresh:attempt(trace()),retainedCandidate:{outcome:'interrupted',eligible:true}},
  {fresh:attempt(trace()),retainedCandidate:attempt(trace(),false)}
 ]};
 const r=summarizeDeviceTiming(study);
 assert.equal(r.pairs.length,3);assert.equal(r.pairs[1].retainedCandidate.status,'interrupted');assert.equal(r.pairs[2].retainedCandidate.eligible,false);
 assert.equal(r.summary.modelReadyMs.pairedSamples,1);assert.equal(r.summary.modelReadyMs.pairedSaving.medianMs,950);
 assert.equal(r.summary.firstTargetEndpointDelayMs.pairedSaving.medianMs,0);
 assert.equal(r.summary.firstTargetEndpointDelayMs.missingOrIneligiblePairs,2);
 assert.equal(r.openingWordCoverageMeasured,false);assert.equal(r.engineIdentityVerified,false);
 assert.equal(r.acousticLatencyMeasured,false);assert.equal(r.acousticAccuracyVerified,false);
 assert.doesNotMatch(JSON.stringify(r),/"events"|"passage"|"surah"|"ayah"|"word"|"sampleRateHz"/);
});
test('do not produce a perfect median when no valid timing pair exists',()=>{
 const failed={eligible:true,outcome:'missing_trace'};
 const p={fresh:failed,retainedCandidate:failed};
 const r=summarizeDeviceTiming({version:1,source:'operator_declared_device_trace',expected,pairs:[p,p,p]});
 assert.equal(r.summary.modelReadyMs.pairedSamples,0);assert.equal(r.summary.modelReadyMs.pairedSaving,null);
 assert.throws(()=>summarizeDeviceTiming({version:1,source:'operator_declared_device_trace',expected,pairs:[p,p]}),/invalid paired study/);
});
test('a known sample rate change is not a comparable pair; a missing rate is reported unknown',()=>{
 const t=trace(),changed=trace(),unknown=trace();
 changed.transport.sampleRateHz=44100;delete unknown.transport.sampleRateHz;
 const pair=r=>({fresh:attempt(t),retainedCandidate:attempt(r)});
 const r=summarizeDeviceTiming({version:1,source:'operator_declared_device_trace',expected,pairs:[pair(changed),pair(unknown),pair(t)]});
 assert.deepEqual(r.pairs.map(p=>p.sampleRateMatch),[false,null,true]);
 assert.equal(r.summary.modelReadyMs.pairedSamples,2);
});
test('unknown position states and malformed checker events cannot authenticate an otherwise timed trace',()=>{
 for(const bad of [{type:'position',state:'idle',audioMs:1},{type:'checker',state:'confirmed',audioMs:1,errorClass:'unverified',ayah:1,word:1}]){
  const r=inspectDeviceTrace(trace({events:[bad]}),expected);
  assert.equal(r.status,'invalid_trace');
 }
});
test('private CLI emits aggregate values only and rejects in-repository or malformed input without echoing it',async()=>{
 const {mkdtemp,writeFile,rm}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const {fileURLToPath}=await import('node:url');
 const {spawnSync}=await import('node:child_process');
 const temp=await mkdtemp(join(tmpdir(),'noor-timing-'));
 const cli=fileURLToPath(new URL('../scripts/run-recitation-device-timing.mjs',import.meta.url));
 const exec=path=>spawnSync(process.execPath,[cli,path],{encoding:'utf8'});
 try{
  const path=join(temp,'private.json');
  const t=trace();t.privateUnrecognizedNote='sentinel-private-content';
  const p={fresh:attempt(t),retainedCandidate:attempt(t)};
  await writeFile(path,JSON.stringify({version:1,source:'operator_declared_device_trace',voicePermission:'own_voice',expected,pairs:[p,p,p]}));
  const ok=exec(path);
  assert.equal(ok.status,0);assert.equal(JSON.parse(ok.stdout).summary.modelReadyMs.pairedSamples,3);
  assert.doesNotMatch(ok.stdout+ok.stderr,/sentinel-private-content|private\.json|events/);
  const inside=exec(fileURLToPath(new URL('../package.json',import.meta.url)));
  assert.equal(inside.status,1);assert.equal(inside.stdout,'');assert.doesNotMatch(inside.stderr,/package\.json/);
  await writeFile(path,'invalid sentinel-private-content');
  const bad=exec(path);assert.equal(bad.status,1);assert.equal(bad.stdout,'');
  assert.doesNotMatch(bad.stderr,/sentinel-private-content|private\.json/);
 }finally{await rm(temp,{recursive:true,force:true});}
});
