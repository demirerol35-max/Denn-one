import test from 'node:test';
import assert from 'node:assert/strict';
import {createMetaRenderGrantService} from '../community/server/meta-render-grants.mjs';
const approved={id:'fixture',revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl:'https://www.facebook.com/reel/123456789'};
const args={session:'verified-session-a',id:'fixture',revision:1,consent:true};
function fixture(options={}){
 let time=100000,post=approved,remote=0,auth=0;
 const records=new Map();
 // Atomic in-memory fake: no production storage or sessions.
 const store={async insert(record){if(records.has(record.digest))return false;records.set(record.digest,record);return true;},async take({digest,sessionDigest,now}){
  const record=records.get(digest);
  if(!record||record.sessionDigest!==sessionDigest||record.expiresAt<=now)return null;
  records.delete(digest);return record;
 }};
 const service=createMetaRenderGrantService({enabled:true,store,now:()=>time,authorize:async()=>{auth++;return post;},resolveMeta:async p=>{remote++;return {state:'embed-available',provider:'facebook',sourceUrl:p.videoUrl};},appOrigin:'https://noor.example',embedOrigin:'https://isolated.example.net',...options});
 return {service,records,advance:ms=>{time+=ms;},setPost:p=>{post=p;},remote:()=>remote,auth:()=>auth};
}
test('grant requires consent, verified session and approved Meta revision, stores digest only',async()=>{
 const f=fixture();
 for(const patch of [{consent:false},{session:''},{revision:2},{id:'other'}])assert.equal((await f.service.issue({...args,...patch})).ok,false);
 assert.equal(f.remote(),0);
 const issued=await f.service.issue(args);
 assert.equal(issued.ok,true);assert.match(issued.grant,/^[A-Za-z0-9_-]{43}$/);
 const record=[...f.records.values()][0];
 assert.equal(issued.expiresAt,130000);
 assert.notEqual(record.digest,issued.grant);
 assert.notEqual(record.sessionDigest,args.session);
 assert.equal(JSON.stringify(record).includes(approved.videoUrl),false);
 assert.equal(JSON.stringify(record).includes(args.session),false);
});
test('wrong session cannot consume, exact session can consume once even concurrently',async()=>{
 const f=fixture(),issued=await f.service.issue(args);
 assert.equal((await f.service.consume({session:'verified-session-b',grant:issued.grant})).ok,false);
 assert.equal(f.remote(),0);
 const results=await Promise.all([f.service.consume({session:args.session,grant:issued.grant}),f.service.consume({session:args.session,grant:issued.grant})]);
 assert.equal(results.filter(r=>r.ok).length,1);assert.equal(f.remote(),1);
 assert.ok(results.find(r=>r.ok).document.body.includes('class="fb-video"'));
 const binding=results.find(r=>r.ok).binding;
 assert.equal(binding.id,approved.id);assert.equal(binding.revision,1);assert.equal(binding.expiresAt,130000);
 assert.match(binding.sessionDigest,/^[0-9a-f]{64}$/);assert.match(binding.keyDigest,/^[0-9a-f]{64}$/);
 assert.equal(JSON.stringify(binding).includes(args.session),false);
 assert.equal((await f.service.consume({session:args.session,grant:issued.grant})).ok,false);
});
test('expiry, removal, changed link or revision prevents remote resolution',async()=>{
 for(const patch of [{visible:false},{status:'removed'},{revision:2},{videoUrl:'https://www.facebook.com/reel/987654321'}]){
  const f=fixture(),issued=await f.service.issue(args);f.setPost({...approved,...patch});
  assert.equal((await f.service.consume({session:args.session,grant:issued.grant})).ok,false);
  assert.equal(f.remote(),0);
 }
 const f=fixture(),issued=await f.service.issue(args);f.advance(30000);
 assert.equal((await f.service.consume({session:args.session,grant:issued.grant})).ok,false);assert.equal(f.remote(),0);
});
test('rechecks after provider I/O and burns grant on late revocation',async()=>{
 let release;
 const f=fixture({resolveMeta:()=>new Promise(r=>release=r)});
 const issued=await f.service.issue(args);
 const pending=f.service.consume({session:args.session,grant:issued.grant});
 while(!release)await Promise.resolve();
 f.setPost({...approved,visible:false});
 release({state:'embed-available',provider:'facebook',sourceUrl:approved.videoUrl});
 assert.equal((await pending).ok,false);
 assert.equal((await f.service.consume({session:args.session,grant:issued.grant})).ok,false);
});
test('disabled service never stores or authorizes',async()=>{
 const f=fixture({enabled:false});
 assert.equal((await f.service.issue(args)).ok,false);assert.equal(f.records.size,0);assert.equal(f.auth(),0);
});
