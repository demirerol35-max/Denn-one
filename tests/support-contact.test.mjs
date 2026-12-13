import test from 'node:test';
import assert from 'node:assert/strict';
import {CONTACT_TARGETS,checkContact,changeContact,validContact} from '../scripts/check-support-contact.mjs';
const config={email:'dev@example.com',status:'pending-dedicated-address'};
const fixtures=()=>Object.fromEntries(Object.entries(CONTACT_TARGETS).map(([name,n])=>[name,Array(n).fill(config.email).join('\n')]));
test('development contact passes consistency but blocks release',()=>{
 assert.equal(checkContact(config,fixtures()),'pending-dedicated-address');
 assert.throws(()=>checkContact(config,fixtures(),{release:true}),/Release blocked/);
});
test('migration synchronizes all five targets and resets verification',()=>{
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
