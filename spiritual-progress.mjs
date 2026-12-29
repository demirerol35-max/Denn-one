import {JOURNAL_KEY,localDay,normalizeJournal} from './prayer-journal.mjs';
import {HAFIZ_VERSE_TOTALS,readHistory,readHafizOverview,weeklyVerseProgress} from './recitation-core.mjs';
import {readSpacedSchedule,spacedPendingText} from './hafiz-review-availability.mjs';
import {readKhatmPages} from './khatm-progress.mjs';

// Each column retains its own unit. Never award points for practice, or infer
// whether a prayer was performed from an empty journal.
export function spiritualProgress(storage,now=Date.now()){
 const today=localDay(new Date(now));
 let partial=false;
 const source={getItem(key){
  try{return storage.getItem(key);}catch(error){partial=true;throw error;}
 }};
 function read(key){
  try{return JSON.parse(source.getItem(key));}catch{partial=true;return null;}
 }
 const journal=normalizeJournal(read(JOURNAL_KEY),today);
 const counts=read('deen-quran-goal-history');
 const goal=read('deen-quran-daily-goal');
 const confirmed=readKhatmPages(source);
 if(confirmed===null)partial=true;
 const validVerse=key=>{
  if(typeof key!=='string'||!/^([1-9]\d{0,2}):([1-9]\d{0,2})$/.test(key))return false;
  const [chapter,verse]=key.split(':').map(Number);
  return verse<=HAFIZ_VERSE_TOTALS[chapter-1];
 };
 const weekly=weeklyVerseProgress(readHistory(source),{now});
 const days=weekly.days.map(({day,date,done})=>{
  const count=counts?.[day];
  const verses=day===today&&goal?.day===day&&Array.isArray(goal.verses)
    ?new Set(goal.verses.filter(validVerse)).size
    :Number.isInteger(count)&&count>=0&&count<=6236?count:0;
  return {day,date,prayers:journal[day]?.length??0,verses,practice:done};
 });
 const total=key=>days.reduce((sum,d)=>sum+d[key],0);
 const hafiz=readHafizOverview(source,{now}),reviews=readSpacedSchedule(source,{now});
 return {days,week:{prayers:total('prayers'),verses:total('verses'),practice:total('practice')},
  pages:confirmed?.length??null,learned:hafiz.learned,due:reviews?.overview.due??null,reviewPending:reviews?.pending.length??0,partial:partial||hafiz.unavailable||reviews===null};
}

const copy={
 fr:['Ma progression spirituelle','7 derniers jours','Prières cochées','Versets lus et confirmés','Versets travaillés en mémorisation','Pages Hafs confirmées','Versets acquis dans le parcours Hafiz','Révisions à faire','Mon carnet de prières','Mon Khatm','Mon parcours Hafiz','Les chiffres viennent de tes saisies et des séances disponibles sur cet appareil. En mémorisation, un verset réussi seul sans aide compte une fois par jour.','Certaines données sont indisponibles.','Aujourd’hui'],
 en:['My spiritual progress','Last 7 days','Prayers checked','Verses confirmed as read','Verses practised from memory','Hafs pages confirmed','Verses learned on the Hafiz path','Reviews due','Prayer journal','My Khatm','My Hafiz path','Figures come from entries and sessions available on this device. A verse completed on its own from memory without help counts once per day.','Some data is unavailable.','Today'],
 tr:['Manevi gelişimim','Son 7 gün','İşaretlenen namazlar','Okunduğu onaylanan ayetler','Ezberden çalışılan ayetler','Onaylanan Hafs sayfaları','Hafızlık yolunda öğrenilen ayetler','Vakti gelen tekrarlar','Namaz günlüğüm','Hatmim','Hafızlık yolum','Sayılar bu cihazdaki kayıt ve çalışmalara dayanır. Tek başına ve yardımsız ezberden başarıyla okunan ayet günde bir kez sayılır.','Bazı verilere ulaşılamıyor.','Bugün'],
 de:['Meine spirituelle Entwicklung','Letzte 7 Tage','Markierte Gebete','Als gelesen bestätigte Verse','Auswendig geübte Verse','Bestätigte Hafs-Seiten','Gelernte Verse im Hafiz-Programm','Fällige Wiederholungen','Mein Gebetstagebuch','Mein Khatm','Mein Hafiz-Programm','Grundlage sind Einträge und Übungen auf diesem Gerät. Ein einzeln ohne Hilfe erfolgreich auswendig rezitierter Vers zählt einmal pro Tag.','Einige Daten sind nicht verfügbar.','Heute'],
 ar:['تقدّمي الإيماني','آخر سبعة أيام','الصلوات المسجّلة','الآيات التي أكّدت قراءتها','الآيات التي تدرّبت على حفظها','صفحات حفص المؤكّدة','الآيات المحفوظة في مسار الحفظ','المراجعات المستحقّة','سجلّ صلواتي','ختمتي','مسار الحفظ','الأعداد من السجلّات والجلسات المتاحة على هذا الجهاز. تُحسب الآية مرة في اليوم إذا أتممت تسميعها منفردة بنجاح دون مساعدة.','بعض البيانات غير متاحة.','اليوم']
};

export function mountProgress(){
 const routine=document.getElementById('routine');
 if(!routine||document.getElementById('noor-progress'))return;
 const el=(tag,cls,label='')=>Object.assign(document.createElement(tag),{className:cls,textContent:label});
 const card=el('section','card'),title=el('h3',''),period=el('div','np-period'),stats=el('dl','np-stats');
 const ongoing=el('dl','np-current'),actions=el('div','np-links'),note=el('p','note');
 const open=el('button','outline');
 card.id='noor-progress';title.id='np-title';title.tabIndex=-1;card.setAttribute('aria-labelledby',title.id);
 open.type='button';open.id='noor-progress-open';open.setAttribute('aria-controls',card.id);
 document.querySelector('#routine-home-progress')?.after(open);
 open.onclick=()=>{document.querySelector('[data-tab="routine"]')?.click();jump(title);};
 stats.setAttribute('aria-live','polite');
 card.append(title,period,stats,ongoing,actions,note);
 routine.querySelector('.section-title').after(card);
 function jump(target){
  if(!target)return;
  requestAnimationFrame(()=>{
   const focus=target.querySelector(':scope > summary')||target;
   if(!focus.matches('summary'))focus.tabIndex=-1;
   focus.focus({preventScroll:true});focus.scrollIntoView({block:'start'});
  });
 }
 for(const [route,parents] of [['prayer',['deen-prayer-journal']],['quran',['quran-tools','quran-daily-goals']],['self-training',['deen-review-plan']]]){
  const button=el('button','outline');button.type='button';button.dataset.destination=route;
  button.onclick=()=>{
   document.querySelector('[data-tab="'+route+'"]')?.click();
   let target;
   for(const id of parents){target=document.getElementById(id);if(target)target.open=true;}
   if(route==='self-training'&&target){
    const focusPath=()=>jump(document.getElementById('deen-hafiz-path')||target);
    if(document.getElementById('deen-hafiz-path'))focusPath();
    else target.addEventListener('toggle',focusPath,{once:true});
   }else jump(target);
  };
  actions.append(button);
 }
 let selected=null,day='',timer;
 function render(){
  const language=document.documentElement.lang.split('-')[0],w=copy[language]||copy.fr;
  open.textContent=title.textContent=w[0];
  clearTimeout(timer);
  if(routine.hidden||document.hidden)return;
  const now=new Date(),midnight=new Date(now);midnight.setHours(24,0,0,0);
  timer=setTimeout(render,midnight-now+100);
  if(day!==localDay(now)){day=localDay(now);selected=null;}
  const data=spiritualProgress({getItem:key=>localStorage.getItem(key)},now.getTime());
  const num=new Intl.NumberFormat(language),short=new Intl.DateTimeFormat(language,{day:'numeric'});
  const full=new Intl.DateTimeFormat(language,{weekday:'long',month:'long',day:'numeric'});
  const focus=period.contains(document.activeElement)?document.activeElement.dataset.period:null;
  period.replaceChildren();
  function choice(key,label,description){
   const b=el('button','outline',label);b.type='button';b.dataset.period=key||'week';
   b.setAttribute('aria-label',description);b.setAttribute('aria-pressed',String(selected===key));
   b.onclick=()=>{selected=key;display();};
   period.append(b);
  }
  choice(null,w[1],w[1]);
  for(const d of data.days){
   choice(d.day,short.format(d.date),full.format(d.date));
   if(d.day===day)period.lastChild.setAttribute('aria-current','date');
  }
  if(focus)Array.from(period.children).find(b=>b.dataset.period===focus)?.focus({preventScroll:true});
  function metric(root,key,label,value){
   const row=el('div','np-row');row.dataset.metric=key;row.append(el('dt','',label),el('dd','',value));root.append(row);
  }
  function display(){
   for(const b of period.children)b.setAttribute('aria-pressed',String(b.dataset.period===(selected||'week')));
   const view=data.days.find(d=>d.day===selected)||data.week;
   stats.replaceChildren();
   const range=new Intl.DateTimeFormat(language,{day:'numeric',month:'short'});
   const start=data.days[0].date,end=data.days[6].date;
   const label=selected?(selected===day?w[13]+' · ':'')+full.format(view.date)
     :range.formatRange?.(start,end)??(range.format(start)+' – '+range.format(end));
   const caption=el('p','np-caption',label);caption.id='np-period-title';
   card.querySelector('.np-caption')?.remove();stats.before(caption);
   stats.setAttribute('aria-labelledby',caption.id);
   for(const [i,key] of ['prayers','verses','practice'].entries())metric(stats,key,w[i+2],num.format(view[key]));
  }
  display();
  ongoing.replaceChildren();
  metric(ongoing,'pages',w[5],data.pages===null?'—':num.format(data.pages)+' / '+num.format(604));
  metric(ongoing,'learned',w[6],num.format(data.learned)+' / '+num.format(6236));
  metric(ongoing,'due',w[7],data.due===null?'—':num.format(data.due));
  Array.from(actions.children).forEach((b,i)=>b.textContent=w[i+8]);
  note.textContent=(data.partial?w[12]+' ':'')+(data.reviewPending?spacedPendingText(language,data.reviewPending)+' ':'')+w[11];
 }
 new MutationObserver(render).observe(routine,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.addEventListener('storage',()=>{if(!routine.hidden)render();});
 document.addEventListener('visibilitychange',render);
 render();
}
