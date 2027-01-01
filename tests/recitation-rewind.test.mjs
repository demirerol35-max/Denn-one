import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RecitationRewind,REWIND_MS} from '../recitation-rewind.mjs';
import {RecitationCapture} from '../recitation-capture.mjs';

const RATE=16000,second=(value=.25)=>new Float32Array(RATE).fill(value);
const passage={surah:2,fromAyah:255,toAyah:255,fromMs:0,toMs:2000};
function engine({onPush}={}){
 const heard=[],sessions=[];
 return {heard,sessions,startMemorization(request,options){
  const s={state:'active',request,options,subscribe(fn){s.emit=fn;return ()=>{s.emit=null;};},
   async pushAudio(a){heard.push(Float32Array.from(a));await onPush?.(s);return [];},
   async end(){s.emit?.({type:'position',n:heard.length});s.emit?.({type:'level'});s.state='ended';},dispose(){s.state='disposed';}};
  sessions.push(s);return s;
 }};
}
const live=(task=async()=>[])=>({calls:0,async pushAudio(...args){this.calls++;return task(...args);}});

test('the second reading gets exactly the asked seconds, in order, and returns the engine events only',async()=>{
 const e=engine(),s=live(),r=new RecitationRewind({engine:e,session:s});
 for(let i=0;i<4;i++)await s.pushAudio(second((i+1)/10),RATE);
 assert.equal(s.calls,4,'live audio always reaches the live session');
 const events=await r.read({...passage,fromMs:1000,toMs:3000});
 assert.deepEqual(events,[{type:'position',n:20}]);
 const all=e.heard.flatMap(a=>[...a]);assert.equal(all.length,2*RATE);
 assert.ok(Math.abs(all[0]-.2)<1e-4&&Math.abs(all.at(-1)-.3)<1e-4);
 assert.deepEqual(e.sessions[0].request,{surah:2,fromAyah:255,toAyah:255});
 assert.equal(e.sessions[0].state,'disposed');
 await r.close();
});
test('memory is bounded, keeps the latest seconds and is wiped as soon as listening ends',async()=>{
 const e=engine(),s=live(),r=new RecitationRewind({engine:e,session:s});
 for(let i=0;i<40;i++)await s.pushAudio(second(i/100),RATE);
 const events=await r.read({...passage,fromMs:0,toMs:12000});assert.ok(events);
 const all=e.heard.flatMap(a=>[...a]);
 assert.equal(all.length,2*RATE,'only what is still remembered: 10 s to 12 s');assert.equal(REWIND_MS,30000);
 assert.ok(Math.abs(all[0]-.1)<1e-4);
 assert.equal(r.holding,true);const closing=r.close();assert.equal(r.holding,false);await closing;
 assert.equal(await r.read(passage),null);
 await s.pushAudio(second(),RATE);assert.equal(r.holding,false,'late audio is not remembered');
});
test('live audio goes first: no slice is read while a live block is pending',async()=>{
 const gate=Promise.withResolvers(),e=engine(),s=live(async a=>{if(a.length===1)await gate.promise;}),r=new RecitationRewind({engine:e,session:s});
 await s.pushAudio(second(),RATE);await s.pushAudio(second(),RATE);
 const pending=s.pushAudio(new Float32Array(1),RATE),reading=r.read(passage);
 await new Promise(ok=>setTimeout(ok,40));assert.equal(e.heard.length,0);
 gate.resolve();await pending;assert.ok(await reading);assert.equal(e.heard.length,20);
 await r.close();
});
test('a phone busy for a moment delays the second reading instead of losing it',async()=>{
 let clock=0,cost=700;const e=engine(),s=live(async()=>{clock+=cost;}),r=new RecitationRewind({engine:e,session:s,now:()=>clock});
 for(let i=0;i<3;i++)await s.pushAudio(second(),RATE);
 assert.ok(r.liveLoad>.5);const reading=r.read(passage);
 await new Promise(ok=>setTimeout(ok,120));
 assert.equal(e.sessions.length,0,'no second session while live audio needs the phone');assert.equal(e.heard.length,0);
 cost=50;for(let i=0;i<6;i++)await s.pushAudio(second(),RATE);
 assert.ok(r.liveLoad<=.5);assert.ok(await reading);assert.equal(e.heard.length,20);
 assert.deepEqual([r.done,r.missed],[1,0]);await r.close();
});
test('a phone that keeps struggling never starts the second reading and gives up in bounded time',async()=>{
 let clock=0;const e=engine(),s=live(async()=>{clock+=700;}),r=new RecitationRewind({engine:e,session:s,now:()=>clock});
 for(let i=0;i<3;i++)await s.pushAudio(second(),RATE);
 const reading=r.read(passage);await new Promise(ok=>setTimeout(ok,60));
 clock+=46000;assert.equal(await reading,null);
 assert.equal(e.sessions.length,0);assert.equal(r.heldBytes,RATE*60,'the copy is gone, only the live memory remains');
 assert.deepEqual([r.done,r.missed],[0,1]);assert.equal(await r.close(),true);
});
test('listening can end while a second reading waits for a quieter moment',async()=>{
 let clock=0;const e=engine(),s=live(async()=>{clock+=900;}),r=new RecitationRewind({engine:e,session:s,now:()=>clock});
 for(let i=0;i<3;i++)await s.pushAudio(second(),RATE);
 const reading=r.read(passage);await new Promise(ok=>setTimeout(ok,20));
 const closing=r.close();assert.equal(r.heldBytes,0);assert.equal(await reading,null);assert.equal(await closing,true);assert.equal(e.sessions.length,0);
});
test('stopping interrupts a second reading at the next slice and frees its session',async()=>{
 const e=engine(),s=live(),r=new RecitationRewind({engine:e,session:s});
 for(let i=0;i<3;i++)await s.pushAudio(second(),RATE);
 const first=r.read(passage);while(e.heard.length<3)await new Promise(ok=>setTimeout(ok,0));
 await r.close();assert.equal(await first,null);assert.ok(e.heard.length<20);assert.equal(e.sessions[0].state,'disposed');
});
test('a newer passage replaces the older second reading; engine failures are silent',async()=>{
 const e=engine(),s=live(),r=new RecitationRewind({engine:e,session:s});
 for(let i=0;i<3;i++)await s.pushAudio(second(),RATE);
 const old=r.read(passage),recent=r.read({...passage,fromMs:1000});
 assert.equal(await old,null);assert.ok(await recent);
 e.startMemorization=()=>{throw Error('engine');};assert.equal(await r.read(passage),null);await r.close();
});
test('the capture wipes the memory before anything else and never returns a busy engine',async()=>{
 const slow=Promise.withResolvers(),e=engine({onPush:()=>slow.promise}),kept=[];e.dispose=async()=>{kept.push('disposed');};
 const keeper={async put(){kept.push('kept');},async dispose(){kept.push('disposed');}};
 const c=new RecitationCapture({engineKeeper:keeper,nativeBridge:null,wakeLock:null,cleanupTimeoutMs:60});
 c.engine=e;c.session={state:'active',pushAudio:async()=>[],async end(){this.state='ended';},dispose(){}};
 c.rememberAudio();assert.equal(c.rewind,undefined);c.rememberAudio(RecitationRewind);for(let i=0;i<3;i++)await c.session.pushAudio(second(),RATE);
 const reading=c.rewind.read(passage);while(!e.heard.length)await new Promise(ok=>setTimeout(ok,0));
 const memory=c.rewind,closing=c.close();assert.equal(memory.holding,false);
 await closing;assert.deepEqual(kept,['disposed'],'a slice still running forbids reuse');
 slow.resolve();assert.equal(await reading,null);
});
// r87: a reading that never answers. Time limits are shortened for the tests.
const never=()=>new Promise(()=>{});
const quick={callMs:40,endMs:20};
const spoken=async(s,n=12)=>{for(let i=0;i<n;i++)await s.pushAudio(second(),RATE);};
const until=async ok=>{for(let i=0;i<500&&!ok();i++)await new Promise(r=>setTimeout(r,2));assert.ok(ok());};
test('a blocked reading and 12 more requests keep one copy at most, and only the latest request',async()=>{
 const e=engine({onPush:never}),s=live(),r=new RecitationRewind({engine:e,session:s,callMs:300,endMs:20});await spoken(s);
 const ring=RATE*2*REWIND_MS/1000,ask={...passage,toMs:12000};
 const first=r.read(ask);await until(()=>e.heard.length===1);
 assert.equal(r.heldBytes,ring+12*RATE*2,'the memory and one copy');
 const more=[];for(let i=0;i<12;i++){more.push(r.read({...ask,fromAyah:i+1}));assert.ok(r.heldBytes<=ring+12*RATE*2);}
 // Replaced requests are answered at once and hold no audio at all.
 assert.deepEqual(await Promise.all([first,...more.slice(0,11)]),Array(12).fill(null));
 assert.equal(r.heldBytes,ring,'the replaced copy is wiped while its call is still blocked');
 assert.equal(await more[11],null);assert.equal(e.sessions.length,1,'nothing new starts on an engine that stopped answering');
 assert.equal(await r.read(ask),null);assert.equal(await r.close(),false);assert.equal(r.heldBytes,0);
});
test('the engine only ever holds the slice under way, not the whole copy',async()=>{
 const sizes=[],e=engine(),s=live(),r=new RecitationRewind({engine:e,session:s});await spoken(s,4);
 const start=e.startMemorization;e.startMemorization=(...a)=>{const x=start(...a),push=x.pushAudio;x.pushAudio=async(b,rate)=>{sizes.push(b.buffer.byteLength);return push(b,rate);};return x;};
 assert.ok(await r.read({...passage,toMs:4000}));assert.equal(Math.max(...sizes),RATE/10*4);assert.equal(await r.close(),true);
});
test('cleaning up is bounded when pushAudio, end or both never answer',async()=>{
 for(const hang of ['pushAudio','end','both']){
  const e=engine({onPush:hang==='end'?undefined:never}),s=live(),r=new RecitationRewind({engine:e,session:s,...quick});await spoken(s,3);
  if(hang!=='pushAudio'){const start=e.startMemorization;e.startMemorization=(...a)=>Object.assign(start(...a),{end:never});}
  const t=performance.now(),reading=r.read(passage);
  if(hang==='both'){await until(()=>e.heard.length===1);assert.equal(await r.close(),false);}
  assert.equal(await reading,null,hang);assert.equal(await r.close(),false,hang);
  assert.ok(performance.now()-t<1500);assert.equal(r.heldBytes,0);await until(()=>e.sessions[0].state==='disposed');
 }
});
test('live audio still reaches its session while a second reading is stuck',async()=>{
 const e=engine({onPush:never}),s=live(),r=new RecitationRewind({engine:e,session:s,...quick});await spoken(s,3);
 const reading=r.read(passage);await until(()=>e.heard.length===1);const before=s.calls;
 await spoken(s,5);assert.equal(s.calls,before+5);assert.equal(await reading,null);await r.close();
});
test('the engine is never kept when the second session failed to end or to be disposed',async()=>{
 const {RecitationEngineKeeper}=await import('../recitation-capture.mjs');
 const boom=async()=>{throw Error('end');},crash=()=>{throw Error('dispose');};
 for(const [name,broken,kept] of [['healthy',{},true],['end and dispose',{end:boom,dispose:crash},false],['end',{end:boom},false],['dispose',{dispose:crash},false],
  // Resolved, but still active: the answer alone proves nothing.
  ['still active',{end:async()=>{}},false]]){
  const e=engine(),start=e.startMemorization;let freed=0;e.dispose=async()=>{freed++;};
  e.startMemorization=(...a)=>Object.assign(start(...a),broken);
  const keeper=new RecitationEngineKeeper(),c=new RecitationCapture({engineKeeper:keeper,nativeBridge:null,wakeLock:null,cleanupTimeoutMs:200});
  assert.equal(await c.load(async()=>e),true);
  c.session={state:'active',pushAudio:async()=>[],async end(){this.state='ended';},dispose(){}};
  c.rememberAudio(RecitationRewind);await spoken(c.session,3);
  await c.rewind.read(passage);assert.equal(await c.close(),true,'the live report itself is complete: '+name);
  assert.equal(keeper.holding,kept,name);assert.equal(freed,kept?0:1,name);
  assert.equal(keeper.take(),kept?e:null,name);await keeper.release();
 }
});
test('a second session is asked to end only once, even when end never answers, fails or changes nothing',async()=>{
 for(const [name,end] of [['hangs',never],['fails',async()=>{throw Error('end');}],['stays active',async()=>{}],['ends',null]]){
  for(const stopped of [false,true]){
   // Stopped midway: the first block is held until close() has been called.
   const gate=Promise.withResolvers(),e=engine({onPush:stopped?()=>gate.promise:undefined}),s=live();
   const r=new RecitationRewind({engine:e,session:s,callMs:300,endMs:20}),start=e.startMemorization;let ends=0;await spoken(s,3);
   e.startMemorization=(...a)=>{const x=start(...a),own=x.end;x.end=()=>{ends++;return end?end():own.call(x);};return x;};
   const reading=r.read(passage);
   if(stopped){await until(()=>e.heard.length===1);const closing=r.close();gate.resolve();await closing;assert.equal(e.heard.length,1);}
   await reading;await r.close();await new Promise(ok=>setTimeout(ok,50));
   assert.equal(ends,1,name+(stopped?', stopped midway':''));assert.equal(e.sessions[0].state,'disposed',name);
  }
 }
});
test('events are returned only when the second session is known to be closed',async()=>{
 const crash=()=>{throw Error('dispose');},active=async function(){this.emit?.({type:'position'});};
 for(const [name,broken] of [['still active after end',{end:active}],['dispose fails',{dispose:crash}],['both',{end:active,dispose:crash}],
  ['dispose rejects',{dispose:async()=>{throw Error('dispose');}}],['dispose never answers',{dispose:never}]]){
  const e=engine(),s=live(),r=new RecitationRewind({engine:e,session:s,...quick}),start=e.startMemorization;await spoken(s,3);
  e.startMemorization=(...a)=>Object.assign(start(...a),broken);
  assert.equal(await r.read(passage),null,name);assert.equal(e.heard.length,20,'the whole passage had been read');
  assert.equal(await r.read(passage),null);assert.equal(e.sessions.length,1,'no other reading on that engine');assert.equal(await r.close(),false,name);
 }
 const e=engine(),s=live(),r=new RecitationRewind({engine:e,session:s});await spoken(s,3);
 assert.deepEqual(await r.read(passage),[{type:'position',n:20}]);assert.ok(await r.read(passage),'a healthy engine may read again');assert.equal(await r.close(),true);
});

// Every 16-bit copy made by the module, to look at the real memory afterwards.
async function watched(run){
 const Real=globalThis.Int16Array,made=[];
 globalThis.Int16Array=class extends Real{static get [Symbol.species](){return Real;}constructor(...a){super(...a);made.push(this);}};
 try{return await run(made);}finally{globalThis.Int16Array=Real;}
}
const silent=a=>a.every(v=>v===0);
test('the 45 second limit is exact, also when live audio never lets go',async()=>{
 for(const blocked of ['load','live','input']){
  let clock=0,waiting=false;const gate=Promise.withResolvers(),e=engine();
  const s=live(async a=>{clock+=blocked==='load'?700:10;if(a.length===1)await gate.promise;}),r=new RecitationRewind({engine:e,session:s,now:()=>clock,waiting:()=>waiting});
  for(let i=0;i<3;i++)await s.pushAudio(second(),RATE);
  const held=blocked==='live'?s.pushAudio(new Float32Array(1),RATE):null;waiting=blocked==='input';
  let settled=false;const reading=r.read(passage).then(v=>{settled=true;return v;});
  clock+=45000;await new Promise(ok=>setTimeout(ok,130));assert.equal(settled,false,blocked+': still allowed at 45 s');
  clock+=1;assert.equal(await reading,null);assert.equal(e.sessions.length,0);assert.equal(r.missed,1);
  gate.resolve();await held;assert.equal(await r.close(),true);
 }
});
test('a reading under way stops at 45 seconds and frees its session',async()=>{
 let clock=0;const e=engine({onPush:async()=>{clock+=10000;}}),s=live(),r=new RecitationRewind({engine:e,session:s,now:()=>clock});
 for(let i=0;i<3;i++)await s.pushAudio(second(),RATE);
 assert.equal(await r.read(passage),null);assert.equal(e.heard.length,5,'no slice after the limit');
 assert.equal(e.sessions[0].state,'disposed');assert.equal(await r.close(),true);
});
test('each copy of the audio is zeroed: after a reading, at the limit, when replaced and when listening ends',async()=>{
 await watched(async made=>{
  let clock=0;const e=engine(),s=live(async()=>{clock+=10;}),r=new RecitationRewind({engine:e,session:s,now:()=>clock});
  for(let i=0;i<3;i++)await s.pushAudio(second(),RATE);
  const memory=made[0];assert.equal(made.length,1);assert.equal(silent(memory),false);
  assert.ok(await r.read(passage));assert.equal(made.length,2);assert.ok(silent(made[1]),'completed');
  const late=r.read(passage);assert.equal(silent(made[2]),false);clock+=45001;assert.equal(await late,null);assert.ok(silent(made[2]),'limit');
  const old=r.read(passage),next=r.read({...passage,fromMs:500});assert.ok(silent(made[3]),'replaced, at once');
  assert.equal(await old,null);assert.ok(await next);assert.ok(silent(made[4]));
  const last=r.read(passage);assert.equal(silent(made[5]),false);
  const closing=r.close();assert.ok(silent(made[5])&&silent(memory),'listening ends: wiped in the same instant');
  assert.equal(await last,null);await closing;assert.equal(r.heldBytes,0);assert.ok(made.every(silent));
 });
});
test('each small block given to the engine is intact during the call and zeroed afterwards, even if the call never ends',async()=>{
 for(const hung of [false,true]){
  const blocks=[],e=engine(),begin=e.startMemorization;
  e.startMemorization=(...a)=>{const s=begin(...a);s.pushAudio=async b=>{assert.ok(b.every(v=>v>.2));blocks.push(b);if(hung)await new Promise(()=>{});return [];};return s;};
  const s=live(),r=new RecitationRewind({engine:e,session:s,callMs:30,endMs:30});
  for(let i=0;i<3;i++)await s.pushAudio(second(),RATE);
  const result=await r.read(passage);assert.equal(result===null,hung);
  assert.equal(blocks.length,hung?1:20);assert.ok(blocks.every(silent));
  assert.equal(r.heldBytes,RATE*REWIND_MS/1000*2,'only the live memory is left');
  assert.equal(await r.close(),!hung);assert.equal(r.heldBytes,0);
 }
});
