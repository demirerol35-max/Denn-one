// Local, indicative workload planning. The existing pedagogical order,
// daily goal, evidence and explicit microphone controls are unchanged.
import {HAFIZ_VERSE_TOTALS} from './recitation-core.mjs';
import {readDailyTrainingPlan,readWeeklyPlanningSnapshot,readPracticePlanningSnapshot} from './hafiz-review-availability.mjs';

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
const paceCopy={
 fr:{choice:'Programme du jour',adaptive:'Selon mon rythme observé',full:'Selon mon objectif initial',active:'Rythme conseillé : jusqu’à {newSlots} nouveau(x) verset(s) aujourd’hui après les priorités, toutes sourates. La pratique libre reste possible.',override:'Programme initial choisi. Le calendrier hebdomadaire conserve le repère conseillé.',paceDeferred:'{count} exercice(s) de nouveau verset non proposés dans cette marge.'},
 en:{choice:'Today’s plan',adaptive:'Based on my observed pace',full:'Based on my original goal',active:'Suggested pace: up to {newSlots} new verse(s) today after priorities, across all chapters. Free practice remains available.',override:'Original plan selected. The weekly calendar keeps the suggested pace.',paceDeferred:'{count} new-verse exercise(s) not included within this allowance.'},
 tr:{choice:'Bugünkü program',adaptive:'Gözlemlenen ritmime göre',full:'İlk hedefime göre',active:'Önerilen ritim: önceliklerden sonra bugün tüm surelerde en fazla {newSlots} yeni ayet. Serbest çalışabilirsin.',override:'İlk program seçildi. Haftalık takvim önerilen ritmi göstermeye devam eder.',paceDeferred:'Bu kapasiteye {count} yeni ayet alıştırması dahil edilmedi.'},
 de:{choice:'Tagesplan',adaptive:'Nach meinem beobachteten Tempo',full:'Nach meinem ursprünglichen Ziel',active:'Empfohlenes Tempo: heute nach den Prioritäten höchstens {newSlots} neue Verse über alle Suren. Freies Üben bleibt möglich.',override:'Ursprünglicher Plan gewählt. Der Wochenkalender zeigt weiterhin das empfohlene Tempo.',paceDeferred:'{count} Übung(en) zu neuen Versen sind in diesem Spielraum nicht enthalten.'},
 ar:{choice:'برنامج اليوم',adaptive:'حسب وتيرتي المرصودة',full:'حسب هدفي الأصلي',active:'الوتيرة المقترحة: حتى {newSlots} من الآيات الجديدة اليوم بعد الأولويات، في جميع السور. يبقى التدريب الحر متاحًا.',override:'تم اختيار البرنامج الأصلي. يبقى التقويم الأسبوعي عارضًا للوتيرة المقترحة.',paceDeferred:'عدد تمارين الآيات الجديدة غير المدرجة ضمن هذه المساحة: {count}.'}
};
export function hafizSessionText(lang,key,params={}){
 const locale=Object.hasOwn(copy,lang)?lang:'fr';
 return (copy[locale][key]??paceCopy[locale][key]??'').replace(/\{(\w+)\}/g,(_,name)=>Number.isFinite(params[name])?new Intl.NumberFormat(locale).format(params[name]):'');
}

// A weekly allocation, not a prediction of learning outcomes. Never move a
// review date or assume that a planned practice session will be successful.
export function balanceHafizWeek(snapshot){
 if(snapshot?.unavailable||snapshot?.plan?.unavailable)return {unavailable:true};
 const {days,plan,recent=null}=snapshot??{};
 if(!Array.isArray(days)||days.length!==7||!plan||plan.day!==days[0]?.day||
    !Number.isInteger(plan.target)||plan.target<1||plan.target>10||
    !Number.isInteger(plan.done)||plan.done<0||plan.remaining!==Math.max(0,plan.target-plan.done)||
    !Array.isArray(plan.tasks)||!Array.isArray(plan.pending)||!Number.isInteger(plan.referenceChapters)||
    plan.referenceChapters<0||plan.referenceChapters>114||
    days.some(d=>!d||!Number.isInteger(d.count)||d.count<0||d.count>6236))return null;
 const canEstimate=plan.referenceChapters>0&&plan.pending.length===0;
 // A lower-median observed pace is only a conservative planning allowance,
 // not a revised daily goal, a mastery estimate or a change to the review queue.
 const practiceLimit=canEstimate&&recent?.possiblyIncomplete===false&&
  Number.isInteger(recent.successDays)&&recent.successDays>=3&&recent.successDays<=7&&
  Number.isInteger(recent.median)&&recent.median>=1&&recent.median<=6236?
  Math.min(plan.target,recent.median):null;
 const allowance=practiceLimit??plan.target;
 const repairs=plan.tasks.filter(t=>t.kind==='repair'||t.kind==='transition').length;
 const learns=plan.tasks.filter(t=>t.kind==='learn').length;
 const program=days.map((day,index)=>{
  const capacity=Math.max(0,(index===0?Math.max(0,allowance-plan.done):allowance)-day.count-(index===0?repairs:0));
  // Today is additionally bounded by actual known learning candidates. Later
  // dates are only capacity estimates; no future verse or success is assigned.
  const newSlots=canEstimate?(index===0?Math.min(capacity,learns):capacity):null;
  return {...day,newSlots};
 });
 const today=program[0],later=program.slice(1),next=later.find(day=>day.count>0);
 const ref=row=>row?{surah:row.surah,ayah:row.ayah}:null;
 return {day:today.day,target:plan.target,done:plan.done,remaining:plan.remaining,
  days:program,referenceChapters:plan.referenceChapters,pending:plan.pending.length,
  canEstimate,recent,practiceLimit,trainingPlan:plan,due:today.count,upcoming:later.reduce((total,row)=>total+row.count,0),
  firstDue:today.first?.due?ref(today.first):null,
  next:next?{day:next.day,date:next.date,count:next.count,...ref(next.first)}:null};
}
export function readHafizWeeklyProgram(storage,options){
 return balanceHafizWeek(readWeeklyPlanningSnapshot(storage,options));
}

// Apply the *same* global learning allowance shown in the weekly estimate.
// All non-learning exercises retain their position and identity; no candidate
// is added or assigned another chapter. This is a suggestion, not a gate.
function adaptDailyPlan(plan,pace){
 if(!plan)return null;
 let kept=0;
 const tasks=plan.tasks.filter(task=>task.kind!=='learn'||!pace?.enabled||kept++<pace.newSlots);
 return {...plan,tasks,pace,paceDeferred:plan.tasks.length-tasks.length};
}
export function readHafizPracticePlans(storage,{current=null,now=Date.now(),minutes=DEFAULT_HAFIZ_SESSION_MINUTES,adaptive=true}={}){
 if(!HAFIZ_SESSION_MINUTES.includes(minutes)||typeof adaptive!=='boolean')return null;
 const snapshot=readPracticePlanningSnapshot(storage,{current,now});
 if(!snapshot||snapshot.unavailable)return snapshot;
 const weekly=balanceHafizWeek(snapshot.weekly);
 if(!weekly||weekly.unavailable)return weekly;
 const pace=weekly.practiceLimit===null?null:{enabled:adaptive,limit:weekly.practiceLimit,newSlots:weekly.days[0].newSlots};
 const daily=adaptDailyPlan(snapshot.daily,pace),global=adaptDailyPlan(snapshot.global,pace);
 let noor=snapshot.noor;
 if(noor){
  let task=noor.task;
  // Noor's distinct due, repair, continuation and confidence recommendations
  // are not workload-limited. If a learn suggestion is removed, an existing
  // autonomous exam may be offered, but never invent a replacement.
  if(task?.kind==='learn'&&pace?.enabled&&pace.newSlots===0){
   const exam=daily?.tasks.find(t=>t.kind==='exam');
   if(exam){const {lastAttempt,...candidate}=exam;task=candidate;}
   else task=null;
  }
  noor={...noor,task,pace};
 }
 return {weekly,pace,daily:fitHafizSessionPlan(daily,{counts:current?.counts,minutes}),global,noor};
}

const weekCopy={
 fr:{title:'Mon programme Hafiz sur 7 jours',goal:'Objectif quotidien : {target} verset(s) réussis sans aide · Aujourd’hui : {done}.',intro:'Marge indicative pour de nouveaux versets après les révisions et autres priorités. Elle se recalcule après tes séances.',incomplete:'Marge non estimée : les références locales sont insuffisantes ou incomplètes.',day:'{date} · {reviews} révision(s) connue(s)',slots:'Jusqu’à {count} nouveau(x) verset(s), après les priorités.',zero:'Aucun nouveau verset prévu dans cette marge.',today:'Aujourd’hui, jusqu’à {count} nouveau(x) verset(s) après les priorités.',todayZero:'Aujourd’hui, aucun nouveau verset prévu dans cette marge.'},
 en:{title:'My seven-day Hafiz plan',goal:'Daily goal: {target} verse(s) completed without help · Today: {done}.',intro:'Indicative room for new verses after reviews and other priorities. Recalculated after practice.',incomplete:'Capacity not estimated: local references are insufficient or incomplete.',day:'{date} · {reviews} known review(s)',slots:'Up to {count} new verse(s), after priorities.',zero:'No new verse planned within this allowance.',today:'Today, up to {count} new verse(s) after priorities.',todayZero:'Today, no new verse planned within this allowance.'},
 tr:{title:'7 günlük hafızlık programım',goal:'Günlük hedef: yardımsız tamamlanan {target} ayet · Bugün: {done}.',intro:'Tekrarlar ve diğer önceliklerden sonra yeni ayetler için tahmini kapasite. Çalışmadan sonra yeniden hesaplanır.',incomplete:'Kapasite tahmin edilemiyor: yerel referanslar yetersiz veya eksik.',day:'{date} · {reviews} bilinen tekrar',slots:'Önceliklerden sonra en fazla {count} yeni ayet.',zero:'Bu kapasitede yeni ayet planlanmıyor.',today:'Bugün, önceliklerden sonra en fazla {count} yeni ayet.',todayZero:'Bugün bu kapasitede yeni ayet planlanmıyor.'},
 de:{title:'Mein Hafiz-Plan für sieben Tage',goal:'Tagesziel: {target} Vers(e) ohne Hilfe abgeschlossen · Heute: {done}.',intro:'Geschätzter Spielraum für neue Verse nach Wiederholungen und anderen Prioritäten. Er wird nach dem Üben neu berechnet.',incomplete:'Spielraum nicht geschätzt: Die lokalen Referenzen sind unzureichend oder unvollständig.',day:'{date} · {reviews} bekannte Wiederholung(en)',slots:'Bis zu {count} neue Verse nach den Prioritäten.',zero:'Innerhalb dieses Spielraums sind keine neuen Verse vorgesehen.',today:'Heute bis zu {count} neue Verse nach den Prioritäten.',todayZero:'Heute sind innerhalb dieses Spielraums keine neuen Verse vorgesehen.'},
 ar:{title:'برنامج الحفظ لسبعة أيام',goal:'الهدف اليومي: {target} من الآيات دون مساعدة · اليوم: {done}.',intro:'مساحة تقديرية لحفظ آيات جديدة بعد المراجعات والأولويات الأخرى. تُحدّث بعد التدريب.',incomplete:'لم تُقدّر المساحة المتاحة: المراجع المحلية غير كافية أو غير مكتملة.',day:'{date} · عدد المراجعات المعروفة: {reviews}',slots:'حتى {count} من الآيات الجديدة بعد الأولويات.',zero:'لا توجد آيات جديدة مقرّرة ضمن هذه المساحة.',today:'اليوم، حتى {count} من الآيات الجديدة بعد الأولويات.',todayZero:'اليوم، لا توجد آيات جديدة مقرّرة ضمن هذه المساحة.'}
};
const weeklyEvidenceCopy={
 fr:{recentTitle:'Les 7 derniers jours terminés · toutes sourates',recentSummary:'{attempts} tentative(s) sur {activeDays} jour(s) de pratique. {verseTotal} verset(s) réussi(s) sans aide selon le suivi, comptés une fois par jour.',pace:'Repère avant les priorités : {limit} verset(s)/jour au maximum (médiane basse de {median} sur {successDays} jours avec réussite). Ton objectif reste inchangé.',sampleShort:'Au moins 3 jours avec une réussite en mémorisation sont nécessaires pour adapter la marge. Un jour sans résultat n’est pas un échec.',sampleIncomplete:'L’historique conservé peut être incomplet : aucune adaptation de la marge.'},
 en:{recentTitle:'Last 7 completed days · all chapters',recentSummary:'{attempts} attempt(s) over {activeDays} practice day(s). {verseTotal} verse(s) completed without help according to tracking, counted once per day.',pace:'Guide before priorities: up to {limit} verse(s)/day (lower median of {median} over {successDays} days with success). Your goal stays unchanged.',sampleShort:'At least 3 days with a memorization success are needed to adjust capacity. A day without a result is not a failure.',sampleIncomplete:'Retained history may be incomplete: capacity is not adjusted.'},
 tr:{recentTitle:'Tamamlanan son 7 gün · tüm sureler',recentSummary:'{activeDays} çalışma gününde {attempts} deneme. Takibe göre yardımsız başarılan {verseTotal} ayet, günde bir kez sayılır.',pace:'Önceliklerden önce günde en fazla {limit} ayet (başarı görülen {successDays} günün alt medyanı: {median}). Hedefin değişmez.',sampleShort:'Kapasiteyi uyarlamak için ezberde başarı görülen en az 3 gün gerekir. Sonuç olmayan bir gün başarısızlık değildir.',sampleIncomplete:'Saklanan geçmiş eksik olabilir; kapasite uyarlanmıyor.'},
 de:{recentTitle:'Letzte 7 abgeschlossene Tage · alle Suren',recentSummary:'{attempts} Versuch(e) an {activeDays} Übungstag(en). {verseTotal} Vers(e) laut Spracherfassung ohne Hilfe abgeschlossen, pro Tag einmal gezählt.',pace:'Richtwert vor den Prioritäten: höchstens {limit} Vers(e)/Tag (unterer Median {median} an {successDays} Tagen mit Erfolg). Dein Ziel bleibt unverändert.',sampleShort:'Für die Anpassung sind mindestens 3 Tage mit einem Erfolg beim Auswendiglernen nötig. Ein Tag ohne Ergebnis ist kein Misserfolg.',sampleIncomplete:'Der gespeicherte Verlauf kann unvollständig sein; keine Anpassung des Spielraums.'},
 ar:{recentTitle:'آخر 7 أيام مكتملة · جميع السور',recentSummary:'عدد المحاولات: {attempts} خلال {activeDays} من أيام التدريب. عدد الآيات التي رُصد نجاح فيها دون مساعدة: {verseTotal}، وتُحسب الآية مرة واحدة في اليوم.',pace:'المقترح قبل الأولويات: حتى {limit} من الآيات يوميًا (الوسيط الأدنى: {median} خلال {successDays} من أيام النجاح). هدفك لا يتغير.',sampleShort:'يلزم 3 أيام على الأقل رُصد فيها نجاح في الحفظ لتعديل المساحة المتاحة. اليوم دون نتيجة لا يعني الإخفاق.',sampleIncomplete:'قد يكون السجل المحفوظ غير مكتمل، لذا لن تُعدّل المساحة المتاحة.'}
};
export function hafizWeekText(lang,key,params={}){
 const locale=Object.hasOwn(weekCopy,lang)?lang:'fr';
 return (weekCopy[locale][key]??weeklyEvidenceCopy[locale][key]??'').replace(/\{(\w+)\}/g,(_,name)=>Number.isFinite(params[name])?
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

// Reasons describe the provenance of an existing task, not a diagnosis.
const reasonCopy={
 fr:{reviewDate:'Échéance de révision : {date}. Le calendrier local invite à reprendre ce verset.',review:'La révision est proposée par le calendrier local ; la date précise n’est pas disponible.',transitionCount:'L’enchaînement après le verset {cueAyah} a été signalé {count} fois dans les données conservées. Il reste à vérifier.',transition:'Le parcours propose de vérifier l’enchaînement à partir du verset précédent.',repairPoint:'Un même point à vérifier a été signalé dans {count} séance(s). Ce n’est pas une preuve de faute.',repairType:'Ce type de signalement figure dans {count} séance(s). Ce n’est pas une preuve de faute.',repair:'Un signalement conservé reste à vérifier ; le détail n’est pas disponible. Ce n’est pas une preuve de faute.',learn:'Ce verset n’est pas marqué comme acquis dans le parcours local ; il est proposé pour avancer vers ton objectif.',exam:'Le parcours dispose d’indices de mémorisation sur ce passage ; cet examen sans aide permet de les vérifier.',self:'Tu as indiqué que ce verset mérite encore du travail. C’est ton appréciation, indépendamment du suivi vocal.',pending:'Les références locales de ces sourates sont manquantes ou incompatibles. Ouvre la sourate pour vérifier ses références avant de préparer un exercice.',unknown:'Le détail du motif n’est pas disponible.'},
 en:{reviewDate:'Review due date: {date}. The local calendar suggests revisiting this verse.',review:'The local calendar suggests this review; the precise date is unavailable.',transitionCount:'The transition after verse {cueAyah} was flagged {count} time(s) in the retained data. It still needs checking.',transition:'The plan suggests checking the transition from the preceding verse.',repairPoint:'The same point to check was flagged in {count} session(s). This does not prove a mistake.',repairType:'This type of flag appears in {count} session(s). This does not prove a mistake.',repair:'A retained flag needs checking; its details are unavailable. This does not prove a mistake.',learn:'This verse is not marked as learned in the local plan; it is suggested to help you work toward your goal.',exam:'The plan has memorization evidence for this passage; this unaided test lets you check it.',self:'You said this verse needs more practice. This is your own assessment, independent of voice tracking.',pending:'Local references for these chapters are missing or incompatible. Open a chapter to check its references before preparing an exercise.',unknown:'The detailed reason is unavailable.'},
 tr:{reviewDate:'Tekrar tarihi: {date}. Yerel takvim bu ayeti tekrar etmeyi öneriyor.',review:'Yerel takvim bu tekrarı öneriyor; kesin tarih mevcut değil.',transitionCount:'{cueAyah}. ayetten sonraki geçiş, saklanan verilerde {count} kez işaretlendi. Doğrulanması gerekiyor.',transition:'Program önceki ayetten geçişi kontrol etmeyi öneriyor.',repairPoint:'Aynı kontrol noktası {count} oturumda işaretlendi. Bu, hata kanıtı değildir.',repairType:'Bu uyarı türü {count} oturumda görülüyor. Bu, hata kanıtı değildir.',repair:'Saklanan bir uyarı kontrol edilmeli; ayrıntısı mevcut değil. Bu, hata kanıtı değildir.',learn:'Bu ayet yerel programda öğrenilmiş olarak işaretlenmemiş; hedefine ilerlemek için öneriliyor.',exam:'Programda bu bölümün ezberine ilişkin göstergeler var; bu yardımsız sınav bunları kontrol etmeyi sağlar.',self:'Bu ayetin daha fazla çalışılması gerektiğini sen belirttin. Ses takibinden bağımsız kendi değerlendirmen.',pending:'Bu surelerin yerel referansları eksik veya uyumsuz. Alıştırma hazırlamadan önce sureyi açıp referanslarını kontrol et.',unknown:'Gerekçenin ayrıntısı mevcut değil.'},
 de:{reviewDate:'Wiederholungstermin: {date}. Der lokale Kalender empfiehlt, diesen Vers zu wiederholen.',review:'Der lokale Kalender empfiehlt diese Wiederholung; das genaue Datum ist nicht verfügbar.',transitionCount:'Der Übergang nach Vers {cueAyah} wurde in den gespeicherten Daten {count}-mal markiert. Er muss noch überprüft werden.',transition:'Der Plan empfiehlt, den Übergang vom vorherigen Vers zu überprüfen.',repairPoint:'Dieselbe Prüfstelle wurde in {count} Sitzung(en) markiert. Das beweist keinen Fehler.',repairType:'Dieser Hinweistyp erscheint in {count} Sitzung(en). Das beweist keinen Fehler.',repair:'Ein gespeicherter Hinweis muss überprüft werden; Details fehlen. Das beweist keinen Fehler.',learn:'Dieser Vers ist im lokalen Plan nicht als gelernt markiert; er wird zum Erreichen deines Ziels vorgeschlagen.',exam:'Der Plan enthält Hinweise auf das Auswendiglernen dieser Passage; mit der Prüfung ohne Hilfe kannst du sie überprüfen.',self:'Du hast angegeben, dass dieser Vers weitere Übung braucht. Das ist deine eigene Einschätzung, unabhängig von der Spracherfassung.',pending:'Lokale Referenzen dieser Suren fehlen oder sind inkompatibel. Öffne eine Sure, um ihre Referenzen vor der Übung zu prüfen.',unknown:'Die genaue Begründung ist nicht verfügbar.'},
 ar:{reviewDate:'موعد المراجعة: {date}. يقترح التقويم المحلي مراجعة هذه الآية.',review:'يقترح التقويم المحلي هذه المراجعة، والتاريخ الدقيق غير متاح.',transitionCount:'ظهر تنبيه بشأن الانتقال بعد الآية {cueAyah} عدد {count} مرات في البيانات المحفوظة. ويظل بحاجة إلى التحقق.',transition:'يقترح البرنامج التحقق من الانتقال من الآية السابقة.',repairPoint:'ظهر تنبيه على الموضع نفسه في {count} من الجلسات. وهذا لا يثبت وقوع خطأ.',repairType:'ظهر هذا النوع من التنبيه في {count} من الجلسات. وهذا لا يثبت وقوع خطأ.',repair:'هناك تنبيه محفوظ يحتاج إلى التحقق، وتفاصيله غير متاحة. وهذا لا يثبت وقوع خطأ.',learn:'لم تُعلّم هذه الآية كمحفوظة في البرنامج المحلي؛ وهي مقترحة للتقدم نحو هدفك.',exam:'توجد مؤشرات حفظ لهذا المقطع في البرنامج؛ ويتيح الاختبار دون مساعدة التحقق منها.',self:'أشرت أنت إلى أن هذه الآية تحتاج إلى مزيد من التدريب. هذا تقييمك الشخصي بمعزل عن التتبع الصوتي.',pending:'المراجع المحلية لهذه السور مفقودة أو غير متوافقة. افتح السورة للتحقق من مراجعها قبل إعداد التمرين.',unknown:'تفاصيل السبب غير متاحة.'}
};
export function hafizExplanationText(lang,explanation){
 const locale=Object.hasOwn(reasonCopy,lang)?lang:'fr',copy=reasonCopy[locale];
 let {kind='unknown',dueDay,count,cueAyah}=explanation??{},date='';
 if(kind==='reviewDate'){
  // Interpret a stored civil date without a local time-zone shift.
  const instant=typeof dueDay==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(dueDay)?new Date(dueDay+'T12:00:00Z'):null;
  if(instant&&Number.isFinite(instant.getTime())&&instant.toISOString().slice(0,10)===dueDay)
   date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'}).format(instant);
  else kind='review';
 }
 if(['transitionCount','repairPoint','repairType'].includes(kind)&&(!Number.isSafeInteger(count)||count<1))
  kind=kind==='transitionCount'?'transition':'repair';
 if(kind==='transitionCount'&&(!Number.isInteger(cueAyah)||cueAyah<1||cueAyah>285))kind='transition';
 const values={date,count,cueAyah},format=new Intl.NumberFormat(locale);
 return (Object.hasOwn(copy,kind)?copy[kind]:copy.unknown).replace(/\{(\w+)\}/g,(_,name)=>
  Number.isFinite(values[name])?format.format(values[name]):typeof values[name]==='string'?values[name]:'');
}

// A word is a reading focus only. The existing engine evaluates the
// complete verse; a transition cue is outside its assessed interval.
const targetedCopy={
 fr:{word:'Observe le mot repère {word} dans son contexte, répète-le avec les mots voisins, puis récite le verset entier.',verse:'Relis le verset entier, répète-le puis récite-le sans regarder. Aucun mot précis ne peut être désigné.',transition:'Relis les deux versets, puis essaie d’enchaîner du verset {cueAyah} au verset {ayah} sans aide.',title:'Suivi de l’exercice ciblé',passage:'Sourate {surah} · verset {ayah}',join:'Sourate {surah} · enchaînement {cueAyah} → {ayah} (amorce non évaluée)',waiting:'Exercice préparé. Aucune tentative correspondante enregistrée depuis.',success:'Dernière tentative correspondante : réussite sans aide observée.',covered:'Dernière tentative correspondante : passage couvert, réussite sans aide non établie.',partial:'Dernière tentative correspondante : suivi partiel.',unassessed:'Dernière tentative correspondante : sans évaluation.',interrupted:'Dernière tentative correspondante : interrompue.',limit:'Le suivi porte sur le verset entier, pas sur la maîtrise du mot ni sur le tajwid. Une tentative enregistrée compatible ne certifie pas la correction.'},
 en:{word:'Study reference word {word} in context, repeat it with its neighbours, then recite the entire verse.',verse:'Read the entire verse again, repeat it, then recite it without looking. No specific word can be identified.',transition:'Read both verses again, then try joining verse {cueAyah} to verse {ayah} without help.',title:'Targeted practice follow-up',passage:'Chapter {surah} · verse {ayah}',join:'Chapter {surah} · transition {cueAyah} → {ayah} (cue not assessed)',waiting:'Exercise prepared. No matching attempt recorded since.',success:'Last matching attempt: observed success without help.',covered:'Last matching attempt: passage covered; success without help not established.',partial:'Last matching attempt: partial tracking.',unassessed:'Last matching attempt: unassessed.',interrupted:'Last matching attempt: interrupted.',limit:'Tracking covers the entire verse, not word mastery or tajwid. A compatible recorded attempt does not certify correction.'},
 tr:{word:'{word}. referans kelimeyi bağlamında incele, komşu kelimelerle tekrar et ve ardından ayetin tamamını oku.',verse:'Ayetin tamamını yeniden oku, tekrar et ve sonra bakmadan oku. Belirli bir kelime gösterilemez.',transition:'İki ayeti tekrar oku, ardından {cueAyah}. ayetten {ayah}. ayete yardımsız geçmeyi dene.',title:'Hedefli alıştırma takibi',passage:'Sure {surah} · ayet {ayah}',join:'Sure {surah} · geçiş {cueAyah} → {ayah} (başlangıç ipucu değerlendirilmez)',waiting:'Alıştırma hazırlandı. Sonrasında eşleşen bir deneme kaydedilmedi.',success:'Son eşleşen deneme: yardımsız başarı gözlemlendi.',covered:'Son eşleşen deneme: bölüm takip edildi; yardımsız başarı doğrulanmadı.',partial:'Son eşleşen deneme: kısmi takip.',unassessed:'Son eşleşen deneme: değerlendirilmedi.',interrupted:'Son eşleşen deneme: yarıda kesildi.',limit:'Takip ayetin tamamını kapsar; kelimeye hâkimiyeti veya tecvidi değerlendirmez. Uyumlu bir kayıt düzeltmeyi kanıtlamaz.'},
 de:{word:'Betrachte das Referenzwort {word} im Zusammenhang, wiederhole es mit den Nachbarwörtern und rezitiere dann den ganzen Vers.',verse:'Lies den ganzen Vers erneut, wiederhole ihn und rezitiere ihn dann ohne hinzusehen. Kein bestimmtes Wort lässt sich identifizieren.',transition:'Lies beide Verse erneut und versuche dann den Übergang von Vers {cueAyah} zu Vers {ayah} ohne Hilfe.',title:'Verlauf der gezielten Übung',passage:'Sure {surah} · Vers {ayah}',join:'Sure {surah} · Übergang {cueAyah} → {ayah} (Hinweisvers nicht bewertet)',waiting:'Übung vorbereitet. Seitdem kein passender Versuch gespeichert.',success:'Letzter passender Versuch: beobachteter Erfolg ohne Hilfe.',covered:'Letzter passender Versuch: Passage erfasst; Erfolg ohne Hilfe nicht festgestellt.',partial:'Letzter passender Versuch: teilweise erfasst.',unassessed:'Letzter passender Versuch: nicht bewertet.',interrupted:'Letzter passender Versuch: unterbrochen.',limit:'Die Erfassung betrifft den ganzen Vers, nicht die Beherrschung des Wortes oder Tajwid. Ein passender gespeicherter Versuch belegt keine Korrektur.'},
 ar:{word:'تأمل موضع الكلمة رقم {word} في سياقها، وكررها مع الكلمات المجاورة، ثم اتل الآية كاملة.',verse:'أعد قراءة الآية كاملة وكررها ثم اتلها دون النظر. لا يمكن تحديد كلمة بعينها.',transition:'أعد قراءة الآيتين ثم حاول الانتقال من الآية {cueAyah} إلى الآية {ayah} دون مساعدة.',title:'متابعة التدريب الموجّه',passage:'السورة {surah} · الآية {ayah}',join:'السورة {surah} · الانتقال {cueAyah} ← {ayah} (آية التمهيد غير مقيّمة)',waiting:'أُعدّ التدريب. لم تُسجّل محاولة مطابقة منذ ذلك الحين.',success:'آخر محاولة مطابقة: رُصد نجاح دون مساعدة.',covered:'آخر محاولة مطابقة: شمل التتبع المقطع، ولم يثبت النجاح دون مساعدة.',partial:'آخر محاولة مطابقة: تتبع جزئي.',unassessed:'آخر محاولة مطابقة: دون تقييم.',interrupted:'آخر محاولة مطابقة: منقطعة.',limit:'يشمل التتبع الآية كاملة، ولا يقيّم إتقان الكلمة أو التجويد. تسجيل محاولة مطابقة لا يثبت صحة التصحيح.'}
};
const comparisonCopy={
 fr:{comparison:'Depuis la préparation : {attempts} tentative(s) correspondante(s) conservée(s), dont {successes} réussite(s) sans aide observée(s).',breakdown:'{coveredOnly} passage(s) couvert(s) sans réussite établie · {partial} partiel(s) · {unassessed} sans évaluation · {interrupted} interrompue(s).',sameSignal:'Même repère signalé dans {sameSignal} tentative(s) évaluée(s) ; à vérifier.',continuePlan:'Les deux dernières tentatives distinctes montrent une réussite sans aide observée. Tu peux reprendre ton programme ou refaire ce passage.',focus:'Le même repère a été signalé lors des deux dernières tentatives complètes sans aide. Retravaille ce point dans son contexte, sans considérer le signalement comme une faute certaine.',repeat:'Refais le passage pour consolider et comparer le suivi ; un seul résultat ne suffit pas à valider une correction.',retryWhenReady:'La dernière tentative n’a pas donné de résultat exploitable. Réessaie quand tu es prêt, sans considérer cette tentative comme un échec.',repeatAction:'Préparer à nouveau cet exercice',targetWord:'Mot repère : {word}'},
 en:{comparison:'Since preparation: {attempts} matching retained attempt(s), including {successes} observed success(es) without help.',breakdown:'{coveredOnly} covered without established success · {partial} partial · {unassessed} unassessed · {interrupted} interrupted.',sameSignal:'Same point flagged in {sameSignal} assessed attempt(s); needs checking.',continuePlan:'The last two distinct attempts show observed success without help. You can return to your plan or practise this passage again.',focus:'The same point was flagged in the last two complete unaided attempts. Revisit it in context without treating the flag as a proven mistake.',repeat:'Repeat the passage to reinforce and compare tracking; one result cannot validate a correction.',retryWhenReady:'The last attempt did not provide a usable assessment. Try again when ready; this does not count as a failure.',repeatAction:'Prepare this exercise again',targetWord:'Reference word: {word}'},
 tr:{comparison:'Hazırlıktan bu yana: {attempts} eşleşen kayıtlı deneme, bunlardan {successes} yardımsız başarı gözlemi.',breakdown:'{coveredOnly} başarı doğrulanmadan takip edilen tam bölüm · {partial} kısmi · {unassessed} değerlendirilmemiş · {interrupted} yarıda kesilmiş.',sameSignal:'Aynı nokta {sameSignal} değerlendirilen denemede işaretlendi; kontrol edilmeli.',continuePlan:'Son iki ayrı denemede yardımsız başarı gözlemlendi. Programına dönebilir veya bu bölümü yeniden çalışabilirsin.',focus:'Son iki tam ve yardımsız denemede aynı nokta işaretlendi. İşareti kesin hata saymadan bu noktayı bağlamında yeniden çalış.',repeat:'Takibi pekiştirmek ve karşılaştırmak için bölümü tekrarla; tek sonuç düzeltmeyi doğrulamaz.',retryWhenReady:'Son deneme kullanılabilir bir değerlendirme sağlamadı. Hazır olduğunda yeniden dene; bu bir başarısızlık sayılmaz.',repeatAction:'Bu alıştırmayı yeniden hazırla',targetWord:'Referans kelime: {word}'},
 de:{comparison:'Seit der Vorbereitung: {attempts} passende gespeicherte Versuch(e), davon {successes} beobachtete(r) Erfolg(e) ohne Hilfe.',breakdown:'{coveredOnly} erfasst ohne festgestellten Erfolg · {partial} teilweise erfasst · {unassessed} nicht bewertet · {interrupted} unterbrochen.',sameSignal:'Dieselbe Stelle in {sameSignal} bewerteten Versuch(en) markiert; bitte überprüfen.',continuePlan:'Die letzten zwei getrennten Versuche zeigen beobachteten Erfolg ohne Hilfe. Du kannst zum Plan zurückkehren oder die Passage erneut üben.',focus:'Dieselbe Stelle wurde in den letzten beiden vollständigen Versuchen ohne Hilfe markiert. Übe sie im Zusammenhang, ohne die Markierung als erwiesenen Fehler zu behandeln.',repeat:'Wiederhole die Passage, um die Erfassung zu festigen und zu vergleichen; ein Ergebnis belegt keine Korrektur.',retryWhenReady:'Der letzte Versuch lieferte keine verwertbare Bewertung. Versuche es erneut, wenn du bereit bist; dies gilt nicht als Misserfolg.',repeatAction:'Diese Übung erneut vorbereiten',targetWord:'Referenzwort: {word}'},
 ar:{comparison:'منذ إعداد التدريب: {attempts} من المحاولات المطابقة المحفوظة، منها {successes} رصد فيها نجاح دون مساعدة.',breakdown:'تتبع المقطع دون ثبوت نجاح: {coveredOnly} · جزئي: {partial} · دون تقييم: {unassessed} · منقطعة: {interrupted}.',sameSignal:'ظهر تنبيه على الموضع نفسه في {sameSignal} من المحاولات المقيّمة؛ يلزم التحقق.',continuePlan:'رُصد نجاح دون مساعدة في آخر محاولتين منفصلتين. يمكنك العودة إلى برنامجك أو إعادة التدريب على المقطع.',focus:'ظهر تنبيه على الموضع نفسه في آخر محاولتين كاملتين دون مساعدة. أعد التدرب عليه في سياقه دون اعتبار التنبيه خطأً ثابتًا.',repeat:'كرر المقطع لتثبيت التتبع ومقارنته؛ لا تكفي نتيجة واحدة لإثبات صحة التصحيح.',retryWhenReady:'لم تسفر المحاولة الأخيرة عن تقييم قابل للاستخدام. أعد المحاولة عندما تكون مستعدًا؛ لا تُعد هذه المحاولة إخفاقًا.',repeatAction:'إعادة إعداد هذا التدريب',targetWord:'موضع الكلمة المرجعية: {word}'}
};
export function hafizTargetedText(lang,key,params={}){
 const locale=Object.hasOwn(targetedCopy,lang)?lang:'fr';
 return (Object.hasOwn(targetedCopy[locale],key)?targetedCopy[locale][key]:Object.hasOwn(comparisonCopy[locale],key)?comparisonCopy[locale][key]:'').replace(/\{(\w+)\}/g,(_,name)=>
  Number.isFinite(params[name])?new Intl.NumberFormat(locale).format(params[name]):'');
}

// Seven-day descriptive history of one loaded chapter. An empty day is only
// an absence of retained compatible records, never an unsuccessful day.
const journalCopy={
 fr:{title:'Journal des 7 derniers jours · sourate {surah}',summary:'{activeDays} jour(s) de pratique enregistrée · {attempts} tentative(s) · {successes} réussite(s) sans aide observée(s).',day:'{date}',dailySummary:'{attempts} tentative(s) · {successes} réussite(s) sans aide observée(s).',emptyDay:'Aucune tentative correspondante conservée.',outcomes:'{coveredOnly} couvert(s) sans réussite établie · {partial} partiel(s) · {unassessed} sans évaluation · {interrupted} interrompue(s).',signals:'Signalement(s) à vérifier dans {flaggedAttempts} tentative(s) évaluée(s).',repeatedTitle:'Passages repris sur plusieurs jours',noRepeated:'Aucun passage correspondant repris sur plusieurs jours dans ce journal.',memory:'Mémorisation · verset(s) {range}',exam:'Examen · verset(s) {range}',continuation:'Enchaînement · verset(s) {range}, amorce {cueAyah}',passageSummary:'{days} jour(s) · {attempts} tentative(s) · {successes} réussite(s) sans aide observée(s) · {flagDays} jour(s) avec signalement à vérifier.',incomplete:'La limite de 200 enregistrements a été atteinte ; le début de la période peut manquer.',limit:'Historique local compatible, sur les dates de fin, avec aujourd’hui en cours. Les 3 passages repris les plus récemment sont affichés. Les signalements sont historiques : ils ne prouvent ni une faute, ni la persistance d’un même point, ni la maîtrise du passage.'},
 en:{title:'Seven-day journal · chapter {surah}',summary:'{activeDays} recorded practice day(s) · {attempts} attempt(s) · {successes} observed success(es) without help.',day:'{date}',dailySummary:'{attempts} attempt(s) · {successes} observed success(es) without help.',emptyDay:'No matching retained attempt.',outcomes:'{coveredOnly} covered without established success · {partial} partial · {unassessed} unassessed · {interrupted} interrupted.',signals:'Flag(s) to check in {flaggedAttempts} assessed attempt(s).',repeatedTitle:'Passages revisited on multiple days',noRepeated:'No matching passage revisited on multiple days in this journal.',memory:'Memorization · verse(s) {range}',exam:'Exam · verse(s) {range}',continuation:'Transition · verse(s) {range}, cue {cueAyah}',passageSummary:'{days} day(s) · {attempts} attempt(s) · {successes} observed success(es) without help · {flagDays} day(s) with flags to check.',incomplete:'The 200-record limit has been reached; the start of the period may be missing.',limit:'Compatible local history by end date, including today in progress. The 3 most recently revisited passages are shown. Flags are historical: they prove neither a mistake, nor persistence of the same point, nor mastery of the passage.'},
 tr:{title:'Son 7 günün günlüğü · sure {surah}',summary:'{activeDays} kayıtlı çalışma günü · {attempts} deneme · {successes} yardımsız başarı gözlemi.',day:'{date}',dailySummary:'{attempts} deneme · {successes} yardımsız başarı gözlemi.',emptyDay:'Eşleşen kayıtlı deneme yok.',outcomes:'{coveredOnly} başarı doğrulanmadan takip edilen tam bölüm · {partial} kısmi · {unassessed} değerlendirilmemiş · {interrupted} yarıda kesilmiş.',signals:'{flaggedAttempts} değerlendirilmiş denemede kontrol edilmesi gereken işaretler.',repeatedTitle:'Birden fazla günde tekrarlanan bölümler',noRepeated:'Bu günlükte birden fazla günde tekrar edilen eşleşen bölüm yok.',memory:'Ezber · ayet {range}',exam:'Sınav · ayet {range}',continuation:'Geçiş · ayet {range}, başlangıç ipucu {cueAyah}',passageSummary:'{days} gün · {attempts} deneme · {successes} yardımsız başarı gözlemi · {flagDays} gün kontrol edilmesi gereken işaret.',incomplete:'200 kayıt sınırına ulaşıldı; dönemin başı eksik olabilir.',limit:'Bitiş tarihine göre uyumlu yerel geçmiş; bugünün çalışması henüz tamamlanmadı. En son tekrar edilen 3 bölüm gösterilir. İşaretler geçmişe aittir; hata, aynı noktanın devamlılığı veya bölüme hâkimiyet kanıtı değildir.'},
 de:{title:'Tagebuch der letzten 7 Tage · Sure {surah}',summary:'{activeDays} gespeicherte Übungstag(e) · {attempts} Versuch(e) · {successes} beobachtete(r) Erfolg(e) ohne Hilfe.',day:'{date}',dailySummary:'{attempts} Versuch(e) · {successes} beobachtete(r) Erfolg(e) ohne Hilfe.',emptyDay:'Kein passender Versuch gespeichert.',outcomes:'{coveredOnly} erfasst ohne festgestellten Erfolg · {partial} teilweise erfasst · {unassessed} nicht bewertet · {interrupted} unterbrochen.',signals:'Hinweise zur Überprüfung in {flaggedAttempts} bewerteten Versuch(en).',repeatedTitle:'An mehreren Tagen wiederholte Passagen',noRepeated:'Keine passende Passage an mehreren Tagen in diesem Tagebuch wiederholt.',memory:'Auswendiglernen · Vers(e) {range}',exam:'Prüfung · Vers(e) {range}',continuation:'Übergang · Vers(e) {range}, Hinweisvers {cueAyah}',passageSummary:'{days} Tag(e) · {attempts} Versuch(e) · {successes} beobachtete(r) Erfolg(e) ohne Hilfe · {flagDays} Tag(e) mit Hinweisen zur Überprüfung.',incomplete:'Das Limit von 200 Einträgen ist erreicht; der Beginn des Zeitraums könnte fehlen.',limit:'Passender lokaler Verlauf nach Enddatum, einschließlich des laufenden Tages. Die 3 zuletzt wiederholten Passagen werden angezeigt. Hinweise stammen aus dem Verlauf; sie belegen weder einen Fehler noch das Fortbestehen derselben Stelle oder die Beherrschung der Passage.'},
 ar:{title:'سجل آخر 7 أيام · السورة {surah}',summary:'أيام التدريب المسجلة: {activeDays} · المحاولات: {attempts} · رُصد نجاح دون مساعدة: {successes}.',day:'{date}',dailySummary:'المحاولات: {attempts} · رُصد نجاح دون مساعدة: {successes}.',emptyDay:'لا توجد محاولة مطابقة محفوظة.',outcomes:'تتبع المقطع دون ثبوت نجاح: {coveredOnly} · جزئي: {partial} · دون تقييم: {unassessed} · منقطعة: {interrupted}.',signals:'تنبيهات تحتاج إلى تحقق في {flaggedAttempts} من المحاولات المقيّمة.',repeatedTitle:'مقاطع تكرر التدريب عليها في عدة أيام',noRepeated:'لا يوجد مقطع مطابق تكرر في عدة أيام في هذا السجل.',memory:'الحفظ · الآيات {range}',exam:'الاختبار · الآيات {range}',continuation:'الانتقال · الآيات {range}، آية التمهيد {cueAyah}',passageSummary:'الأيام: {days} · المحاولات: {attempts} · رُصد نجاح دون مساعدة: {successes} · أيام فيها تنبيه يحتاج إلى تحقق: {flagDays}.',incomplete:'بلغ السجل الحد الأقصى وهو 200 تسجيل؛ قد تكون بداية الفترة غير محفوظة.',limit:'سجل محلي مطابق حسب تاريخ نهاية المحاولة، بما في ذلك اليوم الجاري. تُعرض أحدث 3 مقاطع تكرر التدريب عليها. التنبيهات تاريخية ولا تثبت وقوع خطأ أو استمرار الموضع نفسه أو إتقان المقطع.'}
};
const journalReplayCopy={
 fr:{replayAction:'Préparer ce passage',replayTitle:'Suivi de la reprise du journal',replayBefore:'Avant la préparation (les 7 jours du journal, données encore conservées) : {attempts} tentative(s), {successes} réussite(s) sans aide observée(s).',replayLimit:'Même passage, mode et amorce. Une différence de nombre de tentatives ne prouve pas une progression ; aucune certification de récitation ou de tajwid.'},
 en:{replayAction:'Prepare this passage',replayTitle:'Journal replay follow-up',replayBefore:'Before preparation (the journal’s seven days, still-retained data): {attempts} attempt(s), {successes} observed success(es) without help.',replayLimit:'Same passage, mode and cue. A difference in attempt counts does not prove progress; no certification of recitation or tajwid.'},
 tr:{replayAction:'Bu bölümü hazırla',replayTitle:'Günlükten tekrarın takibi',replayBefore:'Hazırlıktan önce (günlüğün 7 günü, hâlâ saklanan veriler): {attempts} deneme, {successes} yardımsız başarı gözlemi.',replayLimit:'Aynı bölüm, mod ve başlangıç ipucu. Deneme sayısındaki fark ilerlemeyi kanıtlamaz; tilavet veya tecvid onayı değildir.'},
 de:{replayAction:'Diese Passage vorbereiten',replayTitle:'Verlauf der Wiederholung aus dem Tagebuch',replayBefore:'Vor der Vorbereitung (die 7 Tage im Tagebuch, noch gespeicherte Daten): {attempts} Versuch(e), {successes} beobachtete(r) Erfolg(e) ohne Hilfe.',replayLimit:'Dieselbe Passage, derselbe Modus und Hinweisvers. Unterschiedliche Versuchszahlen belegen keinen Fortschritt; kein Nachweis der Rezitation oder des Tajwid.'},
 ar:{replayAction:'إعداد هذا المقطع',replayTitle:'متابعة المقطع المعاد من السجل',replayBefore:'قبل إعداد التدريب (أيام السجل السبعة، البيانات التي لا تزال محفوظة): المحاولات {attempts}، رُصد نجاح دون مساعدة {successes}.',replayLimit:'المقطع والوضع وآية التمهيد نفسها. اختلاف عدد المحاولات لا يثبت التقدم؛ وهذا ليس إجازة في التلاوة أو التجويد.'}
};
export function hafizJournalText(lang,key,params={}){
 const locale=Object.hasOwn(journalCopy,lang)?lang:'fr',copy=journalCopy[locale],format=new Intl.NumberFormat(locale);
 const instant=typeof params.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(params.day)?new Date(params.day+'T12:00:00Z'):null;
 const date=instant&&Number.isFinite(instant.getTime())&&instant.toISOString().slice(0,10)===params.day?
  new Intl.DateTimeFormat(locale,{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(instant):'';
 const range=Number.isInteger(params.from)&&Number.isInteger(params.to)?format.format(params.from)+(params.to===params.from?'':'–'+format.format(params.to)):'';
 return (Object.hasOwn(copy,key)?copy[key]:Object.hasOwn(journalReplayCopy[locale],key)?journalReplayCopy[locale][key]:'').replace(/\{(\w+)\}/g,(_,name)=>name==='date'?date:name==='range'?range:Number.isFinite(params[name])?format.format(params[name]):'');
}

// Long-term detail of retained compatible practice, not past milestone
// snapshots. Do not imply that missing records mean a learner did not practise.
const chapterHistoryCopy={
 fr:{title:'Historique Hafiz · sourate {surah}',retained:'Séances encore conservées · du {fromDate} au {toDate}',noRetained:'Aucune tentative compatible conservée. Cela ne signifie pas que cette sourate n’a jamais été travaillée.',week:'Du {fromDate} au {toDate}',summary:'{activeDays} jour(s) de pratique enregistrée · {attempts} tentative(s) · {successes} réussite(s) sans aide observée(s).',empty:'Aucune tentative compatible conservée pour cette semaine.',incomplete:'La limite de 200 séances toutes sourates est atteinte. Des séances plus anciennes peuvent manquer, même dans ces semaines.',incompatible:'Un ancien jalon Hafiz utilise une autre référence ; il n’est pas repris dans le parcours actuel.',future:'Un ancien jalon daté dans le futur est ignoré dans le parcours actuel.',milestones:'Les jalons Hafiz actuels et le détail des séances conservées sont distincts : des jalons peuvent subsister sans leurs anciennes séances.',limit:'Quatre périodes consécutives de sept jours, jusqu’à aujourd’hui inclus. Les nombres décrivent le suivi enregistré, pas une progression certifiée ni la maîtrise du Coran.'},
 en:{title:'Hafiz history · chapter {surah}',retained:'Still-retained attempts · {fromDate} to {toDate}',noRetained:'No compatible retained attempt. This does not mean this chapter has never been practised.',week:'{fromDate} to {toDate}',summary:'{activeDays} recorded practice day(s) · {attempts} attempt(s) · {successes} observed success(es) without help.',empty:'No compatible retained attempt for this week.',incomplete:'The 200-session limit across all chapters has been reached. Older sessions may be missing, even within these weeks.',incompatible:'An older Hafiz checkpoint uses another reference; it is not carried into the current pathway.',future:'An older checkpoint dated in the future is ignored in the current pathway.',milestones:'Current Hafiz milestones are separate from retained session details: milestones may remain without their original sessions.',limit:'Four consecutive seven-day periods ending today (inclusive). Counts describe recorded tracking, not certified progress or Quran mastery.'},
 tr:{title:'Hafızlık geçmişi · sure {surah}',retained:'Saklanan denemeler · {fromDate} – {toDate}',noRetained:'Uyumlu kayıtlı deneme yok. Bu, surenin hiç çalışılmadığı anlamına gelmez.',week:'{fromDate} – {toDate}',summary:'{activeDays} kayıtlı çalışma günü · {attempts} deneme · {successes} yardımsız başarı gözlemi.',empty:'Bu hafta için uyumlu kayıtlı deneme yok.',incomplete:'Tüm surelerde toplam 200 oturum sınırına ulaşıldı. Bu haftalarda bile eski oturumlar eksik olabilir.',incompatible:'Eski bir hafızlık kontrol noktası başka referans kullanıyor; mevcut yola aktarılmadı.',future:'Gelecek tarihli eski kontrol noktası mevcut yolda kullanılmadı.',milestones:'Mevcut hafızlık aşamaları ile saklanan oturum ayrıntıları ayrıdır; eski oturumlar olmadan da aşamalar korunabilir.',limit:'Bugün dâhil art arda dört yedi günlük dönem. Sayılar kayıtlı takibi açıklar; onaylı ilerleme veya Kur’an’a hâkimiyet kanıtı değildir.'},
 de:{title:'Hafiz-Verlauf · Sure {surah}',retained:'Noch gespeicherte Versuche · {fromDate} bis {toDate}',noRetained:'Kein passender Versuch gespeichert. Das bedeutet nicht, dass diese Sure noch nie geübt wurde.',week:'{fromDate} bis {toDate}',summary:'{activeDays} gespeicherte Übungstag(e) · {attempts} Versuch(e) · {successes} beobachtete(r) Erfolg(e) ohne Hilfe.',empty:'Kein passender Versuch für diese Woche gespeichert.',incomplete:'Das Limit von 200 Sitzungen über alle Suren ist erreicht. Auch innerhalb dieser Wochen können ältere Sitzungen fehlen.',incompatible:'Ein älterer Hafiz-Meilenstein nutzt eine andere Referenz; er wird nicht in den aktuellen Pfad übernommen.',future:'Ein älterer Meilenstein mit Datum in der Zukunft wird im aktuellen Pfad ignoriert.',milestones:'Aktuelle Hafiz-Meilensteine sind von gespeicherten Sitzungsdetails getrennt; Meilensteine können ohne ihre ursprünglichen Sitzungen erhalten bleiben.',limit:'Vier aufeinanderfolgende Siebentageszeiträume bis einschließlich heute. Die Zahlen beschreiben gespeicherte Erfassungen, keinen Nachweis des Fortschritts oder der Koranbeherrschung.'},
 ar:{title:'سجل الحفظ · السورة {surah}',retained:'المحاولات التي لا تزال محفوظة · من {fromDate} إلى {toDate}',noRetained:'لا توجد محاولة مطابقة محفوظة. ولا يعني ذلك أن هذه السورة لم تُدرس من قبل.',week:'من {fromDate} إلى {toDate}',summary:'أيام التدريب المسجلة: {activeDays} · المحاولات: {attempts} · رُصد نجاح دون مساعدة: {successes}.',empty:'لا توجد محاولة مطابقة محفوظة لهذا الأسبوع.',incomplete:'بلغ السجل حد 200 جلسة لجميع السور. قد تكون جلسات أقدم غير محفوظة حتى خلال هذه الأسابيع.',incompatible:'مرحلة حفظ قديمة تستخدم مرجعًا آخر؛ لم تُنقل إلى المسار الحالي.',future:'مرحلة قديمة مؤرخة في المستقبل لا تُحتسب في المسار الحالي.',milestones:'مراحل الحفظ الحالية منفصلة عن تفاصيل الجلسات المحفوظة؛ قد تبقى المراحل دون جلساتها الأصلية.',limit:'أربع فترات متتالية من سبعة أيام حتى اليوم شاملًا. الأعداد تصف التتبع المسجل ولا تثبت التقدم أو إتقان القرآن.'}
};
const periodReplayCopy={
 fr:{showPassages:'Voir les passages travaillés ({count})',hidePassages:'Masquer les passages',periodReplayTitle:'Suivi de la révision Hafiz',periodReplayBefore:'Période du {fromDate} au {toDate} (données encore conservées) : {attempts} tentative(s), {successes} réussite(s) sans aide observée(s).'},
 en:{showPassages:'View practised passages ({count})',hidePassages:'Hide passages',periodReplayTitle:'Hafiz revision follow-up',periodReplayBefore:'Period {fromDate} to {toDate} (still-retained data): {attempts} attempt(s), {successes} observed success(es) without help.'},
 tr:{showPassages:'Çalışılan bölümleri göster ({count})',hidePassages:'Bölümleri gizle',periodReplayTitle:'Hafızlık tekrarının takibi',periodReplayBefore:'{fromDate} – {toDate} dönemi (hâlâ saklanan veriler): {attempts} deneme, {successes} yardımsız başarı gözlemi.'},
 de:{showPassages:'Geübte Passagen anzeigen ({count})',hidePassages:'Passagen ausblenden',periodReplayTitle:'Verlauf der Hafiz-Wiederholung',periodReplayBefore:'Zeitraum {fromDate} bis {toDate} (noch gespeicherte Daten): {attempts} Versuch(e), {successes} beobachtete(r) Erfolg(e) ohne Hilfe.'},
 ar:{showPassages:'عرض المقاطع التي تم التدريب عليها ({count})',hidePassages:'إخفاء المقاطع',periodReplayTitle:'متابعة مراجعة الحفظ',periodReplayBefore:'الفترة من {fromDate} إلى {toDate} (البيانات التي لا تزال محفوظة): المحاولات {attempts}، رُصد نجاح دون مساعدة {successes}.'}
};
export function hafizChapterHistoryText(lang,key,params={}){
 const locale=Object.hasOwn(chapterHistoryCopy,lang)?lang:'fr',copy=chapterHistoryCopy[locale],number=new Intl.NumberFormat(locale);
 const formatter=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'});
 const date=value=>{
  const d=typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)?new Date(value+'T12:00:00Z'):null;
  return d&&Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value?formatter.format(d):'';
 };
 const values={fromDate:date(params.fromDay),toDate:date(params.toDay)};
 return (Object.hasOwn(copy,key)?copy[key]:Object.hasOwn(periodReplayCopy[locale],key)?periodReplayCopy[locale][key]:'').replace(/\{(\w+)\}/g,(_,name)=>Object.hasOwn(values,name)?values[name]:Number.isFinite(params[name])?number.format(params[name]):'');
}
