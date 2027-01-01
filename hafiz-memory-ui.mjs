// "My memory" block of the Hafiz panel: calendar choice, estimates, forecast,
// catching up and passages. Text in five languages, no microphone, no writing
// except the explicit calendar choice.
import {HAFIZ_SCHEDULES,readHafizSchedule,saveHafizSchedule} from './hafiz-memory.mjs';
import {REVIEW_CAPACITIES,DEFAULT_REVIEW_CAPACITY,readHafizMemoryPlan} from './hafiz-memory-plan.mjs';

const copy={
 fr:{title:'Ma mémoire, verset par verset',choice:'Calendrier des révisions',classic:'Classique : 1, 3, 7, 14 puis 30 jours',adaptive90:'Adaptatif : selon mes résultats',adaptive95:'Adaptatif renforcé : révisions plus fréquentes',
  help:'Le calendrier adaptatif espace davantage ce que tu réussis et rapproche ce que tu oublies, avec 60 jours au plus entre deux révisions. Tu peux changer à tout moment : ton historique reste intact.',
  failed:'Le choix n’a pas pu être enregistré sur cet appareil.',limit:'Estimations calculées sur cet appareil avec un modèle général de mémoire (FSRS), non calibré sur le Coran. Ce n’est pas une certification de ta mémorisation.',
  unavailable:'Les estimations sont indisponibles pour le moment. Tu peux toujours pratiquer librement.',empty:'Réussis un premier verset en mémorisation pour voir tes estimations ici.',
  tracked:'Versets suivis : {tracked} · souvenir estimé : {average} en moyenne',solid:'Solides : {count}',building:'En cours : {count}',fragile:'Fragiles : {count}',
  consolidate:'Sourates à consolider',consolidateRow:'{name} · fragiles : {count} · souvenir estimé : {average}',forecast:'Révisions prévues sur 4 semaines',week:'Du {from} au {to} : {count}',forecastNote:'Dates déjà connues seulement : chaque révision en crée une nouvelle.',
  catchUp:'Rattraper mes révisions',capacity:'Versets révisés par jour',due:'À revoir : {due}, dont en retard : {overdue}.',noDue:'Aucune révision à rattraper.',today:'À ce rythme, tu peux être à jour aujourd’hui.',finish:'À ce rythme, tu serais à jour vers le {date}.',never:'À ce rythme, le retard ne se résorbe pas en 60 jours. Augmente ce nombre ou apprends moins de nouveaux versets.',first:'Les plus fragiles d’abord : {verses}',
  consolidation:'Consolider une sourate achevée',consolidationHelp:'Réciter à nouveau, d’une traite, le groupe de versets où se trouvent tes versets les plus fragiles.',consolidationClassic:'Avec le calendrier classique, cela ne change aucune date.',
  passages:'Réviser par passages',passagesHelp:'Un passage réussi sans aide renouvelle chacun de ses versets déjà appris.',prepare:'Préparer {name}, versets {from} à {to}',open:'Ouvrir {name} pour les versets {from} à {to}'},
 en:{title:'My memory, verse by verse',choice:'Review calendar',classic:'Classic: 1, 3, 7, 14, then 30 days',adaptive90:'Adaptive: based on my results',adaptive95:'Reinforced adaptive: more frequent reviews',
  help:'The adaptive calendar spaces out what you succeed at and brings back what you forget, with at most 60 days between two reviews. You can change at any time: your history stays intact.',
  failed:'Your choice could not be saved on this device.',limit:'Estimates calculated on this device with a general memory model (FSRS), not calibrated on the Quran. This does not certify your memorization.',
  unavailable:'Estimates are not available right now. You can still practise freely.',empty:'Complete a first verse from memory to see your estimates here.',
  tracked:'Verses tracked: {tracked} · estimated recall: {average} on average',solid:'Solid: {count}',building:'In progress: {count}',fragile:'Fragile: {count}',
  consolidate:'Surahs to strengthen',consolidateRow:'{name} · fragile: {count} · estimated recall: {average}',forecast:'Reviews planned over 4 weeks',week:'{from} to {to}: {count}',forecastNote:'Known dates only: each review creates a new one.',
  catchUp:'Catch up on my reviews',capacity:'Verses reviewed per day',due:'To review: {due}, of which overdue: {overdue}.',noDue:'No review to catch up on.',today:'At this pace, you can be up to date today.',finish:'At this pace, you would be up to date around {date}.',never:'At this pace, the backlog does not clear within 60 days. Raise this number or learn fewer new verses.',first:'Most fragile first: {verses}',
  consolidation:'Strengthen a completed surah',consolidationHelp:'Recite again, in one go, the group of verses holding your most fragile ones.',consolidationClassic:'With the classic calendar, this changes no date.',
  passages:'Review by passages',passagesHelp:'A passage completed without help renews each of its verses already learned.',prepare:'Prepare {name}, verses {from} to {to}',open:'Open {name} for verses {from} to {to}'},
 tr:{title:'Ayet ayet hafızam',choice:'Tekrar takvimi',classic:'Klasik: 1, 3, 7, 14, sonra 30 gün',adaptive90:'Uyarlanan: sonuçlarıma göre',adaptive95:'Güçlendirilmiş uyarlanan: daha sık tekrar',
  help:'Uyarlanan takvim başardığın ayetlerin arasını açar, unuttuklarını yakınlaştırır; iki tekrar arası en fazla 60 gündür. İstediğin zaman değiştirebilirsin: geçmişin olduğu gibi kalır.',
  failed:'Seçimin bu cihaza kaydedilemedi.',limit:'Tahminler bu cihazda, Kur’an’a göre ayarlanmamış genel bir hafıza modeliyle (FSRS) hesaplanır. Ezberini belgelemez.',
  unavailable:'Tahminler şu anda kullanılamıyor. Serbest çalışmaya devam edebilirsin.',empty:'Tahminlerini burada görmek için ezberden ilk ayetini tamamla.',
  tracked:'Takip edilen ayet: {tracked} · tahmini hatırlama: ortalama {average}',solid:'Sağlam: {count}',building:'Gelişen: {count}',fragile:'Zayıf: {count}',
  consolidate:'Pekiştirilecek sureler',consolidateRow:'{name} · zayıf: {count} · tahmini hatırlama: {average}',forecast:'4 haftalık planlı tekrarlar',week:'{from} – {to}: {count}',forecastNote:'Yalnızca bilinen tarihler: her tekrar yeni bir tarih oluşturur.',
  catchUp:'Tekrarlarımı yetiştir',capacity:'Günde tekrar edilen ayet',due:'Tekrar edilecek: {due}, gecikmiş: {overdue}.',noDue:'Yetiştirilecek tekrar yok.',today:'Bu tempoda bugün tamamlayabilirsin.',finish:'Bu tempoda yaklaşık {date} tarihinde tamamlarsın.',never:'Bu tempoda birikme 60 günde bitmiyor. Bu sayıyı artır veya daha az yeni ayet ezberle.',first:'Önce en zayıf olanlar: {verses}',
  consolidation:'Tamamlanan sureyi pekiştir',consolidationHelp:'En zayıf ayetlerinin bulunduğu ayet grubunu ara vermeden yeniden oku.',consolidationClassic:'Klasik takvimde bu hiçbir tarihi değiştirmez.',
  passages:'Bölüm bölüm tekrar',passagesHelp:'Yardımsız tamamlanan bir bölüm, içindeki ezberlenmiş her ayeti yeniler.',prepare:'{name}, {from}–{to}. ayetleri hazırla',open:'{from}–{to}. ayetler için {name} suresini aç'},
 de:{title:'Mein Gedächtnis, Vers für Vers',choice:'Wiederholungskalender',classic:'Klassisch: 1, 3, 7, 14, dann 30 Tage',adaptive90:'Angepasst: nach meinen Ergebnissen',adaptive95:'Verstärkt angepasst: häufigere Wiederholungen',
  help:'Der angepasste Kalender vergrößert den Abstand bei Erfolgen und holt Vergessenes früher zurück, mit höchstens 60 Tagen zwischen zwei Wiederholungen. Du kannst jederzeit wechseln: Dein Verlauf bleibt erhalten.',
  failed:'Deine Auswahl konnte auf diesem Gerät nicht gespeichert werden.',limit:'Schätzungen, auf diesem Gerät mit einem allgemeinen Gedächtnismodell (FSRS) berechnet, das nicht auf den Koran abgestimmt ist. Kein Nachweis deines Auswendiglernens.',
  unavailable:'Die Schätzungen sind derzeit nicht verfügbar. Du kannst weiterhin frei üben.',empty:'Schließe einen ersten Vers auswendig ab, um deine Schätzungen hier zu sehen.',
  tracked:'Verfolgte Verse: {tracked} · geschätzte Erinnerung: im Schnitt {average}',solid:'Gefestigt: {count}',building:'Im Aufbau: {count}',fragile:'Unsicher: {count}',
  consolidate:'Suren zum Festigen',consolidateRow:'{name} · unsicher: {count} · geschätzte Erinnerung: {average}',forecast:'Geplante Wiederholungen in 4 Wochen',week:'{from} bis {to}: {count}',forecastNote:'Nur bekannte Termine: Jede Wiederholung erzeugt einen neuen.',
  catchUp:'Wiederholungen aufholen',capacity:'Wiederholte Verse pro Tag',due:'Zu wiederholen: {due}, davon überfällig: {overdue}.',noDue:'Keine Wiederholung aufzuholen.',today:'In diesem Tempo kannst du heute auf dem Stand sein.',finish:'In diesem Tempo wärst du etwa am {date} auf dem Stand.',never:'In diesem Tempo wird der Rückstand in 60 Tagen nicht abgebaut. Erhöhe diese Zahl oder lerne weniger neue Verse.',first:'Die unsichersten zuerst: {verses}',
  consolidation:'Eine abgeschlossene Sure festigen',consolidationHelp:'Rezitiere die Versgruppe mit deinen unsichersten Versen noch einmal am Stück.',consolidationClassic:'Im klassischen Kalender ändert das keinen Termin.',
  passages:'In Abschnitten wiederholen',passagesHelp:'Ein ohne Hilfe geschaffter Abschnitt erneuert jeden seiner bereits gelernten Verse.',prepare:'{name}, Verse {from} bis {to} vorbereiten',open:'{name} für die Verse {from} bis {to} öffnen'},
 ar:{title:'حفظي آيةً آية',choice:'تقويم المراجعة',classic:'الأساسي: 1 و3 و7 و14 ثم 30 يومًا',adaptive90:'المتكيّف: حسب نتائجي',adaptive95:'المتكيّف المكثّف: مراجعات أكثر',
  help:'يباعد التقويم المتكيّف بين مراجعات ما أتقنته ويقرّب ما نسيته، على ألا يزيد الفاصل بين مراجعتين على 60 يومًا. يمكنك التغيير في أي وقت، ويبقى سجلك كما هو.',
  failed:'تعذّر حفظ اختيارك على هذا الجهاز.',limit:'تقديرات تُحسب على هذا الجهاز بنموذج عام للذاكرة (FSRS) غير مضبوط على القرآن، وليست شهادة على حفظك.',
  unavailable:'التقديرات غير متاحة الآن. لا يزال بإمكانك التدرب بحرية.',empty:'أتمّ أول آية من حفظك لتظهر تقديراتك هنا.',
  tracked:'الآيات المتابَعة: {tracked} · التذكّر المقدّر: {average} في المتوسط',solid:'راسخة: {count}',building:'قيد التثبيت: {count}',fragile:'ضعيفة: {count}',
  consolidate:'سور تحتاج إلى تثبيت',consolidateRow:'{name} · ضعيفة: {count} · التذكّر المقدّر: {average}',forecast:'المراجعات المقررة خلال 4 أسابيع',week:'من {from} إلى {to}: {count}',forecastNote:'المواعيد المعروفة فقط، فكل مراجعة تنشئ موعدًا جديدًا.',
  catchUp:'استدراك مراجعاتي',capacity:'عدد الآيات المراجَعة يوميًا',due:'للمراجعة: {due}، منها متأخرة: {overdue}.',noDue:'لا توجد مراجعات متأخرة.',today:'بهذه الوتيرة يمكنك إتمامها اليوم.',finish:'بهذه الوتيرة تُتمّها نحو {date}.',never:'بهذه الوتيرة لا ينتهي المتأخر خلال 60 يومًا. زد هذا العدد أو احفظ آيات جديدة أقل.',first:'الأضعف أولًا: {verses}',
  consolidation:'تثبيت سورة مكتملة',consolidationHelp:'أعد تلاوة مجموعة الآيات التي فيها أضعف آياتك دفعة واحدة.',consolidationClassic:'في التقويم الأساسي لا يغيّر ذلك أي موعد.',
  passages:'المراجعة بالمقاطع',passagesHelp:'إتمام مقطع دون مساعدة يجدّد كل آية محفوظة فيه.',prepare:'تحضير {name}، الآيات {from} إلى {to}',open:'فتح {name} للآيات {from} إلى {to}'}
};
export const MEMORY_COPY=copy;
export function hafizMemoryText(lang,key,params={}){
 const locale=Object.hasOwn(copy,lang)?lang:'fr';
 return (copy[locale][key]??'').replace(/\{(\w+)\}/g,(_,name)=>Number.isFinite(params[name])?
  new Intl.NumberFormat(locale).format(params[name]):typeof params[name]==='string'?params[name]:'');
}
// Kept by the panel between two renders, never stored.
export const memoryViewState=()=>({open:false,capacity:DEFAULT_REVIEW_CAPACITY,failed:false});

export function renderHafizMemory(parent,{doc,storage,lang,view,reference,names,busy,prepare,openSurah,say,refresh}){
 const text=(key,params)=>hafizMemoryText(lang,key,params),read=()=>readHafizMemoryPlan(storage(),{current:reference(),capacity:view.capacity});
 const add=(tag,value,to)=>{const el=doc.createElement(tag);el.textContent=value;to.append(el);return el;};
 const date=day=>new Intl.DateTimeFormat(lang,{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
 const percent=value=>new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:0}).format(value);
 const surahName=n=>names.get(n)??String(n),number=new Intl.NumberFormat(lang);
 const box=add('details','',parent);box.id='noor-hafiz-memory';box.open=view.open;
 box.style.cssText='border-top:1px solid #b89a56;padding:8px 0;margin-top:8px;overflow-wrap:anywhere';
 const title=add('summary',text('title'),box);title.dataset.reviewFocus='hafiz-memory';
 box.addEventListener('toggle',()=>{if(box.isConnected)view.open=box.open;});
 const choose=(id,caption,values,value,label,change)=>{
  const field=add('label',caption,box),select=doc.createElement('select');select.id=id;select.dataset.reviewFocus=id;field.htmlFor=id;
  select.style.cssText='display:block;max-width:100%;margin:4px 0';
  for(const v of values)add('option',label(v),select).value=String(v);
  select.value=String(value);box.append(select);select.addEventListener('change',()=>change(select.value));return select;
 };
 let schedule='classic';try{schedule=readHafizSchedule(storage());}catch{}
 choose('hafiz-schedule',text('choice'),HAFIZ_SCHEDULES,schedule,v=>text(v),value=>{
  let saved=false;try{saved=saveHafizSchedule(storage(),value);}catch{}
  view.failed=!saved;refresh();
 });
 if(view.failed)add('p',text('failed'),box).setAttribute('role','alert');
 view.failed=false;
 add('p',text('help'),box).dataset.reviewHelp='';
 let plan=null;try{plan=read();}catch{}
 if(!plan){add('p',text('unavailable'),box);return box;}
 const {summary,catchUp,forecast}=plan;
 if(!summary.tracked){add('p',text('empty'),box);return box;}
 add('p',text('tracked',{...summary,average:percent(summary.average)}),box).dataset.hafizMemorySummary='';
 for(const band of ['solid','building','fragile']){
  const label=text(band,{count:summary[band]}),line=add('p',label,box),bar=doc.createElement('progress');
  line.style.margin='4px 0 0';bar.max=summary.tracked;bar.value=summary[band];bar.style.width='100%';bar.setAttribute('aria-label',label);bar.dataset.memoryBand=band;box.append(bar);
 }
 add('small',text('limit'),box).style.display='block';
 if(summary.toConsolidate.length){
  add('h4',text('consolidate'),box);const list=add('ul','',box);list.dataset.hafizConsolidate='';
  for(const c of summary.toConsolidate)add('li',text('consolidateRow',{name:surahName(c.surah),count:c.fragile,average:percent(c.average)}),list);
 }
 add('h4',text('catchUp'),box);
 if(!catchUp.due)add('p',text('noDue'),box);
 else{
  add('p',text('due',catchUp),box).dataset.hafizCatchUp='';
  choose('hafiz-capacity',text('capacity'),REVIEW_CAPACITIES,view.capacity,v=>number.format(v),value=>{
   if(!REVIEW_CAPACITIES.includes(Number(value)))return;
   view.capacity=Number(value);refresh();
  });
  add('p',catchUp.finish===null?text('never'):catchUp.finish===plan.day?text('today'):text('finish',{date:date(catchUp.finish)}),box).dataset.hafizCatchUpFinish='';
  const verses=new Intl.ListFormat(lang,{style:'short',type:'conjunction'}).format(catchUp.first.slice(0,5).map(v=>number.format(v.surah)+':'+number.format(v.ayah)));
  add('p',text('first',{verses}),box);
 }
 const offer=(kind,rows,title,help)=>{
  if(!rows.length)return;
  add('h4',text(title),box);add('p',help,box).dataset.reviewHelp='';
  for(const p of rows){
   const here=p.surah===reference().surah,params={name:surahName(p.surah),from:p.ayah,to:p.endAyah};
   const button=add('button',text(here?'prepare':'open',params),box);button.type='button';button.className='outline';
   button.dataset.reviewFocus='hafiz-'+kind+'-'+p.surah+'-'+p.ayah;button.dataset.hafizOffer=kind;
   button.addEventListener('click',()=>{
    if(busy()){say('reviewPlanBusy');return;}
    // Recompute at the tap: another tab, a new day or a new attempt may have changed it.
    let fresh=null;try{fresh=read();}catch{}
    if(fresh?.day!==plan.day||!fresh[kind].some(x=>JSON.stringify(x)===JSON.stringify(p))){refresh();say('coachChanged');return;}
    if(p.surah!==reference().surah){openSurah(p.surah);return;}
    prepare({surah:p.surah,ayah:p.ayah,endAyah:p.endAyah});
   });
  }
 };
 offer('passages',plan.passages,'passages',text('passagesHelp'));
 offer('consolidation',plan.consolidation,'consolidation',text('consolidationHelp')+(schedule==='classic'?' '+text('consolidationClassic'):''));
 add('h4',text('forecast'),box);const list=add('ul','',box);list.dataset.hafizForecast='';
 for(const w of forecast)add('li',text('week',{from:date(w.from),to:date(w.to),count:w.count}),list);
 add('small',text('forecastNote'),box).style.display='block';
 return box;
}
