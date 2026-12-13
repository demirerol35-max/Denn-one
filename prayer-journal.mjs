// Optional, device-local prayer journal. No network, accounts, telemetry or religious scoring.
export const JOURNAL_KEY='deen-prayer-journal-v1';
export const PRAYERS=Object.freeze(['fajr','dhuhr','asr','maghrib','isha']);
export function localDay(d=new Date()){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
export function shiftDay(day,offset){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isInteger(offset))return '';
 const date=new Date(day+'T12:00:00Z');if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==day)return '';
 date.setUTCDate(date.getUTCDate()+offset);return date.toISOString().slice(0,10);
}
export function normalizeJournal(value,today){
 const result={};if(!value||typeof value!=='object'||Array.isArray(value)||!shiftDay(today,0))return result;
 const earliest=shiftDay(today,-29);
 for(const [day,items] of Object.entries(value)){
  if(day<earliest||day>today||!shiftDay(day,0)||!Array.isArray(items))continue;
  const marked=PRAYERS.filter(p=>items.includes(p));if(marked.length)result[day]=marked;
 }
 return result;
}
export function updateJournal(value,today,day,prayer,checked){
 if(!PRAYERS.includes(prayer)||typeof checked!=='boolean'||!shiftDay(day,0)||day<shiftDay(today,-29)||day>today||!shiftDay(today,0))throw Error('Invalid journal entry');
 const next=normalizeJournal(value,today),marked=new Set(next[day]||[]);
 if(checked)marked.add(prayer);else marked.delete(prayer);
 if(marked.size)next[day]=PRAYERS.filter(p=>marked.has(p));else delete next[day];
 return next;
}
const words={
 fr:['Mon carnet de prières','Suivi facultatif des cinq prières. Les cases non cochées ne constituent pas un jugement religieux. Les données restent dans le stockage de cet appareil, sans compte ni synchronisation. Les 30 derniers jours sont accessibles selon la date locale du téléphone.','Date','Aujourd’hui','Fajr','Dhuhr','Asr','Maghrib','Icha','Effacer tout le carnet','Effacer définitivement toutes les entrées de ce carnet ?','Carnet effacé','Impossible de lire ou enregistrer le carnet.','Enregistré'],
 en:['My prayer journal','Optional tracking of the five prayers. Unchecked boxes are not a religious judgment. Data stays in this device’s storage, without an account or syncing. The last 30 days are available using the phone’s local date.','Date','Today','Fajr','Dhuhr','Asr','Maghrib','Isha','Clear entire journal','Permanently delete all entries in this journal?','Journal cleared','Unable to read or save the journal.','Saved'],
 tr:['Namaz günlüğüm','Beş vakit namazın isteğe bağlı takibi. İşaretlenmemiş kutular dini bir hüküm değildir. Veriler hesap veya eşitleme olmadan bu cihazda saklanır. Telefonun yerel tarihine göre son 30 güne erişilebilir.','Tarih','Bugün','Sabah','Öğle','İkindi','Akşam','Yatsı','Tüm günlüğü sil','Bu günlükteki tüm kayıtlar kalıcı olarak silinsin mi?','Günlük silindi','Günlük okunamadı veya kaydedilemedi.','Kaydedildi'],
 de:['Mein Gebetstagebuch','Freiwilliger Überblick über die fünf Gebete. Nicht markierte Felder sind keine religiöse Bewertung. Die Daten bleiben ohne Konto oder Synchronisierung auf diesem Gerät. Die letzten 30 Tage sind nach dem lokalen Datum des Telefons verfügbar.','Datum','Heute','Fadschr','Dhuhr','Asr','Maghrib','Ischa','Ganzes Tagebuch löschen','Alle Einträge dieses Tagebuchs endgültig löschen?','Tagebuch gelöscht','Tagebuch konnte nicht gelesen oder gespeichert werden.','Gespeichert'],
 ar:['سجل صلواتي','متابعة اختيارية للصلوات الخمس. الخانات غير المحددة ليست حكمًا دينيًا. تبقى البيانات في تخزين هذا الجهاز دون حساب أو مزامنة. يمكن الوصول إلى آخر 30 يومًا وفق التاريخ المحلي للهاتف.','التاريخ','اليوم','الفجر','الظهر','العصر','المغرب','العشاء','مسح السجل بالكامل','هل تريد حذف جميع مدخلات هذا السجل نهائيًا؟','تم مسح السجل','تعذرت قراءة السجل أو حفظه.','تم الحفظ']
};
if(typeof document!=='undefined'){
 const prayer=document.getElementById('prayer');
 if(prayer&&!document.getElementById('deen-prayer-journal')){
  const make=(tag,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;return el};
  const panel=make('details','card');panel.id='deen-prayer-journal';prayer.append(panel);
  const title=make('summary'),intro=make('p','note'),dateLabel=make('label'),date=make('input'),todayButton=make('button','outline'),controls=make('div','deen-journal-date'),rows=make('div','deen-journal-rows'),clear=make('button','outline'),status=make('p','note');
  date.id='deen-journal-date';date.type='date';dateLabel.htmlFor=date.id;todayButton.type=clear.type='button';todayButton.id='deen-journal-today';clear.id='deen-journal-clear';status.setAttribute('role','status');
  controls.append(dateLabel,date,todayButton);panel.append(title,intro,controls,rows,clear,status);
  let today=localDay(),selected=today;
  const lang=()=>words[document.documentElement.lang.split('-')[0]]||words.fr;
  function refreshDate(){const now=localDay();if(selected===today||selected<shiftDay(now,-29)||selected>now)selected=now;today=now;date.min=shiftDay(today,-29);date.max=today;date.value=selected;}
  function read(){const raw=localStorage.getItem(JOURNAL_KEY);return normalizeJournal(raw?JSON.parse(raw):{},today)}
  function write(value){if(Object.keys(value).length)localStorage.setItem(JOURNAL_KEY,JSON.stringify(value));else localStorage.removeItem(JOURNAL_KEY)}
  function render(message=''){
   refreshDate();const w=lang();title.textContent=w[0];intro.textContent=w[1];dateLabel.textContent=w[2];todayButton.textContent=w[3];clear.textContent=w[9];status.textContent=message;
   let state={},failed=false;try{state=read()}catch{failed=true;status.textContent=w[12]}
   rows.replaceChildren();
   PRAYERS.forEach((p,i)=>{
    const label=make('label','deen-journal-row'),check=make('input'),name=make('span');
    check.type='checkbox';check.dataset.prayer=p;check.checked=(state[selected]||[]).includes(p);check.disabled=failed;name.textContent=w[4+i];label.append(check,name);rows.append(label);
    check.onchange=()=>{
     const markedDay=selected;refreshDate();
     if(markedDay!==selected){render();return}
     try{write(updateJournal(read(),today,markedDay,p,check.checked));status.textContent=lang()[13]}
     catch{render(lang()[12])}
    };
   });
  }
  date.onchange=()=>{const chosen=date.value;refreshDate();if(shiftDay(chosen,0)&&chosen>=date.min&&chosen<=today)selected=chosen;render()};
  todayButton.onclick=()=>{selected=localDay();render()};
  clear.onclick=()=>{const w=lang();if(!window.confirm(w[10]))return;try{localStorage.removeItem(JOURNAL_KEY);render(w[11])}catch{render(w[12])}};
  panel.addEventListener('toggle',()=>{if(panel.open)render()});
  const rollover=()=>{if(panel.open&&localDay()!==today)render()};
  document.addEventListener('visibilitychange',rollover);
  window.addEventListener('storage',e=>{if(panel.open&&(e.key===JOURNAL_KEY||e.key===null))render()});
  setInterval(rollover,30000);
  new MutationObserver(()=>render()).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  render();
 }
}
