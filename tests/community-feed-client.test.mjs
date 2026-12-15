import test from 'node:test';
import assert from 'node:assert/strict';
import {createCommunityFeedClient,COMMUNITY_PILOT_ENABLED} from '../community/feed-client.mjs';
import {mountCommunityFeed} from '../community/feed-view.mjs';
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',at='2026-12-15T10:11:12.123456+00:00';
const row={post_id:id,category:'reminder',body:'<b>texte</b>',pseudonym:'Noor',created_at:at,like_count:3,comment_count:1,liked:false,revision:2,video_provider:'youtube',email:'private@example.test',video_url:'https://example.test'};
test('ordinary builds neither mount nor call a community API',async()=>{
 assert.equal(COMMUNITY_PILOT_ENABLED,false);
 assert.equal(mountCommunityFeed({doc:{getElementById:()=>assert.fail()},rpc:()=>assert.fail(),sessionKey:()=>assert.fail()}),null);
 assert.deepEqual(await createCommunityFeedClient({rpc:()=>assert.fail(),sessionKey:()=>assert.fail()}).feed(),{ok:false,code:'closed'});
});
test('feed maps only approved RPC columns and retains exact cursor precision',async()=>{
 const calls=[];const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data:[row]};}});
 const r=await client.feed({cursor:{id,createdAt:at}});
 assert.deepEqual(calls,[['list_feed_with_video',{page_size:20,before_time:at,before_id:id}]]);
 assert.deepEqual(r,{ok:true,value:{items:[{id,category:'reminder',body:'<b>texte</b>',pseudonym:'Noor',createdAt:at,likeCount:3,commentCount:1,liked:false,revision:2,videoProvider:'youtube'}],next:null}});
 assert.equal((await client.feed({cursor:{id:'wrong',createdAt:at}})).code,'invalid-cursor');
});
test('malformed records, duplicate IDs and invalid counters fail closed',async()=>{
 for(const data of [[row,row],[{...row,like_count:-1}],[{...row,video_provider:'evil'}],[{...row,revision:0}],[{...row,created_at:'tomorrow'}]]){
  const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async()=>({data})});
  assert.equal((await client.feed()).ok,false);
 }
});
test('session replacement, cancellation, offline and denial never return private data',async()=>{
 let key='one';let resolve;
 const client=createCommunityFeedClient({enabled:true,sessionKey:()=>key,rpc:()=>new Promise(r=>resolve=r)});
 const request=client.feed();key='two';resolve({data:[row]});assert.equal((await request).code,'canceled');
 const c=new AbortController();c.abort();assert.equal((await client.feed({signal:c.signal})).code,'canceled');
 assert.equal((await createCommunityFeedClient({enabled:true,sessionKey:()=>null,rpc:()=>assert.fail()}).feed()).code,'sign-in');
 assert.equal((await createCommunityFeedClient({enabled:true,sessionKey:()=>1,online:()=>false,rpc:()=>assert.fail()}).feed()).code,'offline');
 assert.equal((await createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async()=>({error:{code:'42501'}})}).feed()).code,'access-denied');
});
test('explicit like state and comments use fixed RPC arguments',async()=>{
 const calls=[];
 const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data:name==='set_like'?args.desired:[{comment_id:id,pseudonym:'Noor',body:'Salam',created_at:at}]};}});
 assert.deepEqual(await client.setLike({id,desired:true}),{ok:true,value:true});
 assert.deepEqual(await client.setLike({id,desired:true}),{ok:true,value:true});
 assert.equal((await client.comments({id})).value.items[0].body,'Salam');
 assert.deepEqual(calls,[['set_like',{target:id,desired:true}],['set_like',{target:id,desired:true}],['list_comments',{target:id,page_size:30,before_time:null,before_id:null}]]);
});
