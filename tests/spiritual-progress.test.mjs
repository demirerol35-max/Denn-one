import test from 'node:test';
import assert from 'node:assert/strict';
import {spiritualProgress} from '../spiritual-progress.mjs';
import {RecitationAttempt,saveResult} from '../recitation-core.mjs';

test('local week keeps separate counts, rejects bad references and never double counts a saved day',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const set=(k,v)=>storage.setItem(k,JSON.stringify(v));
 const now=new Date(2027,0,2,12).getTime();
 set('deen-prayer-journal-v1',{'2026-12-26':['isha'],'2026-12-27':['fajr','fajr','x'],'2027-01-02':['dhuhr','asr'],'2027-01-03':['isha']});
 set('deen-quran-goal-history',{'2026-12-26':42,'2026-12-27':3,'2026-12-29':-1,'2027-01-02':5});
 set('deen-quran-daily-goal',{day:'2027-01-02',verses:['1:1','1:1','1:8','114:6','114:7','115:1','0:1',null]});
 set('deen-quran-plan-pages',[1,1,0,604,605,3.5,'4']);
 for(const [i,mode] of ['memorization','memorization','teacher','exam','reading'].entries()){
  const a=new RecitationAttempt({id:'s'+i,mode,surah:112,counts:[1,1,1,1],from:1,to:1,now:now-10000+i*100});
  const word={surah:112,ayah:1,word:1};
  a.position({type:'position',state:'locked',expected:word,observed:[{word}]});
  assert.equal(saveResult(storage,a.finish('completed',a.startedAt+50)),true);
 }
 const before=[...store],report=spiritualProgress(storage,now);
 assert.equal(report.days.length,7);
 assert.equal(report.days[0].day,'2026-12-27');
 assert.deepEqual(report.week,{prayers:3,verses:5,practice:1});
 assert.equal(report.pages,2);
 assert.equal(report.partial,false);
 assert.deepEqual([...store],before);
});
test('spiritual progress is read only and reports malformed or blocked device storage',()=>{
 for(const getItem of [()=>'{',()=>{throw Error('disabled')}]){
  const report=spiritualProgress({getItem});
  assert.equal(report.partial,true);
  assert.deepEqual(report.week,{prayers:0,verses:0,practice:0});
  assert.equal(report.pages,null);
 }
});

test('spiritual progress keeps an unknown review count distinct from zero',()=>{
 const now=new Date(2026,2,27,12).getTime(),key='deen-recitation-history-v1';
 const store=new Map([['deen-quran-plan-pages','[1,2]']]);
 const storage={getItem:k=>store.get(k)??null,setItem(){throw Error('read only');}};
 assert.equal(spiritualProgress(storage,now).due,0);
 for(const bad of ['{',JSON.stringify({version:1,sessions:[],spaced:[{bad:true}]})]){
  store.set(key,bad);
  const report=spiritualProgress(storage,now);
  assert.equal(report.due,null);assert.equal(report.partial,true);assert.equal(report.pages,2);
  assert.equal(store.get(key),bad);
 }
 const blocked=spiritualProgress({getItem:k=>{if(k===key)throw Error('disabled');return storage.getItem(k);}},now);
 assert.equal(blocked.due,null);assert.equal(blocked.partial,true);assert.equal(blocked.pages,2);
 store.delete(key);assert.equal(spiritualProgress(storage,now).due,0);
});

test('spiritual progress discloses a partial review total when saved chapter references conflict',()=>{
 const now=new Date(2026,2,27,12).getTime(),last={id:'saved',startedAt:now-1000,endedAt:now-500};
 const raw=JSON.stringify({version:1,sessions:[],
  hafiz:[{surah:113,counts:[5,4,4,4,4],learned:[1],passed:[],chapterPassed:false,last}],
  spaced:[{surah:113,counts:[4,4,4,4,4],entries:[[1,1,'2026-03-26']],last},
   {surah:112,counts:[4,2,4,5],entries:[[2,1,'2026-03-26']],last}]});
 const storage={getItem:key=>key==='deen-recitation-history-v1'?raw:null,setItem(){throw Error('read only');}};
 const report=spiritualProgress(storage,now);
 assert.equal(report.due,1);assert.equal(report.reviewPending,1);
});

test('Khatm dashboard distinguishes missing confirmations from unreadable or interrupted state',()=>{
 const key='deen-quran-plan-pages',pending='deen-quran-khatm-pending';
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem(){throw Error('read only');}};
 assert.equal(spiritualProgress(storage).pages,0);
 for(const bad of ['{broken','null','{}','42','"[]"']){
  store.set(key,bad);
  const report=spiritualProgress(storage);
  assert.equal(report.pages,null);assert.equal(report.partial,true);
  assert.equal(store.get(key),bad);
 }
 store.set(key,'[1,2,2,604]');
 for(const raw of ['{broken',JSON.stringify({history:[],pages:[],start:'2026-12-29'})]){
  store.set(pending,raw);const before=[...store];
  const report=spiritualProgress(storage);
  assert.equal(report.pages,null);assert.equal(report.partial,true);assert.deepEqual([...store],before);
 }
 store.delete(pending);
 assert.equal(spiritualProgress(storage).pages,3);
 const report=spiritualProgress({getItem(k){if(k===pending)throw Error('unavailable');return storage.getItem(k);}});
 assert.equal(report.pages,null);assert.equal(report.partial,true);
});

test('reading goals keep the last exact day even if its summary write was interrupted',()=>{
 const now=new Date(2026,11,30,12).getTime();
 const store=new Map([
  ['deen-quran-daily-goal',JSON.stringify({day:'2026-12-29',target:15,verses:['1:1','1:1','1:7','1:8','01:1']})],
  ['deen-quran-goal-history',JSON.stringify({'2026-12-28':3,'2026-12-29':1})]
 ]);
 const before=[...store],report=spiritualProgress({getItem:k=>store.get(k)??null},now);
 assert.equal(report.days.find(d=>d.day==='2026-12-29').verses,2);
 assert.equal(report.week.verses,5);
 assert.deepEqual([...store],before);
});

test('a summary without today’s exact verse references is counted but marked partial',()=>{
 const now=new Date(2026,11,30,12).getTime();
 const store=new Map([['deen-quran-goal-history',JSON.stringify({'2026-12-30':5})]]);
 const report=spiritualProgress({getItem:k=>store.get(k)??null},now);
 assert.equal(report.week.verses,5);
 assert.equal(report.partial,true);
});
