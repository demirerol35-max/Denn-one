// Laboratory prototype. Turns a recognised topic into written sentences and
// facts re-read from the app's own functions. Read-only: no write, no network,
// no microphone, no generated sentence.
import {ERROR_CLASSES,readDailyTrainingPlan,readGlobalTrainingPlan,readHafizOverview,readHistory,readNoorCoach,readNoorHafizWeek} from '../../recitation-core.mjs';
import {t} from '../../recitation-i18n.mjs';
import {noorMicHelp} from '../../recitation-review-ui.mjs';
import {say} from './copy.mjs';
import {normalizeQuestion} from './understand.mjs';

const DAY=86400000;
export const CHIP={askPlan:'chipPlan',askMethod:'chipMethod',askSound:'chipSound',askTajwid:'chipTajwid',askProgress:'chipProgress',askDifficulty:'chipDifficulty',
 askWeek:'chipWeek',askGlobal:'chipGlobal',askMotivation:'chipMotivation',askScore:'chipScore',askPrivacy:'chipPrivacy',askAbout:'chipAbout',start:'chipPlan'};
const NEXT={askPlan:['askShort','askMethod','askWeek'],askMethod:['askPlan','askDifficulty'],askSound:['askScore','askPrivacy'],askTajwid:['askMethod','askPlan'],
 askProgress:['askDifficulty','askWeek','askScore'],askDifficulty:['askMethod','askProgress'],askWeek:['askPlan','askGlobal'],askGlobal:['askPlan','askWeek'],
 askMotivation:['askProgress','askMethod'],askScore:['askProgress','askSound'],askPrivacy:['askAbout','askPlan'],askAbout:['askPlan','askProgress'],start:['askPlan','askMethod'],
 smalltalk:['askPlan','askProgress'],limitTajwid:['askTajwid','askDifficulty'],limitRuling:['askPlan','askMethod'],unknown:['askPlan','askProgress','askDifficulty','askSound']};

const NUMBERS={5:['cinq','five','bes','funf','خمس','خمسه'],10:['dix','ten','on','zehn','عشر'],15:['quinze','fifteen','on bes','funfzehn','ربع ساعه'],20:['vingt','twenty','yirmi','zwanzig','عشرون','عشرين'],30:['trente','thirty','otuz','dreissig','ثلاثون','ثلاثين']};
const MINUTE='(?:minutes?|mins?|dakika\\p{L}*|minuten|دقيقه|دقايق)';
/** Minutes the learner says they have, only when a unit is written. */
export function minutesIn(question){
 const latin=question.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)),q=normalizeQuestion(latin);
 const digits=q.match(new RegExp(`(?:^| )(\\d{1,3}) ?${MINUTE}`,'u'));
 if(digits){const n=Number(digits[1]);return n>=1&&n<=180?n:null;}
 if(/ربع ساعه/u.test(q))return 15;
 let found=null;
 for(const [n,words] of Object.entries(NUMBERS))for(const w of words)
  if(new RegExp(`(?:^| )${w} ${MINUTE}`,'u').test(q)&&(!found||w.length>found.w.length))found={n:Number(n),w};
 return found?.n??null;
}
const stepsFor=minutes=>minutes==null?3:minutes<=7?1:minutes<=12?2:minutes<=20?3:4;

/** Facts only. Everything comes from existing readers on the same snapshot. */
export function readLearner(storage,{surah,counts,now=Date.now()}){
 const history=readHistory(storage).filter(r=>r.endedAt<=now),assessed=history.filter(r=>r.score!==null&&['memorization','exam'].includes(r.mode)&&['stopped','completed'].includes(r.reason));
 const current={surah,counts},overview=readHafizOverview(storage,{now,current}),coach=readNoorCoach(storage,{surah,counts,now});
 const global=readGlobalTrainingPlan(storage,{current,now}),daily=readDailyTrainingPlan(storage,{surah,counts,now});
 const kinds=new Map();
 for(const r of assessed)if(r.endedAt>now-30*DAY)
  for(const kind of new Set(r.errors.filter(e=>e.state==='confirmed'&&!e.disputed).map(e=>e.errorClass)))kinds.set(kind,(kinds.get(kind)||0)+1);
 const top=ERROR_CLASSES.filter(k=>kinds.get(k)>1).sort((a,b)=>kinds.get(b)-kinds.get(a))[0];
 const last=assessed.reduce((m,r)=>Math.max(m,r.endedAt),0);
 const start=ms=>new Date(ms).setHours(12,0,0,0);
 return {unavailable:Boolean(overview.unavailable||global?.unavailable),assessed:assessed.length,coach,global,daily,overview,
  week:readNoorHafizWeek(storage,{current,now}),mainError:top?{kind:top,count:kinds.get(top)}:null,
  days:new Set(assessed.filter(r=>start(r.endedAt)>start(now)-7*DAY+DAY/2).map(r=>start(r.endedAt))).size,
  pause:last?Math.round((start(now)-start(last))/DAY):null};
}
/** Ordered steps: due reviews, flagged transitions, repairs, new verses, self-test. */
export function sessionSteps(learner,{minutes=null}={}){
 const tasks=(learner.global?.tasks?.length?learner.global.tasks:learner.daily?.tasks)??[];
 const paused=learner.pause!==null&&learner.pause>=7;
 return tasks.slice(0,minutes==null&&paused?1:stepsFor(minutes));
}
export function answer(topic,context,question=''){
 const {lang}=context,s=(key,params)=>say(key,lang,params),blocks=[],text=(value,tone)=>blocks.push({type:'text',text:value,...(tone?{tone}:{})});
 const place=r=>s(r.endAyah>r.ayah?'surahVerses':'surahVerse',r);
 const exercise=task=>blocks.push({type:'exercise',title:place(task),why:s('why_'+(task.kind==='due'?'review':task.kind),task),task:{...task}});
 const done=()=>({topic,blocks,next:(NEXT[topic]??NEXT.unknown).filter(n=>n!==topic)});
 const learner=['askPlan','start','askMethod','askProgress','askDifficulty','askWeek','askGlobal','askMotivation'].includes(topic)?readLearner(context.storage,context):null;
 if(learner?.unavailable&&topic!=='askMethod'){text(s('unavailable'));return done();}
 if(topic==='askPlan'||topic==='start'){
  const minutes=minutesIn(question),steps=sessionSteps(learner,{minutes}),list=topic==='start'?steps.slice(0,1):steps;
  if(!list.length)text(s('noTask'));
  else{
   text(topic==='start'?s('startFirst'):minutes?s('planTime',{minutes}):learner.pause>=7?s('planPause',{days:learner.pause}):s(list.length>1?'planMany':'planOne'));
   list.forEach(exercise);text(s('micOff'),'small');
  }
 }else if(topic==='askMethod'){
  const own=learner.unavailable?null:learner.coach?.difficulty;
  if(own){text(s('methodOwn',{place:place(own)}));text(t('coach_'+own.errorClass,own,lang));}
  text(s('methodGeneral'));blocks.push({type:'steps',items:['method1','method2','method3','method4'].map(k=>s(k))});
 }else if(topic==='askSound'){
  text(t('noorMicTip',{},lang));const help=noorMicHelp(lang);
  blocks.push({type:'steps',items:help.steps});text(help.limit,'small');
 }else if(topic==='askTajwid'){
  for(const key of ['ghunnah','ghunnahN','ghunnahM'])text(t(key,{},lang));
  text(t('ghunnahNote',{},lang),'small');
 }else if(topic==='askProgress'){
  if(!learner.assessed)text(s('noData'));
  else{
   const trend=learner.coach?.trend;
   text(s('hafiz',learner.overview));text(s('weekDays',{days:learner.days}));
   if(trend){text(t('noorTrend',{...trend,change:Math.abs(trend.delta)},lang));text(t(trend.delta>0?'noorTrendUp':trend.delta<0?'noorTrendDown':'noorTrendStable',{},lang));}
   else text(t('noorTrendEmpty',{},lang));
   text(t('noorProgressLimit',{},lang),'small');
  }
 }else if(topic==='askDifficulty'){
  if(!learner.assessed)text(s('noData'));
  else{
   if(learner.mainError)text(s('mainError',{error:t(learner.mainError.kind,{},lang),count:learner.mainError.count}));
   const rows=learner.coach?.priorities??[];
   if(rows.length){
    blocks.push({type:'list',items:rows.map(({difficulty:d})=>s(d.sessions>1?'place':'placeOne',{surahVerse:place(d),error:t(d.errorClass,{},lang),sessions:d.sessions}))});
    text(t('coach_'+rows[0].difficulty.errorClass,rows[0].difficulty,lang));
    exercise({kind:'repair',surah:rows[0].difficulty.surah,ayah:rows[0].difficulty.ayah,endAyah:rows[0].difficulty.ayah,mode:'memorization'});
   }else text(s('noDifficulty'));
   text(s('flagLimit'),'small');
  }
 }else if(topic==='askWeek'){
  const week=learner.week;
  if(!week)text(s('unavailable'));
  else if(!week.due&&!week.upcoming)text(s('weekNone'));
  else{
   text(s('weekDue',week));
   if(week.next)text(s('weekNext',{date:new Intl.DateTimeFormat(lang,{weekday:'long',day:'numeric',month:'long'}).format(week.next.date)}));
   if(week.firstDue)exercise({kind:'due',...week.firstDue,endAyah:week.firstDue.ayah,mode:'memorization'});
  }
 }else if(topic==='askGlobal'){
  const task=learner.global?.tasks?.[0];
  if(task){if(learner.assessed)text(s('globalFirst',task));else text(s('noData'));exercise(task);}else text(s('noTask'));
  text(s('globalChoice'),'small');
 }else if(topic==='askMotivation'){
  text(s('motivation1'));
  if(learner.overview.learned>0)text(s('motivationFacts',learner.overview));
  const [step]=sessionSteps(learner,{minutes:5});
  if(step){text(s('motivationStep'));exercise(step);}
 }else if(topic==='askScore'){text(s('score1'));text(s('score2'));}
 else if(topic==='askPrivacy'){text(s('privacy1'));text(s('privacy2'));}
 else if(topic==='askAbout'){text(s('about1'));text(s('about2'));}
 else if(['limitTajwid','limitRuling','smalltalk'].includes(topic))text(s(topic));
 else {topic='unknown';text(s('unknown'));}
 return done();
}
/** One entry point for the page and the tests. */
export function reply(understood,context,question){
 if(understood.kind==='choose')return {topic:'choose',blocks:[{type:'text',text:say('choose',context.lang)}],next:understood.topics,other:true};
 return answer(understood.kind==='topic'?understood.topic:'unknown',context,question);
}
export const chipLabel=(topic,lang)=>say(topic==='askShort'?'chipShort':CHIP[topic],lang);
