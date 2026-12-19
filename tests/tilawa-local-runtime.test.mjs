import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const source=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
test('Tilawa uses local pinned runtime without CDN fallback',()=>{
 assert.ok(source.includes("import('./vendor/tilawa/v251/tilawa.mjs')"));
 assert.ok(source.includes("wasmPaths:new URL('./vendor/tilawa/v251/runtime/',document.baseURI).href"));
 assert.ok(!source.includes('https://esm.sh/@tilawa/core'));
 assert.ok(!source.includes('https://cdn.jsdelivr.net/npm/onnxruntime-web'));
});
test('Tilawa vendor files match recorded SHA256 hashes',()=>{
 const base=new URL('../vendor/tilawa/',import.meta.url);
 const manifest=readFileSync(new URL('SHA256SUMS',base),'utf8').trim().split(/\r?\n/);
 assert.ok(manifest.length>10);
 for(const line of manifest){
  const match=line.match(/^([a-f0-9]{64})  (\.\/[^\r\n]+)$/);
  assert.ok(match,line);
  assert.ok(!match[2].split('/').includes('..'));
  assert.equal(createHash('sha256').update(readFileSync(new URL(match[2],base))).digest('hex'),match[1],match[2]);
 }
});
test('local fallback worklet is exactly the pinned Tilawa tap',()=>{
 const sdk=readFileSync(new URL('../vendor/tilawa/tilawa.mjs',import.meta.url),'utf8');
 const match=sdk.match(/var WORKLET = `([^`]+)`;/);
 assert.ok(match);
 assert.equal(readFileSync(new URL('../recitation-worklet.js',import.meta.url),'utf8'),match[1]+'\n');
});

test('active 2.5.1 SDK, complete resource manifest and exact worklet are pinned',async()=>{
 const {MODEL_RESOURCES,RUNTIME_RESOURCES}=await import('../recitation-v251-prep.mjs');
 assert.equal(MODEL_RESOURCES.length,3);assert.equal(RUNTIME_RESOURCES.length,3);
 const base=new URL('../vendor/tilawa/v251/',import.meta.url);
 const lock=JSON.parse(readFileSync(new URL('package-lock.json',base),'utf8'));
 assert.equal(lock.packages['node_modules/@tilawa/core'].version,'2.5.1');
 for(const r of [...MODEL_RESOURCES,...RUNTIME_RESOURCES]){
  const path=r.key?'assets/'+r.path:r.path.slice('vendor/tilawa/v251/'.length);
  const bytes=readFileSync(new URL(path,base));
  assert.equal(bytes.length,r.bytes,path);assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sha256,path);
 }
 const sdk=readFileSync(new URL('tilawa.mjs',base),'utf8');
 const tap=sdk.match(/var WORKLET = `([^`]+)`;/);assert.ok(tap);
 assert.equal(readFileSync(new URL('../recitation-worklet.js',import.meta.url),'utf8'),tap[1]+'\n');
});
