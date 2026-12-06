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

import {recitationSearchPosition} from '../quran-search.mjs';
import {readFileSync} from 'node:fs';
const counts=JSON.parse(readFileSync(new URL('../data/quran-divisions.json',import.meta.url),'utf8')).verseCounts;
const position=(surah,ayah,word=1,state='locked')=>({type:'position',state,observed:[{word:{surah,ayah,word}}]});
test('free recitation accepts locked positions across different surahs',()=>{
 assert.deepEqual(recitationSearchPosition(position(112,1),counts),{surah:112,verse:1,word:1});
 assert.deepEqual(recitationSearchPosition(position(2,255,3),counts),{surah:2,verse:255,word:3});
});
test('free recitation rejects uncertain or invalid positions',()=>{
 for(const event of [position(112,1,1,'uncertain'),position(112,5),position(115,1),position(1,0),position(1,1,0),position(1,1,1.5),{type:'checker',state:'locked'},null])assert.equal(recitationSearchPosition(event,counts),null);
 assert.equal(recitationSearchPosition(position(1,1),[]),null);
});
