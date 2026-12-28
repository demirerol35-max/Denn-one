// Treat unavailable history as unknown, not as an empty schedule.
// Keep the frozen Noor evaluation modules and their algorithms unchanged.
import {HISTORY_KEY,readHistory,sanitizeRecitationBackup,readSpacedVerseReview as verse,readSpacedOverview as overview,readHafizWeek as week,readNoorHafizWeek as coach,readDailyTrainingPlan as daily,readGlobalTrainingPlan as globalPlan,readNoorCoach as noor,readTrainingReminderState as reminder,readDailyVerseGoal,dailyVerseProgress,weeklyVerseProgress,recitationCoach,classifyAttempt} from './recitation-core.mjs';

// Cache only reads already requested by the existing local planner. The
// daily target and history are consistent even if storage changes mid-read.
function checkedSnapshot(storage,full=false){
 const raw=storage.getItem(HISTORY_KEY),values=new Map([[HISTORY_KEY,raw]]);
 const snapshot={getItem(key){
  if(!values.has(key))values.set(key,storage.getItem(key));
  return values.get(key);
 }};
 if(raw==null)return snapshot;
 const data=JSON.parse(raw);
 if(data?.version!==1||!Array.isArray(data.sessions)||data.sessions.length>200||
    readHistory(snapshot).length!==data.sessions.length)throw Error('Invalid review history');
 // Reuse the canonical checkpoint validator on the relevant fields only.
 // Never apply backup normalization to live sessions or write any data.
 for(const field of full?['hafiz','spaced','transitions']:['spaced']){
  sanitizeRecitationBackup(HISTORY_KEY,JSON.stringify({version:1,sessions:[],[field]:data[field]}));
 }
 return snapshot;
}
function readSchedule(reader,storage,options){
 try{return reader(checkedSnapshot(storage),options);}catch{return null;}
}
export const readSpacedVerseReview=(storage,options)=>readSchedule(verse,storage,options);
export const readSpacedOverview=(storage,options)=>readSchedule(overview,storage,options);
export const readHafizWeek=(storage,options)=>readSchedule(week,storage,options);
export const readNoorHafizWeek=(storage,options)=>readSchedule(coach,storage,options);

// Recommendation readers differ from the calendar: an unavailable history
// must suppress *all* priority actions, not just the due-review count.
const unknown=Object.freeze({unavailable:true});
function readGuidance(reader,storage,options){
 try{return reader(checkedSnapshot(storage,true),options);}catch{return unknown;}
}
// Derived from the retained, validated local history. Neither planned tasks
// nor starting the microphone provide evidence of completion.
const localDay=time=>new Date(time).toDateString();
const distinctPractice=sessions=>[...new Map(sessions.map(r=>[r.id,r])).values()];
function practiceRows(sessions,now,startAt=null){
 return distinctPractice(sessions).filter(r=>['memorization','exam'].includes(r.mode)&&
  r.endedAt<=now&&(startAt===null?localDay(r.endedAt)===localDay(now):r.endedAt>=startAt)).map(r=>({
  result:r,outcome:r.reason==='interrupted'?'interrupted':
   !['stopped','completed'].includes(r.reason)||r.score===null?'unassessed':
   classifyAttempt(r).grade==='good'?'success':r.complete===true?'covered':'partial'
 }));
}
function practiceActivity(rows){
 const activity={attempts:rows.length,covered:0,successes:0,partial:0,unassessed:0,interrupted:0};
 for(const {outcome} of rows){
  if(outcome==='success'){activity.successes++;activity.covered++;}
  else activity[outcome]++;
 }
 return activity;
}
// Use the last seven *finished civil days*. Today's unfinished practice
// cannot lower the estimate, nor can a day without a recorded success.
// The existing distinct-verse goal is the only source of success counts.
function priorPracticeWeek(sessions,now,target){
 const end=new Date(now).setHours(0,0,0,0)-1;
 const progress=weeklyVerseProgress(sessions,{now:end,target});
 const start=new Date(progress.days[0].date).setHours(0,0,0,0);
 const rows=practiceRows(sessions,end,start);
 const positive=progress.days.map(d=>d.done).filter(n=>n>0).sort((a,b)=>a-b);
 // At the retention limit the start of the sample may have been lost. An
 // older retained record is a necessary, not sufficient, completeness signal.
 const possiblyIncomplete=sessions.length===200&&!distinctPractice(sessions).some(r=>
  Number.isFinite(new Date(r.endedAt).getTime())&&r.endedAt<start);
 return {...practiceActivity(rows),activeDays:new Set(rows.map(({result})=>localDay(result.endedAt))).size,
  successDays:positive.length,verseTotal:progress.total,median:positive[Math.floor((positive.length-1)/2)]??null,
  possiblyIncomplete};
}
function latestTaskAttempt(rows,task,counts){
 const total=counts.slice(task.ayah-1,task.endAyah).reduce((sum,n)=>sum+n,0);
 const matches=rows.filter(({result:r})=>r.surah===task.surah&&r.from===task.ayah&&r.to===task.endAyah&&
  r.mode===task.mode&&(r.cueAyah??null)===(task.cueAyah??null)&&r.total===total&&
  r.errors.every(e=>e.location.word<=counts[e.location.ayah-1]));
 const latest=matches.sort((a,b)=>a.result.endedAt-b.result.endedAt||a.result.startedAt-b.result.startedAt||
  a.result.id.localeCompare(b.result.id)).at(-1);
 return latest?{outcome:latest.outcome,endedAt:latest.result.endedAt}:null;
}
function dailyFromSnapshot(snapshot,cfg,sessions){
 const plan=daily(snapshot,cfg);
 if(!plan)return null;
 const rows=practiceRows(sessions,cfg.now);
 return {...plan,activity:practiceActivity(rows),tasks:plan.tasks.map(task=>({...task,lastAttempt:latestTaskAttempt(rows,task,cfg.counts)}))};
}
export function readDailyTrainingPlan(storage,options={}){
 const now=options.now===undefined?Date.now():options.now;
 return readGuidance((snapshot,cfg)=>dailyFromSnapshot(snapshot,cfg,readHistory(snapshot)),storage,{...options,now});
}
export const readGlobalTrainingPlan=(storage,options)=>readGuidance(globalPlan,storage,options);
// The calendar and the daily goal/priority budget must describe the same
// validated device history and local day, including if storage changes mid-read.
function weekFromSnapshot(snapshot,options,sessions){
 const days=week(snapshot,options),plan=globalPlan(snapshot,options);
 if(!days||!plan)return null;
 if(plan.unavailable)return unknown;
 return {days,plan,recent:priorPracticeWeek(sessions,options.now,plan.target)};
}
export function readWeeklyPlanningSnapshot(storage,{current=null,now=Date.now()}={}){
 return readGuidance((snapshot,options)=>weekFromSnapshot(snapshot,options,readHistory(snapshot)),storage,{current,now});
}
export const readPersonalCoach=(storage,options)=>readGuidance(
 (snapshot,options)=>recitationCoach(readHistory(snapshot),options),storage,options);
function noorFromSnapshot(snapshot,cfg,sessions){
 const advice=noor(snapshot,cfg);
 if(!advice)return null;
 return {...advice,goal:dailyVerseProgress(sessions,{target:readDailyVerseGoal(snapshot),now:cfg.now}),
  activity:practiceActivity(practiceRows(sessions,cfg.now))};
}
export function readNoorCoach(storage,options={}){
 const now=options.now===undefined?Date.now():options.now;
 return readGuidance((snapshot,cfg)=>noorFromSnapshot(snapshot,cfg,readHistory(snapshot)),storage,{...options,now});
}
// The app's daily, global, weekly and Noor recommendations share one local
// snapshot and civil day. Independent legacy readers remain available.
export function readPracticePlanningSnapshot(storage,{current=null,now=Date.now()}={}){
 return readGuidance(snapshot=>{
  const sessions=readHistory(snapshot),cfg={surah:current?.surah,counts:current?.counts,now};
  const weekly=weekFromSnapshot(snapshot,{current,now},sessions);
  if(!weekly||weekly.unavailable)return weekly;
  return {weekly,daily:dailyFromSnapshot(snapshot,cfg,sessions),noor:noorFromSnapshot(snapshot,cfg,sessions)};
 },storage,{current,now});
}
// An in-app reminder is never a substitute for missing practice data.
export function readTrainingReminderState(storage,options){
 try{return reminder(checkedSnapshot(storage,true),options);}catch{return null;}
}
const guidanceCopy={
 fr:'Le programme personnalisé est indisponible : les données de révision ne peuvent pas être lues. Tu peux toujours pratiquer librement.',
 en:'Your personalised plan is unavailable: review data cannot be read. You can still practise freely.',
 tr:'Kişisel program kullanılamıyor: tekrar verileri okunamıyor. Serbest çalışmaya devam edebilirsin.',
 de:'Dein persönlicher Plan ist nicht verfügbar: Die Wiederholungsdaten können nicht gelesen werden. Du kannst weiterhin frei üben.',
 ar:'برنامجك الشخصي غير متاح: تعذّرت قراءة بيانات المراجعة. لا يزال بإمكانك التدرب بحرية.'
};
export const guidanceUnavailable=lang=>guidanceCopy[lang]??guidanceCopy.fr;

const unavailable={
 fr:'Les données de révision sont indisponibles sur cet appareil. Le nombre de révisions reste inconnu.',
 en:'Review data is unavailable on this device. The number of reviews is unknown.',
 tr:'Tekrar verileri bu cihazda kullanılamıyor. Tekrar sayısı bilinmiyor.',
 de:'Die Wiederholungsdaten sind auf diesem Gerät nicht verfügbar. Die Anzahl der Wiederholungen ist unbekannt.',
 ar:'بيانات المراجعة غير متاحة على هذا الجهاز. عدد المراجعات غير معروف.'
};
export const spacedUnavailable=lang=>unavailable[lang]??unavailable.fr;
