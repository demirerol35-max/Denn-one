// Developer-only measurement of user-facing checker transitions. The model's
// own audio timestamps are diagnostic only: a buffered callback may arrive
// much later. No raw audio, names, transcript, IDs, or events are persisted.
import {RecitationAttempt} from '../recitation-core.mjs';
import {RecitationCapture} from '../recitation-capture.mjs';
import {replayThroughCapture} from './recitation-replay.mjs';
import {BASELINE_PROFILE,checkerPolicyFor} from './recitation-checker-candidates.mjs';

// Fixed across engines and recordings; the 250 ms trailing silence plus
// capture's bounded stop and session.end may extend delivery past EOF.
export const REPLAY_MEASUREMENT_POLICY=Object.freeze({
 tailMs:250,postAudioMs:4500,clockToleranceMs:250,maxDetections:1000
});
const finite=v=>typeof v==='number'&&Number.isFinite(v);

// Pure timing/decision probe; a fresh production attempt supplies the same
// checker acceptance rules used in memory mode by the application.
export function createReplayMeasurement({attempt,now=()=>performance.now()}={}){
 if(!(attempt instanceof RecitationAttempt)||attempt.mode!=='memorization'||attempt.finished||attempt.errors.size||attempt.recognized.size||typeof now!=='function')throw Error('fresh memorization attempt required');
 const policy=REPLAY_MEASUREMENT_POLICY;
 let origin=null,contextStart=null,endedAt=null,contextEnd=null,lastClock=-Infinity,problem=null,finished=false;
 const detected=[],sdkAudioMs=[];
 const counts={accepted:0,rejected:0,duplicateConfirmed:0,uncertainTransitions:0,resolvedTransitions:0,ignoredBeforeActive:0};
 const invalid=reason=>{if(problem===null)problem=reason};
 function clock(){
  let t;try{t=now()}catch{invalid('replay clock unavailable');return null;}
  if(!finite(t)||t<lastClock){invalid('non-monotonic replay clock');return null;}
  lastClock=t;return t;
 }
 return {
  start(contextSeconds){
   if(finished||origin!==null||!finite(contextSeconds)||contextSeconds<0){invalid('invalid replay origin');return;}
   origin=clock();contextStart=contextSeconds;
  },
  end(contextSeconds){
   if(finished||origin===null||endedAt!==null||!finite(contextSeconds)||contextSeconds<contextStart){invalid('invalid replay end');return;}
   endedAt=clock();contextEnd=contextSeconds;
  },
  receive(event,{active=true}={}){
   if(finished)return;
   // Production ignores all pre-listen events (running=false, no mic handle).
   if(!active){counts.ignoredBeforeActive++;return;}
   if(origin===null){invalid('active event before replay origin');return;}
   if(event?.type==='position'){attempt.position(event);return;}
   if(event?.type!=='checker')return;
   const time=clock();
   if(time===null)return;
   const previous=typeof event.id==='string'?attempt.errors.get(event.id)?.state:undefined;
   if(!attempt.checker(event)){counts.rejected++;return;}
   counts.accepted++;
   // UI renders only confirmed flags, removing them on uncertainty or
   // resolution. A new confirmation after withdrawal is a new alert;
   // repeat packets for the same continuously visible flag are not.
   if(event.state==='confirmed'){
    if(previous==='confirmed'){counts.duplicateConfirmed++;return;}
    if(detected.length>=policy.maxDetections){invalid('replay detection limit exceeded');return;}
    const {location,errorClass}=attempt.errors.get(event.id);
    detected.push({...location,errorClass,state:'confirmed',timeMs:time-origin});
    sdkAudioMs.push(finite(event.timeMs)?event.timeMs:null);
   }else if(previous!==event.state){
    if(event.state==='uncertain')counts.uncertainTransitions++;
    if(event.state==='resolved')counts.resolvedTransitions++;
   }
  },
  finish({audioDurationMs,contextStartSeconds,tailMs}={}){
   if(finished)throw Error('measurement already finished');
   finished=true;
   if(!finite(audioDurationMs)||audioDurationMs<=0||audioDurationMs>600000||tailMs!==policy.tailMs||contextStartSeconds!==contextStart||origin===null||endedAt===null)invalid('incomplete replay timing');
   const durationWallMs=endedAt-origin,durationContextMs=(contextEnd-contextStart)*1000;
   const wallErrorMs=durationWallMs-audioDurationMs,contextErrorMs=durationContextMs-audioDurationMs;
   const wallContextDeltaMs=durationWallMs-durationContextMs;
   if([wallErrorMs,contextErrorMs,wallContextDeltaMs].some(v=>!finite(v)||Math.abs(v)>policy.clockToleranceMs))invalid('replay clock drift exceeds tolerance');
   if(detected.some(e=>e.timeMs<0||e.timeMs>audioDurationMs+policy.postAudioMs))invalid('replay alert outside delivery window');
   if(problem)throw Error(problem);
   return {version:1,clock:'host_monotonic_since_scheduled_start',detected:detected.map(e=>({...e})),
    sdkAudioMs:[...sdkAudioMs],counts:{...counts},policy:{...policy},
    timing:{audioDurationMs,durationWallMs,durationContextMs,wallErrorMs,contextErrorMs,wallContextDeltaMs},
    sampleOnsetCalibrated:false,modelClockCalibrated:false,acousticAccuracyVerified:false};
  }
 };
}

// Load the engine via capture.load() in the local operator environment, then
// call this with verified passage word counts. Start the session here so the
// measured path cannot use the free-reading mode or a different passage.
export async function runMeasuredReplay({capture,passage,bytes,Context,signal,now,profileId=BASELINE_PROFILE}={}){
 if(!(capture instanceof RecitationCapture)||!capture.engine||capture.session||capture.unsubscribe||capture.stream||capture.context||capture.signal.aborted||capture.mic)throw Error('fresh loaded capture required');
 try{
  if(signal?.aborted)throw Error('replay interrupted');
  const {surah,counts,from,to}=passage??{};
  const attempt=new RecitationAttempt({surah,counts,from,to,mode:'memorization'});
  const probe=createReplayMeasurement({attempt,now});
  const range={surah,fromAyah:attempt.from,toAyah:attempt.to};
  const policy=checkerPolicyFor(profileId);
  capture.session=policy===undefined?capture.engine.startMemorization(range):capture.engine.startMemorization(range,policy);
  capture.unsubscribe=capture.session.subscribe(event=>probe.receive(event,{active:!!capture.mic}));
  if(typeof capture.unsubscribe!=='function')throw Error('replay subscription cannot be detached');
  const transport=await replayThroughCapture({capture,bytes,Context,signal,tailMs:REPLAY_MEASUREMENT_POLICY.tailMs,
   onPlaybackStart:seconds=>probe.start(seconds),onPlaybackEnd:seconds=>probe.end(seconds)});
  if(signal?.aborted)throw Error('replay interrupted');
  return {profileId,transport,measurement:probe.finish(transport)};
 }finally{await capture.close()}
}
