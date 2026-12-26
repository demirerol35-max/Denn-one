import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {shellStamp,stampHtml} from '../scripts/stamp-web-shell.mjs';
const worker=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
test('public revision parsing accepts both legacy and storage-revised cache names without changing the release',()=>{
 const fixture=name=>`const CACHE = '${name}';\nconst SHELL = ['./recitation-core.mjs'];`;
 for(const name of ['deen-one-shell-v335','deen-one-shell-v335-r2','deen-one-shell-v335-r103']){
  const {revision,imports}=shellStamp(fixture(name));
  assert.equal(revision,'V335');
  assert.equal(imports['./recitation-core.mjs'],'./recitation-core.mjs?shell=V335');
 }
 for(const name of ['deen-one-shell-v335-r','deen-one-shell-v335-extra','deen-one-shell-v335-r2-v336'])
  assert.throws(()=>shellStamp(fixture(name)),/Missing shell revision/);
});
test('all public shell module imports use the same release as their entry scripts',()=>{
 const {revision,imports}=shellStamp(worker);
 const core=readFileSync(new URL('../recitation-core.mjs',import.meta.url),'utf8');
 assert.ok(core.includes("RECITATION_BUILD='"+revision+"'"));
 assert.equal(stampHtml(html,worker),html,'run stamp-web-shell and csp-apply-hashes after a release bump');
 const map=JSON.parse(html.match(/<script type="importmap" id="noor-shell-importmap">([\s\S]*?)<\/script>/)[1]);
 assert.deepEqual(map.imports,imports);
 for(const p of ['recitation-core.mjs','recitation-i18n.mjs','recitation-capture.mjs','spiritual-progress.mjs','noor-design.mjs','recitation-review-ui.mjs'])
  assert.equal(imports['./'+p],'./'+p+'?shell='+revision);
 assert.ok(!Object.keys(imports).some(p=>p.startsWith('./vendor/')));
 assert.ok(html.indexOf('id="noor-shell-importmap"')<html.indexOf('type="module"'));
 assert.ok(html.includes('src="./noor-design.mjs?shell='+revision+'"'));
 assert.ok(html.includes('href="./noor-design.css?shell='+revision+'"'));
 assert.ok(html.includes("updateViaCache:'none'"));
});
test('next revision restamps existing HTML without accumulating parameters',()=>{
 const next=worker.replace(/deen-one-shell-v\d+/, 'deen-one-shell-v99999');
 const output=stampHtml(html,next);
 assert.equal(stampHtml(output,next),output);
 assert.ok(output.includes('src="./noor-design.mjs?shell=V99999"'));
 assert.ok(output.includes('src="./home-shortcuts.js?v=1&amp;shell=V99999"'));
});
test('versioned shell reads current cache only and network reload bypasses stale HTTP files',async()=>{
 const scope='https://example.test/app/',origin='https://example.test',handlers={},opened=[],fetched=[],matches=[];
 const {revision}=shellStamp(worker);
 const stamped=scope+'recitation-core.mjs?shell='+revision;
 const cache={match:async request=>{matches.push(request.url);return request.url===stamped?new Response('current module'):undefined;},put:async()=>{}};
 const context={self:{registration:{scope},location:{origin},addEventListener:(name,fn)=>handlers[name]=fn},URL,Request,Response,AbortController,setTimeout,clearTimeout,Set,Promise,console,
  caches:{open:async name=>{opened.push(name);return cache},match:async()=>{throw Error('must not use a previous cache');}},
  fetch:async request=>{fetched.push([request.url,request.cache]);return new Response('fresh network');}};
 vm.runInNewContext(worker,context);
 function dispatch(url){let result;handlers.fetch({request:new Request(url),respondWith:p=>result=p});return result;}
 assert.equal(await (await dispatch(stamped)).text(),'current module');
 assert.equal(await (await dispatch(scope+'recitation-core.mjs')).text(),'fresh network');
 assert.deepEqual(fetched,[[scope+'recitation-core.mjs','reload']]);
 assert.deepEqual(matches,[stamped,scope+'recitation-core.mjs']);
 const currentCache=worker.match(/const CACHE = '([^']+)';/)[1];
 assert.ok(opened.every(name=>name===currentCache));
 assert.equal(dispatch(scope+'recitation-core.mjs?shell=old'),undefined);
 assert.equal(dispatch(scope+'recitation-core.mjs?secret=1'),undefined);
});
