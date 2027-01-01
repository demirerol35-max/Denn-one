// Workload study: classic calendar against the adaptive one, on simulated
// learners. Their memory follows the same formulas as the scheduler, slower or
// faster by a factor, so this compares schedules; it proves nothing about real
// Quran memorization. Usage: node scripts/hafiz-schedule-simulation.mjs
import {AGAIN,GOOD,recallAfter,intervalFor,reviewMemory} from '../hafiz-fsrs.mjs';
import {MAX_REVIEW_DAYS} from '../hafiz-memory.mjs';
const SPACED_INTERVALS=[1,3,7,14,30]; // recitation-core.mjs
const DAYS=365,VERSES=2000;
const random=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
function simulate(mode,factor){
 const rnd=random(20270101);let reviews=0,failures=0,recall=0,samples=0;
 for(let v=0;v<VERSES;v++){
  // Real memory of the learner, and what the app believes about it.
  let truth=reviewMemory(null,0,GOOD),belief=truth,day=v%30,level=1;
  const interval=()=>mode==='classic'?(level?SPACED_INTERVALS[level-1]:1):intervalFor(belief.stability,mode,MAX_REVIEW_DAYS);
  let due=day+interval();
  for(let d=day+1;d<DAYS;d++){
   const now=recallAfter((d-day)/factor,truth.stability);
   if(d<due){recall+=now;samples++;continue;}
   const good=rnd()<now,g=good?GOOD:AGAIN;reviews++;if(!good)failures++;
   truth=reviewMemory(truth,Math.max(1,Math.round((d-day)/factor)),g);belief=reviewMemory(belief,d-day,g);
   // After a failure the verse is redone successfully the same day.
   level=good?Math.min(5,level+1):1;day=d;due=d+interval();recall+=1;samples++;
  }
 }
 return {reviewsPerVerse:(reviews/VERSES).toFixed(1),failed:(100*failures/reviews).toFixed(1)+' %',averageRecall:(100*recall/samples).toFixed(1)+' %'};
}
const table={};
for(const [name,factor] of [['forgets twice as fast',.5],['as the model',1],['forgets half as fast',2]])
 for(const [label,mode] of [['classic','classic'],['adaptive 90',.9],['adaptive 95',.95]])table[name+' / '+label]=simulate(mode,factor);
console.table(table);
