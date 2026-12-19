import test from 'node:test';
import assert from 'node:assert/strict';
import {RecitationAttempt} from '../recitation-core.mjs';
import {RecitationCapture} from '../recitation-capture.mjs';
import {createReplayMeasurement,runMeasuredReplay,REPLAY_MEASUREMENT_POLICY} from '../scripts/recitation-measured-replay.mjs';
import {evaluatePairedStudy} from '../scripts/recitation-benchmark.mjs';
const ref={surah:112,ayah:1,word:2};
const event=(state='confirmed',timeMs=100,extra={})=>({type:'checker',id:'private-sdk-id',errorClass:'wrong_word',location:ref,state,timeMs,...extra});
const passage={surah:112,counts:[4],from:1,to:1};
function probeFixture(){
 let time=10000;
 const attempt=new RecitationAttempt({...passage,mode:'memorization'});
 const probe=createReplayMeasurement({attempt,now:()=>time});
 const send=(elapsed,e,opt)=>{time=10000+elapsed;probe.receive(e,opt)};
 const start=()=>{time=10000;probe.start(1)};
 const end=(elapsed=1000,context=2)=>{time=10000+elapsed;probe.end(context)};
 const finish=(override={})=>probe.finish({audioDurationMs:1000,contextStartSeconds:1,tailMs:250,...override});
 return {probe,attempt,send,start,end,finish};
}
test('measurement preserves delivery delay rather than substituting SDK audio time',()=>{
 const f=probeFixture();f.start();f.send(650,event('confirmed',100));f.end();
 const r=f.finish();assert.deepEqual(r.detected,[{...ref,errorClass:'wrong_word',state:'confirmed',timeMs:650}]);
 assert.deepEqual(r.sdkAudioMs,[100]);assert.equal(r.sampleOnsetCalibrated,false);assert.equal(r.modelClockCalibrated,false);
 assert.equal(r.acousticAccuracyVerified,false);assert.doesNotMatch(JSON.stringify(r),/private-sdk-id|10000/);
});
test('production checker acceptance and visible flag transitions avoid duplicate packets but count reopening',()=>{
 const f=probeFixture();f.send(-10,event(),{active:false});f.start();
 f.send(100,event('uncertain',20)); // unseen uncertainty is not a displayed flag
 f.send(150,event('confirmed',30));
 f.send(180,event('confirmed',40)); // repeated visible flag
 f.send(200,event('resolved',50));
 f.send(220,event('confirmed',50)); // same-frame withdrawal wins
 f.send(260,event('confirmed',60)); // new visible flag
 f.send(280,event('uncertain',70));
 f.send(300,event('confirmed',80,{location:{...ref,word:9}})); // outside passage
 f.send(350,event('confirmed',90));
 f.end();const r=f.finish();
 assert.deepEqual(r.detected.map(e=>e.timeMs),[150,260,350]);
 assert.deepEqual(r.counts,{accepted:6,rejected:3,duplicateConfirmed:1,uncertainTransitions:1,resolvedTransitions:1,ignoredBeforeActive:1});
});
test('untimed legacy events use observed arrival time but disclose unknown SDK audio time',()=>{
 const f=probeFixture();f.start();f.send(300,event('confirmed',undefined,{timeMs:undefined}));f.end();const r=f.finish();
 assert.equal(r.detected[0].timeMs,300);assert.deepEqual(r.sdkAudioMs,[null]);
});
test('end-of-file and drain notifications preserve full latency and never pad exposure',()=>{
 const f=probeFixture();f.start();f.end();f.send(1400,event('confirmed',950));
 const r=f.finish();assert.equal(r.detected[0].timeMs,1400);
 const study={version:1,source:'synthetic',corpusId:'fixture',postAudioMs:r.policy.postAudioMs,
  recordings:[{id:'one',edition:'hafs',condition:'quiet',durationMs:1000,expected:[{...ref,errorClass:'wrong_word',timeMs:950}]}],
  engines:[{id:'candidate',results:[{recordingId:'one',detected:r.detected}]}]};
 const result=evaluatePairedStudy(study);assert.equal(result.reports[0].overall.tp,1);assert.equal(result.reports[0].overall.latencyMs.p95,450);assert.equal(result.reports[0].overall.durationMs,1000);
});
test('invalid clock, active pre-origin events, drift or delivery outside fixed window invalidate whole run',()=>{
 const cases=[
  f=>{f.send(0,event());f.start();f.end()},
  f=>{f.start();f.send(500,event());f.send(400,event('resolved',100));f.end()},
  f=>{f.start();f.end(1300,2)},
  f=>{f.start();f.end(1000,2.4)},
  f=>{f.start();f.end();f.send(5501,event())},
  f=>{f.start()},
 ];
 for(const arrange of cases){const f=probeFixture();arrange(f);assert.throws(()=>f.finish(),/replay/)}
});
test('detection overflow cannot masquerade as zero errors',()=>{
 const f=probeFixture();f.start();
 for(let i=0;i<=REPLAY_MEASUREMENT_POLICY.maxDetections;i++)f.send(i/2,event('confirmed',i,{id:'id'+i}));
 f.end();assert.throws(()=>f.finish(),/limit/);
});
function wave(){const b=Buffer.alloc(44+32000);b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(32000,40);return b}
for(const [profileId,expectedPolicy] of [['baseline',undefined],['faster',{confirm:{after:'delay',ms:1250}}],['conservative',{minConfidence:.75}]])test('operator wrapper uses '+profileId+' policy, includes drain events, and releases ownership',async()=>{
 let clock=5000,read,closed=0,unsubscribed=0,released=0;
 const track=Object.assign(new EventTarget(),{readyState:'live',stop(){this.readyState='ended';released++}});
 const stream={getAudioTracks:()=>[track],getTracks:()=>[track]};
 class Context extends EventTarget{
  state='running';sampleRate=48000;currentTime=1;
  createMediaStreamDestination(){return {stream}}
  createBuffer(){return {copyToChannel(){}}}
  createBufferSource(){const ctx=this;return Object.assign(new EventTarget(),{connect(){},disconnect(){},start(){queueMicrotask(()=>{clock=5500;read(event('confirmed',100));clock=6000;ctx.currentTime=2;this.dispatchEvent(new Event('ended'))})},stop(){}})}
  async close(){this.state='closed'}
 }
 const capture=new RecitationCapture();
 capture.engine={startMemorization(...args){const [range,policy]=args;assert.deepEqual(range,{surah:112,fromAyah:1,toAyah:1});assert.equal(args.length,expectedPolicy===undefined?1:2);assert.deepEqual(policy,expectedPolicy);return {subscribe(fn){read=fn;read(event('confirmed',10));return ()=>{unsubscribed++;read=null}},async end(){this.state='ended'},dispose(){}}},async listen(session,{prepared}){assert.equal(await prepared.stream,stream);return {async stop(){clock=6450;read(event('confirmed',950,{id:'drain'}));await session.end()}}},async dispose(){closed++}};
 const {measurement,transport,profileId:actualProfile}=await runMeasuredReplay({capture,passage,bytes:wave(),Context,now:()=>clock,profileId});
 assert.equal(actualProfile,profileId);
 assert.deepEqual(measurement.detected.map(e=>e.timeMs),[500,1450]);assert.equal(measurement.counts.ignoredBeforeActive,1);
 assert.equal(transport.audioDurationMs,1000);assert.equal(unsubscribed,1);assert.equal(closed,1);assert.equal(released,1);
});
