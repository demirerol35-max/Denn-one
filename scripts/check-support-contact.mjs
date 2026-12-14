// Keep published support links and the Android mailto allowlist aligned.
// Mailbox creation is confirmed by the owner; live send/receive still requires verification.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const CONTACT_FILE='scripts/support-contact.json';
export const CONTACT_TARGETS=Object.freeze({
  "privacy-policy.html": 4,
  "terms-of-use.html": 2,
  "delete-account.html": 2,
  "vision.html": 1,
  "android/app/src/main/java/com/deenone/prayers/MainActivity.kt": 2,
  "tests/home-v2.spec.cjs": 2
});
export function validContact(email){
 return typeof email==='string'&&email.length<=254&&/^[a-z0-9][a-z0-9._+-]{0,63}@[a-z0-9][a-z0-9-]*(?:\.[a-z0-9][a-z0-9-]*)*\.[a-z]{2,63}$/.test(email)&&!email.includes('..');
}
export function checkContact(config,sources,{release=false}={}){
 if(!config||!validContact(config.email)||!['pending-dedicated-address','configured-unverified','verified-dedicated'].includes(config.status))throw Error('Invalid support contact configuration');
 for(const [name,count] of Object.entries(CONTACT_TARGETS)){
  const body=sources[name];
  if(typeof body!=='string'||body.split(config.email).length-1!==count)throw Error('Support contact mismatch: '+name);
 }
 if(release&&config.status!=='verified-dedicated')throw Error('Release blocked: dedicated support address not yet verified');
 return config.status;
}
export function changeContact(config,sources,newEmail){
 checkContact(config,sources);
 if(!validContact(newEmail)||newEmail===config.email)throw Error('Supply a different valid lowercase email address');
 const changed=Object.fromEntries(Object.keys(CONTACT_TARGETS).map(name=>[name,sources[name].replaceAll(config.email,newEmail)]));
 const next={email:newEmail,status:'configured-unverified'};
 checkContact(next,changed);
 return {config:next,sources:changed};
}
function run(args){
 const read=name=>fs.readFileSync(path.join(root,name),'utf8');
 const config=JSON.parse(read(CONTACT_FILE));
 const sources=Object.fromEntries(Object.keys(CONTACT_TARGETS).map(name=>[name,read(name)]));
 if(args.length===2&&args[0]==='--set'){
  const next=changeContact(config,sources,args[1]);
  // All sources are checked before any write. Review git diff and rerun checks before committing.
  for(const [name,body] of Object.entries(next.sources))fs.writeFileSync(path.join(root,name),body);
  fs.writeFileSync(path.join(root,CONTACT_FILE),JSON.stringify(next.config,null,2)+'\n');
  console.log('Dedicated address configured, verification still required.');
 }else if(args.length===1&&['--check','--release'].includes(args[0])){
  const status=checkContact(config,sources,{release:args[0]==='--release'});
  console.log('Support contact consistency: '+status);
 }else throw Error('Usage: node scripts/check-support-contact.mjs --check | --release | --set <new-email>');
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 try{run(process.argv.slice(2))}catch(error){console.error(error.message);process.exitCode=1}
}
