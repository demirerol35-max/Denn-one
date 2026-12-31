// Short-term memory of the live recitation, for free reading only.
// The engine cannot name a passage before several words. Once it has, the last
// seconds are read again by the same engine, told where to look. Samples stay
// in RAM: no file, no upload, no log. They are wiped when listening ends.
export const REWIND_MS=30000;
// Live listening always comes first. A second reading runs in short slices,
// only while no live audio is waiting, and is given up as soon as live
// inference takes more than half of real time or the reading drags on.
const SLICE_MS=100,MAX_LIVE_LOAD=.5,MAX_WALL_MS=20000,MAX_RATE=48000,MIN_LOAD_MS=1000;
const pause=()=>new Promise(resolve=>setTimeout(resolve,0));

export class RecitationRewind {
  #session;#engine;#push;#samples=null;#rate=0;#written=0;
  #live=0;#busyMs=0;#heardMs=0;#closed=false;#job=null;#running=Promise.resolve();
  constructor({engine,session,now=()=>performance.now(),waiting=()=>false}){
    this.#engine=engine;this.#session=session;this.now=now;this.waiting=waiting;
    this.#push=session.pushAudio;
    session.pushAudio=(samples,rate)=>this.#listen(samples,rate);
  }
  get holding(){return this.#samples!==null;}
  // Share of real time taken by live inference, over the last few seconds.
  get liveLoad(){return this.#heardMs<MIN_LOAD_MS?0:this.#busyMs/this.#heardMs;}
  #keep(samples,rate){
    if(!Number.isFinite(rate)||rate<8000||rate>MAX_RATE)return;
    if(rate!==this.#rate){this.#wipe();this.#rate=rate;this.#written=0;}
    this.#samples??=new Int16Array(Math.ceil(rate*REWIND_MS/1000));
    const size=this.#samples.length;
    for(let i=0;i<samples.length;i++){
      const v=samples[i];
      this.#samples[(this.#written+i)%size]=v>=1?32767:v<=-1?-32768:Math.round(v*32767);
    }
    this.#written+=samples.length;
  }
  #listen(samples,rate){
    if(!this.#closed)this.#keep(samples,rate);
    // Queued calls overlap: measure busy periods, not each call's own wait.
    if(!this.#live++)this.busySince=this.now();
    this.#heardMs+=1000*samples.length/rate;
    let task;
    try{task=Promise.resolve(this.#push.call(this.#session,samples,rate));}
    catch(error){task=Promise.reject(error);}
    return task.finally(()=>{
      if(--this.#live)return;
      this.#busyMs+=this.now()-this.busySince;
      if(this.#heardMs>5000){this.#busyMs/=2;this.#heardMs/=2;}
    });
  }
  // Copy of what is still remembered between two instants of the session.
  #cut(fromMs,toMs){
    if(!this.#samples)return null;
    const size=this.#samples.length,end=Math.min(this.#written,Math.round(toMs*this.#rate/1000));
    const start=Math.max(0,this.#written-size,Math.round(fromMs*this.#rate/1000));
    if(end-start<this.#rate/2)return null;
    const out=new Float32Array(end-start);
    for(let i=0;i<out.length;i++)out[i]=this.#samples[(start+i)%size]/32768;
    return out;
  }
  // Resolves with the engine's events for this passage, or null if the second
  // reading was not possible or was given up. Never rejects, never retries.
  read({surah,fromAyah,toAyah,fromMs,toMs}){
    if(this.#closed)return Promise.resolve(null);
    if(this.#job)this.#job.cancelled=true;
    const job={cancelled:false},audio=this.#cut(fromMs,toMs),rate=this.#rate;
    if(!audio)return Promise.resolve(null);
    this.#job=job;
    const task=this.#running.then(()=>this.#replay(job,audio,rate,{surah,fromAyah,toAyah})).catch(()=>null).finally(()=>{
      audio.fill(0);if(this.#job===job)this.#job=null;
    });
    this.#running=task;
    return task;
  }
  async #replay(job,audio,rate,passage){
    const stopped=()=>job.cancelled||this.#closed;
    const events=[],began=this.now(),slice=Math.round(rate*SLICE_MS/1000);
    if(stopped())return null;
    const session=this.#engine.startMemorization(passage,{pronunciation:false});
    let unsubscribe;
    try{
      unsubscribe=session.subscribe(e=>{if((e?.type==='position'||e?.type==='checker')&&events.length<2000)events.push(e);});
      for(let i=0;i<audio.length;i+=slice){
        do{
          await pause();
          if(stopped()||this.liveLoad>MAX_LIVE_LOAD||this.now()-began>MAX_WALL_MS)return null;
        }while(this.#live||this.waiting());
        await session.pushAudio(audio.subarray(i,i+slice),rate);
      }
      await session.end();
      return stopped()?null:events;
    }finally{
      try{unsubscribe?.();}catch{}
      try{if(!['ended','disposed'].includes(session.state))await session.end();}catch{}
      try{session.dispose?.();}catch{}
    }
  }
  #wipe(){this.#samples?.fill(0);this.#samples=null;}
  // Wipe at once. The returned promise settles when a slice under way has
  // finished with the engine, so that the engine may be reused or freed.
  close(){
    this.#closed=true;this.#wipe();this.#written=0;
    return this.#running;
  }
}
