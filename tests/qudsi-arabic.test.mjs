import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QUDSI_ARABIC,qudsiArabic} from '../qudsi-arabic.mjs';
test('Qudsi Arabic batch contains precisely the concordant selected reference IDs',()=>{
 assert.deepEqual(Object.keys(QUDSI_ARABIC).map(Number),[1,2,4,11,18,20,21,22,25,32,33,34,37,38,39]);
 for(const [id,text] of Object.entries(QUDSI_ARABIC)){assert.ok(/\p{Script=Arabic}/u.test(text));assert.equal(qudsiArabic(Number(id)),text);assert.ok(text.length>=100)}
 assert.equal(qudsiArabic(23),null);assert.equal(qudsiArabic(0),null);assert.equal(qudsiArabic('1'),null);
});
