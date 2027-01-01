// Treat unavailable history as unknown, not as an empty schedule.
// Keep the frozen Noor evaluation modules and their algorithms unchanged.
import {HISTORY_KEY,readHistory,sanitizeRecitationBackup,readSpacedVerseReview as verse,readHafizWeek as week,readDailyTrainingPlan as daily,readGlobalTrainingPlan as globalPlan,readNoorCoach as noor,readTrainingReminderState as reminder,readDailyVerseGoal,dailyVerseProgress,weeklyVerseProgress,recitationCoach,classifyAttempt,validRef,reviewPlan,readContinuationProgress,noorContinuationExercise,readHafizChapterPlan,readHafizOverview,HAFIZ_VERSE_TOTALS,readAdaptiveExam as adaptiveExam} from './recitation-core.mjs';
import {scheduledHistory} from './hafiz-memory.mjs';

// Cache only reads already requested by the existing local planner. The
// daily target and history are consistent even if storage changes mid-read.
function checkedSnapshot(storage,now=Date.now()){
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
 for(const field of ['hafiz','spaced','transitions']){
  sanitizeRecitationBackup(HISTORY_KEY,JSON.stringify({version:1,sessions:[],[field]:data[field]}));
 }
 // The chosen calendar applies here, once, for every view and planner.
 values.set(HISTORY_KEY,scheduledHistory(snapshot,raw,now));
 return snapshot;
}
function readSchedule(reader,storage,options={}){
 const now=options.now===undefined?Date.now():options.now;
 if(!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime()))return null;
 try{return reader(checkedSnapshot(storage,now),{...options,now});}catch{return null;}
}
export const readSpacedVerseReview=(storage,options)=>readSchedule((snapshot,cfg)=>
 validPracticeReference(cfg)?verse(snapshot,cfg):null,storage,options);
// A single reference policy for all cross-chapter schedule views. The
// scheduler itself remains the frozen single-chapter canonical reader.
export function readSpacedSchedule(storage,options){
 return readSchedule((snapshot,{current,now})=>{
  const ctx=scheduleContext(snapshot,current,now,readHistory(snapshot));
  return {overview:scheduleOverview(ctx),pending:ctx.pending,day:civilKey(now),
   selected:validPracticeReference(current)?ctx.scheduleFor(current.surah):null};
 },storage,options);
}
// Every known review date with its chapter reference, for longer views.
export const readHafizCalendarRows=(storage,options)=>readSchedule((snapshot,{current,now})=>{
 const ctx=scheduleContext(snapshot,current,now,readHistory(snapshot));
 return {day:civilKey(now),rows:allScheduleRows(ctx),pending:ctx.pending.length};
},storage,options);
export const readSpacedOverview=(storage,options)=>readSpacedSchedule(storage,options)?.overview??null;
export const readHafizWeek=(storage,options)=>readSchedule((snapshot,{current,now})=>
 scheduleWeek(scheduleContext(snapshot,current,now,readHistory(snapshot)),now),storage,options);
export function readNoorHafizWeek(storage,options){
 const days=readHafizWeek(storage,options);
 if(!days)return null;
 const later=days.slice(1),next=later.find(day=>day.count>0);
 const ref=row=>row?{surah:row.surah,ayah:row.ayah}:null;
 return {day:days[0].day,due:days[0].count,upcoming:later.reduce((n,day)=>n+day.count,0),
  firstDue:days[0].first?.due?ref(days[0].first):null,
  next:next?{day:next.day,date:next.date,count:next.count,...ref(next.first)}:null};
}

// Recommendation readers differ from the calendar: an unavailable history
// must suppress *all* priority actions, not just the due-review count.
const unknown=Object.freeze({unavailable:true});
function readGuidance(reader,storage,options){
 try{return reader(checkedSnapshot(storage,options?.now),options);}catch{return unknown;}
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
function matchingTaskAttempts(rows,task,counts){
 const total=counts.slice(task.ayah-1,task.endAyah).reduce((sum,n)=>sum+n,0);
 const matches=rows.filter(({result:r})=>r.surah===task.surah&&r.from===task.ayah&&r.to===task.endAyah&&
  r.mode===task.mode&&(r.cueAyah??null)===(task.cueAyah??null)&&r.total===total&&
  r.errors.every(e=>e.location.word<=counts[e.location.ayah-1]));
 return matches.sort((a,b)=>a.result.endedAt-b.result.endedAt||a.result.startedAt-b.result.startedAt||
  a.result.id.localeCompare(b.result.id));
}
function latestTaskAttempt(rows,task,counts){
 const latest=matchingTaskAttempts(rows,task,counts).at(-1);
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
 const plan=globalPlan(snapshot,options);
 if(!plan)return null;
 if(plan.unavailable)return unknown;
 const ctx=scheduleContext(snapshot,options.current,options.now,sessions),days=scheduleWeek(ctx,options.now,true);
 // Missing/conflicting evidence must also suppress workload estimates.
 const pending=[...new Set([...plan.pending,...ctx.pending])].sort((a,b)=>a-b);
 return {days,plan:{...plan,pending},recent:priorPracticeWeek(sessions,options.now,plan.target)};
}
export function readWeeklyPlanningSnapshot(storage,{current=null,now=Date.now()}={}){
 return readGuidance((snapshot,options)=>weekFromSnapshot(snapshot,options,readHistory(snapshot)),storage,{current,now});
}
export const readPersonalCoach=(storage,options)=>readGuidance(
 (snapshot,options)=>recitationCoach(readHistory(snapshot),options),storage,options);
// A journal of retained, compatible recordings, not a new proficiency
// metric. Calendar dates follow the existing civil-day planner, including DST.
const assessedPractice=({result:r})=>['stopped','completed'].includes(r.reason)&&r.score!==null;
const activeSignal=e=>e.state==='confirmed'&&e.disputed!==true;
const flaggedPractice=row=>assessedPractice(row)&&row.result.errors.some(activeSignal);
function journalActivity(rows){
 return {...practiceActivity(rows),flaggedAttempts:rows.filter(flaggedPractice).length};
}
function compatiblePracticeRows(sessions,{surah,counts,now},startAt){
 // As in the canonical Noor reader, check the exact loaded chapter, scored
 // interval, cue, reference total and every error location. Keep even
 // unassessed/interrupted attempts for descriptive practice activity.
 return practiceRows(sessions,now,startAt).filter(({result:r})=>r.surah===surah&&r.to<=counts.length&&
  Number.isFinite(new Date(r.endedAt).getTime())&&
  (r.cueAyah==null||(r.mode==='exam'&&Number.isInteger(r.cueAyah)&&r.cueAyah>=1&&r.cueAyah===r.from-1))&&
  r.total===counts.slice(r.from-1,r.to).reduce((a,b)=>a+b,0)&&
  r.errors.every(e=>validRef(e.location,surah,counts,r.from,r.to)));
}
// Keep comparison groups exact: the same scored range, mode and cue.
function passageGroups(rows){
 const groups=new Map();
 for(const row of rows){
  const r=row.result,day=localDay(r.endedAt);
  const passage={from:r.from,to:r.to,mode:r.mode,cueAyah:r.cueAyah??null},key=JSON.stringify(passage);
  if(!groups.has(key))groups.set(key,{passage,rows:[],days:new Set(),flagDays:new Set(),latest:-Infinity});
  const group=groups.get(key);
  group.rows.push(row);group.days.add(day);
  if(flaggedPractice(row))group.flagDays.add(day);
  group.latest=Math.max(group.latest,r.endedAt);
 }
 // Recency, not a ranking of difficulty.
 return [...groups.entries()].sort(([a,x],[b,y])=>y.latest-x.latest||a.localeCompare(b)).map(([,g])=>g);
}
const passageSummary=g=>({...g.passage,days:g.days.size,flagDays:g.flagDays.size,activity:journalActivity(g.rows)});
function practiceJournal(sessions,{surah,counts,now}){
 const calendar=weeklyVerseProgress([],{now}).days;
 const start=new Date(calendar[0].date).setHours(0,0,0,0),buckets=new Map(calendar.map(d=>[localDay(d.date),[]]));
 const rows=compatiblePracticeRows(sessions,{surah,counts,now},start);
 for(const row of rows)buckets.get(localDay(row.result.endedAt))?.push(row);
 const repeated=passageGroups(rows).filter(g=>g.days.size>=2).slice(0,3).map(passageSummary);
 const days=calendar.map(d=>({day:d.day,today:d.today,activity:journalActivity(buckets.get(localDay(d.date)))}));
 return {surah,counts:[...counts],startAt:start,days,activity:journalActivity(rows),activeDays:days.filter(d=>d.activity.attempts>0).length,
  repeated,possiblyIncomplete:sessions.length===200};
}
function noorFromSnapshot(snapshot,cfg,sessions){
 const advice=noor(snapshot,cfg);
 if(!advice)return null;
 return {...advice,goal:dailyVerseProgress(sessions,{target:readDailyVerseGoal(snapshot),now:cfg.now}),
  activity:practiceActivity(practiceRows(sessions,cfg.now)),journal:practiceJournal(sessions,cfg)};
}
export function readNoorCoach(storage,options={}){
 const now=options.now===undefined?Date.now():options.now;
 return readGuidance((snapshot,cfg)=>noorFromSnapshot(snapshot,cfg,readHistory(snapshot)),storage,{...options,now});
}
// A targeted exercise is a transient preparation, not a new assessment or
// checkpoint. Verse-level tracker anchors cannot identify a printed word.
function validPracticeReference(current){
 const {surah,counts}=current??{};
 return Number.isInteger(surah)&&surah>=1&&surah<=114&&Array.isArray(counts)&&
  counts.length===HAFIZ_VERSE_TOTALS[surah-1]&&Array.from(counts).every(n=>Number.isInteger(n)&&n>=1&&n<=1000);
}
// Milestones are the canonical durable Hafiz state, not the sum of
// the records that happen to remain in the 200-attempt local history.
const civilKey=time=>{
 const d=new Date(time);
 return String(d.getFullYear()).padStart(4,'0')+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
};
function chapterHistory(snapshot,sessions,current,now){
 const rows=compatiblePracticeRows(sessions,{...current,now},-Infinity);
 const dates=rows.map(({result})=>result.endedAt),activeDays=sample=>new Set(sample.map(({result})=>localDay(result.endedAt))).size;
 const weeks=Array.from({length:4},(_,i)=>{
  const end=new Date(now);end.setDate(end.getDate()-(3-i)*7);
  const calendar=weeklyVerseProgress([],{now:end.getTime()}).days;
  const keys=new Set(calendar.map(d=>localDay(d.date)));
  const sample=rows.filter(({result})=>keys.has(localDay(result.endedAt)));
  const startAt=new Date(calendar[0].date).setHours(0,0,0,0);
  const nextDay=new Date(calendar[6].date);nextDay.setDate(nextDay.getDate()+1);
  const endAt=nextDay.setHours(0,0,0,0)-1;
  return {fromDay:calendar[0].day,toDay:calendar[6].day,startAt,endAt,activeDays:activeDays(sample),activity:journalActivity(sample),
   passages:passageGroups(sample).map(g=>({...passageSummary(g),attemptIds:g.rows.map(({result})=>result.id).sort()}))};
 });
 const saved=JSON.parse(snapshot.getItem(HISTORY_KEY)||'null')?.hafiz?.find(row=>row.surah===current.surah);
 const checkpoint=!saved?'absent':saved.last.endedAt>now?'future':
  saved.counts.length!==current.counts.length||saved.counts.some((n,i)=>n!==current.counts[i])?'incompatible':'compatible';
 return {reference:{surah:current.surah,counts:[...current.counts]},path:readHafizChapterPlan(snapshot,{...current,now}),checkpoint,weeks,
  retained:{activity:journalActivity(rows),activeDays:activeDays(rows),
   firstDay:dates.length?civilKey(Math.min(...dates)):null,lastDay:dates.length?civilKey(Math.max(...dates)):null},
  possiblyIncomplete:sessions.length===200};
}
// The spaced scheduler accepts only individual memorization attempts.
// Today's observed successes and the *current* schedule are independent:
// the durable checkpoint does not retain the old due date of every verse.
const individualMemorization=({result:r})=>r.mode==='memorization'&&r.from===r.to;
const individualTodayRows=(rows,now)=>rows.filter(row=>individualMemorization(row)&&localDay(row.result.endedAt)===localDay(now));
// Group only the compatible individual attempts in this civil day. A
// verse with any observed success stays in that group for this day, even
// if another retained attempt was partial, interrupted or unassessed.
function individualHistoryChoices(rows){
 const groups=new Map();
 for(const row of rows){
  const ayah=row.result.from;
  if(!groups.has(ayah))groups.set(ayah,[]);
  groups.get(ayah).push(row);
 }
 return [...groups.entries()].sort(([a],[b])=>a-b).map(([ayah,group])=>({
  ayah,attemptIds:group.map(r=>r.result.id).sort(),activity:journalActivity(group),
  // Only transient comparison evidence, not a second stored history.
  evidence:group.map(({result:r,outcome})=>({id:r.id,startedAt:r.startedAt,endedAt:r.endedAt,outcome}))
   .sort((a,b)=>a.id.localeCompare(b.id))
 }));
}
function individualReviewChapters(rows,refs){
 const groups=new Map();
 for(const row of rows){
  const surah=row.result.surah;
  if(!groups.has(surah))groups.set(surah,[]);
  groups.get(surah).push(row);
 }
 return [...groups.entries()].sort(([a],[b])=>a-b).map(([surah,group])=>{
  const worked=[...new Set(group.map(({result:r})=>r.from))];
  const successful=new Set(group.filter(r=>r.outcome==='success').map(({result:r})=>r.from));
  return {surah,reference:{surah,counts:[...refs.get(surah)]},choices:individualHistoryChoices(group),
   activity:journalActivity(group),workedVerses:worked.length,successfulVerses:successful.size,
   successfulRanges:compactReviewRanges([...successful]),
   withoutObservedSuccessRanges:compactReviewRanges(worked.filter(ayah=>!successful.has(ayah)))};
 });
}
// A descriptive week, not a reconstruction of past due dates. The same
// verse can count once per day and once in the seven-day distinct total.
function individualReviewHistory(recentRows,now,possiblyIncomplete,refs){
 const calendar=weeklyVerseProgress([],{now}).days;
 const buckets=new Map(calendar.map(({day})=>[day,[]]));
 for(const row of recentRows){
  if(individualMemorization(row))buckets.get(civilKey(row.result.endedAt))?.push(row);
 }
 const distinctCounts=rows=>{
  const key=({result:r})=>r.surah+':'+r.from;
  return {workedVerses:new Set(rows.map(key)).size,
   successfulVerses:new Set(rows.filter(r=>r.outcome==='success').map(key)).size};
 };
 const days=calendar.map(({day,today})=>{
  const rows=buckets.get(day);
  return {day,today,activity:journalActivity(rows),...distinctCounts(rows),chapters:individualReviewChapters(rows,refs)};
 });
 const retained=[...buckets.values()].flat();
 return {days,summary:{activeDays:days.filter(d=>d.activity.attempts>0).length,
  successDays:days.filter(d=>d.successfulVerses>0).length,attempts:retained.length,...distinctCounts(retained)},possiblyIncomplete};
}
function dailyReviewBalance(recentRows,schedule,now){
 const rows=individualTodayRows(recentRows,now);
 const worked=new Set(rows.map(({result:r})=>r.from));
 const successful=new Set(rows.filter(r=>r.outcome==='success').map(({result:r})=>r.from));
 const byAyah=new Map(schedule.map(r=>[r.ayah,r]));
 let laterScheduled=0,successfulStillDue=0,successfulUnscheduled=0;
 for(const ayah of successful){
  const row=byAyah.get(ayah);
  if(!row)successfulUnscheduled++;
  else if(row.due)successfulStillDue++;
  else laterScheduled++;
 }
 const due=schedule.filter(r=>r.due);
 return {activity:journalActivity(rows),workedVerses:worked.size,successfulVerses:successful.size,
  laterScheduled,successfulStillDue,successfulUnscheduled,dueVerses:due.length,
  attemptedDue:due.filter(r=>worked.has(r.ayah)).length};
}
function dailyReviewTotal(rows,now){
 const activity=journalActivity([]),total={day:civilKey(now),activity,workedVerses:0,successfulVerses:0,
  laterScheduled:0,successfulStillDue:0,successfulUnscheduled:0,dueVerses:0,attemptedDue:0};
 for(const {today} of rows){
  if(!today)continue;
  for(const key of Object.keys(activity))activity[key]+=today.activity[key];
  for(const key of ['workedVerses','successfulVerses','laterScheduled','successfulStillDue','successfulUnscheduled','dueVerses','attemptedDue'])
   total[key]+=today[key];
 }
 return total;
}
// The cross-chapter dashboard describes only available, compatible evidence.
// Keep the canonical overview as-is; a stored checkpoint is not a new
// assessment, and an unresolved reference is not zero recent activity/due.
function dueCandidate(row,counts,day){
 return row?.due?{surah:row.surah,counts:[...counts],ayah:row.ayah,dueDay:row.dueDay,level:row.level,day}:null;
}
function hafizDashboard(snapshot,sessions,current,now,overview){
 const {refs,known,sessionsBySurah,scheduleFor,data,referenceChecks}=scheduleContext(snapshot,current,now,sessions);
 const saved=new Map((data?.hafiz??[]).map(r=>[r.surah,r]));
 const start=new Date(now);start.setDate(start.getDate()-27);start.setHours(0,0,0,0);
 const compatibleRecent=[];
 const rows=overview.rows.map(row=>{
  const {surah}=row,counts=refs.get(surah),referenceCheck=referenceChecks.get(surah)??null;
  if(!counts)return {...row,reference:known.has(surah)?'verify':'none',referenceCheck,recent:null,milestone:null,review:null,dueAction:null,today:null};
  const reference=current?.surah===surah?'loaded':'saved';
  const chapterSessions=sessionsBySurah.get(surah)??[];
  const recentRows=compatiblePracticeRows(chapterSessions,{surah,counts,now},start.getTime());
  compatibleRecent.push(...recentRows);
  const recent={attempts:recentRows.length,activeDays:new Set(recentRows.map(({result:r})=>localDay(r.endedAt))).size,
   lastDay:recentRows.length?civilKey(Math.max(...recentRows.map(({result:r})=>r.endedAt))):null};
  const cp=saved.get(surah);
  const milestone=cp&&cp.last.endedAt<=now&&Number.isFinite(new Date(cp.last.endedAt).getTime())&&
   cp.counts.length===counts.length&&cp.counts.every((n,i)=>n===counts[i])&&(cp.learned.length||cp.passed.length||cp.chapterPassed)?
   {learned:cp.learned.length,passed:cp.passed.length,chapterPassed:cp.chapterPassed}:null;
  const scheduleRows=scheduleFor(surah),due=scheduleRows.filter(r=>r.due);
  const dueAction=dueCandidate(due[0],counts,civilKey(now));
  return {...row,reference,referenceCheck,recent,milestone,review:{due:due.length,firstDueDay:due[0]?.dueDay??null,firstAyah:due[0]?.ayah??null},
   dueAction,today:dailyReviewBalance(recentRows,scheduleRows,now)};
 });
 return {rows,today:dailyReviewTotal(rows,now),reviewHistory:individualReviewHistory(compatibleRecent,now,sessions.length===200,refs),summary:{dueChapters:rows.filter(r=>r.review?.due>0).length,
  dueVerses:rows.reduce((n,r)=>n+(r.review?.due??0),0),recentChapters:rows.filter(r=>r.recent?.attempts>0).length,
  milestoneChapters:rows.filter(r=>r.milestone).length,verifyChapters:rows.filter(r=>r.reference==='verify').length},
  possiblyIncomplete:sessions.length===200};
}
export function selectHafizDashboardRows(dashboard,filter='all'){
 const rows=dashboard?.rows??[];
 if(filter==='due')return rows.filter(r=>r.review?.due>0).sort((a,b)=>a.review.firstDueDay.localeCompare(b.review.firstDueDay)||a.surah-b.surah);
 if(filter==='recent')return rows.filter(r=>r.recent?.attempts>0).sort((a,b)=>b.recent.lastDay.localeCompare(a.recent.lastDay)||a.surah-b.surah);
 if(filter==='today')return rows.filter(r=>r.today?.activity.attempts>0);
 if(filter==='milestone')return rows.filter(r=>r.milestone);
 if(filter==='verify')return rows.filter(r=>r.reference==='verify');
 if(filter==='all')return [...rows];
 return ['complete','active','pending','new'].includes(filter)?rows.filter(r=>r.state===filter):[];
}
// A saved reference can authorize navigation, never preparation. Recheck
// the exact oldest due item, day and full word-count reference on every
// click. Loading another chapter and preparing its exercise are separate
// explicit actions; no automatic continuation after asynchronous loading.
function readDueReviewAction(storage,{current=null,candidate,now=Date.now()}={},oldestOnly=true){
 if(!validPracticeReference(candidate)||!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime())||
    candidate.day!==civilKey(now))return null;
 return readGuidance(snapshot=>{
  const reference=validPracticeReference(current)?current:null;
  const {surah,counts,ayah,dueDay,level}=candidate;
  const ctx=scheduleContext(snapshot,reference,now,readHistory(snapshot)),freshCounts=ctx.refs.get(surah);
  if(!freshCounts||freshCounts.length!==counts.length||freshCounts.some((n,i)=>n!==counts[i]))return null;
  const selected=ctx.scheduleFor(surah).find(row=>row.due&&(oldestOnly||row.ayah===ayah));
  if(!selected||selected.ayah!==ayah||selected.dueDay!==dueDay||selected.level!==level)return null;
  if(current?.surah!==surah)return {kind:'open',surah};
  if(reference?.surah!==surah)return {kind:'wait',surah};
  return {kind:'prepare',surah,ayah,dueDay};
 },storage,{now});
}
export function readHafizDashboardDueAction(storage,options){
 return readDueReviewAction(storage,options,true);
}
// The calendar permits an explicit choice of any still-due verse, while
// the dashboard continues to require the oldest recommendation.
export function readHafizCalendarDueAction(storage,options){
 return readDueReviewAction(storage,options,false);
}
// Replay from an explicitly chosen historical day, independent of the
// current spaced schedule. Opening the chapter is not preparation.
export function readHafizHistoryReplayAction(storage,{current=null,candidate,now=Date.now()}={}){
 if(!validPracticeReference(candidate)||!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime())||
   candidate.viewDay!==civilKey(now)||!candidate.choice)return null;
 const calendar=weeklyVerseProgress([],{now}).days;
 const selectedDay=calendar.find(d=>d.day===candidate.day);
 if(!selectedDay)return null;
 const startAt=new Date(selectedDay.date).setHours(0,0,0,0),next=new Date(selectedDay.date);
 next.setDate(next.getDate()+1);
 const endAt=Math.min(now,next.setHours(0,0,0,0)-1);
 return readGuidance(snapshot=>{
  const reference=validPracticeReference(current)?current:null,sessions=readHistory(snapshot);
  const {surah,counts,choice}=candidate;
  const ctx=scheduleContext(snapshot,reference,now,sessions),freshCounts=ctx.refs.get(surah);
  if(!freshCounts||freshCounts.length!==counts.length||freshCounts.some((n,i)=>n!==counts[i]))return null;
  const rows=compatiblePracticeRows(ctx.sessionsBySurah.get(surah)??[],{surah,counts:freshCounts,now},startAt)
   .filter(row=>individualMemorization(row)&&row.result.endedAt<=endAt);
  const selected=individualHistoryChoices(rows).find(c=>c.ayah===choice.ayah);
  if(!selected||JSON.stringify(selected)!==JSON.stringify(choice))return null;
  if(current?.surah!==surah)return {kind:'open',surah};
  if(reference?.surah!==surah)return {kind:'wait',surah};
  return {kind:'prepare',prepared:{source:'journal',period:{fromDay:candidate.day,toDay:candidate.day},
   historicalDay:candidate.day,exercise:{kind:'passage',surah,ayah:selected.ayah,endAyah:selected.ayah,mode:'memorization',cueAyah:null},
   counts:[...counts],preparedAt:now,baselineStart:startAt,baselineEnd:endAt,
   baselineIds:[...selected.attemptIds],previousIds:sessions.map(r=>r.id)}};
 },storage,{now});
}
// One validated read for the 114-sourah overview, the selected chapter's
// milestone path and its descriptive history. Do not invent references or
// report a zero plan when the underlying storage cannot be read.
export function readHafizJourney(storage,{current=null,now=Date.now()}={}){
 if(!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime()))return null;
 return readGuidance(snapshot=>{
  const reference=validPracticeReference(current)?current:null,sessions=readHistory(snapshot);
  const overview=readHafizOverview(snapshot,{current:reference,now});
  return {overview,dashboard:hafizDashboard(snapshot,sessions,reference,now,overview),
   chapter:reference?chapterHistory(snapshot,sessions,reference,now):null};
 },storage,{now});
}
export function beginTargetedPractice(storage,{current,entry,kind='verse',now=Date.now()}={}){
 if(!validPracticeReference(current)||!Number.isFinite(now)||!['verse','transition'].includes(kind))return null;
 return readGuidance(snapshot=>{
  const {surah,counts}=current;
  const fresh=noor(snapshot,{surah,counts,now})?.priorities.find(row=>JSON.stringify(row)===JSON.stringify(entry));
  if(!fresh)return null;
  const {ayah,errorClass}=fresh.difficulty;
  const wordLevel=['wrong_word','omitted_word'].includes(errorClass);
  const exercise=kind==='transition'?noorContinuationExercise(fresh,counts):
   {kind:wordLevel?'word':'verse',surah,ayah,endAyah:ayah,mode:'memorization',...(wordLevel?{word:fresh.word}:{})};
  if(!exercise)return null;
  return {exercise:kind==='transition'?{kind,...exercise}:exercise,errorClass,counts:[...counts],preparedAt:now,
   previousIds:readHistory(snapshot).map(r=>r.id)};
 },storage,{now});
}
// A journal replay preserves the selected scored interval, mode and cue.
// Validate against the same seven-day view and full reference before arming
// the transient comparison. No recorded attempt is created here.
export function beginJournalReplay(storage,{current,journal,passage,now=Date.now()}={}){
 if(!validPracticeReference(current)||!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime())||
    journal?.surah!==current.surah||!Array.isArray(journal.counts)||journal.counts.length!==current.counts.length||
    journal.counts.some((n,i)=>n!==current.counts[i])||!passage)return null;
 return readGuidance(snapshot=>{
  const sessions=readHistory(snapshot),fresh=practiceJournal(sessions,{...current,now});
  if(fresh.startAt!==journal.startAt||fresh.days.at(-1).day!==journal.days?.at(-1)?.day)return null;
  const selected=fresh.repeated.find(row=>JSON.stringify(row)===JSON.stringify(passage));
  if(!selected)return null;
  const {from,to,mode,cueAyah}=selected;
  const exercise={kind:'passage',surah:current.surah,ayah:from,endAyah:to,mode,cueAyah};
  const baselineIds=matchingTaskAttempts(practiceRows(sessions,now,fresh.startAt),exercise,current.counts).map(row=>row.result.id);
  return {source:'journal',exercise,counts:[...current.counts],preparedAt:now,baselineStart:fresh.startAt,
   baselineIds,previousIds:sessions.map(r=>r.id)};
 },storage,{now});
}
// A period replay uses exactly the selected older civil week. Its baseline
// cannot absorb an attempt from another week, even with the same passage.
export function beginHafizPeriodReplay(storage,{current,chapter,period,passage,now=Date.now()}={}){
 if(!validPracticeReference(current)||!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime())||
    chapter?.reference?.surah!==current.surah||!Array.isArray(chapter.reference.counts)||
    chapter.reference.counts.length!==current.counts.length||chapter.reference.counts.some((n,i)=>n!==current.counts[i])||
    !period||!passage)return null;
 return readGuidance(snapshot=>{
  const sessions=readHistory(snapshot),fresh=chapterHistory(snapshot,sessions,current,now);
  const matching=fresh.weeks.find(w=>w.fromDay===period.fromDay&&w.toDay===period.toDay&&w.startAt===period.startAt&&w.endAt===period.endAt);
  const selected=matching?.passages.find(row=>JSON.stringify(row)===JSON.stringify(passage));
  if(!selected)return null;
  const {from,to,mode,cueAyah}=selected;
  return {source:'journal',period:{fromDay:matching.fromDay,toDay:matching.toDay},
   exercise:{kind:'passage',surah:current.surah,ayah:from,endAyah:to,mode,cueAyah},
   counts:[...current.counts],preparedAt:now,baselineStart:matching.startAt,baselineEnd:Math.min(now,matching.endAt),
   baselineIds:[...selected.attemptIds],previousIds:sessions.map(r=>r.id)};
 },storage,{now});
}
export function readTargetedPracticeFollowup(storage,prepared,{current,now=Date.now()}={}){
 if(!prepared?.exercise||!validPracticeReference(current)||!Number.isFinite(now)||now<prepared.preparedAt||
    current.surah!==prepared.exercise.surah||prepared.counts.length!==current.counts.length||
    prepared.counts.some((n,i)=>n!==current.counts[i]))return null;
 return readGuidance(snapshot=>{
  // Deduplicate before filtering. The newest revision of an existing
  // record cannot become evidence of a new attempt.
  const sessions=readHistory(snapshot),journalReplay=prepared.source==='journal';
  const rows=(journalReplay?compatiblePracticeRows(sessions,{...current,now},prepared.preparedAt):
   practiceRows(sessions,now,prepared.preparedAt)).filter(({result})=>
   result.startedAt>=prepared.preparedAt&&!prepared.previousIds.includes(result.id));
  // Rebuild the earlier window from the current retained history and the
  // matching ids present at preparation. A historical import cannot
  // join the baseline, and an existing id cannot become a new attempt;
  // removed records and disputes are reflected on refresh.
  const baseline=journalReplay?{baseline:journalActivity(matchingTaskAttempts(
   compatiblePracticeRows(sessions,{...current,now:prepared.baselineEnd??prepared.preparedAt},prepared.baselineStart)
    .filter(({result})=>prepared.baselineIds.includes(result.id)),
   prepared.exercise,current.counts))}:{};
  const matches=matchingTaskAttempts(rows,prepared.exercise,current.counts),latest=matches.at(-1),previous=matches.at(-2);
  if(!latest)return {outcome:'waiting',...baseline};
  const {exercise,errorClass}=prepared;
  // A signal is not a verified fault. Preserve the canonical definition
  // of an active flag and verse grouping for additions and passage skips.
  const samePoint=row=>!journalReplay&&assessedPractice(row)&&row.result.errors.some(e=>activeSignal(e)&&
   e.errorClass===errorClass&&e.location.ayah===exercise.ayah&&
   (exercise.kind!=='word'||e.location.word===exercise.word));
  const completeUnassisted=row=>row.result.complete===true&&row.result.recognized===row.result.total&&row.result.hints===0;
  // Two overlapping records cannot establish a second independent attempt.
  const consecutive=previous&&previous.result.endedAt<latest.result.startedAt;
  let advice='repeat';
  if(['interrupted','unassessed'].includes(latest.outcome))advice='retryWhenReady';
  else if(consecutive&&previous.outcome==='success'&&latest.outcome==='success')advice='continuePlan';
  else if(consecutive&&[previous,latest].every(row=>samePoint(row)&&completeUnassisted(row)))advice='focus';
  return {outcome:latest.outcome,endedAt:latest.result.endedAt,activity:journalReplay?journalActivity(matches):practiceActivity(matches),
   sameSignal:matches.filter(samePoint).length,advice,...baseline};
 },storage,{now});
}
// Explicitly reprepare the same exercise even before its first matching
// attempt. A comparison can survive midnight or a valid history replacement;
// it never survives an unavailable history or a different loaded reference.
// Keep the initial time, prior IDs and baseline intact. Nothing is written.
export function readTargetedPracticeRepeat(storage,prepared,options){
 const fresh=readTargetedPracticeFollowup(storage,prepared,options);
 return fresh&&!fresh.unavailable&&(fresh.outcome==='waiting'||fresh.activity)?prepared.exercise:null;
}
// Only use a word-count reference compatible with the global planner's
// validated checkpoints. Conflicts stay unresolved unless the loaded full
// reference resolves them. This is a read-only lookup, not a second ranking.
function explanationReferences(snapshot,current,now,referenceChecks=null){
 const data=JSON.parse(snapshot.getItem(HISTORY_KEY)||'null'),refs=new Map(),conflicts=new Set();
 const valid=validPracticeReference;
 for(const row of [...(data?.hafiz??[]),...(data?.spaced??[]),...(data?.transitions??[])]){
  if(row.last.endedAt>now||!valid(row))continue;
  const previous=refs.get(row.surah);
  if(previous&&previous.some((n,i)=>n!==row.counts[i]))conflicts.add(row.surah);
  else refs.set(row.surah,row.counts);
 }
 // Record why the stored reference alone cannot be used, before a full
 // loaded reference overrides it. This is diagnostic only, never persisted.
 if(referenceChecks){
  for(const surah of conflicts)referenceChecks.set(surah,'conflict');
  if(valid(current)&&!conflicts.has(current.surah)){
   const saved=refs.get(current.surah);
   if(saved?.some((n,i)=>n!==current.counts[i]))referenceChecks.set(current.surah,'different');
   if(!saved)referenceChecks.set(current.surah,'missing');
  }
 }
 if(current&&valid(current)){refs.set(current.surah,current.counts);conflicts.delete(current.surah);}
 for(const surah of conflicts)refs.delete(surah);
 return refs;
}
// Partition only after deduplicating globally; an imported replacement ID
// must not contribute to two chapters. All consumers use the same compatible
// references, including retained attempts referenced by Hafiz/transitions.
function scheduleContext(snapshot,current,now,sessions){
 const referenceChecks=new Map();
 const data=JSON.parse(snapshot.getItem(HISTORY_KEY)||'null'),refs=explanationReferences(snapshot,current,now,referenceChecks);
 const checkpoints=[...(data?.hafiz??[]),...(data?.spaced??[]),...(data?.transitions??[])];
 const known=new Set(checkpoints.map(r=>r.surah)),sessionsBySurah=new Map();
 for(const r of distinctPractice(sessions)){
  if(!sessionsBySurah.has(r.surah))sessionsBySurah.set(r.surah,[]);
  sessionsBySurah.get(r.surah).push(r);
  if(['memorization','exam'].includes(r.mode)&&r.endedAt<=now&&Number.isFinite(new Date(r.endedAt).getTime()))known.add(r.surah);
 }
 for(const surah of known)if(!refs.has(surah)&&!referenceChecks.has(surah))referenceChecks.set(surah,'missing');
 // No warning for a newly opened chapter with no local history at all.
 for(const surah of referenceChecks.keys())if(!known.has(surah))referenceChecks.delete(surah);
 const schedules=new Map((data?.spaced??[]).map(r=>[r.surah,r])),memo=new Map();
 function scheduleFor(surah){
  const counts=refs.get(surah);
  if(!counts)return null;
  if(!memo.has(surah)){
   const schedule=schedules.get(surah),raw=JSON.stringify({version:1,sessions:sessionsBySurah.get(surah)??[],...(schedule?{spaced:[schedule]}:{})});
   memo.set(surah,verse({getItem:key=>key===HISTORY_KEY?raw:null},{surah,counts,now}));
  }
  return memo.get(surah);
 }
 return {data,refs,known,sessionsBySurah,scheduleFor,referenceChecks,possiblyIncomplete:sessions.length===200,pending:[...known].filter(surah=>!refs.has(surah)).sort((a,b)=>a-b)};
}
function allScheduleRows(ctx){
 return [...ctx.refs.keys()].flatMap(surah=>ctx.scheduleFor(surah));
}
function scheduleOverview(ctx){
 const rows=allScheduleRows(ctx),due=rows.filter(r=>r.due);
 return {total:rows.length,due:due.length,chapters:new Set(due.map(r=>r.surah)).size};
}
// Compact adjacent verse numbers without bridging gaps or mutating input.
function compactReviewRanges(ayahs){
 const ranges=[];
 for(const ayah of [...ayahs].sort((a,b)=>a-b)){
  const last=ranges.at(-1);
  if(last&&ayah===last[1]+1)last[1]=ayah;
  else ranges.push([ayah,ayah]);
 }
 return ranges;
}
function reviewActivityToday(ctx,groups,now){
 const start=new Date(now).setHours(0,0,0,0);
 const chapters=groups.map(({surah,ayahs})=>{
  const rows=compatiblePracticeRows(ctx.sessionsBySurah.get(surah)??[],{surah,counts:ctx.refs.get(surah),now},start);
  const worked=new Set(individualTodayRows(rows,now).map(({result:r})=>r.from));
  const attempted=ayahs.filter(ayah=>worked.has(ayah)),without=ayahs.filter(ayah=>!worked.has(ayah));
  return {surah,attemptedDue:attempted.length,withoutRecordedAttempt:without.length,
   attemptedRanges:compactReviewRanges(attempted),withoutRecordedAttemptRanges:compactReviewRanges(without)};
 });
 return {attemptedDue:chapters.reduce((n,r)=>n+r.attemptedDue,0),
  withoutRecordedAttempt:chapters.reduce((n,r)=>n+r.withoutRecordedAttempt,0),
  possiblyIncomplete:ctx.possiblyIncomplete,chapters};
}
function scheduleWeek(ctx,now,withDetails=false){
 // Reuse canonical civil-day boundaries (including DST), then group the
 // compatible canonical rows. No synthetic attempts or checkpoints.
 const days=week({getItem:()=>null},{now}),index=new Map(days.map(d=>[d.day,d]));
 const chapters=withDetails?new Map(days.map(d=>[d.day,new Map()])):null;
 for(const row of allScheduleRows(ctx)){
  const day=row.due?days[0]:index.get(row.dueDay);
  if(!day)continue;
  day.count++;
  if(chapters){
   const groups=chapters.get(day.day);
   if(!groups.has(row.surah))groups.set(row.surah,{surah:row.surah,ayahs:[],choices:[],overdue:0,first:row});
   const group=groups.get(row.surah);
   group.ayahs.push(row.ayah);
   if(day===days[0])group.choices.push({ayah:row.ayah,dueDay:row.dueDay,level:row.level});
   if(row.dueDay<day.day)group.overdue++;
   if(row.dueDay<group.first.dueDay||row.dueDay===group.first.dueDay&&row.ayah<group.first.ayah)group.first=row;
  }
  const first=day.first;
  if(!first||row.dueDay<first.dueDay||row.dueDay===first.dueDay&&
    (row.surah<first.surah||row.surah===first.surah&&row.ayah<first.ayah))day.first=row;
 }
 if(chapters)for(const day of days){
  // Every entry comes from the same canonical schedule as the daily count.
  // Compact only adjacent verse numbers within a chapter, never across gaps.
  const groups=[...chapters.get(day.day).values()]
   .sort((a,b)=>a.first.dueDay.localeCompare(b.first.dueDay)||a.surah-b.surah);
  // Only today can suggest a practice action; future dates are read-only.
  day.reviewActions=day===days[0]?groups.map(g=>dueCandidate(g.first,ctx.refs.get(g.surah),day.day)):[];
  // Keep the full reference once per chapter (in reviewActions), not once per verse.
  day.reviewChoices=day===days[0]?groups.map(g=>({surah:g.surah,verses:g.choices.sort((a,b)=>a.ayah-b.ayah)})):[];
  day.reviewChapters=groups.map(({surah,ayahs,overdue})=>({surah,count:ayahs.length,overdue,ranges:compactReviewRanges(ayahs)}));
  // These are current due verses only: a recorded attempt does not imply
  // completion, and missing retained history is not proof of no practice.
  day.reviewActivity=day===days[0]?reviewActivityToday(ctx,groups,now):null;
 }
 return days;
}
function explainTasks(snapshot,current,sessions,now){
 const refs=explanationReferences(snapshot,current,now),cache=new Map();
 function evidence(surah,key){
  const counts=refs.get(surah);
  if(!counts)return [];
  if(!cache.has(surah))cache.set(surah,new Map());
  const memo=cache.get(surah);
  if(memo.has(key))return memo.get(key);
  const cfg={surah,counts,now};
  let rows;
  if(key==='review')rows=verse(snapshot,cfg).filter(r=>r.due);
  else if(key==='transition')rows=readContinuationProgress(snapshot,cfg).priorities;
  else{
   // Match the exact compatible and non-reading session selection of
   // dailyTrainingPlan before asking the existing reviewPlan for counts.
   const compatible=distinctPractice(sessions).filter(r=>r.surah===surah&&r.mode!=='reading'&&
    r.to<=counts.length&&r.endedAt<=now&&r.total===counts.slice(r.from-1,r.to).reduce((a,b)=>a+b,0)&&
    r.errors.every(e=>validRef(e.location,surah,counts,r.from,r.to)));
   rows=reviewPlan(compatible,{surah,limit:30});
  }
  memo.set(key,rows);return rows;
 }
 function reason(task){
  const {kind,surah,ayah,cueAyah}=task;
  if(kind==='review'||kind==='due'){
   const row=evidence(surah,'review').find(r=>r.ayah===ayah);
   return row?{kind:'reviewDate',dueDay:row.dueDay}:{kind:'review'};
  }
  if(kind==='transition'){
   const row=evidence(surah,'transition').find(r=>r.ayah===ayah&&r.cueAyah===cueAyah);
   return row?{kind:'transitionCount',count:row.recurrence,cueAyah}:{kind:'transition'};
  }
  if(kind==='repair'){
   // Noor's own reason counts sessions with a specific flag type; the
   // daily/global planner counts recurrence of a point. Never conflate them.
   if(Number.isInteger(task.sessions)&&task.sessions>0)return {kind:'repairType',count:task.sessions};
   const row=evidence(surah,'repair').find(r=>r.ayah===ayah);
   return row?{kind:'repairPoint',count:row.recurrence}:{kind:'repair'};
  }
  return {kind:['self','learn','exam'].includes(kind)?kind:'unknown'};
 }
 return task=>task?{...task,explanation:reason(task)}:null;
}
// The app's daily, global, weekly and Noor recommendations share one local
// snapshot and civil day. Independent legacy readers remain available.
export function readPracticePlanningSnapshot(storage,{current=null,now=Date.now()}={}){
 return readGuidance(snapshot=>{
  const sessions=readHistory(snapshot),cfg={surah:current?.surah,counts:current?.counts,now};
  const weekly=weekFromSnapshot(snapshot,{current,now},sessions);
  if(!weekly||weekly.unavailable)return weekly;
  const dailyPlan=dailyFromSnapshot(snapshot,cfg,sessions),advice=noorFromSnapshot(snapshot,cfg,sessions);
  const explain=explainTasks(snapshot,current,sessions,now);
  const explainPlan=plan=>plan?{...plan,tasks:plan.tasks.map(explain)}:null;
  return {weekly,daily:explainPlan(dailyPlan),global:explainPlan(weekly.plan),
   noor:advice?{...advice,task:explain(advice.task)}:null};
 },storage,{current,now});
}
// An in-app reminder is never a substitute for missing practice data.
export function readTrainingReminderState(storage,options){
 try{return reminder(checkedSnapshot(storage,options?.now),options);}catch{return null;}
}
// A damaged history keeps the previous behaviour of the self-exam draw.
export function readAdaptiveExam(storage,options={}){
 let source=storage;try{source=checkedSnapshot(storage,options.now);}catch{}
 return adaptiveExam(source,options);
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

const pendingScheduleCopy={
 fr:'{count} sourate(s) à vérifier : référence absente ou contradictoire. Le total inclut uniquement les échéances connues.',
 en:'{count} surah(s) to verify: missing or conflicting reference. The total includes known due dates only.',
 tr:'Doğrulanacak {count} sure: referans eksik veya çelişkili. Toplam yalnızca bilinen tekrar tarihlerini içerir.',
 de:'{count} Sure(n) zu prüfen: Referenz fehlt oder ist widersprüchlich. Die Summe enthält nur bekannte Termine.',
 ar:'{count} سورة بحاجة إلى التحقق: المرجع مفقود أو متعارض. يشمل الإجمالي المواعيد المعروفة فقط.'
};
export const spacedPendingText=(lang,count)=>(pendingScheduleCopy[lang]??pendingScheduleCopy.fr).replace('{count}',new Intl.NumberFormat(lang).format(count));
