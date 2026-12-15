import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrivateMetaRenderRoutes} from '../community/server/meta-render-route.mjs';
const origin='https://noor.example',grant='a'.repeat(43),doc={body:'<html>private</html>'};
const issue={id:'post',revision:1,consent:true},exchange={grant,language:'fr',channelDigest:'b'.repeat(64)};
function req(body,{headers={},method='POST',raw=false}={}){
 return new Request(origin+'/api/community/meta-render',{method,headers:{Origin:origin,'Content-Type':'application/json',Authorization:'Bearer token-a',...headers},...(method==='POST'?{body:raw?body:JSON.stringify(body)}:{})});
}
function fixture(overrides={}){
 const calls=[];
 const routes=createPrivateMetaRenderRoutes({enabled:true,origin,
  allowRequest:async(r,p)=>{calls.push(['admit',p]);return true;},
  authenticate:async token=>{calls.push(['auth',token]);return {sessionId:'session-'+token,eligible:true,rulesAccepted:true};},
  service:{issue:async a=>{calls.push(['issue',a]);return {ok:true,grant,expiresAt:12345};},consume:async a=>{calls.push(['consume',a]);return {ok:true,document:{...doc,fixture:a.session},binding:{id:'post',revision:1,fixture:a.session}};}},
  createPrivateDelivery:async ({sessionId,channelDigest,binding})=>async d=>{calls.push(['deliver',sessionId,d,channelDigest]);return d.fixture===sessionId&&binding.fixture===sessionId;},...overrides});
 return {routes,calls};
}
test('request adapter preserves verified identity and returns no-store JSON',async()=>{
 const f=fixture(),r=await f.routes.issue(req(issue));
 assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);
 assert.equal(r.headers.get('referrer-policy'),'no-referrer');
 assert.deepEqual(await r.json(),{ok:true,grant,expiresAt:12345});
 assert.deepEqual(f.calls,[['admit','issue'],['auth','token-a'],['issue',{...issue,session:'session-token-a'}]]);
});
test('origin, fetch site, method, content type and bearer checks precede admission',async()=>{
 const f=fixture();
 for(const [request,status] of [[req(issue,{method:'GET'}),405],[req(issue,{headers:{Origin:'https://evil.example'}}),403],[req(issue,{headers:{'Sec-Fetch-Site':'cross-site'}}),403],[req(issue,{headers:{'Content-Type':'text/plain'}}),415],[req(issue,{headers:{Authorization:'invalid'}}),401]]){
  assert.equal((await f.routes.issue(request)).status,status);
 }
 assert.deepEqual(f.calls,[]);
});
test('admission and authentication failures prevent grant service invocation',async()=>{
 for(const [patch,status] of [[{enabled:false},503],[{allowRequest:async()=>false},429],[{authenticate:async()=>null},401],[{authenticate:async()=>({sessionId:'token-a',eligible:true,rulesAccepted:true})},401],[{authenticate:async()=>({sessionId:'session',eligible:false,rulesAccepted:true})},403],[{authenticate:async()=>({sessionId:'session',eligible:true,rulesAccepted:false})},403]]){
  const f=fixture(patch);assert.equal((await f.routes.issue(req(issue))).status,status);
  assert.equal(f.calls.some(c=>c[0]==='issue'),false);
 }
});
test('body cap checks actual bytes and declared length, rejects malformed UTF-8',async()=>{
 const f=fixture();
 for(const r of [req('é'.repeat(1100),{raw:true}),req(issue,{headers:{'Content-Length':'9999'}}),req(issue,{headers:{'Content-Length':'x'}}),req(new Uint8Array([0xc3,0x28]),{raw:true})]){
  assert.equal((await f.routes.issue(r)).status,400);
 }
 assert.equal(f.calls.some(c=>c[0]==='issue'),false);
});
test('concurrent private deliveries remain scoped to verified sessions',async()=>{
 const f=fixture();
 const results=await Promise.all([f.routes.exchange(req(exchange)),f.routes.exchange(req({...exchange,channelDigest:'c'.repeat(64)},{headers:{Authorization:'Bearer token-b'}}))]);
 for(const r of results){assert.equal(r.status,200);assert.deepEqual(await r.json(),{ok:true});}
 const deliveries=f.calls.filter(c=>c[0]==='deliver');
 assert.equal(deliveries.length,2);
 for(const [,session,d,channel] of deliveries){assert.equal(session,d.fixture);assert.equal(channel,session==='session-token-a'?'b'.repeat(64):'c'.repeat(64));}
 assert.equal((await f.routes.exchange(req({...exchange,session:'spoof'}))).status,403);
});
test('missing private delivery or failed dependency stays closed',async()=>{
 for(const patch of [{createPrivateDelivery:undefined},{createPrivateDelivery:async()=>null},{createPrivateDelivery:async()=>async()=>false}]){
  const f=fixture(patch);assert.equal((await f.routes.exchange(req(exchange))).status,503);
 }
});
