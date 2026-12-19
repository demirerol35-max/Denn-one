// Developer-only file-as-input adapter. No microphone permission, network,
// playback through speakers, production hooks, persistent audio or SDK changes.
import {RecitationCapture} from '../recitation-capture.mjs';

// Decode the frozen corpus format without a browser decoder silently accepting
// a different codec/rate. AudioBufferSource may resample to the device context.
export function decodeReplayWav(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength<44||bytes.byteLength>19204096)throw Error('invalid replay WAV size');
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const tag=p=>String.fromCharCode(...bytes.subarray(p,p+4));
 if(tag(0)!=='RIFF'||tag(8)!=='WAVE'||d.getUint32(4,true)!==bytes.length-8)throw Error('invalid replay RIFF');
 let format=false,pcm=null;
 for(let p=12;p<bytes.length;){
  if(p+8>bytes.length)throw Error('invalid replay chunk');
  const name=tag(p),size=d.getUint32(p+4,true),start=p+8,end=start+size;
  if(end+size%2>bytes.length)throw Error('invalid replay chunk');
  if(name==='fmt '){
   if(format||size<16||d.getUint16(start,true)!==1||d.getUint16(start+2,true)!==1||d.getUint32(start+4,true)!==16000||d.getUint32(start+8,true)!==32000||d.getUint16(start+12,true)!==2||d.getUint16(start+14,true)!==16)throw Error('replay requires PCM16 mono 16 kHz');
   format=true;
  }
  if(name==='data'){
   if(pcm||!size||size%2||size>19200000)throw Error('invalid replay data');
   pcm={start,size};
  }
  p=end+size%2;
 }
 if(!format||!pcm)throw Error('missing replay format or data');
 const samples=new Float32Array(pcm.size/2);
 for(let i=0;i<samples.length;i++)samples[i]=d.getInt16(pcm.start+i*2,true)/32768;
 return samples;
}
function until(promise,signal,ms){
 let timer,abort;
 return Promise.race([Promise.resolve(promise),new Promise((_,reject)=>{
  abort=()=>reject(Error('replay interrupted'));
  if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true});
  timer=setTimeout(()=>reject(Error('replay timed out')),ms);
 })]).finally(()=>{clearTimeout(timer);signal.removeEventListener('abort',abort)});
}

// The caller loads an engine and creates/subscribes to a session exactly as
// for a live attempt. This owns a fresh capture afterwards, including cleanup.
// A successful replay is transport evidence, never recognition accuracy.
export async function replayThroughCapture({capture,bytes,Context=globalThis.AudioContext,signal,setupTimeoutMs=15000,tailMs=250,onPlaybackStart,onPlaybackEnd}={}){
 if(!(capture instanceof RecitationCapture)||!capture.engine||!capture.session||capture.stream||capture.context||capture.signal.aborted||capture.mic)throw Error('fresh prepared capture required');
 if(!Number.isFinite(setupTimeoutMs)||setupTimeoutMs<1||setupTimeoutMs>60000||!Number.isFinite(tailMs)||tailMs<0||tailMs>1000)throw Error('invalid replay timing');
 let context,destination,source,timer,ended=false,flushed=false,result;
 const cancel=()=>{void capture.close()};
 signal?.addEventListener('abort',cancel,{once:true});
 try{
  if(signal?.aborted)throw Error('replay interrupted');
  const pcm=decodeReplayWav(bytes);
  context=new Context();
  capture.context=context;
  if(context.state!=='running')await until(context.resume(),capture.signal,setupTimeoutMs);
  if(context.state!=='running')throw Error('replay audio context not running');
  destination=context.createMediaStreamDestination();
  const audio=context.createBuffer(1,pcm.length,16000);
  audio.copyToChannel(pcm,0);
  source=context.createBufferSource();source.buffer=audio;source.connect(destination);
  // RecitationCapture will own this stream. No patch to navigator.mediaDevices.
  const started=await until(capture.listen(cancel,{getUserMedia:async()=>destination.stream},Context),capture.signal,setupTimeoutMs);
  if(!started||capture.signal.aborted)throw Error('replay interrupted');
  const start=context.currentTime;
  const playing=new Promise(resolve=>{source.addEventListener('ended',()=>{ended=true;resolve()},{once:true})});
  // Developer timing observers sample the host clock immediately around
  // scheduling and the ended notification; neither alters model timestamps.
  onPlaybackStart?.(start);
  source.start(start);
  await until(playing,capture.signal,Math.ceil(pcm.length/16)+setupTimeoutMs);
  onPlaybackEnd?.(context.currentTime);
  // Let the same SDK drain the final worklet packets; this trailing silence
  // is fixed/reported and must not be interpreted as annotated speech.
  if(tailMs)await until(new Promise(resolve=>{timer=setTimeout(resolve,tailMs)}),capture.signal,tailMs+setupTimeoutMs);
  if(capture.signal.aborted)throw Error('replay interrupted');
  result={source:'file_replay',sampleCount:pcm.length,inputRate:16000,contextRate:context.sampleRate,
   audioDurationMs:pcm.length/16,contextStartSeconds:start,tailMs,acousticAccuracyVerified:false};
 }finally{
  clearTimeout(timer);signal?.removeEventListener('abort',cancel);
  if(source&&!ended)try{source.stop()}catch{}
  try{source?.disconnect()}catch{}
  // Close the capture before stopping any stream it owns, allowing the SDK
  // to flush and deliver final events. A failed drain is never successful.
  flushed=await capture.close();
  // Destination may have been created before capture accepted its stream.
  for(const track of destination?.stream.getTracks()||[])if(track.readyState!=='ended')try{track.stop()}catch{}
 }
 if(!flushed)throw Error('replay drain incomplete');
 return result;
}
