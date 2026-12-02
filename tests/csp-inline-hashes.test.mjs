import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inlineScriptHashes} from '../scripts/csp-inline-hashes.mjs';
test('hash inventory normalizes HTML newlines and excludes external scripts',()=>{
 const body='\nconsole.log(1);\n';
 const expected="'sha256-"+createHash('sha256').update(body).digest('base64')+"'";
 assert.deepEqual(inlineScriptHashes('<script>'+body.replace(/\n/g,'\r\n')+'</script><script src="./a.js"></script>'),[expected]);
});
test('all current inline scripts are inventoried',()=>{
 const html=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
 const hashes=inlineScriptHashes(html);
 assert.ok(hashes.length>=40);
 assert.ok(hashes.every(h=>/^'sha256-[A-Za-z0-9+/]{43}='$/.test(h)));
});
