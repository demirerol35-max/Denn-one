import test from 'node:test';
import assert from 'node:assert/strict';
import {NEWS} from '../discover-content.mjs';
import {reviewReport,formatReport,REVIEW_SOURCES} from '../scripts/news-review-report.mjs';
const seed={version:1,revision:1,updated:'2026-12-09',items:NEWS};
test('editorial report distinguishes recent articles, archives and overdue source review',()=>{
 const raw=JSON.stringify(seed),first=reviewReport(raw,'2026-12-09');
 assert.equal(first.recent,3);assert.equal(first.archived,0);assert.equal(first.needsReview.length,0);assert.equal(first.needsNewArticles,false);
 const later=reviewReport(raw,'2026-12-16');
 assert.equal(later.needsReview.length,3);assert.equal(later.recent,2);
 const expired=reviewReport(raw,'2026-12-23');
 assert.equal(expired.recent,0);assert.equal(expired.archived,3);assert.equal(expired.needsNewArticles,true);
 assert.match(formatReport(expired),/moins de deux articles récents/);
 assert.match(formatReport(expired),/Aucune publication automatique/);
});
test('report accepts intentional withdrawal, refuses malformed and future catalogue',()=>{
 assert.equal(reviewReport(JSON.stringify({...seed,items:[]}),'2026-12-09').needsNewArticles,true);
 assert.throws(()=>reviewReport(JSON.stringify(seed),'2026-12-08'));
 assert.throws(()=>reviewReport('not json','2026-12-09'));
 assert.ok(REVIEW_SOURCES.every(s=>new URL(s.url).protocol==='https:'));
});
