import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateListing,LIMITS,LOCALES} from '../scripts/check-play-listing.mjs';
const draft=()=>JSON.parse(fs.readFileSync(new URL('../release/play-listing.json',import.meta.url),'utf8'));
test('all five Play drafts meet field lengths and brand requirements',()=>{
 const counts=validateListing(draft());assert.deepEqual(Object.keys(counts),LOCALES);
 for(const row of Object.values(counts))for(const [field,n] of Object.entries(row))assert.ok(n>0&&n<=LIMITS[field]);
});
test('reject missing language, excessive length, fabricated publication status and contact details',()=>{
 for(const change of [d=>delete d.locales.ar,d=>d.locales['fr-FR'].short='x'.repeat(81),d=>d.locales['en-US'].full='x'.repeat(4001),d=>d.status='published',d=>d.locales['de-DE'].name='Other',d=>d.locales['tr-TR'].full='test@example.com']){
  const d=draft();change(d);assert.throws(()=>validateListing(d));
 }
});
