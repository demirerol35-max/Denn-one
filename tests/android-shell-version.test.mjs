import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shellStamp} from '../scripts/stamp-web-shell.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
// Exercise the actual Kotlin test's regex, using the common JVM/JS subset.
// This inexpensive preflight catches an incompatibility before starting an emulator.
const source=read('android/app/src/androidTest/java/com/deenone/prayers/BundledRecitationAssetsTest.kt');
const match=source.match(/Regex\("(const CACHE = '[^"\n]+)"\)/);
assert.ok(match,'Android packaged-shell revision parser must remain inspectable');
const pattern=new RegExp(match[1]);
const androidRevision=worker=>{const revision=pattern.exec(worker)?.[1];return revision?'V'+revision:null;};
const fixture=name=>`const CACHE = '${name}';\nconst SHELL = ['./recitation-core.mjs'];`;
test('Android verifies the public revision of the actual bundled cache, stamp and recitation build',()=>{
 const worker=read('service-worker.js'),{revision}=shellStamp(worker);
 assert.equal(androidRevision(worker),revision);
 assert.ok(read('recitation-core.mjs').includes(`RECITATION_BUILD='${revision}'`));
 assert.ok(read('vision.html').includes(`"./recitation-review-ui.mjs":"./recitation-review-ui.mjs?shell=${revision}"`));
});
test('Android and web shell parsers agree on legacy and storage-revised cache names',()=>{
 for(const name of ['deen-one-shell-v335','deen-one-shell-v335-r2','deen-one-shell-v335-r103','deen-one-shell-v336-r1']){
  const worker=fixture(name);
  assert.equal(androidRevision(worker),shellStamp(worker).revision,name);
 }
 for(const name of ['deen-one-shell-v335-r','deen-one-shell-v335-extra','deen-one-shell-v335-r2-v336','deen-one-shell-v335-r2x','deen-one-shell-v-r2']){
  const worker=fixture(name);assert.equal(androidRevision(worker),null,name);assert.throws(()=>shellStamp(worker),/Missing shell revision/);
 }
});
