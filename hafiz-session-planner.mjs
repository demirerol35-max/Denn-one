// Local, indicative workload planning. The existing pedagogical order,
// daily goal, evidence and explicit microphone controls are unchanged.
import {HAFIZ_VERSE_TOTALS} from './recitation-core.mjs';
import {readDailyTrainingPlan,readWeeklyPlanningSnapshot} from './hafiz-review-availability.mjs';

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

// A weekly allocation, not a prediction of learning outcomes. Never move a
// review date or assume that a planned practice session will be successful.
export function balanceHafizWeek(snapshot){
 if(snapshot?.unavailable||snapshot?.plan?.unavailable)return {unavailable:true};
 const {days,plan}=snapshot??{};
 if(!Array.isArray(days)||days.length!==7||!plan||plan.day!==days[0]?.day||
    !Number.isInteger(plan.target)||plan.target<1||plan.target>10||
    !Number.isInteger(plan.done)||plan.done<0||plan.remaining!==Math.max(0,plan.target-plan.done)||
    !Array.isArray(plan.tasks)||!Array.isArray(plan.pending)||!Number.isInteger(plan.referenceChapters)||
    plan.referenceChapters<0||plan.referenceChapters>114||
    days.some(d=>!d||!Number.isInteger(d.count)||d.count<0||d.count>6236))return null;
 const canEstimate=plan.referenceChapters>0&&plan.pending.length===0;
 const repairs=plan.tasks.filter(t=>t.kind==='repair'||t.kind==='transition').length;
 const learns=plan.tasks.filter(t=>t.kind==='learn').length;
 const program=days.map((day,index)=>{
  const capacity=Math.max(0,(index===0?plan.remaining:plan.target)-day.count-(index===0?repairs:0));
  // Today is additionally bounded by actual known learning candidates. Later
  // dates are only capacity estimates; no future verse or success is assigned.
  const newSlots=canEstimate?(index===0?Math.min(capacity,learns):capacity):null;
  return {...day,newSlots};
 });
 const today=program[0],later=program.slice(1),next=later.find(day=>day.count>0);
 const ref=row=>row?{surah:row.surah,ayah:row.ayah}:null;
 return {day:today.day,target:plan.target,done:plan.done,remaining:plan.remaining,
  days:program,referenceChapters:plan.referenceChapters,pending:plan.pending.length,
  canEstimate,trainingPlan:plan,due:today.count,upcoming:later.reduce((total,row)=>total+row.count,0),
  firstDue:today.first?.due?ref(today.first):null,
  next:next?{day:next.day,date:next.date,count:next.count,...ref(next.first)}:null};
}
export function readHafizWeeklyProgram(storage,options){
 return balanceHafizWeek(readWeeklyPlanningSnapshot(storage,options));
}

const weekCopy={
 fr:{title:'Mon programme Hafiz sur 7 jours',goal:'Objectif quotidien : {target} verset(s) réussis sans aide · Aujourd’hui : {done}.',intro:'Marge indicative pour de nouveaux versets après les révisions et autres priorités. Elle se recalcule après tes séances.',incomplete:'Marge non estimée : les références locales sont insuffisantes ou incomplètes.',day:'{date} · {reviews} révision(s) connue(s)',slots:'Jusqu’à {count} nouveau(x) verset(s), après les priorités.',zero:'Aucun nouveau verset prévu dans cette marge.',today:'Aujourd’hui, jusqu’à {count} nouveau(x) verset(s) après les priorités.',todayZero:'Aujourd’hui, aucun nouveau verset prévu dans cette marge.'},
 en:{title:'My seven-day Hafiz plan',goal:'Daily goal: {target} verse(s) completed without help · Today: {done}.',intro:'Indicative room for new verses after reviews and other priorities. Recalculated after practice.',incomplete:'Capacity not estimated: local references are insufficient or incomplete.',day:'{date} · {reviews} known review(s)',slots:'Up to {count} new verse(s), after priorities.',zero:'No new verse planned within this allowance.',today:'Today, up to {count} new verse(s) after priorities.',todayZero:'Today, no new verse planned within this allowance.'},
 tr:{title:'7 günlük hafızlık programım',goal:'Günlük hedef: yardımsız tamamlanan {target} ayet · Bugün: {done}.',intro:'Tekrarlar ve diğer önceliklerden sonra yeni ayetler için tahmini kapasite. Çalışmadan sonra yeniden hesaplanır.',incomplete:'Kapasite tahmin edilemiyor: yerel referanslar yetersiz veya eksik.',day:'{date} · {reviews} bilinen tekrar',slots:'Önceliklerden sonra en fazla {count} yeni ayet.',zero:'Bu kapasitede yeni ayet planlanmıyor.',today:'Bugün, önceliklerden sonra en fazla {count} yeni ayet.',todayZero:'Bugün bu kapasitede yeni ayet planlanmıyor.'},
 de:{title:'Mein Hafiz-Plan für sieben Tage',goal:'Tagesziel: {target} Vers(e) ohne Hilfe abgeschlossen · Heute: {done}.',intro:'Geschätzter Spielraum für neue Verse nach Wiederholungen und anderen Prioritäten. Er wird nach dem Üben neu berechnet.',incomplete:'Spielraum nicht geschätzt: Die lokalen Referenzen sind unzureichend oder unvollständig.',day:'{date} · {reviews} bekannte Wiederholung(en)',slots:'Bis zu {count} neue Verse nach den Prioritäten.',zero:'Innerhalb dieses Spielraums sind keine neuen Verse vorgesehen.',today:'Heute bis zu {count} neue Verse nach den Prioritäten.',todayZero:'Heute sind innerhalb dieses Spielraums keine neuen Verse vorgesehen.'},
 ar:{title:'برنامج الحفظ لسبعة أيام',goal:'الهدف اليومي: {target} من الآيات دون مساعدة · اليوم: {done}.',intro:'مساحة تقديرية لحفظ آيات جديدة بعد المراجعات والأولويات الأخرى. تُحدّث بعد التدريب.',incomplete:'لم تُقدّر المساحة المتاحة: المراجع المحلية غير كافية أو غير مكتملة.',day:'{date} · عدد المراجعات المعروفة: {reviews}',slots:'حتى {count} من الآيات الجديدة بعد الأولويات.',zero:'لا توجد آيات جديدة مقرّرة ضمن هذه المساحة.',today:'اليوم، حتى {count} من الآيات الجديدة بعد الأولويات.',todayZero:'اليوم، لا توجد آيات جديدة مقرّرة ضمن هذه المساحة.'}
};
export function hafizWeekText(lang,key,params={}){
 const locale=Object.hasOwn(weekCopy,lang)?lang:'fr';
 return (weekCopy[locale][key]??'').replace(/\{(\w+)\}/g,(_,name)=>Number.isFinite(params[name])?
  new Intl.NumberFormat(locale).format(params[name]):typeof params[name]==='string'?params[name]:'');
}

// These are observed session outcomes, not an assessment of recitation
// correctness or memorization mastery. The stored history retains 200 attempts.
const practiceCopy={
 fr:{title:'Aujourd’hui · toutes sourates',recorded:'{attempts} tentative(s) enregistrée(s) · {covered} passage(s) couvert(s), dont {successes} réussite(s) sans aide observée(s).',remaining:'{partial} suivi(s) partiel(s) · {unassessed} sans évaluation · {interrupted} interrompue(s).',limit:'Historique local conservé · suivi vocal, pas une certification de mémorisation.',success:'Dernière tentative aujourd’hui : réussite sans aide observée.',covered:'Dernière tentative aujourd’hui : passage couvert, réussite sans aide non établie.',partial:'Dernière tentative aujourd’hui : suivi partiel.',unassessed:'Dernière tentative aujourd’hui : sans évaluation.',interrupted:'Dernière tentative aujourd’hui : interrompue.'},
 en:{title:'Today · all chapters',recorded:'{attempts} recorded attempt(s) · {covered} covered passage(s), including {successes} observed success(es) without help.',remaining:'{partial} partial · {unassessed} unassessed · {interrupted} interrupted.',limit:'Retained local history · voice tracking, not a certification of memorization.',success:'Last attempt today: observed success without help.',covered:'Last attempt today: passage covered; success without help not established.',partial:'Last attempt today: partial tracking.',unassessed:'Last attempt today: unassessed.',interrupted:'Last attempt today: interrupted.'},
 tr:{title:'Bugün · tüm sureler',recorded:'{attempts} kayıtlı deneme · {covered} takip edilen tam bölüm, bunlardan {successes} yardımsız başarı gözlemi.',remaining:'{partial} kısmi takip · {unassessed} değerlendirilmemiş · {interrupted} yarıda kesilmiş.',limit:'Saklanan yerel geçmiş · ses takibi, hafızlık onayı değildir.',success:'Bugünkü son deneme: yardımsız başarı gözlemlendi.',covered:'Bugünkü son deneme: bölüm takip edildi; yardımsız başarı doğrulanmadı.',partial:'Bugünkü son deneme: kısmi takip.',unassessed:'Bugünkü son deneme: değerlendirilmedi.',interrupted:'Bugünkü son deneme: yarıda kesildi.'},
 de:{title:'Heute · alle Suren',recorded:'{attempts} gespeicherte Versuch(e) · {covered} erfasste Passage(n), davon {successes} beobachtete(r) Erfolg(e) ohne Hilfe.',remaining:'{partial} teilweise erfasst · {unassessed} nicht bewertet · {interrupted} unterbrochen.',limit:'Gespeicherter lokaler Verlauf · Spracherfassung, kein Nachweis des Auswendiglernens.',success:'Letzter Versuch heute: beobachteter Erfolg ohne Hilfe.',covered:'Letzter Versuch heute: Passage erfasst; Erfolg ohne Hilfe nicht festgestellt.',partial:'Letzter Versuch heute: teilweise erfasst.',unassessed:'Letzter Versuch heute: nicht bewertet.',interrupted:'Letzter Versuch heute: unterbrochen.'},
 ar:{title:'اليوم · جميع السور',recorded:'المحاولات المسجلة: {attempts} · المقاطع التي شملها التتبع: {covered}، منها {successes} رصد فيها نجاح دون مساعدة.',remaining:'تتبع جزئي: {partial} · دون تقييم: {unassessed} · منقطعة: {interrupted}.',limit:'السجل المحلي المحفوظ · تتبع صوتي وليس إجازة في الحفظ.',success:'آخر محاولة اليوم: رُصد نجاح دون مساعدة.',covered:'آخر محاولة اليوم: شمل التتبع المقطع، ولم يثبت النجاح دون مساعدة.',partial:'آخر محاولة اليوم: تتبع جزئي.',unassessed:'آخر محاولة اليوم: دون تقييم.',interrupted:'آخر محاولة اليوم: منقطعة.'}
};
export function hafizPracticeText(lang,key,params={}){
 const locale=Object.hasOwn(practiceCopy,lang)?lang:'fr';
 return (practiceCopy[locale][key]??'').replace(/\{(\w+)\}/g,(_,name)=>Number.isFinite(params[name])?
  new Intl.NumberFormat(locale).format(params[name]):'');
}
