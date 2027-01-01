import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY} from '../recitation-core.mjs';
import {SCHEDULE_KEY,dayNumber,dayText} from '../hafiz-memory.mjs';
import {summarizeMemory,forecastReviews,orderDue,catchUpPlan,reviewPassages,readHafizMemoryPlan,REVIEW_CAPACITIES} from '../hafiz-memory-plan.mjs';
const now=new Date(2026,0,28,12).getTime(),T=dayNumber(now),day=dayText(T),key=n=>dayText(T+n);
const row=(ayah,d,surah=2)=>({surah,ayah,level:1,dueDay:key(d),due:d<=0});
const mem=(ayah,recall,{surah=2,stability=10,settled=true}={})=>({surah,ayah,recall,stability,settled});

test('bands and chapters to consolidate describe every tracked verse once',()=>{
 const s=summarizeMemory([mem(1,.95,{stability:45}),mem(2,.9),mem(3,.5),mem(4,.99,{settled:false}),mem(1,.8,{surah:112}),mem(2,.97,{surah:112,stability:31})]);
 assert.deepEqual([s.tracked,s.solid,s.building,s.fragile],[6,2,1,3]);
 assert.deepEqual(s.toConsolidate.map(c=>[c.surah,c.fragile]),[[2,2],[112,1]]);
 assert.equal(summarizeMemory([]).average,null);
});
test('the forecast places overdue verses today and never counts a verse twice',()=>{
 const f=forecastReviews([row(1,-30),row(2,0),row(3,6),row(4,7),row(5,27),row(6,28)],day);
 assert.deepEqual(f.map(w=>w.count),[3,1,0,1]);assert.equal(f[0].from,day);assert.equal(f[3].to,key(27));
});
test('catching up starts with the most fragile verses, counts arrivals and admits when it is not possible',()=>{
 const rows=[row(1,-9),row(2,-1),row(3,0),row(4,-2),row(5,3)],memory=[mem(1,.9),mem(2,.4),mem(3,.95,{settled:false}),mem(4,.7),mem(5,.99)];
 assert.deepEqual(orderDue(rows,memory).map(r=>r.ayah),[3,2,4,1]);
 const p=catchUpPlan(rows,memory,day,5);assert.deepEqual([p.due,p.overdue,p.finish],[4,3,day]);assert.equal(p.first.length,4);
 const many=Array.from({length:23},(_,i)=>row(i+1,-1)).concat(Array.from({length:4},(_,i)=>row(i+50,1)));
 assert.equal(catchUpPlan(many,[],day,10).finish,key(2),'23 then 4 more: 10 + 10 + 7');
 assert.equal(catchUpPlan(Array.from({length:400},(_,i)=>row(1+i%286,-1,i<286?2:3)),[],day,5).finish,null);
 assert.equal(catchUpPlan(rows,memory,day,7),null);assert.deepEqual(REVIEW_CAPACITIES,[5,10,20,40]);
 assert.deepEqual(catchUpPlan([],[],day,5),{due:0,overdue:0,capacity:5,finish:day,first:[]});
});
test('passages stay in one block, contain only learned verses and need enough due verses',()=>{
 const learned=n=>Array.from({length:n},(_,i)=>mem(i+1,.9));
 assert.deepEqual(reviewPassages([row(1,0),row(2,-1),row(4,0),row(6,0),row(7,0)],learned(10)),
  [{surah:2,ayah:1,endAyah:4,due:3},{surah:2,ayah:6,endAyah:7,due:2}]);
 assert.deepEqual(reviewPassages([row(5,0),row(6,0)],learned(10)),[],'two different blocks');
 assert.deepEqual(reviewPassages([row(1,0),row(3,0)],[mem(1,.9),mem(3,.9)]),[],'verse 2 is not learned');
 assert.deepEqual(reviewPassages([row(1,0),row(5,0)],learned(5)),[],'two due verses out of five');
 assert.deepEqual(reviewPassages([row(1,0)],learned(5)),[]);
});
test('the whole reading is consistent, read only, and unavailable rather than wrong',()=>{
 const last={id:'x',startedAt:now-9*864e5,endedAt:now-9*864e5+1000},current={surah:112,counts:[4,2,4,5]};
 const data={version:1,sessions:[],spaced:[{...current,last,entries:[[1,1,key(-8)],[2,1,key(-8)],[3,4,key(5)]]}]};
 const device=(mode,raw=JSON.stringify(data))=>({getItem:k=>k===HISTORY_KEY?raw:k===SCHEDULE_KEY?mode:null,setItem(){throw Error('read only');}});
 const p=readHafizMemoryPlan(device('adaptive90'),{current,now});
 assert.equal(p.day,day);assert.equal(p.summary.tracked,3);assert.equal(p.forecast.reduce((n,w)=>n+w.count,0),3);
 assert.equal(p.catchUp.due,2);assert.deepEqual(p.passages,[{surah:112,ayah:1,endAyah:2,due:2}]);
 assert.deepEqual(readHafizMemoryPlan(device(null),{current,now}).passages,[]);
 assert.equal(readHafizMemoryPlan(device(null,'damaged'),{current,now}),null);
 assert.equal(readHafizMemoryPlan(device(null),{current,now,capacity:3}),null);
 assert.equal(readHafizMemoryPlan(device(null,null),{current,now}).summary.tracked,0);
});
