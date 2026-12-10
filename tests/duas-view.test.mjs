import test from 'node:test';
import assert from 'node:assert/strict';
import {DUA_TOPICS,EXTRA_DUAS,normalizeDua,matchesDua} from '../duas-view.mjs';
test('the five existing invocation topics remain distinct',()=>{
 assert.equal(Object.keys(DUA_TOPICS).length,5);
 assert.equal(new Set(Object.values(DUA_TOPICS)).size,5);
});
test('search handles Arabic vocalization and European accents',()=>{
 assert.equal(normalizeDua('رَبِّ زِدْنِي عِلْمًا','ar'),'رب زدني علما');
 assert.equal(normalizeDua('PARDÓN','fr'),'pardon');
 assert.equal(normalizeDua('İLİM','tr'),'ilim');
 assert.equal(matchesDua('Demander le pardon et la miséricorde','forgiveness','pardon misericorde','all','fr'),true);
 assert.equal(matchesDua('Demander le pardon et la miséricorde','forgiveness','pardon','family','fr'),false);
 assert.equal(matchesDua('رَبِّ زِدْنِي عِلْمًا','knowledge','زدني علما','all','ar'),true);
 assert.equal(matchesDua('Famille','family','','all','fr'),true);
});

test('new Quranic excerpts have unique references and five complete language entries',()=>{
 assert.equal(EXTRA_DUAS.length,5);
 assert.equal(new Set(EXTRA_DUAS.map(x=>x.ref)).size,5);
 for(const entry of EXTRA_DUAS){
  assert.match(entry.ref,/^\d+:\d+$/);assert.match(entry.arabic,/\p{Script=Arabic}/u);
  for(const lang of ['fr','en','tr','de','ar']){assert.ok(entry.title[lang]?.trim());assert.ok(entry.meaning[lang]?.trim())}
 }
});
