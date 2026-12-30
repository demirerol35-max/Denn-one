// Noor Dev AI: read-only local development snapshot and focused test plan.
// No model, network, dependency install, automatic commit, or deployment.
import {execFileSync,spawnSync} from 'node:child_process';
import {lstatSync,realpathSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const TEST_PATH=/^(?:tests|privacy|push)\/[a-zA-Z0-9._-]+\.test\.(?:mjs|cjs)$/;
const DOC_PATH=/\.md$/i;
const SECURITY_AUDIT_PATH=/^(?:\.agents\/skills\/security-audit\/[^\\]+|\.agents\/security-audit\.lock\.json|scripts\/verify-security-audit-skill\.mjs|tests\/noor-security-audit\.test\.mjs|\.github\/workflows\/noor-security-audit\.yml)$/;
const testPaths=(...names)=>names.map(name=>'tests/'+name);
const recitationCI=['npm run test:recitation','Android build and tests (CI)'];
const rules=[
 {id:'provider-pilot',matches:/^(?:scripts\/noor-provider-plan\.mjs|tests\/noor-provider-plan\.test\.mjs)$/,tests:testPaths('noor-provider-plan.test.mjs','noor-dev.test.mjs'),remaining:['Noor security guard (CI)','Verify consent, actual free quota and data policies before any external model trial']},
 {id:'security-audit',matches:SECURITY_AUDIT_PATH,tests:testPaths('noor-security-audit.test.mjs','noor-dev.test.mjs'),remaining:['Noor security guard (CI)','Review audit tool provenance and scope before executing it']},
 {id:'audio-capture',matches:/^(?:recitation-capture\.mjs|native-recitation\.mjs|recitation-worklet\.js|android\/app\/src\/.*(?:NativeRecitation|MainActivity)\.kt)$/,tests:testPaths('native-recitation.test.mjs','recitation-capture.test.mjs'),remaining:recitationCI},
 {id:'live-mushaf',matches:/^(?:recitation-live-(?:panel|mushaf)\.(?:mjs|css)|data\/recitation-live-page-index\.json|tests\/noor-live-[a-z-]+\.(?:test\.mjs|spec\.cjs)|tests\/recitation-visual-preview\.test\.mjs|scripts\/verify-recitation-visual-preview\.mjs)$/,tests:testPaths('noor-live-loading.test.mjs','noor-live-scroll.test.mjs','noor-live-startup.test.mjs','noor-live-preference.test.mjs','noor-live-panel.test.mjs','noor-live-mushaf.test.mjs','recitation-visual-preview.test.mjs'),remaining:recitationCI},
 {id:'web-shell',matches:/^(?:vision\.html|index\.html|service-worker\.js|manifest\.webmanifest|scripts\/(?:csp-apply-hashes|csp-inline-hashes|stamp-web-shell)\.mjs|tests\/web-shell-(?:version|resilience)\.(?:test\.mjs|spec\.cjs)|playwright\.quran\.config\.cjs)$/,tests:testPaths('csp-inline-hashes.test.mjs','csp-script-policy.test.mjs','csp-network-policy.test.cjs','web-shell-version.test.mjs','web-shell-resilience.test.mjs','android-shell-version.test.mjs','branding.test.mjs','recitation-core.test.mjs','service-worker-push.test.cjs','recitation-cache-check.test.mjs','noor-live-startup.test.mjs'),remaining:['npm run test:recitation','npm run test:home','Quran offline reading (CI)','Android build and tests (CI)']},
 {id:'recitation-logic',matches:/^(?:recitation-(?:core|i18n|classic-match|review-ui)\.mjs)$/,tests:testPaths('recitation-core.test.mjs','recitation-language-coverage.test.mjs','recitation-classic-match.test.mjs','noor-intent-benchmark.test.mjs','noor-review-microphone.test.mjs','noor-question-input.test.mjs','noor-mic-candidate.test.mjs','noor-successor-independent.test.mjs'),remaining:recitationCI},
 {id:'recitation-shell',matches:/^(?:recitation-shell(?:-copy)?\.(?:mjs|css)|tests\/recitation-shell\.(?:test\.mjs|spec\.cjs)|tests\/fixtures\/recite-tools\.cjs)$/,tests:testPaths('recitation-shell.test.mjs','web-shell-version.test.mjs','noor-dev.test.mjs'),remaining:recitationCI},
 {id:'recitation-offline-model',matches:/^(?:recitation-(?:model-prep|v251-prep)\.mjs|tests\/recitation-v251-preparation-lock\.test\.mjs|vendor\/tilawa\/.*|tilawa-assets\/.*)$/,tests:testPaths('recitation-model-prep.test.mjs','recitation-cache-check.test.mjs','noor-live-loading.test.mjs','recitation-v251-preparation-lock.test.mjs','tilawa-runtime-cache.test.mjs'),remaining:[...recitationCI,'Quran offline reading (CI)']},
 {id:'network-csp',matches:/^(?:scripts\/(?:csp-network-policy\.cjs|csp-candidate-server\.py)|tests\/(?:csp-network-(?:policy\.test|observation\.spec)|csp-authenticated\.spec|csp-auth-backend\.test|fixtures\/csp-auth-backend|csp-candidate-server\.test|tilawa-runtime-offline\.spec|csp-media-offline\.spec|fixtures\/csp-silent-audio)\.cjs|playwright\.(?:network|quran)\.config\.cjs|\.github\/workflows\/(?:network-observation|quran-offline)\.yml|docs\/csp-network-inventory\.md)$/,tests:testPaths('csp-network-policy.test.cjs','csp-script-policy.test.mjs','csp-candidate-server.test.cjs','csp-auth-backend.test.cjs','csp-auth-sdk.test.mjs'),remaining:['Network origin observation (CI)','Quran offline reading (CI)','Review Android WebView and authenticated connectivity before enforcement']},
 {id:'account-cloud',matches:/^(?:account\.js|welcome\.js|vendor\/supabase\/.*|tests\/csp-auth-sdk\.test\.mjs|tests\/account-[a-z-]+\.test\.mjs)$/,tests:testPaths('csp-auth-backend.test.cjs','csp-auth-sdk.test.mjs','account-cloud-epoch.test.mjs','account-progress-save.test.mjs','account-session-regression.test.mjs','account-sdk-policy.test.mjs','android-oauth-callback-policy.test.mjs'),remaining:['npm run test:home','Network origin observation (CI)','Android build and tests (CI)','Authenticated backend and physical OAuth validation']},
 {id:'android-shell',matches:/^(?:android\/app\/src\/androidTest\/java\/com\/deenone\/prayers\/BundledRecitationAssetsTest\.kt|tests\/android-shell-version\.test\.mjs|\.github\/workflows\/android-ci\.yml)$/,tests:testPaths('android-shell-version.test.mjs','web-shell-version.test.mjs'),remaining:['Android build and tests (CI)']},
 {id:'android-test-artifact',matches:/^(?:scripts\/verify-android-test-artifact\.py|tests\/test_android_test_artifact\.py)$/,tests:testPaths('noor-dev.test.mjs'),remaining:['python3 -m unittest discover -s tests -p test_android_test_artifact.py','Verify successful signed Android workflow and independently expected APK provenance']},
 {id:'web-package',matches:/^(?:scripts\/package-web-beta\.py|tests\/web_beta_package_test\.py)$/,tests:testPaths('web-shell-version.test.mjs','web-shell-resilience.test.mjs'),remaining:['python3 -m unittest discover -s tests -p web_beta_package_test.py']},
 {id:'dev-tool',matches:/^scripts\/noor-dev\.mjs$/,tests:testPaths('noor-dev.test.mjs'),remaining:[]},
];
const sorted=items=>[...new Set(items)].sort();

export function safeTestFile(root,path){
 if(!TEST_PATH.test(path))return false;
 try{
  const canonicalRoot=realpathSync(root),file=join(canonicalRoot,path);
  // Only a regular, non-symlink test in this checkout may be selected.
  return lstatSync(file).isFile()&&realpathSync(file)===file;
 }catch{return false;}
}
export function planChecks(paths,exists){
 const changed=sorted(paths),groups=[],selected=new Set(),remaining=new Set();
 let unmappedCount=0,docs=0;
 for(const path of changed){
  if(DOC_PATH.test(path)&&!SECURITY_AUDIT_PATH.test(path)&&!path.includes('..')){docs++;continue;}
  let mapped=false;
  for(const rule of rules){
   if(!rule.matches.test(path))continue;
   groups.push(rule.id);rule.tests.forEach(p=>selected.add(p));
   rule.remaining.forEach(check=>remaining.add(check));mapped=true;
  }
  if(TEST_PATH.test(path)){selected.add(path);mapped=true;}
  if(!mapped)unmappedCount++;
 }
 const docsOnly=changed.length>0&&docs===changed.length;
 if(changed.length>docs)remaining.add('npm test');
 if(unmappedCount)remaining.add('Inspect unmapped changes and identify additional verification');
 if(changed.length)remaining.add('Verify actual GitHub workflow status after push');
 const missingTests=sorted([...selected].filter(path=>!exists(path)));
 const focusedTests=sorted([...selected].filter(path=>!missingTests.includes(path)));
 return {
  groups:sorted(groups),docsOnly,unmappedCount,focusedTests,missingTests,
  focusedReady:focusedTests.length>0&&missingTests.length===0,
  remainingChecks:sorted(remaining),
 };
}
function git(root,...args){
 return execFileSync('git',['-C',root,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:4*1024*1024});
}
const splitNul=value=>value.split('\0').filter(Boolean);
const validBase=value=>typeof value==='string'&&value.length<=160&&/^[A-Za-z0-9._/@~^+-]+$/.test(value)&&!value.startsWith('-');
export function collectSnapshot(root,base='HEAD'){
 if(!validBase(base))throw Error('Invalid comparison base');
 const here=realpathSync(root);
 if(realpathSync(git(here,'rev-parse','--show-toplevel').trim())!==here)throw Error('Noor Dev must run at its repository root');
 const head=git(here,'rev-parse','--verify','HEAD^{commit}').trim();
 const baseCommit=git(here,'rev-parse','--verify','--end-of-options',base+'^{commit}').trim();
 const branch=git(here,'rev-parse','--abbrev-ref','HEAD').trim();
 const tracked=sha=>splitNul(git(here,'diff','--name-only','--no-renames','-z',sha,'--'));
 const untracked=splitNul(git(here,'ls-files','--others','--exclude-standard','-z','--'));
 const changed=sorted([...tracked(baseCommit),...untracked]);
 const working=baseCommit===head?changed:sorted([...tracked(head),...untracked]);
 // No file contents, arbitrary filenames, remote URLs, environment or logs.
 return {
  branch,head,baseCommit,clean:working.length===0,changedCount:changed.length,untrackedCount:untracked.length,
  plan:planChecks(changed,path=>safeTestFile(here,path)),
 };
}
export function parseArgs(args){
 let base='HEAD',run=false,seenBase=false;
 for(let i=0;i<args.length;i++){
  if(args[i]==='--run'&&!run){run=true;continue;}
  if(args[i]==='--base'&&!seenBase&&validBase(args[i+1])){base=args[++i];seenBase=true;continue;}
  throw Error('Usage: node scripts/noor-dev.mjs [--base REF] [--run]');
 }
 return {base,run};
}
function main(){
 const {base,run}=parseArgs(process.argv.slice(2));
 const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
 const snapshot=collectSnapshot(root,base);
 console.log(JSON.stringify(snapshot,null,2));
 if(!run)return;
 const p=snapshot.plan;
 if(!p.focusedReady||!p.focusedTests.every(path=>safeTestFile(root,path))){
  console.error(snapshot.changedCount&&!p.docsOnly?'Focused execution unavailable; inspect missing/unmapped changes and run the required broader checks.':'No focused runtime checks selected; no test result claimed.');
  if(snapshot.changedCount&&!p.docsOnly)process.exitCode=2;
  return;
 }
 const start=Date.now();
 // A parent node:test process sets NODE_TEST_CONTEXT. Inheriting it
 // can make a nested runner skip the files and incorrectly exit zero.
 const env={...process.env};delete env.NODE_TEST_CONTEXT;
 const result=spawnSync(process.execPath,['--test',...p.focusedTests],{cwd:root,stdio:'inherit',env});
 const passed=result.status===0&&!result.error;
 console.log(JSON.stringify({focusedPassed:passed,files:p.focusedTests.length,elapsedMs:Date.now()-start,remainingChecks:p.remainingChecks}));
 process.exitCode=passed?0:1;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{main();}catch{console.error('Noor Dev: invalid arguments, unavailable Git checkout or failed local inspection. No checks certified.');process.exitCode=2;}
}
