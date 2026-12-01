import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../account.js',import.meta.url),'utf8');
test('Supabase SDK imports use explicitly pinned approved HTTPS endpoints',()=>{
 const imports=[...source.matchAll(/import\(['"]([^'"]+)['"]\)/g)].map(m=>m[1]);
 assert.deepEqual(imports,[
 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm',
 'https://esm.sh/@supabase/supabase-js@2.119.2'
 ]);
});
test('authentication uses PKCE and HTTPS backend',()=>{
 assert.match(source,/SUPABASE_URL='https:\/\/[^']+\.supabase\.co'/);
 assert.match(source,/flowType:'pkce'/);
});
