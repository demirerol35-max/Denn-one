import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveMetaVideo} from '../community/server/meta-oembed.mjs';
import {videoConsentKey} from '../community/video-player.mjs';
const approved=(videoUrl)=>({id:'demo',revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl});
const fb=approved('https://www.facebook.com/reel/123456789');
const ig=approved('https://www.instagram.com/reel/AbCd_12-3/');
const opts=post=>({enabled:true,online:true,consentKey:videoConsentKey(post)});
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8'}});
const payload=provider=>({provider_name:provider,type:'rich',html:'<script>untrusted provider HTML</script>',thumbnail_url:'https://evil.example/track'});
test('Meta resolution is disabled by default and cannot fetch without current consent',async()=>{
 let calls=0;const fetchImpl=async()=>{calls++;return reply(payload('Facebook'));};
 for(const options of [{},{enabled:true},{enabled:true,online:true},{...opts(fb),consentKey:'stale'}])await resolveMetaVideo(fb,{...options,fetchImpl});
 for(const patch of [{status:'removed'},{status:'pending'},{visible:false},{videoReviewedRevision:2},{videoUrl:'https://evil.example'}])await resolveMetaVideo({...fb,...patch},{...opts(fb),fetchImpl});
 assert.equal(calls,0);
});
test('both Meta endpoints use canonical URL only, no token, no cookies or returned HTML',async()=>{
 for(const [post,provider,path] of [[fb,'Facebook','oembed_video'],[ig,'Instagram','instagram_oembed']]){
  let calls=0;
  const result=await resolveMetaVideo(post,{...opts(post),fetchImpl:async(url,init)=>{
   calls++;const u=new URL(url);
   assert.equal(u.origin,'https://graph.facebook.com');
   assert.equal(u.pathname,'/v27.0/'+path);
   assert.equal(u.searchParams.get('url'),post.videoUrl);
   assert.equal(u.searchParams.get('omitscript'),'true');
   assert.equal(u.searchParams.has('access_token'),false);
   assert.equal(u.searchParams.has('user_id'),false);
   assert.equal(init.redirect,'error');assert.equal(init.credentials,'omit');assert.equal(init.cache,'no-store');
   assert.equal(init.method,'GET');assert.ok(init.signal);
   return reply(payload(provider));
  }});
  assert.equal(calls,1);
  assert.deepEqual(result,{state:'embed-available',provider:provider.toLowerCase(),sourceUrl:post.videoUrl,requiresIsolatedRenderer:true});
 }
});
test('Meta failures, malformed responses, oversized bodies and throttling fail closed',async()=>{
 const responses=[
  ()=>reply(payload('Instagram')),
  ()=>reply({...payload('Facebook'),error:{message:'unavailable'}}),
  ()=>reply({...payload('Facebook'),html:''}),
  ()=>reply({...payload('Facebook'),type:'photo'}),
  ()=>reply({...payload('Facebook'),html:'x'.repeat(140*1024)}),
  ()=>new Response('{bad json',{headers:{'content-type':'application/json'}}),
  ()=>new Response('<html>bad</html>',{headers:{'content-type':'text/html'}}),
  ()=>reply({},404),
  ()=>{throw Error('network failure');}
 ];
 for(const response of responses)assert.deepEqual(await resolveMetaVideo(fb,{...opts(fb),fetchImpl:async()=>response()}),{state:'unavailable',provider:'facebook'});
 assert.deepEqual(await resolveMetaVideo(fb,{...opts(fb),fetchImpl:async()=>reply({},429)}),{state:'rate-limited',provider:'facebook'});
});
