import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {reflections,reflectionLanguages} from '../home-reflections.mjs';
import {QURAN_DUAS} from '../duas-quran.mjs';
import {homeDaily} from '../home-daily.mjs';

const data=JSON.parse(fs.readFileSync(new URL('../data/widget-daily.json',import.meta.url),'utf8'));
test('native widget data exactly matches the existing five-language catalogues',()=>{
 assert.equal(data.version,1);assert.deepEqual(data.languages,reflectionLanguages);
 assert.equal(data.reflections.length,365);assert.deepEqual(data.reflections,reflections);
 assert.deepEqual(data.verses,QURAN_DUAS.filter(x=>x.arabic.length<=100).map(({ref,arabic,title})=>({ref,arabic,title})));
 assert.equal(data.verses.length,21);
 for(const d of ['1969-12-31','2026-12-13','2027-01-01','2028-02-29'])for(const language of data.languages){
  const now=new Date(d+'T12:00:00Z'),ordinal=Math.floor(now.getTime()/86400000);
  assert.equal(data.reflections[((ordinal%365)+365)%365][data.languages.indexOf(language)],homeDaily({language,timezone:'UTC',now}).message);
 }
});
test('three daily widgets retain their own providers and use shared refresh and settings',()=>{
 const base=new URL('../android/app/src/main/',import.meta.url),read=p=>fs.readFileSync(new URL(p,base),'utf8');
 const manifest=read('AndroidManifest.xml'),renderer=read('java/com/deenone/prayers/PrayerWidget.kt'),settings=read('java/com/deenone/prayers/PrayerWidgetSettings.kt');
 for(const [name,provider] of [['reflection','DailyReflectionWidget'],['verse','DailyVerseWidget'],['hijri','DailyHijriWidget']]){
  assert.ok(manifest.includes('com.deenone.prayers.'+provider));assert.ok(renderer.includes(provider+'::class.java'));assert.ok(settings.includes('R.layout.widget_daily_'+name));
  const layout=read('res/layout/widget_daily_'+name+'.xml');for(const id of ['root','background','title','settings','date','daily_body','daily_detail'])assert.ok(layout.includes('widget_'+id));
  assert.ok(read('res/xml/widget_daily_'+name+'.xml').includes('home_screen'));
 }
 for(const language of data.languages)assert.ok(read('res/values'+(language==='fr'?'':'-'+language)+'/widget_daily_strings.xml').includes('widget_daily_hijri_note'));
 assert.ok(renderer.includes('deviceMidnight'));assert.ok(renderer.includes('if (dailyActive) deviceMidnight'));
});
