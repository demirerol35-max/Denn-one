import {HafsPageIndex,LiveMushaf} from './live-mushaf.mjs';
import {RecitationCapture} from '../../recitation-capture.mjs';
import {prepareTilawaResources,MODEL_RESOURCES} from '../../recitation-v251-prep.mjs';
const base=new URL('../../',import.meta.url),$=id=>document.getElementById(id);
const labels={
 fr:['Récite intelligente','Prototype Hafs : pagination de référence, texte du moteur, pas une reproduction graphique du Mushaf. Les alertes sont à vérifier.','Sourate, verset, mot arabe, page ou Juz','Démarrer','Arrêter','Suivre la voix','Chargement…','Prêt','Préparation locale…','Écoute en direct','Recherche du passage…','Écoute arrêtée','Microphone ou modèle indisponible','Page','Précédente','Suivante','Aucun résultat','Points à relire','Navigation manuelle'],
 en:['Intelligent recitation','Hafs prototype: reference pagination and engine text, not a facsimile Mushaf. Review all warnings.','Surah, verse, Arabic word, page or Juz','Start','Stop','Follow voice','Loading…','Ready','Local preparation…','Listening','Finding passage…','Stopped','Microphone or model unavailable','Page','Previous','Next','No results','Review prompts','Manual navigation'],
 tr:['Akıllı tilavet','Hafs prototipi: referans sayfaları ve motor metni; mushafın tıpkıbasımı değildir. Uyarıları kontrol edin.','Sure, ayet, Arapça kelime, sayfa veya cüz','Başlat','Durdur','Sesi takip et','Yükleniyor…','Hazır','Yerel hazırlık…','Dinleniyor','Bölüm aranıyor…','Durduruldu','Mikrofon veya model kullanılamıyor','Sayfa','Önceki','Sonraki','Sonuç yok','Tekrar kontrol edilecekler','Elle gezinme'],
 de:['Intelligente Rezitation','Hafs-Prototyp: Referenzseiten und Motortext, kein Mushaf-Faksimile. Hinweise bitte prüfen.','Sure, Vers, arabisches Wort, Seite oder Dschuz','Start','Stopp','Stimme folgen','Lädt…','Bereit','Lokale Vorbereitung…','Hört zu','Abschnitt wird gesucht…','Gestoppt','Mikrofon oder Modell nicht verfügbar','Seite','Zurück','Weiter','Keine Ergebnisse','Prüfhinweise','Manuelle Navigation'],
 ar:['التلاوة الذكية','نموذج تجريبي لحفص: ترقيم الصفحات المرجعي ونص المحرك، وليس نسخة مصورة من المصحف. يُرجى مراجعة التنبيهات.','سورة أو آية أو كلمة أو صفحة أو جزء','ابدأ','توقف','تتبع الصوت','جارٍ التحميل…','جاهز','جارٍ التحضير المحلي…','استماع مباشر','جارٍ تحديد الموضع…','توقف الاستماع','الميكروفون أو النموذج غير متاح','صفحة','السابق','التالي','لا نتائج','مواضع للمراجعة','تنقل يدوي']
};
let index,live,owner,renderedPage=0,nodes=new Map(),status=6,closing=false;
const lang=()=>labels[$('language').value]||labels.fr;
function announce(i){status=i;$('status').textContent=lang()[i];}
function translate(){const w=lang();document.documentElement.lang=$('language').value;document.body.dir=$('language').value==='ar'?'rtl':'ltr';for(const [id,i] of [['title',0],['note',1],['searchLabel',2],['start',3],['stop',4],['follow',5]])$(id).textContent=w[i];$('prev').setAttribute('aria-label',w[14]);$('next').setAttribute('aria-label',w[15]);announce(status);if(live){render();search();}}
$('language').onchange=translate;translate();
function buttons(){const busy=!!owner||closing;$('start').disabled=!index||busy;$('stop').disabled=!owner||closing;$('follow').disabled=!live||live.follow;}
function render(){const w=lang(),p=live.page;$('pageLabel').textContent=`${w[13]} ${p} / 604`;$('prev').disabled=p===1;$('next').disabled=p===604;
 if(p!==renderedPage){const old=renderedPage;renderedPage=p;nodes=new Map();const fragment=document.createDocumentFragment();let chapter=0;
  for(const verse of index.page(p)){if(verse.surah!==chapter){chapter=verse.surah;const h=document.createElement('h2');h.textContent=index.surahs[chapter-1].arabic;fragment.append(h);}
   for(const [i,word] of verse.words.entries()){const span=document.createElement('span');span.className='word';span.textContent=word;nodes.set(`${verse.surah}:${verse.ayah}:${i+1}`,{span,verse,word:i+1});fragment.append(span,document.createTextNode(' '));}
   const marker=document.createElement('small');marker.className='verse';marker.textContent=`﴿${verse.ayah.toLocaleString('ar-EG')}﴾ `;fragment.append(marker);}
  $('page').replaceChildren(fragment);if(old&& !matchMedia('(prefers-reduced-motion: reduce)').matches)$('page').animate([{transform:`rotateY(${p>old?-12:12}deg)`,opacity:.45},{transform:'rotateY(0deg)',opacity:1}],{duration:180,easing:'ease-out'});
 }
 for(const {span,verse,word} of nodes.values()){const value=live.wordState(verse.surah,verse.ayah,word);if(span.dataset.state!==value)span.dataset.state=value;}
 const issues=live.issues();$('issues').textContent=issues.length?`${w[17]} : ${issues.map(e=>`${e.location.surah}:${e.location.ayah} (${e.location.word})`).join(' · ')}`:'';buttons();}
function search(){if(!index)return;const box=$('results'),q=$('search').value;box.replaceChildren();box.hidden=!q.trim();if(box.hidden)return;const results=index.search(q);if(!results.length){box.textContent=lang()[16];return;}
 for(const r of results){const b=document.createElement('button');b.textContent=`${r.label} · ${lang()[13]} ${r.page}`;b.onclick=()=>{live.browse(r.page);box.hidden=true;$('search').value='';announce(18);render();};box.append(b);}}
$('search').oninput=search;for(const [id,direction] of [['prev','previous'],['next','next']])$(id).onclick=()=>{if(live?.turn(direction)){announce(18);render();}};
let touch=null;$('page').addEventListener('touchstart',e=>{touch=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null;},{passive:true});$('page').addEventListener('touchcancel',()=>touch=null);$('page').addEventListener('touchend',e=>{const t=touch;touch=null;if(!t||e.touches.length||!e.changedTouches.length)return;const dx=e.changedTouches[0].clientX-t[0],dy=e.changedTouches[0].clientY-t[1];if(Math.abs(dx)>=65&&Math.abs(dx)>Math.abs(dy)*1.5)$(dx>0?'next':'prev').click();},{passive:true});
$('follow').onclick=()=>{live.resumeFollow();announce(live.state==='locked'?9:10);render();};
async function stop(reason=11){if(!owner||closing)return;const current=owner;closing=true;buttons();try{await current.close();}finally{if(owner===current)owner=null;closing=false;live.position=null;live.state='idle';announce(reason);render();}}
$('stop').onclick=()=>stop();document.addEventListener('visibilitychange',()=>{if(document.hidden)void stop();});window.addEventListener('pagehide',()=>{void stop();});
$('start').onclick=async()=>{
 if(owner||!live)return;const current=new RecitationCapture({nativeBridge:null});owner=current;live.reset();render();current.primeAudio();announce(8);
 try{
  // Use the existing pinned preparation and integrity checks; same-origin only.
  await prepareTilawaResources({baseURL:base.href,signal:current.signal});
  if(current.signal.aborted)return;
  const lib=await import('../../vendor/tilawa/v251/tilawa.mjs');
  if(!await current.load(signal=>lib.createTilawa({tier:'lite',providers:['wasm'],threads:1,signal,wasmPaths:new URL('vendor/tilawa/v251/runtime/',base).href})))return;
  if(current.signal.aborted)return;current.session=current.engine.startFreeRecitation({pronunciation:true});
  const accept=e=>{if(owner!==current||current.signal.aborted)return;if(!current.startupCommitted){current.bufferStartupEvent(e);return;}if(live.accept(e)){announce(live.state==='locked'?9:10);render();}};
  current.unsubscribe=current.session.subscribe(accept);
  if(!await current.listen(()=>{if(owner===current)void stop(12);})||current.signal.aborted)return;
  if(current.startupOverflow){await stop(12);return;}
  for(const e of current.takeStartupEvents())accept(e);if(live.state!=='locked')announce(10);
 }catch{if(owner===current&&!current.signal.aborted)await stop(12);}
};
try{
 const [meta,response]=await Promise.all([fetch('./page-index.json').then(r=>{if(!r.ok)throw Error('metadata');return r.json();}),fetch(new URL('vendor/tilawa/v251/assets/reference/ref-v3.json',base))]);
 if(!response.ok)throw Error('reference');const bytes=await response.arrayBuffer();const expected=MODEL_RESOURCES.find(r=>r.path==='reference/ref-v3.json');const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(bytes.byteLength!==expected.bytes||digest!==expected.sha256)throw Error('reference integrity');
 index=new HafsPageIndex(meta,JSON.parse(new TextDecoder().decode(bytes)));live=new LiveMushaf(index);announce(7);render();
}catch{announce(12);}
