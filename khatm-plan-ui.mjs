// Personal Khatm controls and explanations, in five languages. Saves only the
// reader's own choices. Hafiz reviews are shown beside reading, never mixed.
import {khatmDayNumber,readKhatmProgram,saveKhatmGoal,saveKhatmTarget,confirmKhatmPages,undoKhatmPages,khatmDuration,dueOnPages} from './khatm-plan.mjs';
import {readHafizCalendarRows} from './hafiz-review-availability.mjs';

const copy={
 fr:{title:'Mon programme personnalisé',mode:'Mon objectif',date:'Finir à une date',pace:'Lire un nombre de pages par jour',perDay:'Pages par jour prévu',max:'Maximum par jour (facultatif)',rest:'Jours sans lecture prévue',
  catchUp:'Après des jours manqués',spread:'Répartir jusqu’à la date',fast:'Rattraper plus vite',auto:'Adapter la date à mon rythme réel',autoHelp:'Si la part du jour dépasse de plus de 20 % ce que tu lis d’habitude, la date recule et l’effort reste stable.',
  failed:'Ce choix n’a pas pu être enregistré sur cet appareil.',allRest:'Garde au moins un jour de lecture.',to:'Jusqu’à la page (facultatif)',when:'Jour de lecture',today:'Aujourd’hui',yesterday:'Hier',badRange:'Choisis des pages entre 1 et 604, dans l’ordre.',
  added:'Pages ajoutées : {count}.',already:'Ces pages étaient déjà confirmées.',undo:'Annuler la dernière confirmation ({pages})',undone:'Confirmation annulée.',changed:'Ta progression a changé. Vérifie avant de recommencer.',
  choose:'Choisis une durée ou une date de fin pour obtenir une proposition chaque jour.',restToday:'Aucune lecture prévue aujourd’hui. Si tu lis quand même, tes pages comptent.',paceDate:'À {count} pages par jour prévu, tu finirais vers le {date}. Un jour manqué décale la date, sans retard à rattraper.',
  extended:'Pour rester à {count} pages par jour, la fin passe du {from} au {to}. Elle se rapproche si tu lis davantage.',overdue:'La date choisie est passée. Tes pages restent confirmées : choisis une nouvelle date.',behind:'Écart avec un rythme régulier : {count} pages, déjà prises en compte dans la proposition.',missed:'Jours prévus sans page confirmée, sur 7 jours : {days}.',hint:'Si tu as lu hier, tu peux encore le confirmer.',
  real:'Ton rythme réel : {average} pages par jour prévu.',unknown:'Ton rythme réel s’affichera après trois jours de suivi.',week:'7 derniers jours : {week} pages, jours de lecture : {days}.',projection:'À ce rythme, tu finirais vers le {date}.',adopt:'Choisir le {date} comme nouvelle date',
  hafiz:'Lire et mémoriser',due:'Révisions Hafiz à faire : {count}.',onPages:'Dans les pages proposées aujourd’hui : {verses}.',balance:'Si le temps manque, commence par tes révisions : la lecture se répartit sur les jours suivants.',none:'Aucune révision Hafiz à faire aujourd’hui.',hafizUnknown:'Les révisions Hafiz sont indisponibles pour le moment.',
  separate:'Deux suivis séparés : lire une page ne valide aucune mémorisation, et réciter de mémoire ne confirme aucune page.',openHafiz:'Ouvrir mes révisions Hafiz',noor:'Lecture du jour (Khatm) : {done} / {target} pages.',noorRest:'Lecture (Khatm) : aucun objectif aujourd’hui.',noorDone:'Lecture intégrale terminée.',openKhatm:'Ouvrir mon Khatm'},
 en:{title:'My personal plan',mode:'My goal',date:'Finish by a date',pace:'Read a number of pages per day',perDay:'Pages per planned day',max:'Daily maximum (optional)',rest:'Days without planned reading',
  catchUp:'After missed days',spread:'Spread until the date',fast:'Catch up faster',auto:'Adapt the date to my real pace',autoHelp:'If the daily share is more than 20% above what you usually read, the date moves back and the effort stays steady.',
  failed:'This choice could not be saved on this device.',allRest:'Keep at least one reading day.',to:'Up to page (optional)',when:'Reading day',today:'Today',yesterday:'Yesterday',badRange:'Choose pages between 1 and 604, in order.',
  added:'Pages added: {count}.',already:'These pages were already confirmed.',undo:'Undo the last confirmation ({pages})',undone:'Confirmation undone.',changed:'Your progress has changed. Check it before trying again.',
  choose:'Choose a length or an end date to get a suggestion each day.',restToday:'No reading planned today. If you read anyway, your pages count.',paceDate:'At {count} pages per planned day, you would finish around {date}. A missed day moves the date, with nothing to catch up.',
  extended:'To stay at {count} pages per day, the end moves from {from} to {to}. It comes closer if you read more.',overdue:'The chosen date has passed. Your pages stay confirmed: choose a new date.',behind:'Gap from an even pace: {count} pages, already included in the suggestion.',missed:'Planned days without a confirmed page, over 7 days: {days}.',hint:'If you read yesterday, you can still confirm it.',
  real:'Your real pace: {average} pages per planned day.',unknown:'Your real pace will appear after three tracked days.',week:'Last 7 days: {week} pages, reading days: {days}.',projection:'At this pace, you would finish around {date}.',adopt:'Choose {date} as the new date',
  hafiz:'Reading and memorizing',due:'Hafiz reviews due: {count}.',onPages:'On today’s suggested pages: {verses}.',balance:'If time is short, start with your reviews: reading spreads over the following days.',none:'No Hafiz review due today.',hafizUnknown:'Hafiz reviews are not available right now.',
  separate:'Tracked separately: reading a page does not validate any memorization, and reciting from memory does not confirm any page.',openHafiz:'Open my Hafiz reviews',noor:'Today’s reading (Khatm): {done} / {target} pages.',noorRest:'Reading (Khatm): no goal today.',noorDone:'Complete reading finished.',openKhatm:'Open my Khatm'},
 tr:{title:'Kişisel programım',mode:'Hedefim',date:'Bir tarihe kadar bitirmek',pace:'Günde belirli sayıda sayfa okumak',perDay:'Planlı günde sayfa',max:'Günlük en fazla (isteğe bağlı)',rest:'Okuma planlanmayan günler',
  catchUp:'Kaçırılan günlerden sonra',spread:'Tarihe kadar dağıt',fast:'Daha hızlı telafi et',auto:'Tarihi gerçek tempoma uyarla',autoHelp:'Günlük pay alıştığından %20’den fazla yüksek olursa tarih ileri alınır, çaba sabit kalır.',
  failed:'Bu seçim bu cihaza kaydedilemedi.',allRest:'En az bir okuma günü bırak.',to:'Şu sayfaya kadar (isteğe bağlı)',when:'Okuma günü',today:'Bugün',yesterday:'Dün',badRange:'1 ile 604 arasında, sırayla sayfa seç.',
  added:'Eklenen sayfa: {count}.',already:'Bu sayfalar zaten onaylanmıştı.',undo:'Son onayı geri al ({pages})',undone:'Onay geri alındı.',changed:'İlerlemen değişti. Yeniden denemeden önce kontrol et.',
  choose:'Her gün öneri almak için bir süre veya bitiş tarihi seç.',restToday:'Bugün okuma planlanmadı. Yine de okursan sayfaların sayılır.',paceDate:'Planlı günde {count} sayfayla yaklaşık {date} tarihinde bitirirsin. Kaçırılan gün tarihi kaydırır, telafi gerekmez.',
  extended:'Günde {count} sayfada kalmak için bitiş {from} tarihinden {to} tarihine geçer. Daha çok okursan yaklaşır.',overdue:'Seçilen tarih geçti. Sayfaların onaylı kalır: yeni bir tarih seç.',behind:'Düzenli tempoya göre fark: {count} sayfa, öneriye zaten dahil.',missed:'Son 7 günde onaylı sayfası olmayan planlı günler: {days}.',hint:'Dün okuduysan hâlâ onaylayabilirsin.',
  real:'Gerçek tempon: planlı günde {average} sayfa.',unknown:'Gerçek tempon üç günlük takipten sonra görünür.',week:'Son 7 gün: {week} sayfa, okuma günü: {days}.',projection:'Bu tempoyla yaklaşık {date} tarihinde bitirirsin.',adopt:'Yeni tarih olarak {date} seç',
  hafiz:'Okumak ve ezberlemek',due:'Yapılacak hafızlık tekrarı: {count}.',onPages:'Bugün önerilen sayfalarda: {verses}.',balance:'Zaman azsa önce tekrarlarını yap: okuma sonraki günlere dağılır.',none:'Bugün yapılacak hafızlık tekrarı yok.',hafizUnknown:'Hafızlık tekrarları şu anda kullanılamıyor.',
  separate:'Ayrı takip edilir: bir sayfayı okumak ezberi onaylamaz, ezberden okumak da sayfa onaylamaz.',openHafiz:'Hafızlık tekrarlarımı aç',noor:'Bugünkü okuma (hatim): {done} / {target} sayfa.',noorRest:'Okuma (hatim): bugün hedef yok.',noorDone:'Hatim tamamlandı.',openKhatm:'Hatmimi aç'},
 de:{title:'Mein persönlicher Plan',mode:'Mein Ziel',date:'Bis zu einem Datum fertig werden',pace:'Eine Anzahl Seiten pro Tag lesen',perDay:'Seiten pro geplantem Tag',max:'Tägliches Maximum (optional)',rest:'Tage ohne geplantes Lesen',
  catchUp:'Nach verpassten Tagen',spread:'Bis zum Datum verteilen',fast:'Schneller aufholen',auto:'Datum an mein echtes Tempo anpassen',autoHelp:'Liegt der Tagesanteil mehr als 20 % über deinem üblichen Lesen, verschiebt sich das Datum und der Aufwand bleibt gleich.',
  failed:'Diese Auswahl konnte auf diesem Gerät nicht gespeichert werden.',allRest:'Behalte mindestens einen Lesetag.',to:'Bis Seite (optional)',when:'Lesetag',today:'Heute',yesterday:'Gestern',badRange:'Wähle Seiten zwischen 1 und 604 in der richtigen Reihenfolge.',
  added:'Hinzugefügte Seiten: {count}.',already:'Diese Seiten waren bereits bestätigt.',undo:'Letzte Bestätigung zurücknehmen ({pages})',undone:'Bestätigung zurückgenommen.',changed:'Dein Fortschritt hat sich geändert. Prüfe ihn, bevor du es erneut versuchst.',
  choose:'Wähle eine Dauer oder ein Enddatum, um täglich einen Vorschlag zu erhalten.',restToday:'Heute ist kein Lesen geplant. Liest du trotzdem, zählen deine Seiten.',paceDate:'Mit {count} Seiten pro geplantem Tag wärst du etwa am {date} fertig. Ein verpasster Tag verschiebt das Datum, ohne Rückstand.',
  extended:'Um bei {count} Seiten pro Tag zu bleiben, verschiebt sich das Ende vom {from} auf den {to}. Liest du mehr, rückt es näher.',overdue:'Das gewählte Datum ist vorbei. Deine Seiten bleiben bestätigt: Wähle ein neues Datum.',behind:'Abstand zu einem gleichmäßigen Tempo: {count} Seiten, im Vorschlag bereits berücksichtigt.',missed:'Geplante Tage ohne bestätigte Seite in 7 Tagen: {days}.',hint:'Hast du gestern gelesen, kannst du es noch bestätigen.',
  real:'Dein echtes Tempo: {average} Seiten pro geplantem Tag.',unknown:'Dein echtes Tempo erscheint nach drei erfassten Tagen.',week:'Letzte 7 Tage: {week} Seiten, Lesetage: {days}.',projection:'In diesem Tempo wärst du etwa am {date} fertig.',adopt:'{date} als neues Datum wählen',
  hafiz:'Lesen und Auswendiglernen',due:'Fällige Hafiz-Wiederholungen: {count}.',onPages:'Auf den heute vorgeschlagenen Seiten: {verses}.',balance:'Ist die Zeit knapp, beginne mit den Wiederholungen: Das Lesen verteilt sich auf die nächsten Tage.',none:'Heute ist keine Hafiz-Wiederholung fällig.',hafizUnknown:'Die Hafiz-Wiederholungen sind derzeit nicht verfügbar.',
  separate:'Getrennt erfasst: Eine gelesene Seite bestätigt kein Auswendiglernen, und auswendiges Rezitieren bestätigt keine Seite.',openHafiz:'Meine Hafiz-Wiederholungen öffnen',noor:'Heutiges Lesen (Khatm): {done} / {target} Seiten.',noorRest:'Lesen (Khatm): heute kein Ziel.',noorDone:'Vollständige Lesung abgeschlossen.',openKhatm:'Meinen Khatm öffnen'},
 ar:{title:'برنامجي الشخصي',mode:'هدفي',date:'الإتمام في تاريخ محدد',pace:'قراءة عدد من الصفحات يوميًا',perDay:'الصفحات في كل يوم مقرّر',max:'الحد الأقصى يوميًا (اختياري)',rest:'أيام بلا قراءة مقرّرة',
  catchUp:'بعد الأيام الفائتة',spread:'التوزيع حتى التاريخ',fast:'الاستدراك أسرع',auto:'تكييف التاريخ مع وتيرتي الفعلية',autoHelp:'إذا زاد نصيب اليوم بأكثر من 20٪ على ما تقرؤه عادةً يتأخر التاريخ ويبقى الجهد ثابتًا.',
  failed:'تعذّر حفظ هذا الاختيار على هذا الجهاز.',allRest:'أبقِ يومًا واحدًا للقراءة على الأقل.',to:'حتى الصفحة (اختياري)',when:'يوم القراءة',today:'اليوم',yesterday:'أمس',badRange:'اختر صفحات بين 1 و604 بالترتيب.',
  added:'الصفحات المضافة: {count}.',already:'هذه الصفحات مؤكّدة من قبل.',undo:'التراجع عن آخر تأكيد ({pages})',undone:'تم التراجع عن التأكيد.',changed:'تغيّر تقدّمك. تحقّق منه قبل المحاولة من جديد.',
  choose:'اختر مدة أو تاريخ إتمام لتحصل على اقتراح كل يوم.',restToday:'لا قراءة مقرّرة اليوم. وإن قرأت فستُحتسب صفحاتك.',paceDate:'بمعدل {count} صفحات في كل يوم مقرّر تُتمّ نحو {date}. اليوم الفائت يؤخّر التاريخ دون أن يتراكم عليك شيء.',
  extended:'للبقاء عند {count} صفحات يوميًا ينتقل الإتمام من {from} إلى {to}. ويقترب إذا قرأت أكثر.',overdue:'انقضى التاريخ المختار. تبقى صفحاتك مؤكّدة: اختر تاريخًا جديدًا.',behind:'الفارق عن الوتيرة المنتظمة: {count} صفحات، وهي محسوبة في الاقتراح.',missed:'أيام مقرّرة دون صفحة مؤكّدة خلال 7 أيام: {days}.',hint:'إن قرأت أمس فلا يزال بإمكانك تأكيد ذلك.',
  real:'وتيرتك الفعلية: {average} صفحات في كل يوم مقرّر.',unknown:'تظهر وتيرتك الفعلية بعد ثلاثة أيام من المتابعة.',week:'آخر 7 أيام: {week} صفحات، أيام القراءة: {days}.',projection:'بهذه الوتيرة تُتمّ نحو {date}.',adopt:'اختيار {date} تاريخًا جديدًا',
  hafiz:'القراءة والحفظ',due:'مراجعات الحفظ المستحقّة: {count}.',onPages:'في الصفحات المقترحة اليوم: {verses}.',balance:'إذا ضاق الوقت فابدأ بالمراجعة، فالقراءة تتوزّع على الأيام التالية.',none:'لا مراجعات حفظ مستحقّة اليوم.',hafizUnknown:'مراجعات الحفظ غير متاحة الآن.',
  separate:'متابعتان منفصلتان: قراءة صفحة لا تثبت حفظًا، والتسميع من الحفظ لا يؤكّد صفحة.',openHafiz:'فتح مراجعات الحفظ',noor:'قراءة اليوم (الختمة): {done} / {target} صفحات.',noorRest:'القراءة (الختمة): لا هدف اليوم.',noorDone:'اكتملت الختمة.',openKhatm:'فتح ختمتي'}
};
export const KHATM_COPY=copy;
export function khatmText(lang,key,params={}){
 const locale=Object.hasOwn(copy,lang)?lang:'fr';
 return (copy[locale][key]??'').replace(/\{(\w+)\}/g,(_,name)=>Number.isFinite(params[name])?
  new Intl.NumberFormat(locale,{maximumFractionDigits:1}).format(params[name]):typeof params[name]==='string'?params[name]:'');
}
export const KHATM_RENDERED='noor-khatm-rendered';
// One line for Noor: reading stays a separate, factual reminder.
export function khatmTodayText(lang,program){
 const f=program?.forecast;
 return !f?null:f.complete?khatmText(lang,'noorDone'):!f.dailyTarget?khatmText(lang,f.overdue?'overdue':'noorRest'):khatmText(lang,'noor',{done:f.doneToday,target:f.dailyTarget});
}
export function renderNoorKhatm(box,{storage,language,today}){
 const lang=language(),line=khatmTodayText(lang,readKhatmProgram(storage,{today}));
 box.replaceChildren();box.hidden=!line;if(!line)return;
 const text=document.createElement('p'),open=document.createElement('button');text.textContent=line;
 open.type='button';open.className='outline';open.textContent=khatmText(lang,'openKhatm');open.dataset.reviewFocus='noor-khatm-open';open.onclick=()=>openKhatmPanel();
 box.append(text,open);
}
export function openKhatmPanel(doc=document){
 doc.querySelector('[data-tab="quran"]')?.click();
 for(const id of ['quran-tools','quran-daily-goals']){const d=doc.getElementById(id);if(d)d.open=true;}
 const target=doc.getElementById('noor-khatm-plan');if(!target)return;
 requestAnimationFrame(()=>{const h=target.querySelector('h4');h.tabIndex=-1;h.focus({preventScroll:true});h.scrollIntoView({block:'start'});});
}
function openHafizPanel(){
 document.querySelector('[data-tab="self-training"]')?.click();
 const panel=document.getElementById('deen-review-plan');if(!panel)return;
 panel.open=true;document.dispatchEvent(new CustomEvent('noor-recite-open',{detail:{view:'path'}}));
 requestAnimationFrame(()=>{const s=panel.querySelector(':scope > summary');s?.focus({preventScroll:true});s?.scrollIntoView({block:'start'});});
}

export function mountKhatmPlan({storage,language,today,refresh,visible}){
 const el=(tag,props={})=>Object.assign(document.createElement(tag),props),t=(key,params)=>khatmText(language(),key,params);
 const shape=new Map(),show=(node,on)=>{
  if(!shape.has(node))shape.set(node,node.style.display);
  node.hidden=!on;node.style.setProperty('display',on?shape.get(node):'none',on?'':'important');
 };
 const field=(node,parent)=>{const label=el('label'),name=el('span');label.style.cssText='display:block;margin:10px 0';name.style.display='block';node.style.cssText='display:block;width:100%;max-width:100%;box-sizing:border-box';label.append(name,node);parent.append(label);return {label,name,node};};
 const date=day=>new Intl.DateTimeFormat(language(),{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z'));
 const number=n=>new Intl.NumberFormat(language()).format(n);
 const pages=(from,to)=>from===to?number(from):number(from)+'–'+number(to);
 // Confirmation extras: a whole range, yesterday's reading, and undo.
 const entry=el('div');entry.id='noor-khatm-entry';
 const to=field(el('input',{type:'number',min:'1',max:'604',step:'1',id:'quran-khatm-to'}),entry),when=field(el('select',{id:'quran-khatm-when'}),entry);
 for(const v of ['today','yesterday'])when.node.append(el('option',{value:v}));
 const result=el('div'),message=el('p',{id:'quran-khatm-entry-status'}),undo=el('button',{type:'button',className:'outline',id:'quran-khatm-undo'});
 message.setAttribute('role','status');result.append(undo,message);
 let said=null,undoable=null;const say=(key,params)=>{said=key?[key,params]:null;message.textContent=key?t(key,params):'';};
 const clearEntry=()=>{to.node.value='';when.node.value='today';};
 function confirm(from){
  const end=to.node.value===''?from:Number(to.node.value);
  if(![from,end].every(n=>Number.isInteger(n)&&n>=1&&n<=604)||end<from){say('badRange');return;}
  const now=today(),day=when.node.value==='yesterday'?new Date((khatmDayNumber(now)-1)*86400000).toISOString().slice(0,10):now;
  const {added}=confirmKhatmPages(storage,{from,to:end,today:now,day});
  say(added?'added':'already',{count:added});clearEntry();
 }
 undo.onclick=()=>{
  try{undoKhatmPages(storage,{today:today(),expected:undoable});say('undone');}catch{say('changed');}
  refresh();
  if(undo.hidden)to.node.focus({preventScroll:true});
 };
 // Goal and explanations.
 const root=el('section');root.id='noor-khatm-plan';root.style.cssText='border-top:1px solid #b89a56;padding-top:8px;margin-top:12px;overflow-wrap:anywhere';
 const title=el('h4'),notes=el('div'),adopt=el('button',{type:'button',className:'outline',id:'khatm-adopt'}),settings=el('div'),settingsStatus=el('p'),hafiz=el('div');
 notes.id='khatm-notes';hafiz.id='khatm-hafiz';settingsStatus.setAttribute('role','alert');
 root.append(title,notes,adopt,settings,settingsStatus,hafiz);root.setAttribute('aria-labelledby',title.id='khatm-plan-title');
 const mode=field(el('select',{id:'khatm-mode'}),settings),perDay=field(el('input',{type:'number',min:'1',max:'604',step:'1',id:'khatm-per-day'}),settings);
 const max=field(el('input',{type:'number',min:'1',max:'604',step:'1',id:'khatm-max'}),settings),catchUp=field(el('select',{id:'khatm-catch-up'}),settings);
 for(const v of ['date','pace'])mode.node.append(el('option',{value:v}));
 for(const v of ['spread','fast'])catchUp.node.append(el('option',{value:v}));
 const auto=field(el('input',{type:'checkbox',id:'khatm-auto'}),settings),autoHelp=el('small');auto.label.prepend(auto.node);auto.label.style.cssText='display:flex;align-items:center;gap:8px;min-height:44px';auto.node.style.cssText='width:auto;flex:none';autoHelp.style.display='block';settings.append(autoHelp);
 const rest=el('fieldset'),legend=el('legend'),boxes=[];rest.id='khatm-rest';rest.style.cssText='border:1px solid #b89a56;border-radius:8px;min-width:0;margin:8px 0;display:flex;flex-wrap:wrap;gap:4px 12px';rest.append(legend);
 for(const d of [1,2,3,4,5,6,0]){const box=el('input',{type:'checkbox',value:String(d)}),label=el('label'),name=el('span');box.style.cssText='width:auto;margin-inline-end:6px';label.style.cssText='display:inline-flex;align-items:center;min-height:44px';label.append(box,name);rest.append(label);boxes.push({box,name,d});}
 settings.append(rest);
 const change=(values,error='failed')=>{settingsStatus.textContent='';let ok=true;try{saveKhatmGoal(storage,values);}catch{ok=false;}refresh();if(!ok)settingsStatus.textContent=t(error);};
 mode.node.onchange=()=>change({mode:mode.node.value});catchUp.node.onchange=()=>change({catchUp:catchUp.node.value});auto.node.onchange=()=>change({auto:auto.node.checked});
 perDay.node.onchange=()=>change({perDay:Number(perDay.node.value)},'badRange');
 max.node.onchange=()=>change({max:max.node.value===''&&!max.node.validity.badInput?null:Number(max.node.value)},'badRange');
 for(const {box} of boxes)box.onchange=()=>change({rest:boxes.filter(b=>b.box.checked).map(b=>b.d)},boxes.every(b=>b.box.checked)?'allRest':'failed');
 let proposal=null;
 adopt.onclick=()=>{
  const now=today(),fresh=readKhatmProgram(storage,{today:now}).proposal;settingsStatus.textContent='';
  let ok=fresh===proposal;if(ok)try{saveKhatmTarget(storage,{today:now,duration:khatmDuration(now,fresh)});}catch{ok=false;}
  refresh();if(!ok)settingsStatus.textContent=t('changed');else{title.tabIndex=-1;title.focus({preventScroll:true});}
 };
 const hafizDue=el('p'),hafizNote=el('p'),hafizOpen=el('button',{type:'button',className:'outline',id:'khatm-open-hafiz'}),hafizTitle=el('h4');hafiz.append(hafizTitle,hafizDue,hafizOpen,hafizNote);hafizOpen.onclick=openHafizPanel;
 let index=null,loading=null;
 function loadIndex(){
  loading??=fetch(new URL('data/recitation-live-page-index.json',document.baseURI),{credentials:'omit'}).then(r=>{if(!r.ok)throw Error('unavailable');return r.json();})
   .then(value=>{index=value;if(visible())renderHafiz();}).catch(()=>{loading=null;});
 }
 let shown=null;
 function renderHafiz(){
  hafizTitle.textContent=t('hafiz');hafizNote.textContent=t('separate');hafizOpen.textContent=t('openHafiz');
  let calendar=null;try{calendar=readHafizCalendarRows(storage,{now:Date.now()});}catch{}
  const due=calendar?.rows.filter(r=>r.due)??[];show(hafizOpen,due.length>0);
  if(!calendar){hafizDue.textContent=t('hafizUnknown');return;}
  if(!due.length){hafizDue.textContent=t('none');return;}
  const next=shown?.forecast?.next??[],near=next.length?dueOnPages(index,due,next):null;
  const verses=near?.length?new Intl.ListFormat(language(),{style:'short',type:'conjunction'}).format(near.slice(0,5).map(v=>v.surah+':'+v.ayah).concat(near.length>5?['+'+number(near.length-5)]:[])):null;
  hafizDue.textContent=[t('due',{count:due.length}),verses&&t('onPages',{verses}),next.length&&t('balance')].filter(Boolean).join(' ');
  if(next.length&&!index)loadIndex();
 }
 function render(program){
  shown=program;const {goal,forecast:f,pace}=program,isDate=goal.mode==='date';
  to.name.textContent=t('to');when.name.textContent=t('when');for(const o of when.node.options)o.textContent=t(o.value);
  undoable=program.undo;show(undo,!!undoable);if(undoable)undo.textContent=t('undo',{pages:pages(undoable.from,undoable.to)});
  message.textContent=said?t(...said):'';
  title.textContent=t('title');mode.name.textContent=t('mode');for(const o of mode.node.options)o.textContent=t(o.value);
  perDay.name.textContent=t('perDay');max.name.textContent=t('max');catchUp.name.textContent=t('catchUp');for(const o of catchUp.node.options)o.textContent=t(o.value);
  auto.name.textContent=t('auto');autoHelp.textContent=t('autoHelp');legend.textContent=t('rest');
  const weekday=new Intl.DateTimeFormat(language(),{weekday:'short',timeZone:'UTC'});
  for(const {box,name,d} of boxes){name.textContent=weekday.format(new Date(Date.UTC(2024,0,7+d)));box.checked=goal.rest.includes(d);}
  mode.node.value=goal.mode;if(document.activeElement!==perDay.node)perDay.node.value=String(goal.perDay);if(document.activeElement!==max.node)max.node.value=goal.max===null?'':String(goal.max);
  catchUp.node.value=goal.catchUp;auto.node.checked=goal.auto;
  show(perDay.label,!isDate);for(const n of [max.label,catchUp.label,auto.label,autoHelp])show(n,isDate);
  notes.replaceChildren();const note=(key,params)=>{const p=el('p',{textContent:t(key,params)});p.dataset.khatmNote=key;notes.append(p);};
  proposal=program.proposal;show(adopt,!!proposal);if(proposal)adopt.textContent=t('adopt',{date:date(proposal)});
  if(!program.unavailable){
   if(!f)note('choose');
   else if(!f.complete){
    if(f.mode==='pace')note('paceDate',{count:goal.perDay,date:date(f.target)});
    if(f.extended)note('extended',{count:f.perDay,from:date(f.planned),to:date(f.target)});
    if(f.overdue)note('overdue');
    if(f.behind&&!f.overdue&&!f.extended)note('behind',{count:f.behind});
    if(pace.missed.length){const long=new Intl.DateTimeFormat(language(),{weekday:'long',timeZone:'UTC'});note('missed',{days:new Intl.ListFormat(language(),{type:'unit',style:'short'}).format(pace.missed.map(d=>long.format(new Date(d+'T00:00:00Z'))))});
     if(khatmDayNumber(pace.missed.at(-1))===khatmDayNumber(today())-1)note('hint');}
   }
   if(f||pace.week){
    if(pace.average!==null)note('real',{average:pace.average});else note('unknown');
    note('week',{week:pace.week,days:pace.weekDays});
    if(program.projection&&f&&!f.complete)note('projection',{date:date(program.projection)});
   }
  }
  if(visible())renderHafiz();
  document.dispatchEvent(new Event(KHATM_RENDERED));
 }
 return {entry,result,root,confirm,clearEntry,say,render};
}
