import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto,createHash} from 'node:crypto';
import {createMetaRenderClient} from '../community/meta-render-client.mjs';
import {createMetaReaderRoute} from '../community/server/meta-reader-route.mjs';
import {createVideoMountController} from '../community/video-mount-controller.mjs';
import {createMetaRenderGrantService} from '../community/server/meta-render-grants.mjs';
import {createPrivateMetaRenderRoutes} from '../community/server/meta-render-route.mjs';
import {createMetaChannelRegistry,createMetaChannelDelivery} from '../community/server/meta-channel-registry.mjs';
import {createMetaPrivateTransport} from '../community/server/meta-private-transport.mjs';
const appOrigin='https://noor.example',embedOrigin='https://isolated.example.net';
const post={id:'fixture',revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl:'https://www.facebook.com/reel/123456789'};
const args={id:post.id,revision:1,consent:true,language:'fr'};
const proof='a'.repeat(43),token='fixture-access-token',hash=v=>createHash('sha256').update(v).digest('hex');
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
function onceStore(){
 const records=new Map();
 return {async insertOnce(r){if(records.has(r.channelDigest))return false;records.set(r.channelDigest,r);return true;},async takeOnce(key,now){const r=records.get(key);if(!r||r.used||r.expiresAt<=now)return null;records.set(key,{...r,used:true});return r;}};
}
function fullFixture(){
 const time=100000,records=new Map(),session='verified-session';
 let consent=true,current=post;
 const service=createMetaRenderGrantService({enabled:true,now:()=>time,store:{async insert(r){if(records.has(r.digest))return false;records.set(r.digest,r);return true;},async take({digest,sessionDigest,now}){const r=records.get(digest);if(!r||r.sessionDigest!==sessionDigest||r.expiresAt<=now)return null;records.delete(digest);return r;}},
  authorize:async()=>consent?current:null,resolveMeta:async p=>({state:'embed-available',provider:'facebook',sourceUrl:p.videoUrl}),appOrigin,embedOrigin});
 const registry=createMetaChannelRegistry({enabled:true,store:onceStore(),now:()=>time,authorize:async({sessionDigest})=>({eligible:sessionDigest===hash(session),rulesAccepted:true,consent,post:current})});
 const secret=Buffer.alloc(32,7),sender=createMetaPrivateTransport({enabled:true,secret,now:()=>time});
 const receiver=createMetaPrivateTransport({enabled:true,secret,store:onceStore(),authorizeClaim:registry.authorizeClaim,now:()=>time});
 const routes=createPrivateMetaRenderRoutes({enabled:true,origin:appOrigin,authenticate:async t=>t===token?{sessionId:session,eligible:true,rulesAccepted:true}:null,allowRequest:async()=>true,service,createPrivateDelivery:createMetaChannelDelivery({registry,transport:sender,sendEnvelope:receiver.accept})});
 const calls=[];
 const client=createMetaRenderClient({enabled:true,cryptoRef:webcrypto,getAccessToken:async()=>token,fetchImpl:async(path,init)=>{calls.push({path,body:JSON.parse(init.body)});const request=new Request(appOrigin+path,{...init,headers:{...init.headers,Origin:appOrigin}});return path.endsWith('/issue')?routes.issue(request):routes.exchange(request);}});
 const reader=createMetaReaderRoute({enabled:true,appOrigin,embedOrigin,transport:receiver,allowRequest:async()=>true});
 return {client,reader,calls,revoke:()=>{consent=false;},change:p=>{current=p;}};
}
const request=(value=proof,patch={})=>new Request(embedOrigin+'/community/meta-reader',{method:'POST',body:'proof='+value,headers:{Origin:appOrigin,'Content-Type':'application/x-www-form-urlencoded','Sec-Fetch-Dest':'iframe',...patch}});
test('full simulated client/server exchange delivers approved isolated document once',async()=>{
 const f=fullFixture(),prepared=await f.client(args);
 assert.equal(prepared.ok,true);assert.match(prepared.proof,/^[A-Za-z0-9_-]{43}$/);
 assert.deepEqual(f.calls.map(c=>c.path),['/api/community/meta-render/issue','/api/community/meta-render/exchange']);
 assert.equal(f.calls[1].body.channelDigest,hash(prepared.proof));
 assert.equal(JSON.stringify(f.calls).includes(prepared.proof),false);
 const r=await f.reader(request(prepared.proof));
 assert.equal(r.status,200);assert.equal(r.headers.get('referrer-policy'),'no-referrer');assert.match(await r.text(),/class="fb-video"/);
 assert.equal((await f.reader(request(prepared.proof))).status,403);
});
test('revocation and revision changes after exchange block reader delivery',async()=>{
 for(const change of [f=>f.revoke(),f=>f.change({...post,revision:2})]){
  const f=fullFixture(),prepared=await f.client(args);assert.equal(prepared.ok,true);change(f);
  assert.equal((await f.reader(request(prepared.proof))).status,403);
 }
});
test('reader rejects cookies, wrong origins, URL parameters, wrong destination and malformed body',async()=>{
 let claims=0;
 const route=createMetaReaderRoute({enabled:true,appOrigin,embedOrigin,transport:{claim:async()=>{claims++;return null;}},allowRequest:async()=>true});
 for(const r of [request(proof,{Cookie:'x=y'}),request(proof,{Authorization:'Bearer x'}),request(proof,{Origin:'https://evil.example'}),request(proof,{'Sec-Fetch-Dest':'document'}),request(proof+'&proof='+proof),request('x'.repeat(300)),new Request(embedOrigin+'/community/meta-reader?proof='+proof,{method:'POST',body:'proof='+proof,headers:{Origin:appOrigin,'Content-Type':'application/x-www-form-urlencoded'}})]){
  assert.notEqual((await route(r)).status,200);
 }
 assert.equal(claims,0);
});
test('client refuses hostile response, disabled state, cancellation and rate limits',async()=>{
 let calls=0;
 const fixture=extra=>createMetaRenderClient({enabled:true,cryptoRef:webcrypto,getAccessToken:async()=>token,fetchImpl:async()=>{calls++;return json({ok:true,grant:proof,expiresAt:12345,src:'https://evil.example'});},...extra});
 assert.equal((await fixture({enabled:false})(args)).ok,false);
 assert.equal((await fixture({})({...args,consent:false})).ok,false);
 const abort=new AbortController();abort.abort();assert.equal((await fixture({})({...args,signal:abort.signal})).ok,false);
 assert.equal(calls,0);
 assert.equal((await fixture({})(args)).ok,false);assert.equal(calls,1);
 assert.equal((await fixture({fetchImpl:async()=>json({},429)})(args)).code,'rate-limited');
});
test('existing mount controller submits only proof in isolated form and removes frame on revocation',async()=>{
 let children=[],submission=null,current=post;
 const container={replaceChildren(...nodes){children=nodes;}};
 const documentRef={createElement(tag){return {tag,attributes:{},setAttribute(k,v){this.attributes[k]=v;},append(node){this.input=node;},submit(){submission={action:this.action,target:this.target,method:this.method,name:this.input.name,value:this.input.value};},remove(){children=children.filter(x=>x!==this);}};}};
 const controller=createVideoMountController({container,documentRef,enabled:true,authorize:async()=>current,prepareMeta:async()=>({ok:true,proof}),metaReaderOrigin:embedOrigin,appOrigin});
 controller.setPost({id:post.id,revision:1,provider:'facebook'});
 assert.equal((await controller.open({consent:true,online:true,title:'fixture'})).phase,'mounted');
 assert.equal(children.length,1);assert.equal(children[0].attributes.sandbox,'allow-scripts allow-presentation');
 assert.equal(children[0].src,undefined);assert.equal(submission.action,embedOrigin+'/community/meta-reader');assert.equal(submission.method,'POST');assert.equal(submission.value,proof);assert.equal(submission.target,children[0].name);
 current={...post,visible:false};assert.equal((await controller.revalidate()).phase,'unavailable');assert.equal(children.length,0);
});
test('late Meta preparation cannot mount after closing the controller',async()=>{
 let finish,children=[];
 const controller=createVideoMountController({container:{replaceChildren(...nodes){children=nodes;}},enabled:true,authorize:async()=>post,prepareMeta:()=>new Promise(r=>finish=r),metaReaderOrigin:embedOrigin,appOrigin});
 controller.setPost({id:post.id,revision:1,provider:'facebook'});const pending=controller.open({consent:true,online:true,title:'fixture'});
 while(!finish)await Promise.resolve();controller.close();finish({ok:true,proof});await pending;
 assert.equal(controller.getState().phase,'closed');assert.equal(children.length,0);
});
