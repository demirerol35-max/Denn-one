import test from 'node:test';
import assert from 'node:assert/strict';
import {generateRemoteKey,encryptRemoteExchange,decryptRemoteExchange,isEncryptedRemoteExchange} from '../remote-exams-crypto.mjs';
const assignment=JSON.stringify({version:1,kind:'deen-exam-assignment',assignmentId:'a'.repeat(32),surah:112,from:1,to:4,prompt:'continue'});
const result=JSON.stringify({version:1,kind:'deen-exam-result',assignmentId:'a'.repeat(32),score:75});
test('encrypted assignment and result roundtrip with independent random IVs',async()=>{
 const key=generateRemoteKey();assert.match(key,/^[a-f0-9]{64}$/);assert.notEqual(key,generateRemoteKey());
 for(const clear of [assignment,result]){
  const a=await encryptRemoteExchange(clear,key),b=await encryptRemoteExchange(clear,key);
  assert.ok(isEncryptedRemoteExchange(a));assert.notEqual(JSON.parse(a).iv,JSON.parse(b).iv);
  assert.equal(await decryptRemoteExchange(a,key),clear);
  assert.ok(!a.includes('assignmentId'));assert.ok(!a.includes(key));
 }
});
test('wrong keys and altered ciphertext, IV or format are rejected',async()=>{
 const key=generateRemoteKey(),raw=await encryptRemoteExchange(assignment,key),p=JSON.parse(raw);
 await assert.rejects(decryptRemoteExchange(raw,generateRemoteKey()),/remoteDecryptFailed/);
 await assert.rejects(decryptRemoteExchange(raw,'123'),/invalidRemoteKey/);
 const data=p.data.replace(/^./,p.data[0]==='A'?'B':'A');
 for(const patch of [{data},{iv:(p.iv[0]==='0'?'1':'0')+p.iv.slice(1)},{version:2},{cipher:'none'}])await assert.rejects(decryptRemoteExchange(JSON.stringify({...p,...patch}),key));
});
test('rejects invalid and oversized inputs without encryption or decryption',async()=>{
 const key=generateRemoteKey();
 for(const input of ['{}','not JSON','x'.repeat(32769)])await assert.rejects(encryptRemoteExchange(input,key),/invalidExchange/);
 await assert.rejects(decryptRemoteExchange('x'.repeat(46001),key),/invalidExchange/);
 assert.equal(isEncryptedRemoteExchange(assignment),false);
});
