import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {RECITE_COPY,RECITE_LANGUAGES} from '../recitation-shell-copy.mjs';
import {EXERCISES,RECITE_VIEWS,latestSession,passageError,savedSessionSince} from '../recitation-shell.mjs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

test('every new sentence exists in the five languages with the same placeholders',()=>{
 assert.deepEqual([...RECITE_LANGUAGES].sort(),['ar','de','en','fr','tr']);
 const keys=Object.keys(RECITE_COPY.fr).sort(),holes=text=>(text.match(/\{\w+\}/g)||[]).sort();
 for(const lang of RECITE_LANGUAGES){
  assert.deepEqual(Object.keys(RECITE_COPY[lang]).sort(),keys,lang);
  for(const key of keys){assert.ok(RECITE_COPY[lang][key].trim(),lang+' '+key);assert.deepEqual(holes(RECITE_COPY[lang][key]),holes(RECITE_COPY.fr[key]),lang+' '+key);}
 }
 for(const title of Object.values(RECITE_VIEWS))assert.ok(keys.includes(title),title);
});

test('a passage is refused before the microphone when it cannot be exact',()=>{
 for(const exercise of EXERCISES){
  assert.equal(passageError(1,4,4,exercise),null,exercise);
  assert.ok(passageError(0,4,4,exercise),exercise);assert.ok(passageError(1.5,4,4,exercise),exercise);
 }
 assert.ok(passageError(1,5,4,'memorization'));assert.ok(passageError(3,2,4,'exam'));assert.ok(passageError(1,1,0,'memorization'));
});

test('a result needs a session really saved during this attempt',()=>{
 const old={id:'a',startedAt:10,endedAt:20},fresh={id:'b',startedAt:100,endedAt:140};
 assert.equal(savedSessionSince([old],90),null);assert.equal(savedSessionSince([old,fresh],90)?.id,'b');
 assert.equal(latestSession([fresh,old])?.id,'b');assert.equal(latestSession([]),null);
});

test('the shell is presentation only: no audio, network or recognition of its own',()=>{
 const source=read('recitation-shell.mjs');
 for(const forbidden of ['getUserMedia','AudioContext','fetch(','XMLHttpRequest','sendBeacon','removeItem','saveResult'])assert.ok(!source.includes(forbidden),forbidden);
 // The only markup is the module's own constant icon table.
 assert.deepEqual(source.match(/innerHTML='[^']*'\+ICONS\[name\]/g)?.length,source.match(/innerHTML/g).length);
 assert.deepEqual([...source.matchAll(/localStorage\.setItem\((\w+)/g)].map(m=>m[1]),['RECITE_MIC_KEY']);
 const worker=read('service-worker.js'),page=read('vision.html');
 for(const file of ['recitation-live-book.mjs','recitation-shell.mjs','recitation-shell-copy.mjs','recitation-shell.css'])assert.ok(worker.includes("'./"+file),file);
 assert.ok(page.includes('./recitation-shell.css')&&page.includes('./recitation-shell.mjs'));
});
