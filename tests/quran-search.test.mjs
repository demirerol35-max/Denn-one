import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeQuranSearch,matchesQuranSearch,parseQuranReference} from '../quran-search.mjs';
test('search ignores accents and Arabic vowel marks without changing source',()=>{
 const source='رَحْمَٰن';
 assert.equal(normalizeQuranSearch(source),'رحمن');
 assert.equal(source,'رَحْمَٰن');
 assert.equal(normalizeQuranSearch('Miséricorde'),'misericorde');
 assert.equal(normalizeQuranSearch('FÂTIHA'),'fatiha');
 assert.equal(normalizeQuranSearch('Işık'),'isik');
});
test('search supports multiple tokens and rejects missing terms',()=>{
 assert.equal(matchesQuranSearch('fatiha misericorde',['Al-Fâtiha','Miséricorde']),true);
 assert.equal(matchesQuranSearch('رحمن',['رَحْمَٰن']),true);
 assert.equal(matchesQuranSearch('fatiha absent',['Al-Fâtiha']),false);
});
test('references accept Western and Eastern digits and reject invalid bounds',()=>{
 for(const q of ['2:255','٢:٢٥٥','۲:۲۵۵','2 . 255'])assert.deepEqual(parseQuranReference(q),{surah:2,verse:255});
 for(const q of ['0:1','115:1','2:0','2:287','abc','2:1:3'])assert.equal(parseQuranReference(q),null);
});
