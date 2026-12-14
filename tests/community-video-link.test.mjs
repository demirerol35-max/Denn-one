import test from 'node:test';
import assert from 'node:assert/strict';
import {parseVideoLink,videoAttachment,VIDEO_PROVIDERS} from '../community/video-link.mjs';
test('four providers canonicalize direct public video URL shapes without tracking parameters',()=>{
 const fixtures=[
 ['https://www.youtube.com/watch?v=AbCdEfGhI_1&si=tracking','youtube','AbCdEfGhI_1','https://www.youtube.com/watch?v=AbCdEfGhI_1','video'],
 ['https://youtu.be/AbCdEfGhI_1?si=x','youtube','AbCdEfGhI_1','https://www.youtube.com/watch?v=AbCdEfGhI_1','video'],
 ['https://youtube.com/shorts/AbCdEfGhI_1','youtube','AbCdEfGhI_1','https://www.youtube.com/shorts/AbCdEfGhI_1','shorts'],
 ['https://www.tiktok.com/@demo/video/1234567890123456789?_t=x','tiktok','1234567890123456789','https://www.tiktok.com/@demo/video/1234567890123456789','video'],
 ['https://m.facebook.com/demo/videos/123456789/?ref=x','facebook','123456789','https://www.facebook.com/watch/?v=123456789','video'],
 ['https://www.facebook.com/reel/123456789','facebook','123456789','https://www.facebook.com/reel/123456789','reel'],
 ['https://www.facebook.com/watch/?v=123456789','facebook','123456789','https://www.facebook.com/watch/?v=123456789','video'],
 ['https://www.instagram.com/reel/AbCd_12-3/?igsh=x','instagram','AbCd_12-3','https://www.instagram.com/reel/AbCd_12-3/','reel'],
 ['https://instagram.com/p/AbCd_12-3/','instagram','AbCd_12-3','https://www.instagram.com/p/AbCd_12-3/','post']
 ];
 for(const [input,provider,id,url,format] of fixtures){
   assert.deepEqual(parseVideoLink(input),{ok:true,value:{provider,id,url,format}},input);
   const canonical=parseVideoLink(url);
   assert.equal(canonical.ok,true);
   assert.equal(canonical.value.url,url);
 }
 assert.deepEqual(VIDEO_PROVIDERS,['youtube','tiktok','facebook','instagram']);
});
test('rejects hostile hosts, non-HTTPS, userinfo, malformed paths and ambiguous IDs',()=>{
 for(const value of [
 null,{},42,'','http://youtube.com/watch?v=AbCdEfGhI_1','javascript:alert(1)',
 'https://youtube.com.evil.example/watch?v=AbCdEfGhI_1','https://evil.example/?next=https://youtube.com/watch?v=AbCdEfGhI_1',
 'https://youtube.com@evil.example/watch?v=AbCdEfGhI_1','https://evil@youtube.com/watch?v=AbCdEfGhI_1',
 'https://www.youtube.com:443/watch?v=AbCdEfGhI_1','https://www.youtube.com./watch?v=AbCdEfGhI_1',
 'https://www.youtube.com/watch?v=AbCdEfGhI_1&v=12345678901','https://youtube.com/watch?v=bad',
 'https://youtube.com/redirect?q=https://evil.example','https://youtube.com/foo/../watch?v=AbCdEfGhI_1',
 'https://youtube.com/%77atch?v=AbCdEfGhI_1','https://youtube.com\\@evil.example/watch?v=AbCdEfGhI_1',
 'https://www.tiktok.com/@demo/photo/123456789','https://www.tiktok.com/@demo/video/1/evil',
 'https://instagram.com/reel/AbCd%2F123/','https://instagram.com/stories/demo/123','https://facebook.com/login',
 '<iframe src="https://youtube.com/embed/AbCdEfGhI_1"></iframe>',
 'https://youtube.com/watch?v=AbCdEfGhI_1\n&x=1','https://youtube.com/watch?v=AbCdEfGhI_1&x='+'x'.repeat(2048)
 ])assert.equal(parseVideoLink(value).ok,false,String(value));
});
test('redirect links are refused with explicit resolution requirement, not fetched',()=>{
 for(const input of ['https://vm.tiktok.com/ZExample/','https://vt.tiktok.com/ZExample/','https://www.tiktok.com/t/ZExample/','https://fb.watch/Example/','https://www.facebook.com/share/r/Example/'])
   assert.deepEqual(parseVideoLink(input),{ok:false,code:'video-link-needs-resolution'});
});
test('optional attachment never accepts arbitrary object or player HTML',()=>{
 for(const value of [undefined,null,''])assert.deepEqual(videoAttachment(value),{ok:true,value:null});
 assert.equal(videoAttachment({provider:'youtube',id:'AbCdEfGhI_1',url:'https://evil.example'}).ok,false);
 assert.equal(videoAttachment('https://youtu.be/AbCdEfGhI_1').ok,true);
});
