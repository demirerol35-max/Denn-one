import {inlineScriptHashes} from '../scripts/csp-inline-hashes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
test('application CSP restricts scripts to local sources',()=>{
 const meta=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/i);
 assert.ok(meta);
 const directives=new Map(meta[1].split(';').map(s=>s.trim().split(/\s+/)).filter(a=>a[0]).map(([k,...v])=>[k,v]));
 assert.deepEqual(directives.get('script-src'),["'self'","'wasm-unsafe-eval'","blob:",...inlineScriptHashes(html)]);
 assert.deepEqual(directives.get('script-src-attr'),["'none'"]);
 assert.deepEqual(directives.get('object-src'),["'none'"]);
 for(const m of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)) assert.ok(m[1].startsWith('./'),m[1]);
});
