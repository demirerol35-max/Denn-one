// Verify the exact vendored Cloudflare skill; never import or execute it.
import {createHash} from 'node:crypto';
import {lstatSync,readdirSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const repository='https://github.com/cloudflare/security-audit-skill';
const safePath=path=>typeof path==='string'&&path.length<=180&&path.split('/').every(part=>/^[A-Za-z0-9._-]+$/.test(part)&&part!=='.'&&part!=='..');
const hex=(text,length)=>typeof text==='string'&&text.length===length&&/^[a-f0-9]+$/.test(text);
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const gitBlob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const directory=path=>{if(!lstatSync(path).isDirectory())throw Error('Expected real directory in audit skill');return path;};

export function verifySecurityAuditSkill(root=fileURLToPath(new URL('../',import.meta.url))){
 const agents=directory(join(root,'.agents')),skills=directory(join(agents,'skills'));
 const skill=directory(join(skills,'security-audit')),lockPath=join(agents,'security-audit.lock.json');
 const lockStat=lstatSync(lockPath);
 if(!lockStat.isFile()||lockStat.size>128000)throw Error('Invalid audit skill lock file');
 const lock=JSON.parse(readFileSync(lockPath,'utf8'));
 if(lock.schema!==1||lock.repository!==repository||!hex(lock.ref,40)||lock.license!=='MIT'||!Array.isArray(lock.files)||lock.files.length<3||lock.files.length>150)throw Error('Invalid audit skill provenance');
 const expected=new Map();
 for(const entry of lock.files){
  const {path,source,gitBlobSha,sha256:hash,size,mode}=entry;
  const sourceExpected=['LICENSE','README.md'].includes(path)?path:'skills/security-audit/'+path;
  if(!safePath(path)||expected.has(path)||source!==sourceExpected||!hex(gitBlobSha,40)||!hex(hash,64)||!Number.isSafeInteger(size)||size<1||size>512000||!['100644','100755'].includes(mode))throw Error('Invalid or duplicate audit skill entry');
  expected.set(path,entry);
 }
 for(const required of ['LICENSE','README.md','SKILL.md'])if(!expected.has(required))throw Error('Required audit skill file is not locked');
 let count=0,totalBytes=0;
 function walk(dir,prefix=''){
  for(const name of readdirSync(dir)){
   const relative=prefix+name;
   if(!safePath(relative))throw Error('Unsafe audit skill path');
   const path=join(dir,name),stat=lstatSync(path);
   if(stat.isDirectory()){walk(path,relative+'/');continue;}
   if(!stat.isFile()||!expected.has(relative))throw Error('Unexpected non-regular or unlocked audit skill file: '+relative);
   const item=expected.get(relative);
   if(stat.size!==item.size)throw Error('Audit skill size mismatch: '+relative);
   const bytes=readFileSync(path);
   if(bytes.length!==item.size||sha256(bytes)!==item.sha256||gitBlob(bytes)!==item.gitBlobSha)throw Error('Audit skill hash mismatch: '+relative);
   if(process.platform!=='win32'&&Boolean(stat.mode&0o111)!==(item.mode==='100755'))throw Error('Audit skill mode mismatch: '+relative);
   totalBytes+=bytes.length;count++;expected.delete(relative);
  }
 }
 walk(skill);
 if(expected.size)throw Error('Missing audit skill files: '+expected.size);
 return {repository:lock.repository,ref:lock.ref,files:count,bytes:totalBytes};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  const verified=verifySecurityAuditSkill();
  console.log('Verified pinned Cloudflare security-audit skill: '+verified.files+' files, commit '+verified.ref);
 }catch(error){console.error('Audit skill verification failed: '+error.message);process.exitCode=1;}
}
