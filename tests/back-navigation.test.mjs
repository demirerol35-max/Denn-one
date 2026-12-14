import test from 'node:test';
import assert from 'node:assert/strict';
import {backDestination,BACK_LABELS} from '../back-navigation.mjs';
test('back respects in-app depth, direct links and Home root',()=>{
 assert.equal(backDestination('home',4),'root');
 assert.equal(backDestination('quran',2),'history');
 for(const depth of [undefined,null,0,-1,'2',NaN])assert.equal(backDestination('arabic',depth),'home');
});
test('back labels cover five languages',()=>assert.deepEqual(Object.keys(BACK_LABELS),['fr','en','tr','de','ar']));
