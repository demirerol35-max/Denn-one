import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveVideoShareLink,isPublicVideoIPv4} from '../community/server/video-share-resolver.mjs';
const allow={enabled:true,authorized:true,consent:true};
const dns=async()=>['93.184.216.34']; // synthetic fixture, no real DNS lookup
test('direct links never require network and short links fail closed without all gates',async()=>{
 let calls=0;
 const options={resolveDNS:async()=>{calls++;return [];},readRedirect:async()=>{calls++;}};
 assert.equal((await resolveVideoShareLink('https://youtu.be/AbCdEfGhI_1',options)).ok,true);
 for(const gate of ['enabled','authorized','consent']){
  assert.deepEqual(await resolveVideoShareLink('https://vm.tiktok.com/Example/',{...allow,...options,[gate]:false}),{ok:false,code:'video-resolution-disabled'});
 }
 assert.equal(calls,0);
});
test('TikTok and Facebook links resolve via bounded same-provider redirects and discard tracking',async()=>{
 const fixtures=[
 ['https://vm.tiktok.com/Demo/?tracking=private','https://www.tiktok.com/@demo/video/123456789?tracking=private','tiktok','https://www.tiktok.com/@demo/video/123456789'],
 ['https://vt.tiktok.com/Demo/','https://www.tiktok.com/@demo/video/123456789','tiktok','https://www.tiktok.com/@demo/video/123456789'],
 ['https://www.tiktok.com/t/Demo/','/@demo/video/123456789','tiktok','https://www.tiktok.com/@demo/video/123456789'],
 ['https://fb.watch/Demo/','https://www.facebook.com/watch/?v=123456789&ref=private','facebook','https://www.facebook.com/watch/?v=123456789'],
 ['https://www.facebook.com/share/r/Demo/?mibextid=private','/reel/123456789','facebook','https://www.facebook.com/reel/123456789']
 ];
 for(const [raw,location,provider,url] of fixtures){
  let calls=0;
  const result=await resolveVideoShareLink(raw,{...allow,resolveDNS:dns,readRedirect:async(target,address,signal)=>{
   calls++;assert.equal(target.provider,provider);assert.equal(address,'93.184.216.34');assert.equal(new URL(target.url).search,'');assert.ok(signal);
   return {status:302,location};
  }});
  assert.equal(calls,1);assert.equal(result.ok,true,raw);assert.equal(result.value.url,url);
 }
 let hops=0;
 const result=await resolveVideoShareLink('https://vm.tiktok.com/Demo/',{...allow,resolveDNS:dns,readRedirect:async()=>({status:302,location:++hops===1?'https://vt.tiktok.com/Next/':'https://www.tiktok.com/@demo/video/123456789'})});
 assert.equal(result.ok,true);assert.equal(hops,2);
});
test('rejects local addresses and mixed DNS results before any connection',async()=>{
 for(const ip of ['0.0.0.0','10.0.0.1','127.0.0.1','169.254.169.254','172.16.0.1','192.168.0.1','100.64.0.1','192.0.2.1','198.18.0.1','198.51.100.1','203.0.113.1','224.0.0.1','255.255.255.255','::1','::ffff:127.0.0.1','not-ip'])assert.equal(isPublicVideoIPv4(ip),false,ip);
 assert.equal(isPublicVideoIPv4('93.184.216.34'),true);
 for(const addresses of [[],['127.0.0.1'],['93.184.216.34','10.1.1.1'],['::1']]){
  let calls=0;
  const result=await resolveVideoShareLink('https://vm.tiktok.com/Demo/',{...allow,resolveDNS:async()=>addresses,readRedirect:async()=>{calls++;}});
  assert.equal(result.ok,false);assert.equal(calls,0);
 }
});
test('redirects to arbitrary hosts, other providers, login, credentials and malformed paths are refused',async()=>{
 for(const location of ['https://evil.example/','https://127.0.0.1/','http://www.tiktok.com/@demo/video/123','//www.tiktok.com/@demo/video/123','https://www.tiktok.com:443/@demo/video/123','https://www.tiktok.com@evil.example/','https://www.facebook.com/reel/123','https://www.tiktok.com/login','https://www.tiktok.com/t/%2e%2e','https://vm.tiktok.com/../Demo/']){
  let calls=0;
  const result=await resolveVideoShareLink('https://vm.tiktok.com/Demo/',{...allow,resolveDNS:dns,readRedirect:async()=>{calls++;return {status:302,location};}});
  assert.equal(result.ok,false,location);assert.equal(calls,1);
 }
});
test('invalid starting paths, loops, long chains and missing redirect fail closed',async()=>{
 for(const raw of ['https://vm.tiktok.com/redirect/evil','https://www.facebook.com/share/r/abc/extra','https://vm.tiktok.com:443/Demo/','https://vm.tiktok.com/%44emo/']){
  let calls=0;assert.equal((await resolveVideoShareLink(raw,{...allow,resolveDNS:async()=>{calls++;return [];}})).ok,false);assert.equal(calls,0);
 }
 let hops=0;
 const resolve=readRedirect=>resolveVideoShareLink('https://vm.tiktok.com/Demo/',{...allow,resolveDNS:dns,readRedirect});
 assert.equal((await resolve(async()=>({status:302,location:'https://vm.tiktok.com/Demo/'}))).ok,false);
 assert.equal((await resolve(async()=>({status:302,location:'https://vm.tiktok.com/Next'+(++hops)+'/'}))).ok,false);assert.equal(hops,3);
 assert.equal((await resolve(async()=>({status:200,location:'https://www.tiktok.com/@demo/video/123'}))).ok,false);
 assert.equal((await resolve(async()=>{throw Error('failure');})).ok,false);
});
