// Three fictional learners. In memory only: the prototype never reads real data.
import {HISTORY_KEY,migrateHafizHistory,saveResult} from '../../recitation-core.mjs';
const DAY=86400000,COUNTS={112:[4,2,4,5],110:[5,7,7]};
export const DEMO_SURAH={surah:112,counts:COUNTS[112]};
function memory(){const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>{data.set(k,String(v));},removeItem:k=>{data.delete(k);}};}
function attempt(n,at,{surah=112,ayah,to=ayah,flags=[],score,mode='memorization'}){
 const total=COUNTS[surah].slice(ayah-1,to).reduce((a,b)=>a+b,0),recognized=score===undefined?total:Math.round(total*score/100);
 return {id:'demo-'+n,surah,from:ayah,to,mode,reason:recognized===total?'completed':'stopped',total,complete:recognized===total,recognized,
  score:flags.length?Math.max(0,Math.round(100*(recognized-flags.length)/total)):Math.round(100*recognized/total),hints:0,startedAt:at-60000,endedAt:at,durationMs:60000,
  errors:flags.map(([errorClass,word],i)=>({id:`demo-${n}-${i}`,errorClass,state:'confirmed',location:{surah,ayah,word}}))};
}
export const LEARNERS=['new','regular','returning'];
export function demoStorage(kind,now=Date.now()){
 const storage=memory(),rows=[];
 if(kind==='regular')rows.push([9,{surah:110,ayah:1}],[8,{surah:110,ayah:2}],[6,{ayah:1}],[5,{ayah:2}],[4,{ayah:3,flags:[['omitted_word',2]]}],[2,{ayah:3,flags:[['omitted_word',2]]}],[1,{ayah:4,flags:[['wrong_word',3]]}]);
 if(kind==='returning')rows.push([40,{surah:110,ayah:1}],[39,{surah:110,ayah:2}],[38,{surah:110,ayah:3}],[36,{ayah:1}],[35,{ayah:2}]);
 rows.forEach(([days,row],i)=>{if(!saveResult(storage,attempt(i+1,now-days*DAY,row)))throw Error('Invalid demo session '+(i+1));});
 // The app knows a surah's word counts once its text has been opened.
 for(const surah of [110,112])migrateHafizHistory(storage,{now,current:{surah,counts:COUNTS[surah]}});
 return storage;
}
export {HISTORY_KEY};
