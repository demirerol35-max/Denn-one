import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {embedUrl,VIDEOS,LIVE_LABELS} from '../discover-live.mjs';
import {LANGS} from '../discover-content.mjs';
test('official embeds use fixed allowlisted IDs and no autoplay',()=>{
 for(const id of ['makkah','madinah']){
  const url=new URL(embedUrl(id));
  assert.equal(url.origin,'https://www.youtube-nocookie.com');
  assert.equal(url.pathname,'/embed/'+VIDEOS[id].id);
  assert.match(VIDEOS[id].id,/^[A-Za-z0-9_-]{11}$/);
  assert.equal(url.searchParams.get('autoplay'),'0');
 }
 for(const id of ['__proto__','constructor','https://evil.example','unknown'])assert.equal(embedUrl(id),null);
 for(const row of Object.values(LIVE_LABELS))for(const lang of LANGS)assert.ok(row[lang]?.trim());
});
test('CSP only permits the fixed YouTube host for frames',()=>{
 const html=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
 assert.equal(html.match(/\bframe-src ([^;]+);/)?.[1],'https://www.youtube-nocookie.com');
});
