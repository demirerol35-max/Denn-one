import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {KHATM_GOAL_KEY,KHATM_LOG_KEY,KHATM_DAY_KEY,defaultKhatmGoal,readKhatmGoal,saveKhatmGoal,readKhatmLog,sanitizeKhatmPlan,khatmDayNumber,khatmWeekday,khatmPace,khatmForecast,readKhatmProgram,confirmKhatmPages,undoKhatmPages,saveKhatmTarget,dueOnPages} from '../khatm-plan.mjs';
import {khatmArchiveCandidate,restartKhatm} from '../khatm-progress.mjs';
const PAGES='deen-quran-plan-pages',START='deen-quran-plan-start',LENGTH='deen-quran-reading-plan';
const day=n=>new Date(Date.UTC(2027,0,4)+n*86400000).toISOString().slice(0,10); // day(0) is a Monday
const device=(entries={})=>{const m=new Map(Object.entries(entries));let fail=null;return {map:m,getItem:k=>m.get(k)??null,setItem(k,v){if(k===fail)throw Error('quota');m.set(k,String(v));},removeItem:k=>m.delete(k),failOn(k){fail=k;}};};
const plan=(s,n)=>readKhatmProgram(s,{today:day(n)});
const pages=s=>JSON.parse(s.getItem(PAGES)??'[]');
const begin=(duration,goal={})=>{const s=device();if(Object.keys(goal).length)saveKhatmGoal(s,goal);if(duration)saveKhatmTarget(s,{today:day(0),duration});return s;};
const readNext=(s,n,limit=Infinity)=>{let left=limit;for(const r of plan(s,n).forecast.next){const to=Math.min(r.to,r.from+left-1);if(to<r.from)break;confirmKhatmPages(s,{from:r.from,to,today:day(n)});left-=to-r.from+1;}};

test('without personal goals the original programme is unchanged',()=>{
 for(const [start,duration,today,count] of [[0,30,0,0],[0,30,12,100],[0,7,6,500],[0,7,9,500],[0,7,3,604]]){
  const cfg={start:day(start),duration,today:day(today),pages:Array.from({length:count},(_,i)=>i+1)};
  const left=Math.max(0,start+duration-today),f=khatmForecast(cfg),per=left?Math.ceil((604-count)/left):null;
  assert.equal(f.dailyTarget,per);assert.equal(f.target,day(start+duration-1));assert.equal(f.overdue,count<604&&!left);
  assert.equal(f.next.reduce((n,r)=>n+r.to-r.from+1,0),per??0);assert.equal(f.restToday,false);assert.equal(f.extended,false);
 }
 assert.deepEqual(readKhatmGoal(device()),defaultKhatmGoal());
});
test('rest days carry no quota and the other days share the pages exactly',()=>{
 assert.equal(khatmWeekday(khatmDayNumber(day(0))),1);assert.equal(khatmWeekday(khatmDayNumber('2027-01-03')),0);
 const s=begin(14,{rest:[5,0]}); // Friday and Sunday
 assert.equal(plan(s,0).forecast.dailyTarget,Math.ceil(604/10));
 for(let n=0;n<13;n++){const f=plan(s,n).forecast;if([5,0].includes((1+n)%7)){assert.equal(f.restToday,true);assert.deepEqual(f.next,[]);assert.equal(f.dailyTarget,0);}else readNext(s,n);}
 assert.equal(pages(s).length,604);assert.deepEqual(plan(s,13).pace.missed,[]);assert.equal(plan(s,13).forecast.complete,true);
 // Nothing but rest days left: they are used rather than making the date impossible.
 const last=begin(1,{rest:[1]}),f=plan(last,0).forecast;assert.equal(f.restToday,false);assert.equal(f.dailyTarget,604);
});
test('pages per day: the end date follows real progress and a missed day creates no debt',()=>{
 const s=begin(0,{mode:'pace',perDay:10});let f=plan(s,0).forecast;
 assert.equal(f.dailyTarget,10);assert.equal(f.target,day(60));assert.deepEqual(f.next,[{from:1,to:10}]);
 confirmKhatmPages(s,{from:1,to:4,today:day(0)});f=plan(s,0).forecast;
 assert.deepEqual([f.doneToday,f.dailyTarget,f.target],[4,10,day(60)]);assert.deepEqual(f.next,[{from:5,to:10}]);
 f=plan(s,5).forecast;assert.equal(f.dailyTarget,10);assert.equal(f.target,day(64));assert.equal(f.overdue,false);
 confirmKhatmPages(s,{from:5,to:104,today:day(5)});assert.equal(plan(s,5).forecast.target,day(55));
 confirmKhatmPages(s,{from:105,to:604,today:day(6)});f=plan(s,6).forecast;assert.equal(f.complete,true);assert.deepEqual(f.next,[]);
});
test('missed days: an even spread by default, faster catch-up on request, never more than the ceiling',()=>{
 const run=goal=>{const s=begin(30,goal);readNext(s,0);readNext(s,1);return s;};
 const even=run({}),fast=run({catchUp:'fast'}),capped=run({catchUp:'fast',max:24});
 const e=plan(even,5),f=plan(fast,5),c=plan(capped,5);
 assert.deepEqual(e.pace.missed,[day(2),day(3),day(4)]);assert.ok(e.forecast.behind>=58&&e.forecast.behind<=62,e.forecast.behind);
 assert.equal(e.forecast.dailyTarget,Math.ceil((604-42)/25));assert.ok(f.forecast.dailyTarget>e.forecast.dailyTarget);
 assert.equal(c.forecast.dailyTarget,24);assert.equal(c.forecast.extended,false);assert.equal(c.forecast.target,day(29));
 readNext(fast,5,3);assert.equal(plan(fast,5).forecast.dailyTarget,f.forecast.dailyTarget,'stable during the day');
 // Catching up really closes the gap, then the normal share returns.
 for(let n=5;n<29;n++)readNext(fast,n);assert.ok(plan(fast,29).forecast.behind<=1);
});
test('a daily maximum moves the date instead of asking for too much, and a passed date is no dead end',()=>{
 const s=begin(30,{max:20});let f=plan(s,0).forecast;
 assert.equal(f.extended,true);assert.equal(f.planned,day(29));assert.equal(f.dailyTarget,20);assert.equal(f.target,day(30));
 for(let n=0;n<=30;n++)readNext(s,n);assert.equal(pages(s).length,604);
 const late=begin(7),l=plan(late,20);assert.equal(l.forecast.overdue,true);assert.ok(l.proposal>day(20));
 saveKhatmGoal(late,{max:15});f=plan(late,20).forecast;assert.equal(f.overdue,false);assert.equal(f.dailyTarget,15);assert.equal(f.target,day(20+Math.ceil(604/15)-1));
 const again=begin(7);confirmKhatmPages(again,{from:1,to:50,today:day(1)});
 saveKhatmTarget(again,{today:day(20),duration:30});assert.equal(pages(again).length,50);assert.equal(plan(again,20).forecast.overdue,false);
});
test('automatic adaptation follows the reader and waits for enough known days',()=>{
 const s=begin(30,{auto:true});
 for(let n=0;n<3;n++){assert.equal(plan(s,n).forecast.extended,false,'not enough days yet');confirmKhatmPages(s,{from:n*10+1,to:n*10+10,today:day(n)});}
 let p=plan(s,3);assert.equal(p.pace.average,10);assert.equal(p.forecast.extended,true);assert.equal(p.forecast.dailyTarget,12,'10 pages and at most 20 % more');
 assert.ok(p.forecast.target>day(29));
 // A long absence lowers no ability: the share stays what the reader does on reading days.
 p=plan(s,20);assert.equal(p.pace.whenReading,10);assert.equal(p.forecast.dailyTarget,12);
 // Reading more brings the chosen date back by itself.
 for(let n=20;n<24;n++)confirmKhatmPages(s,{from:1+(n-20)*140+30,to:Math.min(604,(n-19)*140+30),today:day(n)});
 p=plan(s,24);assert.equal(p.forecast.extended,false);assert.equal(p.forecast.target,day(29));
});
test('real pace counts reading days only and never calls an unknown day missed',()=>{
 const log={since:day(-5),entries:[[day(-5),1,6],[day(-3),7,8,10,11],[day(-3),7,8],[day(0),20,39]]};
 const p=khatmPace({log,today:day(0),rest:[6]}); // Saturday is day(-2)
 assert.deepEqual([p.today,p.week,p.weekDays,p.known],[20,30,3,4]);assert.equal(p.average,2.5);assert.equal(p.whenReading,null);
 assert.deepEqual(p.missed,[day(-4),day(-1)]);
 assert.deepEqual(khatmPace({log:{since:null,entries:[]},today:day(0)}).missed,[]);
 const legacy=device({[PAGES]:JSON.stringify(Array.from({length:100},(_,i)=>i+1)),[START]:day(-10),[LENGTH]:'30'}),q=plan(legacy,0);
 assert.equal(q.forecast.behind,null);assert.deepEqual(q.pace.missed,[]);assert.equal(q.projection,null);assert.equal(q.proposal,null);
});
test('a realistic date is proposed from the real pace, never applied alone',()=>{
 const s=begin(30);for(let n=0;n<6;n++)confirmKhatmPages(s,{from:n*5+1,to:n*5+5,today:day(n)});
 const p=plan(s,6);assert.equal(p.projection,day(6+Math.ceil(574/5)));assert.equal(p.proposal,p.projection);assert.equal(p.forecast.target,day(29));
 const slow=begin(30);for(let n=0;n<4;n++)confirmKhatmPages(slow,{from:n+1,today:day(n)});assert.ok(plan(slow,4).projection>day(365));assert.equal(plan(slow,4).proposal,null);
});
test('ranges, pages read yesterday and undo keep pages, day count and record consistent',()=>{
 const s=begin(30);assert.deepEqual(confirmKhatmPages(s,{from:3,today:day(1)}),{added:1});
 assert.deepEqual(confirmKhatmPages(s,{from:1,to:6,today:day(1)}),{added:5});assert.deepEqual(confirmKhatmPages(s,{from:1,to:6,today:day(1)}),{added:0});
 assert.deepEqual(readKhatmLog(s).entries,[[day(1),3,3],[day(1),1,2,4,6]]);assert.equal(plan(s,1).forecast.doneToday,6);
 const target=plan(s,1).forecast.dailyTarget;
 confirmKhatmPages(s,{from:10,to:12,today:day(1),day:day(0)});let p=plan(s,1);
 assert.equal(p.forecast.doneToday,6,'yesterday is not today');assert.ok(p.forecast.dailyTarget<=target);assert.equal(p.pace.week,9);assert.deepEqual(p.pace.missed,[]);
 assert.deepEqual(p.undo,{day:day(0),count:3,from:10,to:12});
 undoKhatmPages(s,{today:day(1),expected:p.undo});p=plan(s,1);assert.equal(p.forecast.doneToday,6);assert.equal(p.forecast.dailyTarget,target);assert.deepEqual(pages(s),[3,1,2,4,5,6]);
 assert.throws(()=>undoKhatmPages(s,{today:day(1),expected:{day:day(0),count:3,from:10,to:12}}));
 undoKhatmPages(s,{today:day(1),expected:p.undo});assert.deepEqual(pages(s),[3]);assert.equal(plan(s,1).forecast.doneToday,1);
 assert.equal(plan(s,3).undo,null,'too old');
 for(const bad of [{from:0},{from:5,to:4},{from:1,to:605},{from:1.5},{from:1,day:day(-1)},{from:1,day:day(2)}])assert.throws(()=>confirmKhatmPages(s,{today:day(1),...bad}));
});
test('a failed write changes nothing, damaged data blocks no reading and pending archives are respected',()=>{
 for(const key of [PAGES,KHATM_LOG_KEY,KHATM_DAY_KEY]){
  const s=begin(30);confirmKhatmPages(s,{from:1,to:3,today:day(0)});s.map.delete(KHATM_DAY_KEY);const before=JSON.stringify([...s.map].sort());
  s.failOn(key);assert.throws(()=>confirmKhatmPages(s,{from:4,today:day(1)}));assert.equal(JSON.stringify([...s.map].sort()),before,key);
  const undo=plan(s,1).undo;assert.throws(()=>undoKhatmPages(s,{today:day(1),expected:undo}));assert.equal(JSON.stringify([...s.map].sort()),before,key+' undo');
 }
 const t=begin(30);t.failOn(LENGTH);const before=JSON.stringify([...t.map]);assert.throws(()=>saveKhatmTarget(t,{today:day(3),duration:9}));assert.equal(JSON.stringify([...t.map]),before);
 const s=begin(30);s.map.set(KHATM_LOG_KEY,'{broken');s.map.set(KHATM_GOAL_KEY,'[]');
 assert.equal(plan(s,0).forecast.dailyTarget,21);confirmKhatmPages(s,{from:1,today:day(0)});assert.deepEqual([readKhatmLog(s).since,readKhatmLog(s).entries],[day(0),[[day(0),1,1]]]);
 s.map.set('deen-quran-khatm-pending','{}');assert.equal(plan(s,0).unavailable,true);assert.throws(()=>confirmKhatmPages(s,{from:2,today:day(0)}));
 s.map.delete('deen-quran-khatm-pending');s.map.set(PAGES,'{broken');assert.equal(plan(s,0).unavailable,true);assert.throws(()=>saveKhatmTarget(s,{today:day(0),duration:7}));assert.equal(s.getItem(PAGES),'{broken');
});
test('a new Khatm starts clean while the real pace is kept',()=>{
 const s=begin(7);for(let n=0;n<7;n++)readNext(s,n);assert.equal(pages(s).length,604);
 restartKhatm(s,khatmArchiveCandidate(s),day(6));const p=plan(s,6);
 assert.equal(p.forecast.doneToday,0);assert.equal(p.undo,null);assert.ok(p.pace.average>80);assert.equal(p.forecast.behind,0);
 saveKhatmGoal(s,{mode:'pace',perDay:4});assert.equal(plan(s,6).forecast.doneToday,0);
});
test('goal and record validation rejects anything unexpected and drops unknown fields',()=>{
 const s=begin(0);for(const bad of [{mode:'x'},{perDay:0},{perDay:605},{max:0},{max:'5'},{rest:[0,1,2,3,4,5,6]},{rest:[7]},{catchUp:'no'},{auto:1}])assert.throws(()=>saveKhatmGoal(s,bad),JSON.stringify(bad));
 saveKhatmGoal(s,{rest:[5,0,5],max:9});assert.deepEqual(readKhatmGoal(s).rest,[0,5]);
 const raw=s.getItem(KHATM_GOAL_KEY);assert.equal(sanitizeKhatmPlan(KHATM_GOAL_KEY,JSON.stringify({...JSON.parse(raw),extra:1})),raw);
 const ok={version:1,since:day(0),entries:[[day(0),1,2,4,4]]};assert.equal(sanitizeKhatmPlan(KHATM_LOG_KEY,JSON.stringify({...ok,x:1})),JSON.stringify(ok));
 for(const e of [[day(0)],[day(0),1],[day(0),2,1],[day(0),1,2,2,3],['2027-02-30',1,1],[day(0),0,1],'x'])assert.throws(()=>sanitizeKhatmPlan(KHATM_LOG_KEY,JSON.stringify({...ok,entries:[e]})),JSON.stringify(e));
 assert.throws(()=>sanitizeKhatmPlan('other','{}'));assert.throws(()=>sanitizeKhatmPlan(KHATM_LOG_KEY,' '.repeat(100001)));
});
test('random readers: every plan is finishable, stable within the day and never repeats a page',()=>{
 let seed=5;const rnd=n=>(seed=(seed*48271)%2147483647)%n;
 for(let run=0;run<60;run++){
  const goal={mode:rnd(3)?'date':'pace',perDay:5+rnd(30),max:rnd(2)?10+rnd(40):null,rest:[0,1,2,3,4,5,6].filter(()=>!rnd(5)).slice(0,6),catchUp:rnd(2)?'fast':'spread',auto:!rnd(2)};
  const s=begin(10+rnd(80),goal);if(goal.mode==='pace')saveKhatmGoal(s,{mode:'pace'});
  for(let n=0;n<25;n++){
   const {forecast:f}=plan(s,n),shown=f.next.flatMap(r=>Array.from({length:r.to-r.from+1},(_,i)=>r.from+i)),have=new Set(pages(s));
   assert.ok(f.target>=day(n)||f.overdue);assert.equal(shown.some(p=>have.has(p)),false);assert.equal(shown.length,Math.max(0,f.dailyTarget-f.doneToday));
   if(f.mode==='date'&&goal.max&&!f.complete)assert.ok(f.dailyTarget<=goal.max);
   if(rnd(4)){readNext(s,n,1+rnd(15));const g=plan(s,n).forecast;assert.equal(g.dailyTarget,f.dailyTarget,'stable');assert.ok(g.target<=f.target||g.overdue);}
   assert.equal(new Set(pages(s)).size,pages(s).length);
  }
 }
});
test('review verses on the suggested pages are only pointed out, in Quran order',()=>{
 const index=JSON.parse(readFileSync(new URL('../data/recitation-live-page-index.json',import.meta.url)));
 const row=(surah,ayah,due=true)=>({surah,ayah,due}),rows=[row(112,1),row(2,5),row(2,6),row(1,7),row(2,7,false),row(114,6)];
 assert.deepEqual(dueOnPages(index,rows,[{from:1,to:2}]),[{surah:1,ayah:7,page:1},{surah:2,ayah:5,page:2}]);
 assert.deepEqual(dueOnPages(index,rows,[{from:3,to:3},{from:604,to:604}]).map(r=>r.page),[3,604,604]);
 assert.equal(dueOnPages(null,rows,[]),null);
});
