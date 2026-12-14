import test from 'node:test';
import assert from 'node:assert/strict';
import {MENU_GROUPS,MENU_LABELS,menuRouteGroups} from '../menu-layout.mjs';
test('every existing route belongs to exactly one menu group',()=>{
 const routes=menuRouteGroups();assert.equal(routes.length,16);assert.equal(new Set(routes).size,16);
 assert.deepEqual([...routes].sort(),['home','quran','self-training','quiz','verse-training','dhikr','calendar','events','arabic','duas','solidarity','prayer','mosques','account','settings','routine'].sort());
});
test('menu group names and controls are translated in all five languages',()=>{
 const langs=['fr','en','tr','de','ar'];
 for(const group of MENU_GROUPS)for(const lang of langs)assert.ok(group.labels[lang]?.trim());
 for(const lang of langs)assert.equal(MENU_LABELS[lang].length,3);
});
