import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const script=readFileSync(new URL('../android-reminders.js',import.meta.url),'utf8');

function fixture(){
  const nodes=new Map();
  class Node {
    set id(id){nodes.set(id,this)}
    textContent='';
    hidden=false;
    disabled=false;
    append(){}
    insertAdjacentElement(){}
    addEventListener(){}
    setAttribute(){}
  }
  for(const id of ['deen-android-reminders','deen-android-reminders-state','deen-android-reminders-toggle']){
    const node=new Node();node.id=id;
  }
  const bridge={postMessage(){}};
  const document={getElementById:id=>nodes.get(id),createElement:()=>new Node(),addEventListener(){}};
  runInNewContext(script,{window:{DeenOneAndroid:bridge,addEventListener(){}},document,
    localStorage:{getItem:()=>null},setTimeout(){},clearTimeout(){},queueMicrotask:f=>f(),Date});
  const base={type:'status',enabled:true,hasSchedule:true,notificationPermissionGranted:true,
    exactAlarmsAllowed:true,soundControlsAvailable:true,sound:{}};
  const show=state=>bridge.onmessage({data:JSON.stringify({...base,...state})});
  const status=()=>nodes.get('deen-android-reminders-state').textContent;
  const testDisabled=()=>nodes.get('deen-android-reminders-test').disabled;
  return {show,status,testDisabled};
}
test('ordinary sound permission and configured vibration delivery are independent',()=>{
  const f=fixture();
  f.show({notificationPermissionGranted:false,delivery:{appAllowed:true,configuredCount:2,blockedCount:0,ordinaryTestAllowed:false}});
  assert.equal(f.status(),'Rappels Android activés');
  assert.equal(f.testDisabled(),true);
});
test('all disabled, all blocked and partially blocked are distinct statuses',()=>{
  const f=fixture();
  for(const [delivery,pattern,disabled] of [
    [{appAllowed:true,configuredCount:0,blockedCount:0,ordinaryTestAllowed:true},/Toutes les prières sont désactivées/,false],
    [{appAllowed:true,configuredCount:2,blockedCount:2,ordinaryTestAllowed:false},/bloquent tous les rappels/,true],
    [{appAllowed:true,configuredCount:5,blockedCount:2,ordinaryTestAllowed:true},/Certaines prières sont bloquées/,false],
    [{appAllowed:false,configuredCount:3,blockedCount:3,ordinaryTestAllowed:false},/Rappels bloqués/,true]
  ]){
    f.show({delivery});
    assert.match(f.status(),pattern);
    assert.equal(f.testDisabled(),disabled);
  }
});
test('legacy APK and malformed delivery snapshots keep the original safe behavior',()=>{
  const f=fixture();
  for(const delivery of [undefined,{}, {appAllowed:true,configuredCount:1,blockedCount:9,ordinaryTestAllowed:true}]){
    f.show({notificationPermissionGranted:false,delivery});
    assert.match(f.status(),/Rappels bloqués/);
    assert.equal(f.testDisabled(),true);
  }
});
