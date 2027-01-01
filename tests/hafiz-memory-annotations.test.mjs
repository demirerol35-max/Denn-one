// Reported on r89 (80532a0): an annotation on an older day was ignored because
// the saved estimate was never replayed. Each scenario below is checked against
// a rebuild without the saved estimates, or against an independent calculation.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY,RecitationAttempt,readHistory} from '../recitation-core.mjs';
import {saveResult,setSelfAssessment,setFlagDisputed} from '../hafiz-history-storage.mjs';
import {reviewMemory} from '../hafiz-fsrs.mjs';
import * as review from '../hafiz-review-availability.mjs';
import {MEMORY_KEY,SCHEDULE_KEY,readHafizMemory,dayNumber,dayText} from '../hafiz-memory.mjs';
import {collectQuranProgress,restoreQuranProgress,validateQuranProgress} from '../privacy/quran-progress.mjs';

const current={surah:112,counts:[4,2,4,5]};
const base=new Date();base.setHours(12,0,0,0);
const at=(day,hour=10)=>{const d=new Date(base);d.setDate(d.getDate()+day);d.setHours(hour,0,0,0);return d.getTime();};
const key=day=>dayText(dayNumber(at(day)));
const device=(entries=[])=>{const m=new Map(entries);return {map:m,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
let serial=0;
function attempt(day,{from=1,to=from,mode='memorization',hour=10,wrong=[]}={}){
 const a=new RecitationAttempt({...current,id:'n'+(++serial),now:at(day,hour)-60000,from,to,mode});
 for(let ayah=from;ayah<=to;ayah++)for(let word=1;word<=current.counts[ayah-1];word++){
  const w={surah:112,ayah,word};a.position({type:'position',state:'locked',expected:w,observed:[{word:w}]});
 }
 for(const [i,word] of wrong.entries())a.checker({type:'checker',id:'x'+serial+'-'+i,errorClass:'wrong_word',state:'confirmed',location:{surah:112,ayah:from,word},timeMs:1});
 return a.finish('stopped',at(day,hour));
}
const two=[1,2],save=(s,...rows)=>{for(const r of rows)assert.equal(saveResult(s,r),true);return s;};
const dispute=(s,r,value,errors=r.errors)=>{for(const e of errors)assert.equal(setFlagDisputed(s,{id:r.id,surah:112,endedAt:r.endedAt,errorId:e.id},value),true);};
const memory=(s,ayah=1)=>readHafizMemory(s,{now:at(0,12)}).find(r=>r.ayah===ayah);
const rebuilt=(s,ayah=1)=>{const c=device(s.map);c.removeItem(MEMORY_KEY);return memory(c,ayah);};
const due=s=>{const c=device(s.map);c.setItem(SCHEDULE_KEY,'adaptive90');return review.readSpacedVerseReview(c,{...current,now:at(0,12)});};
const same=(s,label)=>{for(const ayah of [1,2,3,4])assert.deepEqual(memory(s,ayah),rebuilt(s,ayah),label+' '+ayah);};
// Independent calculation, same thousandth precision as the saved form.
const milli=m=>m&&{stability:Math.round(m.stability*1000)/1000,difficulty:Math.round(m.difficulty*1000)/1000};
function expected(days){
 let m=null,last=null;
 for(const [day,grade] of days){m=milli(reviewMemory(m,m?day-last:0,grade));last=day;}
 return m&&{...m,lastDay:key(last)};
}
const equals=(got,want,label)=>assert.deepEqual(got&&{stability:got.stability,difficulty:got.difficulty,lastDay:got.lastDay},want??undefined,label);
// Two hundred later attempts on other verses push older ones out.
const filler=(n,{from=-4,verses=[2,3,4]}={})=>Array.from({length:n},(_,i)=>attempt(from+Math.floor(i*3/n),{from:verses[i%verses.length],hour:1+i%9}));

test('reported case: a dispute cancelled ten days back restores the failure',()=>{
 const s=device(),bad=attempt(-10,{wrong:two});
 save(s,attempt(-20),bad);dispute(s,bad,true);save(s,attempt(-5));
 assert.equal(memory(s).stability,29.547);equals(memory(s),expected([[-20,3],[-5,3]]));
 dispute(s,bad,false);
 assert.equal(memory(s).stability,5.161);equals(memory(s),expected([[-20,3],[-10,1],[-5,3]]));
 assert.equal(due(s).find(r=>r.ayah===1).dueDay,key(0));same(s,'rebuild');
});
test('successive disputes and cancellations always end at the same state as a rebuild',()=>{
 const s=device(),a=attempt(-30,{wrong:two}),b=attempt(-15,{wrong:two});
 save(s,attempt(-40),a,attempt(-25),b,attempt(-8));
 const start=memory(s),seen=new Map();
 for(const [x,y] of [[true,false],[true,true],[false,true],[false,false],[true,true],[false,false]]){
  dispute(s,a,x);same(s,'first');dispute(s,b,y);same(s,'second');
  const state=JSON.stringify([memory(s).stability,memory(s).difficulty]),k=x+'/'+y;
  if(seen.has(k))assert.equal(state,seen.get(k));seen.set(k,state);
 }
 assert.equal(seen.size,4);assert.equal(new Set(seen.values()).size,4);assert.deepEqual(memory(s),start);
 // One of the two flags only: the attempt becomes doubtful, no longer a failure.
 dispute(s,b,true,[b.errors[0]]);equals(memory(s),expected([[-40,3],[-30,1],[-25,3],[-8,3]]));same(s,'one flag');
});
test('a first attempt that failed and was then disputed leaves no estimate, and cancelling brings it back',()=>{
 const s=device(),bad=attempt(-12,{wrong:two});save(s,bad);
 assert.equal(memory(s).settled,false);const failed=memory(s);
 dispute(s,bad,true);assert.equal(memory(s),undefined);assert.equal(rebuilt(s),undefined);assert.deepEqual(due(s),[]);
 dispute(s,bad,false);assert.deepEqual(memory(s),failed);same(s,'cancelled');
 dispute(s,bad,true);save(s,attempt(-6));equals(memory(s),expected([[-6,3]]));same(s,'then learned');
 dispute(s,bad,false);equals(memory(s),expected([[-12,1],[-6,3]]));same(s,'cancelled later');
});
test('a comment changed on an older attempt is applied too',()=>{
 const s=device(),r=attempt(-9);save(s,attempt(-25),r);
 const ref={id:r.id,surah:112,endedAt:r.endedAt};
 assert.equal(setSelfAssessment(s,ref,'hard'),true);equals(memory(s),expected([[-25,3],[-9,2]]));
 assert.equal(setSelfAssessment(s,ref,null),true);equals(memory(s),expected([[-25,3],[-9,3]]));same(s,'comment');
});
test('annotations replay only kept attempts and never lose what left the history',()=>{
 const s=device(),bad=attempt(-12,{wrong:two});
 save(s,attempt(-60),attempt(-45),attempt(-30),...filler(196,{from:-28}),bad,attempt(-6),...filler(2));
 assert.equal(readHistory(s).length,200);assert.equal(readHistory(s).some(r=>r.from===1&&r.endedAt<at(-20)),false);
 const old=[[-60,3],[-45,3],[-30,3]];
 equals(memory(s),expected([...old,[-12,1],[-6,3]]));
 for(let i=0;i<2;i++){
  dispute(s,bad,true);equals(memory(s),expected([...old,[-6,3]]),'disputed');
  dispute(s,bad,false);equals(memory(s),expected([...old,[-12,1],[-6,3]]),'cancelled');
 }
 // Once evicted, the state at that moment is final.
 dispute(s,bad,true);save(s,...filler(200));
 assert.equal(readHistory(s).some(r=>r.id===bad.id),false);equals(memory(s),expected([...old,[-6,3]]),'evicted while disputed');
});
test('a practice day split by the history limit keeps its weakest result and stays correctable',()=>{
 const s=device(),first=attempt(-10,{hour:3}),bad=attempt(-10,{hour:20,wrong:two});
 save(s,attempt(-40),first,...filler(198,{from:-10}).map(r=>r),bad);
 save(s,...filler(1));
 assert.equal(readHistory(s).some(r=>r.id===first.id),false);assert.equal(readHistory(s).some(r=>r.id===bad.id),true);
 equals(memory(s),expected([[-40,3],[-10,1]]));assert.equal(memory(s).settled,false);
 dispute(s,bad,true);equals(memory(s),expected([[-40,3],[-10,3]]),'the evicted success remains');assert.equal(memory(s).settled,true);
 dispute(s,bad,false);equals(memory(s),expected([[-40,3],[-10,1]]));
});
test('an error repeated on the same word stays a failure after the earlier attempt leaves the history',()=>{
 const s=device(),one=attempt(-20,{wrong:[2]}),again=attempt(-10,{wrong:[2]});
 save(s,attempt(-50),one,...filler(197,{from:-18}),again);
 equals(memory(s),expected([[-50,3],[-10,1]]));
 save(s,...filler(2));assert.equal(readHistory(s).some(r=>r.id===one.id),false);
 equals(memory(s),expected([[-50,3],[-10,1]]),'evicted');
 dispute(s,again,true);equals(memory(s),expected([[-50,3]]));
 dispute(s,again,false);equals(memory(s),expected([[-50,3],[-10,1]]),'cancelled');
});
test('random annotations over a full history match an independent calculation at every step',()=>{
 let seed=11;const rnd=n=>(seed=(seed*48271)%2147483647)%n;
 for(let run=0;run<4;run++){
  const s=device(),mine=[];let day=-170;
  const truth=()=>expected(mine.filter(m=>!(m.bad&&m.disputed)).map(m=>[m.day,m.bad?1:3]));
  for(let step=0;step<45;step++){
   day+=1+rnd(6);if(day>=0)break;
   const bad=rnd(3)===0,r=attempt(day,{wrong:bad?two:[],hour:20});save(s,r);mine.push({r,day,bad,disputed:false});
   save(s,...Array.from({length:rnd(14)},(_,i)=>attempt(day,{from:2+i%3,hour:21})));
   const kept=new Set(readHistory(s).map(x=>x.id)),open=mine.filter(m=>m.bad&&kept.has(m.r.id));
   if(open.length)for(let k=0;k<2;k++){const m=open[rnd(open.length)];m.disputed=!m.disputed;dispute(s,m.r,m.disputed);}
   equals(memory(s),truth()??undefined,`run ${run} step ${step}`);
  }
  if(run===0)assert.equal(readHistory(s).length,200);
 }
});
test('estimates from another history, or that missed an eviction, are never mixed in',()=>{
 const a=save(device(),attempt(-60),attempt(-45),...filler(200,{from:-20})),b=save(device(),attempt(-3),...filler(5));
 const mixed=device(b.map);mixed.setItem(MEMORY_KEY,a.getItem(MEMORY_KEY));assert.deepEqual(memory(mixed),memory(b));
 // The estimate could not be saved while attempts were leaving: the classic
 // calendar, saved with the history itself, still keeps the ground gained.
 const c=device(),full={getItem:k=>c.getItem(k),setItem(k,v){if(k===MEMORY_KEY)throw Error('quota');c.setItem(k,v);}};
 save(c,attempt(-40),attempt(-38));save(full,attempt(-34),attempt(-26),...filler(200));
 assert.ok(memory(c).stability>=14);const before=memory(c);save(c,...filler(1));assert.deepEqual(memory(c),before);
});
test('a backup of a full history restores the same estimates and later annotations still work',()=>{
 const s=device(),bad=attempt(-12,{wrong:two});
 save(s,attempt(-60),attempt(-45),...filler(197,{from:-28}),bad,attempt(-6),...filler(1));
 const t=device();restoreQuranProgress(t,collectQuranProgress(s));
 assert.deepEqual(memory(t),memory(s));
 for(const value of [true,false]){dispute(s,bad,value);dispute(t,bad,value);assert.deepEqual(memory(t),memory(s));}
 equals(memory(t),expected([[-60,3],[-45,3],[-12,1],[-6,3]]));
});
test('a damaged FSRS setting never blocks saving or restoring the real progress',()=>{
 const s=save(device(),attempt(-9));s.setItem('deen-quran-favorites','[1]');
 for(const bad of ['broken','','null','{"a":1}','x'.repeat(600000)]){
  s.setItem(SCHEDULE_KEY,bad);s.setItem(MEMORY_KEY,bad);
  const copy=collectQuranProgress(s);
  assert.ok(copy.reading[HISTORY_KEY]);assert.equal(copy.reading['deen-quran-favorites'],'[1]');
  assert.equal(SCHEDULE_KEY in copy.reading,false);assert.equal(MEMORY_KEY in copy.reading,false);
  assert.equal(saveResult(device(s.map),attempt(-1)),true);
 }
 s.removeItem(SCHEDULE_KEY);s.removeItem(MEMORY_KEY);
 const copy=collectQuranProgress(s);
 for(const bad of ['broken','',7,null]){
  const damaged={reading:{...copy.reading,[SCHEDULE_KEY]:bad,[MEMORY_KEY]:bad}},t=device([[SCHEDULE_KEY,'adaptive95']]);
  assert.equal(validateQuranProgress(damaged).length,2);restoreQuranProgress(t,damaged);
  assert.equal(t.getItem(HISTORY_KEY),s.getItem(HISTORY_KEY));assert.equal(t.getItem(SCHEDULE_KEY),'adaptive95','the current choice stays');
  assert.deepEqual(memory(t),memory(s));
 }
 assert.throws(()=>validateQuranProgress({reading:{...copy.reading,[HISTORY_KEY]:'broken'}}),'real progress is still checked');
});
