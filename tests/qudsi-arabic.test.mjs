import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QUDSI_ARABIC,qudsiArabic} from '../qudsi-arabic.mjs';
test('Qudsi Arabic batch contains precisely the concordant selected reference IDs',()=>{
 assert.deepEqual(Object.keys(QUDSI_ARABIC).map(Number),[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,27,28,29,30,31,32,33,34,35,36,37,38,39,40]);
 for(const [id,text] of Object.entries(QUDSI_ARABIC)){assert.ok(/\p{Script=Arabic}/u.test(text));assert.equal(qudsiArabic(Number(id)),text);assert.ok(text.length>=100)}
 assert.equal(qudsiArabic(26),null);assert.equal(qudsiArabic(0),null);assert.equal(qudsiArabic('1'),null);
});

test('second Qudsi batch has readable plain-text line breaks and preserves withheld entries',()=>{
 for(const id of [6,16,17,24,29,35,40]){const value=qudsiArabic(id);assert.ok(value.includes('\n'));assert.doesNotMatch(value,/[<>]|\(\s*\d+\s*\)/u)}
 assert.equal(qudsiArabic(26),null);
});

test('third Qudsi batch preserves long narrations and their explanatory variants',()=>{
 for(const id of [27,30,31,36]){const value=qudsiArabic(id);assert.ok(value.includes('\n'));assert.doesNotMatch(value,/[<>]|\(\s*\d+\s*\)/u)}
 assert.ok(qudsiArabic(30).includes('وفي')||qudsiArabic(30).includes('و في رواية مسلم'));
 assert.ok(qudsiArabic(36).includes('و في رواية أخرى للبخاري'));
 const pending=Array.from({length:40},(_,i)=>i+1).filter(id=>qudsiArabic(id)===null);
 assert.deepEqual(pending,[26]);
});

test('fourth Qudsi batch has no markup or dangling numbered editorial markers and corrects the attribution',()=>{
 for(const id of [3,5,7,8,9,10,12,13,14,15,19,23,28]){const value=qudsiArabic(id);assert.ok(value);assert.doesNotMatch(value,/[<>]|\((?!2566\))\s*\d+\s*\)/u)}
 assert.ok(qudsiArabic(23).endsWith('رواه مسلم (2566)'));
 assert.ok(qudsiArabic(28).includes('قَالَ : قَالَ رَسُولُ اللهِ'));
});
