import test from 'node:test';
import assert from 'node:assert/strict';
import {createVideoMountController} from '../community/video-mount-controller.mjs';
const selected={id:'fixture',revision:1,provider:'youtube'};
const approved={id:'fixture',revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl:'https://www.youtube.com/watch?v=AbCdEfGhI_1'};
function fixture(options={}){
 let children=[],calls=0;
 const container={replaceChildren(...value){children=value;}};
 const documentRef={createElement(tag){return {tag,attributes:{},setAttribute(key,value){this.attributes[key]=value;}};}};
 const controller=createVideoMountController({container,documentRef,enabled:true,authorize:async()=>{calls++;return approved;},...options});
 return {controller,children:()=>children,calls:()=>calls};
}
const open={consent:true,online:true,title:'Video fixture'};
test('mount only after explicit consent, connectivity and trusted revision authorization',async()=>{
 const f=fixture();f.controller.setPost(selected);
 assert.equal((await f.controller.open({online:true})).phase,'consent-required');
 assert.equal((await f.controller.open({consent:true})).phase,'offline');
 assert.equal(f.calls(),0);assert.equal(f.children().length,0);
 assert.equal((await f.controller.open(open)).phase,'mounted');
 assert.equal(f.calls(),1);
 const frame=f.children()[0];
 assert.equal(frame.tag,'iframe');
 assert.equal(frame.src,'https://www.youtube-nocookie.com/embed/AbCdEfGhI_1?autoplay=0&playsinline=1');
 assert.equal(frame.attributes.sandbox,'allow-scripts allow-same-origin allow-presentation');
 f.controller.close();assert.equal(f.children().length,0);
 const disabled=fixture({enabled:false});disabled.controller.setPost(selected);
 assert.equal((await disabled.controller.open(open)).phase,'disabled');assert.equal(disabled.calls(),0);
});
test('revoked, wrong revision, wrong provider and hostile URL never mount',async()=>{
 for(const patch of [{status:'removed'},{visible:false},{revision:2},{videoReviewedRevision:0},{id:'other'},{videoUrl:'https://evil.example'},{videoUrl:'https://www.facebook.com/reel/123'}]){
  const f=fixture({authorize:async()=>({...approved,...patch})});f.controller.setPost(selected);
  assert.equal((await f.controller.open(open)).phase,'unavailable');
  assert.equal(f.children().length,0);
 }
});
test('late authorization cannot mount after close or selecting a different post',async()=>{
 for(const action of [c=>c.close(),c=>c.setPost({...selected,revision:2})]){
  let finish,signal;
  const f=fixture({authorize:({signal:s})=>{signal=s;return new Promise(r=>finish=r);}});
  f.controller.setPost(selected);const pending=f.controller.open(open);
  assert.equal(f.controller.getState().phase,'checking');
  action(f.controller);assert.equal(signal.aborted,true);
  finish(approved);await pending;
  assert.equal(f.children().length,0);assert.equal(f.controller.getState().phase,'closed');
 }
});
test('revalidation removes mounted frame after revocation or authorization error',async()=>{
 let response=approved;
 const f=fixture({authorize:async()=>{if(response===null)throw Error('offline');return response;}});
 f.controller.setPost(selected);await f.controller.open(open);
 assert.equal((await f.controller.revalidate()).phase,'mounted');
 response={...approved,visible:false};
 assert.equal((await f.controller.revalidate()).phase,'unavailable');assert.equal(f.children().length,0);
 response=approved;await f.controller.open(open);response=null;
 assert.equal((await f.controller.revalidate()).phase,'unavailable');assert.equal(f.children().length,0);
});
test('Meta responses never inject remote HTML or arbitrary frames',async()=>{
 for(const provider of ['facebook','instagram']){
  const videoUrl=provider==='facebook'?'https://www.facebook.com/reel/123':'https://www.instagram.com/reel/AbCd_12-3/';
  let requests=0;
  const f=fixture({authorize:async()=>({...approved,videoUrl}),resolveMeta:async args=>{
   requests++;assert.equal(args.consent,true);assert.equal(args.revision,1);
   return {state:'embed-available',provider,html:'<script>bad</script>',src:'https://evil.example'};
  }});
  f.controller.setPost({...selected,provider});
  assert.equal((await f.controller.open(open)).phase,'meta-pending');
  assert.equal(requests,1);assert.equal(f.children().length,0);
 }
});

test('lost consent or connectivity clears an existing player',async()=>{
 const f=fixture();f.controller.setPost(selected);await f.controller.open(open);
 assert.equal(f.children().length,1);
 assert.equal((await f.controller.open({...open,online:false})).phase,'offline');
 assert.equal(f.children().length,0);
 await f.controller.open(open);
 assert.equal((await f.controller.open({...open,consent:false})).phase,'consent-required');
 assert.equal(f.children().length,0);
});
