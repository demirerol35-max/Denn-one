import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
test('all thirteen home universe destinations retain shortcuts and tabs',()=>{
 for(const route of ['quran','self-training','arabic','quiz','verse-training','prayer','dhikr','duas','calendar','mosques','events','solidarity','routine']){
  assert.ok(html.includes('data-go="'+route+'"'),route+' shortcut');
  assert.ok(html.includes('data-tab="'+route+'"'),route+' tab');
 }
});
test('bottom navigation retains its destinations and menu trigger; Arabic remains accessible',()=>{
 for(const route of ['home','prayer','quran','community','arabic'])assert.ok(html.includes('data-tab="'+route+'"'),route);
 assert.ok(html.includes('id="deen-page-menu"'));
});
