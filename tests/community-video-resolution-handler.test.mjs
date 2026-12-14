import test from 'node:test';
import assert from 'node:assert/strict';
import {createVideoResolutionHandler} from '../community/server/video-resolution-handler.mjs';
const request=(url='https://vm.tiktok.com/Demo/',extra={})=>({method:'POST',body:{url,consent:true,...extra}});
const canonical='https://www.tiktok.com/@demo/video/123456789';
const result={ok:true,value:{url:canonical}};
function fixture({eligible=true,rulesAccepted=true,quota=true,resolved=result,enabled=true}={}){
 const calls={auth:0,quota:0,network:0};
 const handler=createVideoResolutionHandler({enabled,bindMember:async()=>{
  calls.auth++;return {eligible,rulesAccepted,reserveQuota:async()=>{calls.quota++;return quota;}};
 },resolve:async(_url,options)=>{calls.network++;assert.deepEqual(options,{enabled:true,authorized:true,consent:true});return resolved;}});
 return {handler,calls};
}
test('disabled, malformed and unconsented requests never authenticate or resolve',async()=>{
 const off=fixture({enabled:false});
 assert.equal((await off.handler(request())).status,503);
 assert.deepEqual(off.calls,{auth:0,quota:0,network:0});
 const {handler,calls}=fixture();
 for(const req of [{method:'GET'},request(undefined,{consent:false}),request(undefined,{authorized:true}),request('x'.repeat(2049))]){
  assert.ok([400,405].includes((await handler(req)).status));
 }
 assert.deepEqual(calls,{auth:0,quota:0,network:0});
});
test('member eligibility and rules are enforced before resolution',async()=>{
 for(const patch of [{eligible:false},{rulesAccepted:false}]){
  const {handler,calls}=fixture(patch);
  assert.equal((await handler(request())).status,403);
  assert.deepEqual(calls,{auth:1,quota:0,network:0});
 }
});
test('direct links use no quota or remote connection; invalid links fail closed',async()=>{
 const {handler,calls}=fixture();
 const r=await handler(request('https://youtu.be/AbCdEfGhI_1'));
 assert.equal(r.status,200);assert.equal(r.body.value.url,'https://www.youtube.com/watch?v=AbCdEfGhI_1');
 assert.equal((await handler(request('https://evil.example/'))).status,400);
 assert.deepEqual(calls,{auth:2,quota:0,network:0});
});
test('short links reserve quota before network and return canonical URL only',async()=>{
 const {handler,calls}=fixture();
 const r=await handler(request());
 assert.equal(r.status,200);assert.equal(r.body.value.url,canonical);
 assert.deepEqual(calls,{auth:1,quota:1,network:1});
 for(const quota of [false,null,undefined]){
  const f=fixture({quota:quota===undefined?'invalid':quota});
  assert.equal((await f.handler(request())).status,quota===false?429:503);
  assert.equal(f.calls.network,0);
 }
});
test('failed or untrusted resolver output is never forwarded',async()=>{
 for(const resolved of [{ok:false,code:'private'}, {ok:true,value:{url:'https://evil.example/'}},{ok:true,value:{url:canonical+'?private=1'}}]){
  const {handler}=fixture({resolved});
  assert.deepEqual(await handler(request()),{status:422,body:{ok:false,code:'video-resolution-failed'}});
 }
});
