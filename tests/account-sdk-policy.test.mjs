import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../account.js',import.meta.url),'utf8');
test('Supabase SDK imports use only the reviewed local module',()=>{
 const imports=[...source.matchAll(/import\(['"]([^'"]+)['"]\)/g)].map(m=>m[1]);
 assert.deepEqual(imports,['./vendor/supabase/supabase.mjs','./community/feed-view.mjs']);
 const feed=readFileSync(new URL('../community/feed-view.mjs',import.meta.url),'utf8');
 const dependencies=[...feed.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(m=>m[1]);
 assert.deepEqual(dependencies,['./feed-client.mjs','./contract.mjs','./video-link.mjs','./video-mount-controller.mjs','./video-services.mjs']);
 const services=readFileSync(new URL('../community/video-services.mjs',import.meta.url),'utf8');
 assert.deepEqual([...services.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(m=>m[1]),['./video-resolution-client.mjs','./meta-render-client.mjs']);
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

test('reviewed community dependency graph is packaged in Android and cached in the required web shell',()=>{
 const modules=["community/feed-client.mjs","community/feed-view.mjs","community/contract.mjs","community/video-link.mjs","community/video-mount-controller.mjs","community/video-player.mjs","community/video-frame.mjs","community/meta-reader-frame.mjs","community/video-services.mjs","community/video-resolution-client.mjs","community/meta-render-client.mjs"];
 const gradle=readFileSync(new URL('../android/app/build.gradle.kts',import.meta.url),'utf8');
 const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
 const required=sw.match(/const required = \[([^\]]+)\]/)?.[1];
 assert.ok(required);
 for(const module of modules){
  assert.ok(gradle.includes('"'+module+'"'),module);
  assert.ok(required.includes("'./"+module+"'"),module);
  const source=readFileSync(new URL('../'+module,import.meta.url),'utf8');
  for(const match of source.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)){
   assert.ok(modules.includes('community/'+match[1]),match[1]);
  }
 }
 assert.doesNotMatch(gradle,/"community\/\*\*/);
 assert.doesNotMatch(gradle,/"community\/(?:server|sql)\//);
});
