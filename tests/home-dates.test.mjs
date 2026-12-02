import {test} from 'node:test';
import assert from 'node:assert/strict';
import {homeDates} from '../home-dates.mjs';
test('clock and date use the same local timezone',()=>{
 const now=new Date('2026-12-03T23:30:00Z');
 const paris=homeDates({language:'fr',timezone:'Europe/Paris',now});
 const ny=homeDates({language:'fr',timezone:'America/New_York',now});
 assert.equal(paris.time,'00:30');
 assert.equal(ny.time,'18:30');
 assert.match(paris.civil,/vendredi 4 décembre 2026/);
 assert.match(ny.civil,/jeudi 3 décembre 2026/);
});
test('all supported languages format civil dates',()=>{
 for(const language of ['fr','en','tr','de','ar']){
 const result=homeDates({language,timezone:'Europe/Paris',now:new Date('2026-12-04T12:00:00Z')});
 assert.ok(result.time&&result.civil);
 }
});
