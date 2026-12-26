import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as panel from '../recitation-live-panel.mjs';

const key='noor-live-mushaf-lightweight-v1';
function fixture(value){
 const map=new Map(value===undefined?[]:[[key,value]]),writes=[];
 const getStorage=()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>{writes.push([k,v]);map.set(k,v);}});
 function mount(){
  const toggle=new EventTarget(),applied=[];
  panel.wireLiveLightweightPreference({toggle,getStorage,onChange:light=>applied.push(light)});
  return {toggle,applied,select:light=>{toggle.checked=light;toggle.dispatchEvent(new Event('change'));}};
 }
 return {mount,writes};
}
test('light mode is opt-in and does not write storage on initial mount',()=>{
 for(const value of [undefined,'0','true','yes','corrupt','']){
  const f=fixture(value),view=f.mount();
  assert.equal(view.toggle.checked,false);assert.deepEqual(view.applied,[false]);assert.deepEqual(f.writes,[]);
 }
});
test('explicit light mode survives remount, and explicitly switching off persists too',()=>{
 const f=fixture();let view=f.mount();view.select(true);
 assert.deepEqual(view.applied,[false,true]);assert.deepEqual(f.writes,[[key,'1']]);
 view=f.mount();assert.equal(view.toggle.checked,true);assert.deepEqual(view.applied,[true]);assert.equal(f.writes.length,1);
 view.select(false);assert.deepEqual(f.writes,[[key,'1'],[key,'0']]);
 view=f.mount();assert.equal(view.toggle.checked,false);assert.deepEqual(view.applied,[false]);assert.equal(f.writes.length,2);
});
test('denied or full local storage never prevents changing the presentation in memory',()=>{
 for(const getStorage of [()=>{throw Error('access denied');},()=>({getItem(){throw Error('denied');},setItem(){throw Error('quota');}}),()=>null]){
  const toggle=new EventTarget(),applied=[];
  panel.wireLiveLightweightPreference({toggle,getStorage,onChange:light=>applied.push(light)});
  assert.equal(toggle.checked,false);toggle.checked=true;toggle.dispatchEvent(new Event('change'));
  toggle.checked=false;toggle.dispatchEvent(new Event('change'));assert.deepEqual(applied,[false,true,false]);
 }
});
