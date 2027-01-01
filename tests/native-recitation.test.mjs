import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeNativePcm,startNativeRecitation,EarlyNativeAudio,EARLY_AUDIO_MS} from '../native-recitation.mjs';
import {RecitationCapture} from '../recitation-capture.mjs';

const pcm=Buffer.from([0,128,255,255,0,0,1,0,255,127]).toString('base64');
function fixture({startError,holdStart=false,ignoreStop=false,stopError=false}={}){
 const ops=[],frames=[];let stopped=false,unexpectedEnd=false,reads=0,sendStart;
 const bridge={onmessage:null,postMessage(raw){
  const req=JSON.parse(raw);ops.push(req.type);
  const send=(data)=>queueMicrotask(()=>this.onmessage?.({data:JSON.stringify({id:req.id,session:req.session,ok:true,...data})}));
  if(req.type==='start'){const open=()=>send(startError?{ok:false,error:startError}:{rate:16000});if(holdStart)sendStart=open;else open();}
  if(req.type==='read')send({pcm:reads++===0?pcm:'',done:stopped||unexpectedEnd});
  if(req.type==='stop'||req.type==='cancel'){stopped=true;if(!ignoreStop)send(req.type==='stop'&&stopError?{ok:false,error:'inactive'}:{});}
 }};
 const received=Promise.withResolvers();
 const session={async pushAudio(samples,rate){frames.push({samples:[...samples],rate});received.resolve();},async end(){},dispose(){}};
 return {bridge,ops,frames,session,received:received.promise,releaseStart:()=>sendStart?.(),endUnexpectedly:()=>{unexpectedEnd=true;}};
}
test('native PCM conversion preserves signed little-endian samples',()=>{
 assert.deepEqual([...decodeNativePcm(pcm)],[-1,-1/32768,0,1/32768,32767/32768]);
 assert.throws(()=>decodeNativePcm('AAAA'));assert.throws(()=>decodeNativePcm('A'.repeat(4401)));
});
test('native capture feeds PCM in order and stops without a browser microphone',async()=>{
 const f=fixture(),capture=new RecitationCapture({nativeBridge:f.bridge});capture.session=f.session;
 capture.primeAudio(class{constructor(){assert.fail('native must not open browser context');}});
 assert.equal(await capture.listen(assert.fail,{getUserMedia:assert.fail},class{}),true);
 await f.received;assert.equal(f.frames[0].rate,16000);assert.deepEqual(f.frames[0].samples,[-1,-1/32768,0,1/32768,32767/32768]);
 assert.equal(await capture.close(),true);assert.ok(f.ops.includes('stop'));assert.ok(f.ops.includes('cancel'));assert.equal(f.bridge.onmessage,null);
});
test('native permission and busy errors never fall back to browser capture',async()=>{
 for(const [code,key] of [['permission','nativeMicPermission'],['busy','nativeMicBusy'],['denied','micDenied']]){
  const f=fixture({startError:code});const capture=new RecitationCapture({nativeBridge:f.bridge});capture.session=f.session;
  await assert.rejects(capture.listen(assert.fail,{getUserMedia:assert.fail},class{}));
  assert.equal(capture.failureKey,key);assert.deepEqual(f.ops,['start','cancel']);assert.equal(f.bridge.onmessage,null);await capture.close();
 }
});
test('cancelled delayed native start cannot send any audio to Tilawa',async()=>{
 const f=fixture({holdStart:true});const ctl=new AbortController();const opening=startNativeRecitation({bridge:f.bridge,session:f.session,signal:ctl.signal});
 ctl.abort();f.releaseStart();await assert.rejects(opening);assert.deepEqual(f.ops,['start','cancel']);assert.equal(f.frames.length,0);assert.equal(f.bridge.onmessage,null);
});
test('hung inference releases the native recorder and bridge in bounded time',async()=>{
 const f=fixture();f.session.pushAudio=()=>new Promise(()=>{});const mic=await startNativeRecitation({bridge:f.bridge,session:f.session,timeoutMs:1000,drainTimeoutMs:100});
 await new Promise(r=>setTimeout(r,20));await assert.rejects(mic.stop(),e=>e.nativeCode==='drain-timeout');
 assert.ok(f.ops.includes('stop'));assert.ok(f.ops.includes('cancel'));assert.equal(f.bridge.onmessage,null);
});

test('unsolicited native EOF emits a single interruption and does not report successful flush',async()=>{
 const f=fixture(),interruption=Promise.withResolvers();let calls=0;
 const mic=await startNativeRecitation({bridge:f.bridge,session:f.session,onError:e=>{calls++;interruption.resolve(e);},pollMs:1});
 try{
  await f.received;f.endUnexpectedly();
  const error=await Promise.race([interruption.promise,new Promise((_,reject)=>{const t=setTimeout(()=>reject(Error('missing interruption')),500);t.unref();})]);
  assert.equal(error.nativeCode,'inactive');
  await assert.rejects(mic.stop(),e=>e.nativeCode==='inactive');
  assert.equal(calls,1);assert.equal(f.ops.filter(op=>op==='start').length,1);
  assert.ok(f.ops.includes('cancel'));assert.equal(f.bridge.onmessage,null);
 }finally{if(f.bridge.onmessage)await mic.stop().catch(()=>{});}
});
test('failed native stop acknowledgement is not counted as a successful cleanup',async()=>{
 const f=fixture({stopError:true}),capture=new RecitationCapture({nativeBridge:f.bridge});capture.session=f.session;
 assert.equal(await capture.listen(assert.fail,{getUserMedia:assert.fail},class{}),true);
 await f.received;
 assert.equal(await capture.close(),false);
 assert.ok(f.ops.includes('stop'));assert.ok(f.ops.includes('cancel'));assert.equal(f.bridge.onmessage,null);
});

test('native stop immediately stops capture and permits a bounded slow inference drain beyond 1300ms',async()=>{
 const f=fixture(),entered=Promise.withResolvers(),pending=Promise.withResolvers();
 f.session.pushAudio=()=>{entered.resolve();return pending.promise;};
 const mic=await startNativeRecitation({bridge:f.bridge,session:f.session});
 await entered.promise;
 const stopped=mic.stop();assert.ok(f.ops.includes('stop'));
 const timer=setTimeout(()=>pending.resolve([]),1450);
 try{await stopped;}finally{clearTimeout(timer);pending.resolve([]);}
 assert.equal(f.bridge.onmessage,null);
});

test('native saturation is reported as an incomplete session rather than a microphone permission error',async()=>{
 const f=fixture(),noticed=Promise.withResolvers();
 const send=f.bridge.postMessage.bind(f.bridge);let reads=0;
 f.bridge.postMessage=raw=>{
  const req=JSON.parse(raw);
  if(req.type==='read'&&++reads===2){
   queueMicrotask(()=>f.bridge.onmessage?.({data:JSON.stringify({id:req.id,session:req.session,ok:false,error:'overrun'})}));
  }else send(raw);
 };
 const capture=new RecitationCapture({nativeBridge:f.bridge});capture.session=f.session;
 await capture.listen(key=>noticed.resolve(key),{getUserMedia:assert.fail},class{});
 assert.equal(await noticed.promise,'micTooSlow');
 assert.equal(await capture.close(),false);
 assert.equal(f.bridge.onmessage,null);
 assert.ok(f.ops.includes('stop'));
});

test('native bridge prefetches at most one frame while inference is busy',async()=>{
 const f=fixture(),entered=Promise.withResolvers(),pending=Promise.withResolvers();let pushes=0;
 f.session.pushAudio=()=>{pushes++;entered.resolve();return pending.promise;};
 const mic=await startNativeRecitation({bridge:f.bridge,session:f.session});
 try{
  await entered.promise;
  assert.equal(f.ops.filter(op=>op==='read').length,2);
  await Promise.resolve();await Promise.resolve();
  assert.equal(f.ops.filter(op=>op==='read').length,2);assert.equal(pushes,1);
 }finally{pending.resolve([]);await mic.stop();}
});

test('cancelled native startup settles even when Android never acknowledges the abandoned start',async()=>{
 for(const ignoreStop of [false,true]){
  const f=fixture({holdStart:true,ignoreStop}),ctl=new AbortController();
  const opening=startNativeRecitation({bridge:f.bridge,session:f.session,signal:ctl.signal,timeoutMs:1000});
  const outcome=opening.then(()=>({opened:true}),error=>({code:error.nativeCode}));
  let timer;
  try{
   ctl.abort();
   const result=await Promise.race([outcome,new Promise(resolve=>{timer=setTimeout(()=>resolve({timedOut:true}),120);})]);
   assert.deepEqual(result,{code:'inactive'},'explicit cancellation must not wait for missing acknowledgements');
   assert.deepEqual(f.ops,['start','cancel']);
   assert.equal(f.bridge.onmessage,null);
   f.releaseStart();await Promise.resolve();
   assert.equal(f.frames.length,0);
  }finally{clearTimeout(timer);f.releaseStart();await outcome;}
 }
});

test('a late callback from a cancelled native startup cannot affect the next attempt',async()=>{
 const f=fixture({holdStart:true}),first=new AbortController();
 const abandoned=startNativeRecitation({bridge:f.bridge,session:f.session,signal:first.signal,timeoutMs:1000});
 const abandonedResult=abandoned.catch(e=>e.nativeCode);
 const lateStart=f.releaseStart;
 first.abort();
 assert.equal(await abandonedResult,'inactive');
 const next=fixture();
 // Reuse the Android message listener while keeping the first stale token.
 const stale=f.bridge.onmessage;
 f.bridge.postMessage=next.bridge.postMessage;
 const second=startNativeRecitation({bridge:f.bridge,session:next.session,timeoutMs:1000});
 lateStart();
 const mic=await second;
 try{
  await next.received;
  assert.equal(next.frames.length,1);
  assert.equal(f.frames.length,0);
  assert.notEqual(f.bridge.onmessage,stale);
 }finally{await mic.stop();}
 assert.equal(f.bridge.onmessage,null);
});

function releasingFixture(releases,{finalError}={}){
 const f=fixture({startError:finalError}),send=f.bridge.postMessage.bind(f.bridge),firstRelease=Promise.withResolvers();
 const requests=[];
 f.bridge.postMessage=raw=>{
  const req=JSON.parse(raw);
  if(req.type==='start'){
   requests.push(req);
   if(requests.length<=releases){
    f.ops.push('start');
    queueMicrotask(()=>{
     f.bridge.onmessage?.({data:JSON.stringify({id:req.id,session:req.session,ok:false,error:'releasing'})});
     firstRelease.resolve();
    });
    return;
   }
  }
  send(raw);
 };
 return {...f,requests,firstRelease:firstRelease.promise};
}

test('a previous Android recorder finishing release is retried on the same explicit start',async()=>{
 const f=releasingFixture(2);
 const mic=await startNativeRecitation({bridge:f.bridge,session:f.session,timeoutMs:1000});
 try{
  await f.received;
  assert.equal(f.requests.length,3);
  assert.equal(new Set(f.requests.map(r=>r.session)).size,1,'same capture owner');
  assert.equal(new Set(f.requests.map(r=>r.id)).size,3,'each RPC has its own id');
  assert.equal(f.frames.length,1);
 }finally{await mic.stop();}
 assert.equal(f.bridge.onmessage,null);
});

test('a recorder that never releases stops retrying and reports a native busy input',async()=>{
 const f=releasingFixture(10),capture=new RecitationCapture({nativeBridge:f.bridge});capture.session=f.session;
 await assert.rejects(capture.listen(assert.fail,{getUserMedia:assert.fail},class{}),e=>e.nativeCode==='busy');
 assert.equal(capture.failureKey,'nativeMicBusy');
 assert.equal(f.requests.length,3);
 assert.equal(f.frames.length,0);
 assert.equal(f.bridge.onmessage,null);
 await capture.close();
});

test('cancellation during the release retry delay never reopens the microphone',async()=>{
 const f=releasingFixture(2),ctl=new AbortController();
 const opening=startNativeRecitation({bridge:f.bridge,session:f.session,signal:ctl.signal,timeoutMs:1000});
 const outcome=opening.catch(e=>e.nativeCode);
 await f.firstRelease;
 await new Promise(setImmediate); // release reply has reached the retry delay
 ctl.abort();
 assert.equal(await outcome,'inactive');
 await new Promise(resolve=>setTimeout(resolve,250));
 assert.equal(f.requests.length,1);
 assert.equal(f.frames.length,0);
 assert.equal(f.bridge.onmessage,null);
});

test('a genuine busy input or permission refusal after releasing is never retried again',async()=>{
 for(const error of ['busy','permission','denied']){
  const f=releasingFixture(1,{finalError:error});
  await assert.rejects(startNativeRecitation({bridge:f.bridge,session:f.session,timeoutMs:1000}),e=>e.nativeCode===error);
  assert.equal(f.requests.length,2);
  assert.equal(f.frames.length,0);
  assert.equal(f.bridge.onmessage,null);
 }
});

test('a hung native inference interrupts on its own without waiting for the user to stop',async()=>{
 const f=fixture(),pending=Promise.withResolvers(),noticed=Promise.withResolvers();let notices=0;
 f.session.pushAudio=()=>pending.promise;
 const mic=await startNativeRecitation({bridge:f.bridge,session:f.session,timeoutMs:1000,inferenceTimeoutMs:30,onError:error=>{notices++;noticed.resolve(error);}});
 let timer;
 try{
  const result=await Promise.race([noticed.promise,new Promise(resolve=>{timer=setTimeout(()=>resolve({nativeCode:'missing'}),200);})]);
  assert.equal(result.nativeCode,'inference-timeout','hung inference must not leave the UI listening indefinitely');
  assert.ok(f.ops.includes('stop'),'the native recorder must receive stop immediately after failure');
  await assert.rejects(mic.stop(),e=>e.nativeCode==='inference-timeout');
  assert.equal(f.bridge.onmessage,null);
  pending.reject(Error('late inference failure'));
  await Promise.resolve();
  assert.equal(notices,1);
 }finally{clearTimeout(timer);pending.resolve([]);if(f.bridge.onmessage)await mic.stop().catch(()=>{});}
});

test('a successfully analysed frame does not cause a delayed interruption',async()=>{
 const f=fixture();let notices=0;
 const mic=await startNativeRecitation({bridge:f.bridge,session:f.session,inferenceTimeoutMs:30,onError:()=>notices++});
 try{
  await f.received;
  await new Promise(resolve=>setTimeout(resolve,80));
  assert.equal(notices,0);
  assert.equal(f.ops.includes('stop'),false);
 }finally{await mic.stop();}
});

test('native inference deadline is reported as a partial mic-too-slow session, never a permission error',async()=>{
 const f=fixture(),noticed=Promise.withResolvers();
 const send=f.bridge.postMessage.bind(f.bridge);let reads=0;
 f.bridge.postMessage=raw=>{
  const req=JSON.parse(raw);
  if(req.type==='read'&&++reads===2)queueMicrotask(()=>f.bridge.onmessage?.({data:JSON.stringify({id:req.id,session:req.session,ok:false,error:'inference-timeout'})}));
  else send(raw);
 };
 const capture=new RecitationCapture({nativeBridge:f.bridge});capture.session=f.session;
 await capture.listen(key=>noticed.resolve(key),{getUserMedia:assert.fail},class{});
 assert.equal(await noticed.promise,'micTooSlow');
 assert.equal(await capture.close(),false);
 assert.equal(f.bridge.onmessage,null);
 assert.ok(f.ops.includes('stop'));
});

// Opening the microphone before the engine is ready.
const frame=value=>Buffer.from(new Uint8Array(new Int16Array(1600).fill(value).buffer)).toString('base64');
function talking({room=false}={}){
 const ops=[],asked=[];let quiet=false,n=0,stopped=false,failNext=null;
 const bridge={onmessage:null,postMessage(raw){const req=JSON.parse(raw);ops.push(req.type);
  const send=data=>setTimeout(()=>bridge.onmessage?.({data:JSON.stringify({id:req.id,session:req.session,ok:true,...data})}),0);
  if(req.type==='start'){asked.push(req.early===true);stopped=false;send({rate:16000,...(room?{early:req.early===true}:{})});}
  if(req.type==='read'){if(failNext){const error=failNext;failNext=null;send({ok:false,error});}else send(stopped?{pcm:'',done:true}:quiet?{pcm:'',done:false}:{pcm:frame(++n),done:false});}
  if(['stop','cancel'].includes(req.type)){stopped=true;send({});}
  if(req.type==='live')send({});
 }};
 return {bridge,ops,asked,said:()=>n,pause:()=>{quiet=true;},fail:error=>{failNext=error;}};
}
const until=async ok=>{for(let i=0;i<2000&&!ok();i++)await new Promise(r=>setTimeout(r,1));assert.ok(ok());};
const listener=(task=async()=>{})=>{const heard=[];return {heard,state:'active',async pushAudio(a,rate){assert.equal(rate,16000);heard.push(Math.round(a[0]*32768));await task();},async end(){this.state='ended';},dispose(){}};};
test('words said while the engine loads reach it complete and in order, with a single microphone',async()=>{
 const t=talking(),c=new RecitationCapture({nativeBridge:t.bridge}),s=listener();
 assert.equal(await c.listenEarly(assert.fail),true);await until(()=>t.said()>12);
 c.session=s;assert.equal(await c.listen(assert.fail,{getUserMedia:assert.fail},class{}),true);
 await until(()=>s.heard.length>25);assert.equal(await c.close(),true);
 assert.deepEqual(s.heard,s.heard.map((_,i)=>i+1),'nothing lost, repeated or reordered');assert.ok(s.heard.length>=t.said()-1);
 assert.equal(t.ops.filter(x=>x==='start').length,1);
});
test('stopping before the engine is ready wipes the waiting audio and frees the microphone',async()=>{
 const t=talking(),c=new RecitationCapture({nativeBridge:t.bridge});
 await c.listenEarly(assert.fail);await until(()=>c.early.pendingMs>300);
 const early=c.early,closing=c.close();assert.equal(early.pendingMs,0);assert.equal(early.pending,false);
 await closing;assert.ok(t.ops.includes('stop'));assert.equal(t.bridge.onmessage,null);
 await assert.rejects(early.pushAudio(new Float32Array(1600),16000));
});
test('21 seconds said before the engine is ready all reach it, in order',async()=>{
 const e=new EarlyNativeAudio(),heard=[];
 for(let i=0;i<21;i++)await e.pushAudio(new Float32Array(16000).fill(i+1),16000);
 e.attach({async pushAudio(a){heard.push(a[0]);}});assert.equal(await e.settled(),true);
 assert.deepEqual(heard,Array.from({length:21},(_,i)=>i+1));assert.equal(e.pendingMs,0);
});
test('waiting audio is bounded and never dropped in silence, before the engine or while catching up',async()=>{
 const e=new EarlyNativeAudio(),first=new Float32Array(16000).fill(1);void e.pushAudio(first,16000);
 for(let i=1;i<EARLY_AUDIO_MS/1000;i++)await e.pushAudio(new Float32Array(16000),16000);
 assert.ok(first.every(x=>x===1));
 await assert.rejects(e.pushAudio(new Float32Array(160),16000),{nativeCode:'start-lost'});
 assert.ok(first.every(x=>x===0));assert.equal(e.pendingMs,0);assert.equal(await e.settled(),false);
 await assert.rejects(e.pushAudio(new Float32Array(160),16000),{nativeCode:'start-lost'},'it does not start again halfway');
 e.attach({pushAudio:assert.fail});assert.equal(await e.settled(),false);
 const late=new EarlyNativeAudio(),gate=Promise.withResolvers();for(let i=0;i<30;i++)await late.pushAudio(new Float32Array(16000),16000);
 late.attach({pushAudio:()=>gate.promise});
 let failure;for(let i=0;i<20&&!failure;i++)await late.pushAudio(new Float32Array(16000),16000).catch(x=>{failure=x.nativeCode;});
 assert.equal(failure,'overrun');assert.equal(late.pendingMs,0);gate.resolve();assert.equal(await late.settled(),false);
 const errors=[],hung=new EarlyNativeAudio();await hung.pushAudio(new Float32Array(1600),16000);
 hung.attach({pushAudio:()=>new Promise(()=>{})},{onError:x=>errors.push(x.nativeCode),inferenceTimeoutMs:20});
 assert.equal(await hung.settled(),false);assert.deepEqual(errors,['inference-timeout']);
});
test('stopping while words still wait for the engine is never reported as a complete session',async()=>{
 const t=talking(),c=new RecitationCapture({nativeBridge:t.bridge});
 await c.listenEarly(assert.fail);await until(()=>c.early.pendingMs>300);assert.equal(await c.close(),false);
 // Same when the session exists but has not been given to the microphone yet.
 const u=talking(),d=new RecitationCapture({nativeBridge:u.bridge});await d.listenEarly(assert.fail);await until(()=>d.early.pendingMs>300);
 d.session=listener();assert.equal(await d.close(),false);assert.equal(d.session.heard.length,0);
});
test('the bridge is asked for more room only while the engine loads, then goes back to its usual limit',async()=>{
 const t=talking({room:true}),c=new RecitationCapture({nativeBridge:t.bridge}),s=listener();
 await c.listenEarly(assert.fail);assert.deepEqual(t.asked,[true]);await until(()=>t.said()>5);assert.ok(!t.ops.includes('live'));
 c.session=s;await c.listen(assert.fail,{getUserMedia:assert.fail},class{});
 await until(()=>s.heard.length>45);t.pause();await until(()=>t.ops.includes('live'));
 assert.equal(await c.close(),true);assert.equal(t.ops.filter(x=>x==='live').length,1);
 const plain=talking({room:true}),d=new RecitationCapture({nativeBridge:plain.bridge});d.session=listener();
 await d.listen(assert.fail,{getUserMedia:assert.fail},class{});assert.deepEqual(plain.asked,[false]);await d.close();
});
test('early opening keeps the permission errors and is reserved to the native microphone',async()=>{
 const f=fixture({startError:'permission'}),c=new RecitationCapture({nativeBridge:f.bridge});
 await assert.rejects(c.listenEarly(assert.fail));assert.equal(c.failureKey,'nativeMicPermission');await c.close();
 assert.equal(await new RecitationCapture({nativeBridge:null}).listenEarly(assert.fail),false);
});
// Last: it changes what this page (this test file) does next.
test('a start that could not be heard ends the session with its own message; the next attempt loads the engine first',async()=>{
 const slow=async()=>import('../recitation-capture.mjs?slow='+Math.random());
 for(const ready of [false,true]){
  const {RecitationCapture:Capture}=await slow(),t=talking(),c=new Capture({nativeBridge:t.bridge}),told=Promise.withResolvers();
  assert.equal(c.canListenEarly(),true);await c.listenEarly(told.resolve);await until(()=>t.said()>2);
  if(ready){c.session=listener();c.early.attach(c.session);}
  t.fail('overrun');assert.equal(await told.promise,'startLost');assert.equal(await c.close(),false);
  assert.equal(c.failureKey,'startLost');assert.equal(c.engineReusable(true),false);
  assert.equal(t.ops.filter(x=>x==='start').length,1);assert.equal(t.bridge.onmessage,null);
  assert.equal(new Capture({nativeBridge:t.bridge}).canListenEarly(),false);
 }
 const {startLostText}=await slow(),all=['fr','en','tr','de','ar'].map(startLostText);
 assert.equal(new Set(all).size,5);assert.equal(startLostText('constructor'),all[0]);
});

// Leaving the app may stop the page right after its last event handler: the
// order to release the recorder must already have been sent by then.
test('closing while the engine or the book loads releases the recorder in the same instant',async()=>{
 const open=fixture(),capture=new RecitationCapture({nativeBridge:open.bridge});
 assert.equal(await capture.listenEarly(assert.fail),true);
 assert.equal(open.ops.some(op=>op==='stop'||op==='cancel'),false);
 const closing=capture.close();
 assert.ok(open.ops.includes('stop'),'sent synchronously, before any other task');
 await closing;assert.ok(open.ops.includes('cancel'));assert.equal(open.bridge.onmessage,null);
 const reads=open.ops.filter(op=>op==='read').length;await new Promise(r=>setTimeout(r,80));
 assert.equal(open.ops.filter(op=>op==='read').length,reads,'nothing is read any more');
});
test('closing before Android has answered cancels the recorder; a late answer cannot revive it',async()=>{
 const f=fixture({holdStart:true}),capture=new RecitationCapture({nativeBridge:f.bridge}),opening=capture.listenEarly(assert.fail);
 opening.catch(()=>{});
 const closing=capture.close();assert.deepEqual(f.ops,['start','cancel']);
 await closing;f.releaseStart();await assert.rejects(opening);await new Promise(r=>setTimeout(r,40));
 assert.deepEqual(f.ops,['start','cancel']);assert.equal(f.bridge.onmessage,null);assert.equal(f.frames.length,0);assert.equal(capture.mic,undefined);
});
