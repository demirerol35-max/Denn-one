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
