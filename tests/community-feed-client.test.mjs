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

test('community rules require an explicit confirmation of the exact pilot version',async()=>{
 const calls=[];const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data:null};}});
 for(const input of [{version:'pilot-1'},{version:'pilot-2',confirmed:true},{version:'pilot-1',confirmed:false}])assert.equal((await client.acceptRules(input)).ok,false);
 assert.equal(calls.length,0);
 assert.deepEqual(await client.acceptRules({version:'pilot-1',confirmed:true}),{ok:true,value:true});
 assert.deepEqual(calls,[['accept_rules',{version:'pilot-1'}]]);
});
test('pseudonyms and drafts send only normalized permitted fields, never privileged data',async()=>{
 const calls=[];const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data:name==='set_pseudonym'?null:id};}});
 assert.deepEqual(await client.setPseudonym({value:'  Noor  ',role:'admin'}),{ok:true,value:true});
 assert.deepEqual(await client.createPost({draft:{category:'question',body:'  Salam  ',status:'approved',author_id:id}}),{ok:true,value:{id,status:'pending'}});
 assert.deepEqual(await client.createComment({id,draft:{body:'  Merci  ',role:'moderator'}}),{ok:true,value:{id,status:'pending'}});
 assert.deepEqual(calls,[['set_pseudonym',{value:'Noor'}],['create_post',{category:'question',body:'Salam'}],['create_comment',{target:id,body:'Merci'}]]);
});
test('invalid content and missing confirmation do not touch the server',async()=>{
 const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:()=>assert.fail('unexpected RPC')});
 for(const result of [await client.setPseudonym({value:'a@example.org'}),await client.createPost({draft:{category:'spam',body:'Hi'}}),await client.createPost({draft:{category:'question',body:'https://example.org'}}),await client.createComment({id:'invalid',draft:{body:'Hi'}}),await client.createComment({id,draft:{body:' '}})])assert.equal(result.ok,false);
});
test('ambiguous submissions never retry or produce a pending receipt',async()=>{
 let count=0;const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async()=>{count++;throw Error('response lost');}});
 const result=await client.createPost({draft:{category:'question',body:'Salam'}});
 assert.deepEqual(result,{ok:false,code:'unavailable'});assert.equal(count,1);
});
test('a late write result from an old session cannot be shown in a new account',async()=>{
 let owner='one',resolve;
 const client=createCommunityFeedClient({enabled:true,sessionKey:()=>owner,rpc:()=>new Promise(r=>resolve=r)});
 const pending=client.createComment({id,draft:{body:'Salam'}});
 owner='two';resolve({data:id});assert.deepEqual(await pending,{ok:false,code:'canceled'});
});

test('safety operations use opaque content identifiers and explicit confirmation',async()=>{
 const calls=[];const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data:name==='list_blocked'?[{block_token:id,pseudonym:'Noor',user_id:'private'}]:name==='unblock_member'?true:id};}});
 assert.equal((await client.blockAuthor({kind:'post',id})).ok,false);
 assert.equal((await client.reportContent({kind:'member',id,draft:{reason:'spam'},confirmed:true})).ok,false);
 assert.equal((await client.reportContent({kind:'comment',id,draft:{reason:'invalid'},confirmed:true})).ok,false);
 assert.equal(calls.length,0);
 assert.equal((await client.reportContent({kind:'comment',id,draft:{reason:'spam',details:'  Test  ',author_id:'private'},confirmed:true})).value,id);
 assert.equal((await client.blockAuthor({kind:'post',id,confirmed:true})).value,id);
 assert.deepEqual((await client.listBlocked()).value,[{handle:id,pseudonym:'Noor'}]);
 assert.equal((await client.unblock({handle:id,confirmed:true})).value,true);
 assert.deepEqual(calls,[['report_content',{kind:'comment',target:id,reason_code:'spam',detail:'Test'}],['block_content_author',{kind:'post',target:id}],['list_blocked',{}],['unblock_member',{handle:id}]]);
});
test('blocked list rejects duplicate or malformed opaque handles',async()=>{
 for(const data of [[{block_token:id,pseudonym:'Noor'},{block_token:id,pseudonym:'Other'}],[{block_token:'invalid',pseudonym:'Noor'}]]){
  const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async()=>({data})});
  assert.equal((await client.listBlocked()).ok,false);
 }
});

test('own content status uses a fixed author-scoped RPC and strips private fields',async()=>{
 const calls=[],entry={content_id:id,category:'question',body:'My pending post',status:'pending',revision:1,created_at:at,updated_at:at,author_id:'private'};
 const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data:[entry]};}});
 assert.deepEqual((await client.myContent({kind:'post'})).value,{items:[{id,category:'question',body:'My pending post',status:'pending',revision:1,createdAt:at,updatedAt:at}],next:null});
 assert.deepEqual(calls,[['my_content',{kind:'post',page_size:20,before_time:null,before_id:null}]]);
 assert.equal((await client.myContent({kind:'member'})).ok,false);
 assert.equal((await client.myContent({kind:'comment'})).ok,false);
});

test('author changes require confirmation and exact revision; never send author or approval',async()=>{
 const calls=[];const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data:args.expected_revision+1};}});
 assert.equal((await client.editOwn({kind:'post',id,revision:1,draft:{category:'question',body:'Test'}})).ok,false);
 assert.equal((await client.withdrawOwn({kind:'post',id,revision:0,confirmed:true})).ok,false);
 assert.equal((await client.editOwn({kind:'post',id,revision:1,draft:{category:'question',body:'https://example.test'},confirmed:true})).ok,false);
 assert.equal(calls.length,0);
 assert.deepEqual(await client.editOwn({kind:'post',id,revision:1,draft:{category:'question',body:' New ',status:'approved',author_id:'private'},confirmed:true}),{ok:true,value:{revision:2,status:'pending'}});
 assert.deepEqual(await client.withdrawOwn({kind:'comment',id,revision:2,confirmed:true}),{ok:true,value:{revision:3,status:'removed'}});
 assert.deepEqual(calls,[['edit_my_content',{kind:'post',target:id,expected_revision:1,new_body:'New',new_category:'question'}],['withdraw_my_content',{kind:'comment',target:id,expected_revision:2}]]);
});

test('moderation scope and revision-bound decisions are explicit and fail closed',async()=>{
 const calls=[];const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data:name==='my_moderator_scopes'?['posts']:name==='pending_posts'?[{post_id:id,revision:2,category:'question',body:'Review',pseudonym:'Noor',queue:'priority',created_at:at}]:null};}});
 assert.deepEqual((await client.moderatorScopes()).value,['posts']);
 assert.deepEqual((await client.moderationQueue({kind:'post'})).value,[{id,kind:'post',revision:2,body:'Review',pseudonym:'Noor',queue:'priority',createdAt:at,parentStatus:null}]);
 assert.equal((await client.reviewContent({kind:'post',id,revision:2,outcome:'approved',reason:'OK'})).ok,false);
 assert.equal((await client.reviewContent({kind:'post',id,revision:2,outcome:'approved',reason:' ',confirmed:true})).ok,false);
 assert.deepEqual(await client.reviewContent({kind:'post',id,revision:2,outcome:'approved',reason:' Reviewed ',confirmed:true}),{ok:true,value:true});
 assert.deepEqual(calls,[['my_moderator_scopes',{}],['pending_posts',{page_size:30}],['review_post',{target:id,expected_revision:2,outcome:'approved',reason:'Reviewed'}]]);
});

test('report review preserves server priority cursor and requires a reason and valid state transition',async()=>{
 const calls=[];const report={report_id:id,target_type:'post',target_id:id,reason_code:'spam',details:'Test',report_status:'open',content_body:'Example',content_status:'approved',priority:1,created_at:at,reporter_id:'private'};
 const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data:name==='list_reports'?[report]:true};}});
 const page=await client.moderationReports({cursor:{id,priority:0,createdAt:at}});
 assert.deepEqual(page.value,{items:[{id,targetType:'post',reason:'spam',details:'Test',status:'open',body:'Example',contentStatus:'approved',priority:1,createdAt:at}],next:null});
 assert.equal((await client.reviewReport({id,status:'reviewing',action:'reviewing',reason:'Test',confirmed:true})).ok,false);
 assert.equal((await client.reviewReport({id,status:'open',action:'resolved',reason:'',confirmed:true})).ok,false);
 assert.equal((await client.reviewReport({id,status:'open',action:'resolved',reason:'Test'})).ok,false);
 assert.deepEqual(await client.reviewReport({id,status:'open',action:'reviewing',reason:' Reviewed ',confirmed:true}),{ok:true,value:true});
 assert.deepEqual(await client.reviewReport({id,status:'reviewing',action:'dismissed',reason:'Checked',confirmed:true}),{ok:true,value:true});
 assert.deepEqual(calls,[['list_reports',{page_size:30,after_priority:0,after_time:at,after_id:id}],['review_report',{target:id,expected_status:'open',next_status:'reviewing',resolution:null,reason:'Reviewed'}],['review_report',{target:id,expected_status:'reviewing',next_status:'closed',resolution:'dismissed',reason:'Checked'}]]);
});
test('stale report transitions return false, not a confirmed decision',async()=>{
 const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async()=>({data:false})});
 assert.deepEqual(await client.reviewReport({id,status:'open',action:'resolved',reason:'Checked',confirmed:true}),{ok:true,value:false});
});

test('warnings, sanction proposals and independent founder decisions use distinct RPCs',async()=>{
 const calls=[];const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data:name==='pending_sanctions'?[{proposal_id:id,report_id:id,pseudonym:'Noor',kind:'temporary',duration_hours:24,reason:'Review',created_at:at}]:name==='decide_sanction'?true:id};}});
 assert.equal((await client.issueWarning({reportId:id,message:'Warning'})).ok,false);
 assert.equal((await client.proposeSanction({reportId:id,kind:'temporary',durationHours:721,reason:'Review',confirmed:true})).ok,false);
 assert.equal((await client.proposeSanction({reportId:id,kind:'permanent',durationHours:1,reason:'Review',confirmed:true})).ok,false);
 assert.equal(calls.length,0);
 assert.equal((await client.issueWarning({reportId:id,message:' Warning ',confirmed:true})).value,id);
 assert.equal((await client.proposeSanction({reportId:id,kind:'temporary',durationHours:24,reason:' Review ',confirmed:true})).value,id);
 assert.deepEqual((await client.pendingSanctions()).value,[{id,pseudonym:'Noor',kind:'temporary',durationHours:24,reason:'Review',createdAt:at}]);
 assert.equal((await client.decideSanction({id,outcome:'approved',reason:'Independent review',confirmed:true})).value,true);
 assert.deepEqual(calls,[['issue_warning',{target_report:id,message:'Warning'}],['propose_sanction',{target_report:id,kind:'temporary',duration_hours:24,reason:'Review'}],['pending_sanctions',{page_size:30}],['decide_sanction',{target:id,outcome:'approved',reason:'Independent review'}]]);
});
test('a denied founder queue and a stale founder decision never imply sanction success',async()=>{
 const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async name=>name==='pending_sanctions'?{error:{code:'42501'}}:{data:false}});
 assert.equal((await client.pendingSanctions()).code,'access-denied');
 assert.deepEqual(await client.decideSanction({id,outcome:'approved',reason:'Review',confirmed:true}),{ok:true,value:false});
});

test('personal appeals remain callable without feed eligibility; only confirmed exact decisions are sent',async()=>{
 const calls=[];const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data:name==='my_sanction_status'?{restricted:true,banned:true,suspendedUntil:null}:name==='my_warnings'?[{warning_id:id,message:'Warning',created_at:at}]:name==='my_sanction_decisions'?[{proposal_id:id,kind:'permanent',reason:'Reason',effective_until:null,created_at:at}]:name==='my_appeals'?[{appeal_id:id,proposal_id:id,explanation:'Review',status:'pending',review_reason:null,restriction_lifted:false,created_at:at,reviewed_at:null}]:id};}});
 assert.deepEqual((await client.mySanctionStatus()).value,{restricted:true,banned:true,suspendedUntil:null});
 assert.equal((await client.myWarnings()).value[0].message,'Warning');
 assert.equal((await client.mySanctionDecisions()).value[0].kind,'permanent');
 assert.equal((await client.myAppeals()).value[0].status,'pending');
 assert.equal((await client.submitAppeal({id,explanation:'Review'})).ok,false);
 assert.equal((await client.submitAppeal({id,explanation:'  Review  ',confirmed:true})).value,id);
 assert.deepEqual(calls.at(-1),['submit_appeal',{target:id,explanation:'Review'}]);
});
test('independent appeal queue preserves canReview and never treats false as success',async()=>{
 const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name)=>({data:name==='pending_appeals'?[{appeal_id:id,proposal_id:id,explanation:'Review',original_reason:'Reason',kind:'temporary',created_at:at,can_review:false}]:false})});
 assert.equal((await client.pendingAppeals()).value[0].canReview,false);
 assert.deepEqual(await client.reviewAppeal({id,outcome:'overturned',reason:'Review',confirmed:true}),{ok:true,value:false});
});

test('founder directory and role changes are limited to explicit server RPCs',async()=>{
 const calls=[];const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data:name==='moderator_directory'?[{member_id:id,pseudonym:'Noor',moderator:true,scopes:['posts'],eligible_for_role:true,email:'private@example.test'}]:true};}});
 assert.deepEqual((await client.moderatorDirectory({query:' Noor '})).value,{items:[{id,pseudonym:'Noor',moderator:true,scopes:['posts'],eligible:true}],next:null});
 assert.equal((await client.setModerator({id,enabled:true,reason:'Test'})).ok,false);
 assert.equal((await client.setModeratorScopes({id,scopes:['discipline'],reason:'Test',confirmed:true})).ok,false);
 assert.equal((await client.setModeratorScopes({id,scopes:['founder'],reason:'Test',confirmed:true})).ok,false);
 assert.deepEqual(await client.setModerator({id,enabled:false,reason:' Revoke ',confirmed:true}),{ok:true,value:true});
 assert.deepEqual(await client.setModeratorScopes({id,scopes:['reports','comments'],reason:' Assign ',confirmed:true}),{ok:true,value:true});
 assert.deepEqual(calls,[['moderator_directory',{exact_pseudonym:'Noor',page_size:30,after_id:null}],['set_moderator',{target:id,enabled:false,reason:'Revoke'}],['set_moderator_scopes',{target:id,requested:['comments','reports'],reason:'Assign'}]]);
});
test('directory denial and stale role changes do not become success',async()=>{
 const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async name=>name==='moderator_directory'?{error:{code:'42501'}}:{data:false}});
 assert.equal((await client.moderatorDirectory()).code,'access-denied');
 assert.deepEqual(await client.setModerator({id,enabled:true,reason:'Test',confirmed:true}),{ok:true,value:false});
});

test('video submission canonicalizes supported links and requires explicit confirmation',async()=>{
 const calls=[];const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data:id};}});
 const draft={category:'reminder',body:' Salam ',author_id:id,status:'approved'};
 for(const videoUrl of ['https://evil.test/video','https://vm.tiktok.com/abc','http://youtu.be/abcdefghijk','https://youtube.com.evil.test/watch?v=abcdefghijk']){
  assert.equal((await client.createVideoPost({draft,videoUrl,confirmed:true})).ok,false);
 }
 assert.equal((await client.createVideoPost({draft,videoUrl:'https://youtu.be/abcdefghijk'})).ok,false);
 assert.equal(calls.length,0);
 assert.deepEqual(await client.createVideoPost({draft,videoUrl:'https://youtu.be/abcdefghijk?si=tracking',confirmed:true}),{ok:true,value:{id,status:'pending'}});
 assert.deepEqual(calls,[['create_video_post',{category:'reminder',body:'Salam',video_url:'https://www.youtube.com/watch?v=abcdefghijk'}]]);
});
test('video queue validates canonical links and never copies private fields',async()=>{
 const video={post_id:id,revision:2,category:'reminder',body:'Salam',pseudonym:'Noor',queue:'manual',created_at:at,video_url:'https://www.instagram.com/reel/Abc_123/',email:'private@example.test'};
 let data=[video];const calls=[];
 const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data};}});
 assert.deepEqual(await client.pendingVideoPosts(),{ok:true,value:[{id,revision:2,category:'reminder',body:'Salam',pseudonym:'Noor',queue:'manual',createdAt:at,videoProvider:'instagram',videoUrl:video.video_url}]});
 assert.deepEqual(calls,[['pending_video_posts',{page_size:30}]]);
 for(const rows of [[video,video],[{...video,video_url:video.video_url+'?tracking=1'}],[{...video,video_url:'https://evil.test/'}],[{...video,queue:'standard'}],[{...video,revision:0}]]){
  data=rows;assert.equal((await client.pendingVideoPosts()).ok,false);
 }
});
test('video approval requires exact revision, canonical URL and manual viewing confirmation',async()=>{
 const calls=[];let data=null;
 const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data};}});
 const input={id,revision:2,videoUrl:'https://www.tiktok.com/@noor/video/1234',outcome:'approved',reason:' Verified ',confirmed:true,videoReviewed:true};
 for(const changes of [{videoReviewed:false},{videoReviewed:undefined},{confirmed:false},{revision:0},{videoUrl:input.videoUrl+'?x=1'},{reason:' '}])assert.equal((await client.reviewVideoPost({...input,...changes})).ok,false);
 assert.equal(calls.length,0);
 assert.deepEqual(await client.reviewVideoPost(input),{ok:true,value:true});
 assert.deepEqual(calls,[['review_video_post',{target:id,expected_revision:2,expected_video_url:input.videoUrl,outcome:'approved',reason:'Verified',video_reviewed:true}]]);
 assert.deepEqual(await client.reviewVideoPost({...input,outcome:'rejected',videoReviewed:false}),{ok:true,value:true});
 data=false;assert.equal((await client.reviewVideoPost(input)).ok,false);
});
test('video operations remain closed by default and ambiguous submission is not retried',async()=>{
 const draft={category:'question',body:'Salam'},videoUrl='https://www.facebook.com/reel/1234';
 const closed=createCommunityFeedClient({rpc:()=>assert.fail(),sessionKey:()=>assert.fail()});
 assert.equal((await closed.createVideoPost({draft,videoUrl,confirmed:true})).code,'closed');
 assert.equal((await closed.pendingVideoPosts()).code,'closed');
 let count=0;const client=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async()=>{count++;throw Error('lost response');}});
 assert.deepEqual(await client.createVideoPost({draft,videoUrl,confirmed:true}),{ok:false,code:'unavailable'});
 assert.equal(count,1);
});

test('video authorization requires consent, exact revision and canonical provider',async()=>{
 const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',url='https://www.youtube.com/watch?v=abcdefghijk';
 let data=url;const calls=[];
 const api=createCommunityFeedClient({enabled:true,sessionKey:()=>1,rpc:async(name,args)=>{calls.push([name,args]);return {data};}});
 const req={id,revision:2,provider:'youtube',consent:true};
 for(const changes of [{consent:false},{revision:0},{provider:'unknown'},{id:'invalid'}])assert.equal((await api.authorizeVideo({...req,...changes})).ok,false);
 assert.equal(calls.length,0);
 assert.deepEqual(await api.authorizeVideo(req),{ok:true,value:{id,revision:2,status:'approved',videoReviewedRevision:2,visible:true,videoUrl:url}});
 assert.deepEqual(calls,[['get_post_video_revision',{target:id,expected_revision:2}]]);
 data=null;assert.deepEqual(await api.authorizeVideo(req),{ok:true,value:null});
 for(const value of [url+'&tracking=1','https://www.tiktok.com/@noor/video/123','https://evil.test/']){data=value;assert.equal((await api.authorizeVideo(req)).ok,false);}
});
