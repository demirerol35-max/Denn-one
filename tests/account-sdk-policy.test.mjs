import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../account.js',import.meta.url),'utf8');
test('Supabase SDK imports use only the reviewed local module',()=>{
 const imports=[...source.matchAll(/import\(['"]([^'"]+)['"]\)/g)].map(m=>m[1]);
 assert.deepEqual(imports,['./vendor/supabase/supabase.mjs','./community/feed-view.mjs']);
 const feed=readFileSync(new URL('../community/feed-view.mjs',import.meta.url),'utf8');
 const dependencies=[...feed.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(m=>m[1]);
 assert.deepEqual(dependencies,['./feed-client.mjs','./contract.mjs','./video-link.mjs','./video-mount-controller.mjs']);
 const player=readFileSync(new URL('../community/video-mount-controller.mjs',import.meta.url),'utf8');
 assert.deepEqual([...player.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(m=>m[1]),['./video-player.mjs','./video-frame.mjs','./meta-reader-frame.mjs','./video-link.mjs']);
 const parser=readFileSync(new URL('../community/video-link.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(parser,/\bimport\s*(?:\(|\{|\*|['"])/);
 assert.doesNotMatch(feed,/import\s*\(/);
});
test('authentication uses PKCE and HTTPS backend',()=>{
 assert.match(source,/SUPABASE_URL='https:\/\/[^']+\.supabase\.co'/);
 assert.match(source,/flowType:'pkce'/);
});
