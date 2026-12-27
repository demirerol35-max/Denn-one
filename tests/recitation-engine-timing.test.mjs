import test from 'node:test';
import assert from 'node:assert/strict';
import {ENGINE_TIMING_TRIALS,summarizeEngineTiming,runEngineTimingProbe} from '../scripts/recitation-engine-timing.mjs';
const pair=(fresh,reused)=>({engineCreated:1,sameEngine:true,released:true,
 fresh:{loadMs:fresh,sessionReadyMs:fresh+2},reused:{loadMs:reused,sessionReadyMs:reused+2}});
test('three paired trials report medians, range, negative savings and only relative durations',()=>{
 const result=summarizeEngineTiming([pair(100,5),pair(80,10),pair(2,7)]);
 assert.equal(ENGINE_TIMING_TRIALS,3);
 assert.deepEqual(result.modelLoad,{fresh:{minMs:2,medianMs:80,maxMs:100},reused:{minMs:5,medianMs:7,maxMs:10},
  pairedSaving:{minMs:-5,medianMs:70,maxMs:95}});
 assert.equal(result.acousticAccuracyVerified,false);
 assert.equal(result.microphoneMeasured,false);
 assert.equal(result.physicalDeviceMeasured,false);
 assert.equal(result.coldNetworkDownloadMeasured,false);
});
test('incomplete, failed, identity-mismatched and nonmonotonic trials cannot be summarized',()=>{
 for(const mutate of [
  a=>a.pop(),a=>a.push(pair(1,1)),a=>a[0].engineCreated=2,a=>a[0].sameEngine=false,a=>a[0].released=false,
  a=>a[0].fresh.loadMs=NaN,a=>a[0].reused.sessionReadyMs=-1,a=>a[0].fresh.sessionReadyMs=1,
  a=>a[0].fresh.loadMs=Infinity,a=>a[0].fresh.loadMs=120001
 ]){
  const trials=[pair(100,4),pair(80,5),pair(50,3)];
  mutate(trials);assert.throws(()=>summarizeEngineTiming(trials),/invalid timing trial/);
 }
});
function fixture({failAt=0,hangRelease=false}={}){
 let created=0,disposed=0,sessions=0,time=0;
 const createEngine=async()=>{
  created++;time+=40;let dead=false;
  return {startFreeRecitation(){
    if(dead)throw Error('disposed');
    sessions++;time+=2;
    const session={state:'active',async pushAudio(samples,rate){
     assert.equal(rate,16000);assert.equal(samples.length,1600);
     if(sessions===failAt)throw Error('inference failed');
    },async end(){this.state='ended';},dispose(){this.state='disposed';}};
    return session;
   },async dispose(){disposed++;if(!hangRelease)dead=true;}};
 };
 return {createEngine,clock:()=>time,counts:()=>({created,disposed,sessions})};
}
test('probe creates three engines, six isolated sessions, and actually disposes every engine',async()=>{
 const f=fixture(),r=await runEngineTimingProbe(f);
 assert.deepEqual(f.counts(),{created:3,disposed:3,sessions:6});
 assert.equal(r.modelLoad.fresh.medianMs,40);
 assert.equal(r.modelLoad.reused.medianMs,0);
 assert.equal(r.sessionReady.pairedSaving.medianMs,40);
});
test('inference failure produces no report and disposes the owned engine',async()=>{
 const f=fixture({failAt:2});
 await assert.rejects(runEngineTimingProbe(f),/inference failed/);
 assert.deepEqual(f.counts(),{created:1,disposed:1,sessions:2});
});
test('a release that leaves an engine usable stops further attempts',async()=>{
 const f=fixture({hangRelease:true});
 await assert.rejects(runEngineTimingProbe(f),/engine release not verified/);
 assert.equal(f.counts().created,1);
});
test('invalid elapsed clock disposes the engine and stops instead of synthesizing timing',async()=>{
 const f=fixture();let calls=0;
 await assert.rejects(runEngineTimingProbe({...f,clock:()=>++calls===1?10:1}),/invalid startup timing/);
 assert.equal(f.counts().disposed,1);
});
