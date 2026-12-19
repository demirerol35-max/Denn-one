// Developer-only transport probe. Synthetic PCM only, no speech, model,
// microphone permission or SDK timestamp claims. Do not shift alert times
// using these measurements: the actual model path is not calibrated here.
import {RecitationCapture} from '../recitation-capture.mjs';
import {replayThroughCapture} from './recitation-replay.mjs';
import {REPLAY_MEASUREMENT_POLICY} from './recitation-measured-replay.mjs';

export const TRANSPORT_PROBE_POLICY=Object.freeze({
 version:1,inputRate:16000,durationMs:1000,burstsMs:Object.freeze([160,480,800]),
 burstDurationMs:80,threshold:.15,holdSilenceMs:30,trials:3,
 maxAbsoluteRenderOffsetMs:160,maxRenderSpreadMs:80,
 minHostMinusRenderMs:-80,maxHostMinusRenderMs:250,
 maxDurationErrorMs:REPLAY_MEASUREMENT_POLICY.clockToleranceMs
});
const P=TRANSPORT_PROBE_POLICY;
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const maxAbs=values=>Math.max(...values.map(Math.abs));

export function makeTransportProbeWav(){
 const samples=P.durationMs*P.inputRate/1000,bytes=new Uint8Array(44+samples*2),view=new DataView(bytes.buffer);
 const tag=(i,s)=>bytes.set(new TextEncoder().encode(s),i);
 tag(0,'RIFF');view.setUint32(4,bytes.length-8,true);tag(8,'WAVE');tag(12,'fmt ');view.setUint32(16,16,true);
 view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,P.inputRate,true);
 view.setUint32(28,P.inputRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
 tag(36,'data');view.setUint32(40,samples*2,true);
 for(const start of P.burstsMs){
  const first=start*P.inputRate/1000,count=P.burstDurationMs*P.inputRate/1000;
  for(let i=0;i<count;i++)view.setInt16(44+(first+i)*2,Math.round(18000*Math.sin(i*Math.PI*2*440/P.inputRate)),true);
 }
 return bytes;
}

// Pure report: currentFrame is an audio-context render frame at the
// synthetic input tap, not a physical mic timestamp or the SDK clock.
// No absolute performance.now() or context time is exported.
export function evaluateTransportProbe({transport,timing,markers}={}){
 const fail=reason=>({version:1,passed:false,reason,source:'synthetic_stream_worklet',
  sampleOnsetCalibrated:false,modelClockCalibrated:false,acousticAccuracyVerified:false});
 if(!transport||transport.source!=='file_replay'||transport.audioDurationMs!==P.durationMs||
    transport.inputRate!==P.inputRate||transport.sampleCount!==P.durationMs*P.inputRate/1000||
    transport.tailMs!==REPLAY_MEASUREMENT_POLICY.tailMs||
    !Number.isInteger(transport.contextRate)||transport.contextRate<8000||transport.contextRate>192000||
    !finite(transport.contextStartSeconds)||transport.contextStartSeconds<0||
    !timing||!finite(timing.hostDurationMs)||!finite(timing.contextDurationMs))return fail('invalid-transport');
 if(!Array.isArray(markers)||markers.length!==P.burstsMs.length)return fail('marker-count');
 const rate=transport.contextRate,start=transport.contextStartSeconds;
 const relative=[];
 let lastFrame=-1,lastArrival=-1;
 for(const [i,m] of markers.entries()){
  if(!m||m.sampleRate!==rate||!Number.isSafeInteger(m.frame)||m.frame<0||m.frame<=lastFrame||
     !finite(m.receivedElapsedMs)||m.receivedElapsedMs<0||m.receivedElapsedMs<lastArrival)return fail('invalid-marker');
  lastFrame=m.frame;lastArrival=m.receivedElapsedMs;
  const renderedMs=(m.frame/rate-start)*1000,expectedMs=P.burstsMs[i];
  relative.push({expectedMs,renderedMs,renderOffsetMs:renderedMs-expectedMs,
   callbackElapsedMs:m.receivedElapsedMs,hostMinusRenderMs:m.receivedElapsedMs-renderedMs});
 }
 const offsets=relative.map(m=>m.renderOffsetMs),deltas=relative.map(m=>m.hostMinusRenderMs);
 const maxAbsoluteRenderOffsetMs=maxAbs(offsets),renderSpreadMs=Math.max(...offsets)-Math.min(...offsets);
 const durationErrorMs=maxAbs([timing.hostDurationMs-P.durationMs,timing.contextDurationMs-P.durationMs,
  timing.hostDurationMs-timing.contextDurationMs]);
 const reasons=[];
 if(maxAbsoluteRenderOffsetMs>P.maxAbsoluteRenderOffsetMs)reasons.push('render-offset');
 if(renderSpreadMs>P.maxRenderSpreadMs)reasons.push('render-jitter');
 if(deltas.some(d=>d<P.minHostMinusRenderMs||d>P.maxHostMinusRenderMs))reasons.push('callback-delivery');
 if(durationErrorMs>P.maxDurationErrorMs)reasons.push('duration-clock');
 return {version:1,source:'synthetic_stream_worklet',passed:reasons.length===0,reasons,
  contextRate:rate,markers:relative,maxAbsoluteRenderOffsetMs,renderSpreadMs,
  minHostMinusRenderMs:Math.min(...deltas),maxHostMinusRenderMs:Math.max(...deltas),
  durationErrorMs, sampleOnsetCalibrated:false,modelClockCalibrated:false,acousticAccuracyVerified:false};
}

// Worklet reports only envelope gate edges at render-frame coordinates.
// A silence hold prevents ordinary sine zero crossings from retriggering.
// Bound the messages; an extra marker invalidates the trial.
const WORKLET='registerProcessor("noor-transport-probe",class extends AudioWorkletProcessor{'+
 'constructor(){super();this.hold=Math.ceil(sampleRate*'+P.holdSilenceMs+'/1000);this.quiet=this.hold;this.sent=0;}'+
 'process(inputs){const channel=inputs[0]&&inputs[0][0];if(!channel)return true;'+
 'for(let i=0;i<channel.length;i++){if(Math.abs(channel[i])>='+P.threshold+'){'+
 'if(this.quiet>=this.hold&&this.sent<'+(P.burstsMs.length+1)+'){this.port.postMessage({frame:currentFrame+i,sampleRate});this.sent++;}'+
 'this.quiet=0;}else this.quiet=Math.min(this.hold,this.quiet+1);}return true;}})';

// Same MediaStreamDestination → MediaStreamSource → AudioWorklet shape as
// the production path, but no model/resampler. Call from a trusted gesture.
export async function runTransportProbe({Context=globalThis.AudioContext,signal}={}){
 const capture=new RecitationCapture(),markers=[];
 const session={async end(){this.state='ended'},dispose(){}};
 let origin=null,start=null,timing=null,track,source,tap,mute,url;
 capture.session=session;
 const disconnect=()=>{
  if(tap)tap.port.onmessage=null;
  for(const node of [source,tap,mute])try{node?.disconnect()}catch{}
  if(url){URL.revokeObjectURL(url);url=null}
 };
 capture.engine={
  async listen(_session,{prepared}){
   const context=prepared.context,stream=await prepared.stream;
   track=stream.getAudioTracks()[0];
   url=URL.createObjectURL(new Blob([WORKLET],{type:'application/javascript'}));
   await context.audioWorklet.addModule(url);
   URL.revokeObjectURL(url);url=null;
   source=context.createMediaStreamSource(stream);
   tap=new AudioWorkletNode(context,'noor-transport-probe');
   mute=context.createGain();mute.gain.value=0;
   tap.port.onmessage=event=>{
    if(markers.length>P.burstsMs.length)return;
    markers.push({frame:event.data?.frame,sampleRate:event.data?.sampleRate,
     receivedElapsedMs:origin===null?null:performance.now()-origin});
   };
   source.connect(tap);tap.connect(mute).connect(context.destination);
   return {async stop(){disconnect();await session.end()}};
  },
  async dispose(){disconnect()}
 };
 try{
  const transport=await replayThroughCapture({capture,bytes:makeTransportProbeWav(),Context,signal,
   tailMs:REPLAY_MEASUREMENT_POLICY.tailMs,onPlaybackStart:seconds=>{start=seconds;origin=performance.now()},
   onPlaybackEnd:seconds=>{timing={hostDurationMs:performance.now()-origin,contextDurationMs:(seconds-start)*1000}}});
  if(transport.contextStartSeconds!==start||track?.readyState!=='ended')throw Error('transport probe cleanup incomplete');
  return evaluateTransportProbe({transport,timing,markers});
 }finally{disconnect();await capture.close()}
}

// Exactly three fresh trials; a failed/missing trial never disappears.
export function summarizeTransportProbes(trials){
 if(!Array.isArray(trials)||trials.length>P.trials)throw Error('invalid calibration trials');
 const completed=trials.filter(t=>t?.passed===true&&t.source==='synthetic_stream_worklet'&&
  finite(t.maxAbsoluteRenderOffsetMs)&&t.maxAbsoluteRenderOffsetMs>=0&&t.maxAbsoluteRenderOffsetMs<=P.maxAbsoluteRenderOffsetMs&&
  finite(t.renderSpreadMs)&&t.renderSpreadMs>=0&&t.renderSpreadMs<=P.maxRenderSpreadMs&&
  finite(t.minHostMinusRenderMs)&&t.minHostMinusRenderMs>=P.minHostMinusRenderMs&&
  finite(t.maxHostMinusRenderMs)&&t.maxHostMinusRenderMs<=P.maxHostMinusRenderMs&&
  t.minHostMinusRenderMs<=t.maxHostMinusRenderMs&&finite(t.durationErrorMs)&&t.durationErrorMs>=0&&t.durationErrorMs<=P.maxDurationErrorMs);
 const summary=completed.length?{
  maxAbsoluteRenderOffsetMs:Math.max(...completed.map(t=>t.maxAbsoluteRenderOffsetMs)),
  maxRenderSpreadMs:Math.max(...completed.map(t=>t.renderSpreadMs)),
  minHostMinusRenderMs:Math.min(...completed.map(t=>t.minHostMinusRenderMs)),
  maxHostMinusRenderMs:Math.max(...completed.map(t=>t.maxHostMinusRenderMs)),
  maxDurationErrorMs:Math.max(...completed.map(t=>t.durationErrorMs))
 }:null;
 return {version:1,source:'synthetic_stream_worklet',requiredTrials:P.trials,passedTrials:completed.length,
  failedTrials:trials.length-completed.length,missingTrials:P.trials-trials.length,
  transportProbePassed:completed.length===P.trials,summary,
  sampleOnsetCalibrated:false,modelClockCalibrated:false,acousticAccuracyVerified:false};
}
