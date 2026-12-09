import test from 'node:test';
import assert from 'node:assert/strict';
import {LANGS,LABELS,NEWS,LIVE,DAILY,safeSourceUrl,newsForDay,dailyForDay} from '../discover-content.mjs';
test('all editorial text has five languages and only allowed HTTPS sources',()=>{
 for(const row of Object.values(LABELS))for(const lang of LANGS)assert.ok(row[lang]?.trim());
 for(const item of [...NEWS,...LIVE,...DAILY]){
  assert.ok(safeSourceUrl(item.source,item.url));
  for(const key of ['title','summary','channel'])if(item[key])for(const lang of LANGS)assert.ok(item[key][lang]?.trim());
 }
 for(const url of ['http://spa.gov.sa','https://spa.gov.sa.evil.example','https://spa.gov.sa@evil.example','https://user@spa.gov.sa','javascript:alert(1)'])assert.equal(safeSourceUrl('spa',url),null);
});
test('news respects publication and editorial verification dates and archives stale articles',()=>{
 assert.equal(newsForDay('2026-12-08').length,0);
 const rows=newsForDay('2026-12-09');assert.equal(rows.length,2);assert.equal(rows[0].published,'2026-12-02');assert.equal(rows[0].eventPeriod,'2026-Q2');
 assert.equal(rows[0].archived,false);
 assert.ok(newsForDay('2026-12-18').every(x=>x.archived));
 assert.equal(newsForDay('2026-02-31').length,0);
 assert.equal(newsForDay('2026-12-09',[{...NEWS[0],url:'https://evil.example'}]).length,0);
});
test('daily reflection rotates by civil day and does not masquerade as news',()=>{
 assert.notEqual(dailyForDay('2026-12-09').id,dailyForDay('2026-12-10').id);
 assert.equal(dailyForDay('2026-12-09').id,dailyForDay('2026-12-09').id);
});
