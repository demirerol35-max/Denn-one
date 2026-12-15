import test from 'node:test';
import assert from 'node:assert/strict';
import {MENU_GROUPS,MENU_LABELS,MENU_SHORTCUTS,PRAYER_ROUTE_LABELS,menuRouteGroups} from '../menu-layout.mjs';
test('every existing route belongs to exactly one menu group',()=>{
 const routes=menuRouteGroups();assert.equal(routes.length,25);assert.equal(new Set(routes).size,25);
 assert.deepEqual([...routes].sort(),['home','quran','self-training','quiz','verse-training','dhikr','calendar','events','arabic','duas','solidarity','prayer','qibla','mosques','account','settings','routine','prayer-learning','prophets','allah-names','qudsi','tasbih','dhikr-routines','dhikr-reminders','community'].sort());
});
test('menu group names and controls are translated in all five languages',()=>{
 const langs=['fr','en','tr','de','ar'];
 for(const group of MENU_GROUPS)for(const lang of langs)assert.ok(group.labels[lang]?.trim());
 for(const lang of langs)assert.equal(MENU_LABELS[lang].length,3);
});

test('all direct shortcuts are unique, translated, and target existing routes',()=>{
 assert.equal(new Set(MENU_SHORTCUTS.map(x=>x.id)).size,MENU_SHORTCUTS.length);
 for(const x of MENU_SHORTCUTS){assert.ok(menuRouteGroups().includes(x.route));assert.ok(MENU_GROUPS.some(g=>g.id===x.group));assert.equal(x.labels.length,5);assert.ok(x.labels.every(Boolean));assert.ok(x.target.startsWith('#'))}
 for(const lang of ['fr','en','tr','de','ar']){assert.equal(PRAYER_ROUTE_LABELS[lang].length,2);assert.notEqual(...PRAYER_ROUTE_LABELS[lang])}
});
