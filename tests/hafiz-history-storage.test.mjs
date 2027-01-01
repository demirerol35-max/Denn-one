import test from 'node:test';
import assert from 'node:assert/strict';
import {RecitationAttempt,readHistory,HISTORY_KEY} from '../recitation-core.mjs';
import {saveResult,migrateHafizHistory,setSelfAssessment,setFlagDisputed} from '../hafiz-history-storage.mjs';
const ref=(word,ayah=1)=>({surah:112,ayah,word});
const event=word=>({type:'position',state:'locked',expected:ref(word),observed:[{word:ref(word)}]});
const make=()=>new RecitationAttempt({surah:112,counts:[4,2,4,5],mode:'memorization',now:100,id:'attempt'});
const error=()=>({type:'checker',id:'e',errorClass:'wrong_word',state:'confirmed',location:ref(2),timeMs:1});

test('saving a new Hafiz result never replaces a malformed or unsupported existing archive',()=>{
 const a=make();a.position(event(1));const r=a.finish('stopped',200);
 const invalid=['','null','[]','{}',JSON.stringify({version:2,sessions:[]}),
  JSON.stringify({version:1,sessions:[r,{id:'damaged'}]}),
  JSON.stringify({version:1,sessions:Array(201).fill(r)})];
 for(const initial of invalid){
  let raw=initial,writes=0;
  const device={getItem:()=>raw,setItem(k,v){writes++;raw=v;}};
  assert.equal(saveResult(device,r),false,initial.slice(0,100));
  assert.equal(writes,0);assert.equal(raw,initial);
 }
});

test('saving a Hafiz result does not overwrite a changed history snapshot',()=>{
 const a=make();a.position(event(1));const r=a.finish('stopped',200);
 const initial=JSON.stringify({version:1,sessions:[]});
 const restored=JSON.stringify({version:1,sessions:[{...r,id:'restored'}]});
 let raw=initial,writes=0,reads=0;
 const device={getItem(key){if(key!==HISTORY_KEY)return null;const value=raw;if(++reads===1)raw=restored;return value;},
  setItem(key,v){if(key!==HISTORY_KEY)return;writes++;raw=v;}};
 assert.equal(saveResult(device,r),false);assert.equal(writes,0);assert.equal(raw,restored);
 assert.equal(saveResult(device,r),true);
 assert.deepEqual(readHistory(device).map(row=>row.id),['restored',r.id]);
});

test('passive Hafiz migration and annotations do not overwrite a replaced history',()=>{
 const a=make();for(let i=1;i<=4;i++)a.position(event(i));
 const clean=a.finish('stopped',200);
 const b=new RecitationAttempt({id:'flagged',surah:112,counts:[4,2,4,5],mode:'memorization',from:1,to:1,now:300});
 b.position(event(1));b.checker(error());const flagged=b.finish('stopped',400);
 const single=new RecitationAttempt({id:'single',surah:112,counts:[4,2,4,5],mode:'memorization',from:1,to:1,now:500});
 for(let i=1;i<=4;i++)single.position(event(i));const selected=single.finish('stopped',600);
 for(const [initial,action] of [
  [{version:1,sessions:[selected]},s=>migrateHafizHistory(s,{current:{surah:112,counts:[4,2,4,5]},now:1000})],
  [{version:1,sessions:[selected]},s=>setSelfAssessment(s,{id:selected.id,surah:selected.surah,endedAt:selected.endedAt},'hard')],
  [{version:1,sessions:[flagged]},s=>setFlagDisputed(s,{id:flagged.id,surah:flagged.surah,endedAt:flagged.endedAt,errorId:flagged.errors[0].id},true)]
 ]){
  const restored=JSON.stringify({...initial,sessions:[clean,...initial.sessions]});
  let raw=JSON.stringify(initial),writes=0,reads=0;
  const device={getItem(key){if(key!==HISTORY_KEY)return null;const value=raw;if(++reads===1)raw=restored;return value;},setItem(k,v){writes++;raw=v;}};
  assert.equal(action(device),false);assert.equal(writes,0);assert.equal(raw,restored);
 }
});
