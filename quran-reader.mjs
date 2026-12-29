import {engineReleasePendingText} from './recitation-capture.mjs';
import {initQuranBackup} from './privacy/quran-backup-ui.mjs';
import {initCompactPlayer} from './quran-player-ui.mjs';
import {WebQuranPlayer,NativeMedia,readHistory,saveListening,shouldSaveListening,downloadAudio,AUDIO_CACHE,RECITERS,validQueue} from './quran-audio.mjs';
import {READER_WORDS} from './quran-reader-i18n.mjs';
import {QURAN_GOAL_KEY,QURAN_GOAL_HISTORY_KEY,readQuranGoal,updateQuranGoal,validGoalVerse} from './quran-goal-progress.mjs';
import {normalizeKhatmPages,readKhatmPages,readKhatmHistory,khatmArchiveHistoryPage,KHATM_HISTORY_BATCH,khatmArchiveCandidate,recoverKhatmRestart as recoverArchive,restartKhatm,hasKhatmPending} from './khatm-progress.mjs';
// Validate division indexes before exposing navigation; no guessed verse locations.
export function validateDivisionIndex(entries,count,verseCounts){
 if(![30,60,240].includes(count)||!Array.isArray(entries)||entries.length!==count||!Array.isArray(verseCounts)||verseCounts.length!==114)throw Error('Invalid division index');
 let previous=0;
 return entries.map((entry,i)=>{
  const {number,surah,verse}=entry||{};
  if(number!==i+1||!Number.isInteger(surah)||surah<1||surah>114||!Number.isInteger(verse)||verse<1||verse>verseCounts[surah-1]||!Number.isInteger(verseCounts[surah-1]))throw Error('Invalid division location');
  const order=surah*1000+verse;
  if(order<=previous||(i===0&&(surah!==1||verse!==1)))throw Error('Invalid division order');
  previous=order;return Object.freeze({number,surah,verse});
 });
}

// Calendar-day arithmetic is independent of DST, and every page is confirmed
// explicitly. This planner is for the verified 604-page Hafs numbering only.
function khatmDayNumber(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const n=Date.parse(value+'T00:00:00Z');
 return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n/86400000:null;
}
export function khatmDuration(start,target){
 const a=khatmDayNumber(start),b=khatmDayNumber(target);
 if(a===null||b===null||b<a||b-a>=366)return null;
 return b-a+1;
}
const KHATM_DAY_KEY='deen-khatm-day-v1';
// Keep the first same-day pace stable. A new plan, day or incompatible
// restore invalidates the snapshot. It never writes to the confirmed list.
function validBaseline(baseline,start,duration,today,read){
 return baseline?.start===start&&baseline.duration===duration&&baseline.day===today&&
  Array.isArray(baseline.pages)&&baseline.pages.length<=read.size&&
  new Set(baseline.pages).size===baseline.pages.length&&baseline.pages.every(n=>read.has(n));
}
export function khatmForecast({start,duration,today,pages,baseline}={}){
 const a=khatmDayNumber(start),b=khatmDayNumber(today);
 if(a===null||b===null||a>b||!Number.isInteger(duration)||duration<1||duration>366||!Array.isArray(pages))return null;
 const targetDay=a+duration-1,target=new Date(targetDay*86400000).toISOString().slice(0,10);
 if(khatmDayNumber(target)===null)return null;
 const read=new Set(normalizeKhatmPages(pages));
 const remaining=604-read.size,days=Math.max(0,targetDay-b+1);
 const perDay=remaining===0?0:days?Math.ceil(remaining/days):null;
 const doneToday=validBaseline(baseline,start,duration,today,read)?read.size-baseline.pages.length:0;
 const dailyTarget=days?Math.ceil((remaining+doneToday)/days):null;
 const needed=days?Math.max(0,dailyTarget-doneToday):0;
 const next=[];
 for(let p=1;p<=604&&next.length<needed;p++)if(!read.has(p))next.push(p);
 const ranges=[];
 for(const p of next){const tail=ranges.at(-1);if(tail&&tail.to===p-1)tail.to=p;else ranges.push({from:p,to:p});}
 return {target,days,remaining,perDay,doneToday,dailyTarget,next:ranges,complete:remaining===0,overdue:remaining>0&&days===0};
}

export function initQuranReader(context) {
 const $=id=>document.getElementById(id),section=$('quran'),tools=$('quran-tools');
 const native=globalThis.DeenOneMedia?new NativeMedia(globalThis.DeenOneMedia):null,web=native?null:new WebQuranPlayer();
 let pendingSleep=0,state={},lastSaved=0,lastSavedState=null,lastVerse='',downloadAbort=null,downloading=false,messageKey='',messageValues='',restoreActive=false,initialNative=!!native,nativeStatusPending=false,playRequest=0,restoreCommitted=false;
 const language=()=>$('app-language')?.value||localStorage.getItem('deen-app-language')||'fr';
 const word=key=>(READER_WORDS[language()]||READER_WORDS.fr)[key]||key;
 const playerUI=initCompactPlayer({root:section.querySelector('.quran-mini-controls'),word,onToggle:()=>$(state.playing?'recite-pause':'recite-play').click(),onSeek:position=>void command('seek',{position}).catch(error)});
 const panel=document.createElement('details');panel.className='quran-options';panel.id='quran-audio-options';
 panel.innerHTML='<summary data-reader-text="audio"></summary><div class="quran-player-settings"><label><span data-reader-text="reciter"></span><select id="quran-reciter"></select></label><label><span data-reader-text="speed"></span><select id="quran-speed"><option>0.75</option><option>1</option><option>1.25</option><option>1.5</option></select></label><label><span data-reader-text="sleep"></span><select id="quran-sleep"><option value="0" data-reader-text="off"></option><option value="15">15</option><option value="30">30</option><option value="60">60</option><option value="90">90</option></select></label><label><input id="quran-follow" type="checkbox" checked><span data-reader-text="follow"></span></label></div><p data-reader-text="hint" class="note"></p><div class="row"><button id="quran-audio-download" class="outline" type="button" data-reader-text="download"></button><button id="quran-audio-cancel" class="outline" type="button" data-reader-text="cancel" hidden></button><button id="quran-audio-delete" class="outline" type="button" data-reader-text="remove"></button></div><p id="quran-audio-message" class="note" role="status"></p><p class="note" data-reader-text="downloadText"></p>';
 tools.append(panel);
 const backupUI=initQuranBackup(tools,language,async()=>{await command('stop');context.stopLegacy()});
 window.addEventListener('deen-language-changed',backupUI.translate);
 $('app-language').addEventListener('change',()=>queueMicrotask(backupUI.translate));
 const history=document.createElement('details');history.className='quran-options';history.id='quran-history-options';history.innerHTML='<summary data-reader-text="history"></summary><div id="quran-listening-history"></div><button id="quran-history-clear" type="button" class="outline" data-reader-text="clear"></button>';tools.append(history);
 const readingSettings=document.createElement('div');
 readingSettings.className='quran-immersive-settings';
 readingSettings.hidden=true;
 readingSettings.style.cssText='display:none;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0';
 const readingLabels={fr:['Phonétique','Traduction','Agrandir'],en:['Transliteration','Translation','Text size'],tr:['Okunuş','Çeviri','Yazı boyutu'],de:['Umschrift','Übersetzung','Textgröße'],ar:['الكتابة الصوتية','الترجمة','حجم النص']};
 const readingButtons=['quran-latin','quran-french','quran-textsize'].map((id,i)=>{
  const b=document.createElement('button');b.type='button';b.className='outline';b.style.minHeight='44px';
  b.onclick=()=>{$(id).click();syncReadingSettings()};readingSettings.append(b);return b;
 });
 $('quran-immersive').parentElement.after(readingSettings);
 function syncReadingSettings(){
  const active=document.body.classList.contains('quran-immersive');
  readingSettings.hidden=!active;readingSettings.style.display=active?'flex':'none';
  const labels=readingLabels[language()]||readingLabels.fr;
  readingButtons.forEach((b,i)=>{b.textContent=labels[i];if(i<2)b.setAttribute('aria-pressed',String($(i===0?'quran-latin':'quran-french').checked))});
 }
 for(const id of ['quran-latin','quran-french'])$(id).addEventListener('change',syncReadingSettings);
 const resumeReading=document.createElement('button');resumeReading.type='button';resumeReading.className='outline';resumeReading.id='quran-reading-resume-shortcut';
 const readingResumeLabels={fr:'Reprendre ma lecture',en:'Resume reading',tr:'Okumaya devam et',de:'Weiterlesen',ar:'متابعة القراءة'};
 function syncResumeReading(){resumeReading.textContent=readingResumeLabels[language()]||readingResumeLabels.fr;resumeReading.disabled=!$('quran-continue')||$('quran-continue').disabled}
 resumeReading.onclick=()=>$('quran-continue')?.click();
 $('quran-reading-modes').append(resumeReading);
 const autoResume=document.createElement('button');autoResume.type='button';autoResume.className='outline';autoResume.id='quran-auto-resume';
 const autoLabels={fr:'Dernier verset consulté',en:'Last viewed verse',tr:'Son görüntülenen ayet',de:'Zuletzt gelesener Vers',ar:'آخر آية تمت مشاهدتها'};
 function readAutoPosition(){try{const p=JSON.parse(localStorage.getItem('deen-quran-auto-position')||'null');return p&&Number.isInteger(p.s)&&p.s>=1&&p.s<=114&&Number.isInteger(p.a)&&p.a>=1&&p.a<=286?p:null}catch{return null}}
 function syncAutoResume(){autoResume.textContent=autoLabels[language()]||autoLabels.fr;autoResume.disabled=!readAutoPosition()}
 let positionTimer,restoringPosition=false;
 function recordVisibleVerse(){
  if(restoreCommitted||restoringPosition||section.hidden||document.hidden||$('verses').getAttribute('aria-busy')!=='false'||state.playing)return;
  const surah=context.currentSurah(),center=innerHeight/2;
  const visible=[...$('verses').querySelectorAll('.quran-ayah')].filter(el=>el.getBoundingClientRect().top<innerHeight&&el.getBoundingClientRect().bottom>0).sort((a,b)=>Math.abs(a.getBoundingClientRect().top-center)-Math.abs(b.getBoundingClientRect().top-center));
  const match=visible[0]?.id.match(/^ayah-(\d+)-(\d+)$/);if(!match||Number(match[1])!==surah)return;
  try{localStorage.setItem('deen-quran-auto-position',JSON.stringify({s:surah,a:Number(match[2])}));syncAutoResume();renderGoal()}catch{}
 }
 document.addEventListener('scroll',()=>{clearTimeout(positionTimer);positionTimer=setTimeout(recordVisibleVerse,900)},{capture:true,passive:true});
 autoResume.onclick=async()=>{const p=readAutoPosition();if(!p||restoringPosition)return;restoringPosition=true;clearTimeout(positionTimer);try{await context.openSurah(p.s);if(context.currentSurah()===p.s)$('ayah-'+p.s+'-'+p.a)?.scrollIntoView({block:'center'})}finally{restoringPosition=false}};
 $('quran-reading-modes').append(autoResume);
 const currentButton=document.createElement('button');currentButton.id='quran-current-verse';currentButton.type='button';currentButton.className='outline';currentButton.dataset.readerText='seekCurrent';$('quran-reading-modes').append(currentButton);
 for(const [id,name]of Object.entries(RECITERS)){const option=new Option(name,id);$('quran-reciter').add(option)}
 $('quran-reciter').value=Object.hasOwn(RECITERS,localStorage.getItem('deen-quran-reciter'))?localStorage.getItem('deen-quran-reciter'):'ar.alafasy';
 $('quran-speed').value=['0.75','1','1.25','1.5'].includes(localStorage.getItem('deen-quran-speed'))?localStorage.getItem('deen-quran-speed'):'1';
 $('quran-follow').checked=localStorage.getItem('deen-quran-follow')!=='false';
 const settings=()=>({speed:Number($('quran-speed').value),repeat:$('recite-repeat').checked,repeatCount:Number($('recite-count').value),gap:Number($('recite-gap').value)});
 function message(key,values=''){messageKey=key;messageValues=values;$('quran-audio-message').textContent=word(key)+(values?' · '+values:'')}
 function error(){message(native?'nativeError':'error')}
 let stopListening=()=>{};
 async function command(type,payload){if(type==='load'||type==='play')stopListening();if(['pause','stop','next','previous'].includes(type))playRequest++;if(native)return native.request(type,payload);if(type==='load')return web.load(payload,payload.index||0,payload.position||0);if(type==='seek')return web.seek(payload.position);if(type==='settings')return web.configure(payload);if(type==='sleep')return web.setSleep(payload.minutes);if(type==='next'||type==='previous')return web.skip(type==='next'?1:-1);return web[type]?.()}
 function seekCurrent(force=false){if(!state.surah||section.hidden||(!force&&!$('quran-follow').checked))return;const el=$('ayah-'+state.surah+'-'+(state.index+1));if(!el)return;context.showVerse?.(state.index+1);el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
 function renderState(){
  playerUI.update({...state,reciterName:RECITERS[state.reciter]||state.reciterName||''});
  if(!state.surah)return;
  const reason=state.reason==='sleep'?'sleepDone':state.reason||'paused';
  $('recite-state').textContent=state.title+' · '+word('verse')+' '+(state.index+1)+' / '+state.total+' · '+word(reason)+' · '+(RECITERS[state.reciter]||'');
  $('recite-play').disabled=!!state.playing;$('recite-pause').disabled=!state.playing;
  $('quran-listen-resume').hidden=false;
  if(!native&&navigator.mediaSession){try{navigator.mediaSession.metadata=new MediaMetadata({title:state.title+' · '+word('verse')+' '+(state.index+1),artist:RECITERS[state.reciter],album:'Noor Al-Imene'});navigator.mediaSession.playbackState=state.playing?'playing':'paused'}catch{}}
 }
 function receive(value){
  if(restoreCommitted||!value?.surah)return;state=value;context.onIndex?.(state.index,state.surah);
  const key=state.surah+':'+state.index;
  if(key!==lastVerse){document.querySelectorAll('#verses .is-listening').forEach(el=>el.classList.remove('is-listening'));$('ayah-'+state.surah+'-'+(state.index+1))?.classList.add('is-listening');if(state.playing)seekCurrent();lastVerse=key}
  if(shouldSaveListening(state,lastSavedState,Date.now()-lastSaved)){saveListening(state);lastSaved=Date.now();lastSavedState={...state};renderHistory()}
  if(state.sleepRemaining===0&&state.reason==='sleep')$('quran-sleep').value='0';renderState();
 }
 if(native)native.onstate=receive;else web.onstate=receive;
 async function queue(){const q=await context.getQueue($('quran-reciter').value);if(!validQueue(q))throw Error('Missing audio');return {...q,...settings(),reciterName:RECITERS[q.reciter]}}
 async function play(index,position=0){const request=++playRequest;try{context.stopLegacy();const q=await queue();if(request!==playRequest||q.surah!==context.currentSurah())return;await command('settings',settings());if(request!==playRequest)return;await command('load',{...q,index:Math.max(0,Math.min(q.tracks.length-1,index)),position});if(native&&pendingSleep){await command('sleep',{minutes:pendingSleep});pendingSleep=0}}catch{error()}}
 async function resume(entry=readHistory()[0]){if(!entry)return;restoreActive=true;try{await command('pause');context.stopLegacy();$('quran-reciter').value=entry.reciter;localStorage.setItem('deen-quran-reciter',entry.reciter);await context.openSurah(entry.surah);await play(entry.index,entry.position)}catch{error()}finally{restoreActive=false}}
 function renderHistory(){const root=$('quran-listening-history');root.replaceChildren();const entries=readHistory();$('quran-listen-resume').hidden=!entries.length;$('quran-history-clear').disabled=!entries.length;if(!entries.length){root.textContent=word('empty');return}for(const entry of entries){const b=document.createElement('button');b.type='button';b.className='outline';b.textContent=entry.title+' · '+word('verse')+' '+(entry.index+1)+' · '+RECITERS[entry.reciter];b.onclick=()=>void resume(entry);root.append(b)}}
 const goals=document.createElement('details');goals.className='quran-options';goals.id='quran-daily-goals';
 const goalTitle=document.createElement('summary'),goalLabel=document.createElement('label'),goalName=document.createElement('span'),goalInput=document.createElement('input'),goalAdd=document.createElement('button'),goalProgress=document.createElement('progress'),goalStatus=document.createElement('p');
 goalInput.type='number';goalInput.min='1';goalInput.max='6236';goalInput.step='1';goalAdd.type='button';goalAdd.className='outline';goalStatus.setAttribute('role','status');goalLabel.append(goalName,goalInput);goals.append(goalTitle,goalLabel,goalAdd,goalProgress,goalStatus);tools.append(goals);
 const goalWords={fr:['Objectif quotidien','Versets par jour','Confirmer le dernier verset consulté','Versets confirmés'],en:['Daily goal','Verses per day','Confirm last viewed verse','Confirmed verses'],tr:['Günlük hedef','Günlük ayet','Son görüntülenen ayeti onayla','Onaylanan ayetler'],de:['Tagesziel','Verse pro Tag','Zuletzt angesehenen Vers bestätigen','Bestätigte Verse'],ar:['الهدف اليومي','آيات في اليوم','تأكيد آخر آية تمت مشاهدتها','الآيات المؤكدة']};
 function goalDay(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
 const goalStorage={getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)};
 const goalUnavailable={fr:'Certaines données de lecture sont indisponibles. Les confirmations sont suspendues pour éviter un double comptage ou une perte.',en:'Some reading data is unavailable. Confirmations are paused to avoid double counting or data loss.',tr:'Bazı okuma verileri kullanılamıyor. Çifte sayımı veya veri kaybını önlemek için onaylar duraklatıldı.',de:'Einige Lesedaten sind nicht verfügbar. Bestätigungen sind pausiert, um Doppelzählung oder Datenverlust zu vermeiden.',ar:'بعض بيانات القراءة غير متاحة. تم إيقاف التأكيدات مؤقتًا لتجنب العدّ المزدوج أو فقدان البيانات.'};
 const goalFailed={fr:'La sauvegarde n’a pas pu être terminée. Vérifie le stockage de cet appareil.',en:'Saving could not be completed. Check this device’s storage.',tr:'Kaydetme tamamlanamadı. Bu cihazın depolama alanını kontrol et.',de:'Das Speichern konnte nicht abgeschlossen werden. Prüfe den Speicher dieses Geräts.',ar:'تعذّر إكمال الحفظ. تحقّق من مساحة التخزين على هذا الجهاز.'};
 let goalSaveFailed=false;
 function readGoal(){return readQuranGoal(goalStorage,goalDay())}
 function goalPosition(){const p=readAutoPosition(),key=p?p.s+':'+p.a:null;return validGoalVerse(key)?key:null}

 const goalStats=document.createElement('p');goals.append(goalStats);
 const planLabel=document.createElement('label'),planName=document.createElement('span'),planSelect=document.createElement('select'),planInfo=document.createElement('p');planLabel.append(planName,planSelect);goals.append(planLabel,planInfo);
 const planWords={fr:['Programme de lecture intégrale','jours','Pages par jour (Mushaf Hafs, 604 pages)','Juz par jour en moyenne','Aucun programme'],en:['Complete Quran reading plan','days','Pages per day (604-page Hafs Mushaf)','Average Juz per day','No plan'],tr:['Hatim programı','gün','Günlük sayfa (604 sayfalık Hafs Mushafı)','Günlük ortalama cüz','Program yok'],de:['Koran-Leseplan','Tage','Seiten pro Tag (604-seitiger Hafs-Mushaf)','Durchschnittliche Juz pro Tag','Kein Plan'],ar:['برنامج ختم القرآن','أيام','صفحات يوميًا (مصحف حفص ٦٠٤ صفحات)','متوسط الأجزاء يوميًا','بدون برنامج']};
 for(const n of [0,7,15,30,60]){const option=document.createElement('option');option.value=String(n);planSelect.append(option)}
 function renderPlan(){const w=planWords[language()]||planWords.fr;let n=0;try{n=Number(localStorage.getItem('deen-quran-reading-plan'))}catch{}if(!Number.isInteger(n)||n<1||n>366)n=0;
  planName.textContent=w[0];for(const o of Array.from(planSelect.options))if(o.dataset.custom==='true')o.remove();
  if(n&&![7,15,30,60].includes(n)){const o=document.createElement('option');o.value=String(n);o.dataset.custom='true';planSelect.append(o);}
  for(const o of planSelect.options)o.textContent=o.value==='0'?w[4]:o.value+' '+w[1];planSelect.value=String(n);
  planInfo.textContent=n?w[2]+' : '+Math.ceil(604/n)+' · '+w[3]+' : '+new Intl.NumberFormat(language(),{maximumFractionDigits:2}).format(30/n):''}
 const planPage=document.createElement('input'),planPageLabel=document.createElement('label'),planPageName=document.createElement('span'),planConfirm=document.createElement('button'),planMeter=document.createElement('progress'),planCount=document.createElement('p');
 planCount.id='quran-khatm-pages-status';planCount.setAttribute('aria-live','polite');
 planPage.type='number';planPage.min='1';planPage.max='604';planPage.step='1';planConfirm.type='button';planConfirm.className='outline';planPageLabel.append(planPageName,planPage);goals.append(planPageLabel,planConfirm,planMeter,planCount);
 const pageWords={fr:['Page Hafs lue','Confirmer la page','Pages confirmées'],en:['Hafs page read','Confirm page','Confirmed pages'],tr:['Okunan Hafs sayfası','Sayfayı onayla','Onaylanan sayfalar'],de:['Gelesene Hafs-Seite','Seite bestätigen','Bestätigte Seiten'],ar:['صفحة حفص المقروءة','تأكيد الصفحة','الصفحات المؤكدة']};
 const khatmStorage={getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value),removeItem:key=>localStorage.removeItem(key)};
 function recoverKhatmRestart(){return recoverArchive(khatmStorage);}
 try{recoverKhatmRestart()}catch{}
 const unavailablePages={fr:'Progression du Khatm indisponible.',en:'Khatm progress unavailable.',tr:'Hatim ilerlemesi kullanılamıyor.',de:'Khatm-Fortschritt nicht verfügbar.',ar:'تقدّم الختمة غير متاح.'};
 function readPlanPages(strict=false){
  const pages=readKhatmPages({getItem:key=>localStorage.getItem(key)});
  if(strict&&pages===null)throw Error('Khatm confirmations unavailable');
  return pages;
 }
 function renderPlanPages(){
  const w=pageWords[language()]||pageWords.fr,a=readPlanPages();
  planPageName.textContent=w[0];planConfirm.textContent=w[1];planMeter.max=604;planMeter.setAttribute('aria-label',w[2]);
  planMeter.hidden=a===null;
  if(a===null){
   planMeter.removeAttribute('value');
   planCount.textContent=unavailablePages[language()]||unavailablePages.fr;
  }else{
   planMeter.value=a.length;
   planCount.textContent=w[2]+' : '+a.length+' / 604 ('+Math.round(a.length/604*100)+' %)';
  }
 }
 function dailyBaseline(){
  try{return JSON.parse(localStorage.getItem(KHATM_DAY_KEY));}catch{return null;}
 }
 const dailyWords={
  fr:['Pages confirmées aujourd’hui','Objectif du jour atteint','Impossible d’enregistrer la progression.'],
  en:['Pages confirmed today','Daily goal reached','Could not save progress.'],
  tr:['Bugün onaylanan sayfalar','Günlük hedefe ulaşıldı','İlerleme kaydedilemedi.'],
  de:['Heute bestätigte Seiten','Tagesziel erreicht','Fortschritt konnte nicht gespeichert werden.'],
  ar:['الصفحات المؤكّدة اليوم','اكتمل هدف اليوم','تعذّر حفظ التقدّم.']
 };
 planConfirm.onclick=()=>{
  const n=Number(planPage.value);
  if(!Number.isInteger(n)||n<1||n>604)return;
  customStatus.textContent='';
  try{
   const pages=readPlanPages(true);
   if(!pages.includes(n)){
    const start=localStorage.getItem('deen-quran-plan-start'),duration=Number(localStorage.getItem('deen-quran-reading-plan'));
    const day=goalDay(),baseline=dailyBaseline();
    if(start&&duration>0&&!validBaseline(baseline,start,duration,day,new Set(pages))){
     // The baseline alone confers no credit if writing the page later fails.
     localStorage.setItem(KHATM_DAY_KEY,JSON.stringify({start,duration,day,pages}));
    }
    localStorage.setItem('deen-quran-plan-pages',JSON.stringify([...pages,n]));
   }
  }catch{customStatus.textContent=(dailyWords[language()]||dailyWords.fr)[2];}
  renderPlanPages();renderPlanForecast();renderKhatmHistory();syncMushafConfirm();
 };
 const mushafConfirm=document.createElement('button');mushafConfirm.type='button';mushafConfirm.className='outline';mushafConfirm.id='mushaf-confirm-read';
 const mushafBookmark=$('mushaf-bookmark-toggle'),mushafReader=$('mushaf-reader');
 mushafBookmark.after(mushafConfirm);
 function syncMushafConfirm(){mushafConfirm.textContent=(pageWords[language()]||pageWords.fr)[1];mushafConfirm.disabled=mushafBookmark.disabled||mushafReader.hidden||mushafReader.getAttribute('aria-busy')!=='false';syncPageButtons()}
 const mushafObserver=new MutationObserver(syncMushafConfirm);mushafObserver.observe(mushafBookmark,{attributes:true,attributeFilter:['disabled']});mushafObserver.observe(mushafReader,{attributes:true,attributeFilter:['hidden','aria-busy']});
 const secondConfirm=mushafConfirm.cloneNode(false);secondConfirm.id='mushaf-confirm-read-second';mushafConfirm.after(secondConfirm);
 function confirmDisplayedPage(image,button){syncMushafConfirm();if(button.disabled||button.hidden||!image||!image.getAttribute('src')||image.dataset.edition!=='hafs')return;const n=Number(image.dataset.page);if(!Number.isInteger(n)||n<1||n>604)return;planPage.value=String(n);planConfirm.click();syncMushafConfirm()}
 mushafConfirm.onclick=()=>confirmDisplayedPage($('mushaf-page-image'),mushafConfirm);
 secondConfirm.onclick=()=>confirmDisplayedPage($('mushaf-page-image-second'),secondConfirm);
 function syncPageButtons(){const pages=readPlanPages(),confirmed=new Set(pages);for(const [button,image] of [[mushafConfirm,$('mushaf-page-image')],[secondConfirm,$('mushaf-page-image-second')]]){const n=Number(image?.dataset.page),available=!!image?.getAttribute('src')&&image.dataset.edition==='hafs'&&Number.isInteger(n)&&n>=1&&n<=604;button.hidden=!available;button.disabled=pages===null||!available||confirmed.has(n)||mushafBookmark.disabled||mushafReader.hidden||mushafReader.getAttribute('aria-busy')!=='false';button.textContent=confirmed.has(n)?'✓ '+n+' · '+(pageWords[language()]||pageWords.fr)[0]:(pageWords[language()]||pageWords.fr)[1]+(confirmed.has(n)?'':' : '+(available?n:''))}}
 for(const id of ['mushaf-page-image','mushaf-page-image-second'])mushafObserver.observe($(id),{attributes:true,attributeFilter:['src','data-edition','data-page']});
 syncPageButtons();
 const planForecast=document.createElement('p');goals.append(planForecast);
 const forecastWords={fr:['Pages restantes','Date cible','Pages restantes par jour','Objectif dépassé'],en:['Remaining pages','Target date','Remaining pages per day','Target date passed'],tr:['Kalan sayfalar','Hedef tarih','Günlük kalan sayfa','Hedef tarih geçti'],de:['Verbleibende Seiten','Zieldatum','Verbleibende Seiten pro Tag','Zieldatum überschritten'],ar:['الصفحات المتبقية','التاريخ المستهدف','الصفحات المتبقية يوميًا','انقضى الموعد المستهدف']};
 const customWords={
 fr:['Khatm intelligent · date personnalisée','Choisir une date de fin','Enregistrer la date cible','Pages à lire aujourd’hui (proposition)','Lecture intégrale terminée','Choisis une date entre aujourd’hui et les 365 prochains jours.','Impossible d’enregistrer la date.','Date enregistrée. Les pages confirmées sont conservées.','Les pages proposées sont les premières pages non confirmées. Confirme seulement celles réellement lues.'],
 en:['Smart Khatm · custom date','Choose a completion date','Save target date','Suggested pages for today','Complete reading finished','Choose a date from today through the next 365 days.','Could not save date.','Date saved. Confirmed pages are preserved.','Suggested pages are the first unconfirmed pages. Confirm only pages you actually read.'],
 tr:['Akıllı hatim · özel tarih','Bitiş tarihi seç','Hedef tarihi kaydet','Bugün için önerilen sayfalar','Hatim tamamlandı','Bugün ile önümüzdeki 365 gün arasında tarih seç.','Tarih kaydedilemedi.','Tarih kaydedildi. Onaylanan sayfalar korundu.','Öneriler ilk onaylanmamış sayfalardır. Yalnızca okuduğun sayfaları onayla.'],
 de:['Intelligenter Khatm · eigenes Datum','Abschlussdatum wählen','Zieldatum speichern','Vorgeschlagene Seiten für heute','Lesung abgeschlossen','Wähle ein Datum von heute bis in 365 Tagen.','Datum konnte nicht gespeichert werden.','Datum gespeichert. Bestätigte Seiten bleiben erhalten.','Vorgeschlagen werden die ersten unbestätigten Seiten. Bestätige nur tatsächlich gelesene Seiten.'],
 ar:['ختمة ذكية · تاريخ مخصص','اختر تاريخ الإتمام','حفظ التاريخ المستهدف','الصفحات المقترحة لليوم','اكتملت الختمة','اختر تاريخًا من اليوم إلى 365 يومًا قادمة.','تعذر حفظ التاريخ.','تم حفظ التاريخ مع الاحتفاظ بالصفحات المؤكدة.','الصفحات المقترحة هي أول الصفحات غير المؤكدة. أكد فقط ما قرأته فعلاً.']};
 const customTitle=document.createElement('h4'),customLabel=document.createElement('label'),customName=document.createElement('span'),customDate=document.createElement('input'),customSave=document.createElement('button'),customStatus=document.createElement('p'),dailyPages=document.createElement('p'),dailyHelp=document.createElement('p');
 customDate.type='date';customDate.id='quran-khatm-date';customLabel.append(customName,customDate);customSave.type='button';customSave.className='outline';customSave.id='quran-khatm-save-date';customStatus.setAttribute('role','status');dailyPages.id='quran-khatm-today';
 const nextKhatm=document.createElement('button');nextKhatm.type='button';nextKhatm.id='quran-khatm-open-next';nextKhatm.className='outline';
 const nextWords={fr:['Ouvrir la page {page} du Mushaf Hafs','Page indisponible : vérifie les ressources du Mushaf.'],en:['Open Hafs Mushaf page {page}','Page unavailable: check Mushaf resources.'],tr:['Hafs Mushafı {page}. sayfayı aç','Sayfa kullanılamıyor: Mushaf kaynaklarını kontrol et.'],de:['Hafs-Mushaf Seite {page} öffnen','Seite nicht verfügbar: Mushaf-Ressourcen prüfen.'],ar:['افتح صفحة {page} من مصحف حفص','الصفحة غير متاحة: تحقق من موارد المصحف.']};
 let nextPageNumber=null,openingKhatm=false;
 const dailyCount=document.createElement('p');dailyCount.id='quran-khatm-count';dailyCount.setAttribute('aria-live','polite');
 goals.append(customTitle,customLabel,customSave,customStatus,dailyCount,dailyPages,nextKhatm,dailyHelp);
 function showNextKhatm(page){
  nextPageNumber=page;nextKhatm.hidden=page===null;
  if(page===null)nextKhatm.style.setProperty('display','none','important');else nextKhatm.style.removeProperty('display');
  nextKhatm.disabled=openingKhatm||page===null;
  if(page!==null)nextKhatm.textContent=(nextWords[language()]||nextWords.fr)[0].replace('{page}',String(page));
 }
 nextKhatm.onclick=async()=>{
  if(openingKhatm||!nextPageNumber||section.hidden)return;
  // Recalculate from current local progress, never mark a page as read.
  const page=nextPageNumber;renderPlanPages();renderPlanForecast();renderKhatmHistory();syncMushafConfirm();
  if(page!==nextPageNumber)return;
  openingKhatm=true;showNextKhatm(page);customStatus.textContent='';
  try{if(!await context.openKhatmPage?.(page))customStatus.textContent=(nextWords[language()]||nextWords.fr)[1];}
  catch{customStatus.textContent=(nextWords[language()]||nextWords.fr)[1];}
  finally{openingKhatm=false;renderPlanForecast();}
 };
 function renderPlanForecast(){
  const w=forecastWords[language()]||forecastWords.fr,c=customWords[language()]||customWords.fr,today=goalDay();
  customTitle.textContent=c[0];customName.textContent=c[1];customSave.textContent=c[2];dailyHelp.textContent=c[8];
  customDate.min=today;customDate.max=new Date((khatmDayNumber(today)+365)*86400000).toISOString().slice(0,10);
  let start;try{start=localStorage.getItem('deen-quran-plan-start')}catch{}
  const pages=readPlanPages();
  const result=khatmForecast({start,duration:Number(planSelect.value),today,pages,baseline:dailyBaseline()});
  const labels=dailyWords[language()]||dailyWords.fr;
  dailyCount.textContent=result?.dailyTarget?labels[0]+' · '+result.doneToday+' / '+result.dailyTarget:'';
  planForecast.textContent='';dailyPages.textContent='';showNextKhatm(result?.next[0]?.from??null);
  if(document.activeElement!==customDate)customDate.value=result&&result.target>=today&&result.target<=customDate.max?result.target:'';
  if(!result)return;
  const formatted=new Intl.DateTimeFormat(language(),{dateStyle:'medium',timeZone:'UTC'}).format(new Date(result.target+'T00:00:00Z'));
  planForecast.textContent=w[0]+' : '+result.remaining+' · '+w[1]+' : '+formatted+' · '+(result.overdue?w[3]:w[2]+' : '+result.perDay);
  dailyPages.textContent=result.complete?c[4]:result.overdue?w[3]:!result.next.length?labels[1]:c[3]+' : '+result.next.map(r=>r.from===r.to?String(r.from):r.from+'–'+r.to).join(', ');
 }
 customSave.onclick=()=>{
  const c=customWords[language()]||customWords.fr,today=goalDay(),duration=khatmDuration(today,customDate.value);
  if(duration===null){customStatus.textContent=c[5];return;}
  try{
   readPlanPages(true);
   const oldStart=localStorage.getItem('deen-quran-plan-start');
   localStorage.setItem('deen-quran-plan-start',today);
   try{localStorage.setItem('deen-quran-reading-plan',String(duration))}
   catch(error){if(oldStart===null)localStorage.removeItem('deen-quran-plan-start');else localStorage.setItem('deen-quran-plan-start',oldStart);throw error;}
   customStatus.textContent=c[7];renderPlan();renderPlanForecast();
  }catch{customStatus.textContent=c[6];}
 };
 const khatmHistory=document.createElement('p'),khatmRestart=document.createElement('button'),khatmRetry=document.createElement('button'),archiveStatus=document.createElement('p');
 khatmHistory.id='quran-khatm-history-count';khatmHistory.tabIndex=-1;archiveStatus.id='quran-khatm-archive-status';archiveStatus.setAttribute('role','status');
 for(const button of [khatmRestart,khatmRetry]){button.type='button';button.className='outline';}
 const archiveToggle=document.createElement('button'),archivePanel=document.createElement('div'),archiveNote=document.createElement('p'),archiveList=document.createElement('ul'),archiveMore=document.createElement('button');
 archiveToggle.type=archiveMore.type='button';archiveToggle.className=archiveMore.className='outline';
 archiveToggle.id='quran-khatm-history-toggle';archivePanel.id='quran-khatm-history-panel';archiveList.id='quran-khatm-history-list';archiveMore.id='quran-khatm-history-more';
 archiveToggle.setAttribute('aria-controls',archivePanel.id);archiveToggle.setAttribute('aria-expanded','false');
 archivePanel.hidden=true;archiveToggle.hidden=true;archiveNote.className='note';archiveList.setAttribute('role','list');
 archivePanel.append(archiveNote,archiveList,archiveMore);
 goals.append(khatmHistory,archiveToggle,archivePanel,khatmRestart,khatmRetry,archiveStatus);
 const khatmWords={
  fr:['Lectures intégrales terminées','Commencer un nouveau Khatm','Archiver cette lecture intégrale et recommencer ?','Historique du Khatm indisponible.','Réessayer la récupération','Archivage non terminé. Réessaie après vérification des données.'],
  en:['Completed Quran readings','Start a new Khatm','Archive this completed reading and start again?','Khatm history unavailable.','Retry recovery','Archiving not completed. Retry after checking your data.'],
  tr:['Tamamlanan hatimler','Yeni hatim başlat','Tamamlanan hatim arşivlensin ve yeniden başlansın mı?','Hatim geçmişi kullanılamıyor.','Kurtarmayı yeniden dene','Arşivleme tamamlanmadı. Verilerini kontrol ettikten sonra tekrar dene.'],
  de:['Abgeschlossene Koranlesungen','Neuen Khatm beginnen','Abgeschlossene Lesung archivieren und neu beginnen?','Khatm-Verlauf nicht verfügbar.','Wiederherstellung erneut versuchen','Archivierung nicht abgeschlossen. Prüfe deine Daten und versuche es erneut.'],
  ar:['الختمات المكتملة','بدء ختمة جديدة','هل تريد حفظ الختمة المكتملة والبدء من جديد؟','سجل الختمات غير متاح.','إعادة محاولة الاسترداد','لم تكتمل الأرشفة. أعد المحاولة بعد التحقق من بياناتك.']
 };
 const archiveViewWords={
  fr:['Consulter mes Khatms','Masquer l’historique','Archivé le','Début du programme enregistré','Début du programme non renseigné','Afficher {n} autres','Dernières archives enregistrées en premier. Ces dates ne mesurent pas la durée réelle de lecture.'],
  en:['View my Khatms','Hide history','Archived on','Recorded plan start','Plan start not recorded','Show {n} more','Most recently saved archives first. These dates do not measure actual reading time.'],
  tr:['Hatimlerimi görüntüle','Geçmişi gizle','Arşiv tarihi','Kaydedilen program başlangıcı','Program başlangıcı kaydedilmemiş','{n} kayıt daha göster','Son kaydedilen arşivler önce gösterilir. Bu tarihler gerçek okuma süresini ölçmez.'],
  de:['Meine Khatms ansehen','Verlauf ausblenden','Archiviert am','Gespeicherter Planbeginn','Planbeginn nicht gespeichert','{n} weitere anzeigen','Zuletzt gespeicherte Archive zuerst. Diese Daten messen nicht die tatsächliche Lesezeit.'],
  ar:['عرض ختماتي','إخفاء السجل','تاريخ الأرشفة','بداية البرنامج المسجّلة','بداية البرنامج غير مسجّلة','عرض {n} أخرى','الأرشيفات المحفوظة حديثًا أولًا. لا تعكس هذه التواريخ مدة القراءة الفعلية.']
 };
 let archiveFailed=false,archiveOpen=false,archiveLimit=KHATM_HISTORY_BATCH,archiveFingerprint=null,archiveRendered=null;
 function renderArchiveView(history){
  const lang=language(),w=archiveViewWords[lang]||archiveViewWords.fr;
  const fingerprint=history===null?null:JSON.stringify(history.map(v=>[v.completed,v.started??null]));
  if(fingerprint!==archiveFingerprint){archiveFingerprint=fingerprint;archiveLimit=KHATM_HISTORY_BATCH;}
  const available=!!history?.length;
  if(!available){
   archiveOpen=false;
   if(document.activeElement===archiveToggle||archivePanel.contains(document.activeElement))khatmHistory.focus({preventScroll:true});
  }
  archiveToggle.hidden=!available;
  archiveToggle.textContent=w[archiveOpen?1:0];archiveToggle.setAttribute('aria-expanded',String(archiveOpen));
  archivePanel.hidden=!archiveOpen;
  if(!archiveOpen){
   archiveList.replaceChildren();archiveMore.hidden=true;archiveRendered=null;return;
  }
  const view=khatmArchiveHistoryPage(history,archiveLimit);
  const renderKey=JSON.stringify([lang,fingerprint,archiveLimit]);
  if(archiveRendered===renderKey)return;
  archiveRendered=renderKey;archiveNote.textContent=w[6];archiveList.replaceChildren();
  const format=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'});
  function dateLine(label,day){
   const line=document.createElement('span'),time=document.createElement('time');
   time.dateTime=day;time.textContent=format.format(new Date(day+'T00:00:00Z'));line.append(label+' : ',time);return line;
  }
  for(const entry of view.entries){
   const item=document.createElement('li'),start=document.createElement('span');
   item.tabIndex=-1;item.append(dateLine(w[2],entry.archived));
   if(entry.planStart===null){start.textContent=w[4];item.append(start);}
   else item.append(dateLine(w[3],entry.planStart));
   archiveList.append(item);
  }
  archiveMore.hidden=view.remaining===0;
  archiveMore.textContent=w[5].replace('{n}',new Intl.NumberFormat(lang).format(Math.min(KHATM_HISTORY_BATCH,view.remaining)));
 }
 archiveToggle.onclick=()=>{archiveOpen=!archiveOpen;archiveLimit=KHATM_HISTORY_BATCH;renderKhatmHistory();};
 archiveMore.onclick=()=>{
  const previous=archiveList.children.length;
  archiveLimit+=KHATM_HISTORY_BATCH;renderKhatmHistory();
  // Keep the new rows discoverable instead of moving focus to the relocated
  // (or now hidden) button at the bottom of the expanded list.
  if(archiveOpen)(archiveList.children[previous]||archiveToggle).focus();
 };

 function renderKhatmHistory(){
  const w=khatmWords[language()]||khatmWords.fr,a=readKhatmHistory(khatmStorage),pending=hasKhatmPending(khatmStorage),pages=readPlanPages();
  const candidate=khatmArchiveCandidate(khatmStorage);
  khatmHistory.textContent=w[0]+' : '+(a===null?'—':a.length);
  renderArchiveView(a);
  khatmRestart.textContent=w[1];khatmRestart.disabled=!candidate;
  khatmRetry.textContent=w[4];khatmRetry.hidden=!pending;
  khatmRetry.style.display=pending?'':'none';
  archiveStatus.textContent=archiveFailed||pending?w[5]:a===null||pages?.length===604&&!candidate?w[3]:'';
 }
 khatmRestart.onclick=()=>{
  const candidate=khatmArchiveCandidate(khatmStorage),day=goalDay();
  if(!candidate){renderGoal();return;}
  if(!window.confirm((khatmWords[language()]||khatmWords.fr)[2]))return;
  archiveFailed=false;
  try{if(goalDay()!==day)throw Error('Khatm date changed');restartKhatm(khatmStorage,candidate,day);}
  catch{archiveFailed=!hasKhatmPending(khatmStorage);}
  renderGoal();
 };
 khatmRetry.onclick=()=>{
  archiveFailed=false;
  try{recoverKhatmRestart();}catch{archiveFailed=!hasKhatmPending(khatmStorage);}
  renderGoal();
 };
 planSelect.onchange=()=>{try{readPlanPages(true);localStorage.setItem('deen-quran-reading-plan',planSelect.value);localStorage.setItem('deen-quran-plan-start',goalDay())}catch{}renderPlan();renderPlanForecast()};

 const goalChart=document.createElement('div');goalChart.style.cssText='display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:12px 0';goals.append(goalChart);
 const goalCalendar=document.createElement('div');goalCalendar.id='quran-reading-calendar';goals.append(goalCalendar);
 function renderGoalCalendar(h){
  const locale=({fr:'fr-FR',en:'en-GB',tr:'tr-TR',de:'de-DE',ar:'ar'})[language()]||'fr-FR',now=new Date(),year=now.getFullYear(),month=now.getMonth();
  const heading=document.createElement('h4'),grid=document.createElement('div');heading.textContent=new Intl.DateTimeFormat(locale,{month:'long',year:'numeric'}).format(now);grid.style.cssText='display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center';
  const first=new Date(year,month,1),offset=(first.getDay()+6)%7,days=new Date(year,month+1,0).getDate();
  for(let i=0;i<7;i++){const label=document.createElement('small');label.textContent=new Intl.DateTimeFormat(locale,{weekday:'narrow'}).format(new Date(2024,0,1+i));grid.append(label)}
  for(let i=0;i<offset;i++)grid.append(document.createElement('span'));
  for(let day=1;day<=days;day++){const d=new Date(year,month,day),key=[year,String(month+1).padStart(2,'0'),String(day).padStart(2,'0')].join('-'),n=h[key]||0,cell=document.createElement('span');cell.textContent=String(day)+(n?' ✓':'');cell.style.cssText='padding:5px 0;border-radius:5px;'+(n?'background:#16856b;color:white;':'');cell.title=new Intl.DateTimeFormat(locale,{dateStyle:'full'}).format(d)+' : '+n;cell.setAttribute('aria-label',cell.title);if(day===now.getDate())cell.setAttribute('aria-current','date');grid.append(cell)}
  goalCalendar.replaceChildren(heading,grid);
 }
 function renderGoalChart(h){
  const locale=({fr:'fr-FR',en:'en-GB',tr:'tr-TR',de:'de-DE',ar:'ar'})[language()]||'fr-FR';
  const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const k=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');return {d,n:h[k]||0}});
  const max=Math.max(1,...days.map(x=>x.n));goalChart.replaceChildren();
  for(const {d,n} of days){const cell=document.createElement('div'),count=document.createElement('small'),track=document.createElement('div'),bar=document.createElement('div'),label=document.createElement('small');cell.style.cssText='display:grid;justify-items:center;gap:4px;min-width:0';count.textContent=String(n);track.style.cssText='height:72px;width:65%;display:flex;align-items:flex-end';bar.style.cssText='width:100%;border-radius:4px;background:#16856b;height:'+Math.round(n/max*100)+'%';label.textContent=new Intl.DateTimeFormat(locale,{weekday:'short'}).format(d);cell.setAttribute('aria-label',new Intl.DateTimeFormat(locale,{dateStyle:'full'}).format(d)+' : '+n);track.append(bar);cell.append(count,track,label);goalChart.append(cell)}
 }

 const statsWords={fr:['7 derniers jours','30 derniers jours'],en:['Last 7 days','Last 30 days'],tr:['Son 7 gün','Son 30 gün'],de:['Letzte 7 Tage','Letzte 30 Tage'],ar:['آخر ٧ أيام','آخر ٣٠ يومًا']};
 function renderGoalStats(v){const h=v.history;const labels=statsWords[language()]||statsWords.fr;const total=n=>{let sum=0;for(let i=0;i<n;i++){const d=new Date();d.setDate(d.getDate()-i);const k=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');sum+=h[k]||0}return sum};goalStats.textContent=labels[0]+' : '+total(7)+' · '+labels[1]+' : '+total(30);renderGoalChart(h);renderGoalCalendar(h)}
 function saveGoal(change){try{updateQuranGoal(goalStorage,change,goalDay());goalSaveFailed=false}catch{goalSaveFailed=true}renderGoal()}
 function renderGoal(){const w=goalWords[language()]||goalWords.fr,v=readGoal();goalTitle.textContent=w[0];goalName.textContent=w[1];goalInput.value=String(v.target);goalInput.disabled=!v.writable;goalAdd.textContent=w[2];goalAdd.disabled=!v.writable||!goalPosition();goalProgress.max=v.target;goalProgress.value=Math.min(v.target,v.count);goalProgress.setAttribute('aria-label',w[3]);goalStatus.textContent=w[3]+' : '+v.count+' / '+v.target+(v.partial?' · '+(goalUnavailable[language()]||goalUnavailable.fr):'')+(goalSaveFailed?' · '+(goalFailed[language()]||goalFailed.fr):'');renderGoalStats(v);renderPlan();renderPlanPages();syncMushafConfirm();renderPlanForecast();renderKhatmHistory()}
 goalInput.onchange=()=>{const n=Number(goalInput.value);if(Number.isInteger(n)&&n>=1&&n<=6236)saveGoal({target:n});else renderGoal()};
 goalAdd.onclick=()=>{const key=goalPosition();if(key)saveGoal({verse:key})};
 let rollover;
 function refreshGoal(){
  clearTimeout(rollover);
  if(document.hidden)return;
  renderGoal();
  if(goals.open&&!section.hidden){
   const now=new Date(),midnight=new Date(now);midnight.setHours(24,0,0,0);
   rollover=setTimeout(refreshGoal,midnight-now+100);
  }
 }
 goals.addEventListener('toggle',refreshGoal);
 document.addEventListener('visibilitychange',refreshGoal);
 new MutationObserver(()=>{if(goals.open)refreshGoal();}).observe(section,{attributes:true,attributeFilter:['hidden']});
 window.addEventListener('storage',e=>{
  if(!e.key||e.key===QURAN_GOAL_KEY||e.key===QURAN_GOAL_HISTORY_KEY||e.key==='deen-quran-auto-position'||e.key==='deen-quran-khatm-pending'||e.key==='deen-quran-khatm-history'||e.key===KHATM_DAY_KEY||e.key.startsWith('deen-quran-plan-')||e.key==='deen-quran-reading-plan'){
   if(goals.open&&!section.hidden)refreshGoal();else syncMushafConfirm();
  }
 });
 const divisions=document.createElement('details');divisions.className='quran-options';divisions.id='quran-divisions';
 const divisionTitle=document.createElement('summary');divisions.append(divisionTitle);
 const divisionLabels={fr:['Navigation par Juz et Hizb','Juz','Hizb','Afficher','Index indisponible'],en:['Juz and Hizb navigation','Juz','Hizb','Go','Index unavailable'],tr:['Cüz ve Hizb seçimi','Cüz','Hizb','Göster','Dizin kullanılamıyor'],de:['Juz- und Hizb-Navigation','Juz','Hizb','Anzeigen','Index nicht verfügbar'],ar:['التنقل بالأجزاء والأحزاب','الجزء','الحزب','عرض','الفهرس غير متاح']};
 const divisionStatus=document.createElement('p');divisionStatus.setAttribute('role','status');
 const referenceBox=document.createElement('form');referenceBox.id='quran-reference-search';
 const referenceInput=document.createElement('input');referenceInput.type='search';referenceInput.placeholder='2:255';referenceInput.maxLength=20;
 const referenceButton=document.createElement('button');referenceButton.type='submit';referenceButton.className='outline';
 const referenceStatus=document.createElement('p');referenceStatus.setAttribute('role','status');
 referenceBox.append(referenceInput,referenceButton,referenceStatus);tools.append(referenceBox);
 const referenceWords={fr:['Sourate : verset','Aller au verset','Référence invalide ou indisponible'],en:['Surah : verse','Go to verse','Invalid or unavailable reference'],tr:['Sure : ayet','Ayete git','Geçersiz veya kullanılamayan referans'],de:['Sure : Vers','Zum Vers','Ungültige oder nicht verfügbare Referenz'],ar:['السورة : الآية','انتقل إلى الآية','مرجع غير صالح أو غير متاح']};
 function translateReference(){const w=referenceWords[language()]||referenceWords.fr;referenceInput.setAttribute('aria-label',w[0]);referenceButton.textContent=w[1]}
 referenceBox.onsubmit=async event=>{event.preventDefault();referenceButton.disabled=true;referenceStatus.textContent='';try{const {parseQuranReference}=await import('./quran-search.mjs');const p=parseQuranReference(referenceInput.value);if(!p)throw Error('Invalid reference');const response=await fetch('./data/quran-divisions.json');if(!response.ok)throw Error('Index unavailable');const data=await response.json();if(!Number.isInteger(data.verseCounts?.[p.surah-1])||p.verse>data.verseCounts[p.surah-1])throw Error('Invalid verse');await context.openSurah(p.surah);if(context.currentSurah()!==p.surah)throw Error('Surah unavailable');context.showVerse?.(p.verse);const target=$('ayah-'+p.surah+'-'+p.verse);if(!target)throw Error('Verse unavailable');target.scrollIntoView({block:'center'})}catch{referenceStatus.textContent=(referenceWords[language()]||referenceWords.fr)[2]}finally{referenceButton.disabled=false}};
 translateReference();
 const globalSearch=document.createElement('details');globalSearch.id='quran-global-search';
 const globalTitle=document.createElement('summary'),globalForm=document.createElement('form'),globalInput=document.createElement('input'),globalButton=document.createElement('button'),globalStatus=document.createElement('p'),globalResults=document.createElement('div');
 globalInput.type='search';globalInput.maxLength=200;globalInput.required=true;globalButton.type='submit';globalButton.className='outline';globalStatus.setAttribute('role','status');
 const globalScope=document.createElement('select'),globalCancel=document.createElement('button');globalCancel.type='button';globalCancel.hidden=true;globalCancel.className='outline';
 for(const value of ['saved','complete']){const o=document.createElement('option');o.value=value;globalScope.append(o)}
 const scopeWords={fr:['Téléchargées','Coran complet','Annuler','Recherche en cours…','Recherche dans le Coran'],en:['Downloaded','Complete Quran','Cancel','Searching…','Search Quran'],tr:['İndirilenler','Tüm Kur’an','İptal','Aranıyor…','Kur’an’da ara'],de:['Heruntergeladen','Gesamter Koran','Abbrechen','Suche läuft…','Koran durchsuchen'],ar:['المحمّلة','القرآن كاملاً','إلغاء','جارٍ البحث…','البحث في القرآن']};
 let globalController=null;globalCancel.onclick=()=>globalController?.abort();
 const voiceButton=document.createElement('button');voiceButton.type='button';voiceButton.id='quran-voice-search';voiceButton.className='outline';
 const voiceWords={fr:['Dicter 🎙️','Arrêter','Écoute…','Reconnaissance vocale indisponible'],en:['Dictate 🎙️','Stop','Listening…','Voice recognition unavailable'],tr:['Sesle ara 🎙️','Durdur','Dinleniyor…','Ses tanıma kullanılamıyor'],de:['Diktieren 🎙️','Stopp','Höre zu…','Spracherkennung nicht verfügbar'],ar:['بحث صوتي 🎙️','إيقاف','جارٍ الاستماع…','التعرف الصوتي غير متاح']};
 let voiceSession=null;
 function syncVoice(){const w=voiceWords[language()]||voiceWords.fr;voiceButton.textContent=w[voiceSession?1:0];voiceButton.setAttribute('aria-pressed',String(!!voiceSession))}
 function stopVoice(){const session=voiceSession;voiceSession=null;try{session?.abort()}catch{}syncVoice()}
 voiceButton.onclick=()=>{if(voiceSession){stopVoice();globalStatus.textContent='';return}const w=voiceWords[language()]||voiceWords.fr;const Speech=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;if(!Speech||globalController||reciteController||state.playing||$('tilawa-try')?.disabled){globalStatus.textContent=w[3];return}try{const session=new Speech();voiceSession=session;session.lang=({fr:'fr-FR',en:'en-US',tr:'tr-TR',de:'de-DE',ar:'ar-SA'})[language()]||'fr-FR';session.continuous=false;session.interimResults=false;session.onresult=e=>{if(voiceSession!==session)return;globalInput.value=String(e.results?.[0]?.[0]?.transcript||'').slice(0,200);globalStatus.textContent=''};session.onerror=()=>{if(voiceSession===session){globalStatus.textContent=w[3];stopVoice()}};session.onend=()=>{if(voiceSession===session){voiceSession=null;syncVoice();if(globalStatus.textContent===w[2])globalStatus.textContent=''}};session.start();globalStatus.textContent=w[2];syncVoice()}catch{stopVoice();globalStatus.textContent=w[3]}};
 globalSearch.addEventListener('toggle',()=>{if(!globalSearch.open)stopVoice()});document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()});
 const reciteSearch=document.createElement('button');reciteSearch.type='button';reciteSearch.id='quran-recitation-search';reciteSearch.className='outline';
 const reciteWords={fr:['Réciter pour rechercher','Arrêter','Chargement de Tilawa…','Récite un passage','Recherche par récitation indisponible'],en:['Recite to search','Stop','Loading Tilawa…','Recite a passage','Recitation search unavailable'],tr:['Okuyarak ara','Durdur','Tilawa yükleniyor…','Bir bölüm oku','Tilavet araması kullanılamıyor'],de:['Rezitation suchen','Stopp','Tilawa wird geladen…','Rezitiere einen Abschnitt','Rezitationssuche nicht verfügbar'],ar:['البحث بالتلاوة','إيقاف','جارٍ تحميل تلاوة…','اتلُ مقطعاً','البحث بالتلاوة غير متاح']};
 let reciteController=null;
 function syncReciteSearch(){reciteSearch.textContent=(reciteWords[language()]||reciteWords.fr)[reciteController?1:0];reciteSearch.setAttribute('aria-pressed',String(!!reciteController))}
 function stopReciteSearch(){reciteController?.abort()}
 reciteSearch.onclick=async()=>{if(reciteController){stopReciteSearch();return}const w=reciteWords[language()]||reciteWords.fr;if(globalController||state.playing||$('tilawa-try')?.disabled){globalStatus.textContent=w[4];return}stopVoice();const controller=new AbortController();reciteController=controller;syncReciteSearch();globalResults.replaceChildren();globalStatus.textContent=w[2];const seen=new Set();let handle;const timeout=setTimeout(()=>controller.abort(),90000);try{const {startRecitationSearch,recitationResultDetails}=await import('./quran-search.mjs');handle=await startRecitationSearch({signal:controller.signal,onError:()=>controller.abort(),onPosition:p=>{if(controller.signal.aborted)return;const key=p.surah+':'+p.verse;if(seen.has(key)||seen.size>=30)return;seen.add(key);const b=document.createElement('button');b.type='button';b.className='outline';b.style.cssText='display:block;width:100%;margin:8px 0;padding:12px;text-align:start;white-space:normal;border-radius:12px';const heading=document.createElement('strong');heading.textContent=key;b.append(heading);b.onclick=()=>{stopReciteSearch();referenceInput.value=key;referenceBox.requestSubmit()};globalResults.append(b);const lang=language();recitationResultDetails(p.surah,p.verse,lang,{signal:controller.signal}).then(d=>{if(controller.signal.aborted||!b.isConnected||language()!==lang)return;heading.textContent=d.name+' · '+key;const arabic=document.createElement('span');arabic.dir='rtl';arabic.lang='ar';arabic.style.cssText='display:block;font-size:1.4em;line-height:1.9;margin:8px 0';arabic.textContent=d.arabic;b.append(arabic);if(d.translation){const translated=document.createElement('span');translated.style.display='block';translated.textContent=d.translation;b.append(translated)}}).catch(()=>{})}});if(!controller.signal.aborted){globalStatus.textContent=w[3];await new Promise(resolve=>controller.signal.addEventListener('abort',resolve,{once:true}))}}catch(error){if(!controller.signal.aborted)globalStatus.textContent=error?.message==='engine-release-pending'?engineReleasePendingText(language()):w[4]}finally{clearTimeout(timeout);try{await handle?.stop()}catch{}reciteController=null;syncReciteSearch();if(globalStatus.textContent===w[2]||globalStatus.textContent===w[3])globalStatus.textContent=''}};
 globalSearch.addEventListener('toggle',()=>{if(!globalSearch.open)stopReciteSearch()});document.addEventListener('visibilitychange',()=>{if(document.hidden)stopReciteSearch()});
 // Never keep a microphone open once the reader is left or playback starts.
 stopListening=()=>{stopVoice();stopReciteSearch()};
 new MutationObserver(()=>{if(section.hidden)stopListening()}).observe(section,{attributes:true,attributeFilter:['hidden']});window.addEventListener('pagehide',stopListening);
 globalForm.append(globalInput,voiceButton,reciteSearch,globalScope,globalButton,globalCancel);globalSearch.append(globalTitle,globalForm,globalStatus,globalResults);tools.append(globalSearch);
 const globalWords={fr:['Recherche dans les sourates téléchargées','Rechercher','Sourates analysées','Aucun résultat','Recherche indisponible'],en:['Search downloaded surahs','Search','Surahs searched','No results','Search unavailable'],tr:['İndirilen surelerde ara','Ara','Aranan sureler','Sonuç yok','Arama kullanılamıyor'],de:['Heruntergeladene Suren durchsuchen','Suchen','Durchsuchte Suren','Keine Ergebnisse','Suche nicht verfügbar'],ar:['البحث في السور المحملة','بحث','السور التي تم البحث فيها','لا توجد نتائج','البحث غير متاح']};
 function translateGlobalSearch(){syncVoice();syncReciteSearch();const w=globalWords[language()]||globalWords.fr;const s=scopeWords[language()]||scopeWords.fr;globalTitle.textContent=s[4];globalInput.setAttribute('aria-label',s[4]);globalScope.setAttribute('aria-label',s[4]);globalScope.options[0].textContent=s[0];globalScope.options[1].textContent=s[1];globalCancel.textContent=s[2];globalButton.textContent=w[1]}
 globalForm.onsubmit=async event=>{event.preventDefault();if(reciteController)return;stopVoice();const lang=language(),w=globalWords[lang]||globalWords.fr;if(globalController)return;const controller=new AbortController();globalController=controller;const timer=setTimeout(()=>controller.abort(),30000);globalButton.disabled=true;globalCancel.hidden=false;globalResults.replaceChildren();globalStatus.textContent=(scopeWords[lang]||scopeWords.fr)[3];try{const {searchSavedQuran,searchCompleteQuran}=await import('./quran-search.mjs');const data=globalScope.value==='complete'?await searchCompleteQuran(globalInput.value,lang,{signal:controller.signal}):await searchSavedQuran(globalInput.value,lang);if(controller.signal.aborted||language()!==lang){globalStatus.textContent='';return;}globalStatus.textContent=w[2]+' : '+data.searchedSurahs+'/114'+(data.results.length?'':' · '+w[3]);for(const result of data.results){const b=document.createElement('button');b.type='button';b.className='outline';b.style.cssText='display:block;width:100%;margin:6px 0;text-align:start;white-space:normal';b.textContent=result.surah+':'+result.verse+' — '+result.arabic+(result.translation?' — '+result.translation:'');b.onclick=()=>{referenceInput.value=result.surah+':'+result.verse;referenceBox.requestSubmit()};globalResults.append(b)}}catch{globalStatus.textContent=controller.signal.aborted?'':w[4]}finally{clearTimeout(timer);globalController=null;globalButton.disabled=false;globalCancel.hidden=true}};
 translateGlobalSearch();

 const divisionControls=[30,60,240].map(count=>{
  const label=document.createElement('label'),name=document.createElement('span'),select=document.createElement('select'),go=document.createElement('button');
  select.id='quran-division-'+count;go.type='button';go.className='outline';go.disabled=true;select.disabled=true;
  label.append(name,select);divisions.append(label,go);return {count,name,select,go};
 });
 divisions.append(divisionStatus);tools.prepend(divisions);
 let divisionFailed=false,divisionLoading=false,divisionReady=false;
 function translateDivisions(){const labels=divisionLabels[language()]||divisionLabels.fr;divisionTitle.textContent=labels[0];divisionControls.forEach((c,i)=>{c.name.textContent=i===2?({fr:'Quart de Hizb',en:'Hizb quarter',tr:'Hizb çeyreği',de:'Hizb-Viertel',ar:'ربع الحزب'}[language()]||'Quart de Hizb'):labels[i+1];c.go.textContent=labels[3]});divisionStatus.textContent=divisionFailed?labels[4]:''}
 divisions.addEventListener('toggle',async()=>{
  if(!divisions.open||divisionLoading||divisionReady)return;
  divisionLoading=true;divisionFailed=false;translateDivisions();
  try{
   const response=await fetch('./data/quran-divisions.json');if(!response.ok)throw Error('Index unavailable');
   const data=await response.json();
   const indexes=[validateDivisionIndex(data.juz,30,data.verseCounts),validateDivisionIndex(data.hizb,60,data.verseCounts),validateDivisionIndex(data.quarters,240,data.verseCounts)];
   divisionControls.forEach((c,i)=>{
    const entries=indexes[i];c.select.replaceChildren(...entries.map(e=>new Option(c.count===240?Math.ceil(e.number/4)+' · '+((e.number-1)%4+1)+'/4':String(e.number),String(e.number))));
    c.select.disabled=false;c.go.disabled=false;
    c.go.onclick=async()=>{const entry=entries[Number(c.select.value)-1];if(!entry)return;c.go.disabled=true;try{await context.openSurah(entry.surah);if(context.currentSurah()!==entry.surah)throw Error('Surah unavailable');context.showVerse?.(entry.verse);const target=$('ayah-'+entry.surah+'-'+entry.verse);if(!target)throw Error('Verse unavailable');target.scrollIntoView({block:'center'});divisionFailed=false}catch{divisionFailed=true}finally{c.go.disabled=false;translateDivisions()}};
   });divisionReady=true;
  }catch{divisionFailed=true}finally{divisionLoading=false;translateDivisions()}
 });
 function translate(){translateGlobalSearch();translateReference();renderGoal();syncAutoResume();syncResumeReading();translateDivisions();syncReadingSettings();section.querySelectorAll('[data-reader-text]').forEach(el=>el.textContent=word(el.dataset.readerText));$('quran-immersive').textContent=word(document.body.classList.contains('quran-immersive')?'exitImmersive':'immersive');for(const opt of $('quran-sleep').options)if(opt.value!=='0')opt.textContent=opt.value+' '+word('minutes');if(messageKey)message(messageKey,messageValues);renderHistory();renderState()}
 $('quran-immersive').onclick=()=>{const enabled=document.body.classList.toggle('quran-immersive');$('quran-immersive').setAttribute('aria-pressed',String(enabled));translate();if(enabled)$('surah').scrollIntoView({block:'start'})};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('quran-immersive')){document.body.classList.remove('quran-immersive');$('quran-immersive').setAttribute('aria-pressed','false');translate();$('quran-immersive').focus()}});
 $('quran-listen-resume').onclick=()=>void resume();currentButton.onclick=()=>seekCurrent(true);
 $('quran-history-clear').onclick=()=>{localStorage.removeItem('deen-quran-listening');renderHistory()};
 $('recite-play').onclick=()=>{if(state.surah===context.currentSurah()&&state.reciter===$('quran-reciter').value&&!['stopped','ended'].includes(state.reason)){void command('play').catch(error)}else{const entry=readHistory().find(x=>x.surah===context.currentSurah()&&x.reciter===$('quran-reciter').value);void play(state.reason==='ended'&&state.surah===context.currentSurah()?0:entry?.index||0,state.reason==='ended'&&state.surah===context.currentSurah()?0:entry?.position||0)}};
 $('recite-pause').onclick=()=>void command('pause').catch(error);$('recite-stop').onclick=()=>{context.stopLegacy();void command('stop').catch(error)};
 for(const [id,type]of [['recite-prev','previous'],['recite-next','next']])$(id).onclick=()=>{if(state.surah===context.currentSurah())void command(type).catch(error);else void play(0)};
 for(const id of ['recite-repeat','recite-count','recite-gap','quran-speed'])$(id).addEventListener('change',()=>{localStorage.setItem('deen-quran-speed',$('quran-speed').value);void command('settings',settings()).catch(error)});
 $('quran-follow').onchange=()=>localStorage.setItem('deen-quran-follow',String($('quran-follow').checked));
 $('quran-sleep').onchange=()=>{const minutes=Number($('quran-sleep').value);if(native&&!state.surah){pendingSleep=minutes;return}void command('sleep',{minutes}).catch(error)};
 $('quran-reciter').onchange=()=>{void command('stop').catch(error);localStorage.setItem('deen-quran-reciter',$('quran-reciter').value)};
 function downloadUI(){ $('quran-audio-download').disabled=downloading;$('quran-audio-cancel').hidden=!downloading;$('quran-audio-delete').disabled=downloading; }
 $('quran-audio-download').onclick=async()=>{if(downloading)return;downloading=true;downloadUI();message('saving');try{const q=await queue();await context.saveText();const meta=await caches.open('deen-quran-audio-queues-v1');await meta.put('./quran-audio-queue/'+q.surah+'-'+q.reciter+'.json',new Response(JSON.stringify(q),{headers:{'content-type':'application/json'}}));if(native){await command('download',q)}else{downloadAbort=new AbortController();await downloadAudio(q,{signal:downloadAbort.signal,onprogress:p=>message('saving',p.done+' / '+p.total)});message('saved')}}catch{message(downloadAbort?.signal.aborted?'cancelled':'storageError');downloading=false;downloadUI()}finally{if(!native){downloading=false;downloadUI()}downloadAbort=null}};
 $('quran-audio-cancel').onclick=()=>{if(native)void command('cancelDownload').catch(error);else downloadAbort?.abort()};
 $('quran-audio-delete').onclick=async()=>{try{await command('stop');if(native)await command('clearDownloads');else await caches.delete(AUDIO_CACHE);message('deleted')}catch{message('storageError')}};
 async function nativeStatus(){if(!native||nativeStatusPending||restoreCommitted)return;nativeStatusPending=true;try{const r=await native.request('status');downloading=!!r.downloading;downloadUI();if(r.download?.status)message(r.download.status,r.download.total?r.download.done+' / '+r.download.total:'');if(initialNative){initialNative=false;if(r.state?.surah){restoreActive=true;try{$('quran-reciter').value=r.state.reciter;await context.openSurah(r.state.surah);receive(r.state)}finally{restoreActive=false}}}else receive(r.state)}catch{error()}finally{nativeStatusPending=false}}
 if(native){void nativeStatus();setInterval(()=>{if(!document.hidden)void nativeStatus()},2000)}else{web.configure(settings());if(navigator.mediaSession)for(const [action,type]of [['play','play'],['pause','pause'],['stop','stop'],['previoustrack','previous'],['nexttrack','next']])try{navigator.mediaSession.setActionHandler(action,()=>void command(type).catch(error))}catch{}}
 // Pause before a microphone capture or another local audio source starts.
 document.addEventListener('play',e=>{if(e.target instanceof HTMLMediaElement&&e.target!==web?.audio)void command('pause').catch(error)},true);
 for(const id of ['adhan-play','adhan-test-sound','self-play','practice-start','tilawa-try'])$(id)?.addEventListener('click',event=>{stopVoice();if(reciteController){stopReciteSearch();if(['self-play','practice-start','tilawa-try'].includes(id)){event.preventDefault();event.stopImmediatePropagation();return}}void command('pause').catch(error)},true);
 document.querySelectorAll('[data-tab="self-training"],[data-go="self-training"]').forEach(el=>el.addEventListener('click',()=>void command('pause').catch(error),true));
 document.addEventListener('visibilitychange',()=>{if(restoreCommitted)return;if(!document.hidden){if(native)void nativeStatus();else if(web.sleepAt&&Date.now()>=web.sleepAt){web.setSleep(0);web.pause('sleep')}seekCurrent()}else if(state.surah)saveListening(state)});
 $('app-language').addEventListener('change',()=>queueMicrotask(()=>{translate();queueMicrotask(()=>playerUI.translate())}));
 window.addEventListener('deen-language-changed',translate);
 // A successful restore must not be overwritten by the old document during
 // pagehide, a pending scroll callback or a final native media status.
 window.addEventListener('deen-private-restore-committed',()=>{
  restoreCommitted=true;clearTimeout(positionTimer);section.hidden=true;
 });
 const controls=section.querySelector('.quran-mini-controls');new ResizeObserver(()=>section.style.setProperty('--quran-player-height',controls.getBoundingClientRect().height+'px')).observe(controls);
 translate();
 return {play,pause:()=>command('pause').catch(error),stop:()=>{if(!restoreActive&&!initialNative)void command('stop').catch(error)},get restoring(){return restoreActive},refresh:()=>{lastVerse='';renderHistory()},get state(){return state}};
}
