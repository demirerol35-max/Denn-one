import {test} from 'node:test';
import assert from 'node:assert/strict';
import {eventsForYear,eventInstant,reminderPlan,addDays} from '../events-calendar.mjs';
const find=(year,id,settings={})=>eventsForYear(year,settings).find(e=>e.id===id);
test('Diyanet priority dates and two distinct events on December 10',()=>{
 assert.equal(find(2026,'rajab').date,'2026-12-10');assert.equal(find(2026,'regaip').date,'2026-12-10');
 const expected={miraj:'2027-01-04',baraat:'2027-01-22',ramadan:'2027-02-08',qadr27:'2027-03-05',fitr:'2027-03-09',arafah:'2027-05-15',adha:'2027-05-16',newYear:'2027-06-06',ashura:'2027-06-15',mawlid:'2027-08-13'};
 for(const [id,date]of Object.entries(expected))assert.equal(find(2027,id).date,date,id);
 assert.equal(eventsForYear(2027).filter(e=>e.id==='miraj').length,2);
});
test('MUIS night conventions and official calendar differences remain separate',()=>{
 assert.equal(find(2026,'rajab',{authority:'muis'}).date,'2026-12-11');
 assert.equal(find(2027,'miraj',{authority:'muis'}).date,'2027-01-05');
 assert.equal(find(2027,'fitr',{authority:'muis'}).date,'2027-03-10');
 assert.equal(find(2027,'adha',{authority:'muis'}).date,'2027-05-17');
});
test('annual renewal, leap year, custom observations and optional traditions',()=>{
 assert.equal(find(2028,'fitr').date,'2028-02-26');assert.equal(addDays('2028-02-28',1),'2028-02-29');
 assert.equal(find(2030,'ramadan').status,'estimated');assert.equal(find(2027,'regaip',{tradition:'common'}),undefined);
 assert.equal(find(2026,'rajab',{offset:1}).date,'2026-12-11');
 assert.equal(find(2027,'ramadan',{overrides:{'1448:ramadan':'2027-02-09'}}).status,'local');
 const events=eventsForYear(2027);assert.equal(new Set(events.map(e=>e.key)).size,events.length);
});
test('night countdown requires the correct location and date, never invents Maghrib',()=>{
 const e=find(2026,'regaip'),day={date:e.date,timezone:'Europe/Paris',timings:{Maghrib:'16:40'}};
 assert.equal(eventInstant(e,{zone:'Europe/Paris'}),null);
 assert.equal(eventInstant(e,{zone:'Europe/Paris',maghrib:()=>({...day,date:'2026-12-09'})}),null);
 assert.equal(eventInstant(e,{zone:'Europe/Paris',maghrib:()=>day}),Date.parse('2026-12-10T15:40Z'));
 assert.equal(eventInstant(e,{zone:'Asia/Istanbul',maghrib:()=>day}),null);
});
test('reminders honour opt-in, J-7/3/1, Maghrib, expired entries and DST',()=>{
 const e=find(2026,'regaip'),zone='Europe/Paris',now=Date.parse('2026-12-01T00:00Z'),maghrib=date=>({date,timezone:zone,timings:{Maghrib:'16:40'}});
 assert.deepEqual(reminderPlan([e],{},{zone,maghrib,now}),[]);
 const plan=reminderPlan([e],{reminders:true},{zone,maghrib,now});assert.equal(plan.length,4);assert.deepEqual(plan.map(p=>p.days),[7,3,1,0]);
 assert.equal(reminderPlan([e],{reminders:true},{zone,maghrib,now:Date.parse('2026-12-08T00:00Z')}).length,2);
 assert.equal(reminderPlan([e],{reminders:true,days:[1],maghrib:false},{zone,maghrib,now}).length,1);
});
test('all events and UI controls have complete five-language copy and safe references',async()=>{
 const {UI,EVENT_NAMES,eventContent}=await import('../events-content.mjs');
 for(const language of ['fr','tr','ar','en','de']){
  for(const [key,value]of Object.entries(UI))assert.ok(value[language]?.length,key+':'+language);
  for(const event of eventsForYear(2027)){
   assert.ok(EVENT_NAMES[event.id][language]);const c=eventContent(event,language);assert.ok(c.body&&c.dua.arabic&&c.dua.meaning);
   assert.ok(c.refs.every(r=>r.url.startsWith('https://')));
  }
 }
});
test('invalid local dates are ignored without crashing settings',()=>{
 assert.doesNotThrow(()=>eventsForYear(2027,{overrides:{'1448:ramadan':'2027-99-99'}}));
});


test('Regaip titles are localized without Turkish leakage', async()=>{
 const {EVENT_NAMES}=await import('../events-content.mjs');
 assert.deepEqual(EVENT_NAMES.regaip,{fr:'Nuit des souhaits',tr:'Regaip Kandili',ar:'ليلة الرغائب',en:'Night of Wishes',de:'Nacht der Wünsche'});
 for(const names of Object.values(EVENT_NAMES)) for(const lang of ['fr','ar','en','de']) assert.doesNotMatch(names[lang],/Kandili|Bayramı|Başlangıcı/u);
});


test('event settings and references follow the selected language',async()=>{
 const {words,eventContent}=await import('../events-content.mjs');
 const fr=eventContent({id:'regaip'},'fr');
 assert.ok(fr.refs.some(r=>r.label==='TDV · Nuit des souhaits'));
 assert.ok(fr.refs.some(r=>r.label==='Coran 2:201'));
 assert.match(words('fr').kandil,/nuits commémoratives/);
 assert.match(eventContent({id:'qadr27'},'fr').body,/Nuit du Destin/);
 assert.ok(eventContent({id:'regaip'},'tr').refs.some(r=>r.label==='TDV · Regaib Gecesi'));
});
