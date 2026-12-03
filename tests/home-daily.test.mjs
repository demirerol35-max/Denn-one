import {test} from 'node:test';
import assert from 'node:assert/strict';
import {homeDaily} from '../home-daily.mjs';
test('Friday follows selected timezone rather than UTC',()=>{
 const now=new Date('2026-12-03T23:30:00Z');
 assert.equal(homeDaily({now,timezone:'Europe/Paris'}).isFriday,true);
 assert.equal(homeDaily({now,timezone:'America/New_York'}).isFriday,false);
});
test('all five languages have stable daily messages and Friday greetings',()=>{
 for(const language of ['fr','en','tr','de','ar']){
 const options={language,timezone:'Europe/Paris',now:new Date('2026-12-04T08:00:00Z')};
 const a=homeDaily(options),b=homeDaily({...options,now:new Date('2026-12-04T20:00:00Z')});
 assert.ok(a.message&&a.fridayGreeting);
 assert.equal(a.message,b.message);
 assert.equal(a.direction,language==='ar'?'rtl':'ltr');
 }
});
test('guest greeting never reveals stored account name',()=>{
 assert.equal(homeDaily({name:'Test',authenticated:false}).greeting,'Selam Aleykoum');
 assert.equal(homeDaily({name:' Test ',authenticated:true}).greeting,'Selam Aleykoum Test');
});
