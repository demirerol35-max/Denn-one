// Fasting timetable: use the same validated local prayer schedule; no extra fetch or permissions.
import {prayerInstant} from './home-prayer.mjs';
import {dateInTimezone,offlinePrayerDay} from './prayer-offline.mjs';
const validTime=t=>typeof t==='string'&&/^([01]?\d|2[0-3]):[0-5]\d(?:\s|$)/.test(t);
const clean=t=>validTime(t)?t.match(/^(\d{1,2}):(\d{2})/).slice(1).map(s=>s.padStart(2,'0')).join(':'):null;
export function followingDay(day){
 const d=new Date(day+'T12:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==day)return null;
 d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);
}
export function fastingTimetable(day,tomorrow,now=Date.now()){
 if(!day||typeof day.timezone!=='string'||!day.timezone)return null;
 const {timezone,date,timings}=day;
 try{
  if(dateInTimezone(timezone,new Date(now))!==date)return null;
  const fajr=clean(timings?.Fajr),maghrib=clean(timings?.Maghrib);
  const start=fajr?prayerInstant(date,fajr,timezone):null,end=maghrib?prayerInstant(date,maghrib,timezone):null;
  if(start===null||end===null||start>=end)return null;
  let next=null;
  if(now<start)next={kind:'suhoor',at:start,date};
  else if(now<end)next={kind:'iftar',at:end,date};
  else if(tomorrow?.date===followingDay(date)&&tomorrow.timezone===timezone){
   const t=clean(tomorrow.timings?.Fajr||tomorrow.time);
   const at=t?prayerInstant(tomorrow.date,t,timezone):null;
   if(at!==null&&at>now)next={kind:'suhoor',at,date:tomorrow.date};
  }
  return {date,timezone,fajr,maghrib,next,offline:day.offline===true};
 }catch{return null}
}
const words={
 fr:['Horaires du jeûne','Fin du Suhoor (Fajr)','Iftar (Maghrib)','Jusqu’à la fin du Suhoor','Jusqu’à l’Iftar','Horaires indisponibles pour la date et la ville choisies. Consultez la rubrique Prières pour actualiser les données.','Horaire du prochain Suhoor indisponible.','Horaires sauvegardés hors connexion','Selon les horaires de prière configurés. Le Suhoor se termine à l’entrée de Fajr et l’Iftar débute à Maghrib. Vérifiez les horaires auprès de votre mosquée, notamment en cas de particularité locale.','Demain'],
 en:['Fasting times','End of Suhoor (Fajr)','Iftar (Maghrib)','Until the end of Suhoor','Until Iftar','Times unavailable for the selected date and city. Open Prayer to refresh the data.','Next Suhoor time unavailable.','Saved offline times','Based on your configured prayer times. Suhoor ends at the start of Fajr and Iftar begins at Maghrib. Confirm times with your mosque, particularly where local conditions differ.','Tomorrow'],
 tr:['Oruç vakitleri','Sahur bitişi (Sabah)','İftar (Akşam)','Sahurun bitişine kalan','İftara kalan','Seçilen tarih ve şehir için vakitler mevcut değil. Verileri yenilemek için Namaz bölümünü açın.','Bir sonraki sahur vakti mevcut değil.','Çevrimdışı kayıtlı vakitler','Ayarlanan namaz vakitlerine göre. Sahur sabah vaktinin girmesiyle biter, iftar akşam vaktinde başlar. Özellikle yerel koşullar farklıysa caminizden vakitleri doğrulayın.','Yarın'],
 de:['Fastenzeiten','Ende des Suhur (Fadschr)','Iftar (Maghrib)','Bis zum Ende des Suhur','Bis zum Iftar','Keine Zeiten für das gewählte Datum und den Ort verfügbar. Öffnen Sie Gebet, um die Daten zu aktualisieren.','Nächste Suhur-Zeit nicht verfügbar.','Offline gespeicherte Zeiten','Nach den eingestellten Gebetszeiten. Suhur endet mit Beginn des Fadschr, Iftar beginnt mit Maghrib. Bestätigen Sie die Zeiten bei Ihrer Moschee, besonders bei örtlichen Besonderheiten.','Morgen'],
 ar:['مواقيت الصيام','نهاية السحور (الفجر)','الإفطار (المغرب)','الوقت المتبقي لنهاية السحور','الوقت المتبقي للإفطار','المواقيت غير متاحة للتاريخ والمدينة المحددين. افتح قسم الصلاة لتحديث البيانات.','موعد السحور القادم غير متاح.','مواقيت محفوظة دون اتصال','وفق مواقيت الصلاة المضبوطة. ينتهي السحور بدخول وقت الفجر ويبدأ الإفطار بدخول وقت المغرب. تحقق من المواقيت لدى مسجدك، خصوصًا عند وجود ظروف محلية خاصة.','غدًا']
};
if(typeof document!=='undefined'){
 const prayer=document.getElementById('prayer');
 if(prayer&&!document.getElementById('deen-fasting-times')){
  const make=(tag,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;return n};
  const card=make('section','card deen-fasting-card');card.id='deen-fasting-times';card.setAttribute('aria-labelledby','deen-fasting-title');
  const title=make('h3'),dateLine=make('p','note'),grid=make('div','deen-fasting-grid'),fajrBox=make('div'),maghribBox=make('div'),fajrLabel=make('span'),maghribLabel=make('span'),fajrValue=make('strong'),maghribValue=make('strong'),counterLabel=make('p'),counter=make('p','deen-fasting-countdown'),note=make('p','note'),offline=make('p','note');
  title.id='deen-fasting-title';fajrValue.id='deen-fasting-fajr';maghribValue.id='deen-fasting-maghrib';counterLabel.id='deen-fasting-next';counter.id='deen-fasting-countdown';dateLine.id='deen-fasting-date';
  fajrBox.append(fajrLabel,fajrValue);maghribBox.append(maghribLabel,maghribValue);grid.append(fajrBox,maghribBox);card.append(title,dateLine,grid,counterLabel,counter,offline,note);
  prayer.querySelector('.card')?.after(card);
  let current=window.deenHomePrayerSchedule||null,source=window.deenEventPrayerSource||null,tomorrow=window.deenHomeTomorrowFajr||null;
  const language=()=>document.documentElement.lang.split('-')[0];
  function cached(date,zone){
   if(!source||source.timezone!==zone)return null;
   try{const day=offlinePrayerDay({...source,storage:localStorage,date});return day?{...day,offline:true}:null}catch{return null}
  }
  function update(){
   const lang=language(),w=words[lang]||words.fr,now=Date.now(),zone=current?.timezone||source?.timezone;
   title.textContent=w[0];fajrLabel.textContent=w[1];maghribLabel.textContent=w[2];note.textContent=w[8];offline.textContent='';
   let result=null;
   if(zone)try{
    const date=dateInTimezone(zone,new Date(now)),day=current?.date===date&&current.timezone===zone?current:cached(date,zone);
    const nextDate=followingDay(date),next=tomorrow?.date===nextDate&&tomorrow.timezone===zone?tomorrow:cached(nextDate,zone);
    result=fastingTimetable(day,next,now);
   }catch{}
   card.dataset.available=String(!!result);
   fajrValue.textContent=result?.fajr||'—';maghribValue.textContent=result?.maghrib||'—';
   dateLine.textContent=result?new Intl.DateTimeFormat(lang,{timeZone:result.timezone,dateStyle:'full',calendar:'gregory'}).format(new Date(now))+' · '+result.timezone:'';
   offline.textContent=result?.offline?w[7]:'';
   if(!result){counterLabel.textContent=w[5];counter.textContent='';return}
   if(!result.next){counterLabel.textContent=w[6];counter.textContent='';return}
   counterLabel.textContent=w[result.next.kind==='suhoor'?3:4]+(result.next.date!==result.date?' · '+w[9]:'');
   const sec=Math.max(0,Math.ceil((result.next.at-now)/1000));
   counter.textContent=[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':');
  }
  window.addEventListener('deen-prayer-schedule-cleared',()=>{current=null;source=null;tomorrow=null;update()});
  window.addEventListener('deen-prayer-calendar-source',e=>{source=e.detail||null;update()});
  window.addEventListener('deen-prayer-timings',e=>{current=e.detail||null;update()});
  window.addEventListener('deen-tomorrow-fajr',e=>{tomorrow=e.detail||null;update()});
  window.addEventListener('deen-home-calendar',update);
  window.addEventListener('deen-home-offline-rollover',e=>{if(source?.timezone===e.detail?.timezone){current={...e.detail,offline:true};update()}});
  new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  new MutationObserver(()=>{if(!prayer.hidden)update()}).observe(prayer,{attributes:true,attributeFilter:['hidden','style']});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
  setInterval(()=>{if(!document.hidden&&!prayer.hidden)update()},1000);
  update();
 }
}
