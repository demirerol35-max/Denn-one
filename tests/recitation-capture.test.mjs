import test from 'node:test';
import assert from 'node:assert/strict';
import {RecitationCapture,RecitationEngineKeeper,ENGINE_IDLE_MS,micTooSlowText} from '../recitation-capture.mjs';

function fixture() {
  const calls = [];
  const track = Object.assign(new EventTarget(), {
    readyState:'live', stop(){ this.readyState='ended';calls.push('stop track'); }
  });
  const stream = {getAudioTracks:()=>[track], getTracks:()=>[track]};
  class Context {
    async close(){this.state='closed';calls.push('close context');}
  }
  const devices = {async getUserMedia(){return stream;}};
  const capture = new RecitationCapture();
  capture.engine = {
    async listen(session, {prepared}) {
      assert.equal(await prepared.stream,stream);
      return {async stop(){calls.push('stop mic');await session.end();}};
    },
    async dispose(){calls.push('dispose engine');}
  };
  capture.session = {
    async end(){this.state='ended';calls.push('end session');},
    dispose(){calls.push('dispose session');}
  };
  return {capture,devices,Context,calls,track,stream};
}

test('stop drains final events once and closes input even on duplicate interruptions',async()=>{
  const {capture,devices,Context,calls,track}=fixture();
  await capture.listen(()=>capture.close(),devices,Context);
  track.dispatchEvent(new Event('ended'));
  assert.equal(capture.close(),capture.close());
  assert.equal(await capture.close(),true);
  assert.deepEqual(calls,['stop mic','end session','stop track','close context','dispose session','dispose engine']);
});

test('a late permission grant only stops the newly returned stream',async()=>{
  const {capture,Context,calls,stream}=fixture();
  const permission=Promise.withResolvers();
  const listening=capture.listen(assert.fail,{getUserMedia:()=>permission.promise},Context);
  await capture.close();
  permission.resolve(stream);
  assert.equal(await listening,false);
  assert.deepEqual(calls,['end session','dispose session','dispose engine','stop track']);
});

test('a delayed model receives cancellation and cannot acquire a microphone',async()=>{
  const capture=new RecitationCapture(),pending=Promise.withResolvers();
  let disposed=0;
  const loading=capture.load(signal=>{assert.equal(signal,capture.signal);return pending.promise;});
  await capture.close();
  assert.ok(capture.signal.aborted);
  pending.resolve({async dispose(){disposed++;}});
  assert.equal(await loading,false);
  assert.equal(disposed,1);
  assert.equal(capture.engine,undefined);
});

test('a late listen handle is released without touching another attempt',async()=>{
  const {capture,devices,Context,calls}=fixture();
  const pending=Promise.withResolvers(),entered=Promise.withResolvers();
  capture.engine.listen=()=>{entered.resolve();return pending.promise};
  const opening=capture.listen(assert.fail,devices,Context);
  await entered.promise;
  await capture.close();
  assert.equal(calls[0],'stop track');
  pending.resolve({async stop(){calls.push('late stop')}});
  assert.equal(await opening,false);
  assert.equal(calls.at(-1),'late stop');
});

test('a failed audio setup or drain still releases the microphone',async()=>{
  for(const phase of ['setup','stop']){
    const {capture,devices,Context,calls}=fixture();
    capture.engine.listen=async()=>{if(phase==='setup')throw Error('setup');return {stop(){throw Error('stop')}}};
    const opening=capture.listen(assert.fail,devices,Context);
    if(phase==='setup')await assert.rejects(opening,/setup/);
    else await opening;
    assert.equal(await capture.close(),phase==='setup');
    assert.equal(calls.filter(v=>v==='stop track').length,1);
    assert.equal(calls.at(-1),'dispose engine');
  }
});

test('hung stop cannot retain the microphone or prevent an interrupted result',async()=>{
  const {capture,devices,Context,calls,track}=fixture();
  capture.cleanupTimeoutMs=15;
  const late=Promise.withResolvers();
  capture.engine.listen=async()=>({stop:()=>late.promise});
  await capture.listen(assert.fail,devices,Context);
  assert.equal(await capture.close(),false);
  assert.equal(track.readyState,'ended');
  assert.equal(calls.filter(v=>v==='stop track').length,1);
  assert.ok(calls.includes('dispose engine'));
  late.reject(Error('late failure'));
  await Promise.resolve();
});
test('hung session end and engine disposal do not block release',async()=>{
  const {capture,devices,Context,track}=fixture();
  capture.cleanupTimeoutMs=15;
  capture.engine.listen=async()=>({async stop(){}});
  capture.session.end=()=>new Promise(()=>{});
  capture.engine.dispose=()=>new Promise(()=>{});
  await capture.listen(assert.fail,devices,Context);
  assert.equal(await capture.close(),false);
  assert.equal(track.readyState,'ended');
  assert.equal(capture.context,null);
});
test('a throwing audio context and one broken track do not block other tracks',async()=>{
  const capture=new RecitationCapture();
  let stopped=0;
  capture.stream={getTracks:()=>[{readyState:'live',stop(){throw Error('track');}},{readyState:'live',stop(){stopped++;}}]};
  capture.context={state:'running',close(){throw Error('context');}};
  assert.equal(await capture.close(),true);
  assert.equal(stopped,1);
  assert.equal(capture.context,null);
  assert.equal(capture.stream,null);
});

test('closed capture cannot request permission or load a new model',async()=>{
 const capture=new RecitationCapture();
 await capture.close();
 assert.equal(await capture.load(assert.fail),false);
 assert.equal(await capture.listen(assert.fail,{getUserMedia:assert.fail},class {}),false);
});
test('late permission releases remaining tracks even when one track throws',async()=>{
 const capture=new RecitationCapture(),pending=Promise.withResolvers();
 let stopped=0;
 const opening=capture.listen(assert.fail,{getUserMedia:()=>pending.promise},class {});
 await capture.close();
 pending.resolve({getTracks:()=>[{readyState:'live',stop(){throw Error('track')}},{readyState:'live',stop(){stopped++}}]});
 assert.equal(await opening,false);
 assert.equal(stopped,1);
});
test('late model disposal is bounded even when the SDK never settles',async()=>{
 const capture=new RecitationCapture({cleanupTimeoutMs:15}),pending=Promise.withResolvers();
 let disposed=0;
 const opening=capture.load(()=>pending.promise);
 await capture.close();
 pending.resolve({dispose(){disposed++;return new Promise(()=>{})}});
 assert.equal(await opening,false);
 assert.equal(disposed,1);
 assert.equal(capture.engine,undefined);
});
test('late microphone stop is bounded and does not reopen the input',async()=>{
 const {capture,devices,Context,track}=fixture();
 capture.cleanupTimeoutMs=15;
 const pending=Promise.withResolvers(),entered=Promise.withResolvers();
 capture.engine.listen=()=>{entered.resolve();return pending.promise};
 const opening=capture.listen(assert.fail,devices,Context);
 await entered.promise;
 await capture.close();
 pending.resolve({stop:()=>new Promise(()=>{})});
 assert.equal(await opening,false);
 assert.equal(track.readyState,'ended');
 assert.equal(capture.context,null);
});
test('a late cleanup rejection is swallowed after cancellation',async()=>{
 const capture=new RecitationCapture(),pending=Promise.withResolvers();
 const opening=capture.load(()=>pending.promise);
 await capture.close();
 pending.resolve({async dispose(){throw Error('dispose')}});
 assert.equal(await opening,false);
});
test('multiple input interruptions notify the UI once per capture',async()=>{
 const {capture,devices,Context,track}=fixture();
 let notices=0,onError;
 capture.engine.listen=async(session,options)=>{onError=options.onError;return {async stop(){}}};
 await capture.listen(()=>notices++,devices,Context);
 track.dispatchEvent(new Event('ended'));onError();onError();
 assert.equal(notices,1);
 await capture.close();
});

test('existing SDK levels provide sustained feedback only, and late packets cannot revive it',async()=>{
 const {capture,devices,Context}=fixture(),changes=[];
 capture.onInputLevel=k=>changes.push(k);
 let level;
 capture.engine.listen=async(_,options)=>{level=options.onLevel;return {async stop(){}};};
 await capture.listen(assert.fail,devices,Context);
 const feed=(value,n)=>{for(let i=0;i<n;i++)level(value);};
 feed(-80,99);feed(-12,1);feed(-1,11);feed(-12,1);feed(NaN,100);
 assert.deepEqual(changes,[]);
 feed(-80,120);feed(-10,8);feed(-1,15);feed(-40,8);
 assert.deepEqual(changes,['inputLow',null,'inputHigh',null]);
 await capture.close();feed(-80,100);
 assert.equal(changes.length,4);
});
test('brief input loss recovers, persistent mute or interrupted audio closes once',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 for(const type of ['track','context']){
  const {capture,devices,track}=fixture();
  class Audio extends EventTarget{state='running';async close(){this.state='closed';}}
  let notices=0;
  await capture.listen(()=>{notices++;capture.close()},devices,Audio);
  const change=bad=>{
   if(type==='track'){track.muted=bad;track.dispatchEvent(new Event(bad?'mute':'unmute'));}
   else{capture.context.state=bad?'interrupted':'running';capture.context.dispatchEvent(new Event('statechange'));}
  };
  change(true);t.mock.timers.tick(1300);change(false);t.mock.timers.tick(3000);
  assert.equal(notices,0);
  change(true);t.mock.timers.tick(2500);await capture.close();
  assert.equal(notices,1);assert.equal(track.readyState,'ended');
  t.mock.timers.tick(5000);assert.equal(notices,1);
 }
});

test('gesture primes just one audio context, without requesting a mic before the model is ready',async()=>{
 const {capture,devices,track}=fixture();
 let created=0,resumed=0,closed=0;
 class Context extends EventTarget{
  state='suspended';
  constructor(){super();created++;}
  async resume(){resumed++;this.state='running';}
  async close(){closed++;this.state='closed';}
 }
 capture.primeAudio(Context);capture.primeAudio(Context);
 assert.equal(created,1);assert.equal(resumed,1);assert.equal(capture.stream,undefined);
 await capture.listen(assert.fail,devices,Context);assert.equal(created,1);
 await capture.close();assert.equal(closed,1);assert.equal(track.readyState,'ended');
 capture.primeAudio(Context);assert.equal(created,1);
 const pending=new RecitationCapture();
 pending.primeAudio(Context);await pending.close();
 assert.equal(closed,2);assert.equal(pending.context,null);
});

test('worklet chooses native static or Web Blob first; only the other equivalent source is retried',async()=>{
 for(const [preferStatic,failFirst] of [[true,false],[true,true],[false,false],[false,true]]){
  const {capture,devices,Context}=fixture(),urls=[];
  capture.preferStaticWorklet=preferStatic;
  const original=async url=>{urls.push(url);if(failFirst&&urls.length===1)throw Error('load');};
  class Audio extends Context{audioWorklet={addModule:original};}
  capture.engine.listen=async(_, {prepared})=>{
   await prepared.context.audioWorklet.addModule('blob:tap');
   return {async stop(){}};
  };
  await capture.listen(assert.fail,devices,Audio);
  const names=urls.map(url=>url==='blob:tap'?'blob':url.endsWith('/recitation-worklet.js')?'static':'unexpected');
  assert.deepEqual(names,failFirst?(preferStatic?['static','blob']:['blob','static']):[preferStatic?'static':'blob']);
  assert.equal(capture.context.audioWorklet.addModule,original);
  await capture.close();
 }
});
test('module failure has its own diagnostic, releases input and does not request another microphone',async()=>{
 const {capture,devices,Context,track}=fixture();
 let opened=0,loads=0;
 const get=devices.getUserMedia;
 devices.getUserMedia=async()=>{opened++;return get();};
 class Audio extends Context{audioWorklet={async addModule(){loads++;throw new Error('module');}};}
 capture.engine.listen=async(_, {prepared})=>prepared.context.audioWorklet.addModule('blob:tap');
 await assert.rejects(capture.listen(assert.fail,devices,Audio),/module/);
 assert.equal(capture.failureKey,'micAudioProcessor');
 assert.equal(loads,2);assert.equal(opened,1);
 await capture.close();assert.equal(track.readyState,'ended');
});
test('a cancelled capture never tries another worklet source',async()=>{
 const {capture,devices,Context}=fixture(),pending=Promise.withResolvers(),entered=Promise.withResolvers();
 let loads=0;
 class Audio extends Context{audioWorklet={async addModule(){loads++;entered.resolve();return pending.promise;}};}
 capture.engine.listen=async(_, {prepared})=>prepared.context.audioWorklet.addModule('blob:tap');
 const opening=capture.listen(assert.fail,devices,Audio);
 await entered.promise;await capture.close();pending.reject(Error('load'));
 await assert.rejects(opening,/load/);assert.equal(loads,1);
});
test('only unsupported microphone constraints retry once; denial and busy input do not retry',async()=>{
 for(const [name,key,retry] of [['OverconstrainedError',null,true],['NotAllowedError','micDenied',false],['NotReadableError','micBusy',false],['NotFoundError','micNoDevice',false]]){
  const {capture,devices,Context,stream}=fixture(),args=[];
  devices.getUserMedia=async constraints=>{args.push(constraints);if(args.length===1)throw new DOMException('input',name);return stream;};
  const opening=capture.listen(assert.fail,devices,Context);
  if(retry){assert.equal(await opening,true);assert.deepEqual(args[1],{audio:true});}
  else{await assert.rejects(opening);assert.equal(capture.failureKey,key);}
  assert.equal(args.length,retry?2:1);await capture.close();
 }
});


test('V312: startup callbacks are retained exactly until a successful microphone handle',async()=>{
 const {capture,devices,Context}=fixture();const entered=Promise.withResolvers(),pending=Promise.withResolvers();
 const first={type:'position',timeMs:2040,observed:[{word:{surah:1,ayah:1,word:4}}]};
 assert.equal(capture.bufferStartupEvent(first),false);
 capture.engine.listen=()=>{entered.resolve();return pending.promise;};
 const opening=capture.listen(assert.fail,devices,Context);await entered.promise;
 assert.equal(capture.bufferStartupEvent({type:'pcm',data:[0]}),false);
 assert.equal(capture.bufferStartupEvent(first),true);first.observed[0].word.word=99;
 assert.equal(capture.bufferStartupEvent({type:'checker',state:'resolved'}),true);
 assert.equal(capture.inputStarting,true);
 pending.resolve({async stop(){}});assert.equal(await opening,true);
 assert.equal(capture.inputStarting,false);
 assert.equal(capture.bufferStartupEvent({type:'position',timeMs:2200}),true); // handle exists; UI not committed yet
 assert.deepEqual(capture.takeStartupEvents(),[{type:'position',timeMs:2040,observed:[{word:{surah:1,ayah:1,word:4}}]},{type:'checker',state:'resolved'},{type:'position',timeMs:2200}]);
 assert.equal(capture.startupCommitted,true);assert.equal(capture.bufferStartupEvent({type:'position'}),false);
 assert.deepEqual(capture.takeStartupEvents(),[]);await capture.close();
});
test('V312: no early callbacks survive a rejected or cancelled startup',async()=>{
 for(const fail of [true,false]){
  const {capture,devices,Context}=fixture();const entered=Promise.withResolvers(),pending=Promise.withResolvers();
  capture.engine.listen=()=>{entered.resolve();return pending.promise;};
  const opening=capture.listen(assert.fail,devices,Context);await entered.promise;
  capture.bufferStartupEvent({type:'position',timeMs:400});
  if(fail){pending.reject(Error('setup'));await assert.rejects(opening,/setup/);await capture.close();}
  else{await capture.close();assert.equal(capture.bufferStartupEvent({type:'position',timeMs:900}),false);pending.resolve({async stop(){}});assert.equal(await opening,false);}
  assert.deepEqual(capture.takeStartupEvents(),[]);assert.equal(capture.startupEvents.length,0);
 }
});
test('V312: overflowing or uncloneable startup queue invalidates the batch',async()=>{
 for(const malformed of [false,true]){
  const {capture,devices,Context}=fixture();const entered=Promise.withResolvers(),pending=Promise.withResolvers();
  capture.engine.listen=()=>{entered.resolve();return pending.promise;};
  const opening=capture.listen(assert.fail,devices,Context);await entered.promise;
  if(malformed){const e={type:'position'};e.self=e;capture.bufferStartupEvent(e);}
  else for(let i=0;i<129;i++)capture.bufferStartupEvent({type:'position',timeMs:i});
  assert.equal(capture.startupOverflow,true);assert.equal(capture.startupEvents.length,0);
  pending.resolve({async stop(){}});await opening;assert.deepEqual(capture.takeStartupEvents(),[]);await capture.close();
 }
});


test('V313: Android may recover a temporarily busy mic exactly once with the compatibility request',async()=>{
 for(const name of ['NotReadableError','TrackStartError']){
  const {capture,devices,Context,stream}=fixture(),args=[];
  capture.retryBusyInput=true;capture.busyRetryDelayMs=0;
  devices.getUserMedia=async constraints=>{args.push(constraints);if(args.length===1)throw new DOMException('busy',name);return stream;};
  assert.equal(await capture.listen(assert.fail,devices,Context),true);
  assert.equal(args.length,2);assert.deepEqual(args[1],{audio:true});
  await capture.close();
 }
});
test('V313: Android retry neither overrides denial nor loops when a microphone remains busy',async()=>{
 for(const name of ['NotAllowedError','SecurityError','NotFoundError','NotReadableError']){
  const {capture,devices,Context}=fixture();let calls=0;
  capture.retryBusyInput=true;capture.busyRetryDelayMs=0;
  devices.getUserMedia=async()=>{calls++;throw new DOMException('input',name);};
  await assert.rejects(capture.listen(assert.fail,devices,Context));
  assert.equal(calls,name==='NotReadableError'?2:1);
  assert.equal(capture.failureKey,name==='NotReadableError'?'micBusy':name==='NotFoundError'?'micNoDevice':'micDenied');
  await capture.close();
 }
});
test('V313: a stop during busy recovery cannot reopen the mic',async()=>{
 const {capture,devices,Context}=fixture(),entered=Promise.withResolvers();let calls=0;
 capture.retryBusyInput=true;capture.busyRetryDelayMs=400;
 devices.getUserMedia=async()=>{calls++;entered.resolve();throw new DOMException('busy','NotReadableError');};
 const opening=capture.listen(assert.fail,devices,Context);
 await entered.promise;await Promise.resolve();await capture.close();
 assert.equal(await opening,false);assert.equal(calls,1);
});
test('V313: SDK release stops tracks immediately and drain waits for old AudioContext closure',async()=>{
 const {capture,devices,Context,track}=fixture(),pending=Promise.withResolvers(),entered=Promise.withResolvers();
 class Audio extends Context{close(){entered.resolve();return pending.promise;}}
 capture.engine.listen=async(_, {prepared})=>{prepared.release();throw Error('setup');};
 await assert.rejects(capture.listen(assert.fail,devices,Audio),/setup/);
 await entered.promise;assert.equal(track.readyState,'ended');
 let completed=false;const closing=capture.close().then(()=>{completed=true;});
 await new Promise(resolve=>setTimeout(resolve,10));assert.equal(completed,false);
 pending.resolve();await closing;assert.equal(completed,true);
});
test('V313: stalled AudioContext closure cannot hold a stopped track or block the UI indefinitely',async()=>{
 const {capture,devices,Context,track}=fixture();capture.cleanupTimeoutMs=15;
 class Audio extends Context{close(){return new Promise(()=>{});}}
 await capture.listen(assert.fail,devices,Audio);await capture.close();
 assert.equal(track.readyState,'ended');assert.equal(capture.context,null);
});

test('screen stays awake only during a live browser capture and releases even after late acquisition',async()=>{
 for(const late of [false,true]){
  const {capture,devices,Context}=fixture();
  const request=Promise.withResolvers();let requests=0,releases=0;
  capture.wakeLock={request(type){assert.equal(type,'screen');requests++;return request.promise;}};
  await capture.listen(assert.fail,devices,Context);
  assert.equal(requests,1);
  if(!late){request.resolve({release(){releases++;}});await Promise.resolve();}
  await capture.close();
  if(late){request.resolve({release(){releases++;}});await Promise.resolve();}
  assert.equal(releases,1);
 }
});

test('web microphone caps unresolved inference at four seconds and reports overload exactly once',async()=>{
 const {capture,devices,Context,track}=fixture();let calls=0,notices=[],push;
 const pending=Promise.withResolvers();capture.session.pushAudio=()=>{calls++;return pending.promise;};
 capture.engine.listen=async(session,options)=>{
  assert.equal(session,capture.session,'SDK must receive the same session object');
  push=()=>session.pushAudio(new Float32Array(16000),16000).catch(options.onError);
  return {async stop(){}};
 };
 await capture.listen(key=>notices.push(key),devices,Context);
 const work=Array.from({length:7},()=>push());await Promise.resolve();await Promise.resolve();
 try{
  assert.equal(calls,4);assert.deepEqual(notices,['micTooSlow']);
  assert.equal(track.readyState,'ended','overload must cut input immediately');
 }finally{pending.resolve([]);await Promise.all(work);await capture.close();}
});

test('screen lock rejection does not prevent listening, and a setup failure never requests the lock',async()=>{
 for(const failSetup of [false,true]){
  const {capture,devices,Context,track}=fixture();let requests=0;
  capture.wakeLock={request(){requests++;return Promise.reject(Error('not supported'));}};
  if(failSetup)capture.engine.listen=async()=>{throw Error('setup');};
  if(failSetup)await assert.rejects(capture.listen(assert.fail,devices,Context));
  else assert.equal(await capture.listen(assert.fail,devices,Context),true);
  assert.equal(requests,failSetup?0:1);
  await capture.close();assert.equal(track.readyState,'ended');
 }
});

test('successful web pushes free capacity; a closed owner cannot feed the engine again',async()=>{
 const {capture,devices,Context}=fixture();let calls=0;
 capture.session.pushAudio=async()=>{calls++;return [];};
 await capture.listen(assert.fail,devices,Context);
 for(let i=0;i<9;i++)await capture.session.pushAudio(new Float32Array(16000),16000);
 await capture.close();
 await assert.rejects(capture.session.pushAudio(new Float32Array(16000),16000),/closed/);
 assert.equal(calls,9);
});


test('overload diagnostic is localized independently of the frozen Noor candidate',()=>{
 const messages=['fr','en','tr','de','ar'].map(micTooSlowText);
 assert.equal(new Set(messages).size,5);assert.match(messages[4],/\p{Script=Arabic}/u);
 assert.equal(micTooSlowText('unsupported'),messages[0]);
});

test('web stop drains an already bounded backlog without the former two-second cutoff',async()=>{
 const {capture,devices,Context,track}=fixture();const pending=Promise.withResolvers();
 capture.session.pushAudio=()=>pending.promise;
 capture.engine.listen=async()=>({async stop(){track.stop();await pending.promise;}});
 await capture.listen(assert.fail,devices,Context);
 const audio=capture.session.pushAudio(new Float32Array(64000),16000);
 const stopped=capture.close();
 await Promise.resolve();assert.equal(track.readyState,'ended');
 const timer=setTimeout(()=>pending.resolve([]),2150);
 try{assert.equal(await stopped,true);}finally{clearTimeout(timer);pending.resolve([]);await audio;}
});

test('browser stop cannot claim a complete report when accepted audio fails during the final drain',async()=>{
 const {capture,devices,Context}=fixture(),pending=Promise.withResolvers(),entered=Promise.withResolvers();
 let push,notices=0;
 capture.session.pushAudio=()=>pending.promise;
 capture.engine.listen=async(session,options)=>{
  let sdkPending=Promise.resolve();
  push=()=>{sdkPending=session.pushAudio(new Float32Array(16000),16000).catch(options.onError);};
  return {async stop(){entered.resolve();await sdkPending;await session.end();}};
 };
 await capture.listen(()=>notices++,devices,Context);
 push();
 const closing=capture.close();
 await entered.promise;
 pending.reject(Error('inference failed'));
 assert.equal(await closing,false,'failed accepted audio must invalidate the final report');
 assert.equal(notices,0,'closing must not trigger a second interruption');
});

test('one stalled browser inference interrupts even when the audio backlog stays below its cap',async()=>{
 const {capture,devices,Context,track}=fixture(),pending=Promise.withResolvers(),noticed=Promise.withResolvers();
 capture.browserInferenceTimeoutMs=30;let calls=0,notices=0;
 capture.session.pushAudio=()=>++calls===1?pending.promise:Promise.resolve([]);
 await capture.listen(key=>{notices++;noticed.resolve(key);},devices,Context);
 const first=capture.session.pushAudio(new Float32Array(320),16000);
 let timer;
 try{
  // More recent jobs can settle, but must not reset the oldest job's deadline.
  await capture.session.pushAudio(new Float32Array(320),16000);
  const key=await Promise.race([noticed.promise,new Promise(resolve=>{timer=setTimeout(()=>resolve('missing'),250);})]);
  assert.equal(key,'micTooSlow','a single stalled inference must not leave the UI listening indefinitely');
  assert.equal(track.readyState,'ended');
  await assert.rejects(capture.session.pushAudio(new Float32Array(320),16000),/closed/);
  assert.equal(calls,2);
  assert.equal(await capture.close(),false);
  pending.resolve([]);await first;
  assert.equal(notices,1);
 }finally{clearTimeout(timer);pending.resolve([]);await first;await capture.close();}
});

test('settled browser inference cancels the watchdog and an aborted owner cannot notify later',async()=>{
 for(const closing of [false,true]){
  const {capture,devices,Context,track}=fixture(),pending=Promise.withResolvers();
  capture.browserInferenceTimeoutMs=30;let notices=0;
  capture.session.pushAudio=()=>pending.promise;
  capture.engine.listen=async()=>({async stop(){await pending.promise;}});
  await capture.listen(()=>notices++,devices,Context);
  const audio=capture.session.pushAudio(new Float32Array(320),16000);
  const stopped=closing?capture.close():null;
  if(closing){
   // A deliberate stop may drain healthy queued work; no second notification.
   await new Promise(resolve=>setTimeout(resolve,80));
   assert.equal(notices,0);
  }
  pending.resolve([]);await audio;
  if(stopped)assert.equal(await stopped,true);
  else await new Promise(resolve=>setTimeout(resolve,80));
  assert.equal(notices,0);
  assert.equal(track.readyState,closing?'ended':'live');
  await capture.close();
 }
});

// The SDK tap posts one 128-sample render quantum at a time, resampled to 16 kHz.
async function stalledQuanta(hardwareRate,{mute=false}={}){
 const {capture,devices,Context,track}=fixture(),pending=Promise.withResolvers(),notices=[];
 class RateContext extends Context{sampleRate=hardwareRate;}
 let accepted=0;
 capture.session.pushAudio=samples=>{accepted+=samples.length;return pending.promise;};
 await capture.listen(key=>notices.push(key),devices,RateContext);
 const work=[],perQuantum=128*16000/hardwareRate;let carry=0,pushes=0;
 while(!notices.length&&pushes<30000){
  carry+=perQuantum;const length=mute?0:Math.floor(carry);if(!mute)carry-=length;
  work.push(capture.session.pushAudio(new Float32Array(length),16000).catch(()=>{}));pushes++;
 }
 const queued=capture.pendingBrowserMs;
 pending.resolve([]);await Promise.all(work);const drained=capture.pendingBrowserMs;await capture.close();
 return {seconds:accepted/16000,pushes,notices,queued,drained,state:track.readyState};
}
test('real worklet quanta may use the whole four-second allowance at every hardware rate, never more',async()=>{
 for(const rate of [16000,44100,48000,96000,192000]){
  const r=await stalledQuanta(rate);
  assert.ok(r.seconds>3.98&&r.seconds<=4,rate+' Hz accepted '+r.seconds+' s');
  assert.ok(r.queued<=4000);assert.equal(r.drained,0,'settled jobs return all capacity');
  assert.deepEqual(r.notices,['micTooSlow']);assert.equal(r.state,'ended');
 }
});
test('the number of queued browser jobs stays bounded even when they carry no audio duration',async()=>{
 for(const [rate,limit] of [[48000,1564],[192000,6064],[10_000_000,8192],[undefined,1564],[NaN,1564]]){
  const r=await stalledQuanta(rate??undefined,{mute:true});
  assert.equal(r.pushes,limit+1,String(rate));
  assert.deepEqual(r.notices,['micTooSlow']);assert.equal(r.state,'ended');
 }
});
test('queued PCM memory is bounded independently of the declared sample rate',async()=>{
 const {capture,devices,Context,track}=fixture(),pending=Promise.withResolvers(),notices=[];let calls=0;
 capture.session.pushAudio=()=>{calls++;return pending.promise;};
 await capture.listen(key=>notices.push(key),devices,Context);
 // One second of 192 kHz float PCM is exactly the byte allowance.
 const first=capture.session.pushAudio(new Float32Array(192000),192000);
 await assert.rejects(capture.session.pushAudio(new Float32Array(1),192000),/backlog/);
 assert.equal(calls,1);assert.deepEqual(notices,['micTooSlow']);assert.equal(track.readyState,'ended');
 pending.resolve([]);await first;assert.equal(await capture.close(),false);
});

// Engine reuse. One attempt = its own session, input and buffers; only the
// idle engine may move to the page keeper, and only after a complete end.
function reuseFixture(options={}){
 const keeper=new RecitationEngineKeeper(options),log={created:0,disposed:0,sessions:[],tracks:[],contexts:[]};
 const makeEngine=()=>({
  id:++log.created,
  start(){
   const session={state:'active',received:0,async pushAudio(samples){this.received+=samples.length;return [];},
    async end(){this.state='ended';},dispose(){this.state='disposed';}};
   log.sessions.push(session);return session;
  },
  async listen(session){return {async stop(){await session.end();}};},
  async dispose(){log.disposed++;}
 });
 class Context{constructor(){this.state='running';log.contexts.push(this);}async close(){this.state='closed';}}
 const devices={async getUserMedia(){
  const track=Object.assign(new EventTarget(),{readyState:'live',stop(){this.readyState='ended';}});
  log.tracks.push(track);return {getAudioTracks:()=>[track],getTracks:()=>[track]};
 }};
 const load=async()=>{
  const capture=new RecitationCapture({engineKeeper:keeper,cleanupTimeoutMs:30,nativeBridge:null});
  assert.equal(await capture.load(async()=>makeEngine()),true);
  capture.session=capture.engine.start();
  return capture;
 };
 const listen=async(onInterrupted=()=>{})=>{const capture=await load();await capture.listen(onInterrupted,devices,Context);return capture;};
 return {keeper,log,devices,Context,makeEngine,load,listen};
}

test('a completed attempt hands over only the idle engine; the next one gets a new session and microphone',async()=>{
 const f=reuseFixture();
 try{
  const first=await f.listen(),engine=first.engine,session=first.session;
  assert.equal(f.keeper.holding,false,'an engine in use belongs to its capture only');
  await session.pushAudio(new Float32Array(320),16000);
  assert.equal(await first.close(),true);
  assert.equal(f.keeper.holding,true);
  assert.equal(session.state,'disposed');
  assert.equal(f.log.tracks[0].readyState,'ended');assert.equal(f.log.contexts[0].state,'closed');
  // The closed attempt keeps no route to the engine, the session or the input.
  for(const key of ['engine','session','mic','stream','context','unsubscribe'])assert.equal(first[key]??null,null,key);
  await assert.rejects(session.pushAudio(new Float32Array(320),16000),/closed/);
  const second=await f.listen();
  assert.equal(second.engine,engine);assert.notEqual(second.session,session);
  assert.equal(f.keeper.holding,false);
  assert.equal(second.session.received,0);assert.equal(session.received,320);
  assert.equal(f.log.tracks.length,2,'every attempt opens its own microphone');
  assert.equal(f.log.created,1);assert.equal(f.log.disposed,0);
  await second.close();
 }finally{await f.keeper.release();}
 assert.equal(f.log.disposed,1);assert.equal(f.keeper.holding,false);
 await f.keeper.release();assert.equal(f.log.disposed,1,'release is idempotent');
});

test('without a keeper an attempt still disposes its engine',async()=>{
 const f=reuseFixture(),capture=new RecitationCapture({nativeBridge:null});
 await capture.load(async()=>f.makeEngine());capture.session=capture.engine.start();
 await capture.close();assert.equal(f.log.disposed,1);
});

test('failed, overloaded, hung or half-started attempts never return their engine',async()=>{
 const cases={
  inference:async(c,f)=>{c.session.pushAudio=async()=>{throw Error('inference');};
   await c.listen(()=>{},f.devices,f.Context);await c.session.pushAudio(new Float32Array(320),16000).catch(()=>{});},
  overload:async(c,f)=>{c.session.pushAudio=()=>new Promise(()=>{});await c.listen(()=>{},f.devices,f.Context);
   c.session.pushAudio(new Float32Array(64000),16000);await c.session.pushAudio(new Float32Array(16000),16000).catch(()=>{});},
  hungStop:async(c,f)=>{c.engine.listen=async()=>({stop:()=>new Promise(()=>{})});await c.listen(()=>{},f.devices,f.Context);},
  failedEnd:async c=>{c.session.end=async()=>{throw Error('end');};},
  silentEnd:async c=>{c.session.end=async()=>{};},
  failedSessionDispose:async c=>{c.session.dispose=()=>{throw Error('dispose');};},
  denied:async(c,f)=>{await c.listen(()=>{},{async getUserMedia(){throw new DOMException('no','NotAllowedError');}},f.Context).catch(()=>{});},
  startupOverflow:async c=>{c.startupOverflow=true;},
  setupPending:async(c,f)=>{c.engine.listen=()=>new Promise(()=>{});void c.listen(()=>{},f.devices,f.Context);await new Promise(r=>setTimeout(r,0));assert.equal(c.inputStarting,true);}
 };
 for(const [name,arrange] of Object.entries(cases)){
  const f=reuseFixture(),capture=await f.load();
  await arrange(capture,f);await capture.close();
  assert.equal(f.keeper.holding,false,name);assert.equal(f.log.disposed,1,name);
  for(const track of f.log.tracks)assert.equal(track.readyState,'ended',name);
 }
});

test('cancelling at the permission prompt keeps a clean engine but releases the late microphone',async()=>{
 const f=reuseFixture(),permission=Promise.withResolvers(),capture=await f.load(),engine=capture.engine;
 const listening=capture.listen(assert.fail,{getUserMedia:()=>permission.promise},f.Context);
 await capture.close();assert.equal(f.keeper.holding,true);
 const next=await f.listen();assert.equal(next.engine,engine);
 permission.resolve(await f.devices.getUserMedia());
 assert.equal(await listening,false);
 assert.equal(f.log.tracks.at(-1).readyState,'ended','late permission belongs to the cancelled attempt');
 assert.equal(f.log.tracks[0].readyState,'live','the current attempt is untouched');
 await next.close();await f.keeper.release();
});

test('cancellation while loading never stores the late engine, and a closed owner cannot take a kept one',async()=>{
 const f=reuseFixture(),pending=Promise.withResolvers(),entered=Promise.withResolvers();
 const capture=new RecitationCapture({engineKeeper:f.keeper,nativeBridge:null});
 const loading=capture.load(()=>{entered.resolve();return pending.promise;});await entered.promise;
 await capture.close();pending.resolve(f.makeEngine());
 assert.equal(await loading,false);assert.equal(f.log.disposed,1);assert.equal(f.keeper.holding,false);
 await (await f.listen()).close();assert.equal(f.keeper.holding,true);
 const closed=new RecitationCapture({engineKeeper:f.keeper,nativeBridge:null});await closed.close();
 assert.equal(await closed.load(assert.fail),false);assert.equal(f.keeper.holding,true);
 await f.keeper.release();
});

test('an idle engine is freed after a bounded delay, and taking it cancels that deadline',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const f=reuseFixture({idleMs:Infinity}),engine=f.makeEngine();
 assert.equal(f.keeper.idleMs,ENGINE_IDLE_MS);assert.ok(ENGINE_IDLE_MS<=120000);
 assert.equal(await f.keeper.put(engine),true);
 t.mock.timers.tick(ENGINE_IDLE_MS-1);assert.equal(f.keeper.holding,true);
 assert.equal(f.keeper.take(),engine);
 t.mock.timers.tick(ENGINE_IDLE_MS);await f.keeper.release();assert.equal(f.log.disposed,0,'an engine in use is never freed by an old timer');
 await f.keeper.put(engine);t.mock.timers.tick(ENGINE_IDLE_MS);
 assert.equal(f.keeper.holding,false);await f.keeper.release();assert.equal(f.log.disposed,1);
});

test('a page that may no longer listen, a failing check or an occupied keeper frees the engine',async()=>{
 for(const canKeep of [()=>false,()=>{throw Error('page');},()=>undefined]){
  const f=reuseFixture({canKeep});await (await f.listen()).close();
  assert.equal(f.keeper.holding,false);assert.equal(f.log.disposed,1);
 }
 const f=reuseFixture(),kept=f.makeEngine();await f.keeper.put(kept);
 assert.equal(await f.keeper.put(f.makeEngine()),false);assert.equal(f.log.disposed,1);
 assert.equal(f.keeper.take(),kept);
});

test('a new engine waits for the previous release, within a bound, and honours cancellation',async()=>{
 for(const mode of ['settles','hangs','cancelled']){
  const f=reuseFixture({cleanupTimeoutMs:40}),old=f.makeEngine(),gate=Promise.withResolvers();
  old.dispose=()=>gate.promise;await f.keeper.put(old);void f.keeper.release();
  const capture=new RecitationCapture({engineKeeper:f.keeper,nativeBridge:null});let created=0;
  const loading=capture.load(async()=>{created++;return f.makeEngine();});
  await new Promise(r=>setTimeout(r,5));assert.equal(created,0,mode);
  if(mode==='settles')gate.resolve();
  if(mode==='cancelled'){const closing=capture.close();gate.resolve();await closing;}
  if(mode==='hangs'){
   await assert.rejects(loading,/engine-release-pending/);assert.equal(created,0,mode);gate.resolve();
  }else{
   assert.equal(await loading,mode!=='cancelled',mode);assert.equal(created,mode==='cancelled'?0:1,mode);
  }
  await capture.close();await f.keeper.release();
 }
});

test('native input also returns only an idle engine and never the bridge listener',async()=>{
 const f=reuseFixture();
 const bridge={onmessage:null,postMessage(raw){const {type,id,session}=JSON.parse(raw);
  if(type==='stop')this.stopped=true;
  const body=type==='start'?{rate:16000}:type==='read'?{pcm:'',done:this.stopped===true}:{};
  queueMicrotask(()=>this.onmessage?.({data:JSON.stringify({id,session,ok:true,...body})}));}};
 const capture=new RecitationCapture({engineKeeper:f.keeper,nativeBridge:bridge});
 await capture.load(async()=>f.makeEngine());capture.session=capture.engine.start();
 assert.equal(await capture.listen(assert.fail),true);
 assert.equal(await capture.close(),true);
 assert.equal(bridge.stopped,true);assert.equal(bridge.onmessage,null);assert.equal(f.keeper.holding,true);
 await f.keeper.release();assert.equal(f.log.disposed,1);
});

test('an idle disposal timeout must not allow a second model allocation before actual release',async()=>{
 const f=reuseFixture({cleanupTimeoutMs:25}),old=f.makeEngine(),gate=Promise.withResolvers();
 old.dispose=()=>gate.promise;await f.keeper.put(old);
 const c=new RecitationCapture({engineKeeper:f.keeper,nativeBridge:null});let allocated=0;
 try{
  await f.keeper.release();
  await assert.rejects(c.load(async()=>{allocated++;return f.makeEngine();}),/engine-release-pending/);
  assert.equal(allocated,0,'timeout is not proof of disposal');
  assert.equal(c.failureKey,'engineReleasePending');
  gate.resolve();await f.keeper.release();
  const next=await f.load();await next.close();
 }finally{gate.resolve();await c.close();await f.keeper.release();}
});

test('an interrupted owner with unresolved disposal cannot create another engine until the release completes',async()=>{
 const f=reuseFixture({cleanupTimeoutMs:25}),first=await f.listen(),gate=Promise.withResolvers();
 first.engine.dispose=()=>gate.promise;first.forbidEngineReuse();
 const second=new RecitationCapture({engineKeeper:f.keeper,nativeBridge:null});let allocated=0;
 try{
  await first.close();
  assert.equal(f.log.tracks[0].readyState,'ended','microphone must still be released within bound');
  await assert.rejects(second.load(async()=>{allocated++;return f.makeEngine();}),/engine-release-pending/);
  assert.equal(allocated,0);
  gate.resolve();await f.keeper.release();
  const third=await f.load();await third.close();
 }finally{gate.resolve();await second.close();await f.keeper.release();}
});

test('a rejected disposal fails closed for this keeper rather than allocating another model',async()=>{
 const f=reuseFixture({cleanupTimeoutMs:25}),old=f.makeEngine();
 old.dispose=async()=>{throw Error('dispose failed');};await f.keeper.put(old);await f.keeper.release();
 const second=new RecitationCapture({engineKeeper:f.keeper,nativeBridge:null});let allocated=0;
 try{
  await assert.rejects(second.load(async()=>{allocated++;return f.makeEngine();}),/engine-release-pending/);
  assert.equal(allocated,0);
 }finally{await second.close();await f.keeper.release();}
});

test('a cancelled but still loading model blocks a new allocation until its late result is disposed',async()=>{
 const f=reuseFixture({cleanupTimeoutMs:25}),gate=Promise.withResolvers(),entered=Promise.withResolvers();
 const first=new RecitationCapture({engineKeeper:f.keeper,nativeBridge:null});
 const loading=first.load(()=>{entered.resolve();return gate.promise;});await entered.promise;await first.close();
 const second=new RecitationCapture({engineKeeper:f.keeper,nativeBridge:null});let allocated=0;
 try{
  await assert.rejects(second.load(async()=>{allocated++;return f.makeEngine();}),/engine-release-pending/);
  assert.equal(allocated,0);
  gate.resolve(f.makeEngine());assert.equal(await loading,false);assert.equal(f.log.disposed,1);
  const third=await f.load();await third.close();
 }finally{gate.resolve({async dispose(){}});await loading;await second.close();await f.keeper.release();}
});

test('a keeper refuses another allocation while its first capture still owns an active engine',async()=>{
 const f=reuseFixture({cleanupTimeoutMs:25}),first=await f.listen(),second=new RecitationCapture({engineKeeper:f.keeper,nativeBridge:null});
 let allocated=0;try{
  await assert.rejects(second.load(async()=>{allocated++;return f.makeEngine()}),/engine-release-pending/);
  assert.equal(allocated,0);assert.equal(f.log.tracks[0].readyState,'live');assert.equal(f.log.disposed,0);
 }finally{await second.close();await first.close();await f.keeper.release();}
 assert.equal(f.log.disposed,1);
});

test('an idle engine is not shared with a capture that explicitly requires its own model',async()=>{
 const f=reuseFixture({cleanupTimeoutMs:25}),first=await f.load(),original=first.engine;
 await first.close();assert.equal(f.keeper.holding,true);
 const other=new RecitationCapture({engineKeeper:f.keeper,reuseEngine:false,nativeBridge:null});
 try{
  let allocated=0;
  assert.equal(await other.load(async()=>{allocated++;return f.makeEngine()}),true);
  assert.equal(allocated,1);assert.notEqual(other.engine,original);assert.equal(f.log.disposed,1);
  await other.close();assert.equal(f.keeper.holding,false);assert.equal(f.log.disposed,2);
 }finally{await other.close();await f.keeper.release();}
});
