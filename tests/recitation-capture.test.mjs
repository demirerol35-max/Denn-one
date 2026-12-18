import test from 'node:test';
import assert from 'node:assert/strict';
import {RecitationCapture} from '../recitation-capture.mjs';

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
