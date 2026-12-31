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
test('a phone that already struggles with live audio gives up the second reading',async()=>{
 let clock=0;const e=engine(),s=live(async()=>{clock+=700;}),r=new RecitationRewind({engine:e,session:s,now:()=>clock});
 for(let i=0;i<3;i++)await s.pushAudio(second(),RATE);
 assert.ok(r.liveLoad>.5);assert.equal(await r.read(passage),null);assert.equal(e.heard.length,0);
 assert.ok(e.sessions.every(x=>x.state==='disposed'));await r.close();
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
