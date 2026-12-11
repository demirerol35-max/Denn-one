import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {QURAN_DUAS} from '../duas-quran.mjs';
import {DUA_REFS,DUA_LATIN,sanitizeDuaFavorites} from '../duas-preferences.mjs';
const sources=JSON.parse(fs.readFileSync(new URL('./fixtures/duas-quran-sources.json',import.meta.url)));
test('Quranic additions preserve the independently retrieved Arabic excerpts and source references',()=>{
 assert.ok(DUA_REFS.length>=100);
 for(const source of sources){
  const item=QURAN_DUAS.find(x=>x.ref===source.ref);assert.ok(item,source.ref);
  assert.equal(item.arabic,source.excerpt);assert.ok(source.fullVerse.includes(item.arabic));
  assert.equal(createHash('sha256').update(item.arabic).digest('hex'),source.sha256);
  assert.equal(source.url,'https://quran.com/'+item.ref.replace(':','/'));
  assert.ok(DUA_REFS.includes(item.ref));assert.equal(DUA_LATIN[item.ref],item.latin);
  assert.equal(sanitizeDuaFavorites(JSON.stringify([item.ref])),JSON.stringify([item.ref]));
 }
 assert.equal(new Set(QURAN_DUAS.map(x=>x.ref)).size,QURAN_DUAS.length);
 assert.equal(new Set(QURAN_DUAS.map(x=>x.arabic)).size,QURAN_DUAS.length);
 for(const item of QURAN_DUAS){assert.ok(sources.some(x=>x.ref===item.ref));for(const lang of ['fr','en','tr','de','ar']){assert.ok(item.title[lang]?.trim());assert.ok(item.meaning[lang]?.trim())}}
});
test('Quranic catalogue is required by the offline shell before activation',()=>{
 const sw=fs.readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
 assert.ok(sw.slice(sw.indexOf('const SHELL'),sw.indexOf('const SHELL_URLS')).includes("'./duas-quran.mjs'"));
 assert.ok(sw.slice(sw.indexOf('const required'),sw.indexOf('const missing')).includes("'./duas-quran.mjs'"));
});
