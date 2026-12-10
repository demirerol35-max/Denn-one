import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkPublication,publicationDay,previousCatalogue} from '../scripts/check-news-publication.mjs';
import {NEWS} from '../discover-content.mjs';
const current={version:1,revision:2,updated:'2026-12-09',items:NEWS};
test('current published file is structurally valid on the publication day',()=>{
 const raw=readFileSync(new URL('../data/discover-news.json',import.meta.url),'utf8');
 assert.ok(checkPublication(raw,null,publicationDay()).revision>=1);
});
const today='2026-12-09',raw=JSON.stringify(current),encode=JSON.stringify;
const mutate=fn=>{const copy=structuredClone(current);fn(copy);return encode(copy)};
test('editorial gate accepts current catalogue, unchanged revisions and intentional withdrawal',()=>{
 assert.equal(checkPublication(raw,null,today).revision,current.revision);
 assert.equal(checkPublication(raw,raw,today).articles,current.items.length);
 assert.equal(checkPublication(mutate(x=>{x.revision++;x.items=[]}),raw,today).articles,0);
});
test('editorial gate rejects rollback, conflicting revision, and future review',()=>{
 assert.throws(()=>checkPublication(mutate(x=>x.revision--),raw,today));
 assert.throws(()=>checkPublication(mutate(x=>x.items.pop()),raw,today),/revision/);
 assert.throws(()=>checkPublication(mutate(x=>{x.revision++;x.updated='2026-12-10'}),raw,today));
});
test('editorial gate refuses hidden fields, tracking links, directional override and incomplete translations',()=>{
 for(const bad of [
  x=>x.secret='unexpected',
  x=>x.items[0].authorEmail='private@example.test',
  x=>x.items[0].url+='?tracking=1',
  x=>x.items[0].title.fr+='\u202e',
  x=>delete x.items[0].summary.ar
 ])assert.throws(()=>checkPublication(mutate(bad),null,today));
});
test('editorial calendar uses Paris civil date and Git reference cannot be an option',()=>{
 assert.equal(publicationDay(new Date('2026-12-09T23:15:00Z')),'2026-12-10');
 assert.equal(previousCatalogue('0'.repeat(40)),null);
 assert.throws(()=>previousCatalogue('--help'),/commit SHA/);
});
