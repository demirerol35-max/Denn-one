import test from 'node:test';
import assert from 'node:assert/strict';
import {QURAN_GOAL_KEY as goal,QURAN_GOAL_HISTORY_KEY as history,readQuranGoal,updateQuranGoal,validGoalVerse} from '../quran-goal-progress.mjs';

const today='2026-12-30',yesterday='2026-12-29';
function device(initial={}){
 const data=new Map(Object.entries(initial).map(([k,v])=>[k,JSON.stringify(v)]));
 let writes=0,fail=0;
 const storage={getItem:k=>data.get(k)??null,setItem(k,v){if(++writes===fail)throw Error('interrupted');data.set(k,v);}};
 return {data,storage,failAt:n=>{fail=n;writes=0;}};
}

test('canonical verse references, valid dates and duplicate confirmations are shared',()=>{
 for(const ref of ['1:1','1:7','2:286','114:6'])assert.equal(validGoalVerse(ref),true);
 for(const ref of ['0:1','01:1','1:01','1:8','2:287','112:5','114:7','115:1',null,42,'1:1\n'])assert.equal(validGoalVerse(ref),false);
 const {storage,data}=device({[goal]:{day:today,target:15,verses:['1:1','1:1','1:8','114:6']},[history]:{[today]:10,[yesterday]:3,'2026-02-30':5,'2026-13-01':3}});
 const before=[...data],v=readQuranGoal(storage,today);
 assert.deepEqual(v.history,{[today]:2,[yesterday]:3});assert.equal(v.count,2);assert.equal(v.target,15);
 assert.deepEqual([...data],before);
 updateQuranGoal(storage,{verse:'1:1'},today);
 updateQuranGoal(storage,{verse:'2:286'},today);
 assert.deepEqual(readQuranGoal(storage,today).verses,['1:1','114:6','2:286']);
 assert.equal(JSON.parse(data.get(history))[today],3);
 assert.throws(()=>updateQuranGoal(storage,{verse:'114:7'},today));
});

test('missing exact references and malformed or future records are preserved without writes',()=>{
 for(const raw of [null,'{','null','[]',JSON.stringify({day:today,verses:null}),JSON.stringify({day:'2026-12-31',verses:['1:1']})]){
  const {storage,data}=device({[history]:{[today]:5}});
  if(raw!==null)data.set(goal,raw);
  const before=[...data],v=readQuranGoal(storage,today);
  assert.equal(v.count,5);assert.equal(v.partial,true);assert.equal(v.writable,false);
  assert.throws(()=>updateQuranGoal(storage,{verse:'1:1'},today));
  assert.throws(()=>updateQuranGoal(storage,{target:20},today));
  assert.deepEqual([...data],before);
 }
 const {storage,data}=device({[goal]:{target:10,day:today,verses:['1:1']}});
 data.set(history,'{broken');
 const before=[...data];assert.equal(readQuranGoal(storage,today).count,1);
 assert.throws(()=>updateQuranGoal(storage,{verse:'1:2'},today));assert.deepEqual([...data],before);
});

test('a rollover persists the last exact day before overwriting it, even on storage failure',()=>{
 for(const failAt of [1,2,3,0]){
  const {storage,data,failAt:fail}=device({[goal]:{day:yesterday,target:15,verses:['1:1','1:2']},[history]:{[yesterday]:1}});
  fail(failAt);
  if(failAt)assert.throws(()=>updateQuranGoal(storage,{verse:'114:6'},today));
  else updateQuranGoal(storage,{verse:'114:6'},today);
  const v=readQuranGoal(storage,today);
  assert.equal(v.history[yesterday],2);assert.equal(v.target,15);
  assert.equal(v.count,failAt===1||failAt===2?0:1);
  if(failAt===1||failAt===2)assert.equal(JSON.parse(data.get(goal)).day,yesterday);
  fail(0);updateQuranGoal(storage,{verse:'114:6'},today);
  assert.deepEqual(readQuranGoal(storage,today).history,{[today]:1,[yesterday]:2});
 }
});

test('target changes do not confirm a verse, and an interrupted summary is repaired on retry',()=>{
 const {storage,failAt}=device();
 updateQuranGoal(storage,{target:25},today);
 assert.equal(readQuranGoal(storage,today).count,0);
 failAt(2);assert.throws(()=>updateQuranGoal(storage,{verse:'112:1'},today));
 assert.equal(readQuranGoal(storage,today).count,1);
 failAt(0);updateQuranGoal(storage,{verse:'112:1'},today);
 assert.equal(readQuranGoal(storage,today).count,1);
 assert.equal(readQuranGoal(storage,today).target,25);
});

test('restoring the Nuh book keeps the current reading goal, Khatm and Hafiz storage intact',async()=>{
 const {restoreQuranProgress,collectQuranProgress}=await import('../privacy/quran-progress.mjs');
 const {PROPHET_BOOK_KEY}=await import('../prophet-book.mjs');
 const {NUH_BOOK_KEY,NUH_BOOK_SIZE_KEY}=await import('../prophet-nuh.mjs');
 const {HISTORY_KEY}=await import('../recitation-core.mjs');
 const {storage,data}=device({[goal]:{day:today,target:15,verses:['1:1','1:2']},[history]:{[today]:2},'deen-quran-plan-pages':[1,2], [HISTORY_KEY]:{version:1,sessions:[]},[PROPHET_BOOK_KEY]:2});
 data.set(PROPHET_BOOK_KEY,'2');
 const before=[...data];
 restoreQuranProgress(storage,{reading:{[NUH_BOOK_KEY]:'7',[NUH_BOOK_SIZE_KEY]:'xlarge'}});
 for(const [key,value] of before)assert.equal(data.get(key),value,key);
 assert.equal(collectQuranProgress(storage).reading[NUH_BOOK_KEY],'7');
 assert.equal(readQuranGoal(storage,today).count,2);
 updateQuranGoal(storage,{verse:'1:3'},today);
 assert.equal(data.get(NUH_BOOK_KEY),'7');assert.equal(data.get(PROPHET_BOOK_KEY),'2');
 assert.equal(readQuranGoal(storage,today).count,3);
});
