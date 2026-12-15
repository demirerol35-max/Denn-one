import test from 'node:test';
import assert from 'node:assert/strict';
import {createMetaRenderExchange} from '../community/server/meta-render-exchange.mjs';
const origin='https://noor.example',grant='a'.repeat(43),document={body:'<html>private</html>',headers:{'Cache-Control':'no-store'}};
const binding={id:'post',revision:2,sessionDigest:'c'.repeat(64),keyDigest:'d'.repeat(64),expiresAt:12345};
const issueBody={id:'post',revision:2,consent:true},exchangeBody={grant,language:'fr',channelDigest:'b'.repeat(64)};
const req=(body,patch={})=>({method:'POST',origin,contentType:'application/json',body:JSON.stringify(body),...patch});
function fixture(overrides={}){
 const calls=[];
 const boundary=createMetaRenderExchange({enabled:true,appOrigin:origin,admit:async(r,p)=>{calls.push(['admit',p]);return true;},verifySession:async()=>{calls.push(['verify']);return 'verified-session';},service:{issue:async a=>{calls.push(['issue',a]);return {ok:true,grant,expiresAt:12345,ignored:'private'};},consume:async a=>{calls.push(['consume',a]);return {ok:true,document,binding};}},deliverDocument:async(d,channel,b)=>{calls.push(['deliver',d,channel,b]);return true;},...overrides});
 return {boundary,calls};
}
test('issue uses verified session only and exposes only the intended result',async()=>{
 const f=fixture();
 assert.deepEqual(await f.boundary.issue(req(issueBody)),{ok:true,grant,expiresAt:12345});
 assert.deepEqual(f.calls,[['admit','issue'],['verify'],['issue',{...issueBody,session:'verified-session'}]]);
});
test('rejects spoofed identity, wrong origin, method, content type and oversized bodies',async()=>{
 const f=fixture();
 for(const r of [req({...issueBody,session:'victim'}),req({...issueBody,userId:'victim'}),req({...issueBody,revision:0}),req({...issueBody,consent:false}),req(issueBody,{origin:'https://evil.example'}),req(issueBody,{origin:null}),req(issueBody,{method:'GET'}),req(issueBody,{contentType:'text/plain'}),req(issueBody,{body:'x'.repeat(2049)}),req(issueBody,{body:'{bad'})]){
  assert.equal((await f.boundary.issue(r)).ok,false);
 }
 assert.equal(f.calls.some(c=>c[0]==='verify'||c[0]==='issue'),false);
});
test('exchange delivers document only to private handoff; no grant or HTML returned',async()=>{
 const f=fixture();
 assert.deepEqual(await f.boundary.exchange(req(exchangeBody)),{ok:true});
 assert.deepEqual(f.calls,[['admit','exchange'],['verify'],['consume',{grant,language:'fr',session:'verified-session'}],['deliver',document,exchangeBody.channelDigest,binding]]);
 assert.equal((await f.boundary.exchange(req({...exchangeBody,session:'spoof'}))).ok,false);
 assert.equal((await f.boundary.exchange(req({...exchangeBody,language:'xx'}))).ok,false);
 assert.equal((await f.boundary.exchange(req({...exchangeBody,channelDigest:'raw-secret'}))).ok,false);
 assert.equal((await f.boundary.exchange(req({grant,language:'fr'}))).ok,false);
});
test('gateway and authentication deny before service or handoff',async()=>{
 for(const patch of [{enabled:false},{admit:async()=>false},{admit:async()=>{throw Error('offline');}},{verifySession:async()=>null},{verifySession:async()=>{throw Error('offline');}}]){
  const f=fixture(patch);
  assert.equal((await f.boundary.exchange(req(exchangeBody))).ok,false);
  assert.equal(f.calls.some(c=>c[0]==='consume'||c[0]==='deliver'),false);
 }
});
test('invalid grants, missing dependencies and failed handoff fail closed',async()=>{
 for(const patch of [{deliverDocument:async()=>false},{deliverDocument:async()=>{throw Error('offline');}},{deliverDocument:undefined},{service:{issue:async()=>({ok:true,grant:'bad'}),consume:async()=>({ok:false})}}]){
  const f=fixture(patch);
  assert.equal((await f.boundary.exchange(req(exchangeBody))).ok,false);
 }
 const f=fixture();
 assert.equal((await f.boundary.exchange(req({...exchangeBody,grant:'bad'}))).ok,false);
 assert.equal(f.calls.some(c=>c[0]==='consume'),false);
});
