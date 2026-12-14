import test from 'node:test';
import assert from 'node:assert/strict';
import {createMetaEmbedDocument} from '../community/server/meta-embed-document.mjs';
import {videoConsentKey} from '../community/video-player.mjs';
const approved=(videoUrl)=>({id:'demo',revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl});
const fb=approved('https://www.facebook.com/watch/?v=123456789');
const ig=approved('https://www.instagram.com/reel/AbCd_12-3/');
const opts=(post,provider)=>({enabled:true,online:true,consentKey:videoConsentKey(post),appOrigin:'https://noor.example',embedOrigin:'https://isolated.example.net',availability:{state:'embed-available',provider,sourceUrl:post.videoUrl,html:'<script src="https://evil.example/x.js"></script>',src:'https://evil.example'}});
test('Meta rendering requires a distinct HTTPS origin, exact revision and matching availability',()=>{
 assert.equal(createMetaEmbedDocument(fb),null);
 for(const patch of [{enabled:false},{online:false},{consentKey:null},{appOrigin:'http://noor.example'},{appOrigin:'https://evil.example/path'},{embedOrigin:'https://noor.example:8443'},{embedOrigin:'https://noor.example'},{availability:{state:'unavailable'}},{availability:{state:'embed-available',provider:'instagram',sourceUrl:fb.videoUrl}},{availability:{state:'embed-available',provider:'facebook',sourceUrl:'https://www.facebook.com/reel/123'}}]){
  assert.equal(createMetaEmbedDocument(fb,{...opts(fb,'facebook'),...patch}),null);
 }
 for(const patch of [{visible:false},{status:'removed'},{revision:2},{videoReviewedRevision:2},{videoUrl:'https://evil.example'}]){
  assert.equal(createMetaEmbedDocument({...fb,...patch},opts(fb,'facebook')),null);
 }
});
test('Facebook uses only the official SDK and local markup, no external HTML',()=>{
 const doc=createMetaEmbedDocument(fb,opts(fb,'facebook'));
 assert.ok(doc);assert.equal(doc.provider,'facebook');
 assert.match(doc.body,/class="fb-video"/);
 assert.ok(doc.body.includes('data-href="'+fb.videoUrl+'"'));
 assert.match(doc.body,/data-autoplay="false"/);
 assert.match(doc.body,/https:\/\/connect\.facebook\.net\/fr_FR\/sdk\.js/);
 assert.equal(doc.body.includes('evil.example'),false);
 assert.equal(doc.body.includes('embed_html'),false);
 const csp=doc.headers['Content-Security-Policy'];
 assert.ok(csp.includes("default-src 'none'"));
 assert.ok(csp.includes('frame-ancestors https://noor.example'));
 assert.ok(csp.includes('sandbox allow-scripts allow-presentation;'));
 assert.ok(!csp.includes('allow-same-origin'));
 assert.ok(!csp.includes('allow-popups'));
 assert.ok(!csp.includes('allow-top-navigation'));
 assert.ok(!csp.includes("'unsafe-eval'"));
 assert.equal(doc.headers['Cache-Control'],'no-store, private');
 assert.match(doc.headers['Permissions-Policy'],/autoplay=\(\)/);
});
test('Instagram uses a local blockquote and official script, with localized direction',()=>{
 const doc=createMetaEmbedDocument(ig,{...opts(ig,'instagram'),language:'ar'});
 assert.ok(doc.body.includes('<html lang="ar" dir="rtl">'));
 assert.ok(doc.body.includes('data-instgrm-permalink="'+ig.videoUrl+'"'));
 assert.ok(doc.body.includes('https://www.instagram.com/embed.js'));
 assert.ok(!doc.body.includes('evil.example'));
 assert.ok(!doc.body.includes('connect.facebook.net'));
 assert.ok(doc.headers['Content-Security-Policy'].includes('script-src https://www.instagram.com;'));
 for(const language of ['fr','en','tr','de','ar']){
  assert.ok(createMetaEmbedDocument(ig,{...opts(ig,'instagram'),language}).body.includes('lang="'+language+'"'));
 }
 const malicious=createMetaEmbedDocument(ig,{...opts(ig,'instagram'),language:'"><script>bad</script>'});
 assert.ok(malicious.body.includes('lang="fr"'));
 assert.ok(!malicious.body.includes('<script>bad</script>'));
});
