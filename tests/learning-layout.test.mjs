import test from 'node:test';
import assert from 'node:assert/strict';
import {ARABIC_LETTERS,LEARNING_LABELS} from '../learning-layout.mjs';
test('Arabic alphabet has all 28 distinct letters and named entries',()=>{
 assert.equal(ARABIC_LETTERS.length,28);assert.equal(new Set(ARABIC_LETTERS.map(x=>x[0])).size,28);
 for(const [letter,latin,arabic] of ARABIC_LETTERS){assert.match(letter,/^\p{Script=Arabic}$/u);assert.ok(latin);assert.match(arabic,/\p{Script=Arabic}/u)}
});
test('new section labels cover five languages',()=>{for(const lang of ['fr','en','tr','de','ar']){assert.equal(LEARNING_LABELS[lang].length,4);assert.ok(LEARNING_LABELS[lang].every(s=>s.trim()))}});
