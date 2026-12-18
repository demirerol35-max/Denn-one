// One owner per attempt, including while a permission dialog or model load is pending.
// The pinned Tilawa runtime accepts a prepared stream, so we can stop a track even
// before listen() resolves and observe permission revocation without a second probe.
// A hung runtime must not keep audio tracks or the exercise UI hostage.
// Each cleanup operation has its own bounded wait; late rejections are
// handled by Promise.race. A timeout is not a successful flush.
async function boundedCleanup(action,ms) {
  let timer;
  try {
    return await Promise.race([
      Promise.resolve().then(action).then(()=>true,()=>false),
      new Promise(resolve=>{timer=setTimeout(()=>resolve(false),ms);})
    ]);
  } finally { clearTimeout(timer); }
}
// Use the same best-effort release path for late permissions and active input.
function stopTracks(stream) {
  try {
    stream?.getTracks().forEach(track=>{
      try { if(track.readyState!=='ended')track.stop(); } catch {}
    });
  } catch {}
}
// The pinned SDK emits an RMS level about every 20 ms, using the existing
// worklet. Only a sustained change produces a UI update. Neither the samples
// nor the numeric levels leave the callback. This is not a voice detector.
export function inputLevelMonitor(notify){
 let current=null,pending=null,count=0;
 return db=>{
  if(!Number.isFinite(db))return;
  const next=db<=-55?'inputLow':db>=-3?'inputHigh':null;
  if(next===current){count=0;pending=null;return;}
  if(next!==pending){count=0;pending=next;}
  if(++count<(next==='inputLow'?100:next==='inputHigh'?12:8))return;
  current=next;count=0;pending=null;notify(current);
 };
}
export class RecitationCapture {
  constructor({cleanupTimeoutMs=2000,onInputLevel}={}) {
    this.onInputLevel=onInputLevel;
    this.cleanupTimeoutMs=Number.isFinite(cleanupTimeoutMs)&&cleanupTimeoutMs>0?Math.min(cleanupTimeoutMs,2000):2000;
  }
  controller = new AbortController();
  get signal() { return this.controller.signal; }

  // Start the context during the user gesture, before the asynchronous
  // model load. Do not request microphone access until listen().
  primeAudio(Context=globalThis.AudioContext){
    if(this.signal.aborted||this.context||!Context)return;
    try{
      this.context=new Context();
      if(this.context.state==='suspended')Promise.resolve(this.context.resume()).catch(()=>{});
    }catch{} // listen() can retry if the context could not be created.
  }

  async load(create) {
    if (this.signal.aborted) return false;
    const engine = await create(this.signal);
    if (this.signal.aborted) {
      await boundedCleanup(()=>engine.dispose(),this.cleanupTimeoutMs);
      return false;
    }
    this.engine = engine;
    return true;
  }

  async listen(onInterrupted, devices = navigator.mediaDevices, Context = globalThis.AudioContext) {
    if (this.signal.aborted) return false;
    const stream = await devices.getUserMedia({
      audio: {channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false}
    });
    if (this.signal.aborted) {
      stopTracks(stream);
      return false;
    }
    this.stream = stream;
    const tracks = stream.getAudioTracks().filter(track => track.readyState === 'live');
    if (!tracks.length) throw new DOMException('No live track', 'NotFoundError');
    let notified=false;
    const interrupted = () => {
      if (this.signal.aborted || notified) return;
      notified=true;
      onInterrupted();
    };
    for (const track of tracks) track.addEventListener('ended', interrupted, {once:true,signal:this.signal});
    if(!this.context||this.context.state==='closed')this.context = new Context();
    const prepared = {
      context:this.context, stream:Promise.resolve(stream), release:() => this.releaseInput()
    };
    // A disconnected track may remain live while muted, and mobile audio
    // sessions may enter the interrupted state without an ended event.
    const context=this.context;
    let timer;
    const cancelTimer=()=>{clearTimeout(timer);timer=undefined;};
    const unavailable=()=>tracks.every(t=>t.muted||t.readyState!=='live')||
      ['interrupted','suspended','closed'].includes(context.state);
    const checkInput=()=>{
      if(!unavailable()||this.signal.aborted){cancelTimer();return;}
      if(timer===undefined)timer=setTimeout(()=>{if(unavailable())interrupted();},2500);
    };
    this.signal.addEventListener('abort',cancelTimer,{once:true});
    for(const track of tracks)for(const event of ['mute','unmute'])
      track.addEventListener(event,checkInput,{signal:this.signal});
    context.addEventListener?.('statechange',checkInput,{signal:this.signal});
    const monitor=inputLevelMonitor(key=>{
      if(!this.signal.aborted&&!notified)this.onInputLevel?.(key);
    });
    checkInput();
    const mic = await this.engine.listen(this.session, {prepared,onError:interrupted,onLevel:monitor});
    if (this.signal.aborted) {
      await boundedCleanup(()=>mic.stop(),this.cleanupTimeoutMs);
      return false;
    }
    this.mic = mic;
    return true;
  }

  releaseInput() {
    const stream=this.stream,context=this.context;
    this.stream=null;
    this.context=null;
    // One broken track or AudioContext must not prevent release of the rest.
    stopTracks(stream);
    try { if(context&&context.state!=='closed')Promise.resolve(context.close()).catch(()=>{}); } catch {}
  }

  close() {
    if (!this.closing) {
      this.controller.abort();
      this.closing = this.drain();
    }
    return this.closing;
  }

  async drain() {
    // Tilawa's stop flushes pending audio and ends the session. Keep the
    // subscriber attached until the last confirmed events have been delivered.
    let flushed=true;
    const wait=action=>boundedCleanup(action,this.cleanupTimeoutMs);
    if(this.mic)flushed=await wait(()=>this.mic.stop());
    this.releaseInput();
    if(!['ended','disposed'].includes(this.session?.state)) {
      if(!await wait(()=>this.session?.end()))flushed=false;
    }
    try { this.unsubscribe?.(); } catch {}
    try { this.session?.dispose(); } catch {}
    await wait(()=>this.engine?.dispose());
    return flushed;
  }
}
