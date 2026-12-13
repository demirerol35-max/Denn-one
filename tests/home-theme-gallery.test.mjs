import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const s=fs.readFileSync(new URL('../home-background.js',import.meta.url),'utf8');
test('gallery preserves legacy background storage and distinguishes five app themes from ten backgrounds',()=>{
 assert.ok(s.includes("const key='deen-home-background-v1'"));
 assert.ok(s.includes("const modes=['theme','geometry','photo','emerald','arches','stars','ivory','ruby','horizon','crescent']"));
 assert.ok(s.includes("const themes=['system','light','dark','royal','red']"));
 assert.ok(s.includes("localStorage.setItem(key,JSON.stringify(next))"));
 assert.ok(s.includes("draft={...saved};render()"));
 assert.doesNotMatch(s,/fetch\(|XMLHttpRequest|navigator\.sendBeacon/);
 assert.ok(s.includes('URL.revokeObjectURL(url)'));
});
