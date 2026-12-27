// Developer-only, fixed synthetic probe. Nothing is installed in the app,
// no microphone permission, telemetry, user audio, event contents or IDs.
import {RecitationCapture,RecitationEngineKeeper} from '../recitation-capture.mjs';

export const ENGINE_TIMING_TRIALS=3;
const MAX_MS=120000;
const finiteElapsed=n=>Number.isFinite(n)&&n>=0&&n<=MAX_MS;
const round=n=>Math.round(n*10)/10;
const stats=values=>{
 const sorted=[...values].sort((a,b)=>a-b);
 return {minMs:round(sorted[0]),medianMs:round(sorted[1]),maxMs:round(sorted[2])};
};
function validAttempt(a){
 return a&&finiteElapsed(a.loadMs)&&finiteElapsed(a.sessionReadyMs)&&a.sessionReadyMs>=a.loadMs;
}
// No partial, missing, reversed, failed or mismatched samples become a
// successful report. Deltas may legitimately be negative; no speed target.
export function summarizeEngineTiming(pairs){
 if(!Array.isArray(pairs)||pairs.length!==ENGINE_TIMING_TRIALS)throw Error('invalid timing trial count');
 const trials=pairs.map(p=>{
  if(!p||p.engineCreated!==1||p.sameEngine!==true||p.released!==true||!validAttempt(p.fresh)||!validAttempt(p.reused))
   throw Error('invalid timing trial');
  const attempt=a=>({loadMs:round(a.loadMs),sessionReadyMs:round(a.sessionReadyMs)});
  return {fresh:attempt(p.fresh),reused:attempt(p.reused)};
 });
 const summary=key=>({
  fresh:stats(trials.map(t=>t.fresh[key])),
  reused:stats(trials.map(t=>t.reused[key])),
  pairedSaving:stats(trials.map(t=>t.fresh[key]-t.reused[key]))
 });
 return {version:1,source:'synthetic_model_session_startup',trials,
  modelLoad:summary('loadMs'),sessionReady:summary('sessionReadyMs'),
  coldNetworkDownloadMeasured:false,microphoneMeasured:false,acousticAccuracyVerified:false,
  physicalDeviceMeasured:false};
}

// A newly constructed instance vs a new session on the same retained
// instance, in the same process/context. HTTP/module caches may be warm.
// Feed the same non-speech samples after taking the timing; no event logs.
export async function runEngineTimingProbe({createEngine,clock=()=>performance.now()}={}){
 if(typeof createEngine!=='function'||typeof clock!=='function')throw Error('timing probe dependencies');
 const pairs=[];
 const samples=Float32Array.from({length:16000},(_,i)=>((i*37%101)-50)/1000);
 const now=()=>{
  const value=clock();
  if(!Number.isFinite(value)||value<0)throw Error('invalid monotonic clock');
  return value;
 };
 try{
  for(let trial=0;trial<ENGINE_TIMING_TRIALS;trial++){
   const keeper=new RecitationEngineKeeper();let engineCreated=0;
   const run=async()=>{
    const capture=new RecitationCapture({engineKeeper:keeper,nativeBridge:null});
    let engine,session,loadMs,sessionReadyMs;
    try{
     const start=now();
     if(!await capture.load(signal=>{engineCreated++;return createEngine(signal);}))throw Error('model load cancelled');
     engine=capture.engine;loadMs=now()-start;
     session=capture.session=engine.startFreeRecitation({pronunciation:true});
     sessionReadyMs=now()-start;
     if(!validAttempt({loadMs,sessionReadyMs}))throw Error('invalid startup timing');
     // Fresh session owns the acoustic state; this is a fixed synthetic
     // transport probe, deliberately not a Quran recitation or quality test.
     for(let i=0;i<samples.length;i+=1600)await session.pushAudio(samples.slice(i,i+1600),16000);
     if(!await capture.close()||session.state!=='disposed'||!keeper.holding)
      throw Error('incomplete session cleanup');
     return {engine,session,loadMs,sessionReadyMs};
    }catch(error){
     capture.forbidEngineReuse();
     throw error;
    }finally{await capture.close();}
   };
   let fresh,reused,released=false;
   try{
    fresh=await run();
    reused=await run();
    if(fresh.engine!==reused.engine||fresh.session===reused.session||engineCreated!==1)
     throw Error('engine identity or session isolation');
   }finally{
    await keeper.release();
    // The pinned SDK rejects session creation after disposal. The check is
    // stronger than checking only the keeper reference. Stop on failure.
    if(fresh?.engine){
     let unexpected;
     try{unexpected=fresh.engine.startFreeRecitation();}catch{released=true;}
     if(unexpected){try{unexpected.dispose();}finally{await fresh.engine.dispose();}}
    }
   }
   if(!released||keeper.holding)throw Error('engine release not verified');
   pairs.push({engineCreated,sameEngine:true,released,fresh,reused});
  }
  return summarizeEngineTiming(pairs);
 }finally{samples.fill(0);}
}
