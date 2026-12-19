import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeReplayWav,replayThroughCapture} from '../scripts/recitation-replay.mjs';
import {RecitationCapture} from '../recitation-capture.mjs';
function wav(samples=[-32768,0,32767,16384]){
 const b=Buffer.alloc(44+samples.length*2);
 b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);
 b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(samples.length*2,40);
 samples.forEach((v,i)=>b.writeInt16LE(v,44+i*2));return b;
}
function fixture({hang=false,failDrain=false,hangSetup=false}={}){
 const calls=[],track=Object.assign(new EventTarget(),{readyState:'live',stop(){this.readyState='ended';calls.push('track stop')}});
 const stream={getAudioTracks:()=>[track],getTracks:()=>[track]};
 class Context extends EventTarget{
  state='running';sampleRate=48000;currentTime=1.25;
  createMediaStreamDestination(){return {stream}}
  createBuffer(channels,length,rate){assert.deepEqual([channels,length,rate],[1,4,16000]);return {copyToChannel(a,i){assert.equal(i,0);assert.equal(a[0],-1);calls.push('buffer')}}}
  createBufferSource(){return Object.assign(new EventTarget(),{connect(dest){assert.equal(dest.stream,stream);calls.push('connect')},start(time){assert.equal(time,1.25);calls.push('start');if(!hang)queueMicrotask(()=>this.dispatchEvent(new Event('ended')))},stop(){calls.push('stop')},disconnect(){calls.push('disconnect')}})}
  async close(){this.state='closed';calls.push('context close')}
 }
 const capture=new RecitationCapture({cleanupTimeoutMs:15});
 capture.engine={async listen(session,{prepared}){assert.equal(await prepared.stream,stream);assert.equal(prepared.context,capture.context);calls.push('listen');if(hangSetup)return new Promise(()=>{});return {async stop(){calls.push('drain');if(failDrain)throw Error('stop error');await session.end()}}},async dispose(){calls.push('engine dispose')}};
 capture.session={async end(){this.state='ended';calls.push('session end')},dispose(){calls.push('session dispose')}};
 return {capture,Context,calls,track};
}
test('strict replay format and exact signed PCM values',()=>{
 assert.deepEqual([...decodeReplayWav(wav())],[-1,0,32767/32768,.5]);
 for(const [offset,value] of [[22,2],[24,44100],[40,9999]]){const b=wav();b.writeUInt16LE(value,offset);assert.throws(()=>decodeReplayWav(b),/replay/)}
 assert.throws(()=>decodeReplayWav(wav().subarray(1)),/replay/);
});
test('file enters existing capture listen before playback, then drains and releases',async()=>{
 const f=fixture(),report=await replayThroughCapture({...f,bytes:wav(),tailMs:0});
 assert.deepEqual(f.calls,['buffer','connect','listen','start','disconnect','drain','session end','track stop','context close','session dispose','engine dispose']);
 assert.deepEqual(report,{source:'file_replay',sampleCount:4,inputRate:16000,contextRate:48000,audioDurationMs:.25,contextStartSeconds:1.25,tailMs:0,acousticAccuracyVerified:false});
 assert.equal(f.track.readyState,'ended');assert.equal(f.capture.context,null);
});
test('cancelled, timed out and failed drain never return a completed result',async()=>{
 for(const variant of ['abort','timeout','setup','drain']){
  const f=fixture({hang:variant==='abort'||variant==='timeout',hangSetup:variant==='setup',failDrain:variant==='drain'});
  const controller=new AbortController();
  const promise=replayThroughCapture({...f,bytes:wav(),signal:controller.signal,tailMs:0,setupTimeoutMs:20});
  if(variant==='abort')setTimeout(()=>controller.abort(),5);
  await assert.rejects(promise,/replay (interrupted|timed out|drain incomplete)/);
  assert.equal(f.track.readyState,'ended');assert.equal(f.capture.context,null);assert.ok(f.calls.includes('engine dispose'));
 }
});
test('invalid file closes prepared model; cannot replay an active capture',async()=>{
 const f=fixture();await assert.rejects(replayThroughCapture({...f,bytes:new Uint8Array(0)}),/invalid replay/);assert.ok(f.calls.includes('engine dispose'));
 const active=fixture();active.capture.stream={};await assert.rejects(replayThroughCapture({...active,bytes:wav()}),/fresh prepared capture/);
});
