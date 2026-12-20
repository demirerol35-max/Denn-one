import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeNativePcm,startNativeRecitation} from '../native-recitation.mjs';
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
 const f=fixture();f.session.pushAudio=()=>new Promise(()=>{});const mic=await startNativeRecitation({bridge:f.bridge,session:f.session,timeoutMs:1000});
 await new Promise(r=>setTimeout(r,20));await assert.rejects(mic.stop(),e=>e.nativeCode==='timeout');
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
