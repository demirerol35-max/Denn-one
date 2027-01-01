// Short-term memory of the live recitation, for free reading only.
// The engine cannot name a passage before several words. Once it has, the last
// seconds are read again by the same engine, told where to look. Samples stay
// in RAM: no file, no upload, no log. They are wiped when listening ends.
export const REWIND_MS=30000;
// Live listening always comes first. A second reading runs in short slices,
// only while no live audio is waiting. While live inference takes more than
// half of real time it pauses, because that is often brief (loading, catching
// up, a busy phone), and it is given up only when the reading drags on.
const SLICE_MS=100,MAX_LIVE_LOAD=.5,BUSY_PAUSE_MS=50,MAX_WALL_MS=45000,MAX_RATE=48000,MIN_LOAD_MS=1000;
// An engine call that does not answer is given up. Nothing more is asked of
// that engine for a second reading, and it must not be reused afterwards.
const CALL_MS=4000,END_MS=1500;
const pause=(ms=0)=>new Promise(resolve=>setTimeout(resolve,ms));

export class RecitationRewind {
  #session;#engine;#push;#samples=null;#rate=0;#written=0;
  #live=0;#busyMs=0;#heardMs=0;#closed=false;
  // One reading under way, holding the only copy of the audio, and at most one
  // request waiting for it to finish, holding none.
  #job=null;#next=null;#idle=Promise.resolve();#clean=true;
  // Counts for the report only: readings completed, or not.
  done=0;missed=0;
  constructor({engine,session,now=()=>performance.now(),waiting=()=>false,callMs=CALL_MS,endMs=END_MS}){
    this.#engine=engine;this.#session=session;this.now=now;this.waiting=waiting;this.callMs=callMs;this.endMs=endMs;
    this.#push=session.pushAudio;
    session.pushAudio=(samples,rate)=>this.#listen(samples,rate);
  }
  get holding(){return this.#samples!==null;}
  get heldBytes(){return (this.#samples?.byteLength??0)+(this.#job?.audio?.byteLength??0);}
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
    const out=new Int16Array(end-start);
    for(let i=0;i<out.length;i++)out[i]=this.#samples[(start+i)%size];
    return out;
  }
  // Resolves with the engine's events for this passage, or null if the second
  // reading was not possible, was given up or was replaced by a newer one.
  // Never rejects, never retries.
  read({surah,fromAyah,toAyah,fromMs,toMs}){
    if(this.#closed||!this.#clean||!this.#samples)return Promise.resolve(null);
    this.#drop(this.#next);this.#next=null;
    const job={passage:{surah,fromAyah,toAyah},fromMs,toMs,audio:null,cancelled:false};
    job.done=new Promise(resolve=>{job.answer=resolve;});
    // Settles the calls under way as soon as nobody needs their result.
    job.stopped=new Promise(resolve=>{job.stop=resolve;});
    if(this.#job){this.#drop(this.#job);this.#next=job;}
    else this.#start(job);
    return job.done.then(events=>{if(events)this.done++;else this.missed++;return events;});
  }
  // Answers at once and wipes the copy, even if the engine never comes back.
  #drop(job){
    if(!job)return;
    job.cancelled=true;job.audio?.fill(0);job.audio=null;job.stop();job.answer(null);
  }
  #start(job){
    this.#job=job;
    this.#idle=this.#replay(job).catch(()=>null).then(events=>{
      job.answer(events);this.#drop(job);this.#job=null;
      const next=this.#next;this.#next=null;
      if(!next)return;
      if(this.#closed||!this.#clean){this.#drop(next);return;}
      return this.#start(next);
    });
    return this.#idle;
  }
  // True when the call succeeded in time. A late answer changes nothing.
  async #call(action,ms,job=null){
    let timer,limit,over=false;
    const late=()=>job.stopped.then(()=>over||new Promise(resolve=>{timer=setTimeout(()=>resolve(false),this.endMs);}));
    try{
      return await Promise.race([
        Promise.resolve().then(action).then(()=>true,()=>false),
        new Promise(resolve=>{limit=setTimeout(()=>resolve(false),ms);}),
        ...(job?[late()]:[])
      ]);
    }finally{over=true;clearTimeout(timer);clearTimeout(limit);}
  }
  async #replay(job){
    const rate=this.#rate,events=[],began=this.now(),slice=Math.round(rate*SLICE_MS/1000);
    const length=(job.audio=this.#cut(job.fromMs,job.toMs))?.length;
    if(!length)return null;
    let session,unsubscribe,healthy=false,complete=false;
    // False when nobody needs the reading any more or it took too long.
    const turn=async()=>{
      do{
        await pause(this.liveLoad>MAX_LIVE_LOAD?BUSY_PAUSE_MS:0);
        if(job.cancelled||this.now()-began>MAX_WALL_MS)return false;
      }while(this.#live||this.waiting()||this.liveLoad>MAX_LIVE_LOAD);
      return true;
    };
    // No second session exists while the phone is busy.
    if(!await turn())return null;
    try{
      session=this.#engine.startMemorization(job.passage,{pronunciation:false});
      unsubscribe=session.subscribe(e=>{if(!job.cancelled&&(e?.type==='position'||e?.type==='checker')&&events.length<2000)events.push(e);});
      healthy=true;
      for(let i=0;i<length;i+=slice){
        if(!await turn())return null;
        // The engine gets its own small block: a call that never ends cannot
        // keep the whole copy alive.
        const block=Float32Array.from(job.audio.subarray(i,i+slice),v=>v/32768);
        // Used or given up, it is wiped: the engine works on its own copy.
        try{if(!await this.#call(()=>session.pushAudio(block,rate),this.callMs,job)){healthy=false;return null;}}
        finally{block.fill(0);}
      }
      complete=true;
    }finally{
      if(session&&!await this.#release(session,unsubscribe,job,complete?this.callMs:this.endMs))healthy=false;
      if(!healthy)this.#clean=false;
    }
    return healthy&&!job.cancelled?events:null;
  }
  // The only place that closes a second session: end() once, then dispose()
  // once. True only if both succeeded and the session says it is over; without
  // that the engine is not free and the events are not to be trusted.
  async #release(session,unsubscribe,job,ms){
    const over=()=>['ended','disposed'].includes(session.state);
    let released=over()||await this.#call(()=>session.end(),ms,job);
    released&&=over();
    try{unsubscribe?.();}catch{}
    return await this.#call(()=>session.dispose(),this.endMs)&&released;
  }
  #wipe(){this.#samples?.fill(0);this.#samples=null;}
  // Wipes all audio at once. Settles in bounded time: true if the engine is
  // free again, false if a second reading failed, hangs or may still be alive.
  close(){
    this.#closed=true;this.#wipe();this.#written=0;
    this.#drop(this.#next);this.#next=null;this.#drop(this.#job);
    return this.#idle.then(()=>this.#clean);
  }
}
