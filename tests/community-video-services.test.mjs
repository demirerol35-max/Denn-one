import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {createCommunityVideoServices,COMMUNITY_VIDEO_DEPLOYMENT} from '../community/video-services.mjs';
const appOrigin='https://app.example',readerOrigin='https://reader.example';
const enabled={enabled:true,appOrigin,shortLinksReady:true,metaReady:true,isolatedSiteConfirmed:true,readerOrigin};
const json=value=>new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}});
test('video services remain closed by default, on the wrong origin or without explicit readiness',()=>{
 let calls=0;
 const options={appOrigin,sessionKey:()=>1,getAccessToken:async()=>{calls++;return 'token';},fetchImpl:()=>{calls++;}};
 assert.equal(COMMUNITY_VIDEO_DEPLOYMENT.enabled,false);
 assert.deepEqual(createCommunityVideoServices(options),{});
 for(const config of [{...enabled,appOrigin:readerOrigin},{...enabled,enabled:false},{...enabled,shortLinksReady:false,metaReady:false}]){
  assert.deepEqual(createCommunityVideoServices({...options,config}),{});
 }
 const same=createCommunityVideoServices({...options,config:{...enabled,readerOrigin:appOrigin}});
 assert.equal(typeof same.resolveVideoLink,'function');assert.equal(same.metaPlayback,undefined);
 assert.equal(calls,0);
});
test('short link uses authenticated fixed route only after consent and discards a stale session',async()=>{
 let owner='a',tokenCalls=0,finish;const calls=[];
 const services=createCommunityVideoServices({appOrigin,config:enabled,sessionKey:()=>owner,
  getAccessToken:async key=>{assert.equal(key,owner);tokenCalls++;return 'test-token';},
  fetchImpl:async(path,init)=>{calls.push({path,init});return new Promise(r=>finish=r);}});
 assert.equal((await services.resolveVideoLink('https://vm.tiktok.com/abc')).ok,false);
 assert.equal(tokenCalls,0);
 const result=services.resolveVideoLink('https://vm.tiktok.com/abc',{consent:true});
 await Promise.resolve();await Promise.resolve();await Promise.resolve();
 assert.equal(calls.length,1);assert.equal(calls[0].path,'/api/community/video-resolution');
 assert.equal(calls[0].init.headers.Authorization,'Bearer test-token');
 assert.equal(calls[0].init.cache,'no-store');assert.equal(calls[0].init.redirect,'error');
 owner='b';finish(json({ok:true,value:{url:'https://www.tiktok.com/@noor/video/1234'}}));
 assert.deepEqual(await result,{ok:false,code:'video-resolution-canceled'});
});
test('Meta transport cannot exchange a grant after a session change',async()=>{
 let owner='a';const calls=[];
 const services=createCommunityVideoServices({appOrigin,config:enabled,sessionKey:()=>owner,cryptoRef:webcrypto,
  getAccessToken:async()=> 'test-token',
  fetchImpl:async(path,init)=>{
   calls.push(path);
   assert.equal(init.headers.Authorization,'Bearer test-token');
   owner='b';
   return json({ok:true,grant:'A'.repeat(43),expiresAt:9999999999999});
  }});
 assert.equal(services.metaPlayback.readerOrigin,readerOrigin);
 const request={id:'fixture',revision:2,consent:true,language:'fr'};
 assert.equal((await services.metaPlayback.prepare({...request,consent:false})).ok,false);
 assert.deepEqual(calls,[]);
 assert.deepEqual(await services.metaPlayback.prepare(request),{ok:false,code:'render-canceled'});
 assert.deepEqual(calls,['/api/community/meta-render/issue']);
});
