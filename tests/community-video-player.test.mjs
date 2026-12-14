import test from 'node:test';
import assert from 'node:assert/strict';
import {videoConsentKey,videoPlaybackPlan} from '../community/video-player.mjs';
const approved=(videoUrl='https://www.youtube.com/watch?v=AbCdEfGhI_1')=>({id:'demo-post',revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl});
const opts=post=>({enabled:true,online:true,consentKey:videoConsentKey(post)});
test('player is disabled by default and requires explicit per-revision consent and online state',()=>{
 const post=approved();
 assert.equal(videoPlaybackPlan(post).state,'disabled');
 assert.equal(videoPlaybackPlan(post,{enabled:true}).state,'offline');
 assert.deepEqual(videoPlaybackPlan(post,{enabled:true,online:true}),{state:'consent-required',provider:'youtube',consentKey:videoConsentKey(post)});
 for(const patch of [{status:'pending'},{status:'removed'},{status:'rejected'},{visible:false},{videoReviewedRevision:2},{revision:0},{videoUrl:'https://evil.example'}]){
  assert.deepEqual(videoPlaybackPlan({...post,...patch},opts(post)),{state:'unavailable'});
 }
 for(const changed of [{...post,id:'another'},{...post,revision:2,videoReviewedRevision:2},{...post,videoUrl:'https://www.youtube.com/watch?v=12345678901'}]){
  assert.equal(videoPlaybackPlan(changed,opts(post)).state,'consent-required');
 }
});
test('YouTube and TikTok produce fixed official player URLs with autoplay disabled',()=>{
 const post=approved();
 assert.deepEqual(videoPlaybackPlan(post,opts(post)),{state:'player',provider:'youtube',src:'https://www.youtube-nocookie.com/embed/AbCdEfGhI_1?autoplay=0&playsinline=1',sourceUrl:post.videoUrl,aspectRatio:'16:9',referrerPolicy:'strict-origin-when-cross-origin',autoplay:false});
 const tik=approved('https://www.tiktok.com/@demo/video/123456789');
 assert.equal(videoPlaybackPlan(tik,opts(tik)).src,'https://www.tiktok.com/player/v1/123456789?autoplay=0');
 assert.equal(videoPlaybackPlan(tik,opts(tik)).autoplay,false);
});
test('Meta requires official server resolution and never returns user-provided HTML',()=>{
 for(const url of ['https://www.facebook.com/reel/123456789','https://www.instagram.com/reel/AbCd_12-3/']){
  const post=approved(url);
  const plan=videoPlaybackPlan({...post,src:'https://evil.example',html:'<script>bad</script>'},opts(post));
  assert.equal(plan.state,'provider-resolution-required');
  assert.equal(plan.sourceUrl,url);
  assert.equal('src' in plan,false);
  assert.equal('html' in plan,false);
 }
});
test('noncanonical URLs cannot reach playback',()=>{
 for(const url of ['https://youtu.be/AbCdEfGhI_1','https://www.youtube.com/watch?v=AbCdEfGhI_1&si=tracking','https://vm.tiktok.com/demo/']){
  const post=approved(url);assert.equal(videoConsentKey(post),null);assert.equal(videoPlaybackPlan(post,opts(post)).state,'unavailable');
 }
});
