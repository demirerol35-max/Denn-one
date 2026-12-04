import test from 'node:test';
import assert from 'node:assert/strict';
import {homeDaily,dailyMessages} from '../home-daily.mjs';

for(const language of ['fr','en','tr','de','ar']){
 test(language+' has 365 distinct offline messages',()=>{
  const messages=dailyMessages(language);
  assert.equal(messages.length,365);
  assert.equal(new Set(messages).size,365);
  const seen=new Set();
  for(let i=0;i<365;i++) seen.add(homeDaily({language,timezone:'UTC',now:new Date(Date.UTC(2026,0,1+i))}).message);
  assert.equal(seen.size,365);
 });
 test(language+' respects authentication and direction',()=>{
  assert.ok(!homeDaily({language,name:'Example'}).greeting.includes('Example'));
  assert.ok(homeDaily({language,name:'Example',authenticated:true}).greeting.includes('Example'));
  assert.equal(homeDaily({language}).direction,language==='ar'?'rtl':'ltr');
 });
}
test('Friday follows selected timezone',()=>{
 const now=new Date('2026-12-03T23:30:00Z');
 assert.equal(homeDaily({now,timezone:'Europe/Paris'}).isFriday,true);
 assert.equal(homeDaily({now,timezone:'America/New_York'}).isFriday,false);
});
test('daily message is stable within a local day',()=>{
 const a=homeDaily({timezone:'Europe/Paris',now:new Date('2026-12-04T00:00:00Z')});
 const b=homeDaily({timezone:'Europe/Paris',now:new Date('2026-12-04T20:00:00Z')});
 assert.equal(a.message,b.message);
 assert.ok(a.fridayGreeting);
});

test('365 authored rows have complete translations and no generated combinations',async()=>{
 const {reflections,reflectionLanguages}=await import('../home-reflections.mjs');
 assert.equal(reflections.length,365);
 assert.deepEqual(reflectionLanguages,['fr','en','tr','de','ar']);
 for(const row of reflections){
  assert.equal(row.length,5);
  assert.ok(row.every(text=>typeof text==='string'&&text.trim()===text&&text.length>10));
  assert.match(row[4],/[\u0600-\u06ff]/);
 }
 assert.equal(dailyMessages('fr')[0],'Accorde un moment au silence et à la gratitude.');
 assert.equal(dailyMessages('fr')[112],'Renouvelle ton intention de faire le bien.');
 assert.deepEqual(dailyMessages('unknown'),dailyMessages('fr'));
 assert.equal(homeDaily({language:'unknown',now:new Date('2026-12-04T10:00:00Z')}).message,homeDaily({language:'fr',now:new Date('2026-12-04T10:00:00Z')}).message);
});
test('rotation advances exactly once across leap day and the year boundary',()=>{
 for(const iso of ['2028-02-28','2028-02-29','2026-12-31']){
  const now=new Date(iso+'T12:00:00Z'),next=new Date(now.getTime()+86400000);
  const messages=dailyMessages('fr'),a=messages.indexOf(homeDaily({now,timezone:'UTC'}).message),b=messages.indexOf(homeDaily({now:next,timezone:'UTC'}).message);
  assert.equal(b,(a+1)%365);
 }
});
