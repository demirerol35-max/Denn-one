import {nativeRecitationAvailable,startNativeRecitation,EarlyNativeAudio,NATIVE_DRAIN_TIMEOUT_MS} from './native-recitation.mjs';

// Transport-only wording: keep the frozen Noor AI candidate dictionary intact.
const SLOW_INPUT_TEXT=Object.freeze({
 fr:"L’analyse audio ne suit plus le rythme. Séance interrompue ; le bilan peut être incomplet. Réessaie après avoir fermé les autres applications.",
 en:"Audio analysis cannot keep up. Session interrupted; the report may be incomplete. Try again after closing other apps.",
 tr:"Ses analizi yetişemiyor. Oturum kesildi; sonuç eksik olabilir. Diğer uygulamaları kapatıp tekrar dene.",
 de:"Die Audioanalyse kommt nicht mehr mit. Sitzung unterbrochen; der Bericht kann unvollständig sein. Schließe andere Apps und versuche es erneut.",
 ar:"لا تستطيع معالجة الصوت مواكبة التلاوة. توقفت الجلسة وقد يكون التقرير ناقصًا. أغلق التطبيقات الأخرى ثم أعد المحاولة.",
});
export const micTooSlowText=lang=>Object.hasOwn(SLOW_INPUT_TEXT,lang)?SLOW_INPUT_TEXT[lang]:SLOW_INPUT_TEXT.fr;
// The engine was not ready in time and the first words are gone: say so, and
// never present what follows as a complete recitation.
const START_LOST_TEXT=Object.freeze({
 fr:"Le début de ta récitation n’a pas pu être entendu : le moteur a mis trop de temps à démarrer. Recommence depuis le début.",
 en:"The beginning of your recitation could not be heard: the engine took too long to start. Please start again from the beginning.",
 tr:"Tilavetinin başı duyulamadı: motorun başlaması çok uzun sürdü. Lütfen baştan yeniden başla.",
 de:"Der Anfang deiner Rezitation konnte nicht gehört werden: Die Spracherkennung brauchte zu lange zum Starten. Bitte beginne noch einmal von vorn.",
 ar:"تعذّر سماع بداية تلاوتك لأن المحرك استغرق وقتًا طويلًا في البدء. أعد التلاوة من البداية.",
});
export const startLostText=lang=>Object.hasOwn(START_LOST_TEXT,lang)?START_LOST_TEXT[lang]:START_LOST_TEXT.fr;
const ENGINE_RELEASE_TEXT=Object.freeze({
 fr:"Le moteur vocal précédent n’est pas encore libéré. Réessaie dans un instant. Si le message persiste, ferme complètement puis rouvre l’application.",
 en:"The previous speech engine has not been released. Try again shortly. If this continues, fully close and reopen the app.",
 tr:"Önceki ses motoru henüz serbest bırakılmadı. Biraz sonra tekrar dene. Mesaj devam ederse uygulamayı tamamen kapatıp yeniden aç.",
 de:"Die vorherige Spracherkennung wurde noch nicht freigegeben. Versuche es gleich erneut. Falls die Meldung bleibt, schließe die App vollständig und öffne sie erneut.",
 ar:"لم يتم تحرير محرك الصوت السابق بعد. أعد المحاولة بعد قليل. إذا استمرت الرسالة، أغلق التطبيق تمامًا ثم افتحه من جديد.",
});
export const engineReleasePendingText=lang=>Object.hasOwn(ENGINE_RELEASE_TEXT,lang)?ENGINE_RELEASE_TEXT[lang]:ENGINE_RELEASE_TEXT.fr;
const ENGINE_RELEASE_PENDING='engine-release-pending';

// Like native capture, a single asynchronous inference may not remain pending
// indefinitely, even when total buffered audio is below the four-second cap.
export const BROWSER_INFERENCE_TIMEOUT_MS=4500;
// Web backlog limits. Duration is the intended limit. The SDK posts one
// 128-sample quantum per job, so a fixed job count would cut in earlier on
// faster hardware clocks (1,024 jobs are only 2.73 s at 48 kHz). Derive the
// count from the context rate, under an absolute ceiling, and bound the PCM
// bytes separately (four seconds of 48 kHz float samples).
const MAX_BACKLOG_MS=4000,MAX_BACKLOG_BYTES=4*48000*4,MAX_BACKLOG_JOBS=8192;
function backlogJobs(sampleRate){
  const rate=Number.isFinite(sampleRate)&&sampleRate>0?sampleRate:48000;
  return Math.min(MAX_BACKLOG_JOBS,Math.ceil(MAX_BACKLOG_MS/1000*rate/128)+64);
}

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
// Allow one short, cancellation-aware Android recovery after a transient
// NotReadable/TrackStart error. Never retry a denied permission or a missing mic.
function waitForInputRetry(signal,ms){
  return new Promise(resolve=>{
    if(signal.aborted){resolve(false);return;}
    let timer;
    const finish=()=>{clearTimeout(timer);signal.removeEventListener('abort',finish);resolve(!signal.aborted);};
    timer=setTimeout(finish,ms);
    signal.addEventListener('abort',finish,{once:true});
  });
}
const WORKLET_URL=new URL('./recitation-worklet.js',import.meta.url).href;
function inputFailure(error,fallback){
  if(error?.reason==='denied'||['NotAllowedError','PermissionDeniedError','SecurityError'].includes(error?.name))return 'micDenied';
  if(['NotReadableError','TrackStartError'].includes(error?.name))return 'micBusy';
  if(['NotFoundError','DevicesNotFoundError'].includes(error?.name))return 'micNoDevice';
  if(['OverconstrainedError','ConstraintNotSatisfiedError'].includes(error?.name))return 'micConstraints';
  return fallback;
}
// Tilawa's pinned runtime loads its tap from a Blob URL. Some embedded
// browsers cannot load that URL in an AudioWorklet. The local module is
// byte-for-byte identical; never substitute arbitrary remote modules.
// Scope the override to this capture's own AudioWorklet and restore it
// once listen settles. Do not retry a cancelled capture.
function workletCompatibility(context,signal,preferStatic,onFailure){
  const worklet=context.audioWorklet;
  if(typeof worklet?.addModule!=='function')return ()=>{};
  const original=worklet.addModule;
  const descriptor=Object.getOwnPropertyDescriptor(worklet,'addModule');
  const load=(url,options)=>original.call(worklet,url,options);
  try{
    Object.defineProperty(worklet,'addModule',{configurable:true,writable:true,value:async(url,options)=>{
      if(!String(url).startsWith('blob:'))return load(url,options);
      if(signal.aborted)throw new DOMException('Aborted','AbortError');
      const first=preferStatic?WORKLET_URL:url,second=preferStatic?url:WORKLET_URL;
      try{return await load(first,options);}
      catch(error){
        if(signal.aborted)throw error;
        try{return await load(second,options);}
        catch(failure){onFailure();throw failure;}
      }
    }});
  }catch{return ()=>{};}
  return ()=>{try{if(descriptor)Object.defineProperty(worklet,'addModule',descriptor);else delete worklet.addModule;}catch{}};
}
// The pinned SDK emits an RMS level about every 20 ms, using the existing
// worklet. Only a sustained change produces a UI update. Neither the samples
// nor the numeric levels leave the callback. This is not a voice detector.
export function inputLevelMonitor(notify,intervalMs=20){
 let current=null,pending=null,count=0;
 return db=>{
  if(!Number.isFinite(db))return;
  const next=db<=-55?'inputLow':db>=-3?'inputHigh':null;
  if(next===current){count=0;pending=null;return;}
  if(next!==pending){count=0;pending=next;}
  if(++count<Math.ceil((next==='inputLow'?2000:next==='inputHigh'?240:160)/intervalMs))return;
  current=next;count=0;pending=null;notify(current);
 };
}
const AUDIBLE_DB=-40;
// Keep one loaded engine between attempts so that a new session does not
// rebuild the WASM model. Only an idle engine without a session is available
// for reuse. The active engine's reference tracks its allocation lease, not
// permission to use or dispose it. No microphone, AudioContext, PCM, session,
// subscriber or result is retained after a capture returns its idle engine.
export const ENGINE_IDLE_MS=120000;
export class RecitationEngineKeeper {
  #engine=null;
  #active=null;
  #timer;
  #disposals=new Set();
  #releaseFailed=false;
  #creating=null;
  constructor({canKeep=()=>true,idleMs=ENGINE_IDLE_MS,cleanupTimeoutMs=2000}={}){
    this.canKeep=canKeep;
    this.idleMs=Number.isFinite(idleMs)&&idleMs>0?Math.min(idleMs,ENGINE_IDLE_MS):ENGINE_IDLE_MS;
    this.cleanupTimeoutMs=Number.isFinite(cleanupTimeoutMs)&&cleanupTimeoutMs>0?Math.min(cleanupTimeoutMs,2000):2000;
  }
  get holding(){return this.#engine!==null;}
  // Ownership moves to a capture, but the keeper retains its allocation
  // lease until that capture returns or disposes the engine.
  #takeIdle(){
    clearTimeout(this.#timer);
    const engine=this.#engine;this.#engine=null;
    return engine;
  }
  take(){
    if(this.#active||this.#creating||this.#disposals.size||this.#releaseFailed)return null;
    const engine=this.#takeIdle();
    if(engine)this.#active=engine;
    return engine;
  }
  // Accept a healthy engine, or dispose it when the page may no longer listen.
  async put(engine){
    if(this.#active===engine)this.#active=null;
    let allowed=false;
    try{allowed=!this.#active&&!this.#engine&&!this.#releaseFailed&&!this.#disposals.size&&!this.#creating&&this.canKeep()===true;}catch{}
    if(!allowed){await this.dispose(engine);return false;}
    this.#engine=engine;
    this.#timer=setTimeout(()=>void this.release(),this.idleMs);
    return true;
  }
  // Track the actual disposal promise, not its bounded waiter. Timeout
  // releases the UI but is not evidence that WASM memory has been freed.
  #trackDisposal(engine){
    if(this.#active===engine)this.#active=null;
    let task;
    task=Promise.resolve().then(()=>engine.dispose()).then(
      ()=>{this.#disposals.delete(task);},
      ()=>{this.#disposals.delete(task);this.#releaseFailed=true;}
    );
    this.#disposals.add(task);
    return task;
  }
  async dispose(engine,timeoutMs=this.cleanupTimeoutMs){
    const task=this.#trackDisposal(engine);
    const settled=await boundedCleanup(()=>task,Math.min(timeoutMs,this.cleanupTimeoutMs));
    return settled&&!this.#releaseFailed;
  }
  // Serialize outstanding creation as well: cancellation can close the UI
  // before the SDK has returned its engine. A late result must be disposed.
  async create(factory,signal){
    if(signal.aborted)return null;
    if(this.#engine||this.#active||this.#creating||this.#disposals.size||this.#releaseFailed)throw Error(ENGINE_RELEASE_PENDING);
    // Register the pending allocation before invoking even a synchronous factory.
    const task=Promise.resolve().then(async()=>{
      if(signal.aborted)return null;
      const engine=await factory(signal);
      if(signal.aborted){await this.dispose(engine);return null;}
      this.#active=engine;
      return engine;
    });
    this.#creating=task;
    try{return await task;}
    finally{if(this.#creating===task)this.#creating=null;}
  }
  // A bounded release may return false while actual disposal/creation is
  // pending. A rejected disposal cannot be trusted; only a fresh page
  // resets that failure. No new model is allocated on an uncertain release.
  async release(){
    const engine=this.#takeIdle();
    if(engine)this.#trackDisposal(engine);
    // Never force-dispose a live capture from another feature's release.
    if(this.#releaseFailed||this.#active)return false;
    const pending=[...this.#disposals,...(this.#creating?[this.#creating]:[])];
    if(!pending.length)return true;
    const settled=await boundedCleanup(()=>Promise.allSettled(pending),this.cleanupTimeoutMs);
    return settled&&!this.#releaseFailed&&!this.#disposals.size&&!this.#creating&&!this.#active;
  }
}
// Both Quran voice search and Smart Recitation use this page-wide lease.
// The only retained model is the Smart Recitation model on its visible page.
// Search explicitly opts out of both taking and returning an idle engine.
export const pageRecitationEngineKeeper=new RecitationEngineKeeper({
  canKeep:()=>globalThis.document?.getElementById('self-training')?.hidden===false&&!globalThis.document.hidden
});
// Learnt on this page only, never stored.
let loadBlocksInput=false;
export class RecitationCapture {
  constructor({engineKeeper=null,reuseEngine=true,cleanupTimeoutMs=2000,browserInferenceTimeoutMs=BROWSER_INFERENCE_TIMEOUT_MS,onInputLevel,preferStaticWorklet=globalThis.navigator?.userAgent?.includes('DeenOneAndroid/')??false,retryBusyInput=globalThis.navigator?.userAgent?.includes('DeenOneAndroid/')??false,busyRetryDelayMs=650,nativeBridge=globalThis.DeenOneNativeMic,wakeLock=globalThis.navigator?.wakeLock}={}) {
    this.engineKeeper=engineKeeper;
    this.reuseEngine=reuseEngine!==false;
    this.nativeBridge=nativeBridge;
    this.wakeLock=wakeLock;
    this.onInputLevel=onInputLevel;
    this.retryBusyInput=retryBusyInput===true;
    this.busyRetryDelayMs=Number.isFinite(busyRetryDelayMs)&&busyRetryDelayMs>=0?Math.min(busyRetryDelayMs,1500):650;
    this.preferStaticWorklet=preferStaticWorklet;
    this.browserInferenceTimeoutMs=Number.isFinite(browserInferenceTimeoutMs)&&browserInferenceTimeoutMs>0?Math.min(browserInferenceTimeoutMs,BROWSER_INFERENCE_TIMEOUT_MS):BROWSER_INFERENCE_TIMEOUT_MS;
    this.cleanupTimeoutMs=Number.isFinite(cleanupTimeoutMs)&&cleanupTimeoutMs>0?Math.min(cleanupTimeoutMs,2000):2000;
  }
  createdAt = performance.now(); // the capture is created by the tap itself
  micAfterMs = null;
  soundAfterMs = null;
  controller = new AbortController();
  inputStarting = false;
  startupEvents = [];
  startupOverflow = false;
  startupCommitted = false;
  get signal() { return this.controller.signal; }
  usesNativeInput(){return nativeRecitationAvailable(this.nativeBridge);}

  // SDK callbacks may arrive after permission and worklet setup has begun,
  // but before listen() returns its microphone handle. Never score or reveal
  // them until the handle is actually ready. No PCM/level events are retained.
  bufferStartupEvent(event){
    if(this.startupCommitted||(!this.inputStarting&&!this.mic)||this.signal.aborted||!['position','checker'].includes(event?.type))return false;
    if(this.startupOverflow)return true;
    try{
      const serialized=JSON.stringify(event);
      if(this.startupEvents.length>=128||!serialized||serialized.length>32768)throw Error('startup-buffer');
      this.startupEvents.push(JSON.parse(serialized));
    }catch{this.startupOverflow=true;this.startupEvents.length=0;}
    return true;
  }
  takeStartupEvents(){
    const events=this.startupEvents;
    this.startupEvents=[];
    this.startupCommitted=Boolean(this.mic&&!this.signal.aborted&&!this.startupOverflow);
    return this.startupCommitted?events:[];
  }

  // Start the context during the user gesture, before the asynchronous
  // model load. Do not request microphone access until listen().
  primeAudio(Context=globalThis.AudioContext){
    if(this.usesNativeInput()||this.signal.aborted||this.context||!Context)return;
    try{
      this.context=new Context();
      if(this.context.state==='suspended')Promise.resolve(this.context.resume()).catch(()=>{});
    }catch{} // listen() can retry if the context could not be created.
  }

  async load(create) {
    if (this.signal.aborted) return false;
    let engine=this.reuseEngine?this.engineKeeper?.take()??null:null;
    if(!engine){
      // Never build a second engine while the previous one is being freed.
      if(this.engineKeeper){
        const ready=await this.engineKeeper.release();
        if(this.signal.aborted)return false;
        try{
          if(!ready)throw Error(ENGINE_RELEASE_PENDING);
          engine=await this.engineKeeper.create(create,this.signal);
        }catch(error){
          if(error?.message===ENGINE_RELEASE_PENDING)this.failureKey='engineReleasePending';
          throw error;
        }
      }else engine=await create(this.signal);
    }
    if (this.signal.aborted) {
      if(engine){
        if(this.engineKeeper)await this.engineKeeper.dispose(engine,this.cleanupTimeoutMs);
        else await boundedCleanup(()=>engine.dispose(),this.cleanupTimeoutMs);
      }
      return false;
    }
    this.engine = engine;
    return true;
  }

  // Free recitation only: keep the last seconds in RAM so that the opening
  // words can be read again once the passage is known. Call before listen().
  // The page brings the RecitationRewind class: other users of this capture
  // (voice search, offline evaluation tools) neither load nor need it.
  rememberAudio(Rewind){
    if(typeof Rewind!=='function'||this.signal.aborted||this.rewind||typeof this.session?.pushAudio!=='function'||typeof this.engine?.startMemorization!=='function')return;
    this.rewind=new Rewind({engine:this.engine,session:this.session,waiting:()=>this.early?.pending===true});
  }

  // Screen Wake Lock is optional and must never delay or prevent capture.
  // A grant arriving after close belongs to this owner and is released at once.
  keepScreenAwake(){
    if(this.signal.aborted||this.usesNativeInput()||!this.wakeLock?.request)return;
    try{
      Promise.resolve(this.wakeLock.request('screen')).then(lock=>{
        if(this.signal.aborted){try{Promise.resolve(lock.release()).catch(()=>{});}catch{};return;}
        this.screenLock=lock;
      }).catch(()=>{});
    }catch{}
  }
  releaseScreen(){
    const lock=this.screenLock;this.screenLock=null;
    if(lock)try{Promise.resolve(lock.release()).catch(()=>{});}catch{}
  }
  // The pinned SDK enqueues each push synchronously and does not backpressure
  // the worklet. Guard the real session object (SDK internals use its identity).
  // Count in-flight audio duration, including the executing job. Never drop
  // audio silently, nor substitute a VAD that could erase a quiet word.
  boundBrowserInference(interrupted){
    const session=this.session;
    if(typeof session?.pushAudio!=='function')return;
    const push=session.pushAudio.bind(session);
    const maxJobs=backlogJobs(this.context?.sampleRate);
    let pendingMs=0,pendingBytes=0,overloaded=false,watchdog;
    // Keep only timestamps for the bounded set of accepted jobs. A single
    // timer follows the oldest unresolved job, not the most recent push.
    const pending=new Map();
    const clearWatchdog=()=>{clearTimeout(watchdog);watchdog=undefined;};
    const failInput=()=>{
      if(overloaded||this.signal.aborted)return;
      overloaded=true;this.failureKey='micTooSlow';clearWatchdog();
      stopTracks(this.stream);interrupted('micTooSlow');
    };
    const armWatchdog=()=>{
      if(watchdog!==undefined||overloaded||this.signal.aborted||!pending.size)return;
      const remaining=pending.values().next().value+this.browserInferenceTimeoutMs-performance.now();
      watchdog=setTimeout(()=>{
        watchdog=undefined;
        if(!pending.size||overloaded||this.signal.aborted)return;
        if(performance.now()-pending.values().next().value>=this.browserInferenceTimeoutMs)failInput();
        else armWatchdog(); // The previous oldest job finished before the timer.
      },Math.max(1,remaining));
    };
    this.signal.addEventListener('abort',clearWatchdog,{once:true});
    const settled=(duration,bytes,job)=>{
      pending.delete(job);pendingMs-=duration;pendingBytes-=bytes;
      // Fractional quanta must not leave a rounding residue in an idle queue.
      if(!pending.size){pendingMs=0;clearWatchdog();}
      this.pendingBrowserMs=pendingMs;
    };
    session.pushAudio=(samples,rate)=>{
      if(overloaded||this.signal.aborted)return Promise.reject(new Error('capture closed'));
      const duration=1000*samples.length/rate,bytes=samples.length*4;
      if(!Number.isFinite(duration)||duration<0||pendingMs+duration>MAX_BACKLOG_MS||
         pendingBytes+bytes>MAX_BACKLOG_BYTES||pending.size>=maxJobs){
        failInput();
        return Promise.reject(new Error('audio backlog'));
      }
      const job={};
      pending.set(job,performance.now());pendingMs+=duration;pendingBytes+=bytes;this.pendingBrowserMs=pendingMs;
      armWatchdog();
      // The SDK handles push errors through onError and may still resolve
      // stop(). During close that callback is intentionally suppressed.
      // Remember failed accepted audio independently of UI notifications.
      try{return Promise.resolve(push(samples,rate)).catch(error=>{
        this.browserInferenceFailed=true;throw error;
      }).finally(()=>settled(duration,bytes,job));}
      catch(error){this.browserInferenceFailed=true;settled(duration,bytes,job);return Promise.reject(error);}
    };
  }

  // Audio that was said but never analysed, and why; undefined if none was.
  audioLoss(error){
    const code=error?.nativeCode;
    if(code==='start-lost'||(code==='overrun'&&this.early&&!this.early.steady)){
      // The next attempts of this page load the engine first.
      loadBlocksInput=true;return 'startLost';
    }
    return ['overrun','drain-timeout','inference-timeout'].includes(code)?'micTooSlow':undefined;
  }
  nativeInterruption(error,onInterrupted){
    if(this.signal.aborted)return;
    const key=this.audioLoss(error);
    if(key)this.failureKey=key;
    onInterrupted(key);
  }
  async openNative(session,onError){
    this.inputStarting=true;
    try{
      const monitor=inputLevelMonitor(key=>{if(!this.signal.aborted)this.onInputLevel?.(key);},100);
      // Blocks of 100 ms received before the first clearly audible one. A
      // duration for the report, not a voice detector; no level is kept.
      let quiet=0;
      const onLevel=db=>{
        if(this.soundAfterMs===null){if(db>AUDIBLE_DB)this.soundAfterMs=quiet*100;else quiet++;}
        monitor(db);
      };
      const mic=await startNativeRecitation({bridge:this.nativeBridge,session,signal:this.signal,early:session===this.early,onError,onLevel});
      if(this.signal.aborted){await boundedCleanup(()=>mic.stop(),this.cleanupTimeoutMs);return false;}
      this.micAfterMs=Math.round(performance.now()-this.createdAt);
      this.mic=mic;return true;
    }catch(error){
      this.startupEvents.length=0;
      this.failureKey=this.failureKey|| (error.nativeCode==='permission'?'nativeMicPermission':error.nativeCode==='busy'?'nativeMicBusy':error.nativeCode==='denied'?'micDenied':'nativeMicSetup');
      throw error;
    }finally{this.inputStarting=false;}
  }
  // Durations and counts shown in the report: no audio, no level, no text.
  inputReport(){
    return {micAfterMs:this.micAfterMs,soundAfterMs:this.soundAfterMs,rereadsDone:this.rewind?.done??null,rereadsMissed:this.rewind?.missed??null};
  }
  // Android only: open the same single microphone before the engine is loaded.
  // Same permission, same errors, same owner; the audio waits in RAM until
  // listen() attaches the session.
  canListenEarly(){return this.usesNativeInput()&&!loadBlocksInput;}
  async listenEarly(onInterrupted){
    if(!this.canListenEarly()||this.signal.aborted||this.mic||this.session)return false;
    this.failureKey=null;
    const early=this.early=new EarlyNativeAudio();
    return this.openNative(early,error=>this.nativeInterruption(error,onInterrupted));
  }

  async listen(onInterrupted, devices = navigator.mediaDevices, Context = globalThis.AudioContext) {
    if (this.signal.aborted) return false;
    this.failureKey=null;
    if(this.usesNativeInput()){
      // Opened early: hand over what was said while the engine was loading.
      if(this.early){
        if(!this.mic)return false;
        this.early.attach(this.session,{onError:error=>this.nativeInterruption(error,onInterrupted)});
        return true;
      }
      return this.openNative(this.session,error=>this.nativeInterruption(error,onInterrupted));
    }
    let stream;
    try{
      try{
        stream=await devices.getUserMedia({
          audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}
        });
      }catch(error){
        if(this.signal.aborted)throw error;
        const failure=inputFailure(error);
        if(failure==='micBusy'&&this.retryBusyInput){
          // Some Android audio routes are briefly unavailable at startup.
          // The original request failed, so no successful track is retained.
          if(!await waitForInputRetry(this.signal,this.busyRetryDelayMs))return false;
        }else if(failure!=='micConstraints')throw error;
        // Use the existing compatibility request once only. No fallback loop,
        // no permission bypass, no alternate microphone after user refusal.
        if(this.signal.aborted)return false;
        stream=await devices.getUserMedia({audio:true});
      }
    }catch(error){this.failureKey=inputFailure(error,'micUnavailable');throw error;}
    if (this.signal.aborted) {
      stopTracks(stream);
      return false;
    }
    this.stream = stream;
    const tracks = stream.getAudioTracks().filter(track => track.readyState === 'live');
    if (!tracks.length){this.failureKey='micNoDevice';throw new DOMException('No live track','NotFoundError');}
    let notified=false;
    const interrupted = (key) => {
      if (this.signal.aborted || notified) return;
      notified=true;
      onInterrupted(key==='micTooSlow'?key:undefined);
    };
    for (const track of tracks) track.addEventListener('ended', interrupted, {once:true,signal:this.signal});
    try{if(!this.context||this.context.state==='closed')this.context = new Context();}
    catch(error){this.failureKey='micAudioSetup';throw error;}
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
    let mic,workletFailed=false;
    const restore=workletCompatibility(context,this.signal,this.preferStaticWorklet,()=>{workletFailed=true;});
    this.inputStarting=true;
    try{this.boundBrowserInference(interrupted);mic=await this.engine.listen(this.session,{prepared,onError:interrupted,onLevel:monitor});}
    catch(error){
      this.startupEvents.length=0;
      this.failureKey=this.failureKey|| (workletFailed||!context.audioWorklet?'micAudioProcessor':inputFailure(error,'micAudioSetup'));
      throw error;
    }finally{this.inputStarting=false;restore();}
    if (this.signal.aborted) {
      await boundedCleanup(()=>mic.stop(),this.cleanupTimeoutMs);
      return false;
    }
    this.mic = mic;
    this.keepScreenAwake();
    return true;
  }

  releaseInput() {
    const stream=this.stream,context=this.context;
    this.stream=null;
    this.context=null;
    // One broken track or AudioContext must not prevent release of the rest.
    stopTracks(stream);
    try {
      if(context&&context.state!=='closed')this.contextRelease=Promise.resolve(context.close()).catch(()=>{});
    } catch {}
    // The SDK may call prepared.release() before listen rejects. Retain the
    // same promise so drain can wait even after the context reference is gone.
    return this.contextRelease;
  }

  close() {
    if (!this.closing) {
      this.startupEvents.length=0;
      this.controller.abort();
      if(!this.session)this.early?.close(); // nobody will ever hear it
      this.rewound=this.rewind?.close(); // wipes the remembered audio at once
      this.releaseScreen();
      this.closing = this.drain();
    }
    return this.closing;
  }

  // An interruption may arrive during a manual stop, even if visibility
  // returns before the asynchronous drain finishes. Discard monotonically.
  forbidEngineReuse(){this.engineReuseForbidden=true;}

  // Reuse only an engine whose session ended completely. After a failure, a
  // timeout or an unfinished setup, a late job may still be using it.
  engineReusable(flushed){
    return Boolean(this.reuseEngine&&this.engineKeeper&&this.engine&&flushed&&!this.engineReuseForbidden&&!this.browserInferenceFailed&&
      !this.failureKey&&!this.startupOverflow&&!this.inputStarting&&(!this.session||this.session.state==='ended'));
  }
  async drain() {
    // Tilawa's stop flushes pending audio and ends the session. Keep the
    // subscriber attached until the last confirmed events have been delivered.
    let flushed=true;
    const wait=action=>boundedCleanup(action,this.cleanupTimeoutMs);
    const drainMs=this.usesNativeInput()?NATIVE_DRAIN_TIMEOUT_MS+500:
      this.cleanupTimeoutMs===2000?Math.max(2000,Math.min(6000,(this.pendingBrowserMs||0)*1.5+500)):this.cleanupTimeoutMs;
    if(this.mic)flushed=await boundedCleanup(async()=>{
      try{await this.mic.stop();}catch(error){
        const key=this.audioLoss(error);if(key)this.failureKey=key;
        throw error;
      }
    },drainMs);
    // The last words may still be waiting behind the ones said while loading.
    if(this.early){
      const waitMs=Math.max(this.cleanupTimeoutMs,Math.min(6000,this.early.pendingMs));
      if(!await boundedCleanup(async()=>{if(!await this.early.settled())throw Error('early');},waitMs))flushed=false;
      this.early.close();
    }
    // Stop tracks immediately, then wait (bounded) for AudioContext closure
    // before allowing the UI to offer another native recording attempt.
    await wait(()=>this.releaseInput());
    if(!['ended','disposed'].includes(this.session?.state)) {
      if(!await wait(()=>this.session?.end()))flushed=false;
    }
    // A second reading may still hold the engine for one short slice.
    // Late, failed or still alive: the engine may be in use and is not kept.
    const rewound=await wait(async()=>{if(this.rewound&&await this.rewound!==true)throw Error('rewind');});
    // Decide before disposal hides the final session state.
    let reusable=rewound&&this.engineReusable(flushed);
    try { this.unsubscribe?.(); } catch {}
    try { this.session?.dispose(); } catch {reusable=false;}
    if(reusable){
      // This closed attempt gives up every reference to the engine, its
      // session (which owns the acoustic state and buffers) and its input.
      const engine=this.engine;
      this.engine=this.session=this.mic=this.unsubscribe=null;
      await this.engineKeeper.put(engine);
    }else if(this.engineKeeper&&this.engine){
      const engine=this.engine;
      this.engine=this.session=this.mic=this.unsubscribe=null;
      await this.engineKeeper.dispose(engine,this.cleanupTimeoutMs);
    }else await wait(()=>this.engine?.dispose());
    return flushed&&!this.browserInferenceFailed&&!['micTooSlow','startLost'].includes(this.failureKey);
  }
}
