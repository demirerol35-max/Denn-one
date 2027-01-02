import {readHistory,reviewPlan,chooseReviewExam,examProgress,DAILY_VERSE_GOAL_KEY,readDailyVerseGoal,saveDailyVerseGoal,dailyVerseProgress,weeklyVerseProgress,nextDailyVerse,dailySurahProgress,similarVerseOpenings,readContinuationProgress,TRAINING_REMINDER_KEY,readTrainingReminder,saveTrainingReminder,dismissTrainingReminder,trackingProgress,BETA_ISSUES,BETA_CONDITIONS,latestBetaSession,createBetaDiagnostic,armBetaTrace,clearBetaTrace,betaTraceStatus,readBetaTrace,noorWordContext,noorContinuationExercise,suggestNoorQuestion,NOOR_QUESTION_MAX,NOOR_QUESTION_TOPICS,SELF_ASSESSMENTS} from './recitation-core.mjs';
import {migrateHafizHistory,setSelfAssessment} from './hafiz-history-storage.mjs';
import {t,language,LANGUAGES} from './recitation-i18n.mjs';
import {readAdaptiveExam,readSpacedSchedule,spacedPendingText,spacedUnavailable,readTrainingReminderState,readPersonalCoach,guidanceUnavailable,beginTargetedPractice,beginJournalReplay,beginHafizPeriodReplay,readTargetedPracticeFollowup,readTargetedPracticeRepeat,readHafizJourney,selectHafizDashboardRows,readHafizDashboardDueAction,readHafizCalendarDueAction,readHafizHistoryReplayAction} from './hafiz-review-availability.mjs';
import {HAFIZ_SESSION_MINUTES,DEFAULT_HAFIZ_SESSION_MINUTES,readHafizPracticePlans,hafizSessionText,readHafizWeeklyProgram,hafizWeekText,hafizPracticeText,hafizExplanationText,hafizTargetedText,targetedControlState,hafizJournalText,hafizChapterHistoryText,hafizDashboardText} from './hafiz-session-planner.mjs';
import {SCHEDULE_KEY,readHafizSchedule} from './hafiz-memory.mjs';
import {KHATM_RENDERED,renderNoorKhatm} from './khatm-plan-ui.mjs';
import {localDay} from './prayer-journal.mjs';
import {hafizMemoryText,memoryViewState,renderHafizMemory} from './hafiz-memory-ui.mjs';

// Reviewed UI shortcuts, not the laboratory Noor intent candidate. These
// exact full utterances route to the existing authored answer, with the
// existing confirmation step. No audio, new model, network or classifier
// activation; the frozen core and evaluation fixtures stay untouched.
const MIC_HELP=Object.freeze({
 fr:{example:'Mon micro ne détecte plus les mots quand je récite le Coran ?',aliases:['Mon micro ne capte plus ma récitation du Coran'],label:'Exemple de question sur le micro',limit:'Ces conseils ne diagnostiquent pas ton micro et ne certifient pas ta récitation. Aucun micro ne démarre ici.',steps:['Vérifie que Noor Al-Imene est autorisée à utiliser le micro dans les réglages de ton appareil.','Ferme les autres applications audio ; si un accessoire Bluetooth est connecté, essaie aussi sans lui.','Dans un endroit calme, vérifie la sourate, puis démarre toi-même une courte récitation pour réessayer.']},
 en:{example:'My mic no longer picks up my Quran recitation.',aliases:['My mic cannot hear me when I recite the Quran'],label:'Example microphone question',limit:'These tips do not diagnose your microphone or certify your recitation. No microphone is started here.',steps:['Check that Noor Al-Imene has microphone permission in your device settings.','Close other audio apps; if a Bluetooth accessory is connected, try again without it.','In a quiet place, check the chapter, then manually start a short recitation to try again.']},
 tr:{example:'Kur’an okurken mikrofon sesimi almıyor.',aliases:['Kur’an okurken mikrofon beni duymuyor'],label:'Örnek mikrofon sorusu',limit:'Bu öneriler mikrofonuna teşhis koymaz ve tilavetini doğrulamaz. Burada mikrofon başlatılmaz.',steps:['Cihaz ayarlarında Noor Al-Imene uygulamasının mikrofon iznini kontrol et.','Diğer ses uygulamalarını kapat; Bluetooth aksesuarı bağlıysa onsuz da dene.','Sessiz bir yerde sureyi kontrol et, ardından kısa bir tilaveti kendin başlatıp tekrar dene.']},
 de:{example:'Das Mikro erkennt meine Koranrezitation nicht mehr.',aliases:['Das Mikro erfasst meine Koranrezitation nicht'],label:'Beispielfrage zum Mikrofon',limit:'Diese Hinweise diagnostizieren dein Mikrofon nicht und bestätigen deine Rezitation nicht. Hier wird kein Mikrofon gestartet.',steps:['Prüfe in den Geräteeinstellungen, ob Noor Al-Imene auf das Mikrofon zugreifen darf.','Schließe andere Audio-Apps; wenn Bluetooth-Zubehör verbunden ist, versuche es auch ohne dieses.','Prüfe in ruhiger Umgebung die Sure und starte selbst eine kurze Rezitation, um es erneut zu versuchen.']},
 ar:{example:'الميكروفون لا يلتقط صوتي أثناء تلاوة القرآن.',aliases:['الميكروفون لا يسمعني أثناء تلاوة القرآن'],label:'مثال لسؤال عن الميكروفون',limit:'هذه النصائح لا تشخّص عطل الميكروفون ولا تصادق على صحة تلاوتك. لا يُشغّل الميكروفون هنا.',steps:['تحقق من السماح لتطبيق Noor Al-Imene باستخدام الميكروفون في إعدادات جهازك.','أغلق تطبيقات الصوت الأخرى، وإذا كان ملحق بلوتوث متصلاً فجرّب من دونه أيضًا.','في مكان هادئ، تحقق من السورة، ثم ابدأ بنفسك تلاوة قصيرة لإعادة المحاولة.']}
});
function micQuestionKey(value){
 if(typeof value!=='string'||value.length>NOOR_QUESTION_MAX)return null;
 const raw=value.trim().replace(/[.?!؟]+$/u,'').trim();
 if(!raw||!/^[\p{L}\p{M} '’ʼ]+$/u.test(raw))return null;
 return raw.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/ـ/g,'').replace(/ı/g,'i').replace(/ß/g,'ss').replace(/[’ʼ]/gu,"'").replace(/ +/gu,' ').trim();
}
const micQuestionKeys=new Set(Object.values(MIC_HELP).flatMap(({example,aliases})=>[example,...aliases]).map(micQuestionKey));
export function suggestNoorReviewQuestion(value){
 const previous=suggestNoorQuestion(value);
 if(previous)return previous;
 const key=micQuestionKey(value);
 return key&&micQuestionKeys.has(key)?{topic:'askSound',match:'phrase'}:null;
}
export function noorMicHelp(lang){
 const {example,label,limit,steps}=MIC_HELP[Object.hasOwn(MIC_HELP,lang)?lang:'fr'];
 return {example,label,limit,steps:[...steps]};
}
// The input lives only as long as the panel's current render. Keep keyboard
// and tap submission on the same local-only path.
export function wireNoorQuestionInput(input,search,propose,clear){
 const submit=()=>{
  // Double taps or Enter after the original text was cleared must not
  // replace a pending proposal (or an already confirmed answer).
  if(!input.value.trim()){input.value='';return;}
  propose();
 };
 search.addEventListener('click',submit);
 input.addEventListener('keydown',e=>{
  // Android/WebView can report the IME's confirmation as Enter + 229
  // while isComposing is already false. Leave composition to the IME.
  if(e.key!=='Enter'||e.isComposing||e.keyCode===229)return;
  e.preventDefault();if(!e.repeat)submit();
 });
 input.addEventListener('input',clear);
}
// pagehide with persisted=true suspends the same document, not a new
// session. Keep only the in-memory exercise descriptor; always discard
// diagnostic trace state. The independent capture lifecycle still stops
// the microphone and releases the engine on *every* pagehide.
export function wireHafizExercisePageLifecycle(win,{discardTarget,discardTrace,refresh,practiceHidden}){
 win.addEventListener('pagehide',event=>{
  if(event.persisted!==true)discardTarget();
  discardTrace();
 });
 win.addEventListener('pageshow',event=>{
  if(event.persisted!==true)return;
  if(practiceHidden())discardTarget();
  refresh();
 });
}
export function mountRecitationReview(doc=globalThis.document){
 const anchor=doc?.getElementById('practice-status');
 if(!anchor||doc.getElementById('deen-review-plan'))return;
 const win=doc.defaultView;
 const panel=doc.createElement('details');panel.id='deen-review-plan';panel.className='practice-details';
 panel.style.cssText='border:1px solid #b89a56;border-radius:12px;padding:12px;margin:12px 0';
 const heading=doc.createElement('summary'),body=doc.createElement('div'),status=doc.createElement('p');
 status.setAttribute('role','status');panel.append(heading,body,status);anchor.before(panel);
 const tr=(key,params={})=>t(key,params,language());
 const nativeBridge=win.DeenOneTraining;
 let nativeState=null,nativeRequest=0,nativePending=false;
 function nativeSend(type,payload){
  if(!nativeBridge||nativePending)return;
  nativePending=true;
  const id=++nativeRequest;
  try{
   nativeBridge.postMessage(JSON.stringify({id,type,...(payload?{payload}:{})}));
   win.setTimeout(()=>{if(nativeRequest===id&&nativePending){nativePending=false;say('nativeReminderUnavailable');if(panel.open)render();}},20000);
  }catch{nativePending=false;say('nativeReminderUnavailable');}
 }
 if(nativeBridge)nativeBridge.onmessage=e=>{
  try{
   const data=JSON.parse(e.data);
   if(data.id!==nativeRequest||!nativePending)return;
   nativePending=false;
   if(data.plan&&typeof data.plan.enabled==='boolean'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(data.plan.time))nativeState=data;
   if(!data.ok)say('saveFailed');
   if(panel.open)render();
  }catch{nativePending=false;}
 };
 const reminder=doc.createElement('div');reminder.id='deen-training-reminder-banner';reminder.hidden=true;
 reminder.style.cssText='border:1px solid #b89a56;border-radius:12px;padding:12px;margin:8px 0';
 const reminderText=doc.createElement('p');reminderText.setAttribute('role','status');
 const reminderOpen=doc.createElement('button'),reminderDismiss=doc.createElement('button');
 for(const button of [reminderOpen,reminderDismiss]){button.type='button';button.className='outline';}
 reminder.append(reminderText,reminderOpen,reminderDismiss);panel.before(reminder);
 reminderOpen.addEventListener('click',()=>{panel.open=true;render();doc.getElementById('deen-global-training')?.scrollIntoView?.({block:'start'});});
 reminderDismiss.addEventListener('click',()=>{
  try{if(dismissTrainingReminder(win.localStorage)){render();return;}}catch{}
  say('saveFailed');
 });
 function refreshReminder(){
  let state=null;try{if(readTrainingReminder(win.localStorage).enabled)state=readTrainingReminderState(win.localStorage,{current:dailySuggestion()});}catch{}
  reminder.hidden=!state;
  if(state)reminderText.textContent=tr(state.kind==='priority'?'reminderPriority':'reminderGoal',state);
  reminderOpen.textContent=tr('reminderOpen');reminderDismiss.textContent=tr('reminderDismiss');
 }

 let topic=null,feedback=null,scope='all',hafizOverviewOpen=false,hafizHistoryOpen=false,hafizPeriodOpen=null,hafizFilter='all',hafizWeekDayOpen=null;
 let sessionMinutes=DEFAULT_HAFIZ_SESSION_MINUTES,adaptivePace=true,targetedPractice=null;
 let hafizReviewHistoryOpen=false,hafizReviewDayOpen=null;
 const hafizMemoryView=memoryViewState();
 const hafizHistoryChoices=new Map();let hafizHistoryChoiceDay=null;
 // Transient explicit choices, not a saved task or a new training session.
 const hafizWeekChoices=new Map();let hafizChoiceDay=null;
 const loadedSurah=()=>Number(doc.getElementById('practice-surah')?.value);
 function loadedReference(){
  const surah=loadedSurah(),n=Number(doc.getElementById('practice-jump-verse')?.max);
  const counts=Number.isInteger(n)&&n>=1&&n<=286?Array.from({length:n},(_,i)=>win.deenTilawaWordCount?.(surah,i+1)||0):[];
  return {surah,counts};
 }
 function dailySuggestion(){
  const {surah,counts}=loadedReference();
  let sessions=[];try{sessions=readHistory(win.localStorage);}catch{}
  return {surah,counts,row:nextDailyVerse(sessions,{surah,counts}),progress:dailySurahProgress(sessions,{surah,counts})};
 }
 function getSpacedSchedule(current=loadedReference()){
  try{return readSpacedSchedule(win.localStorage,{current});}catch{return null;}
 }
 function sameScheduledVerse(view,row,day){
  return view?.day===day&&view.selected?.some(item=>item.due&&item.surah===row.surah&&item.ayah===row.ayah&&item.dueDay===row.dueDay&&item.level===row.level);
 }
 function getWeeklyProgram(){
  try{return readHafizWeeklyProgram(win.localStorage,{current:loadedReference()});}catch{return null;}
 }
 function getPracticePlans(){
  try{return readHafizPracticePlans(win.localStorage,{current:loadedReference(),minutes:sessionMinutes,adaptive:adaptivePace});}
  catch{return {unavailable:true};}
 }
 function say(key,params={}){feedback=[key,params];status.textContent=tr(key,params);}
 function exerciseBusy(){
  const start=doc.getElementById('tilawa-try'),classicStop=doc.getElementById('practice-stop');
  return !start||start.disabled||doc.hidden||Boolean(classicStop&&!classicStop.disabled);
 }
 // No history reads or rerenders on each input event. Only the current
 // form warning changes; comparison and focus remain intact.
 function syncTargetedSettings(){
  const warning=body.querySelector('[data-targeted-settings]');
  if(!warning||!targetedPractice)return;
  const value=id=>doc.getElementById(id)?.value;
  const state=targetedControlState(targetedPractice.exercise,{surah:value('practice-surah'),mode:value('tilawa-mode'),
   from:value('practice-jump-verse'),to:value('tilawa-last-verse'),prompt:value('deen-exam-prompt')},{busy:exerciseBusy()});
  warning.dataset.targetedSettings=state;
  warning.hidden=state!=='changed';
  const text=state==='changed'?hafizTargetedText(language(),'settingsChanged'):'';
  if(warning.textContent!==text)warning.textContent=text;
  if(state==='changed'&&['reviewPlanReady','reviewExamReady','continuationReady'].includes(feedback?.[0])){
   feedback=null;status.textContent='';
  }
 }
 function discardTargetedPractice(){
  if(targetedPractice&&['reviewPlanReady','reviewExamReady','continuationReady'].includes(feedback?.[0])){
   feedback=null;status.textContent='';
  }
  targetedPractice=null;
 }
 function closeNoorContexts(){
  for(const preview of body.querySelectorAll('[data-noor-context]')){
   preview.replaceChildren();preview.hidden=true;
   const control=body.querySelector('[aria-controls="'+preview.id+'"]');
   if(control){control.setAttribute('aria-expanded','false');control.textContent=tr(control.dataset.previewLabel||'noorShowContext');}
  }
 }
 function verseOnly(kind){return kind==='added_word'||kind==='skipped_passage';}
 function loadedWordContext(entry){
  const {surah,ayah}=entry.difficulty;
  const max=Number(doc.getElementById('practice-jump-verse')?.max);
  if(exerciseBusy()||loadedSurah()!==surah||!Number.isInteger(max)||max<1||max>286)return null;
  const verses=[];let words=[];
  for(const node of doc.querySelectorAll('#practice-page .practice-word,#practice-page .practice-verse-number')){
   if(node.classList.contains('practice-word'))words.push(node.textContent);
   else{verses.push(words);words=[];}
  }
  if(words.length||verses.length!==max||
     verses.some((v,i)=>!v.length||v.length!==win.deenTilawaWordCount?.(surah,i+1)))return null;
  const parts=verses[ayah-1],expected=win.deenTilawaWordCount?.(surah,ayah);
  if(!verseOnly(entry.difficulty.errorClass))return noorWordContext(parts,entry.word,expected);
  // A tracker anchor cannot identify an extra printed word or span boundaries.
  if(!parts||parts.length!==expected||parts.some(part=>!part.trim()||part.length>200))return null;
  return {verse:parts.join('')};
 }
 function prepare(row,exam=false,nextTarget=null){
  const get=id=>doc.getElementById(id);
  const selector=get('practice-surah'),start=get('tilawa-try'),mode=get('tilawa-mode'),first=get('practice-jump-verse'),last=get('tilawa-last-verse');
  const prompt=get('deen-exam-prompt'),classicStop=get('practice-stop');
  if(!selector||!start||!mode||!first||!last||start.disabled||selector.disabled||mode.disabled||first.disabled||last.disabled||doc.hidden||
    (classicStop&&!classicStop.disabled)||(exam&&(!prompt||prompt.disabled))){say('reviewPlanBusy');return false;}
  const end=row.endAyah??row.ayah;
  const continuation=exam&&row.cueAyah!=null;
  if(continuation&&(!Number.isInteger(row.cueAyah)||row.cueAyah<1||row.cueAyah!==row.ayah-1||!win.deenTilawaWordCount?.(row.surah,row.cueAyah))){say('reviewPlanSelect',{surah:row.surah});return false;}
  const beginning=continuation?row.cueAyah:row.ayah;
  if(Number(selector.value)!==row.surah||!Number.isInteger(Number(first.max))||!Number.isInteger(row.ayah)||!Number.isInteger(end)||row.ayah<1||end<row.ayah||end>Number(first.max)||!win.deenTilawaWordCount?.(row.surah,row.ayah)||!win.deenTilawaWordCount?.(row.surah,end)){say('reviewPlanSelect',{surah:row.surah});return false;}
  closeNoorContexts();
  if(!win.deenTilawaGoToVerse?.(row.surah,beginning)){say('reviewPlanSelect',{surah:row.surah});return false;}
  mode.value=exam?'exam':'memorization';mode.dispatchEvent(new win.Event('change',{bubbles:true}));
  if(exam)prompt.value=continuation?'continue':'start';
  first.value=String(beginning);last.value=String(end);
  const hadTarget=Boolean(targetedPractice);targetedPractice=nextTarget;
  say(continuation?'continuationReady':row.adaptive?'adaptiveExamReady':row.hafiz?'hafizReady':exam?'reviewExamReady':'reviewPlanReady');
  if(hadTarget||nextTarget)render();
  // Presentation only: lets the shell show the prepared exercise.
  doc.dispatchEvent?.(new win.Event('noor-exercise-prepared'));
  return true;
 }
 function prepareTarget(entry,kind){
  if(exerciseBusy()){say('reviewPlanBusy');return;}
  let prepared;
  try{prepared=beginTargetedPractice(win.localStorage,{current:loadedReference(),entry,kind});}catch{}
  if(!prepared?.exercise){render();say('coachChanged');return;}
  prepare(prepared.exercise,prepared.exercise.mode==='exam',prepared);
 }
 function prepareJournal(journal,passage){
  if(exerciseBusy()){say('reviewPlanBusy');return;}
  let prepared;
  try{prepared=beginJournalReplay(win.localStorage,{current:loadedReference(),journal,passage});}catch{}
  if(!prepared?.exercise){render();say('coachChanged');return;}
  prepare(prepared.exercise,prepared.exercise.mode==='exam',prepared);
 }
 function prepareHafizPeriod(chapter,period,passage){
  if(exerciseBusy()){say('reviewPlanBusy');return;}
  let prepared;
  try{prepared=beginHafizPeriodReplay(win.localStorage,{current:loadedReference(),chapter,period,passage});}catch{}
  if(!prepared?.exercise){render();say('coachChanged');return;}
  prepare(prepared.exercise,prepared.exercise.mode==='exam',prepared);
 }
 function render(){
  heading.textContent=tr('reviewPlanTitle');panel.dir=language()==='ar'?'rtl':'ltr';
  // Refreshes can follow a local save, language change or midnight. Retain the
  // focused control if it still exists; if its review task vanished, use the heading.
  if(!panel.open){refreshReminder();return;}
  const active=doc.activeElement;
  const focusKey=body.contains(active)?active.dataset.reviewFocus:null;
  body.replaceChildren();
  const add=(tag,value,parent=body)=>{const el=doc.createElement(tag);el.textContent=value;parent.append(el);return el;};
  const weekCopy=(key,params={})=>hafizWeekText(language(),key,params);
  const practiceCopy=(key,params={})=>hafizPracticeText(language(),key,params);
  const targetCopy=(key,params={})=>hafizTargetedText(language(),key,params);
  const journalCopy=(key,params={})=>hafizJournalText(language(),key,params);
  const historyCopy=(key,params={})=>hafizChapterHistoryText(language(),key,params);
  const dashboardCopy=(key,params={})=>hafizDashboardText(language(),key,params);
  const rangeNumber=new Intl.NumberFormat(language(),{useGrouping:false});
  const rangeList=new Intl.ListFormat(language(),{style:'short',type:'conjunction'});
  const rangesText=ranges=>rangeList.format(ranges.map(([a,b])=>a===b?rangeNumber.format(a):rangeNumber.format(a)+'–'+rangeNumber.format(b)));
  function addReferenceShortcut(parent){
   const button=add('button',dashboardCopy('showChecks'),parent);
   button.type='button';button.className='outline';button.dataset.hafizCheckShortcut='';
   button.onclick=()=>{
    const section=doc.getElementById('deen-hafiz-overview');
    const toggle=section?.querySelector('[data-review-focus="hafiz-overview-toggle"]');
    const filter=section?.querySelector('[data-review-focus="hafiz-filter"]');
    if(!filter||!toggle){render();say('coachChanged');return;}
    if(toggle.getAttribute('aria-expanded')!=='true')toggle.click();
    filter.value='verify';filter.dispatchEvent(new win.Event('change',{bubbles:true}));
    filter.focus({preventScroll:true});filter.scrollIntoView?.({block:'center'});
   };
  }
  function addChapterHistory(parent,chapter){
   const section=add('section','',parent);section.id='deen-hafiz-chapter-history';
   section.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
   const toggle=add('button',historyCopy('title',chapter.path),section);
   toggle.type='button';toggle.className='outline';toggle.dataset.reviewFocus='hafiz-history-toggle';
   const content=add('div','',section);content.id='deen-hafiz-chapter-history-content';content.hidden=!hafizHistoryOpen;
   toggle.setAttribute('aria-controls',content.id);toggle.setAttribute('aria-expanded',String(hafizHistoryOpen));
   toggle.onclick=()=>{hafizHistoryOpen=!hafizHistoryOpen;content.hidden=!hafizHistoryOpen;toggle.setAttribute('aria-expanded',String(hafizHistoryOpen));};
   add('p',historyCopy('milestones'),content);
   if(chapter.possiblyIncomplete)add('p',historyCopy('incomplete'),content);
   function activity(parent,period){
    const a=period.activity;
    add('p',historyCopy('summary',{...a,activeDays:period.activeDays}),parent);
    if(a.covered>a.successes||a.partial||a.unassessed||a.interrupted)
     add('small',journalCopy('outcomes',{...a,coveredOnly:a.covered-a.successes}),parent);
    if(a.flaggedAttempts)add('p',journalCopy('signals',a),parent);
   }
   const retained=add('div','',content);retained.dataset.hafizRetained='';
   if(chapter.retained.activity.attempts){
    add('h4',historyCopy('retained',{fromDay:chapter.retained.firstDay,toDay:chapter.retained.lastDay}),retained);
    activity(retained,chapter.retained);
   }else add('p',historyCopy('noRetained'),retained);
   const weeks=add('ul','',content);weeks.style.cssText='list-style:none;padding:0;margin:0';
   for(const week of chapter.weeks){
    const row=add('li','',weeks);row.dataset.hafizHistoryWeek=week.fromDay;
    row.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
    add('strong',historyCopy('week',week),row);
    if(week.activity.attempts){
     activity(row,week);
     const key=chapter.reference.surah+'-'+week.fromDay,expanded=hafizPeriodOpen===key;
     const view=add('button',historyCopy(expanded?'hidePassages':'showPassages',{count:week.passages.length}),row);
     view.type='button';view.className='outline';view.dataset.reviewFocus='hafiz-period-'+key;
     const passages=add('ul','',row);passages.id='deen-hafiz-period-'+key;passages.hidden=!expanded;
     passages.style.cssText='list-style:none;padding:0;margin:0';
     view.setAttribute('aria-expanded',String(expanded));view.setAttribute('aria-controls',passages.id);
     view.onclick=()=>{hafizPeriodOpen=expanded?null:key;render();};
     if(expanded)for(const passage of week.passages){
      const item=add('li','',passages);item.dataset.hafizPeriodPassage='';
      item.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
      add('strong',journalCopy(passage.cueAyah!=null?'continuation':passage.mode==='exam'?'exam':'memory',passage),item);
      add('p',journalCopy('passageSummary',{...passage,...passage.activity}),item);
      const a=passage.activity;
      if(a.covered>a.successes||a.partial||a.unassessed||a.interrupted)
       add('small',journalCopy('outcomes',{...a,coveredOnly:a.covered-a.successes}),item);
      const retry=add('button',journalCopy('replayAction'),item);retry.type='button';retry.className='outline';
      retry.disabled=exerciseBusy();retry.dataset.reviewFocus=['hafiz-period-replay',key,passage.from,passage.to,passage.mode,passage.cueAyah??'start'].join('-');
      retry.onclick=()=>prepareHafizPeriod(chapter,week,passage);
     }
    }else add('p',historyCopy('empty'),row);
   }
   add('small',historyCopy('limit'),content);
  }

  function addJournal(parent,journal){
   if(!journal)return;
   const box=add('section','',parent);box.id='noor-practice-journal';
   box.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
   add('h4',journalCopy('title',journal),box);
   add('p',journalCopy('summary',{...journal.activity,activeDays:journal.activeDays}),box);
   if(journal.possiblyIncomplete)add('p',journalCopy('incomplete'),box);
   const days=add('ul','',box);days.style.cssText='list-style:none;padding:0;margin:0';
   for(const day of journal.days){
    const row=add('li','',days),a=day.activity;
    row.dataset.noorJournalDay=day.day;row.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
    add('strong',journalCopy('day',day),row);
    add('p',journalCopy(a.attempts?'dailySummary':'emptyDay',a),row);
    if(a.covered>a.successes||a.partial||a.unassessed||a.interrupted)
     add('small',journalCopy('outcomes',{...a,coveredOnly:a.covered-a.successes}),row);
    if(a.flaggedAttempts)add('p',journalCopy('signals',a),row);
   }
   add('h4',journalCopy('repeatedTitle'),box);
   if(!journal.repeated.length)add('p',journalCopy('noRepeated'),box);
   else{
    const list=add('ul','',box);list.style.cssText='list-style:none;padding:0;margin:0';
    for(const passage of journal.repeated){
     const item=add('li','',list);item.dataset.noorJournalPassage='';
     item.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
     add('strong',journalCopy(passage.cueAyah!=null?'continuation':passage.mode==='exam'?'exam':'memory',passage),item);
     add('p',journalCopy('passageSummary',{...passage,...passage.activity}),item);
     const retry=add('button',journalCopy('replayAction'),item);
     retry.type='button';retry.className='outline';retry.disabled=exerciseBusy();
     retry.dataset.reviewFocus=['noor-journal-replay',passage.from,passage.to,passage.mode,passage.cueAyah??'start'].join('-');
     retry.onclick=()=>prepareJournal(journal,passage);
    }
   }
   add('small',journalCopy('limit'),box);
  }

  function addActivity(parent,activity){
   if(!activity)return;
   const box=add('div','',parent);box.dataset.practiceActivity='';
   box.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
   add('strong',practiceCopy('title'),box);
   add('p',practiceCopy('recorded',activity),box);
   add('p',practiceCopy('remaining',activity),box);
   add('small',practiceCopy('limit'),box).dataset.reviewHelp='';
  }
  function addRecentPractice(parent,week){
   if(!week.recent)return;
   const box=add('div','',parent);box.dataset.weekPractice='';
   box.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
   add('strong',weekCopy('recentTitle'),box);
   add('p',weekCopy('recentSummary',week.recent),box);
   add('p',practiceCopy('remaining',week.recent),box);
   const note=week.practiceLimit!==null?'pace':week.recent.possiblyIncomplete?'sampleIncomplete':
    week.recent.successDays<3?'sampleShort':null;
   if(note)add('p',weekCopy(note,{...week.recent,limit:week.practiceLimit}),box);
   add('small',practiceCopy('limit'),box).dataset.reviewHelp='';
  }
  add('p',tr('reviewPlanHelp')).dataset.reviewHelp='';
  let sessions=[];try{sessions=readHistory(win.localStorage);}catch{}
  const rows=reviewPlan(sessions,scope==='current'?{surah:loadedSurah()}:{}),exams=examProgress(sessions);

  // Preserve the existing passive checkpoint migration. The four guidance
  // views now share one validated snapshot after it, including the user choice.
  const currentReference=loadedReference();
  try{migrateHafizHistory(win.localStorage,{current:currentReference});}catch{}
  const plans=getPracticePlans();
  const part=(bundle,key)=>bundle?.unavailable?bundle:bundle?.[key]??null;
  const weekly=part(plans,'weekly'),globalPlan=part(plans,'global'),noorAdvice=part(plans,'noor');
  const getTraining=()=>part(getPracticePlans(),'daily');
  const getGlobalTraining=()=>part(getPracticePlans(),'global');
  const getNoor=()=>part(getPracticePlans(),'noor');
  const timeCopy=(key,params={})=>hafizSessionText(language(),key,params);
  function addReason(parent,task){
   if(!task?.explanation)return;
   const note=add('small',hafizExplanationText(language(),task.explanation),parent);
   note.dataset.taskReason='';note.style.display='block';
  }
  function addPace(parent,pace,deferred=0){
   if(!pace)return;
   const box=add('div','',parent);box.dataset.dailyPace='';
   add('p',timeCopy(pace.enabled?'active':'override',pace),box);
   if(deferred)add('small',timeCopy('paceDeferred',{count:deferred}),box);
  }
  const training=add('div','');training.id='deen-daily-training';
  training.style.cssText='border:1px solid #b89a56;border-radius:12px;padding:12px;margin:8px 0';
  add('h3',tr('trainingTitle'),training);
  add('p',tr('trainingHelp'),training).dataset.reviewHelp='';
  const durationLabel=add('label',timeCopy('duration'),training);
  durationLabel.htmlFor='deen-hafiz-duration';
  const duration=doc.createElement('select');duration.id='deen-hafiz-duration';
  duration.dataset.reviewFocus='hafiz-duration';
  for(const minutes of HAFIZ_SESSION_MINUTES){
   const option=doc.createElement('option');option.value=String(minutes);option.textContent=timeCopy('minutes',{minutes});duration.append(option);
  }
  duration.value=String(sessionMinutes);training.append(duration);
  duration.addEventListener('change',()=>{
   const minutes=Number(duration.value);
   if(!HAFIZ_SESSION_MINUTES.includes(minutes))return;
   sessionMinutes=minutes;render();
  });
  if(plans?.pace){
   const label=add('label',timeCopy('choice'),training);
   const select=doc.createElement('select');select.id='deen-hafiz-pace';select.dataset.reviewFocus='hafiz-pace';label.htmlFor=select.id;
   for(const key of ['adaptive','full']){
    const option=doc.createElement('option');option.value=key;option.textContent=timeCopy(key);select.append(option);
   }
   select.value=adaptivePace?'adaptive':'full';training.append(select);
   select.addEventListener('change',()=>{
    if(!['adaptive','full'].includes(select.value))return;
    adaptivePace=select.value==='adaptive';render();
   });
  }
  const trainingPlan=part(plans,'daily');
  if(trainingPlan?.unavailable)add('p',guidanceUnavailable(language()),training);
  else if(trainingPlan){
   add('p',tr('dailyVerseGoalCount',trainingPlan),training);
   addActivity(training,trainingPlan.activity);
   addPace(training,trainingPlan.pace,trainingPlan.paceDeferred);
   add('p',timeCopy('intro'),training).dataset.reviewHelp='';
   const summary=add('p',timeCopy('summary',{used:trainingPlan.estimatedMinutes,budget:trainingPlan.budgetMinutes}),training);
   summary.id='deen-hafiz-duration-summary';
   if(!trainingPlan.tasks.length){
    if(trainingPlan.deferred)add('p',timeCopy('blocked',{minutes:trainingPlan.nextEstimatedMinutes}),training);
    else add('p',tr('trainingEmpty'),training);
   }
   for(const task of trainingPlan.tasks){
    const item=add('div','',training);item.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
    add('p',tr('training_'+task.kind,task),item);
    addReason(item,task);
    add('small',timeCopy('task',{minutes:task.estimatedMinutes}),item).style.display='block';
    if(task.lastAttempt)add('small',practiceCopy(task.lastAttempt.outcome),item).style.display='block';
    const button=add('button',tr('trainingPrepare',task),item);
    button.type='button';button.className='outline';button.dataset.reviewFocus='training-'+task.kind+'-'+task.ayah;
    button.addEventListener('click',()=>{
     if(exerciseBusy()){say('reviewPlanBusy');return;}
     const fresh=getTraining();
     const current=fresh?.tasks?.find(r=>JSON.stringify(r)===JSON.stringify(task));
     if(!current||fresh.day!==trainingPlan.day||fresh.budgetMinutes!==trainingPlan.budgetMinutes||JSON.stringify(fresh.pace)!==JSON.stringify(trainingPlan.pace)){render();say('coachChanged');return;}
     prepare(current,current.mode==='exam');
    });
   }
   if(trainingPlan.tasks.length&&trainingPlan.deferred)add('p',timeCopy('deferred',{count:trainingPlan.deferred,minutes:trainingPlan.nextEstimatedMinutes}),training);
  }else add('p',tr('trainingUnavailable'),training);

  const globalTraining=add('div','');globalTraining.id='deen-global-training';
  globalTraining.style.cssText='border:1px solid #b89a56;border-radius:12px;padding:12px;margin:8px 0';
  add('h3',tr('globalTrainingTitle'),globalTraining);
  add('p',tr('globalTrainingHelp'),globalTraining).dataset.reviewHelp='';
  const reminderSettings=add('div','',globalTraining);reminderSettings.id='deen-training-reminder-settings';
  reminderSettings.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
  add('h3',tr('reminderTitle'),reminderSettings);
  add('p',tr('reminderHelp'),reminderSettings);
  let settings={enabled:false,time:'19:00',dismissedDay:null};
  try{settings=readTrainingReminder(win.localStorage);}catch{}
  const reminderLabel=add('label',tr('reminderEnable'),reminderSettings);
  const reminderToggle=doc.createElement('input');reminderToggle.type='checkbox';reminderToggle.id='deen-reminder-enable';reminderToggle.checked=settings.enabled;
  reminderToggle.dataset.reviewFocus='reminder-enable';reminderLabel.htmlFor=reminderToggle.id;reminderLabel.prepend(reminderToggle);
  const timeLabel=add('label',tr('reminderTime'),reminderSettings);
  const timeInput=doc.createElement('input');timeInput.type='time';timeInput.id='deen-reminder-time';timeInput.value=settings.time;timeInput.dataset.reviewFocus='reminder-time';
  timeLabel.htmlFor=timeInput.id;reminderSettings.append(timeInput);
  const saveSettings=()=>{
   let saved=false;try{saved=saveTrainingReminder(win.localStorage,{...readTrainingReminder(win.localStorage),enabled:reminderToggle.checked,time:timeInput.value});}catch{}
   if(saved){say('reminderSaved');refreshReminder();}
   else{say('saveFailed');render();}
  };
  reminderToggle.addEventListener('change',saveSettings);timeInput.addEventListener('change',saveSettings);
  if(nativeBridge){
   const section=add('div','',reminderSettings);section.id='deen-native-training-settings';
   add('h3',tr('nativeReminderTitle'),section);
   add('p',tr('nativeReminderHelp'),section);
   const p=nativeState?.plan;
   const enabled=doc.createElement('input');enabled.type='checkbox';enabled.id='deen-native-reminder-enable';enabled.checked=p?.enabled===true;enabled.disabled=!p||nativePending;
   const label=add('label',tr('nativeReminderEnable'),section);label.htmlFor=enabled.id;label.prepend(enabled);
   const time=doc.createElement('input');time.type='time';time.id='deen-native-reminder-time';time.value=p?.time??'19:00';time.disabled=!p||nativePending;
   const timeLabel=add('label',tr('reminderTime'),section);timeLabel.htmlFor=time.id;section.append(time);
   const save=add('button',tr('nativeReminderSave'),section);save.type='button';save.className='outline';save.disabled=!p||nativePending;
   save.addEventListener('click',()=>{
    if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time.value)){say('saveFailed');return;}
    nativeSend('save',{enabled:enabled.checked,time:time.value,language:language()});save.disabled=nativePending;
   });
   if(nativeState)add('p',tr(!p.enabled?'nativeReminderOff':!nativeState.allowed?'nativeReminderBlocked':nativeState.scheduled?'nativeReminderScheduled':'nativeReminderUnavailable'),section);
   const refresh=add('button',tr('nativeReminderRefresh'),section);refresh.type='button';refresh.className='outline';refresh.disabled=nativePending;
   refresh.addEventListener('click',()=>nativeSend('get'));
  }

  const names=new Map(Array.from(doc.getElementById('practice-surah')?.options??[],o=>[Number(o.value),o.textContent]));
  const openTrainingSurah=surah=>{
   const sel=doc.getElementById('practice-surah');
   if(exerciseBusy()||!sel||sel.disabled){say('reviewPlanBusy');return;}
   if(!Array.from(sel.options).some(o=>Number(o.value)===surah)){say('reviewPlanSelect',{surah});return;}
   if(Number(sel.value)!==surah){sel.value=String(surah);sel.dispatchEvent(new win.Event('change',{bubbles:true}));}
   say('globalTrainingOpened',{surah});
  };
  // The calendar and overview use the same validated, explicit action.
  // Never start capture here. Loading another surah requires a second click.
  function addDueReviewAction(parent,candidate,focus,waiting,reader=readHafizDashboardDueAction){
   const selected=candidate.surah===loadedSurah();
   const action=add('button',dashboardCopy(waiting?'waitDue':selected?'prepareDue':'openDue',candidate),parent);
   action.type='button';action.className='outline';action.disabled=waiting||exerciseBusy();
   action.dataset.reviewFocus=focus;
   action.onclick=()=>{
    if(exerciseBusy()){say('reviewPlanBusy');return;}
    let fresh;
    try{fresh=reader(win.localStorage,{current:loadedReference(),candidate});}catch{}
    if(fresh?.kind==='open'){openTrainingSurah(fresh.surah);return;}
    if(fresh?.kind==='prepare'){prepare(fresh);return;}
    render();say(fresh?.kind==='wait'?'globalTrainingOpened':'coachChanged',candidate);
   };
   return action;
  }
  if(globalPlan?.unavailable)add('p',guidanceUnavailable(language()),globalTraining);
  else if(globalPlan){
   add('p',tr('globalTrainingReferences',{count:globalPlan.referenceChapters}),globalTraining);
   addPace(globalTraining,globalPlan.pace,globalPlan.paceDeferred);
   if(!globalPlan.tasks.length)add('p',tr('trainingEmpty'),globalTraining);
   for(const task of globalPlan.tasks){
    const item=add('div','',globalTraining);item.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
    add('p',names.get(task.surah)||tr('hafizSurahNumber',task),item);
    add('p',tr('training_'+task.kind,task),item);
    addReason(item,task);
    const button=add('button',tr(task.surah===loadedSurah()?'trainingPrepare':'globalTrainingOpen',task),item);
    button.type='button';button.className='outline';button.dataset.reviewFocus='global-training-'+task.surah+'-'+task.kind+'-'+task.ayah;
    button.addEventListener('click',()=>{
     if(exerciseBusy()){say('reviewPlanBusy');return;}
     const fresh=getGlobalTraining();
     const current=fresh?.tasks?.find(r=>JSON.stringify(r)===JSON.stringify(task));
     if(!current||fresh.day!==globalPlan.day){render();say('coachChanged');return;}
     if(current.surah!==loadedSurah()){openTrainingSurah(current.surah);return;}
     const live=dailySuggestion();
     if(!live.counts.length||live.counts.some(n=>!Number.isInteger(n)||n<1)){say('reviewPlanSelect',current);return;}
     prepare(current,current.mode==='exam');
    });
   }
   if(globalPlan.pending.length){
    add('p',tr('globalTrainingPending',{count:globalPlan.pending.length}),globalTraining);
    add('p',hafizExplanationText(language(),{kind:'pending'}),globalTraining);
    for(const surah of globalPlan.pending.slice(0,5)){
     const button=add('button',names.get(surah)||tr('hafizSurahNumber',{surah}),globalTraining);
     button.type='button';button.className='outline';button.dataset.reviewFocus='global-pending-'+surah;
     button.addEventListener('click',()=>{
      if(!getGlobalTraining()?.pending?.includes(surah)){render();say('coachChanged');return;}
      openTrainingSurah(surah);
     });
    }
   }
  }else add('p',tr('trainingUnavailable'),globalTraining);
  const coach=add('div','');coach.id='deen-recitation-coach';
  coach.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
  add('h3',tr('coachTitle'),coach);
  add('p',tr('coachHelp'),coach).dataset.reviewHelp='';
  const getCoach=()=>{
   const {surah,counts}=dailySuggestion();
   try{return readPersonalCoach(win.localStorage,{surah,counts});}catch{return {unavailable:true};}
  };
  const advice=getCoach();
  if(advice?.unavailable)add('p',guidanceUnavailable(language()),coach);
  else if(!advice)add('p',tr('coachEmpty'),coach);
  else{
   add('p',tr('coachTarget',advice),coach);
   add('p',tr('coach_'+advice.errorClass),coach);
   const practice=add('button',tr('coachPrepare'),coach);practice.type='button';practice.className='outline';practice.dataset.reviewFocus='coach-prepare';
   practice.addEventListener('click',()=>{
    if(exerciseBusy()){say('reviewPlanBusy');return;}
    const current=getCoach();
    if(!current||current.surah!==advice.surah||current.ayah!==advice.ayah||current.errorClass!==advice.errorClass){
     render();say('coachChanged');return;
    }
    prepare(current);
   });
  }


  const noor=add('div','',coach);noor.id='deen-noor-coach';
  noor.style.cssText='border:1px solid #b89a56;border-radius:12px;padding:12px;margin:12px 0';
  add('h3',tr('noorCoachTitle'),noor);add('p',tr('noorCoachHelp'),noor).dataset.reviewHelp='';
  // A factual reminder beside the coach: reading never counts as memorization.
  const khatm=add('div','',noor);khatm.id='noor-khatm-today';
  khatm.style.cssText='order:3;border-top:1px solid #b89a56;margin-top:12px;padding-top:8px';renderKhatm();
  // Typed questions are routed locally to authored answers only. No chat or network.
  const questions=add('div','',noor);questions.id='noor-questions';
  const ask=add('p',tr('noorQuestion'),questions);ask.id='noor-question-label';
  const typedQuestionLabel=add('label',tr('noorTypedLabel'),questions);typedQuestionLabel.htmlFor='noor-typed-question';
  const typedQuestionInput=doc.createElement('input');typedQuestionInput.id='noor-typed-question';typedQuestionInput.type='text';
  typedQuestionInput.maxLength=NOOR_QUESTION_MAX;typedQuestionInput.autocomplete='off';typedQuestionInput.spellcheck=false;typedQuestionInput.dir='auto';
  typedQuestionInput.style.cssText='display:block;width:100%;max-width:100%;min-width:0;box-sizing:border-box;margin:6px 0';
  typedQuestionInput.dataset.reviewFocus='noor-typed-question';questions.append(typedQuestionInput);
  const typedQuestionHelp=add('p',tr('noorTypedHelp'),questions);typedQuestionHelp.id='noor-typed-help';
  typedQuestionInput.setAttribute('aria-describedby',typedQuestionHelp.id);
  const typedQuestionSearch=add('button',tr('noorTypedSearch'),questions);typedQuestionSearch.type='button';typedQuestionSearch.className='outline';
  typedQuestionSearch.dataset.reviewFocus='noor-typed-search';
  const typedQuestionSuggestion=add('div','',questions);typedQuestionSuggestion.id='noor-typed-suggestion';
  // Keep the panel's general status unique; announce suggestions separately.
  const typedQuestionStatus=add('p','',typedQuestionSuggestion);typedQuestionStatus.setAttribute('aria-live','polite');
  typedQuestionStatus.setAttribute('aria-atomic','true');
  const typedQuestionConfirm=add('button',tr('noorTypedConfirm'),typedQuestionSuggestion);typedQuestionConfirm.type='button';typedQuestionConfirm.className='outline';typedQuestionConfirm.hidden=true;typedQuestionConfirm.disabled=true;
  let typedQuestionTopic=null;
  function clearTypedQuestion(){typedQuestionTopic=null;typedQuestionStatus.textContent='';typedQuestionConfirm.hidden=true;typedQuestionConfirm.disabled=true;}
  function proposeTypedQuestion(){
   const value=typedQuestionInput.value;typedQuestionInput.value='';clearTypedQuestion();
   topic=null;showAnswer();
   if(exerciseBusy()){typedQuestionStatus.textContent=tr('reviewPlanBusy');return;}
   const suggestion=suggestNoorReviewQuestion(value);
   typedQuestionTopic=suggestion?.topic??null;
   typedQuestionStatus.textContent=typedQuestionTopic?tr(suggestion.match==='typo'?'noorTypedApproximate':'noorTypedMatch',{topic:tr(typedQuestionTopic)}):tr('noorTypedUnknown');
   typedQuestionConfirm.hidden=!typedQuestionTopic;typedQuestionConfirm.disabled=!typedQuestionTopic;
  }
  const micHelp=noorMicHelp(language());
  const micExample=add('button',micHelp.example,questions);micExample.id='noor-mic-example';micExample.type='button';micExample.className='outline';
  micExample.dataset.reviewFocus='noor-mic-example';micExample.style.cssText='max-width:100%;white-space:normal';
  micExample.setAttribute('aria-label',micHelp.label+' : '+micHelp.example);micExample.setAttribute('aria-controls',typedQuestionSuggestion.id);
  micExample.onclick=()=>{typedQuestionInput.value=micHelp.example;proposeTypedQuestion();if(!typedQuestionConfirm.hidden)typedQuestionConfirm.focus({preventScroll:true});};
  wireNoorQuestionInput(typedQuestionInput,typedQuestionSearch,proposeTypedQuestion,clearTypedQuestion);
  typedQuestionConfirm.addEventListener('click',()=>{
   if(!typedQuestionTopic||exerciseBusy()){clearTypedQuestion();say('reviewPlanBusy');return;}
   topic=typedQuestionTopic;clearTypedQuestion();showAnswer();
   Array.from(choices.children).find(b=>b.dataset.topic===topic)?.focus({preventScroll:true});
  });
  const choices=add('div','',questions);choices.setAttribute('role','group');choices.setAttribute('aria-labelledby',ask.id);
  const answer=add('div','',questions);answer.id='noor-answer';answer.setAttribute('aria-live','polite');
  function showAnswer(initialWeek){
   answer.replaceChildren();
   for(const b of choices.children)b.setAttribute('aria-pressed',String(b.dataset.topic===topic));
   if(!topic)return;
   if(exerciseBusy()){add('p',tr('reviewPlanBusy'),answer);return;}
   if(topic==='askTajwid'){
    add('p',tr('ghunnah'),answer);
    for(const [key,example,ref] of [['ghunnahN','ٱلنَّاسِ','114:1'],['ghunnahM','عَمَّ','78:1']]){
     const arabic=add('p',example,answer);arabic.dir='rtl';arabic.lang='ar';arabic.className='noor-example';
     add('p',tr(key),answer);
     const read=add('button',tr('lessonVerse',{ref}),answer);
     read.type='button';read.className='outline';read.dataset.reviewFocus='verse-example-'+ref;
     read.onclick=()=>{
      if(exerciseBusy()){say('reviewPlanBusy');return;}
      const form=doc.getElementById('quran-reference-search'),input=form?.querySelector('input'),submit=form?.querySelector('button[type=submit]');
      if(!input||!submit||submit.disabled){add('p',tr('trainingUnavailable'),answer);return;}
      doc.querySelector('[data-tab="quran"]')?.click();
      const tools=doc.getElementById('quran-tools');if(tools)tools.open=true;
      input.value=ref;form.requestSubmit(submit);
     };
    }
    add('p',tr('ghunnahNote'),answer);
    const source=add('small','تحفة الأطفال · حكم النون والميم المشددتين',answer);source.lang='ar';source.dir='rtl';
    return;
   }
   if(topic==='askWeek'){
    const week=initialWeek===undefined?getWeeklyProgram():initialWeek;
    if(!week||week.unavailable){add('p',spacedUnavailable(language()),answer);return;}
    add('p',tr('noorWeekSummary',week),answer);add('p',tr('noorWeekScope'),answer);
    if(week.pending){add('p',spacedPendingText(language(),week.pending),answer);addReferenceShortcut(answer);}
    add('p',weekCopy('goal',week),answer);
    addRecentPractice(answer,week);
    if(week.canEstimate){
     const slots=week.days[0].newSlots;
     add('p',weekCopy(slots?'today':'todayZero',{count:slots}),answer);
     add('p',weekCopy('intro'),answer);
    }else add('p',weekCopy('incomplete'),answer);
    if(week.next){
     const fmt=new Intl.DateTimeFormat(language(),{weekday:'short',day:'numeric',month:'short'});
     add('p',tr('noorWeekNext',{...week.next,date:fmt.format(week.next.date)}),answer);
    }
    const due=week.firstDue;
    if(!due)return;
    add('p',tr('noorWeekFirst',due),answer);
    addReason(answer,{explanation:{kind:'reviewDate',dueDay:week.days[0].first?.dueDay}});
    const renderedReference=loadedReference();
    const go=add('button',tr(due.surah===loadedSurah()?'noorWeekPrepare':'noorOpenSurah',due),answer);
    go.type='button';go.className='outline';go.dataset.reviewFocus='noor-week-prepare';
    go.onclick=()=>{
     if(exerciseBusy()){say('reviewPlanBusy');return;}
     const fresh=getWeeklyProgram();
     if(!fresh?.firstDue||fresh.day!==week.day||JSON.stringify(fresh.firstDue)!==JSON.stringify(due)||fresh.days[0]?.first?.dueDay!==week.days[0]?.first?.dueDay||fresh.days[0]?.first?.level!==week.days[0]?.first?.level){render();say('coachChanged');return;}
     if(due.surah!==loadedSurah()){openTrainingSurah(due.surah);return;}
     if(JSON.stringify(loadedReference())!==JSON.stringify(renderedReference)||!sameScheduledVerse(getSpacedSchedule(),fresh.days[0].first,fresh.day)){render();say('coachChanged');return;}
     prepare(fresh.firstDue);
    };
    return;
   }
   if(topic==='askGlobal'){
    const plan=initialWeek===undefined?getGlobalTraining():globalPlan;
    if(!plan||plan.unavailable){add('p',plan?.unavailable?guidanceUnavailable(language()):tr('trainingUnavailable'),answer);return;}
    add('p',tr('globalTrainingReferences',{count:plan.referenceChapters}),answer);
    addPace(answer,plan.pace,plan.paceDeferred);
    if(plan.pending.length){
     add('p',tr('globalTrainingPending',{count:plan.pending.length}),answer);
     add('p',hafizExplanationText(language(),{kind:'pending'}),answer);
    }
    const task=plan.tasks[0];
    if(!task){add('p',tr('noorGlobalEmpty'),answer);return;}
    add('p',tr('noorGlobalPriority',task),answer);add('p',tr('training_'+task.kind,task),answer);
    addReason(answer,task);
    if(task.surah!==loadedSurah())add('p',tr('noorOpenSurahHelp'),answer);
    const go=add('button',tr(task.surah===loadedSurah()?'noorGlobalPrepare':'noorOpenSurah',task),answer);
    go.type='button';go.className='outline';go.dataset.reviewFocus='noor-global-prepare';
    go.onclick=()=>{
     if(exerciseBusy()){say('reviewPlanBusy');return;}
     const fresh=getGlobalTraining();
     const current=fresh?.tasks?.[0];
     if(!fresh||fresh.unavailable||fresh.day!==plan.day||!current||JSON.stringify(current)!==JSON.stringify(task)){render();say('coachChanged');return;}
     if(current.surah!==loadedSurah()){openTrainingSurah(current.surah);return;}
     prepare(current,current.mode==='exam');
    };
    return;
   }
   if(topic==='askSound'){
    // Troubleshooting remains available even when history/storage is absent.
    let latest;try{latest=trackingProgress(readHistory(win.localStorage),{surah:loadedSurah()})?.latest;}catch{}
    add('p',tr(latest?'trackingLatest':'trackingLatestUnknown',latest||{}),answer);
    add('p',tr('noorMicTip'),answer);
    const help=noorMicHelp(language()),steps=add('ol','',answer);steps.id='noor-mic-steps';
    for(const step of help.steps)add('li',step,steps);
    const limit=add('p',help.limit,answer);limit.id='noor-mic-limit';return;
   }
   const advice=initialWeek===undefined?getNoor():noorAdvice,task=advice?.task;
   if(advice?.unavailable){add('p',guidanceUnavailable(language()),answer);return;}
   if(topic==='askProgress'||topic==='askDifficulty'){
    if(!advice){add('p',tr('trainingUnavailable'),answer);return;}
    add('p',tr('noorPersonalAttempts',{count:advice.assessed}),answer);
    if(topic==='askProgress'){
     addActivity(answer,advice.activity);
     add('p',tr('noorProgressWeek',advice.week),answer);
     add('p',tr('noorProgressSuccesses',advice.week),answer);
     if(advice.trend){
      const trend=advice.trend;
      add('p',tr('noorTrend',{...trend,change:Math.abs(trend.delta)}),answer);
      add('p',tr(trend.delta>0?'noorTrendUp':trend.delta<0?'noorTrendDown':'noorTrendStable'),answer);
     }else add('p',tr('noorTrendEmpty'),answer);
     add('p',tr('noorProgressLimit'),answer);
     const retake=advice.retake;
     if(retake){
      add('p',tr(retake.cueAyah!=null?'noorRetakeContinuation':retake.mode==='exam'?'noorRetakeExam':'noorRetakeMemory',retake),answer);
      const retry=add('button',tr('noorRetakePrepare'),answer);
      retry.type='button';retry.className='outline';retry.dataset.reviewFocus='noor-progress-retake';
      retry.addEventListener('click',()=>{
       if(exerciseBusy()){say('reviewPlanBusy');return;}
       const fresh=getNoor()?.retake;
       if(!fresh||JSON.stringify(fresh)!==JSON.stringify(retake)){render();say('coachChanged');return;}
       prepare(fresh,fresh.mode==='exam');
      });
     }else if(advice.assessed)add('p',tr('noorRetakeUnavailable'),answer);
     addJournal(answer,advice.journal);
     return;
    }
    const difficulty=advice.difficulty;
    if(!difficulty){
     add('p',tr(advice.assessed?'coachEmpty':'noorDifficultyNoData'),answer);return;
    }
    for(const [index,entry] of advice.priorities.entries()){
     const item=add('div','',answer),row=entry.difficulty;
     item.dataset.noorVerse=String(row.ayah);
     if(index)item.style.cssText='border-top:1px solid #b89a56;margin-top:12px;padding-top:8px';
     add('p',tr('coachTarget',row),item);
     const full=verseOnly(row.errorClass);
     const label=full?'noorShowVerse':'noorShowContext';
     const note=row.errorClass==='added_word'?'noorAddedAnchor':'noorSkippedAnchor';
     add('p',full?tr(note):tr(row.errorClass)+' · '+tr('noorFlagPosition',entry),item);
     add('p',tr('coach_'+row.errorClass),item);
     add('p',targetCopy(full?'verse':'word',entry),item);
     const previewButton=add('button',tr(label),item);previewButton.dataset.previewLabel=label;
     previewButton.type='button';previewButton.className='outline';previewButton.dataset.reviewFocus='noor-context-'+row.ayah;
     const preview=add('div','',item);preview.id='noor-context-'+row.ayah;preview.dataset.noorContext='';preview.hidden=true;
     previewButton.setAttribute('aria-controls',preview.id);previewButton.setAttribute('aria-expanded','false');
     previewButton.onclick=()=>{
      if(exerciseBusy()){closeNoorContexts();say('reviewPlanBusy');return;}
      if(!preview.hidden){closeNoorContexts();return;}
      const fresh=getNoor()?.priorities?.[index];
      if(!fresh||JSON.stringify(fresh)!==JSON.stringify(entry)){render();say('coachChanged');return;}
      closeNoorContexts();
      const excerpt=loadedWordContext(fresh);
      if(!excerpt){say('noorContextUnavailable');return;}
      if(!full)add('p',tr('noorContextRange',excerpt),preview);
      const arabic=add('p','',preview);arabic.dir='rtl';arabic.lang='ar';arabic.className='noor-example';
      arabic.style.cssText='font-size:1.55rem;line-height:2.1;white-space:pre-wrap;overflow-wrap:anywhere';
      if(full)arabic.textContent=excerpt.verse;
      else{
       arabic.append(doc.createTextNode(excerpt.before));
       const mark=add('mark',excerpt.focus,arabic);mark.style.cssText='background:#e8c86d;color:#202818;border-radius:4px';
       arabic.append(doc.createTextNode(excerpt.after));
      }
      preview.hidden=false;previewButton.setAttribute('aria-expanded','true');previewButton.textContent=tr(full?'noorHideVerse':'noorHideContext');
     };
     const retry=add('button',tr(index?'noorRetryVerse':'noorDifficultyPrepare',row),item);
     retry.type='button';retry.className='outline';retry.dataset.reviewFocus='noor-difficulty-'+row.ayah;
     retry.addEventListener('click',()=>{
      if(exerciseBusy()){say('reviewPlanBusy');return;}
      const fresh=getNoor()?.priorities?.[index];
      if(!fresh||JSON.stringify(fresh)!==JSON.stringify(entry)){render();say('coachChanged');return;}
      prepareTarget(fresh,'verse');
     });
     const continuation=noorContinuationExercise(entry,dailySuggestion().counts);
     if(continuation){
      add('p',targetCopy('transition',continuation),item);
      const join=add('button',tr('noorPracticeJoin',continuation),item);
      join.type='button';join.className='outline';join.dataset.reviewFocus='noor-join-'+row.ayah;
      join.onclick=()=>{
       if(exerciseBusy()){say('reviewPlanBusy');return;}
       const fresh=getNoor()?.priorities?.[index];
       const current=noorContinuationExercise(fresh,dailySuggestion().counts);
       if(!fresh||JSON.stringify(fresh)!==JSON.stringify(entry)||JSON.stringify(current)!==JSON.stringify(continuation)){
        render();say('coachChanged');return;
       }
       prepareTarget(fresh,'transition');
      };
     }
    }
    add('p',tr('noorProgressLimit'),answer);
    return;
   }
   if(topic==='askPlan'){
    if(advice?.goal)add('p',tr('dailyVerseGoalCount',advice.goal),answer);
    addActivity(answer,advice?.activity);
    addPace(answer,advice?.pace);
    add('p',tr(task?'noorReason_'+task.kind:advice?'noorNoTask':'trainingUnavailable',task||{}),answer);
    addReason(answer,task);
   }else if(!task)add('p',tr(advice?'noorNoTask':'trainingUnavailable'),answer);
   else{
    const method=task.errorClass?'coach_'+task.errorClass:task.kind==='transition'?'noorJoinStep':
      task.mode==='exam'?'noorExamStep':task.kind==='due'?'noorRecallStep':'noorMemoryStep';
    add('p',tr(method,task),answer);
   }
  }
  for(const key of NOOR_QUESTION_TOPICS){
   const b=add('button',tr(key),choices);b.type='button';b.className='outline';
   b.dataset.topic=key;b.dataset.reviewFocus=key;b.setAttribute('aria-controls',answer.id);
   b.onclick=()=>{typedQuestionInput.value='';clearTypedQuestion();topic=topic===key?null:key;showAnswer();};
  }
  showAnswer(weekly);
  if(targetedPractice){
   const prepared=targetedPractice;
   let followup;
   try{followup=readTargetedPracticeFollowup(win.localStorage,prepared,{current:loadedReference()});}catch{followup={unavailable:true};}
   if(followup){
    const exercise=prepared.exercise,box=add('div','',noor);box.id='noor-targeted-followup';
    box.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
    const journalReplay=prepared.source==='journal';
    if(journalReplay){
     box.dataset.journalReplay='';
     add('h4',prepared.historicalDay?dashboardCopy('historyReplayTitle'):prepared.period?historyCopy('periodReplayTitle'):journalCopy('replayTitle'),box);
     add('p',journalCopy(exercise.cueAyah!=null?'continuation':exercise.mode==='exam'?'exam':'memory',
      {...exercise,from:exercise.ayah,to:exercise.endAyah}),box);
     if(followup.baseline){
      const prior=followup.baseline,baseline=add('div','',box);baseline.dataset.journalBaseline='';
      add('p',prepared.historicalDay?dashboardCopy('historyReplayBefore',{day:prepared.historicalDay,...prior}):prepared.period?historyCopy('periodReplayBefore',{...prepared.period,...prior}):journalCopy('replayBefore',prior),baseline);
      if(prior.covered>prior.successes||prior.partial||prior.unassessed||prior.interrupted)
       add('small',journalCopy('outcomes',{...prior,coveredOnly:prior.covered-prior.successes}),baseline);
      if(prior.flaggedAttempts)add('p',journalCopy('signals',prior),baseline);
     }
    }else{
     add('h4',targetCopy('title'),box);
     add('p',targetCopy(exercise.kind==='transition'?'join':'passage',exercise),box);
    }
    const result=add('p',followup.unavailable?guidanceUnavailable(language()):targetCopy(followup.outcome),box);
    result.dataset.targetedOutcome=followup.outcome??'unavailable';
    if(!followup.unavailable){
     const warning=add('p','',box);warning.dataset.targetedSettings='';warning.setAttribute('role','status');warning.hidden=true;
     syncTargetedSettings();
    }
    if(exercise.kind==='word')add('p',targetCopy('targetWord',exercise),box);
    if(followup.activity){
     const activity=followup.activity;
     const comparison=add('div','',box);comparison.dataset.targetedComparison='';
     add('p',targetCopy('comparison',activity),comparison);
     add('p',targetCopy('breakdown',{...activity,coveredOnly:activity.covered-activity.successes}),comparison);
     if(followup.sameSignal)add('p',targetCopy('sameSignal',followup),comparison);
     if(journalReplay&&activity.flaggedAttempts)add('p',journalCopy('signals',activity),comparison);
     const advice=add('p',targetCopy(followup.advice),comparison);advice.dataset.targetedAdvice=followup.advice;
    }
    if(!followup.unavailable&&(followup.outcome==='waiting'||followup.activity)){
     const retry=add('button',targetCopy('repeatAction'),box);
     retry.type='button';retry.className='outline';retry.dataset.reviewFocus='noor-targeted-repeat';retry.disabled=exerciseBusy();
     retry.onclick=()=>{
      if(exerciseBusy()){say('reviewPlanBusy');return;}
      // Repeat the user's explicit preparation, not a stale recommendation.
      // Re-read the same reference and history; preserve the comparison
      // window only if the existing exercise is still available.
      let fresh;
      try{if(targetedPractice===prepared)fresh=readTargetedPracticeRepeat(win.localStorage,prepared,{current:loadedReference()});}catch{}
      if(!fresh){render();say('coachChanged');return;}
      prepare(fresh,fresh.mode==='exam',prepared);
     };
    }
    add('small',journalReplay?journalCopy('replayLimit'):targetCopy('limit'),box);
   }
  }
  if(noorAdvice?.unavailable)add('p',guidanceUnavailable(language()),noor);
  else if(!noorAdvice)add('p',tr('trainingUnavailable'),noor);
  else{
   if(noorAdvice.trend){
    const trend=noorAdvice.trend;
    add('p',tr('noorTrend',{...trend,change:Math.abs(trend.delta)}),noor);
    add('p',tr(trend.delta>0?'noorTrendUp':trend.delta<0?'noorTrendDown':'noorTrendStable'),noor);
   }else add('p',tr('noorTrendEmpty'),noor);
   if(noorAdvice.assessment){
    const rating=noorAdvice.assessment;
    const assessment=add('div','',noor);assessment.id='deen-noor-assessment';
    add('h4',tr('selfTitle'),assessment);add('p',tr('selfHelp',{ayah:rating.ayah}),assessment);
    const label=add('label',tr('selfLabel'),assessment);label.htmlFor='deen-self-assessment';
    const select=doc.createElement('select');select.id='deen-self-assessment';select.dataset.reviewFocus='noor-self-rating';
    for(const value of ['',...SELF_ASSESSMENTS]){
     const option=doc.createElement('option');option.value=value;option.textContent=tr(value?'self_'+value:'self_none');select.append(option);
    }
    select.value=rating.value??'';assessment.append(select);
    const save=add('button',tr('selfSave'),assessment);save.type='button';save.className='outline';save.dataset.reviewFocus='noor-self-save';
    save.addEventListener('click',()=>{
     if(exerciseBusy()){say('reviewPlanBusy');return;}
     const fresh=getNoor()?.assessment;
     if(!fresh||fresh.id!==rating.id||fresh.endedAt!==rating.endedAt){render();say('coachChanged');return;}
     if(!setSelfAssessment(win.localStorage,{id:rating.id,endedAt:rating.endedAt,surah:noorAdvice.surah},select.value||null)){say('saveFailed');return;}
     say('selfSaved');render();
    });
   }
   addPace(noor,noorAdvice.pace);
   if(noorAdvice.task){
    const task=noorAdvice.task;
    add('p',tr('noorReason_'+task.kind,task),noor);
    addReason(noor,task);
    if(task.errorClass)add('p',tr('coach_'+task.errorClass),noor);
    const button=add('button',tr('noorPrepare'),noor);button.type='button';button.className='outline';button.dataset.reviewFocus='noor-prepare';
    button.addEventListener('click',()=>{
     if(exerciseBusy()){say('reviewPlanBusy');return;}
     const fresh=getNoor()?.task;
     if(!fresh||JSON.stringify(fresh)!==JSON.stringify(task)){render();say('coachChanged');return;}
     prepare(fresh,fresh.mode==='exam');
    });
   }else add('p',tr('noorNoTask'),noor);
  }
  const tracking=add('div','');tracking.id='deen-tracking-progress';
  tracking.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
  add('h3',tr('trackingTitle'),tracking);
  add('p',tr('trackingHelp'),tracking).dataset.reviewHelp='';
  const diagnostics=trackingProgress(sessions,{surah:loadedSurah()});
  if(diagnostics?.sessions){
   add('p',tr('trackingCounts',diagnostics),tracking);
   if(diagnostics.latest){
    add('p',tr('trackingLatest',{recoveries:diagnostics.latest.recoveries}),tracking);
    if(diagnostics.latest.recoveries)add('p',tr('trackingLongest',{seconds:new Intl.NumberFormat(language(),{maximumFractionDigits:1}).format(diagnostics.latest.longestMs/1000)}),tracking);
   }else add('p',tr('trackingLatestUnknown'),tracking);
  }else add('p',tr('trackingEmpty'),tracking);

  const beta=add('div','',tracking);beta.id='deen-beta-diagnostic';beta.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
  add('h3',tr('betaTitle'),beta);add('p',tr('betaHelp'),beta);
  const recent=latestBetaSession(sessions,{surah:loadedSurah()});
  if(!recent)add('p',tr('betaEmpty'),beta);
  else{
   add('p',tr('betaSession',recent),beta);
   const selectField=(id,caption,values,prefix)=>{
    const label=add('label',tr(caption),beta),select=doc.createElement('select');select.id=id;label.htmlFor=id;
    for(const value of values){const option=doc.createElement('option');option.value=value;option.textContent=tr(prefix+value);select.append(option);}
    beta.append(select);return select;
   };
   const issue=selectField('deen-beta-issue','betaIssue',BETA_ISSUES,'betaIssue_');
   const condition=selectField('deen-beta-condition','betaCondition',BETA_CONDITIONS,'betaCondition_');condition.value='unspecified';
   const preview=doc.createElement('textarea');preview.id='deen-beta-preview';preview.readOnly=true;preview.hidden=true;
   preview.rows=10;preview.dir='ltr';preview.style.width='100%';preview.setAttribute('aria-label',tr('betaPreview'));
   const generate=add('button',tr('betaGenerate'),beta);generate.type='button';generate.className='outline';
   beta.append(preview);
   const copy=add('button',tr('betaCopy'),beta);copy.id='deen-beta-copy';copy.type='button';copy.className='outline';copy.hidden=true;
   const clear=add('button',tr('betaClear'),beta);clear.id='deen-beta-clear';clear.type='button';clear.className='outline';clear.hidden=true;
   // The app theme sets display on form controls; hidden alone can be overridden.
   const showPreview=visible=>{
    for(const element of [preview,copy,clear]){
     element.hidden=!visible;
     if(visible)element.style.removeProperty('display');
     else element.style.setProperty('display','none','important');
    }
   };
   const reset=()=>{preview.value='';showPreview(false);};
   reset();
   issue.addEventListener('change',reset);condition.addEventListener('change',reset);clear.addEventListener('click',reset);
   generate.addEventListener('click',()=>{
    if(exerciseBusy()){say('reviewPlanBusy');return;}
    const latest=latestBetaSession(readHistory(win.localStorage),{surah:loadedSurah()});
    if(!latest||latest.id!==recent.id||latest.endedAt!==recent.endedAt){render();say('coachChanged');return;}
    const report=createBetaDiagnostic(latest,{issue:issue.value,condition:condition.value});
    if(!report){say('betaUnavailable');return;}
    preview.value=JSON.stringify(report,null,2);showPreview(true);
   });
   copy.addEventListener('click',async()=>{
    if(!preview.value||exerciseBusy())return;
    // Explicit user action only; the clipboard may be readable by other apps.
    try{if(!win.navigator.clipboard?.writeText)throw Error('clipboard');await win.navigator.clipboard.writeText(preview.value);say('betaCopied');}
    catch{preview.focus();preview.select();say('betaSelect');}
   });
  }

  const trace=add('div','',tracking);trace.id='deen-beta-trace';trace.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
  add('h3',tr('traceTitle'),trace);add('p',tr('traceHelp'),trace);
  const traceState=betaTraceStatus();
  add('p',tr('trace_'+traceState),trace);
  const traceButton=(id,key,handler)=>{
   const b=add('button',tr(key),trace);b.id=id;b.type='button';b.className='outline';b.addEventListener('click',handler);return b;
  };
  if(traceState==='off'||traceState==='ready'){
   const arm=traceButton('deen-trace-arm','traceArm',()=>{
    if(exerciseBusy()){say('reviewPlanBusy');return;}
    if(armBetaTrace())render();
   });arm.disabled=exerciseBusy();
  }
  if(traceState!=='off')traceButton('deen-trace-discard','traceDiscard',()=>{clearBetaTrace();render();});
  if(traceState==='ready'){
   const output=doc.createElement('textarea');output.id='deen-trace-preview';output.readOnly=true;output.rows=10;output.dir='ltr';
   output.style.width='100%';output.setAttribute('aria-label',tr('betaPreview'));
   const show=traceButton('deen-trace-show','betaGenerate',()=>{
    const report=readBetaTrace();if(!report||exerciseBusy())return;
    output.value=JSON.stringify(report,null,2);output.hidden=false;output.style.removeProperty('display');
    copy.hidden=false;copy.style.removeProperty('display');
   });
   trace.append(output);
   const copy=traceButton('deen-trace-copy','betaCopy',async()=>{
    if(!readBetaTrace()||!output.value||exerciseBusy())return;
    try{if(!win.navigator.clipboard?.writeText)throw Error('clipboard');await win.navigator.clipboard.writeText(output.value);say('betaCopied');}
    catch{output.focus();output.select();say('betaSelect');}
   });
   for(const el of [output,copy]){el.hidden=true;el.style.setProperty('display','none','important');}
  }
  const hafiz=add('div','');hafiz.id='deen-hafiz-path';
  hafiz.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
  add('h3',tr('hafizTitle'),hafiz);
  add('p',tr('hafizHelp'),hafiz).dataset.reviewHelp='';
  add('p',tr('hafizStorage'),hafiz).dataset.reviewHelp='';
  const hafizCalendar=add('div','',hafiz);hafizCalendar.id='noor-hafiz-week';
  add('h4',weekCopy('title'),hafizCalendar);
  if(!weekly||weekly.unavailable)add('p',spacedUnavailable(language()),hafizCalendar);
  else{
   add('p',weekCopy('goal',weekly),hafizCalendar);
   addRecentPractice(hafizCalendar,weekly);
   add('p',tr('noorWeekScope'),hafizCalendar).dataset.reviewHelp='';
   if(weekly.pending){add('p',spacedPendingText(language(),weekly.pending),hafizCalendar);addReferenceShortcut(hafizCalendar);}
   if(weekly.canEstimate)add('p',weekCopy('intro'),hafizCalendar).dataset.reviewHelp='';
   else add('p',weekCopy('incomplete'),hafizCalendar);
   const fmt=new Intl.DateTimeFormat(language(),{weekday:'short',day:'numeric',month:'short'});

   if(!weekly.days.some(day=>day.day===hafizWeekDayOpen&&day.count))hafizWeekDayOpen=null;
   if(hafizChoiceDay!==weekly.day){hafizWeekChoices.clear();hafizChoiceDay=weekly.day;}
   const availableChapters=new Set(weekly.days[0]?.reviewActions.map(candidate=>candidate.surah));
   for(const surah of hafizWeekChoices.keys())if(!availableChapters.has(surah))hafizWeekChoices.delete(surah);
   for(const day of weekly.days){
    const row=add('div','',hafizCalendar);row.dataset.programDay=day.day;
    row.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
    if(day.count)row.dataset.day=day.day;
    add('strong',weekCopy('day',{date:fmt.format(day.date),reviews:day.count}),row);
    const first=day.first;let primaryAction=null,dayDetails=null;
    if(first)add('p',tr('hafizNext',first),row);
    if(day.reviewActivity&&day.count){
     const activity=add('p',weekCopy('reviewActivitySummary',day.reviewActivity),row);
     activity.dataset.hafizWeekActivity='';
    }
    if(day.newSlots!==null)add('small',weekCopy(day.newSlots?'slots':'zero',{count:day.newSlots}),row).style.display='block';
    if(day.reviewChapters?.length){
     const details=add('details','',row);dayDetails=details;details.dataset.hafizWeekDetails=day.day;details.open=hafizWeekDayOpen===day.day;
     const summary=add('summary',weekCopy('reviewDetails',{chapters:day.reviewChapters.length}),details);
     summary.dataset.reviewFocus='hafiz-week-details-'+day.day;
     const list=add('ul','',details);list.style.cssText='list-style:none;padding-inline-start:0;margin:6px 0;overflow-wrap:anywhere';
     const actions=new Map(day.reviewActions?.map(candidate=>[candidate.surah,candidate])??[]);
     const activityByChapter=new Map(day.reviewActivity?.chapters.map(chapter=>[chapter.surah,chapter])??[]);
     const choicesByChapter=new Map(day.reviewChoices?.map(chapter=>[chapter.surah,chapter.verses])??[]);
     if(day.reviewActivity){
      add('small',weekCopy('reviewActivityScope'),details);
      if(day.reviewActivity.possiblyIncomplete)add('p',weekCopy('reviewActivityIncomplete'),details);
     }
     // Put the list after the scope notice for screen reader order.
     details.append(list);
     const actionItems=[];
     for(const chapter of day.reviewChapters){
      const item=add('li','',list);item.dataset.reviewChapter=String(chapter.surah);
      item.style.cssText='border-top:1px solid #b89a56;padding:6px 0';
      add('strong',names.get(chapter.surah)||tr('hafizSurahNumber',chapter),item);
      add('p',weekCopy('reviewChapter',chapter),item);
      add('p',weekCopy('reviewRanges',{ranges:rangesText(chapter.ranges)}),item);
      if(chapter.overdue)add('small',weekCopy('reviewOverdue',chapter),item);
      const activity=activityByChapter.get(chapter.surah);
      if(activity){
       const mixed=activity.attemptedDue>0&&activity.withoutRecordedAttempt>0;
       const addActivity=(key,count,ranges,marker)=>{
        if(!count)return;
        const text=weekCopy(key,activity)+(mixed?' · '+weekCopy('reviewRanges',{ranges:rangesText(ranges)}):'');
        const line=add('p',text,item);line.dataset.reviewAttemptState=marker;
       };
       addActivity('reviewAttempted',activity.attemptedDue,activity.attemptedRanges,'attempted');
       addActivity('reviewNoAttempt',activity.withoutRecordedAttempt,activity.withoutRecordedAttemptRanges,'unrecorded');
      }
      if(actions.has(chapter.surah))actionItems.push({item,candidate:actions.get(chapter.surah),verses:choicesByChapter.get(chapter.surah)??[]});
     }
     function refreshActions(){
      if(primaryAction)primaryAction.hidden=details.open&&actionItems.length>0;
      const reference=loadedReference();
      for(const {item,candidate,verses} of actionItems){
       const existing=item.querySelector('[data-hafiz-calendar-controls]');
       if(!details.open){existing?.remove();continue;}
       if(existing)continue;
       const controls=add('div','',item);controls.dataset.hafizCalendarControls='';
       const {surah}=candidate,previous=hafizWeekChoices.get(surah);
       const byAyah=new Map(verses.map(verse=>[verse.ayah,verse]));
       const exact=ayah=>byAyah.has(ayah)?{...candidate,...byAyah.get(ayah)}:null;
       // An explicit choice must survive reference loading and localization,
       // but must never become another verse when the underlying task changes.
       const matching=previous&&JSON.stringify(exact(previous.ayah))===JSON.stringify(previous);
       let selected=previous?(matching?previous:null):candidate;
       let explicit=Boolean(previous);
       let select=null,notice=null;
       function drawAction(){
        controls.querySelector('[data-hafiz-calendar-action]')?.remove();
        if(notice)notice.hidden=Boolean(selected);
        if(!selected)return;
        const waiting=surah===reference.surah&&JSON.stringify(selected.counts)!==JSON.stringify(reference.counts);
        const action=addDueReviewAction(controls,selected,'hafiz-calendar-due-'+surah,waiting,
         explicit?readHafizCalendarDueAction:readHafizDashboardDueAction);
        action.dataset.hafizCalendarAction='';
       }
       if(verses.length>1||previous){
        const label=add('label',weekCopy('reviewChooseVerse'),controls);
        select=doc.createElement('select');select.id='hafiz-calendar-verse-'+surah;label.htmlFor=select.id;
        select.dataset.hafizCalendarVerse='';select.dataset.reviewFocus='hafiz-calendar-select-'+surah;
        select.style.cssText='display:block;max-width:100%;margin:4px 0';select.disabled=exerciseBusy();
        const prompt=add('option',weekCopy('reviewChooseVerse'),select);prompt.value='';prompt.disabled=true;
        for(const verse of verses){const option=add('option',weekCopy('reviewChoiceVerse',verse),select);option.value=String(verse.ayah);}
        select.value=selected?String(selected.ayah):'';controls.append(select);
        notice=add('p',weekCopy('reviewChoiceChanged'),controls);notice.setAttribute('role','status');
        select.onchange=()=>{
         if(exerciseBusy())return;
         const next=exact(Number(select.value));if(!next)return;
         hafizWeekChoices.set(surah,next);selected=next;explicit=true;drawAction();
        };
       }
       drawAction();
      }
     }
     refreshActions();
     details.addEventListener('toggle',()=>{
      if(!details.isConnected)return;
      if(details.open){
       hafizWeekDayOpen=day.day;
       for(const other of hafizCalendar.querySelectorAll('details[data-hafiz-week-details]'))
        if(other!==details)other.open=false;
      }else if(hafizWeekDayOpen===day.day)hafizWeekDayOpen=null;
      refreshActions();
     });
    }
    if(!first?.due)continue;
    addReason(row,{explanation:{kind:'reviewDate',dueDay:first.dueDay}});
    const renderedReference=loadedReference();
    const go=add('button',tr(first.surah===loadedSurah()?'trainingPrepare':'globalTrainingOpen',first),row);
    go.type='button';go.className='outline';go.dataset.reviewFocus='hafiz-week-next';
    primaryAction=go;go.hidden=Boolean(dayDetails?.open&&day.reviewActions?.length);
    go.onclick=()=>{
     if(exerciseBusy()){say('reviewPlanBusy');return;}
     const fresh=getWeeklyProgram()?.days?.[0];
     if(!fresh?.first?.due||fresh.day!==day.day||first.surah!==fresh.first.surah||first.ayah!==fresh.first.ayah||first.dueDay!==fresh.first.dueDay||first.level!==fresh.first.level){
      render();say('coachChanged');return;
     }
     if(first.surah!==loadedSurah()){openTrainingSurah(first.surah);return;}
     if(JSON.stringify(loadedReference())!==JSON.stringify(renderedReference)||!sameScheduledVerse(getSpacedSchedule(),fresh.first,fresh.day)){render();say('coachChanged');return;}
     prepare(fresh.first);
    };
   }
  }

  const getJourney=()=>{
   try{return readHafizJourney(win.localStorage,{current:loadedReference()});}catch{return {unavailable:true};}
  };
  const journey=getJourney(),global=journey?.overview,dashboard=journey?.dashboard;
  function addReviewActivity(parent,a){
   if(a.attempts)add('p',journalCopy('dailySummary',a),parent);
   if(a.covered>a.successes||a.partial||a.unassessed||a.interrupted)
    add('small',journalCopy('outcomes',{...a,coveredOnly:a.covered-a.successes}),parent).style.display='block';
   if(a.flaggedAttempts)add('p',journalCopy('signals',a),parent);
  }
  function addDailyReviewDetails(parent,balance){
   add('p',dashboardCopy('todayWork',balance),parent);
   add('p',dashboardCopy('todayDue',balance),parent);
   addReviewActivity(parent,balance.activity);
   if(balance.successfulVerses)add('p',dashboardCopy('todaySchedule',balance),parent);
  }
  const dailyReviews=add('section','',hafiz);dailyReviews.id='deen-hafiz-daily-reviews';
  dailyReviews.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
  if(dashboard){
   const balance=dashboard.today;
   add('h4',dashboardCopy('todayTitle',balance),dailyReviews);
   addDailyReviewDetails(dailyReviews,balance);
   add('small',dashboardCopy('todayScope'),dailyReviews).style.display='block';
   if(balance.successfulVerses)add('small',dashboardCopy('todayLimit'),dailyReviews).style.display='block';
   if(dashboard.summary.verifyChapters){add('p',dashboardCopy('todayVerify',dashboard.summary),dailyReviews);addReferenceShortcut(dailyReviews);}
   if(dashboard.possiblyIncomplete)add('p',dashboardCopy('todayIncomplete'),dailyReviews);
   const history=dashboard.reviewHistory;
   const viewDay=history.days.at(-1).day;
   if(hafizHistoryChoiceDay!==viewDay){hafizHistoryChoices.clear();hafizHistoryChoiceDay=viewDay;}
   const available=new Set(history.days.flatMap(day=>day.chapters.map(chapter=>day.day+':'+chapter.surah)));
   for(const key of hafizHistoryChoices.keys())if(!available.has(key))hafizHistoryChoices.delete(key);
   function addHistoryReplayControls(entry,day,chapter){
    const key=day.day+':'+chapter.surah,previous=hafizHistoryChoices.get(key);
    const candidate=choice=>({...chapter.reference,day:day.day,viewDay,choice});
    const choices=new Map(chapter.choices.map(choice=>[choice.ayah,candidate(choice)]));
    const matching=previous&&JSON.stringify(choices.get(previous.choice.ayah))===JSON.stringify(previous);
    let selected=previous?(matching?previous:null):choices.size===1?[...choices.values()][0]:null;
    const controls=add('div','',entry);controls.dataset.hafizHistoryReplayControls='';
    let notice=null;
    function drawAction(){
     controls.querySelector('[data-hafiz-history-replay-action]')?.remove();
     if(notice)notice.hidden=Boolean(selected)||!previous;
     if(!selected)return;
     const proposal=selected,reference=loadedReference(),same=reference.surah===chapter.surah;
     const waiting=same&&JSON.stringify(reference.counts)!==JSON.stringify(proposal.counts);
     const action=add('button',dashboardCopy(waiting?'historyReplayWait':same?'historyReplayPrepare':'historyReplayOpen',proposal.choice),controls);
     action.type='button';action.className='outline';action.disabled=waiting||exerciseBusy();
     action.dataset.hafizHistoryReplayAction='';action.dataset.reviewFocus='hafiz-history-replay-'+key;
     action.onclick=()=>{
      if(exerciseBusy())return;
      // Preserve the exact explicit candidate across navigation and redraw.
      hafizHistoryChoices.set(key,proposal);
      let fresh;
      try{fresh=readHafizHistoryReplayAction(win.localStorage,{current:loadedReference(),candidate:proposal});}catch{}
      if(fresh?.kind==='open'){openTrainingSurah(fresh.surah);return;}
      if(fresh?.kind==='prepare'){prepare(fresh.prepared.exercise,false,fresh.prepared);return;}
      render();say('coachChanged');
     };
    }
    if(choices.size>1||previous){
     const label=add('label',dashboardCopy('historyChooseVerse'),controls);
     const select=doc.createElement('select');select.id='hafiz-history-verse-'+day.day+'-'+chapter.surah;label.htmlFor=select.id;
     select.dataset.hafizHistoryReplayVerse='';select.dataset.reviewFocus='hafiz-history-select-'+key;
     select.style.cssText='display:block;max-width:100%;margin:4px 0';select.disabled=exerciseBusy();
     const prompt=add('option',dashboardCopy('historyChooseVerse'),select);prompt.value='';prompt.disabled=true;
     for(const [ayah,proposal] of choices){const option=add('option',dashboardCopy('historyReplayVerse',proposal.choice),select);option.value=String(ayah);}
     select.value=selected?String(selected.choice.ayah):'';controls.append(select);
     notice=add('p',dashboardCopy('historyReplayChanged'),controls);notice.setAttribute('role','status');
     select.onchange=()=>{
      if(exerciseBusy())return;
      const next=choices.get(Number(select.value));if(!next)return;
      hafizHistoryChoices.set(key,next);selected=next;drawAction();
     };
    }
    drawAction();
   }
   if(!history.days.some(day=>day.day===hafizReviewDayOpen&&day.chapters.length))hafizReviewDayOpen=null;
   const details=add('details','',dailyReviews);details.id='deen-hafiz-review-history';
   details.open=hafizReviewHistoryOpen;
   const heading=add('summary',dashboardCopy('reviewHistoryTitle'),details);heading.dataset.reviewFocus='hafiz-review-history';
   details.addEventListener('toggle',()=>{if(details.isConnected)hafizReviewHistoryOpen=details.open;});
   add('p',dashboardCopy('reviewHistorySummary',history.summary),details);
   add('p',dashboardCopy('todayWork',history.summary),details);
   add('small',dashboardCopy('reviewHistoryScope'),details).style.display='block';
   if(history.possiblyIncomplete)add('p',dashboardCopy('reviewHistoryIncomplete'),details);
   const list=add('ul','',details);
   list.style.cssText='list-style:none;padding-inline-start:0;margin:6px 0;overflow-wrap:anywhere';
   for(const day of [...history.days].reverse()){
    const item=add('li','',list);item.dataset.hafizReviewDay=day.day;
    item.style.cssText='border-top:1px solid #b89a56;padding:6px 0';
    add('strong',dashboardCopy(day.today?'reviewHistoryToday':'reviewHistoryDay',day),item);
    if(!day.activity.attempts){add('p',dashboardCopy('reviewHistoryEmpty'),item);continue;}
    add('p',dashboardCopy('todayWork',day),item);
    addReviewActivity(item,day.activity);
    const dayDetails=add('details','',item);dayDetails.dataset.hafizReviewDayDetails=day.day;
    dayDetails.open=hafizReviewDayOpen===day.day;
    const dayHeading=add('summary',dashboardCopy('reviewHistoryChapters',{chapters:day.chapters.length}),dayDetails);
    dayHeading.dataset.reviewFocus='hafiz-review-day-'+day.day;
    function refreshChapterDetails(){
     const existing=dayDetails.querySelector('[data-hafiz-review-chapter-list]');
     if(!dayDetails.open){existing?.remove();return;}
     if(existing)return;
     // At most the selected day's retained groups are rendered. Historical
     // evidence never becomes a due action. Only a separate explicit
     // choice can open the reference or prepare a historical replay.
     const chapters=add('ul','',dayDetails);chapters.dataset.hafizReviewChapterList='';
     chapters.style.cssText='list-style:none;padding-inline-start:0;margin:6px 0;overflow-wrap:anywhere';
     for(const chapter of day.chapters){
      const entry=add('li','',chapters);entry.dataset.hafizReviewChapter=String(chapter.surah);
      entry.style.cssText='border-top:1px solid #b89a56;padding:6px 0';
      add('strong',names.get(chapter.surah)||tr('hafizSurahNumber',chapter),entry);
      add('p',dashboardCopy('todayWork',chapter),entry);
      for(const [key,ranges,status] of [
       ['reviewHistorySuccessRanges',chapter.successfulRanges,'success'],
       ['reviewHistoryOtherRanges',chapter.withoutObservedSuccessRanges,'no-observed-success']
      ]){
       if(!ranges.length)continue;
       const line=add('p',dashboardCopy(key,{ranges:rangesText(ranges)}),entry);line.dataset.hafizReviewRange=status;
      }
      addReviewActivity(entry,chapter.activity);
      addHistoryReplayControls(entry,day,chapter);
     }
    }
    refreshChapterDetails();
    dayDetails.addEventListener('toggle',()=>{
     if(!dayDetails.isConnected)return;
     if(dayDetails.open){
      hafizReviewDayOpen=day.day;
      for(const other of details.querySelectorAll('details[data-hafiz-review-day-details]'))
       if(other!==dayDetails)other.open=false;
     }else if(hafizReviewDayOpen===day.day)hafizReviewDayOpen=null;
     refreshChapterDetails();
    });
   }
  }else{
   add('h4',dashboardCopy('todayHeading'),dailyReviews);
   add('p',guidanceUnavailable(language()),dailyReviews);
  }

  renderHafizMemory(hafiz,{doc,storage:()=>win.localStorage,lang:language(),view:hafizMemoryView,reference:loadedReference,names,
   busy:exerciseBusy,prepare:row=>prepare(row,true),openSurah:openTrainingSurah,say,refresh:render});
  const overviewSection=add('div','',hafiz);overviewSection.id='deen-hafiz-overview';
  const overviewButton=add('button',tr('hafizOverviewTitle'),overviewSection);overviewButton.type='button';overviewButton.className='outline';overviewButton.dataset.reviewFocus='hafiz-overview-toggle';
  const overview=add('div','',overviewSection);overview.id='deen-hafiz-overview-content';overview.hidden=!hafizOverviewOpen;
  overviewButton.setAttribute('aria-controls',overview.id);overviewButton.setAttribute('aria-expanded',String(hafizOverviewOpen));
  overviewButton.addEventListener('click',()=>{hafizOverviewOpen=!hafizOverviewOpen;overview.hidden=!hafizOverviewOpen;overviewButton.setAttribute('aria-expanded',String(hafizOverviewOpen));});
  if(global){
   add('p',tr('hafizOverviewCounts',global),overview);
   const globalBar=doc.createElement('progress');globalBar.max=global.total;globalBar.value=global.learned;globalBar.style.width='100%';
   globalBar.setAttribute('aria-label',tr('hafizOverviewCounts',global));overview.append(globalBar);
   add('p',tr('hafizOverviewChapters',global),overview);
   if(global.pending)add('p',tr('hafizOverviewPending',global),overview);
   if(global.unavailable)add('p',tr('saveFailed'),overview);
   add('p',tr('hafizOverviewNote'),overview).dataset.reviewHelp='';
   const summary=add('p',dashboardCopy('summary',dashboard.summary),overview);summary.dataset.hafizDashboardSummary='';
   add('small',dashboardCopy('note'),overview);
   const selectedCheck=dashboard.rows.find(row=>row.surah===loadedSurah()&&row.reference==='loaded'&&row.referenceCheck);
   if(selectedCheck){
    add('p',dashboardCopy({conflict:'checkConflict',missing:'checkMissing',different:'checkDifferent'}[selectedCheck.referenceCheck]),overview);
    const detail=add('p',dashboardCopy('checkLoaded',selectedCheck),overview);
    detail.dataset.hafizReferenceLoaded='';
   }
   if(dashboard.possiblyIncomplete)add('p',dashboardCopy('incomplete'),overview);
   const filter=doc.createElement('select');filter.dataset.reviewFocus='hafiz-filter';filter.setAttribute('aria-label',tr('hafizOverviewFilter'));filter.style.maxWidth='100%';
   for(const value of ['all','due','today','recent','milestone','verify','complete','active','pending','new']){
    const option=doc.createElement('option');option.value=value;
    option.textContent=['due','today','recent','milestone','verify'].includes(value)?dashboardCopy(value):tr('hafizState_'+value);
    filter.append(option);
   }
   filter.value=hafizFilter;overview.append(filter);
   const list=add('div','',overview);list.id='deen-hafiz-chapter-list';list.setAttribute('role','list');
   list.style.cssText='max-height:340px;overflow:auto;margin-top:8px';
   function fillList(){
    list.replaceChildren();
    const selector=doc.getElementById('practice-surah');
    const names=new Map(Array.from(selector?.options??[],o=>[Number(o.value),o.textContent]));
    for(const row of selectHafizDashboardRows(dashboard,hafizFilter)){
     const item=add('div','',list);item.setAttribute('role','listitem');item.dataset.hafizDashboardSurah=String(row.surah);
     item.style.cssText='border-top:1px solid #b89a56;padding:7px 0';
     const checking=row.reference==='verify',waitingCheck=checking&&row.surah===loadedSurah();
     const name=names.get(row.surah)||tr('hafizSurahNumber',row);
     const button=add('button',checking&&!waitingCheck?name+' — '+dashboardCopy('openCheck'):name,item);
     button.type='button';button.className='outline';button.dataset.reviewFocus='hafiz-surah-'+row.surah;
     if(checking)button.disabled=waitingCheck||exerciseBusy();
     button.addEventListener('click',()=>{
      const sel=doc.getElementById('practice-surah');
      if(exerciseBusy()||!sel||sel.disabled){say('reviewPlanBusy');return;}
      if(checking){
       const fresh=getJourney()?.dashboard?.rows.find(r=>r.surah===row.surah);
       if(fresh?.reference!=='verify'||row.surah===loadedSurah()){render();say('coachChanged');return;}
      }
      if(!Array.from(sel.options).some(o=>Number(o.value)===row.surah)){say('reviewPlanSelect',row);return;}
      if(Number(sel.value)!==row.surah){sel.value=String(row.surah);sel.dispatchEvent(new win.Event('change',{bubbles:true}));}
      say('hafizSurahSelected',row);
     });
     if(row.reference==='verify'){
      add('p',dashboardCopy('verifyDetail'),item);
      add('p',dashboardCopy(row.referenceCheck==='conflict'?'checkConflict':'checkMissing'),item);
      if(waitingCheck)add('p',dashboardCopy('checkWaiting'),item);
     }else{
      add('p',tr('hafizOverviewRow',row)+' · '+tr('hafizState_'+row.state),item);
      if(row.review?.due>0)add('p',dashboardCopy('dueDetail',row.review),item);
      if(row.dueAction){
       const candidate=row.dueAction,selected=row.surah===loadedSurah(),waiting=selected&&row.reference!=='loaded';
       const action=addDueReviewAction(item,candidate,'hafiz-due-'+row.surah,waiting);
       action.dataset.hafizDueAction='';
      }
      if(hafizFilter==='today'&&row.today?.activity.attempts)addDailyReviewDetails(item,row.today);
      if(row.recent?.attempts>0)add('p',dashboardCopy('recentDetail',row.recent),item);
      if(row.milestone)add('p',dashboardCopy('milestoneDetail',row.milestone),item);
      if(row.reference==='saved'&&(row.review?.due>0||row.recent?.attempts>0||row.milestone))add('small',dashboardCopy('savedReference'),item);
     }
    }
    if(!list.children.length)add('p',tr('hafizOverviewEmpty'),list);
   }
   filter.addEventListener('change',()=>{hafizFilter=filter.value;fillList();});
   fillList();
  }else if(journey?.unavailable)add('p',guidanceUnavailable(language()),overview);
  const chapterReport=journey?.chapter,path=chapterReport?.path;
  if(path){
   add('p',tr('hafizProgress',path),hafiz);
   if(['incompatible','future'].includes(chapterReport.checkpoint))add('p',historyCopy(chapterReport.checkpoint),hafiz);
   const bar=doc.createElement('progress');bar.max=path.total;bar.value=path.learned;bar.style.width='100%';
   bar.setAttribute('aria-label',tr('hafizProgress',path));hafiz.append(bar);
   add('p',tr({learn:'hafizLearn',blocks:'hafizBlocks',chapter:'hafizChapter',review:'hafizReview'}[path.stage],path.next??{}),hafiz);
   if(path.next){
    const button=add('button',tr('hafizPrepare'),hafiz);button.type='button';button.className='outline';button.dataset.reviewFocus='hafiz-prepare';
    button.addEventListener('click',()=>{
     if(exerciseBusy()){say('reviewPlanBusy');return;}
     const current=getJourney()?.chapter?.path;
     if(!current?.next||current.surah!==path.surah||JSON.stringify(current.next)!==JSON.stringify(path.next)){render();say('coachChanged');return;}
     prepare({surah:current.surah,ayah:current.next.from,endAyah:current.next.to,hafiz:true},current.next.mode==='exam');
    });
   }
   addChapterHistory(hafiz,chapterReport);
  }else add('p',journey?.unavailable?guidanceUnavailable(language()):tr('reviewPlanSelect',{surah:loadedSurah()}),hafiz);
  const spaced=add('div','');spaced.id='deen-spaced-review';
  spaced.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
  add('h3',tr('spacedTitle'),spaced);
  let chosenCalendar='classic';try{chosenCalendar=readHafizSchedule(win.localStorage);}catch{}
  add('p',chosenCalendar==='classic'?tr('spacedHelp'):hafizMemoryText(language(),chosenCalendar)+'. '+hafizMemoryText(language(),'limit'),spaced).dataset.reviewHelp='';
  add('p',tr('spacedDurable'),spaced).dataset.reviewHelp='';
  const renderedReference=loadedReference(),scheduledView=getSpacedSchedule(renderedReference);
  const scheduled=scheduledView?.selected;
  if(scheduledView){
   add('p',tr('spacedGlobal',scheduledView.overview),spaced);
   if(scheduledView.pending.length){add('p',spacedPendingText(language(),scheduledView.pending.length),spaced);addReferenceShortcut(spaced);}
  }
  if(!scheduled)add('p',spacedUnavailable(language()),spaced);
  else{
   const due=scheduled.filter(row=>row.due);
   add('p',tr('spacedCount',{due:due.length,total:scheduled.length}),spaced);
   if(!scheduled.length)add('p',tr('spacedEmpty'),spaced);
   else if(!due.length){
    const next=scheduled[0];
    const [y,m,d]=next.dueDay.split('-').map(Number);
    const date=new Intl.DateTimeFormat(language(),{dateStyle:'medium'}).format(new Date(y,m-1,d,12));
    add('p',tr('spacedNext',{ayah:next.ayah,date}),spaced);
   }
   for(const row of due.slice(0,5)){
    const button=add('button',tr('spacedPrepare',row),spaced);
    button.type='button';button.className='outline';button.dataset.reviewFocus='spaced-'+row.surah+'-'+row.ayah;
    button.addEventListener('click',()=>{
     if(exerciseBusy()){say('reviewPlanBusy');return;}
     const reference=loadedReference(),fresh=getSpacedSchedule(reference);
     if(!sameScheduledVerse(fresh,row,scheduledView.day)||JSON.stringify(reference)!==JSON.stringify(renderedReference)){render();say('coachChanged');return;}
     prepare(row);
    });
   }
  }
  const goal=add('div','');goal.id='deen-daily-verse-goal';
  goal.style.cssText='border-block:1px solid #b89a56;padding:8px 0;margin:8px 0';
  add('h3',tr('dailyVerseGoalTitle'),goal);
  let target=3;try{target=readDailyVerseGoal(win.localStorage);}catch{}
  const daily=dailyVerseProgress(sessions,{target});
  const label=add('label',tr('dailyVerseGoalLabel'),goal);
  const select=doc.createElement('select');select.id='deen-daily-verse-target';select.dataset.reviewFocus='daily-target';
  label.htmlFor=select.id;goal.append(select);
  for(let n=1;n<=10;n++){const option=doc.createElement('option');option.value=String(n);option.textContent=String(n);select.append(option);}
  select.value=String(target);
  select.addEventListener('change',()=>{
   let saved=false;try{saved=saveDailyVerseGoal(win.localStorage,Number(select.value));}catch{}
   say(saved?'dailyVerseGoalSaved':'dailyVerseGoalSaveFailed');render();
  });
  const progress=doc.createElement('progress');progress.max=target;progress.value=Math.min(target,daily.done);
  progress.setAttribute('aria-label',tr('dailyVerseGoalTitle'));progress.style.width='100%';goal.append(progress);
  add('p',tr('dailyVerseGoalCount',daily),goal);
  if(daily.reached)add('p',tr('dailyVerseGoalReached'),goal);
  add('p',tr('dailyVerseGoalHelp'),goal).dataset.reviewHelp='';
  const suggestion=add('div','',goal);suggestion.id='deen-daily-verse-suggestion';
  const next=add('button',tr('dailyNextVerse'),suggestion);next.type='button';next.className='outline';next.dataset.reviewFocus='daily-next';
  add('p',tr('dailyNextHelp'),suggestion).dataset.reviewHelp='';
  const chapter=dailySuggestion().progress;
  if(chapter){
   const chapterSummary=add('p',tr('dailySurahCount',chapter),suggestion);chapterSummary.id='deen-daily-surah-count';
   const chapterBar=doc.createElement('progress');chapterBar.max=chapter.total;chapterBar.value=chapter.done;chapterBar.style.width='100%';
   chapterBar.setAttribute('aria-label',tr('dailySurahCount',chapter));suggestion.append(chapterBar);
  }
  // Resolve at the explicit click rather than using potentially stale history
  // or verse counts while an asynchronous chapter load is in progress.
  next.addEventListener('click',()=>{
   if(exerciseBusy()){say('reviewPlanBusy');return;}
   const candidate=dailySuggestion();
   if(!candidate.counts.length||candidate.counts.some(n=>!Number.isInteger(n)||n<1||n>1000)){
    say('reviewPlanSelect',{surah:candidate.surah});return;
   }
   if(!candidate.row){say('dailyNextComplete');return;}
   prepare(candidate.row);
  });
  // Read only the current chapter's existing, original displayed words.
  // Never expose the verse text in the exercise chooser or start the mic.
  const similar=add('div','');similar.id='deen-similar-verses';
  similar.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
  add('h3',tr('similarTitle'),similar);
  add('p',tr('similarHelp'),similar);
  const scan=add('button',tr('similarScan'),similar);scan.type='button';scan.className='outline';scan.dataset.reviewFocus='similar-scan';
  const matches=add('div','',similar);
  scan.addEventListener('click',()=>{
   if(exerciseBusy()){say('reviewPlanBusy');return;}
   matches.replaceChildren();
   const surah=loadedSurah(),max=Number(doc.getElementById('practice-jump-verse')?.max);
   const verses=[];let words=[];
   for(const node of doc.querySelectorAll('#practice-page .practice-word,#practice-page .practice-verse-number')){
    if(node.classList.contains('practice-word'))words.push(node.textContent.trim());
    else {verses.push(words);words=[];}
   }
   if(words.length||!Number.isInteger(surah)||surah<1||surah>114||!Number.isInteger(max)||max<1||max>286||
      verses.length!==max||verses.some((v,i)=>!v.length||v.length!==win.deenTilawaWordCount?.(surah,i+1))){
    say('reviewPlanSelect',{surah});return;
   }
   let current=[];try{current=reviewPlan(readHistory(win.localStorage),{surah,limit:30});}catch{}
   const priority=new Set(current.map(row=>row.ayah));
   const pairs=similarVerseOpenings(verses,{priorities:current});
   if(!pairs.length){add('p',tr('similarEmpty'),matches);return;}
   for(const pair of pairs){
    const item=add('div','',matches);item.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
    add('p',tr('similarPair',pair),item);
    if(priority.has(pair.first)||priority.has(pair.second))add('p',tr('similarPriority'),item);
    for(const ayah of [pair.first,pair.second]){
     const button=add('button',tr('similarPrepare',{ayah}),item);button.type='button';button.className='outline';
     button.addEventListener('click',()=>prepare({surah,ayah}));
    }
    const exam=add('button',tr('similarExam'),item);exam.type='button';exam.className='outline';
    exam.addEventListener('click',()=>{
     if(exerciseBusy()){say('reviewPlanBusy');return;}
     if(loadedSurah()!==surah){say('reviewPlanSelect',{surah});return;}
     const counts=verses.map((_,i)=>win.deenTilawaWordCount?.(surah,i+1)||0);
     const row=chooseReviewExam([pair.first,pair.second].map(ayah=>({surah,ayah})),{surah,counts});
     if(!row){say('reviewPlanSelect',{surah});return;}
     prepare(row,true);
    });
   }
  });
  const week=weeklyVerseProgress(sessions,{target});
  const calendar=add('div','');calendar.id='deen-weekly-verse-progress';
  calendar.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
  add('h3',tr('weeklyVerseTitle'),calendar);
  add('p',tr('weeklyVerseSummary',{total:week.total,activeDays:week.activeDays,reachedDays:week.reachedDays}),calendar);
  const dayList=add('div','',calendar);dayList.setAttribute('role','list');
  const dateFormat=new Intl.DateTimeFormat(language(),{weekday:'short',day:'numeric',month:'short'});
  const numberFormat=new Intl.NumberFormat(language());
  for(const day of week.days){
   const line=add('div','',dayList);line.setAttribute('role','listitem');line.dataset.day=day.day;line.dataset.today=String(day.today);
   line.style.cssText='display:grid;grid-template-columns: minmax(0,1fr) minmax(60px,1fr) auto;gap:8px;align-items:center;margin:6px 0';
   const date=add('span',dateFormat.format(day.date),line);
   if(day.today)date.setAttribute('aria-current','date');
   const bar=doc.createElement('progress');bar.max=target;bar.value=Math.min(target,day.done);bar.style.width='100%';
   bar.setAttribute('aria-label',dateFormat.format(day.date));line.append(bar);
   add('span',numberFormat.format(day.done)+' / '+numberFormat.format(target),line);
  }
  add('p',tr('weeklyVerseNote',{target}),calendar).dataset.reviewHelp='';
  const summary=add('div','');summary.id='deen-exam-progress';
  summary.style.cssText='border-block:1px solid #b89a56;padding:8px 0;margin:8px 0';
  add('h3',tr('examProgressTitle'),summary);
  add('p',tr('examProgressCounts',exams),summary);
  if(exams.average!==null)add('p',tr('examProgressScores',exams),summary);
  else add('p',tr('examProgressEmpty'),summary);
  add('p',tr('examProgressNote'),summary).dataset.reviewHelp='';
  const adaptive=add('div','',summary);adaptive.id='deen-adaptive-exam';
  adaptive.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
  add('h3',tr('adaptiveExamTitle'),adaptive);
  add('p',tr('adaptiveExamHelp'),adaptive);
  const challenge=add('button',tr('adaptiveExamPrepare'),adaptive);
  challenge.type='button';challenge.className='outline';challenge.dataset.reviewFocus='adaptive-exam';
  challenge.addEventListener('click',()=>{
   if(exerciseBusy()){say('reviewPlanBusy');return;}
   const {surah,counts}=dailySuggestion();
   let row;try{row=readAdaptiveExam(win.localStorage,{surah,counts});}catch{}
   if(!row){say('reviewPlanSelect',{surah});return;}
   prepare({...row,adaptive:true},true);
  });

  add('p',tr('continuationHelp'),adaptive);
  const continueButton=add('button',tr('continuationPrepare'),adaptive);
  continueButton.type='button';continueButton.className='outline';continueButton.dataset.reviewFocus='continuation-exam';
  continueButton.addEventListener('click',()=>{
   if(exerciseBusy()){say('reviewPlanBusy');return;}
   const {surah,counts}=dailySuggestion();
   let row;try{row=readAdaptiveExam(win.localStorage,{surah,counts,continuation:true});}catch{}
   if(!row){say('reviewPlanSelect',{surah});return;}
   prepare({...row,adaptive:true},true);
  });

  const transitions=add('div','',summary);transitions.id='deen-continuation-progress';
  transitions.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px';
  add('h3',tr('transitionTitle'),transitions);
  add('p',tr('transitionHelp'),transitions).dataset.reviewHelp='';
  add('p',tr('transitionDurable'),transitions).dataset.reviewHelp='';
  const transitionData=()=>{
   const {surah,counts}=dailySuggestion();
   try{return readContinuationProgress(win.localStorage,{surah,counts});}catch{return {attempts:0,assessed:0,clean:0,average:null,latest:null,priorities:[]};}
  };
  const report=transitionData();
  add('p',tr('transitionCounts',report),transitions);
  if(report.average!==null)add('p',tr('examProgressScores',report),transitions);
  if(!report.priorities.length)add('p',tr('transitionEmpty'),transitions);
  for(const row of report.priorities.slice(0,5)){
   const item=add('div','',transitions);item.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
   add('p',tr('transitionRow',row),item);
   const button=add('button',tr('transitionRetry',row),item);
   button.type='button';button.className='outline';button.dataset.reviewFocus='transition-'+row.surah+'-'+row.ayah;
   button.addEventListener('click',()=>{
    if(exerciseBusy()){say('reviewPlanBusy');return;}
    const current=transitionData().priorities.find(r=>r.surah===row.surah&&r.ayah===row.ayah);
    if(!current){render();say('coachChanged');return;}
    prepare({...current,endAyah:current.ayah,adaptive:true},true);
   });
  }
  const due=add('div','');due.id='deen-review-due';
  const filterLabel=add('label',tr('reviewScopeLabel'),due);
  const filter=doc.createElement('select');filter.id='deen-review-scope';filter.dataset.reviewFocus='scope';filterLabel.htmlFor=filter.id;due.append(filter);
  for(const [value,key] of [['all','reviewScopeAll'],['current','reviewScopeCurrent']]){const option=doc.createElement('option');option.value=value;option.textContent=tr(key,{surah:loadedSurah()});filter.append(option);}
  filter.value=scope;filter.addEventListener('change',()=>{scope=filter.value;render();});
  if(!rows.length)add('p',tr(scope==='current'?'reviewScopeEmpty':'reviewPlanEmpty'),due);
  if(rows.length){
   const randomButton=add('button',tr('reviewExamRandom'),due);randomButton.type='button';randomButton.className='outline';randomButton.dataset.reviewFocus='random-exam';
   randomButton.addEventListener('click',()=>{
    if(exerciseBusy()){say('reviewPlanBusy');return;}
    const selector=doc.getElementById('practice-surah'),first=doc.getElementById('practice-jump-verse');
    const surah=Number(selector?.value),n=Number(first?.max);
    const counts=Number.isInteger(n)&&n>=1&&n<=286?Array.from({length:n},(_,i)=>win.deenTilawaWordCount?.(surah,i+1)||0):[];
    let current=[];try{current=reviewPlan(readHistory(win.localStorage),{surah,limit:30});}catch{}
    const row=chooseReviewExam(current,{surah,counts});
    if(!row){say('reviewExamNoVerse');return;}
    prepare(row,true);
   });
  }
  for(const row of rows){
   const item=add('div','',due);item.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
   add('p',tr('reviewPlanRow',row),item);
   const button=add('button',tr('reviewPlanPrepare'),item);button.type='button';button.className='outline';button.dataset.reviewFocus='verse-'+row.surah+'-'+row.ayah;
   button.addEventListener('click',()=>prepare(row));
  }
  refreshReminder();
  if(feedback)status.textContent=tr(...feedback);
  if(focusKey&&panel.open){
   const next=Array.from(body.querySelectorAll('[data-review-focus]')).find(el=>el.dataset.reviewFocus===focusKey);
   const fallback=focusKey.startsWith('hafiz-calendar-due-')?
    body.querySelector('#noor-hafiz-week details[open] > summary'):
    focusKey.startsWith('hafiz-surah-')&&hafizFilter==='verify'?body.querySelector('[data-review-focus="hafiz-filter"]'):null;
   ((next&&!next.disabled?next:null)||fallback||heading).focus({preventScroll:true});
  }
 }
 function renderKhatm(){
  const box=doc.getElementById('noor-khatm-today');
  if(box)try{renderNoorKhatm(box,{storage:win.localStorage,language,today:localDay()});}catch{box.hidden=true;}
 }
 panel.addEventListener('toggle',()=>{if(!panel.open){topic=null;body.replaceChildren();return;}if(panel.open){render();if(nativeBridge&&!nativeState)nativeSend('get');}});
 if(nativeBridge)win.addEventListener('focus',()=>{if(panel.open)nativeSend('get');});
 doc.getElementById('practice-surah')?.addEventListener('change',()=>{discardTargetedPractice();if(panel.open)render();});
 for(const id of ['tilawa-mode','deen-exam-prompt','practice-jump-verse','tilawa-last-verse']){
  const control=doc.getElementById(id);
  for(const event of ['input','change'])control?.addEventListener(event,syncTargetedSettings);
 }
 // The chapter text is loaded asynchronously; refresh once its verse limit
 // or word tree changes, without observing the review panel itself.
 const liveStart=doc.getElementById('tilawa-try');
 if(liveStart)new win.MutationObserver(()=>{
  // A cancelled startup never calls finish. Discard its active trace.
  if(!liveStart.disabled&&betaTraceStatus()==='active')clearBetaTrace();
  if(panel.open)render();
 }).observe(liveStart,{attributes:true,attributeFilter:['disabled']});
 // Classic speech recognition has a separate stop button. Remove any
 // revealed practice excerpt as soon as that exercise starts as well.
 const classicStop=doc.getElementById('practice-stop');
 if(classicStop){
  let classicBusy=!classicStop.disabled;
  new win.MutationObserver(()=>{
   if(classicBusy===!classicStop.disabled)return;
   classicBusy=!classicStop.disabled;if(panel.open)render();
  }).observe(classicStop,{attributes:true,attributeFilter:['disabled']});
 }
 const discardTrace=()=>{topic=null;clearBetaTrace();if(panel.open)render();};
 const practiceRoot=doc.getElementById('self-training');
 wireHafizExercisePageLifecycle(win,{discardTarget:discardTargetedPractice,discardTrace,
  practiceHidden:()=>!practiceRoot||practiceRoot.hidden,refresh:()=>{if(panel.open)render();else refreshReminder();}});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)discardTrace();});
 if(practiceRoot)new win.MutationObserver(()=>{if(practiceRoot.hidden){discardTargetedPractice();discardTrace();}}).observe(practiceRoot,{attributes:true,attributeFilter:['hidden']});
 const verseInput=doc.getElementById('practice-jump-verse'),versePage=doc.getElementById('practice-page');
 const chapterObserver=new win.MutationObserver(()=>{if(panel.open)render();});
 if(verseInput)chapterObserver.observe(verseInput,{attributes:true,attributeFilter:['max']});
 if(versePage)chapterObserver.observe(versePage,{childList:true,subtree:false});
 win.addEventListener('storage',e=>{if(e.key===null||['deen-recitation-history-v1',SCHEDULE_KEY,DAILY_VERSE_GOAL_KEY,TRAINING_REMINDER_KEY].includes(e.key)){if(panel.open)render();else refreshReminder();}});
 doc.addEventListener(KHATM_RENDERED,renderKhatm);
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden){if(panel.open)render();else refreshReminder();}});
 // Refresh across local midnight even if the panel stays open.
 let displayedDay=new Date().toDateString();
 win.setInterval(()=>{const day=new Date().toDateString();if(day!==displayedDay){displayedDay=day;if(panel.open){render();return;}}if(!doc.hidden)refreshReminder();},30000);
 // The existing history is rendered after saving a session on this device.
 const historyLabels=new Set(LANGUAGES.map(lang=>t('history',{},lang)));
 const history=Array.from(doc.querySelectorAll('details.practice-details')).find(el=>el!==panel&&historyLabels.has(el.querySelector(':scope > summary')?.textContent));
 if(history)new win.MutationObserver(()=>{if(panel.open)render();else refreshReminder();}).observe(history,{childList:true,subtree:true});
 new win.MutationObserver(render).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 render();
}
if(typeof document!=='undefined')mountRecitationReview(document);

