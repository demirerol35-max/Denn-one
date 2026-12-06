import test from 'node:test';
import assert from 'node:assert/strict';
import {validateDivisionIndex} from '../quran-reader.mjs';
// Synthetic fixtures exercise validation only; never used as Quran navigation data.
const counts=Array(114).fill(10);
const fixture=n=>Array.from({length:n},(_,i)=>({number:i+1,surah:i+1,verse:1}));
test('accepts structurally valid division fixtures',()=>{
 for(const n of [30,60])assert.equal(validateDivisionIndex(fixture(n),n,counts).length,n);
});
test('rejects incomplete or unsupported division indexes',()=>{
 assert.throws(()=>validateDivisionIndex(fixture(29),30,counts));
 assert.throws(()=>validateDivisionIndex(fixture(31),31,counts));
});
test('rejects invalid verse locations and order',()=>{
 for(const change of [{surah:115},{verse:11},{verse:0},{surah:1},{number:1}]){
  const entries=fixture(30);Object.assign(entries[1],change);
  assert.throws(()=>validateDivisionIndex(entries,30,counts));
 }
});
test('requires first division to start at the first verse',()=>{
 const entries=fixture(60);entries[0].verse=2;
 assert.throws(()=>validateDivisionIndex(entries,60,counts));
});

import {readFileSync} from 'node:fs';
test('bundled division metadata has consistent Juz, Hizb and quarter boundaries',()=>{
 const data=JSON.parse(readFileSync(new URL('../data/quran-divisions.json',import.meta.url),'utf8'));
 assert.equal(data.verseCounts.reduce((a,b)=>a+b,0),6236);
 const juz=validateDivisionIndex(data.juz,30,data.verseCounts),hizb=validateDivisionIndex(data.hizb,60,data.verseCounts),quarters=validateDivisionIndex(data.quarters,240,data.verseCounts);
 const location=e=>[e.surah,e.verse];
 juz.forEach((e,i)=>assert.deepEqual(location(e),location(hizb[i*2])));
 hizb.forEach((e,i)=>assert.deepEqual(location(e),location(quarters[i*4])));
 const broken=quarters.map(e=>({...e}));broken[239].verse=999;
 assert.throws(()=>validateDivisionIndex(broken,240,data.verseCounts));
});
