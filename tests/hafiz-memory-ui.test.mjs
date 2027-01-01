import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MEMORY_COPY,hafizMemoryText} from '../hafiz-memory-ui.mjs';
import {MEMORY_KEY,SCHEDULE_KEY} from '../hafiz-memory.mjs';
import {QURAN_PROGRESS_KEYS} from '../privacy/quran-progress.mjs';
test('the five languages have the same texts and the same placeholders',()=>{
 const names=Object.keys(MEMORY_COPY.fr).sort(),holes=t=>[...t.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();
 assert.deepEqual(Object.keys(MEMORY_COPY).sort(),['ar','de','en','fr','tr']);
 for(const [lang,texts] of Object.entries(MEMORY_COPY)){
  assert.deepEqual(Object.keys(texts).sort(),names,lang);
  for(const k of names){assert.ok(texts[k].trim(),lang+k);assert.deepEqual(holes(texts[k]),holes(MEMORY_COPY.fr[k]),lang+' '+k);}
 }
 assert.equal(hafizMemoryText('xx','title'),MEMORY_COPY.fr.title);
});
test('the new modules are available offline and the new keys are backed up and erasable',()=>{
 const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
 for(const f of ['hafiz-fsrs','hafiz-memory','hafiz-memory-plan','hafiz-memory-ui'])assert.equal(sw.split(`'./${f}.mjs'`).length-1,2,f);
 for(const k of [MEMORY_KEY,SCHEDULE_KEY]){assert.ok(QURAN_PROGRESS_KEYS.includes(k));assert.ok(k.startsWith('deen-'),'cleared with the other data');}
});
