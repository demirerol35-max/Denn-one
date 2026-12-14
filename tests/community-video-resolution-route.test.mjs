import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrivateVideoResolutionRoute} from '../community/server/video-resolution-route.mjs';
import {createVideoResolutionClient} from '../community/video-resolution-client.mjs';
import {createVideoResolutionController} from '../community/video-resolution-controller.mjs';
const origin='https://noor.example',short='https://vm.tiktok.com/NoorDemo/',canonical='https://www.tiktok.com/@demo/video/123456789';
const token='fixture.token.signature';
function fixture({eligible=true,quota=true,ipAllowed=true,authenticated=true,enabled=true}={}){
 const calls={ip:0,auth:0,quota:0,resolve:0};
 const route=createPrivateVideoResolutionRoute({enabled,origin,allowRequest:async()=>{calls.ip++;return ipAllowed;},
 authenticate:async value=>{calls.auth++;assert.equal(value,token);return authenticated?{eligible,rulesAccepted:true,reserveQuota:async()=>{calls.quota++;return quota;}}:null;},
 resolve:async()=>{calls.resolve++;return {ok:true,value:{url:canonical}};}});
 const fetchImpl=(url,init)=>{
  assert.equal(url,'/api/community/video-resolution');assert.equal(init.credentials,'omit');assert.equal(init.redirect,'error');
  return route(new Request(origin+url,{...init,headers:{...init.headers,Origin:origin,'Sec-Fetch-Site':'same-origin'}}));
 };
 const client=createVideoResolutionClient({enabled:true,getAccessToken:async()=>token,fetchImpl});
 return {route,client,calls};
}
test('composer, client, HTTP boundary, member quota and resolver compose without live network',async()=>{
 const {client,calls}=fixture();
 const controller=createVideoResolutionController({resolve:client});
 controller.setInput(short);
 await controller.start(false);assert.equal(calls.resolve,0);
 const result=await controller.start(true);
 assert.equal(result.phase,'ready');assert.equal(result.value.url,canonical);
 assert.deepEqual(calls,{ip:1,auth:1,quota:1,resolve:1});
});
test('route rejects cross-origin, wrong content type, absent auth and oversized input',async()=>{
 const {route,calls}=fixture();
 const req=(headers={},body=JSON.stringify({url:short,consent:true}))=>new Request(origin+'/api/community/video-resolution',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Authorization:'Bearer '+token,...headers},body});
 for(const [request,status] of [
  [req({Origin:'https://evil.example'}),403],
  [req({'Sec-Fetch-Site':'cross-site'}),403],
  [req({'Content-Type':'text/plain'}),415],
  [req({Authorization:''}),401],
  [req({},'x'.repeat(13000)),400],
  [new Request(origin+'/api/community/video-resolution'),405]
 ]){
  const res=await route(request);assert.equal(res.status,status);assert.equal(res.headers.get('cache-control'),'no-store');
 }
 assert.deepEqual(calls,{ip:0,auth:0,quota:0,resolve:0});
});
test('disabled route, invalid session, ineligible member and quotas cannot contact provider',async()=>{
 for(const [options,code] of [
  [{enabled:false},'video-resolution-failed'],
  [{authenticated:false},'community-access-denied'],
  [{eligible:false},'community-access-denied'],
  [{ipAllowed:false},'video-resolution-rate-limited'],
  [{quota:false},'video-resolution-rate-limited']
 ]){
  const {client,calls}=fixture(options);
  assert.deepEqual(await client(short,{consent:true}),{ok:false,code});
  assert.equal(calls.resolve,0);
 }
});
test('client refuses bad token, invalid response, mismatched provider and canceled requests',async()=>{
 const cases=[
  {getAccessToken:async()=>''},
  {fetchImpl:async()=>new Response('not json')},
  {fetchImpl:async()=>Response.json({ok:true,value:{url:'https://www.facebook.com/reel/123'}})},
  {fetchImpl:async()=>Response.json({ok:true,value:{url:canonical+'?tracking=1'}})},
  {fetchImpl:async()=>new Response('x'.repeat(9000),{headers:{'Content-Type':'application/json'}})}
 ];
 for(const patch of cases){
  const client=createVideoResolutionClient({enabled:true,getAccessToken:async()=>token,fetchImpl:async()=>{throw Error('unexpected network');},...patch});
  assert.equal((await client(short,{consent:true})).ok,false);
 }
 let calls=0;const client=createVideoResolutionClient({enabled:true,getAccessToken:async()=>token,fetchImpl:async()=>{calls++;}});
 const abort=new AbortController();abort.abort();
 assert.deepEqual(await client(short,{consent:true,signal:abort.signal}),{ok:false,code:'video-resolution-canceled'});
 assert.equal(calls,0);
});
