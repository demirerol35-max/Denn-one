// Android foreground-only PCM bridge. The existing Tilawa session performs
// inference locally; no MediaRecorder file, browser microphone or audio upload.
export function nativeRecitationAvailable(bridge=globalThis.DeenOneNativeMic){
 return !!bridge&&typeof bridge.postMessage==='function';
}
function nativeFailure(code){
 const error=new Error('native-mic');error.nativeCode=code;
 error.name=code==='permission'||code==='denied'?'NotAllowedError':code==='busy'?'NotReadableError':code==='inactive'?'AbortError':'OperationError';
 return error;
}
export function decodeNativePcm(encoded){
 if(typeof encoded!=='string'||encoded.length>4400)throw nativeFailure('read');
 const binary=atob(encoded);if(binary.length%2||binary.length>3200)throw nativeFailure('read');
 const samples=new Float32Array(binary.length/2);
 for(let i=0;i<samples.length;i++){
  const n=binary.charCodeAt(2*i)|(binary.charCodeAt(2*i+1)<<8);
  samples[i]=(n&0x8000?n-0x10000:n)/32768;
 }
 return samples;
}
// The Android bridge holds at most four seconds of PCM. Once the recorder
// stops, allow a little longer to finish that bounded backlog; a hung
// processor still fails explicitly and never starts another microphone.
export const NATIVE_DRAIN_TIMEOUT_MS=6000;
// One inference that never settles prevents further reads. The native
// queue holds four seconds; bound that stalled job as well as stop().
export const NATIVE_INFERENCE_TIMEOUT_MS=4500;
// The microphone may open while the engine is still loading, so that the first
// words are not lost. Frames wait here, in RAM only, in order. Before the
// engine is ready only the latest seconds are kept; afterwards nothing is ever
// dropped: a phone that cannot catch up stops with the usual explicit error.
export const EARLY_AUDIO_MS=20000;
const EARLY_CATCH_UP_MS=30000;
export class EarlyNativeAudio{
 #frames=[];#ms=0;#after=0;#session=null;#catching=false;#closed=false;#failure=null;#done=Promise.resolve();
 get pending(){return this.#catching||this.#frames.length>0;}
 // The microphone has been read normally for two seconds since the engine is
 // ready: an overrun is then a phone that is too slow, not the loading.
 get steady(){return this.#after>2000;}
 get pendingMs(){return this.#ms;}
 pushAudio(samples,rate){
  if(this.#closed)return Promise.reject(nativeFailure('inactive'));
  if(this.#failure)return Promise.reject(this.#failure);
  const ms=1000*samples.length/rate;
  if(this.#session&&!this.steady)this.#after+=ms;
  if(this.#session&&!this.#catching)return this.#session.pushAudio(samples,rate);
  this.#frames.push({samples,rate,ms});this.#ms+=ms;
  if(!this.#session)while(this.#ms>EARLY_AUDIO_MS)this.#forget();
  else if(this.#ms>EARLY_CATCH_UP_MS){this.#failure=nativeFailure('overrun');this.clear();return Promise.reject(this.#failure);}
  return Promise.resolve();
 }
 #forget(){const frame=this.#frames.shift();this.#ms=this.#frames.length?this.#ms-frame.ms:0;frame.samples.fill(0);}
 attach(session,{onError=()=>{},inferenceTimeoutMs=NATIVE_INFERENCE_TIMEOUT_MS}={}){
  if(this.#closed||this.#session)return;
  this.#session=session;
  if(!this.#frames.length)return;
  this.#catching=true;
  this.#done=(async()=>{
   try{
    while(this.#frames.length){
     const {samples,rate,ms}=this.#frames.shift();
     let timer;
     try{await Promise.race([session.pushAudio(samples,rate),new Promise((_,reject)=>{timer=setTimeout(()=>reject(nativeFailure('inference-timeout')),inferenceTimeoutMs);})]);}
     finally{clearTimeout(timer);}
     this.#ms=Math.max(0,this.#ms-ms);
    }
   }catch(error){
    const first=!this.#failure;this.#failure??=error;this.clear();
    if(first&&!this.#closed)onError(this.#failure);
   }finally{this.#catching=false;}
  })();
 }
 // Settles once every waiting frame reached the engine; false if some did not.
 async settled(){await this.#done;return !this.#failure;}
 clear(){while(this.#frames.length)this.#forget();this.#ms=0;}
 close(){this.#closed=true;this.clear();}
}
export async function startNativeRecitation({bridge=globalThis.DeenOneNativeMic,session,signal,onLevel=()=>{},onError=()=>{},timeoutMs=5000,pollMs=20,drainTimeoutMs=NATIVE_DRAIN_TIMEOUT_MS,inferenceTimeoutMs=NATIVE_INFERENCE_TIMEOUT_MS}={}){
 const inferenceDeadline=Number.isFinite(inferenceTimeoutMs)&&inferenceTimeoutMs>0?Math.min(NATIVE_INFERENCE_TIMEOUT_MS,inferenceTimeoutMs):NATIVE_INFERENCE_TIMEOUT_MS;
 if(!nativeRecitationAvailable(bridge)||typeof session?.pushAudio!=='function')throw nativeFailure('setup');
 if(signal?.aborted)throw nativeFailure('inactive');
 const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 let sequence=0,closed=false,started=false,stopping=false,stopRequest=null,stopFailure=null,pump=null,cancelInference=null;
 const pending=new Map();
 const receive=event=>{
  let value;try{value=JSON.parse(event.data);}catch{return;}
  if(value?.session!==token||!Number.isInteger(value.id))return;
  const job=pending.get(value.id);if(!job)return;pending.delete(value.id);clearTimeout(job.timer);
  if(value.ok===true)job.resolve(value);else job.reject(nativeFailure(value.error||'setup'));
 };
 bridge.onmessage=receive;
 function rpc(type){
  if(closed)return Promise.reject(nativeFailure('inactive'));
  const id=++sequence;
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{pending.delete(id);reject(nativeFailure('timeout'));},timeoutMs);
   pending.set(id,{resolve,reject,timer});
   try{bridge.postMessage(JSON.stringify({type,id,session:token}));}
   catch{clearTimeout(timer);pending.delete(id);reject(nativeFailure('setup'));}
  });
 }
 function cleanup(){
  if(closed)return;closed=true;signal?.removeEventListener('abort',abort);
  cancelInference?.();cancelInference=null;
  if(bridge.onmessage===receive)bridge.onmessage=null;
  for(const job of pending.values()){clearTimeout(job.timer);job.reject(nativeFailure('inactive'));}pending.clear();
 }
 function requestStop(){
  if(!stopRequest){stopping=true;stopRequest=rpc(started?'stop':'cancel').catch(error=>{stopFailure=error;});}
  return stopRequest;
 }
 // Android intentionally does not reply to a cancelled start if the
 // recorder finishes opening after its capture token has been removed.
 // Cancel locally as well as asking native input to stop; don't hold the
 // old listener/timeout while waiting for an acknowledgement that may
 // never arrive. The catch path clears all pending requests.
 let cancelStartup;
 const startupCancelled=new Promise(resolve=>{cancelStartup=resolve;});
 function abort(){
  void requestStop();
  if(!started)cancelStartup(null);
 }
 signal?.addEventListener('abort',abort,{once:true});
 // Only the native bridge's explicit previous-recorder release condition
 // may be retried. Never retry a real busy mic, a refused permission,
 // a timeout, or a suspended activity. Two waits cap the extra delay.
 async function waitForRelease(){
  let timer;
  try{
   const ready=await Promise.race([new Promise(resolve=>{timer=setTimeout(()=>resolve(true),200);}),startupCancelled]);
   if(!ready||signal?.aborted)throw nativeFailure('inactive');
  }finally{clearTimeout(timer);}
 }
 try{
  let opened;
  for(let retry=0;;retry++){
   if(signal?.aborted)throw nativeFailure('inactive');
   try{
    opened=await Promise.race([rpc('start'),startupCancelled]);
    break;
   }catch(error){
    if(signal?.aborted)throw nativeFailure('inactive');
    if(error.nativeCode!=='releasing')throw error;
    if(retry>=2)throw nativeFailure('busy');
    await waitForRelease();
   }
  }
  if(signal?.aborted||!opened){void requestStop();throw nativeFailure('inactive');}
  if(opened.rate!==16000)throw nativeFailure('setup');
  started=true;
  // One read may overlap the single ongoing inference. This removes the
  // bridge round-trip from the processing critical path without growing an
  // unbounded JS PCM queue. The native four-second queue still detects a
  // consumer that sustainably cannot keep up with real time.
  let pumpFailure,nextRead,notified=false;
  const reportFailure=error=>{
   pumpFailure??=error;
   if(!stopping&&!signal?.aborted&&!notified&&!closed){
    notified=true;
    // Do not wait for an unresponsive UI or inference to stop the recorder.
    void requestStop();
    queueMicrotask(()=>{if(!closed)onError(error);});
   }
  };
  async function pushWithDeadline(samples){
   let timer;
   try{
    const cancelled=new Promise((_,reject)=>{cancelInference=()=>reject(nativeFailure('inactive'));});
    await Promise.race([
     Promise.resolve().then(()=>{if(closed)throw nativeFailure('inactive');return session.pushAudio(samples,opened.rate);}),
     new Promise((_,reject)=>{timer=setTimeout(()=>reject(nativeFailure('inference-timeout')),inferenceDeadline);}),
     cancelled
    ]);
   }finally{clearTimeout(timer);cancelInference=null;}
  }
  const prefetch=()=>{
   nextRead=rpc('read');
   // Inference may time out before this read is consumed.
   void nextRead.catch(reportFailure);
  };
  pump=(async()=>{
   try{
    while(!closed){
     const next=await (nextRead||rpc('read'));nextRead=null;
     if(next.done===true){
      // A native recorder that ends before a user-requested stop is an
      // interruption, not a successful silent session. The controller will
      // release the capture and show the partial report without restarting.
      if(!stopping&&!signal?.aborted)throw nativeFailure('inactive');
      break;
     }
     if(closed)break;
     const samples=decodeNativePcm(next.pcm);
     if(samples.length){
      let sum=0;for(const sample of samples)sum+=sample*sample;
      onLevel(10*Math.log10(sum/samples.length+1e-12));
      prefetch();
      await pushWithDeadline(samples);
     }else await new Promise(resolve=>setTimeout(resolve,pollMs));
    }
   }catch(error){reportFailure(error);}
  })();
  return {sampleRate:opened.rate,async stop(){
    let timer;
    try{
     await Promise.race([Promise.all([requestStop(),pump]),new Promise((_,reject)=>{timer=setTimeout(()=>reject(nativeFailure('drain-timeout')),Math.min(NATIVE_DRAIN_TIMEOUT_MS,Math.max(1,drainTimeoutMs)));})]);
     if(pumpFailure)throw pumpFailure;
     if(stopFailure)throw stopFailure;
    }finally{
     clearTimeout(timer);
     void rpc('cancel').catch(()=>{});cleanup();
    }
  }};
 }catch(error){void requestStop();cleanup();throw error;}
}
