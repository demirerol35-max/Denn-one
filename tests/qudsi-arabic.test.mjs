import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QUDSI_ARABIC,qudsiArabic} from '../qudsi-arabic.mjs';
test('Qudsi Arabic batch contains precisely the concordant selected reference IDs',()=>{
 assert.deepEqual(Object.keys(QUDSI_ARABIC).map(Number),[1,2,4,6,11,16,17,18,20,21,22,24,25,29,32,33,34,35,37,38,39,40]);
 for(const [id,text] of Object.entries(QUDSI_ARABIC)){assert.ok(/\p{Script=Arabic}/u.test(text));assert.equal(qudsiArabic(Number(id)),text);assert.ok(text.length>=100)}
 assert.equal(qudsiArabic(23),null);assert.equal(qudsiArabic(0),null);assert.equal(qudsiArabic('1'),null);
});

test('second Qudsi batch has readable plain-text line breaks and preserves withheld entries',()=>{
 for(const id of [6,16,17,24,29,35,40]){const value=qudsiArabic(id);assert.ok(value.includes('\n'));assert.doesNotMatch(value,/[<>]|\(\s*\d+\s*\)/u)}
 for(const id of [3,5,7,8,9,10,12,13,14,15,19,23])assert.equal(qudsiArabic(id),null);
});
