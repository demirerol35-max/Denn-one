import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,symlinkSync,chmodSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {verifySecurityAuditSkill} from '../scripts/verify-security-audit-skill.mjs';

function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'noor-security-audit-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const skill=join(root,'.agents','skills','security-audit');
 mkdirSync(skill,{recursive:true});
 const files=['LICENSE','README.md','SKILL.md'].map(path=>{
  const bytes=Buffer.from('fixture '+path);
  writeFileSync(join(skill,path),bytes,{mode:0o644});
  return {path,source:path==='SKILL.md'?'skills/security-audit/'+path:path,gitBlobSha:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha256:createHash('sha256').update(bytes).digest('hex'),size:bytes.length,mode:'100644'};
 });
 const lock={schema:1,repository:'https://github.com/cloudflare/security-audit-skill',ref:'a'.repeat(40),license:'MIT',files};
 const lockPath=join(root,'.agents','security-audit.lock.json'),save=()=>writeFileSync(lockPath,JSON.stringify(lock));
 save();
 return {root,skill,lock,save,lockPath};
}
test('installed official security-audit skill exactly matches its pinned inventory',()=>{
 const verified=verifySecurityAuditSkill();
 assert.ok(verified.files>=80);
 assert.match(verified.ref,/^[a-f0-9]{40}$/);
 assert.ok(verified.bytes>1000000);
});
test('integrity check detects a same-size modification without exposing contents',t=>{
 const {root,skill}=fixture(t),path=join(skill,'SKILL.md');
 const bytes=readFileSync(path);bytes[0]^=1;writeFileSync(path,bytes);
 assert.throws(()=>verifySecurityAuditSkill(root),/hash mismatch: SKILL\.md/);
});
test('inventory rejects extra and missing files',t=>{
 const {root,skill}=fixture(t);
 const extra=join(skill,'hidden.cjs');writeFileSync(extra,'unreviewed');
 assert.throws(()=>verifySecurityAuditSkill(root),/unlocked audit skill file/);
 rmSync(extra);rmSync(join(skill,'README.md'));
 assert.throws(()=>verifySecurityAuditSkill(root),/Missing audit skill files/);
});
test('inventory rejects symlinked files and forged traversal entries',t=>{
 const {root,skill,lock,save}=fixture(t);
 rmSync(join(skill,'SKILL.md'));symlinkSync(join(skill,'README.md'),join(skill,'SKILL.md'));
 assert.throws(()=>verifySecurityAuditSkill(root),/non-regular/);
 lock.files[2].path='../SKILL.md';save();
 assert.throws(()=>verifySecurityAuditSkill(root),/Invalid or duplicate/);
});
test('lock rejects duplicates and changed execution permissions',t=>{
 const {root,skill,lock,save}=fixture(t);
 lock.files.push(lock.files[2]);save();
 assert.throws(()=>verifySecurityAuditSkill(root),/Invalid or duplicate/);
 lock.files.pop();save();
 if(process.platform!=='win32'){
  chmodSync(join(skill,'SKILL.md'),0o755);
  assert.throws(()=>verifySecurityAuditSkill(root),/mode mismatch/);
 }
});
