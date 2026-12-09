import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, TEXT, t } from '../recitation-i18n.mjs';
const tokens = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
test('recitation dictionary covers all five supported languages', () => {
  assert.deepEqual(LANGUAGES, ['fr','en','tr','de','ar']);
  for (const [key, row] of Object.entries(TEXT)) {
    assert.equal(row.length, LANGUAGES.length, key);
    for (const [i, lang] of LANGUAGES.entries()) {
      assert.equal(typeof row[i], 'string', `${key}/${lang}`);
      assert.ok(row[i].trim(), `${key}/${lang}`);
      assert.deepEqual(tokens(row[i]), tokens(row[0]), `${key}/${lang} placeholders`);
      const params = Object.fromEntries(tokens(row[0]).map(k => [k, '123']));
      assert.equal(tokens(t(key, params, lang)).length, 0, `${key}/${lang}`);
    }
  }
});
test('unsupported language falls back to French', () => {
  assert.equal(t('ready', {}, 'unknown'), t('ready', {}, 'fr'));
});

import { READER_WORDS } from '../quran-reader-i18n.mjs';
test('Quran reader dictionaries have identical keys and nonempty translations',()=>{
 assert.deepEqual(Object.keys(READER_WORDS).sort(),[...LANGUAGES].sort());
 const keys=Object.keys(READER_WORDS.fr).sort();
 for(const lang of LANGUAGES){
  assert.deepEqual(Object.keys(READER_WORDS[lang]).sort(),keys,lang);
  for(const key of keys){const value=READER_WORDS[lang][key];assert.equal(typeof value,'string',`${lang}/${key}`);assert.ok(value.trim(),`${lang}/${key}`);if(lang==='ar')assert.match(value,/\p{Script=Arabic}/u,`${lang}/${key}`);}
 }
});


test('recitation translations use Arabic script and contain no stray zero-width spaces',()=>{
 for(const [key,row] of Object.entries(TEXT)){
  assert.match(row[4],/\p{Script=Arabic}/u,key);
  for(const [i,value] of row.entries())assert.doesNotMatch(value,/\u200B/u,`${key}/${LANGUAGES[i]}`);
 }
});

import { readFileSync } from 'node:fs';
test('live Tilawa feedback uses the five-language dictionary instead of French literals',()=>{
 const html=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
 const body=html.match(/<script\b[^>]*id="deen-tilawa-integration"[^>]*>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(body);
 assert.match(body,/status\.textContent=studyText\(key,params\)/);
 assert.match(body,/say\(\.\.\.lastStatus\)/);
 const liveKeys=[...body.matchAll(/\bsay\('([^']+)'/g)].map(m=>m[1]);
 for(const key of ['ready','checkMic','loading','download','permission','position','mistakes','failed','stopped','classical','interrupted']){
  assert.ok(liveKeys.includes(key),key);
  for(const lang of LANGUAGES) assert.ok(t(key,{n:2,ayah:1,word:2,detail:t('micUnavailable',{},lang)},lang).trim());
 }
 for(const key of liveKeys) assert.ok(Object.hasOwn(TEXT,key),key);
 assert.match(body,/mistakeSummary\.textContent=studyText\('mistakes'/);
 assert.match(body,/studyText\(errorKeys\.has\(key\)\?key:'confirmed'\)/);
 assert.match(body,/say\(memoryMode\?'challenge':'active'/);
});

test('exam and teacher sessions keep answers hidden and preserve the continuation cue',()=>{
 const html=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
 const body=html.match(/<script\b[^>]*id="deen-tilawa-integration"[^>]*>([\s\S]*?)<\/script>/)?.[1];
 const focus=html.match(/<script\b[^>]*id="deen-mushaf-focus-script"[^>]*>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(body && focus);
 assert.match(body,/examActive=\['exam','teacher'\]\.includes\(sessionMode\)/);
 assert.match(body,/if\(!examActive&&e\.state==='locked'&&heard&&/);
 assert.match(body,/e\.hold\|\|e\.spanHold\)return/);
 assert.match(body,/if\(examActive\)\{mistakePanel\.hidden=true;return\}/);
 assert.match(focus,/function nextHidden\(\)\{if\(page\.classList\.contains\('tilawa-exam-active'\)\)return/);
 assert.match(body,/cueAyah=passage\.cueAyah/);
 assert.match(body,/if\(cueAyah!==null\)window\.deenTilawaGoToVerse\?\.\(Number\(selector\.value\),cueAyah\)/);
 assert.match(body,/mode:sessionMode,cueAyah\}\)/);
 assert.match(body,/examActive=false;clear\(\);unlockExamControls\(\)/);
 assert.match(body,/practicePage\.classList\.remove\('tilawa-exam-active'\)/);
});
