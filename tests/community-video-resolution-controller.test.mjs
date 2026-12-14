import test from 'node:test';
import assert from 'node:assert/strict';
import {createVideoResolutionController} from '../community/video-resolution-controller.mjs';
const short='https://vm.tiktok.com/NoorDemo/';
const canonical='https://www.tiktok.com/@demo/video/123456789';
const success={ok:true,value:{url:canonical}};
test('direct links stay local, explicit consent is required, canonical result becomes ready',async()=>{
 let calls=0;
 const controller=createVideoResolutionController({resolve:async(url,options)=>{
  calls++;assert.equal(url,short);assert.equal(options.consent,true);assert.ok(options.signal);return success;
 }});
 assert.equal(controller.setInput('').phase,'empty');
 assert.equal(controller.setInput('https://evil.example/').phase,'invalid');
 assert.equal(controller.setInput('https://youtu.be/AbCdEfGhI_1').phase,'ready');
 await controller.start(true);assert.equal(calls,0);
 assert.equal(controller.setInput(short).phase,'consent-required');
 await controller.start(false);assert.equal(calls,0);
 const result=await controller.start(true);assert.equal(result.phase,'ready');assert.equal(result.value.url,canonical);assert.equal(result.resolved,true);assert.equal(calls,1);
});
test('editing or canceling while resolving invalidates delayed responses',async()=>{
 for(const change of [c=>c.setInput('https://youtu.be/AbCdEfGhI_1'),c=>c.cancel(),c=>c.setInput('')]){
  let finish,signal;
  const controller=createVideoResolutionController({resolve:(_url,options)=>{signal=options.signal;return new Promise(r=>finish=r);}});
  controller.setInput(short);const pending=controller.start(true);
  assert.equal(controller.getState().phase,'loading');
  const expected=change(controller);assert.equal(signal.aborted,true);
  finish(success);await pending;
  assert.deepEqual(controller.getState(),expected);
 }
});
test('rate limit, rejected results and retries are handled without accepting hostile links',async()=>{
 for(const [response,phase] of [
  [{ok:false,code:'video-resolution-rate-limited'},'rate-limited'],
  [{ok:true,value:{url:'https://evil.example/'}},'unavailable'],
  [{ok:true,value:{url:'https://www.facebook.com/reel/123'}},'unavailable'],
  [{ok:true,value:{url:canonical+'?tracking=1'}},'unavailable'],
  [null,'unavailable']
 ]){
  const c=createVideoResolutionController({resolve:async()=>response});
  c.setInput(short);assert.equal((await c.start(true)).phase,phase);assert.equal(c.retry().phase,'consent-required');
 }
});
