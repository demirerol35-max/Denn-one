// Local, indicative workload planning. The existing pedagogical order,
// daily goal, evidence and explicit microphone controls are unchanged.
import {HAFIZ_VERSE_TOTALS} from './recitation-core.mjs';
import {readDailyTrainingPlan} from './hafiz-review-availability.mjs';

export const HAFIZ_SESSION_MINUTES=Object.freeze([5,10,15,30]);
export const DEFAULT_HAFIZ_SESSION_MINUTES=10;
// Planning allowances, not measured reading speeds or clinical/learning claims.
const workload=Object.freeze({
 review:{base:2,words:20,mode:'memorization'},
 transition:{base:2,words:20,mode:'exam'},
 repair:{base:3,words:12,mode:'memorization'},
 learn:{base:3,words:12,mode:'memorization'},
 exam:{base:2,words:20,mode:'exam'}
});
function estimateTask(task,surah,counts){
 const {kind,ayah,endAyah,mode,cueAyah}=task??{};
 if(!Object.hasOwn(workload,kind)||task.surah!==surah||
    !Number.isInteger(ayah)||!Number.isInteger(endAyah)||ayah<1||endAyah<ayah||endAyah>counts.length||
    mode!==workload[kind].mode)return null;
 if(kind==='transition'){
  if(ayah<2||cueAyah!==ayah-1||endAyah!==ayah)return null;
 }else if(cueAyah!=null)return null;
 const first=kind==='transition'?cueAyah:ayah;
 const words=counts.slice(first-1,endAyah).reduce((sum,n)=>sum+n,0);
 return workload[kind].base+Math.ceil(words/workload[kind].words);
}

// Keep only the longest prefix that fits. Do not skip a more important or
// longer exercise just to fill the budget with easier exercises.
export function fitHafizSessionPlan(plan,{counts,minutes=DEFAULT_HAFIZ_SESSION_MINUTES}={}){
 if(!HAFIZ_SESSION_MINUTES.includes(minutes))return null;
 if(plan?.unavailable)return {unavailable:true};
 const surah=plan?.surah;
 if(!Number.isInteger(surah)||surah<1||surah>114||!Array.isArray(counts)||
    counts.length!==HAFIZ_VERSE_TOTALS[surah-1]||Array.from(counts).some(n=>!Number.isInteger(n)||n<1||n>1000)||
    !Array.isArray(plan.tasks)||plan.tasks.length>4)return null;
 const estimated=[];
 for(const task of plan.tasks){
  const estimatedMinutes=estimateTask(task,surah,counts);
  if(estimatedMinutes===null)return null;
  estimated.push({...task,estimatedMinutes});
 }
 const tasks=[];let used=0;
 for(const task of estimated){
  if(used+task.estimatedMinutes>minutes)break;
  tasks.push(task);used+=task.estimatedMinutes;
 }
 return {...plan,tasks,budgetMinutes:minutes,estimatedMinutes:used,
  deferred:estimated.length-tasks.length,nextEstimatedMinutes:estimated[tasks.length]?.estimatedMinutes??null};
}
export function readHafizSessionPlan(storage,{surah,counts,minutes=DEFAULT_HAFIZ_SESSION_MINUTES,now=Date.now(),target}={}){
 if(!HAFIZ_SESSION_MINUTES.includes(minutes))return null;
 const plan=readDailyTrainingPlan(storage,{surah,counts,now,target});
 return fitHafizSessionPlan(plan,{counts,minutes});
}

const copy={
 fr:{duration:'Temps disponible',minutes:'{minutes} min',intro:'Durées indicatives. Les priorités et ton objectif quotidien ne changent pas.',summary:'Estimation : {used} / {budget} min',task:'Environ {minutes} min',deferred:'{count} exercice(s) restent dans le programme du jour. Le prochain est estimé à {minutes} min.',blocked:'Le premier exercice prioritaire est estimé à {minutes} min. Choisis une durée suffisante ou pratique librement.'},
 en:{duration:'Time available',minutes:'{minutes} min',intro:'Indicative durations. Your priorities and daily goal stay the same.',summary:'Estimate: {used} / {budget} min',task:'About {minutes} min',deferred:'{count} exercise(s) remain in today’s plan. The next is estimated at {minutes} min.',blocked:'The first priority exercise is estimated at {minutes} min. Choose enough time, or practise freely.'},
 tr:{duration:'Ayırabileceğin süre',minutes:'{minutes} dk',intro:'Süreler tahminidir. Önceliklerin ve günlük hedefin değişmez.',summary:'Tahmin: {used} / {budget} dk',task:'Yaklaşık {minutes} dk',deferred:'Bugünkü programda {count} alıştırma kaldı. Sıradaki yaklaşık {minutes} dk.',blocked:'İlk öncelikli alıştırma yaklaşık {minutes} dk. Yeterli bir süre seç veya serbest çalış.'},
 de:{duration:'Verfügbare Zeit',minutes:'{minutes} Min.',intro:'Ungefähre Dauer. Deine Prioritäten und dein Tagesziel bleiben gleich.',summary:'Schätzung: {used} / {budget} Min.',task:'Etwa {minutes} Min.',deferred:'{count} Übung(en) bleiben im Tagesplan. Die nächste dauert schätzungsweise {minutes} Min.',blocked:'Die erste vorrangige Übung dauert schätzungsweise {minutes} Min. Wähle genügend Zeit oder übe frei.'},
 ar:{duration:'الوقت المتاح',minutes:'{minutes} د',intro:'المدد تقديرية. تظل أولوياتك وهدفك اليومي كما هي.',summary:'التقدير: {used} / {budget} د',task:'حوالي {minutes} د',deferred:'تبقى {count} من التمارين في برنامج اليوم. مدة التمرين التالي نحو {minutes} د.',blocked:'المدة التقديرية لأول تمرين ذي أولوية هي {minutes} د. اختر وقتًا كافيًا أو تدرّب بحرية.'}
};
export function hafizSessionText(lang,key,params={}){
 const locale=Object.hasOwn(copy,lang)?lang:'fr';
 return (copy[locale][key]??'').replace(/\{(\w+)\}/g,(_,name)=>Number.isFinite(params[name])?new Intl.NumberFormat(locale).format(params[name]):'');
}
