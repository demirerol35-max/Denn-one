// Treat unavailable history as unknown, not as an empty schedule.
// Keep the frozen Noor evaluation modules and their algorithms unchanged.
import {HISTORY_KEY,readHistory,sanitizeRecitationBackup,readSpacedVerseReview as verse,readSpacedOverview as overview,readHafizWeek as week,readNoorHafizWeek as coach,readDailyTrainingPlan as daily,readGlobalTrainingPlan as globalPlan,readNoorCoach as noor,readTrainingReminderState as reminder,readDailyVerseGoal,dailyVerseProgress,recitationCoach} from './recitation-core.mjs';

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
export const readDailyTrainingPlan=(storage,options)=>readGuidance(daily,storage,options);
export const readGlobalTrainingPlan=(storage,options)=>readGuidance(globalPlan,storage,options);
// The calendar and the daily goal/priority budget must describe the same
// validated device history and local day, including if storage changes mid-read.
export function readWeeklyPlanningSnapshot(storage,{current=null,now=Date.now()}={}){
 return readGuidance((snapshot,options)=>{
  const days=week(snapshot,options),plan=globalPlan(snapshot,options);
  if(!days||!plan)return null;
  if(plan.unavailable)return unknown;
  return {days,plan};
 },storage,{current,now});
}
export const readPersonalCoach=(storage,options)=>readGuidance(
 (snapshot,options)=>recitationCoach(readHistory(snapshot),options),storage,options);
export function readNoorCoach(storage,options={}){
 const now=options.now===undefined?Date.now():options.now;
 return readGuidance((snapshot,cfg)=>{
  const advice=noor(snapshot,cfg);
  return advice?{...advice,goal:dailyVerseProgress(readHistory(snapshot),{target:readDailyVerseGoal(snapshot),now})}:null;
 },storage,{...options,now});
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
