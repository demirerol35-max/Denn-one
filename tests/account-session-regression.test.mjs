import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../account.js',import.meta.url),'utf8');
test('server identity verification checks the original account before applying results',()=>{
 assert.match(source,/const verifyingOwner=user\.id;\s*const verified=await client\.auth\.getUser\(\);\s*if\(user\?\.id!==verifyingOwner\)return;/);
});
test('progress reads are scoped to the original account and discard stale responses',()=>{
 assert.match(source,/async loadProgress\(key\)\{[^\n]*const owner=user\.id;[^\n]*\.eq\('user_id',owner\)[^\n]*if\(error\|\|user\?\.id!==owner\)return null;/);
});
test('OAuth retains PKCE',()=>{
 assert.match(source,/flowType:\s*'pkce'/);
});
