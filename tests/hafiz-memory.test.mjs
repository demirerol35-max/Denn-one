import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY,RecitationAttempt,readHistory} from '../recitation-core.mjs';
import {saveResult,setSelfAssessment,setFlagDisputed} from '../hafiz-history-storage.mjs';
import * as review from '../hafiz-review-availability.mjs';
import {readHafizPracticePlans} from '../hafiz-session-planner.mjs';
import {MEMORY_KEY,SCHEDULE_KEY,MAX_REVIEW_DAYS,HAFIZ_SCHEDULES,readHafizSchedule,saveHafizSchedule,readHafizMemory,scheduledHistory,sanitizeHafizMemory,updateHafizMemory,dayNumber,dayText} from '../hafiz-memory.mjs';
import {collectQuranProgress,restoreQuranProgress} from '../privacy/quran-progress.mjs';

const current={surah:112,counts:[4,2,4,5]};
// Recent real dates: the core checks that an attempt is not in the future.
const base=new Date();base.setHours(12,0,0,0);
const at=(day,hour=10)=>{const d=new Date(base);d.setDate(d.getDate()+day);d.setHours(hour,0,0,0);return d.getTime();};
const key=day=>dayText(dayNumber(at(day)));
const memoryStorage=(entries=[])=>{const m=new Map(entries);return {map:m,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
let serial=0;
function attempt(day,{from=1,to=from,mode='memorization',hour=10,wrong=null,hint=false,ref=current}={}){
 const a=new RecitationAttempt({...ref,id:'a'+(++serial),now:at(day,hour)-60000,from,to,mode});
 for(let ayah=from;ayah<=to;ayah++)for(let word=1;word<=ref.counts[ayah-1];word++){
  const w={surah:ref.surah,ayah,word};a.position({type:'position',state:'locked',expected:w,observed:[{word:w}]});
 }
 for(const [i,w] of (wrong??[]).entries())a.checker({type:'checker',id:'e'+serial+i,errorClass:'wrong_word',state:'confirmed',location:{surah:ref.surah,ayah:w[0],word:w[1]},timeMs:1});
 if(hint)a.hint?.();
 return a.finish('stopped',at(day,hour));
}
const save=(s,...rows)=>{for(const r of rows)assert.equal(saveResult(s,r),true);return s;};
const schedule=(s,day=0)=>review.readSpacedVerseReview(s,{...current,now:at(day,12)});
const verse=(s,ayah=1,day=0)=>readHafizMemory(s,{now:at(day,12)}).find(r=>r.ayah===ayah);
const failed=[[1,1],[1,3]];

test('the classic calendar stays the default, byte for byte, and the choice is reversible',()=>{
 const s=save(memoryStorage(),attempt(-9),attempt(-8),attempt(-3,{from:2}));
 const raw=s.getItem(HISTORY_KEY),classic=schedule(s);
 assert.equal(readHafizSchedule(s),'classic');assert.equal(scheduledHistory(s,raw),raw);
 assert.deepEqual(classic.map(r=>[r.ayah,r.level,r.dueDay]),[[1,2,key(-5)],[2,1,key(-2)]]);
 assert.equal(saveHafizSchedule(s,'adaptive90'),true);assert.notDeepEqual(schedule(s),classic);
 assert.equal(s.getItem(HISTORY_KEY),raw,'the history itself never changes');
 assert.equal(saveHafizSchedule(s,'classic'),true);assert.deepEqual(schedule(s),classic);
 assert.equal(saveHafizSchedule(s,'other'),false);s.setItem(SCHEDULE_KEY,'broken');assert.equal(readHafizSchedule(s),'classic');
 assert.equal(saveHafizSchedule({setItem(){throw Error('quota');}},'classic'),false);
});
test('adaptive intervals grow with spaced successes, stay below the ceiling and shrink after a failure',()=>{
 const s=memoryStorage();s.setItem(SCHEDULE_KEY,'adaptive90');let day=-170,gaps=[];
 while(day<-5){save(s,attempt(day));const due=schedule(s,day)[0].dueDay;let gap=1;while(key(day+gap)<due)gap++;gaps.push(gap);day+=gap;}
 assert.deepEqual(gaps.slice(0,3),[2,11,46]);assert.ok(gaps.every(g=>g<=MAX_REVIEW_DAYS));
 const before=verse(s,1,-4).stability;save(s,attempt(-4,{wrong:failed}));
 assert.equal(schedule(s,-4)[0].dueDay,key(-4),'to be done again the same day');
 save(s,attempt(-4,{hour:11}));const after=verse(s,1,-4);
 assert.ok(after.stability<before);assert.ok(schedule(s,-4)[0].dueDay>key(-4));
 const strict=memoryStorage(s.map);strict.setItem(SCHEDULE_KEY,'adaptive95');
 assert.ok(schedule(strict,-4)[0].dueDay<=schedule(s,-4)[0].dueDay);
});
test('repeating a verse many times the same day counts once, whatever the order',()=>{
 const once=save(memoryStorage(),attempt(-3)),many=save(memoryStorage(),...[8,9,10,11,12].map(hour=>attempt(-3,{hour})));
 assert.equal(verse(once).stability,verse(many).stability);
 const mixed=save(memoryStorage(),attempt(-3,{hour:8}),attempt(-3,{hour:9,wrong:failed}),attempt(-3,{hour:10})),hard=save(memoryStorage(),attempt(-3,{wrong:failed}));
 assert.equal(verse(mixed).stability,verse(hard).stability);assert.equal(verse(mixed).settled,true);assert.equal(verse(hard).settled,false);
});
test('a clean longer passage renews verses already learned; a hint in it accuses none of them',()=>{
 const s=save(memoryStorage(),attempt(-20),attempt(-20,{from:2}));s.setItem(SCHEDULE_KEY,'adaptive90');
 const old=verse(s).stability;save(s,attempt(-5,{from:1,to:4,mode:'exam'}));
 assert.ok(verse(s).stability>old);assert.equal(verse(s).lastDay,key(-5));
 assert.deepEqual(readHafizMemory(s,{now:at(0)}).map(r=>r.ayah),[1,2],'verses never learned alone are not added');
 const kept=verse(s);save(s,attempt(-2,{from:1,to:4,mode:'exam',hint:true}));
 if(readHistory(s).at(-1).hints)assert.deepEqual({...verse(s),recall:0},{...kept,recall:0});
});
test('a verse the learner found hard comes back sooner; a disputed flag is corrected',()=>{
 const s=save(memoryStorage(),attempt(-13),attempt(-1,{hour:9})),easy=verse(s).stability,r=readHistory(s).at(-1);
 assert.equal(setSelfAssessment(s,{id:r.id,surah:112,endedAt:r.endedAt},'hard'),true);
 assert.ok(verse(s).stability<easy);
 assert.equal(setSelfAssessment(s,{id:r.id,surah:112,endedAt:r.endedAt},'medium'),true);assert.equal(verse(s).stability,easy);
 const t=save(memoryStorage(),attempt(-13)),before=verse(t);save(t,attempt(-1,{hour:9,wrong:failed}));
 assert.equal(verse(t).settled,false);const bad=readHistory(t).at(-1);
 for(const e of bad.errors)assert.equal(setFlagDisputed(t,{id:bad.id,surah:112,endedAt:bad.endedAt,errorId:e.id},true),true);
 assert.deepEqual(verse(t),before);
});
test('choosing the adaptive calendar keeps the ground already gained when old attempts are gone',()=>{
 const last={id:'old',startedAt:at(-10)-1000,endedAt:at(-10)};
 const s=memoryStorage([[HISTORY_KEY,JSON.stringify({version:1,sessions:[],spaced:[{...current,last,
  entries:[[1,5,key(20)],[2,3,key(-3)],[3,0,key(-10)]]}]})],[SCHEDULE_KEY,'adaptive90']]);
 assert.deepEqual(schedule(s).map(r=>[r.ayah,r.dueDay,r.due]),[[3,key(-10),true],[2,key(-3),true],[1,key(20),false]]);
});
test('the memory outlives the 200 kept attempts',()=>{
 const s=save(memoryStorage(),attempt(-40),attempt(-38),attempt(-27)),before=verse(s);
 const rows=Array.from({length:205},(_,i)=>attempt(-20+Math.floor(i/12),{from:2+i%3,hour:1+i%12}));save(s,...rows);
 assert.equal(readHistory(s).some(r=>r.from===1),false);
 assert.deepEqual(verse(s),before);
 const lost=memoryStorage(s.map);lost.removeItem(MEMORY_KEY);assert.ok(verse(lost),'rebuilt from the classic calendar');
});
test('every view follows the chosen calendar: week, day, all chapters, Noor, dashboard, reminders',()=>{
 const s=save(memoryStorage(),attempt(-2),attempt(-1,{from:2})),now=at(0,12);
 s.setItem(SCHEDULE_KEY,'adaptive90');
 const due=schedule(s).filter(r=>r.due).map(r=>r.ayah);assert.deepEqual(due,[1]);
 const plans=readHafizPracticePlans(s,{current,now,minutes:30});
 assert.equal(plans.weekly.due,1);assert.equal(plans.weekly.days[1].count,1);
 assert.deepEqual(plans.daily.tasks.filter(t=>t.kind==='review').map(t=>t.ayah),[1]);
 assert.deepEqual(plans.global.tasks.filter(t=>t.kind==='review').map(t=>t.ayah),[1]);
 const board=review.readHafizJourney(s,{current,now}).dashboard;assert.equal(board.summary.dueVerses,1);
 const candidate=board.rows[111].dueAction;
 assert.equal(review.readHafizDashboardDueAction(s,{current,candidate,now}).kind,'prepare');
 assert.ok(review.readAdaptiveExam(s,{...current,now,random:()=>0}));
 s.setItem(SCHEDULE_KEY,'classic');
 assert.equal(review.readHafizDashboardDueAction(s,{current,candidate,now}),null,'an old button cannot act on another calendar');
});
test('damaged or foreign estimates are ignored and never block practice',()=>{
 // Verse 1 has left the history, so that the saved state really matters.
 const s=save(memoryStorage(),attempt(-40),attempt(-38),...Array.from({length:200},(_,i)=>attempt(-20+Math.floor(i/12),{from:2+i%3,hour:1+i%12})));
 const good=s.getItem(MEMORY_KEY),saved=verse(s),lost=memoryStorage(s.map);lost.removeItem(MEMORY_KEY);const expected=verse(lost);
 assert.notDeepEqual(saved,expected);assert.equal(JSON.parse(good).chapters[0].verses[0][0],1);
 const d=JSON.parse(good),change=f=>{const c=structuredClone(d);f(c);return JSON.stringify(c);};
 for(const bad of ['','{','null','[]',JSON.stringify({version:1,chapters:[]}),JSON.stringify({version:2,chapters:[]}),change(c=>c.version=3),change(c=>c.first=['a']),change(c=>c.repeats=[['a','<b>']]),change(c=>c.chapters[0].verses[0][1]=0),change(c=>c.chapters[0].verses[0][2]=10001),
  change(c=>c.chapters[0].verses.push(c.chapters[0].verses[0])),change(c=>c.chapters[0].counts=[1]),change(c=>c.chapters[0].verses[0][0]=9),
  change(c=>c.chapters.push(c.chapters[0])),change(c=>c.chapters[0].verses[0].push(1)),'x'.repeat(400001)]){
  s.setItem(MEMORY_KEY,bad);assert.deepEqual(verse(s),expected,bad.slice(0,60));
  assert.throws(()=>sanitizeHafizMemory(MEMORY_KEY,bad));assert.equal(saveResult(memoryStorage(s.map),attempt(-1)),true);
 }
 s.setItem(MEMORY_KEY,change(c=>{c.first=['other',1];}));assert.deepEqual(verse(s),expected,'another history');
 s.setItem(MEMORY_KEY,change(c=>{c.chapters[0].verses[0][3]+=400;}));assert.deepEqual(verse(s),expected,'from the future');
 s.setItem(MEMORY_KEY,good);assert.deepEqual(verse(s),saved);
 const full={getItem:k=>s.getItem(k),setItem(k,v){if(k===MEMORY_KEY)throw Error('quota');s.setItem(k,v);}};
 s.setItem(MEMORY_KEY,good);assert.equal(saveResult(full,attempt(-1)),true,'the attempt itself is saved');
 assert.equal(updateHafizMemory(memoryStorage()),false);
});
test('backup carries the choice and the estimates; an older backup drops estimates of another history',()=>{
 const s=save(memoryStorage(),attempt(-9),attempt(-7));s.setItem(SCHEDULE_KEY,'adaptive95');
 const copy=collectQuranProgress(s),target=memoryStorage();restoreQuranProgress(target,copy);
 assert.equal(readHafizSchedule(target),'adaptive95');assert.deepEqual(verse(target),verse(s));assert.deepEqual(schedule(target),schedule(s));
 const other=save(memoryStorage(),attempt(-30,{from:2}));const old=collectQuranProgress(other);delete old.reading[MEMORY_KEY];
 restoreQuranProgress(target,old);assert.equal(target.getItem(MEMORY_KEY),null);assert.equal(verse(target),undefined);
 s.setItem(MEMORY_KEY,'damaged');const partial=collectQuranProgress(s);assert.equal(MEMORY_KEY in partial.reading,false);assert.ok(partial.reading[HISTORY_KEY]);
 restoreQuranProgress(target,{reading:{[SCHEDULE_KEY]:'other'}});assert.equal(readHafizSchedule(target),'adaptive95','an unknown choice is ignored');
 assert.deepEqual(HAFIZ_SCHEDULES,['classic','adaptive90','adaptive95']);
});
test('random practice always gives readable dates, at most sixty days away, and never touches the history',()=>{
 let seed=7;const rnd=n=>(seed=(seed*48271)%2147483647)%n;
 for(let run=0;run<25;run++){
  const s=memoryStorage();s.setItem(SCHEDULE_KEY,run%2?'adaptive90':'adaptive95');
  for(let day=-90+rnd(20);day<0;day+=1+rnd(9)){
   const from=1+rnd(4),to=rnd(3)?from:from+rnd(5-from),mode=rnd(3)?'memorization':'exam';
   save(s,attempt(day,{from,to,mode,hour:8+rnd(9),wrong:rnd(4)?null:[[from,1]],hint:!rnd(6)}));
   const raw=s.getItem(HISTORY_KEY),estimates=s.getItem(MEMORY_KEY),rows=schedule(s,day);
   assert.ok(Array.isArray(rows),'never unavailable');
   for(const r of rows){const left=dayNumber(Date.parse(r.dueDay+'T12:00:00'))-dayNumber(at(day));assert.ok(left<=MAX_REVIEW_DAYS,r.dueDay);}
   assert.ok(updateHafizMemory(s,{now:at(day,23)}));
   assert.equal(s.getItem(MEMORY_KEY),estimates,'stable when nothing new happened');
   assert.equal(sanitizeHafizMemory(MEMORY_KEY,estimates),estimates);assert.equal(s.getItem(HISTORY_KEY),raw);
   for(const m of readHafizMemory(s,{now:at(day,23)}))assert.ok(m.recall>0&&m.recall<=1);
  }
 }
});
