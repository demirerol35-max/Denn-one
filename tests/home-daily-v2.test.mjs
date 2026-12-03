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
