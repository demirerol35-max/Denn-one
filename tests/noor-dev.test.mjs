import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,copyFileSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {planChecks,collectSnapshot,parseArgs,safeTestFile} from '../scripts/noor-dev.mjs';

const all=()=>true;
test('capture changes select only relevant first-pass checks and retain full and Android gates',()=>{
 const plan=planChecks(['native-recitation.mjs','recitation-capture.mjs'],all);
 assert.deepEqual(plan.groups,['audio-capture']);
 assert.deepEqual(plan.focusedTests,['tests/native-recitation.test.mjs','tests/recitation-capture.test.mjs']);
 assert.ok(plan.remainingChecks.includes('npm test'));
 assert.ok(plan.remainingChecks.includes('npm run test:recitation'));
 assert.ok(plan.remainingChecks.includes('Android build and tests (CI)'));
 assert.equal(plan.unmappedCount,0);
});
test('Mushaf and shell changes deduplicate checks; changed test is included',()=>{
 const plan=planChecks(['vision.html','recitation-live-panel.mjs','tests/noor-live-loading.test.mjs'],all);
 assert.ok(plan.groups.includes('live-mushaf'));
 assert.ok(plan.groups.includes('web-shell'));
 assert.ok(plan.focusedTests.includes('tests/noor-live-startup.test.mjs'));
 assert.ok(plan.focusedTests.includes('tests/csp-script-policy.test.mjs'));
 assert.ok(plan.focusedTests.includes('tests/noor-live-loading.test.mjs'));
 assert.ok(plan.focusedTests.includes('tests/noor-live-preference.test.mjs'));
 assert.equal(new Set(plan.focusedTests).size,plan.focusedTests.length);
});
test('shell changes also run branding and recitation release compatibility checks',()=>{
 const plan=planChecks(['service-worker.js','scripts/stamp-web-shell.mjs'],all);
 assert.ok(plan.focusedTests.includes('tests/branding.test.mjs'));
 assert.ok(plan.focusedTests.includes('tests/android-shell-version.test.mjs'));
 assert.ok(plan.focusedTests.includes('tests/recitation-core.test.mjs'));
 assert.ok(plan.remainingChecks.includes('npm test'));
});
test('Android packaged shell validation has a cheap preflight and retains the emulator gate',()=>{
 const plan=planChecks(['android/app/src/androidTest/java/com/deenone/prayers/BundledRecitationAssetsTest.kt','.github/workflows/android-ci.yml'],all);
 assert.deepEqual(plan.groups,['android-shell']);
 assert.ok(plan.focusedTests.includes('tests/android-shell-version.test.mjs'));
 assert.ok(plan.focusedTests.includes('tests/web-shell-version.test.mjs'));
 assert.ok(plan.remainingChecks.includes('Android build and tests (CI)'));
 assert.equal(plan.unmappedCount,0);
});
test('network CSP changes select origin and script policy checks and preserve the device validation gate',()=>{
 const plan=planChecks(['scripts/csp-network-policy.cjs','tests/csp-network-observation.spec.cjs','.github/workflows/network-observation.yml'],all);
 assert.deepEqual(plan.groups,['network-csp']);
 assert.ok(plan.focusedTests.includes('tests/csp-network-policy.test.cjs'));
 assert.ok(plan.focusedTests.includes('tests/csp-script-policy.test.mjs'));
 assert.ok(plan.remainingChecks.includes('Network origin observation (CI)'));
 assert.ok(plan.remainingChecks.includes('Review Android WebView and authenticated connectivity before enforcement'));
 assert.equal(plan.unmappedCount,0);
});
test('candidate offline worker scenario selects the server preflight and both CI gates',()=>{
 const plan=planChecks(['scripts/csp-candidate-server.py','tests/tilawa-runtime-offline.spec.cjs','.github/workflows/quran-offline.yml'],all);
 assert.deepEqual(plan.groups,['network-csp']);
 assert.ok(plan.focusedTests.includes('tests/csp-candidate-server.test.cjs'));
 assert.ok(plan.remainingChecks.includes('Network origin observation (CI)'));
 assert.ok(plan.remainingChecks.includes('Quran offline reading (CI)'));
 assert.equal(plan.unmappedCount,0);
});
test('candidate audio smoke tests and fixture select policy, server and network gates',()=>{
 const plan=planChecks(['tests/csp-media-offline.spec.cjs','tests/fixtures/csp-silent-audio.cjs'],all);
 assert.deepEqual(plan.groups,['network-csp']);
 assert.ok(plan.focusedTests.includes('tests/csp-network-policy.test.cjs'));
 assert.ok(plan.focusedTests.includes('tests/csp-candidate-server.test.cjs'));
 assert.ok(plan.remainingChecks.includes('Quran offline reading (CI)'));
 assert.equal(plan.unmappedCount,0);
});
test('account changes select cloud epoch, SDK and OAuth checks without claiming live authentication',()=>{
 const plan=planChecks(['account.js','tests/account-cloud-epoch.test.mjs'],all);
 assert.deepEqual(plan.groups,['account-cloud']);
 for(const path of ['account-cloud-epoch','account-progress-save','account-session-regression','account-sdk-policy','android-oauth-callback-policy'])assert.ok(plan.focusedTests.includes('tests/'+path+'.test.mjs'));
 assert.ok(plan.remainingChecks.includes('Network origin observation (CI)'));
 assert.ok(plan.remainingChecks.includes('Authenticated backend and physical OAuth validation'));
 assert.equal(plan.unmappedCount,0);
});
test('Noor review UI changes require local mic routing, input and frozen candidate checks',()=>{
 const plan=planChecks(['recitation-review-ui.mjs'],all);
 assert.ok(plan.groups.includes('recitation-logic'));
 for(const test of ['noor-review-microphone.test.mjs','noor-question-input.test.mjs','noor-mic-candidate.test.mjs','noor-successor-independent.test.mjs'])assert.ok(plan.focusedTests.includes('tests/'+test));
 assert.ok(plan.remainingChecks.includes('npm run test:recitation'));
});
test('unknown changes require full verification instead of a misleading focused pass',()=>{
 const plan=planChecks(['unknown-module.mjs','tests/../secret.test.mjs'],all);
 assert.equal(plan.unmappedCount,2);
 assert.equal(plan.focusedTests.length,0);
 assert.ok(plan.remainingChecks.includes('npm test'));
 assert.equal(plan.focusedReady,false);
});
test('documentation-only changes need no local runtime test but do not claim CI success',()=>{
 const plan=planChecks(['AGENTS.md','docs/noor-dev/NEXT.md','.agents/skills/noor-context-handoff/SKILL.md'],all);
 assert.equal(plan.docsOnly,true);
 assert.equal(plan.focusedTests.length,0);
 assert.deepEqual(plan.remainingChecks,['Verify actual GitHub workflow status after push']);
});
test('deleted or missing selected test is reported explicitly and disables focused execution',()=>{
 const plan=planChecks(['recitation-capture.mjs','tests/removed.test.mjs'],p=>!p.includes('removed')&&!p.includes('native-recitation'));
 assert.deepEqual(plan.missingTests,['tests/native-recitation.test.mjs','tests/removed.test.mjs']);
 assert.equal(plan.focusedReady,false);
 assert.ok(plan.remainingChecks.includes('npm test'));
});
test('tool changes select the tool test and command arguments are validated',()=>{
 assert.deepEqual(planChecks(['scripts/noor-dev.mjs'],all).focusedTests,['tests/noor-dev.test.mjs']);
 assert.deepEqual(parseArgs(['--base','HEAD^','--run']),{base:'HEAD^',run:true});
 for(const args of [['--base'],['--base','--help'],['--anything'],['--base','HEAD','--base','HEAD^']]) assert.throws(()=>parseArgs(args));
});
test('local git snapshot includes staged, unstaged, and untracked paths without printing filenames',t=>{
 const root=mkdtempSync(join(tmpdir(),'noor-dev-test-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const git=(...args)=>execFileSync('git',['-C',root,...args],{stdio:['ignore','pipe','pipe']}).toString().trim();
 git('init','-b','review-test');git('config','user.email','test@example.invalid');git('config','user.name','Noor fixture');
 mkdirSync(join(root,'tests'));writeFileSync(join(root,'recitation-capture.mjs'),'// initial');
 writeFileSync(join(root,'vision.html'),'initial');
 writeFileSync(join(root,'tests/native-recitation.test.mjs'),'');writeFileSync(join(root,'tests/recitation-capture.test.mjs'),'');
 git('add','.');git('commit','-m','synthetic baseline');
 writeFileSync(join(root,'recitation-capture.mjs'),'// changed');git('add','recitation-capture.mjs');
 writeFileSync(join(root,'vision.html'),'changed');writeFileSync(join(root,'private-example.txt'),'not for reports');
 const snapshot=collectSnapshot(root);
 assert.equal(snapshot.branch,'review-test');
 assert.match(snapshot.head,/^[a-f0-9]{40}$/);assert.equal(snapshot.changedCount,3);
 assert.equal(snapshot.untrackedCount,1);assert.equal(snapshot.clean,false);
 assert.equal(snapshot.plan.unmappedCount,1); assert.ok(!JSON.stringify(snapshot).includes('private-example'));
 assert.equal(safeTestFile(root,'tests/native-recitation.test.mjs'),true);
 assert.equal(safeTestFile(root,'../outside.test.mjs'),false);
 assert.throws(()=>collectSnapshot(root,'--help'));
});

test('CLI reports a failing focused run, then passes after a real fix; missing/deleted test is blocked',t=>{
 const root=mkdtempSync(join(tmpdir(),'noor-dev-cli-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const git=(...args)=>execFileSync('git',['-C',root,...args],{stdio:['ignore','pipe','pipe']});
 mkdirSync(join(root,'scripts'));mkdirSync(join(root,'tests'));
 copyFileSync(new URL('../scripts/noor-dev.mjs',import.meta.url),join(root,'scripts/noor-dev.mjs'));
 const probe=join(root,'tests/probe.test.mjs');
 writeFileSync(probe,"import test from 'node:test';test('probe',()=>{});");
 git('init','-b','review-test');git('config','user.email','test@example.invalid');git('config','user.name','Noor fixture');
 git('add','.');git('commit','-m','synthetic baseline');
 const run=(...args)=>spawnSync(process.execPath,['scripts/noor-dev.mjs',...args],{cwd:root,encoding:'utf8'});
 writeFileSync(probe,"import test from 'node:test';test('probe',()=>{throw Error('fixture failure')});");
 const red=run('--run');
 assert.equal(red.status,1,red.stdout+red.stderr);assert.match(red.stdout,/"focusedPassed":false/);
 writeFileSync(probe,"import test from 'node:test';test('probe corrected',()=>{});");
 const green=run('--run');
 assert.equal(green.status,0);assert.match(green.stdout,/"focusedPassed":true/);assert.match(green.stdout,/npm test/);
 git('add','.');git('commit','-m','synthetic focused test correction');
 const review=run('--base','HEAD^');
 assert.equal(review.status,0);const snapshot=JSON.parse(review.stdout);assert.equal(snapshot.clean,true);assert.equal(snapshot.changedCount,1);
 rmSync(probe);
 const blocked=run('--run');assert.equal(blocked.status,2);assert.match(blocked.stdout,/missingTests/);
 assert.doesNotMatch(blocked.stdout,/"focusedPassed":true/);
});
test('symlinked tests are not selected for execution',t=>{
 const root=mkdtempSync(join(tmpdir(),'noor-dev-link-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 mkdirSync(join(root,'tests'));writeFileSync(join(root,'target.mjs'),'');
 symlinkSync(join(root,'target.mjs'),join(root,'tests/linked.test.mjs'));
 assert.equal(safeTestFile(root,'tests/linked.test.mjs'),false);
});

test('synthetic SDK and browser authentication checks retain the CI and physical gates',()=>{
 const plan=planChecks(['tests/csp-authenticated.spec.cjs','tests/fixtures/csp-auth-backend.cjs','tests/csp-auth-sdk.test.mjs'],all);
 assert.ok(plan.groups.includes('network-csp'));
 assert.ok(plan.groups.includes('account-cloud'));
 assert.ok(plan.focusedTests.includes('tests/csp-auth-sdk.test.mjs'));
 assert.ok(plan.focusedTests.includes('tests/csp-auth-backend.test.cjs'));
 assert.ok(plan.remainingChecks.includes('Network origin observation (CI)'));
 assert.ok(plan.remainingChecks.includes('Authenticated backend and physical OAuth validation'));
 assert.equal(plan.unmappedCount,0);
});

test('v251 preparation changes select lock, cache, worker and real-browser CI gates',()=>{
 const plan=planChecks(['recitation-v251-prep.mjs','tests/recitation-v251-preparation-lock.test.mjs'],all);
 assert.deepEqual(plan.groups,['recitation-offline-model']);
 assert.ok(plan.focusedTests.includes('tests/recitation-v251-preparation-lock.test.mjs'));
 assert.ok(plan.focusedTests.includes('tests/tilawa-runtime-cache.test.mjs'));
 assert.ok(plan.remainingChecks.includes('Quran offline reading (CI)'));
 assert.equal(plan.unmappedCount,0);
});

test('visual preview exporter runs its local contract and preserves recitation browser checks',()=>{
 const plan=planChecks(['scripts/verify-recitation-visual-preview.mjs','tests/recitation-visual-preview.test.mjs','tests/noor-live-mushaf.spec.cjs'],all);
 assert.deepEqual(plan.groups,['live-mushaf']);
 assert.ok(plan.focusedTests.includes('tests/recitation-visual-preview.test.mjs'));
 assert.ok(plan.remainingChecks.includes('npm run test:recitation'));
 assert.equal(plan.unmappedCount,0);
});

test('signed APK verifier changes require its Python checks and actual signed workflow evidence',()=>{
 const plan=planChecks(['scripts/verify-android-test-artifact.py','tests/test_android_test_artifact.py'],all);
 assert.deepEqual(plan.groups,['android-test-artifact']);
 assert.deepEqual(plan.focusedTests,['tests/noor-dev.test.mjs']);
 assert.ok(plan.remainingChecks.includes('python3 -m unittest discover -s tests -p test_android_test_artifact.py'));
 assert.ok(plan.remainingChecks.includes('Verify successful signed Android workflow and independently expected APK provenance'));
 assert.equal(plan.unmappedCount,0);
});

test('security audit inventory and upstream instructions select integrity checks, not mere documentation',()=>{
 const plan=planChecks(['.agents/skills/security-audit/SKILL.md','.agents/security-audit.lock.json','.github/workflows/noor-security-audit.yml'],all);
 assert.deepEqual(plan.groups,['security-audit']);
 assert.ok(plan.focusedTests.includes('tests/noor-security-audit.test.mjs'));
 assert.ok(plan.remainingChecks.includes('Noor security guard (CI)'));
 assert.equal(plan.unmappedCount,0);
 assert.equal(plan.docsOnly,false);
});

test('provider pilot planning selects offline policy tests and never proves paid or live activation',()=>{
 const plan=planChecks(['scripts/noor-provider-plan.mjs','tests/noor-provider-plan.test.mjs'],all);
 assert.deepEqual(plan.groups,['provider-pilot']);
 assert.ok(plan.focusedTests.includes('tests/noor-provider-plan.test.mjs'));
 assert.ok(plan.remainingChecks.includes('Verify consent, actual free quota and data policies before any external model trial'));
 assert.equal(plan.unmappedCount,0);
});
