import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CONTACT_TARGETS,checkContact,changeContact,validContact} from '../scripts/check-support-contact.mjs';
const config={email:'dev@example.com',status:'pending-dedicated-address'};
const fixtures=()=>Object.fromEntries(Object.entries(CONTACT_TARGETS).map(([name,n])=>[name,Array(n).fill(config.email).join('\n')]));
test('development contact passes consistency but blocks release',()=>{
 assert.equal(checkContact(config,fixtures()),'pending-dedicated-address');
 assert.throws(()=>checkContact(config,fixtures(),{release:true}),/Release blocked/);
});
test('migration synchronizes every contact target and resets verification',()=>{
 const next=changeContact(config,fixtures(),'support@example.org');
 assert.equal(next.config.status,'configured-unverified');
 for(const body of Object.values(next.sources)){assert.ok(body.includes('support@example.org'));assert.ok(!body.includes(config.email))}
 assert.throws(()=>checkContact(next.config,next.sources,{release:true}),/Release blocked/);
 assert.equal(checkContact({...next.config,status:'verified-dedicated'},next.sources,{release:true}),'verified-dedicated');
});
test('wrong addresses, missing occurrences and query injection are rejected',()=>{
 for(const bad of ['a','support@example.org?bcc=a@b.com','x@example.org\n','X@example.org','x..x@example.org'])assert.equal(validContact(bad),false);
 const sources=fixtures();sources['delete-account.html']='mismatch';assert.throws(()=>checkContact(config,sources),/mismatch/);
 assert.throws(()=>changeContact(config,fixtures(),config.email));
});

test('Android mailto handling remains restricted to exact official recipients and pages',()=>{
 const body=readFileSync(new URL('../android/app/src/main/java/com/deenone/prayers/MainActivity.kt',import.meta.url),'utf8');
 const config=JSON.parse(readFileSync(new URL('../scripts/support-contact.json',import.meta.url),'utf8'));
 assert.ok(body.includes('request.isForMainFrame && request.hasGesture() && uri.scheme == "mailto"'));
 assert.ok(body.includes('source.port == -1 && source.userInfo == null'));
 assert.ok(body.includes('mailto:'+config.email+'?subject=Noor%20Al-Imene%20-%20Account%20deletion'));
 assert.ok(body.includes('source.path == "/Denn-one/delete-account.html"'));
 assert.ok(body.includes('mailto:'+config.email+'?subject=Noor%20Al-Imene%20-%20Contact'));
 assert.ok(body.includes('source.path == "/Denn-one/vision.html"'));
});
