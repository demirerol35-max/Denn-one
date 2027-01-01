// In-app, opt-in free recitation view. Microphone and session ownership belong
// exclusively to the existing vision.html Tilawa controller.
import {HafsPageIndex,LiveMushaf} from './recitation-live-mushaf.mjs';
import {copyLivePage,createLeafingBook,createWordCursor,turnLivePage,writePage} from './recitation-live-book.mjs';
import {MODEL_CACHE,MODEL_RESOURCES} from './recitation-v251-prep.mjs';
import {mushafSwipeDirection,loadMushafManifest,loadVerifiedMushafPage} from './mushaf.mjs';
const INDEX_HASH='6fb95dd3f1efac75cb188a95ceb8cc41629a2e91c60d6ff6791e49dd4c7c0b65';
const MODEL=MODEL_RESOURCES.find(r=>r.path==='reference/ref-v3.json');
async function verify(bytes,hash,size,{signal,idleTimeoutMs,cryptoRef}){
 checkActive(signal);
 if(!(bytes instanceof ArrayBuffer)||bytes.byteLength!==size)throw Error('integrity');
 const digest=await waitFor(()=>cryptoRef.subtle.digest('SHA-256',bytes),signal,idleTimeoutMs);
 checkActive(signal);
 const value=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 if(value!==hash)throw Error('integrity');
 return JSON.parse(new TextDecoder().decode(bytes));
}
const timeoutLimit=value=>Number.isFinite(value)&&value>0?Math.min(value,120000):30000;
const timeoutError=()=>new DOMException('Resource operation timed out','TimeoutError');
const abortReason=signal=>signal?.reason||new DOMException('Aborted','AbortError');
function checkActive(signal){if(signal?.aborted)throw abortReason(signal);}
// Race every read, including non-cooperative network/cache promises. The
// timer is reset for each chunk: slow connections may continue making progress.
function waitFor(action,signal,timeoutMs,onTimeout){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted){reject(abortReason(signal));return;}
  let settled=false,timer;
  const finish=(callback,value)=>{
   if(settled)return;settled=true;clearTimeout(timer);
   signal?.removeEventListener('abort',cancel);callback(value);
  };
  const cancel=()=>finish(reject,abortReason(signal));
  signal?.addEventListener('abort',cancel,{once:true});
  if(timeoutMs)timer=setTimeout(()=>{onTimeout?.();finish(reject,timeoutError());},timeoutMs);
  Promise.resolve().then(()=>{checkActive(signal);return action();}).then(
   value=>finish(resolve,value),error=>finish(reject,error));
 });
}
async function pinnedBytes(load,size,{signal,idleTimeoutMs}){
 checkActive(signal);
 const controller=new AbortController(),cancel=()=>controller.abort(abortReason(signal));
 signal?.addEventListener('abort',cancel,{once:true});
 const wait=action=>waitFor(action,controller.signal,idleTimeoutMs,()=>controller.abort(new DOMException('Reference read timed out','TimeoutError')));
 let reader;
 try{
  const response=await wait(()=>load(controller.signal));
  if(!response)return null;
  if(!response.ok||response.redirected||!response.body?.getReader)throw Error('unavailable');
  reader=response.body.getReader();
  const bytes=new Uint8Array(size);let offset=0,empty=0;
  for(;;){
   const {done,value}=await wait(()=>reader.read());
   checkActive(controller.signal);if(done)break;
   if(!(value instanceof Uint8Array)||offset+value.byteLength>size)throw Error('integrity');
   // Empty reads make no progress. Reject a pathological stream rather
   // than repeatedly resetting the inactivity limit or starving the UI.
   if(!value.byteLength){if(++empty>=32)throw Error('integrity');continue;}
   empty=0;bytes.set(value,offset);offset+=value.byteLength;
  }
  if(offset!==size)throw Error('integrity');
  return bytes.buffer;
 }catch(error){
  if(reader)try{Promise.resolve(reader.cancel()).catch(()=>{});}catch{}
  throw error;
 }finally{
  try{reader?.releaseLock();}catch{}
  signal?.removeEventListener('abort',cancel);
 }
}
// Chapter names alone, from the same pinned local index: small enough to list
// the 114 choices before any reference or model is prepared.
export async function loadChapterNames({baseURL=globalThis.document?.baseURI,fetcher=globalThis.fetch,cryptoRef=globalThis.crypto}={}){
 const url=new URL('data/recitation-live-page-index.json',new URL('./',baseURL)),options={idleTimeoutMs:30000,cryptoRef};
 const bytes=await pinnedBytes(signal=>fetcher(url,{signal,credentials:'omit',redirect:'error'}),9078,options);
 return (await verify(bytes,INDEX_HASH,9078,options)).surahs.map(([id,,arabic,latin])=>({id,arabic,latin}));
}
// Prefer prepared local model data, then the pinned same-origin source.
// Stream only the declared size; verify actual length and hash before parsing.
export async function loadLiveHafsIndex({baseURL=globalThis.document?.baseURI,fetcher=globalThis.fetch,cacheStorage=globalThis.caches,signal,idleTimeoutMs=30000,cryptoRef=globalThis.crypto,cachedOnly=false}={}){
 const base=new URL('./',baseURL);if(!['http:','https:'].includes(base.protocol))throw Error('origin');
 const options={signal,idleTimeoutMs:timeoutLimit(idleTimeoutMs),cryptoRef};
 const read=(path,size)=>pinnedBytes(readSignal=>cachedOnly?cacheStorage?.match(new URL(path,base).href):fetcher(new URL(path,base),{signal:readSignal,credentials:'omit',redirect:'error'}),size,options);
 checkActive(signal);
 const meta=await verify(await read('data/recitation-live-page-index.json',9078),INDEX_HASH,9078,options);checkActive(signal);
 const key='https://tilawa.models/'+MODEL.key;
 let reference,downloaded;
 try{
  const saved=await pinnedBytes(()=>cacheStorage?.match(key,{cacheName:MODEL_CACHE}),MODEL.bytes,options);
  if(saved)reference=await verify(saved,MODEL.sha256,MODEL.bytes,options);
 }catch{}
 checkActive(signal);
 if(!reference){
  if(cachedOnly)throw Error('unavailable');
  downloaded=await read('vendor/tilawa/v251/assets/'+MODEL.path,MODEL.bytes);
  reference=await verify(downloaded,MODEL.sha256,MODEL.bytes,options);
 }
 checkActive(signal);
 const index=new HafsPageIndex(meta,reference);
 // Share the original, hash-verified bytes (not reserialized JSON) with the
 // pinned model preparer and SDK. Storage failure must not block reading.
 if(downloaded&&cacheStorage?.open){
  const limit=Math.min(options.idleTimeoutMs,1000);
  try{
   const cache=await waitFor(()=>cacheStorage.open(MODEL_CACHE),signal,limit);
   checkActive(signal);
   // Cache.put itself cannot be aborted, but any late write contains only
   // the exact verified public reference. Never start a put after a late open.
   await waitFor(()=>cache.put(key,new Response(downloaded,{headers:{
    'content-length':String(downloaded.byteLength),'content-type':'application/json'
   }})),signal,limit);
  }catch{}
 }
 checkActive(signal);return index;
}
// Read only the already verified public Hafs assets; never prepare or repair
// model storage on behalf of classic practice. Keep the SDK word boundaries.
export async function loadCachedHafsPracticeSurah(surah,options={}){
 if(!Number.isInteger(surah)||surah<1||surah>114)throw Error('invalid surah');
 const index=await loadLiveHafsIndex({...options,cachedOnly:true});
 const rows=Array.from({length:index.surahs[surah-1].count},(_,i)=>index.verse(surah,i+1));
 return {verses:rows.map(row=>row.words.join(' ')),pages:rows.map(row=>row.page)};
}
// A reviewed manifest must additionally attest that its page boundaries match
// this exact text index. Never infer compatibility from 604 pages alone.
export async function loadLiveGraphicManifest(options={}){
 const {manifest}=await loadMushafManifest('hafs',options);
 if(manifest.recitationPageIndexSha256!==INDEX_HASH)throw Error('pagination compatibility not reviewed');
 return manifest;
}
// The existing Mushaf loader handles cache integrity and timeouts. Reject
// redirects here; the live reader only requests its own static assets.
function localGraphicFetch(url,options){
 return fetch(url,{...options,credentials:'omit',redirect:'error'});
}
const imageType=path=>path.endsWith('.png')?'image/png':path.endsWith('.jpg')?'image/jpeg':'image/webp';
async function decodeGraphic(url){const image=new Image();image.src=url;await image.decode();return image;}
// Independent of the microphone. Each navigation aborts and invalidates the
// previous image request, including a decode completing after cancellation.
export function createLiveGraphicReader({
 loadManifest=signal=>loadLiveGraphicManifest({signal,fetcher:localGraphicFetch}),
 loadPage=(entry,signal)=>loadVerifiedMushafPage(entry,{signal,fetcher:localGraphicFetch}),
 createURL=blob=>URL.createObjectURL(blob),revokeURL=url=>URL.revokeObjectURL(url),
 decodeImage=decodeGraphic,onState=()=>{},idleTimeoutMs=30000
}={}){
 let request=null,manifest=null,target=0;
 function release(r){if(r?.url){revokeURL(r.url);r.url=null;}}
 function cancel(){if(request){request.controller.abort();release(request);request=null;}}
 function clear(){cancel();manifest=null;target=0;onState({state:'idle'});}
 async function show(number){
  if(!Number.isInteger(number)||number<1||number>604)throw Error('invalid page');
  if(number===target)return;
  cancel();target=number;
  const r={controller:new AbortController(),url:null};request=r;
  const signal=r.controller.signal,current=()=>request===r&&!signal.aborted;
  const wait=action=>waitFor(action,signal,timeoutLimit(idleTimeoutMs),()=>r.controller.abort(timeoutError()));
  onState({state:'loading',number});
  try{
   const edition=manifest||await wait(()=>loadManifest(signal));
   if(!current())return;
   manifest=edition;
   const entry=edition.pages[number-1],loaded=await wait(()=>loadPage(entry,signal));
   if(!current())return;
   r.url=createURL(new Blob([loaded.bytes],{type:imageType(entry.image)}));
   const image=await wait(()=>decodeImage(r.url));
   if(!current())return;
   onState({state:'ready',number,image,source:edition.source,license:edition.license});
  }catch(error){
   // A timeout aborts this request but still requires an unavailable state.
   // An explicit cancellation or newer page changes its identity instead.
   if(request!==r)return;
   r.controller.abort();release(r);manifest=null;target=0;request=null;
   onState({state:'unavailable',number});
  }
 }
 return {show,clear};
}
// Scroll only the text viewport: never focus a word or scroll the outer app.
// Repeated locks on the same DOM word do not override the reader's scroll.
export function createLiveWordScroller(){
 let lastWord=null,lastWidth=null,lastHeight=null,lastTop=null,lastBottom=null;
 const reset=()=>{lastWord=null;lastWidth=lastHeight=lastTop=lastBottom=null;};
 function update({enabled,active,visible,following,locked,viewport,word,clip=null,readingBand=false}){
  if(!enabled||!active||!visible||!following||!locked||!word||!viewport?.contains(word)){
   reset();return false;
  }
  const width=viewport.clientWidth,height=viewport.clientHeight;
  if(height<=0)return false;
  const bounds=viewport.getBoundingClientRect(),rect=word.getBoundingClientRect();
  const viewportTop=bounds.top+viewport.clientTop;
  const top=Math.max(viewportTop,clip?.top??-Infinity),bottom=Math.min(viewportTop+height,clip?.bottom??Infinity);
  if(![top,bottom,rect.top,rect.bottom].every(Number.isFinite)||bottom<=top||rect.bottom<=rect.top)return false;
  // Compare the clipping bounds in the text viewport's coordinates.
  // An outer page scroll or a layout shift moves all absolute rectangles
  // together; it must not rearm the same word and fight manual text scrolling.
  // A real resize or change of relative visual clipping still refits it.
  const relativeTop=top-viewportTop,relativeBottom=bottom-viewportTop;
  if(lastWord===word&&lastWidth===width&&lastHeight===height&&lastTop===relativeTop&&lastBottom===relativeBottom)return false;
  lastWord=word;lastWidth=width;lastHeight=height;lastTop=relativeTop;lastBottom=relativeBottom;
  const available=bottom-top,wordHeight=rect.bottom-rect.top;
  const margin=Math.min(12,Math.max(0,(available-wordHeight)/2));
  let delta=0;
  if(readingBand){
   // Advance a line before it reaches the edge, without fighting repeated
   // events or manual browsing.
   const target=top+Math.min(Math.max(margin,available*.24),Math.max(0,available-wordHeight-margin));
   if(rect.top<top+margin||rect.bottom>Math.min(bottom-margin,top+available*.64))
    delta=rect.top-target;
  }else{
   // In ordinary scroll mode only reveal an actually clipped word.
   delta=rect.top<top?rect.top-top-margin:rect.bottom>bottom?rect.bottom-bottom+margin:0;
  }
  const next=Math.max(0,Math.min(viewport.scrollHeight-height,viewport.scrollTop+delta));
  if(Math.abs(next-viewport.scrollTop)<1)return false;
  viewport.scrollTop=next;
  return true;
 }
 return {update,reset};
}
const autoScrollCopy={
 fr:'Défilement automatique du texte',
 en:'Auto-scroll tracking text',
 tr:'Takip metnini otomatik kaydır',
 de:'Begleittext automatisch scrollen',
 ar:'تمرير نص المتابعة تلقائيًا'
};
const graphicCopy={
 fr:['Page graphique (si validée)','Vérification de la page…','Page graphique indisponible ou non validée. Le texte reste disponible.','Suivi mot à mot','Page graphique Hafs','Source'],
 en:['Graphical page (if reviewed)','Verifying page…','Graphical page unavailable or not reviewed. Text remains available.','Word-by-word tracking','Hafs graphical page','Source'],
 tr:['Görsel sayfa (onaylıysa)','Sayfa doğrulanıyor…','Görsel sayfa kullanılamıyor veya onaylanmamış. Metin kullanılabilir.','Kelime kelime takip','Hafs görsel sayfa','Kaynak'],
 de:['Grafische Seite (wenn geprüft)','Seite wird geprüft…','Grafische Seite nicht verfügbar oder ungeprüft. Der Text bleibt verfügbar.','Wort-für-Wort-Verfolgung','Grafische Hafs-Seite','Quelle'],
 ar:['صفحة مصورة (إن كانت معتمدة)','جارٍ التحقق من الصفحة…','الصفحة المصورة غير متاحة أو غير معتمدة. يبقى النص متاحًا.','متابعة كلمة بكلمة','صفحة مصورة برواية حفص','المصدر']
};
const summaryCopy={
 fr:['Bilan de cette écoute','Sourates détectées par le moteur, dans l’ordre','Aucune sourate détectée avec suffisamment de certitude.','Détections du moteur : elles peuvent être corrigées. Ce bilan n’est ni une note ni une évaluation du tajwid. Aucun audio conservé.','Alertes restant à relire','Autres détections non affichées.','Écoute interrompue','Masquer le bilan'],
 en:['Listening summary','Surahs detected by the engine, in order','No surah detected with sufficient certainty.','Engine detections may be corrected. This is not a score or Tajweed assessment. No audio retained.','Review prompts remaining','Additional detections not displayed.','Listening interrupted','Hide summary'],
 tr:['Dinleme özeti','Motorun algıladığı sureler, sırasıyla','Yeterli kesinlikle sure algılanmadı.','Motorun algılamaları düzeltilebilir. Bu bir puan veya tecvid değerlendirmesi değildir. Ses saklanmaz.','Tekrar kontrol edilecek uyarılar','Diğer algılamalar gösterilmiyor.','Dinleme kesildi','Özeti gizle'],
 de:['Zusammenfassung','Vom System erkannte Suren, in Reihenfolge','Keine Sure mit ausreichender Sicherheit erkannt.','Erkennungen des Systems können korrigiert werden. Dies ist weder eine Bewertung noch eine Tadschwid-Prüfung. Keine Audiospeicherung.','Verbleibende Prüfhinweise','Weitere Erkennungen werden nicht angezeigt.','Hören unterbrochen','Zusammenfassung ausblenden'],
 ar:['ملخص الاستماع','السور التي تعرف عليها النظام بالترتيب','لم يتعرف النظام على سورة بدرجة كافية من اليقين.','قد تُصحح النتائج التي تعرف عليها النظام. هذا ليس تقييمًا للدرجات أو التجويد. لا يتم الاحتفاظ بالصوت.','تنبيهات متبقية للمراجعة','مواضع أخرى تم التعرف عليها غير معروضة.','توقف الاستماع','إخفاء الملخص']
};
// Live and retrospective recognition are different evidence: never one total.
const evidenceCopy={
 fr:['Mots reconnus en direct','Mots reconnus après coup','Mots repérés sans confirmation, laissés sans couleur','Après coup : le moteur a d’abord entendu ces mots, puis identifié le passage. Ils sont soulignés en pointillé dans le texte.'],
 en:['Words recognized live','Words recognized afterwards','Words located without confirmation, left uncolored','Afterwards: the engine heard these words first, then identified the passage. They have a dotted underline in the text.'],
 tr:['Canlı tanınan kelimeler','Sonradan tanınan kelimeler','Doğrulanmadan bulunan, renksiz bırakılan kelimeler','Sonradan: motor önce bu kelimeleri duydu, sonra bölümü belirledi. Metinde noktalı altı çizili gösterilirler.'],
 de:['Live erkannte Wörter','Nachträglich erkannte Wörter','Ohne Bestätigung gefundene Wörter, nicht eingefärbt','Nachträglich: Das System hat diese Wörter zuerst gehört und danach die Stelle bestimmt. Im Text sind sie gepunktet unterstrichen.'],
 ar:['كلمات تم التعرف عليها مباشرة','كلمات تم التعرف عليها لاحقًا','كلمات حُدِّد موضعها دون تأكيد وتُركت بلا لون','لاحقًا: سمع النظام هذه الكلمات أولًا ثم حدَّد الموضع. تظهر في النص بخط منقط تحتها.']
};
const bookmarkCopy={
 fr:'Retrouver le dernier mot détecté avant la perte du suivi',
 en:'Find the last word detected before tracking was lost',
 tr:'Takip kesilmeden önce algılanan son kelimeye dön',
 de:'Zum letzten erkannten Wort vor dem Abbruch der Verfolgung',
 ar:'العودة إلى آخر كلمة تم التعرف عليها قبل فقدان التتبع'
};
const outcomeCopy={
 fr:['Points dont les alertes ont été levées','Points devenus incertains','Ces changements viennent du moteur et ne certifient pas la récitation.','Bilan partiel : limite de suivi des alertes atteinte.'],
 en:['Prompts cleared by the engine','Prompts now uncertain','These engine changes do not certify the recitation.','Partial summary: the alert-tracking limit was reached.'],
 tr:['Motorun kaldırdığı uyarı noktaları','Belirsiz hâle gelen noktalar','Motorun bu değişiklikleri tilavetin doğruluğunu kanıtlamaz.','Kısmi özet: uyarı takip sınırına ulaşıldı.'],
 de:['Vom System aufgehobene Prüfhinweise','Jetzt unsichere Hinweise','Diese Systemänderungen bestätigen nicht die Richtigkeit der Rezitation.','Teilübersicht: Das Limit für die Hinweiserfassung wurde erreicht.'],
 ar:['مواضع أزال النظام تنبيهاتها','مواضع أصبحت غير مؤكدة','هذه التغييرات صادرة عن النظام ولا تثبت صحة التلاوة.','ملخص جزئي: تم بلوغ حد تتبع التنبيهات.']
};
// Local, authored coaching. No model call, generated religious answer,
// microphone activation, history write or invented error.
const coachCopy={
 fr:{title:'Noor AI · conseil local',interrupted:'Vérifie que tu peux utiliser le microphone, puis reprends volontairement un court passage. Le bilan est partiel.',find:'Rechercher un verset que tu connais, le relire, puis essayer une courte récitation.',repeat:'Relis un verset détecté, puis récite-le à nouveau à ton rythme. L’absence d’alerte ne prouve pas une récitation correcte.',review:'Commence par le premier point à vérifier, puis répète le passage lentement.',wrong_word:'Relis le mot dans son verset complet.',omitted_word:'Suis chaque mot du verset en le relisant.',added_word:'Relis le verset repère et son contexte ; le mot ajouté n’est pas identifié.',skipped_passage:'Relis le verset repère et les versets autour ; l’étendue du passage n’est pas établie.',open:'Relire',search:'Rechercher un passage'},
 en:{title:'Noor AI · local guidance',interrupted:'Check that you can use the microphone, then deliberately retry a short passage. This is a partial summary.',find:'Find a verse you know, read it again, then try a short recitation.',repeat:'Review a detected verse, then recite it again at your own pace. No warnings does not prove correctness.',review:'Start with the first review prompt, then repeat the passage slowly.',wrong_word:'Review the word in its full verse.',omitted_word:'Follow each word as you reread the verse.',added_word:'Review the reference verse and its context; the added word is not identified.',skipped_passage:'Review the reference verse and surrounding verses; the extent of the passage is not established.',open:'Review',search:'Find a passage'},
 tr:{title:'Noor AI · yerel rehber',interrupted:'Mikrofonu kullanabildiğini kontrol et, sonra kısa bir bölümü kendi isteğinle tekrar dene. Bu özet kısmidir.',find:'Bildiğin bir ayeti bul, tekrar oku ve kısa bir tilavet dene.',repeat:'Algılanan bir ayeti tekrar oku ve kendi hızında tilavet et. Uyarı olmaması doğruluğu kanıtlamaz.',review:'İlk kontrol noktasından başla, sonra bölümü yavaşça tekrar et.',wrong_word:'Kelimeyi bütün ayet içinde tekrar oku.',omitted_word:'Ayeti tekrar okurken her kelimeyi takip et.',added_word:'Referans ayeti ve bağlamını tekrar oku; eklenen kelime belirlenmemiştir.',skipped_passage:'Referans ayeti ve çevresindeki ayetleri oku; atlanan bölümün kapsamı belirlenmemiştir.',open:'Tekrar oku',search:'Bölüm ara'},
 de:{title:'Noor AI · lokale Lernhilfe',interrupted:'Prüfe, ob das Mikrofon nutzbar ist, und versuche dann bewusst einen kurzen Abschnitt erneut. Die Zusammenfassung ist unvollständig.',find:'Suche einen bekannten Vers, lies ihn erneut und versuche eine kurze Rezitation.',repeat:'Lies einen erkannten Vers nach und rezitiere ihn erneut in deinem Tempo. Fehlende Hinweise beweisen keine korrekte Rezitation.',review:'Beginne mit dem ersten Prüfhinweis und wiederhole den Abschnitt langsam.',wrong_word:'Lies das Wort im vollständigen Vers nach.',omitted_word:'Verfolge beim erneuten Lesen jedes Wort des Verses.',added_word:'Lies den Referenzvers und seinen Kontext; das hinzugefügte Wort ist nicht bestimmt.',skipped_passage:'Lies den Referenzvers und die umgebenden Verse; der Umfang des ausgelassenen Abschnitts steht nicht fest.',open:'Nachlesen',search:'Abschnitt suchen'},
 ar:{title:'نور AI · إرشاد محلي',interrupted:'تحقق من إمكانية استخدام الميكروفون ثم أعد محاولة قصيرة بإرادتك. هذا ملخص جزئي.',find:'ابحث عن آية تعرفها واقرأها مجددًا ثم جرب تلاوة قصيرة.',repeat:'راجع آية تعرف عليها النظام ثم أعد تلاوتها على مهل. عدم وجود تنبيهات لا يثبت صحة التلاوة.',review:'ابدأ بأول موضع للمراجعة ثم أعد تلاوة المقطع ببطء.',wrong_word:'راجع الكلمة ضمن الآية كاملة.',omitted_word:'تابع كل كلمة عند إعادة قراءة الآية.',added_word:'راجع الآية المرجعية وسياقها؛ لم تُحدد الكلمة المضافة.',skipped_passage:'راجع الآية المرجعية والآيات المحيطة بها؛ لم يُحدد نطاق المقطع.',open:'مراجعة',search:'البحث عن موضع'}
};
const revisitCopy={
 fr:['Relire','Première détection','Dernière détection'],
 en:['Review','First detection','Last detection'],
 tr:['Tekrar oku','İlk algılama','Son algılama'],
 de:['Nachlesen','Erste Erkennung','Letzte Erkennung'],
 ar:['إعادة القراءة','أول موضع تم التعرف عليه','آخر موضع تم التعرف عليه']
};
const returnCopy={
 fr:'Revenir à la dernière page détectée',
 en:'Return to the last detected page',
 tr:'Son algılanan sayfaya dön',
 de:'Zur zuletzt erkannten Seite zurück',
 ar:'العودة إلى آخر صفحة تم التعرف عليها'
};
const reviewCopy={
 fr:['Mot à vérifier','Mot possiblement omis','Mot possiblement ajouté','Passage à vérifier','Points à relire','Précédents','Suivants'],
 en:['Word to check','Possibly omitted word','Possibly added word','Passage to check','Review prompts','Previous','Next'],
 tr:['Kontrol edilecek kelime','Atlanmış olabilecek kelime','Eklenmiş olabilecek kelime','Kontrol edilecek bölüm','Kontrol noktaları','Öncekiler','Sonrakiler'],
 de:['Wort prüfen','Möglicherweise ausgelassenes Wort','Möglicherweise hinzugefügtes Wort','Abschnitt prüfen','Prüfhinweise','Zurück','Weiter'],
 ar:['كلمة للمراجعة','كلمة ربما سقطت','كلمة ربما أضيفت','موضع للمراجعة','مواضع للمراجعة','السابق','التالي']
};
const guidedCopy={
 fr:['Commencer la relecture','Point précédent','Point suivant'],
 en:['Start review','Previous prompt','Next prompt'],
 tr:['İncelemeye başla','Önceki nokta','Sonraki nokta'],
 de:['Überprüfung starten','Vorherige Stelle','Nächste Stelle'],
 ar:['بدء المراجعة','الموضع السابق','الموضع التالي']
};
const locateCopy={
 fr:['Rejoindre le mot suivi','Revoir le dernier verset détecté','mot'],
 en:['Go to tracked word','Go to last detected verse','word'],
 tr:['Takip edilen kelimeye git','Son algılanan ayete git','kelime'],
 de:['Zum erkannten Wort','Zum zuletzt erkannten Vers','Wort'],
 ar:['انتقل إلى الكلمة المتتبعة','انتقل إلى آخر آية تم التعرف عليها','الكلمة']
};
const recoveryCopy={
 fr:{acquiring:'Le passage n’est pas encore identifié. Essaie un court verset que tu connais, à ton rythme.',recovering:'Le suivi cherche à retrouver le passage. Tu peux reprendre tranquillement le dernier verset détecté ou continuer ta récitation.'},
 en:{acquiring:'The passage has not been identified yet. Try a short verse you know, at your own pace.',recovering:'Tracking is trying to find the passage again. You can gently repeat the last detected verse or continue reciting.'},
 tr:{acquiring:'Bölüm henüz belirlenemedi. Bildiğin kısa bir ayeti kendi hızında oku.',recovering:'Takip sistemi bölümü yeniden bulmaya çalışıyor. Son algılanan ayeti sakince tekrar edebilir veya tilavete devam edebilirsin.'},
 de:{acquiring:'Der Abschnitt wurde noch nicht erkannt. Versuche einen kurzen bekannten Vers in deinem Tempo.',recovering:'Das System sucht den Abschnitt erneut. Du kannst den zuletzt erkannten Vers in Ruhe wiederholen oder weiter rezitieren.'},
 ar:{acquiring:'لم يُحدَّد الموضع بعد. جرّب تلاوة آية قصيرة تعرفها على مهلك.',recovering:'يحاول النظام العثور على الموضع مجددًا. يمكنك إعادة آخر آية تم التعرف عليها على مهل أو مواصلة التلاوة.'}
};
const technicalMetrics=['lockedEvents','uncertainEvents','chapterChanges','withdrawnPositions','initialAcquisitionMs','recoveries','longestRecoveryMs'];
// From the capture owner: how the microphone started and the second readings.
const inputMetrics=['micAfterMs','soundAfterMs','rereadsDone','rereadsMissed'];
const inputCopy={
 fr:['Micro ouvert après l’appui (ms)','Premier son audible après l’ouverture (ms)','Réécoutes terminées','Réécoutes non terminées'],
 en:['Microphone open after the tap (ms)','First audible sound after opening (ms)','Second readings completed','Second readings not completed'],
 tr:['Dokunuştan sonra mikrofonun açılması (ms)','Açılıştan sonra duyulan ilk ses (ms)','Tamamlanan yeniden dinlemeler','Tamamlanmayan yeniden dinlemeler'],
 de:['Mikrofon offen nach dem Antippen (ms)','Erster hörbarer Ton nach dem Öffnen (ms)','Abgeschlossene Nachprüfungen','Nicht abgeschlossene Nachprüfungen'],
 ar:['فتح الميكروفون بعد الضغط (مللي ثانية)','أول صوت مسموع بعد الفتح (مللي ثانية)','مرات إعادة الاستماع المكتملة','مرات إعادة الاستماع غير المكتملة']
};
const technicalCopy={
 fr:['Diagnostic du suivi','Événements verrouillés','Événements incertains','Changements de sourate signalés','Positions retirées','Première acquisition mesurée (ms)','Récupérations mesurées','Plus longue récupération (ms)','Comptages du moteur, pas des mots validés. Les durées exigent une incertitude suivie d’une détection. Aucune note ni audio.','Compteurs limités à 100 000.'],
 en:['Tracking diagnostics','Locked callbacks','Uncertain callbacks','Reported surah changes','Withdrawn positions','Measured first acquisition (ms)','Measured recoveries','Longest recovery (ms)','Engine event counts, not verified words. Timings require reported uncertainty followed by a detection. No score or audio.','Counts capped at 100,000.'],
 tr:['Takip tanılaması','Kilitli olaylar','Belirsiz olaylar','Bildirilen sure değişiklikleri','Geri çekilen konumlar','Ölçülen ilk algılama (ms)','Ölçülen yeniden algılamalar','En uzun yeniden algılama (ms)','Bunlar doğrulanmış kelimeler değil, motor olaylarıdır. Süreler belirsizlikten sonra algılama olduğunda ölçülür. Puan veya ses yoktur.','Sayaçlar 100.000 ile sınırlıdır.'],
 de:['Tracking-Diagnose','Eingerastete Ereignisse','Unsichere Ereignisse','Gemeldete Surenwechsel','Zurückgezogene Positionen','Gemessene Ersterkennung (ms)','Gemessene Wiedererkennungen','Längste Wiedererkennung (ms)','Gezählt werden Systemereignisse, keine bestätigten Wörter. Zeiten erfordern gemeldete Unsicherheit mit anschließender Erkennung. Keine Note oder Audiodaten.','Zähler auf 100.000 begrenzt.'],
 ar:['تشخيص التتبع','أحداث تحديد الموضع','أحداث عدم اليقين','انتقالات السور المبلّغ عنها','المواضع المسحوبة','مدة التعرف الأول المقاسة (مللي ثانية)','مرات استعادة التتبع المقاسة','أطول استعادة للتتبع (مللي ثانية)','هذه أعداد أحداث النظام وليست كلمات مؤكدة الصحة. تُقاس المدة عند الإبلاغ عن عدم اليقين ثم التعرف على الموضع. لا درجات ولا صوت.','العدادات محدودة بـ 100,000.']
};
const discardCopy={
 fr:'Effacer cette écoute',
 en:'Clear this listening session',
 tr:'Bu dinlemeyi temizle',
 de:'Diese Hörsitzung löschen',
 ar:'مسح جلسة الاستماع هذه'
};
const reviewKinds=['wrong_word','omitted_word','added_word','skipped_passage'];
const copy={
 fr:['Mushaf libre · Hafs','Le texte de suivi utilise la pagination de référence. Les alertes sont indicatives.','Sourate, verset, mot arabe, page ou Juz','Page','Précédente','Suivante','Suivre ma récitation','Chargement du texte…','Prêt à réciter','Recherche du passage…','Écoute en direct','Récitation arrêtée','Texte indisponible. Réessaie.','Aucun résultat','Points à relire','Navigation manuelle','Réessayer','Écoute interrompue'],
 en:['Free Mushaf · Hafs','Tracking text uses reference pagination. Warnings are suggestions.','Surah, verse, Arabic word, page or Juz','Page','Previous','Next','Follow my recitation','Loading text…','Ready to recite','Finding passage…','Listening','Recitation stopped','Text unavailable. Try again.','No results','Review prompts','Manual navigation','Try again','Listening interrupted'],
 tr:['Serbest mushaf · Hafs','Takip metni referans sayfalarını kullanır. Uyarılar öneri niteliğindedir.','Sure, ayet, Arapça kelime, sayfa veya cüz','Sayfa','Önceki','Sonraki','Tilavetimi takip et','Metin yükleniyor…','Tilavete hazır','Bölüm aranıyor…','Dinleniyor','Tilavet durdu','Metin kullanılamıyor. Tekrar deneyin.','Sonuç yok','Tekrar kontrol edilecekler','Elle gezinme','Tekrar dene','Dinleme kesildi'],
 de:['Freier Mushaf · Hafs','Der begleitende Text nutzt Referenzseiten. Hinweise sind Empfehlungen.','Sure, Vers, arabisches Wort, Seite oder Dschuz','Seite','Zurück','Weiter','Rezitation folgen','Text wird geladen…','Bereit zur Rezitation','Abschnitt wird gesucht…','Hört zu','Rezitation gestoppt','Text nicht verfügbar. Erneut versuchen.','Keine Ergebnisse','Prüfhinweise','Manuelle Navigation','Erneut versuchen','Hören unterbrochen'],
 ar:['المصحف الحر · حفص','يستخدم نص المتابعة ترقيم الصفحات المرجعي. التنبيهات إرشادية.','سورة أو آية أو كلمة أو صفحة أو جزء','صفحة','السابق','التالي','تتبع تلاوتي','جارٍ تحميل النص…','جاهز للتلاوة','جارٍ تحديد الموضع…','استماع مباشر','توقفت التلاوة','النص غير متاح. حاول مجددًا.','لا نتائج','مواضع للمراجعة','تنقل يدوي','حاول مجددًا','توقف الاستماع']
};
// The search input owns this keyboard handler; result buttons are separately
// navigable using the arrow keys and normal button activation.
export function handleLiveSearchKeys(event,results,closeSearch){
 // Enter may be confirming an IME candidate rather than a Quran result.
 if(event.isComposing||event.keyCode===229)return;
 const choices=results.hidden?[]:results.querySelectorAll('button'),first=choices[0];
 if(event.key==='Escape'){event.preventDefault();closeSearch();}
 else if(first&&event.key==='Enter'){
  event.preventDefault();
  // One unambiguous hit is convenient. Multiple hits need an explicit
  // choice, not a jump to the first partial name or first text occurrence.
  if(choices.length===1)first.click();else first.focus();
 }
 else if(first&&event.key==='ArrowDown'){event.preventDefault();first.focus();}
}
const lightweightCopy={
 fr:['Mode léger · affichage','Suivi automatique : un verset, sans images ni animations. Navigation et bilan : page complète. Même moteur de reconnaissance vocale.'],
 en:['Light mode · display','Automatic following: one verse, no images or animations. Browsing and review: full page. Same speech recognition engine.'],
 tr:['Hafif mod · görünüm','Otomatik takip: tek ayet, görsel ve animasyon yok. Gezinme ve değerlendirme: tam sayfa. Ses tanıma motoru aynı.'],
 de:['Leichter Modus · Anzeige','Automatische Verfolgung: ein Vers, keine Bilder oder Animationen. Blättern und Rückblick: ganze Seite. Gleiche Spracherkennung.'],
 ar:['الوضع الخفيف · العرض','المتابعة التلقائية: آية واحدة دون صور أو حركات. التنقل والمراجعة: الصفحة كاملة. محرك التعرف على الصوت نفسه.']
};
// Store a single explicit presentation preference, never session or audio data.
// Local storage may be blocked (including the property getter itself).
const LIGHTWEIGHT_KEY='noor-live-mushaf-lightweight-v1';
export function wireLiveLightweightPreference({toggle,onChange,getStorage=()=>globalThis.localStorage}){
 let enabled=false;
 try{enabled=getStorage()?.getItem(LIGHTWEIGHT_KEY)==='1';}catch{}
 toggle.checked=enabled;
 onChange(enabled);
 toggle.addEventListener('change',()=>{
  const light=toggle.checked===true;
  try{getStorage()?.setItem(LIGHTWEIGHT_KEY,light?'1':'0');}catch{}
  onChange(light);
 });
}
// During lightweight automatic following, render only the exact accepted
// verse. No page preview before acquisition, no guessed next verse on loss.
// Manual browsing and stopped-session review still use the full text page.
export function liveTextScope(index,{lightweight,active,following,page,latestVerse}){
 if(lightweight&&active&&following){
  const verse=latestVerse&&index.verse(latestVerse.surah,latestVerse.ayah);
  if(!verse||verse.page!==page)return {kind:'waiting',key:'waiting',verses:[]};
  return {kind:'verse',key:`verse:${verse.surah}:${verse.ayah}`,verses:[verse]};
 }
 return {kind:'page',key:`page:${page}`,verses:index.page(page)||[]};
}
const immersiveCopy={
 fr:['Ouvrir le livre en plein écran pendant l’écoute','Réduire le livre','Arrêter l’écoute','Rouvrir le livre'],
 en:['Open the book full screen while listening','Minimize the book','Stop listening','Reopen the book'],
 tr:['Dinlerken kitabı tam ekran aç','Kitabı küçült','Dinlemeyi durdur','Kitabı yeniden aç'],
 de:['Buch beim Zuhören im Vollbild öffnen','Buch verkleinern','Zuhören beenden','Buch erneut öffnen'],
 ar:['فتح المصحف بملء الشاشة أثناء الاستماع','تصغير المصحف','إيقاف الاستماع','إعادة فتح المصحف']
};
// A closed/unlocked search never presents a guessed Quran page. Once a
// direct accepted lock exists, even loss of tracking retains its real page.
export function liveImmersiveStage(open,active,latestVerse){
 return open&&active?(latestVerse?'reading':'searching'):null; // so do a chosen chapter and a probable opening
}
// Move the existing view, not a second reader or a second microphone. Native
// dialog semantics keep the background inert and offer a keyboard exit.
export function createLiveImmersiveDialog(dialog,root){
 const isOpen=()=>dialog.open===true&&root.parentNode===dialog;
 function restore(){if(root.parentNode===dialog)dialog.before(root);}
 function open(){
  if(isOpen())return true;
  if(typeof dialog.showModal!=='function')return false;
  dialog.append(root);
  try{dialog.showModal();if(isOpen())return true;}catch{}restore();return false;
 }
 function close(){if(dialog.open)dialog.close();restore();}
 return {open,close,isOpen};
}
// Bind the view-only controls separately from the capture owner.
export function wireLiveImmersionControls({toggle,expand,minimize,onEnter,onLeave,onChange}){
 minimize.addEventListener('click',()=>onLeave(true));
 toggle.addEventListener('change',()=>{
  if(toggle.checked){if(onEnter())return;}else onLeave(false);
  onChange();
 });
 expand.addEventListener('click',()=>{if(toggle.checked)onEnter();});
}
export function mountLiveMushafPanel({anchor,loadIndex=loadLiveHafsIndex,onStop}={}){
 if(!anchor)throw Error('missing anchor');
 const el=(tag,id,parent)=>{const n=document.createElement(tag);if(id)n.id=id;parent?.append(n);return n;};
 const root=el('section','noor-live-mushaf');root.hidden=true;anchor.after(root);
 const title=el('h3','noor-live-title',root),description=el('p',null,root);description.className='noor-live-note';
 const dialog=el('dialog','noor-live-immersive');root.after(dialog);dialog.setAttribute('aria-labelledby',title.id);
 const immersiveView=createLiveImmersiveDialog(dialog,root);
 // Search is the first interaction in the reader, before display preferences.
 const label=el('label','noor-live-search-label',root);label.htmlFor='noor-live-search';const search=el('input','noor-live-search',root);search.type='search';search.maxLength=160;search.autocomplete='off';search.disabled=true;search.setAttribute('aria-controls','noor-live-results');search.enterKeyHint='search';
 const results=el('div','noor-live-results',root);results.hidden=true;
 const immersiveLabel=el('label','noor-live-immersive-label',root),immersiveToggle=el('input','noor-live-immersive-toggle',immersiveLabel),immersiveTitle=el('span',null,immersiveLabel);
 immersiveToggle.type='checkbox';immersiveToggle.disabled=true;immersiveLabel.hidden=typeof onStop!=='function'||typeof dialog.showModal!=='function';
 const expand=el('button','noor-live-expand',root);expand.type='button';expand.hidden=true;expand.setAttribute('aria-controls',dialog.id);
 const lightweightLabel=el('label','noor-live-lightweight-label',root),lightToggle=el('input','noor-live-lightweight-toggle',lightweightLabel),lightTitle=el('span',null,lightweightLabel);
 lightToggle.type='checkbox';lightToggle.disabled=true;
 const lightweightHint=el('p','noor-live-lightweight-hint',root);lightweightHint.className='noor-live-note';lightToggle.setAttribute('aria-describedby',lightweightHint.id);
 const immersiveActions=el('div','noor-live-immersive-actions',root);immersiveActions.hidden=true;
 const minimize=el('button','noor-live-minimize',immersiveActions),immersiveStop=el('button','noor-live-immersive-stop',immersiveActions);minimize.type=immersiveStop.type='button';
 const announcement=el('p','noor-live-state',root);announcement.setAttribute('role','status');
 const recoveryHint=el('p','noor-live-recovery',root);recoveryHint.hidden=true;recoveryHint.setAttribute('role','status');recoveryHint.setAttribute('aria-atomic','true');
 const openingBook=el('div','noor-live-book-opening',root);openingBook.hidden=true;openingBook.setAttribute('aria-hidden','true');const leafing=createLeafingBook(openingBook,{motionAllowed:()=>motionAllowed()});
 const retry=el('button','noor-live-retry',root);retry.type='button';retry.hidden=true;
 const nav=el('div','noor-live-nav',root);nav.dir='ltr';const previous=el('button','noor-live-prev',nav);previous.type='button';previous.textContent='→';const pageLabel=el('strong','noor-live-page-number',nav);const next=el('button','noor-live-next',nav);next.type='button';next.textContent='←';
 const locate=el('button','noor-live-locate',nav);pageLabel.before(locate);locate.type='button';locate.hidden=true;
 const locateLabel=el('span',null,locate),locateRef=el('bdi',null,locate);locateRef.dir='ltr';
 const locateWord=el('span',null,locate);
 const graphicLabel=el('label','noor-live-graphic-label',root);const graphicToggle=el('input','noor-live-graphic-toggle',graphicLabel);graphicToggle.type='checkbox';graphicToggle.disabled=true;const graphicTitle=el('span',null,graphicLabel);
 const graphicStatus=el('p','noor-live-graphic-status',root);graphicStatus.setAttribute('role','status');graphicStatus.hidden=true;
 const graphic=el('figure','noor-live-graphic',root);graphic.hidden=true;const graphicCaption=el('figcaption',null,graphic);
 const textTitle=el('h4','noor-live-text-title',root);textTitle.hidden=true;
 const scrollLabel=el('label','noor-live-scroll-label',root);const scrollToggle=el('input','noor-live-auto-scroll',scrollLabel);scrollToggle.type='checkbox';scrollToggle.disabled=true;scrollToggle.setAttribute('aria-controls','noor-live-page');const scrollTitle=el('span',null,scrollLabel);
 const page=el('div','noor-live-page',root);page.dir='rtl';page.lang='ar';const wordScroller=createLiveWordScroller(),cursor=createWordCursor(page);
 const follow=el('button','noor-live-follow',root);follow.type='button';const issues=el('section','noor-live-issues',root);issues.hidden=true;issues.setAttribute('aria-labelledby','noor-live-issues-title');const issueTitle=el('h4','noor-live-issues-title',issues),issueList=el('ul','noor-live-issue-list',issues),issueRange=el('p','noor-live-issue-range',issues),issueNav=el('div','noor-live-issue-nav',issues),issuePrevious=el('button','noor-live-issue-prev',issueNav),issueNext=el('button','noor-live-issue-next',issueNav);issuePrevious.type=issueNext.type='button';issueRange.setAttribute('role','status');
 const summary=el('section','noor-live-summary',root);summary.hidden=true;summary.setAttribute('aria-labelledby','noor-live-summary-title');
 const discard=el('button','noor-live-discard',root);discard.type='button';discard.hidden=true;
 // Keep the explicit stop action at the end of the portrait reading flow.
 root.append(immersiveActions);
 const summaryTitle=el('h4','noor-live-summary-title',summary),summaryStatus=el('p','noor-live-summary-status',summary),summaryDetected=el('p',null,summary);
 const summaryRuns=el('ol','noor-live-summary-runs',summary),summaryOther=el('p',null,summary),summaryReview=el('p','noor-live-summary-review',summary),summaryNote=el('p',null,summary);
 const summaryOutcome=el('div','noor-live-review-outcome',summary);summaryOutcome.hidden=true;summary.insertBefore(summaryOutcome,summaryNote);
 const summaryEvidence=el('div','noor-live-evidence',summary);summaryEvidence.hidden=true;summary.insertBefore(summaryEvidence,summaryOther);
 summaryNote.className='noor-live-note';const hideSummary=el('button','noor-live-summary-hide',summary);hideSummary.type='button';
 const guide=el('div','noor-live-guide',summary);guide.className='noor-live-summary-actions';
 summary.insertBefore(guide,summaryNote);
 const back=el('button','noor-live-guide-back',guide),currentPoint=el('button','noor-live-guide-current',guide),forward=el('button','noor-live-guide-next',guide);
 back.type=currentPoint.type=forward.type='button';
 summaryReview.setAttribute('aria-live','polite');
 let report=null,outcomeReport=null,evidenceReport=null,offset=-1;
 function stepReview(target){
  if(active||!report)return;
  const hit=live.browseReview(target);if(!hit)return;
  offset=target;reviewPage=hit.page;
  closeSearch();say(15);render();renderCoach();focusManualTarget(hit.row.word);
 }
 currentPoint.onclick=()=>stepReview(offset);back.onclick=()=>stepReview(offset-1);forward.onclick=()=>stepReview(offset+1);
 function renderGuide({target,reviewCount:total}){
  const lang=language(),labels=guidedCopy[lang]||guidedCopy.fr;
  const point=offset>=0&&target?.kind==='review'?target:null;
  currentPoint.hidden=!point;
  currentPoint.textContent=point?(reviewCopy[lang]||reviewCopy.fr)[reviewKinds.indexOf(point.errorClass)]+' · '+point.surah+':'+point.ayah+(point.word===null?'':' ('+point.word+')'):'';
  summaryReview.textContent=(reviewCopy[lang]||reviewCopy.fr)[4]+' · '+(offset<0?total:(offset+1)+' / '+total);
  guide.hidden=!total||offset<0;back.disabled=offset<=0;
  forward.disabled=offset+1>=total;
  back.textContent=labels[1];forward.textContent=labels[offset<0?0:2];
 }
 const coach=el('section','noor-live-coach',summary);coach.setAttribute('aria-labelledby','noor-live-coach-title');
 const coachTitle=el('h4','noor-live-coach-title',coach),coachText=el('p','noor-live-coach-text',coach),coachMethod=el('p','noor-live-coach-method',coach),coachAction=el('button','noor-live-coach-action',coach);coachAction.type='button';
 summary.insertBefore(coach,summaryNote);coach.append(guide);
 const bookmark=el('button','noor-live-bookmark',coach);bookmark.type='button';bookmark.hidden=true;
 let recoveryPoint=null;
 bookmark.onclick=()=>{
  if(active||!report||!recoveryPoint)return;
  const {surah,ayah,word}=recoveryPoint;
  if(!live.browseVerse(surah,ayah))return;
  offset=-1;closeSearch();say(15);render();renderCoach();focusManualTarget(word);
 };
 const diagnostic=el('details','noor-live-technical',summary);diagnostic.hidden=true;
 const diagnosticTitle=el('summary',null,diagnostic),diagnosticList=el('dl','noor-live-technical-list',diagnostic),diagnosticNote=el('p',null,diagnostic),diagnosticCap=el('p',null,diagnostic);diagnosticNote.className='noor-live-note';diagnosticCap.className='noor-live-note';
 summary.insertBefore(diagnostic,summaryNote);
 let technicalReport=null,inputReport=null;
 function renderTechnical(){
  diagnostic.hidden=!technicalReport;
  if(!technicalReport)return;
  const lang=Object.hasOwn(technicalCopy,language())?language():'fr',copy=technicalCopy[lang];
  diagnosticTitle.textContent=copy[0];diagnosticList.replaceChildren();
  for(const [i,key] of technicalMetrics.entries()){
   const dt=el('dt',null,diagnosticList),dd=el('dd',null,diagnosticList);dt.textContent=copy[i+1];dd.dataset.metric=key;
   dd.textContent=technicalReport[key]===null?'—':technicalReport[key].toLocaleString(lang);
  }
  if(inputReport)for(const [i,key] of inputMetrics.entries()){
   const dt=el('dt',null,diagnosticList),dd=el('dd',null,diagnosticList),value=inputReport[key];dt.textContent=inputCopy[lang][i];dd.dataset.metric=key;
   dd.textContent=Number.isFinite(value)?value.toLocaleString(lang):'—';
  }
  diagnosticNote.textContent=copy[8];diagnosticCap.textContent=copy[9];diagnosticCap.hidden=!technicalReport.capped;
 }

 function renderOutcome(){
  summaryOutcome.replaceChildren();
  const outcome=outcomeReport,lang=language(),copy=outcomeCopy[lang]||outcomeCopy.fr;
  summaryOutcome.hidden=!outcome||!(outcome.resolved||outcome.uncertain||outcome.limited);
  if(summaryOutcome.hidden)return;
  for(const [i,key] of ['resolved','uncertain'].entries()){
   if(!outcome[key])continue;
   const row=el('p',null,summaryOutcome);row.append(copy[i]+' : ');
   const value=el('bdi',null,row);value.dataset.outcome=key;value.textContent=outcome[key].toLocaleString(lang);
  }
  if(outcome.resolved||outcome.uncertain){const note=el('p',null,summaryOutcome);note.className='noor-live-note';note.textContent=copy[2];}
  if(outcome.limited){const note=el('p',null,summaryOutcome);note.className='noor-live-note';note.textContent=copy[3];}
 }
 function renderEvidence(){
  const e=evidenceReport,lang=language(),copy=evidenceCopy[lang]||evidenceCopy.fr;
  summaryEvidence.replaceChildren();summaryEvidence.hidden=!e||!(e.direct||e.retro||e.unconfirmed);
  if(summaryEvidence.hidden)return;
  for(const [i,key] of ['direct','retro','unconfirmed'].entries()){
   if(key==='unconfirmed'&&!e[key])continue;
   const row=el('p',null,summaryEvidence);row.append(copy[i]+' : ');
   const value=el('bdi',null,row);value.dataset.evidence=key;value.textContent=e[key].toLocaleString(lang);
   if(key==='retro'&&e.verses.length){
    const from=e.verses[0],to=e.verses.at(-1),range=el('bdi',null,row);range.dir='ltr';range.dataset.evidence='verses';
    range.before(' · ');range.textContent=from.surah+':'+from.ayah+(to===from?'':' → '+to.surah+':'+to.ayah);
   }
  }
  if(e.retro){const note=el('p',null,summaryEvidence);note.className='noor-live-note';note.textContent=copy[3];}
 }
 function renderSummary(){
  summary.hidden=!report;if(!report)return;
  const lang=document.documentElement.lang.split('-')[0],c=summaryCopy[lang]||summaryCopy.fr,revisit=revisitCopy[lang]||revisitCopy.fr;
  summaryTitle.textContent=c[0];summaryStatus.hidden=!report.interrupted;summaryStatus.textContent=c[6];
  summaryDetected.textContent=report.runs.length?c[1]:c[2];summaryRuns.hidden=!report.runs.length;summaryRuns.replaceChildren();
  for(const [runIndex,run] of report.runs.entries()){const item=el('li',null,summaryRuns),chapter=index.surahs[run.surah-1];
   const range=el('bdi',null,item);range.textContent=run.first===run.last?`${run.surah}:${run.first}`:`${run.surah}:${run.first} → ${run.surah}:${run.last}`;
   item.append(' · ',chapter.arabic,' · ',chapter.name);
   const actions=el('div',null,item);actions.className='noor-live-summary-actions';
   const snapshot=report;
   for(const edge of run.first===run.last?['first']:['first','last']){
    const b=el('button',null,actions);b.type='button';b.dataset.run=String(runIndex);b.dataset.edge=edge;
    const label=run.first===run.last?revisit[0]:revisit[edge==='first'?1:2];
    b.textContent=`${label} · ${run.surah}:${run[edge]}`;
    b.onclick=()=>{
     if(active||report!==snapshot||!live.browseDetectedRun(runIndex,edge))return;
     closeSearch();say(15);render();focusManualTarget();
    };
   }

  }
  summaryOther.hidden=!report.omitted;summaryOther.textContent=c[5];renderCoach();renderEvidence();renderOutcome();renderTechnical();summaryNote.textContent=c[3];hideSummary.textContent=c[7];
 }
 function renderCoach(){
  const lang=language();
  const advice=live.sessionAdvice(report.interrupted,Math.max(0,offset)),copy=coachCopy[lang]||coachCopy.fr,snapshot=report,target=advice.target;
  renderGuide(advice);
  bookmark.hidden=!recoveryPoint;
  bookmark.replaceChildren();
  if(recoveryPoint){
   const {surah,ayah}=recoveryPoint;
   bookmark.append((bookmarkCopy[lang]||bookmarkCopy.fr)+' · ');
   const location=el('bdi',null,bookmark);location.dir='ltr';location.textContent=surah+':'+ayah;
  }
  coach.dataset.kind=advice.kind;coachTitle.textContent=copy.title;coachText.textContent=copy[advice.kind];
  coachText.hidden=offset>=0&&advice.kind==='review';
  coachAction.hidden=offset>=0;
  const method=target?.kind==='review'?copy[target.errorClass]:'';
  coachMethod.hidden=!method;coachMethod.textContent=method||'';
  coachAction.textContent=target?(target.kind==='review'?(guidedCopy[lang]||guidedCopy.fr)[0]:copy.open)+' · '+target.surah+':'+target.ayah:copy.search;
  coachAction.onclick=()=>{
   if(active||report!==snapshot)return;
   if(!target){search.focus();return;}
   if(target.kind==='review')return stepReview(0);
   if(!live.browseVerse(target.surah,target.ayah))return;
   closeSearch();say(15);render();focusManualTarget(target.word);
  };

 }
 function clearSummary(){evidenceReport=null;summaryEvidence.hidden=true;summaryEvidence.replaceChildren();recoveryPoint=null;bookmark.hidden=true;bookmark.replaceChildren();outcomeReport=null;summaryOutcome.hidden=true;summaryOutcome.replaceChildren();technicalReport=null;diagnostic.open=false;diagnostic.hidden=true;diagnosticList.replaceChildren();offset=-1;guide.hidden=true;currentPoint.textContent='';summaryReview.textContent='';report=null;summaryRuns.replaceChildren();coachAction.onclick=null;coachText.textContent=coachMethod.textContent=coachAction.textContent='';delete coach.dataset.kind;summary.hidden=true;}
 hideSummary.onclick=clearSummary;

 let live,index,loading,loadController,active=false,status=7,lastFinishStatus=null,rendered=0,renderedScope='',nodes=[],animation,touch,visible=false;
 let reviewSignature='',reviewPage=1,temporaryImmersion=false;
 // Between the tap and a confirmed microphone: the book is open, nothing listens yet.
 let opening=false,turning=null,declaredShown=false;
 const language=()=>document.documentElement.lang.split('-')[0];
 const words=()=>copy[language()]||copy.fr,graphics=()=>graphicCopy[language()]||graphicCopy.fr;
 const readyNow={fr:'Récitez maintenant · Recherche du passage…',en:'Recite now · finding the passage…',tr:'Şimdi okuyun · bölüm aranıyor…',de:'Jetzt rezitieren · Abschnitt wird gesucht…',ar:'اتلُ الآن · جارٍ تحديد الموضع…'};

 const motionAllowed=()=>!lightToggle.checked&&document.documentElement.dataset.motion!=='reduced'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 function renderImmersion(){
  const stage=liveImmersiveStage(immersiveView.isOpen(),active||opening,live?.latestVerse||live?.declared||live?.probable);
  const acquired=root.dataset.immersiveStage==='searching'&&stage==='reading';
  if(stage)root.dataset.immersiveStage=stage;else delete root.dataset.immersiveStage;
  root.toggleAttribute('data-opening',opening);
  immersiveActions.hidden=!stage;
  const shown=stage==='searching'?null:leafing.stop();
  openingBook.hidden=stage!=='searching';
  if(stage==='searching')leafing.start(index);
  expand.hidden=!active||!visible||Boolean(stage)||!immersiveToggle.checked||lightToggle.checked||immersiveLabel.hidden;
  return acquired?shown||true:null;
 }
 function leaveImmersion(restoreFocus=false){
  if(!immersiveView.isOpen()&&root.parentNode!==dialog)return;
  immersiveView.close();renderImmersion();wordScroller.reset();
  if(restoreFocus&&visible){render();immersiveToggle.focus({preventScroll:true});}
 }
 // Enlarge during the same capture. A manually browsed page is not the
 // detected passage: deliberately resume following before displaying it.
 function enterImmersion(){
  if(!(active||opening)||!visible||!live||lightToggle.checked||!immersiveToggle.checked||immersiveLabel.hidden||immersiveView.isOpen())return false;
  if(!immersiveView.open())return false;
  live.resumeFollow();closeSearch();wordScroller.reset();
  if(!live.latestVerse&&!live.declared)graphicReader.clear();
  say(live.state==='locked'?10:9);render();minimize.focus({preventScroll:true});
  return true;
 }
 wireLiveImmersionControls({toggle:immersiveToggle,expand,minimize,onEnter:enterImmersion,onLeave:leaveImmersion,onChange:render});
 dialog.addEventListener('cancel',e=>{e.preventDefault();leaveImmersion(true);});
 dialog.addEventListener('close',()=>{if(!dialog.open&&root.parentNode===dialog)leaveImmersion(true);});
 immersiveStop.onclick=()=>{
  if(!(active||opening)||!immersiveView.isOpen()||immersiveStop.disabled)return;
  immersiveStop.disabled=true;onStop?.();
 };

 let graphicState={state:'idle'},lastGraphicPage=0;
 const graphicReader=createLiveGraphicReader({onState:state=>{
  graphicState=state;graphic.querySelector('img')?.remove();graphic.hidden=state.state!=='ready';textTitle.hidden=graphic.hidden;
  if(state.state==='ready'){
   state.image.dataset.page=String(state.number);graphic.prepend(state.image);
   if(lastGraphicPage&&lastGraphicPage!==state.number&&motionAllowed()&&typeof state.image.animate==='function'){
    state.image.animate([{transform:`perspective(900px) rotateY(${state.number>lastGraphicPage?-23:23}deg)`,opacity:.55},{transform:'perspective(900px) rotateY(0deg)',opacity:1}],{duration:190,easing:'ease-out'});
   }
   lastGraphicPage=state.number;
  }else if(state.state==='idle'||state.state==='unavailable')lastGraphicPage=0;
  // An unavailable graphic must not interrupt listening, page turns or text.
  if(state.state==='unavailable')graphicToggle.checked=false;
  translateGraphic();
 }});
 function translateGraphic(){
  const g=graphics(),s=graphicState;graphicTitle.textContent=g[0];textTitle.textContent=g[3];
  graphicStatus.hidden=!['loading','unavailable'].includes(s.state);
  graphicStatus.textContent=s.state==='loading'?g[1]:s.state==='unavailable'?g[2]:'';
  if(s.state==='ready'){s.image.alt=`${g[4]} ${s.number}`;graphicCaption.textContent=`${g[5]}: ${s.source} · ${s.license}`;}
 }
 function refreshGraphic(){if(visible&&live&&!lightToggle.checked&&graphicToggle.checked&&root.dataset.immersiveStage!=='searching')void graphicReader.show(live.page);}

 function say(i){
  status=i;const ready=readyNow[language()]||readyNow.fr;
  // Before the microphone is confirmed, repeat the capture owner's own
  // status (permission, download, setup). Never invite to recite early.
  const text=opening?anchor.textContent:i===9&&active&&!live?.latestVerse?
   (live?.declared?ready.split(' · ')[0]+' · '+chapterName(live.declared):ready):words()[i];
 if(announcement.textContent!==text)announcement.textContent=text;}
 const chapterName=n=>language()==='ar'?index.surahs[n-1].arabic:index.surahs[n-1].name;
 new MutationObserver(()=>{if(opening)say(status);}).observe(anchor,{childList:true,characterData:true,subtree:true});
 function renderTrackingAdvice(){
  const kind=active&&visible?live?.trackingAdvice()?.kind:null;
  const message=kind?(recoveryCopy[language()]||recoveryCopy.fr)[kind]:'';
  recoveryHint.hidden=!message;
  if(kind)recoveryHint.dataset.kind=kind;else delete recoveryHint.dataset.kind;
  if(recoveryHint.textContent!==message)recoveryHint.textContent=message;
 }
 function renderLocator(){
  const p=active?live.position:null,ref=active&&(p||live.latestVerse);
  locate.hidden=!ref;
  const labels=locateCopy[language()]||locateCopy.fr;
  const chapter=ref&&index.surahs[ref.surah-1];
  const name=chapter&&chapterName(chapter.id);
  locate.dir=language()==='ar'?'rtl':'ltr';
  const immersiveLocked=Boolean(p&&root.dataset.immersiveStage==='reading'&&name);
  const parts=ref?[immersiveLocked?name:labels[p?0:1],ref.surah+':'+ref.ayah,p?labels[2]+' '+p.word:'']:['','',''];
  if(ref)locate.setAttribute('aria-label',[labels[p?0:1],name,parts[1],parts[2]].filter(Boolean).join(' · '));
  else locate.removeAttribute('aria-label');
  for(const [i,node] of [locateLabel,locateRef,locateWord].entries()){
   if(node.textContent!==parts[i])node.textContent=parts[i];
  }
 }
 locate.onclick=()=>{
  if(!active||!live?.latestVerse)return;
  const p=live.position,ref=p||live.latestVerse;
  closeSearch();live.resumeFollow();say(p?10:9);render();
  // After a loss, focus the verse opening without claiming a tracked word.
  focusManualTarget(p?.word??1,ref);
 };
 function render(){if(!live)return;
  const firstImmersiveLock=renderImmersion(),immersive=immersiveView.isOpen(),autoScroll=scrollToggle.checked||immersive;
  const w=words(),n=live.page,scope=liveTextScope(index,{lightweight:lightToggle.checked,active,following:live.follow,page:n,latestVerse:live.latestVerse||live.probable});
  root.toggleAttribute('data-lightweight',lightToggle.checked);page.dataset.textScope=scope.kind;
  nav.hidden=page.hidden=scope.kind==='waiting';
  discard.hidden=active||lastFinishStatus===null;renderLocator();renderTrackingAdvice();pageLabel.textContent=scope.kind==='waiting'?'':`${w[3]} ${n} / 604`;previous.disabled=n===1;next.disabled=n===604;follow.disabled=live.follow;follow.textContent=!live.position&&live.lastDetectedPage!==null?(returnCopy[language()]||returnCopy.fr):w[6];
  if(scope.key!==renderedScope){
   const old=rendered,seen=immersive&&root.dataset.immersiveStage==='reading'&&visible&&motionAllowed();
   const former=seen&&old&&old!==n&&page.childNodes.length&&!firstImmersiveLock?copyLivePage(page):null;
   rendered=n;renderedScope=scope.key;nodes=[];
   const fragment=writePage(document,index,scope.verses,(verse,i,text)=>{
    const span=document.createElement('span');span.className='noor-live-word';span.textContent=text;span.dataset.location=`${verse.surah}:${verse.ayah}:${i+1}`;
    nodes.push({span,s:verse.surah,a:verse.ayah,w:i+1});return span;
   });
   animation?.cancel();turning?.cancel();turning=null;page.replaceChildren(fragment);if(autoScroll||lightToggle.checked)page.scrollTop=0;
   if(former)turning=turnLivePage(page,former,{forward:n>old});
   else if(old&&old!==n&&visible&&!scrollToggle.checked&&!immersive&&motionAllowed()&&typeof page.animate==='function')animation=page.animate([{transform:`perspective(900px) rotateY(${n>old?-23:23}deg)`,opacity:.55},{transform:'perspective(900px) rotateY(0deg)',opacity:1}],{duration:190,easing:'ease-out'});
  }
  // The last leafed sheet turns over the real page, already in place below.
  if(firstImmersiveLock?.node&&motionAllowed()){turning?.cancel();turning=turnLivePage(page,firstImmersiveLock.node,{forward:true});}
  refreshGraphic();
  let currentWord=null;
  for(const {span,s,a,w} of nodes){
   const p=live.position||live.provisional,current=p?.surah===s&&p.ayah===a&&p.word===w;
   const state=live.wordState(s,a,w);
   if(span.dataset.state!==state)span.dataset.state=state;
   if(current)currentWord=span;
   if(current&&!span.hasAttribute('aria-current'))span.setAttribute('aria-current','location');
   if(!current&&span.hasAttribute('aria-current'))span.removeAttribute('aria-current');
   span.toggleAttribute('data-search-target',live.browseTarget?.surah===s&&live.browseTarget.ayah===a);
  }
  // A chosen chapter may start low on its page: show its first word, without
  // marking it, until the engine locates the voice.
  if(live.declared&&!live.latestVerse&&!declaredShown&&page.clientHeight&&root.dataset.immersiveStage){
   const first=nodes.find(x=>x.s===live.declared&&x.a===1&&x.w===1)?.span;
   declaredShown=true;if(first)page.scrollTop=Math.max(0,first.offsetTop-page.clientHeight*.22);
  }
  cursor.move(currentWord,motionAllowed());
  renderReviews();
  updateWordScroll(currentWord);
 }
 function updateWordScroll(word){
  const immersive=immersiveView.isOpen();
  let clip=null;
  if(immersive){
   const dialogBox=dialog.getBoundingClientRect(),view=globalThis.visualViewport;
   const visualTop=view?.offsetTop??0,visualBottom=visualTop+(view?.height??globalThis.innerHeight);
   clip={top:Math.max(dialogBox.top,visualTop),bottom:Math.min(dialogBox.bottom,visualBottom)};
  }
  wordScroller.update({enabled:scrollToggle.checked||immersive,active,visible,following:live?.follow,locked:live?.state==='locked',viewport:page,word,clip,readingBand:immersive});
 }
 // Rotation and font reflow can shrink the visible reading area even when
 // the engine has not emitted a new word. Refit that word once, without
 // taking focus, restarting the capture or overriding an ordinary scroll.
 if(typeof ResizeObserver==='function'){
  const resizeObserver=new ResizeObserver(()=>{
   const word=page.querySelector('[aria-current="location"]');cursor.move(word,false);
   if(immersiveView.isOpen())updateWordScroll(word);
  });
  resizeObserver.observe(page);
 }
 // System bars/rotation can change the actual visual clipping rectangle.
 globalThis.visualViewport?.addEventListener('resize',()=>{if(immersiveView.isOpen())updateWordScroll(page.querySelector('[aria-current="location"]'));});

 function closeSearch(){search.value='';results.replaceChildren();results.hidden=true;}
 function focusManualTarget(word=null,ref=live.browseTarget){
  // Only an explicit navigation action can move focus or scroll.
  const exact=word!==null&&ref&&nodes.find(n=>n.s===ref.surah&&n.a===ref.ayah&&n.w===word)?.span;
  const target=exact||page.querySelector('[data-search-target]')||page;
  target.tabIndex=-1;target.focus({preventScroll:true});
  target.scrollIntoView({block:'nearest',behavior:motionAllowed()?'smooth':'auto'});
 }
 function selectResult(r){
  if(r.kind==='page')live.browse(r.page);else live.browseVerse(r.surah,r.ayah);
  closeSearch();say(15);render();focusManualTarget();
 }
 function renderReviews(){
  const {rows,total,page:current,pages}=live.reviewRows(reviewPage),lang=language(),c=reviewCopy[lang]||reviewCopy.fr;
  reviewPage=current;
  const signature=JSON.stringify([lang,rows,total,current,pages]);
  if(signature===reviewSignature)return;
  reviewSignature=signature;
  issues.hidden=!rows.length;issueTitle.textContent=words()[14];
  issueRange.textContent=total?`${c[4]} : ${(current-1)*12+1}–${Math.min(current*12,total)} / ${total}`:'';
  issueNav.hidden=pages<=1;issuePrevious.textContent=c[5];issueNext.textContent=c[6];
  issuePrevious.disabled=current===1;issueNext.disabled=current===pages;
  // Reuse live buttons so an unchanged prompt retains focus during callbacks.
  const keys=new Set(rows.map(row=>row.id));
  const existing=new Map([...issueList.children].filter(li=>{if(keys.has(li.dataset.key))return true;li.remove();return false;}).map(li=>[li.dataset.key,li]));
  for(const [i,row] of rows.entries()){
   let li=existing.get(row.id);
   if(!li){li=el('li',null,issueList);li.dataset.key=row.id;
    const b=el('button',null,li);b.type='button';
    const title=el('span',null,b);title.className='noor-search-label';
    const word=el('span',null,b);word.className='noor-search-preview';word.lang='ar';word.dir='rtl';
    b.onclick=()=>{
     const selected=live.reviewOffset(row.id,reviewPage);
     if(selected===null)return;
     if(!active&&report)return stepReview(selected);
     if(!live.browseVerse(row.surah,row.ayah))return;
     closeSearch();say(15);render();focusManualTarget(row.word);
    };
   }
   existing.delete(row.id);const b=li.firstElementChild;
   const location=`${row.surah}:${row.ayah}`+(row.word===null?'':` (${row.word})`);
   b.dataset.reference=location;
   b.firstElementChild.textContent=`${c[reviewKinds.indexOf(row.errorClass)]} · ${location} · ${words()[3]} ${row.page}`;
   b.lastElementChild.hidden=row.referenceWord===null;
   b.lastElementChild.textContent=row.referenceWord??'';
   if(issueList.children[i]!==li)issueList.insertBefore(li,issueList.children[i]||null);
  }
  for(const li of existing.values())li.remove();
 }
 issuePrevious.onclick=()=>{if(reviewPage>1){reviewPage--;renderReviews();if(issuePrevious.disabled&&!issueNext.disabled)issueNext.focus({preventScroll:true});}};
 issueNext.onclick=()=>{if(!issueNext.disabled){reviewPage++;renderReviews();if(issueNext.disabled&&!issuePrevious.disabled)issuePrevious.focus({preventScroll:true});}};
 function updateSearch(){results.replaceChildren();results.hidden=!index||!search.value.trim();if(results.hidden)return;const hits=index.search(search.value);if(!hits.length){results.textContent=words()[13];return;}
  for(const r of hits){const b=el('button',null,results);b.type='button';b.dataset.reference=`${r.surah}:${r.ayah}`;b.dataset.page=String(r.page);
   const name=el('span',null,b);name.className='noor-search-label';name.textContent=`${r.label} · ${words()[3]} ${r.page}`;
   const preview=el('span',null,b);preview.className='noor-search-preview';preview.lang='ar';preview.dir='rtl';preview.textContent=(r.previewLeading?'… ':'')+r.preview.join(' ')+(r.previewTrailing?' …':'');
   b.onclick=()=>selectResult(r);
  }}
 search.addEventListener('keydown',event=>handleLiveSearchKeys(event,results,closeSearch));
 results.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();closeSearch();search.focus();}
  else if(event.key==='ArrowDown'||event.key==='ArrowUp'){
   const button=event.target.closest('button');if(!button)return;event.preventDefault();
   const target=event.key==='ArrowDown'?button.nextElementSibling:button.previousElementSibling;
   (target||search).focus();
  }
 });
 function translate(){const w=words(),im=immersiveCopy[language()]||immersiveCopy.fr;const light=lightweightCopy[language()]||lightweightCopy.fr;lightTitle.textContent=light[0];lightweightHint.textContent=light[1];immersiveTitle.textContent=im[0];minimize.textContent=im[1];immersiveStop.textContent=im[2];expand.textContent=im[3];title.textContent=w[0];description.textContent=w[1];label.textContent=w[2];search.placeholder='2:255, Al-Fatiha';previous.setAttribute('aria-label',w[4]);next.setAttribute('aria-label',w[5]);follow.textContent=w[6];retry.textContent=w[16];discard.textContent=discardCopy[language()]||discardCopy.fr;scrollTitle.textContent=autoScrollCopy[language()]||autoScrollCopy.fr;translateGraphic();say(status);render();updateSearch();renderSummary();}
 function ensure(){
  if(index)return Promise.resolve(index);if(loading)return loading;say(7);retry.hidden=true;
  const controller=new AbortController();loadController=controller;
  loading=waitFor(()=>loadIndex({signal:controller.signal}),controller.signal).then(value=>{
   checkActive(controller.signal);
   index=value;live=new LiveMushaf(index);search.disabled=false;graphicToggle.disabled=lightToggle.checked;scrollToggle.disabled=false;immersiveToggle.disabled=lightToggle.checked;lightToggle.disabled=false;say(8);render();return value;
  }).catch(error=>{
   if(loadController===controller&&!controller.signal.aborted){say(12);retry.hidden=false;}
   throw error;
  }).finally(()=>{if(loadController===controller){loading=null;loadController=null;}});
  return loading;
 }
 function discardStoppedSession(){
  if(!live||active)return false;
  live.discardSession();reviewPage=1;lastFinishStatus=null;wordScroller.reset();
  clearSummary();closeSearch();say(8);render();return true;
 }
 discard.onclick=()=>{if(discardStoppedSession())search.focus({preventScroll:true});};
 function setVisible(value){
  visible=Boolean(value);root.hidden=!visible;
  if(visible){void ensure().then(refreshGraphic).catch(()=>{});}
  else{
   if(opening)cancelOpening();leaveImmersion();
   if(loadController){loadController.abort();loadController=null;loading=null;}
   wordScroller.reset();graphicReader.clear();
   if(!active&&lastFinishStatus!==null)discardStoppedSession();else clearSummary();
   renderTrackingAdvice();
  }
 }
 // Load the verified text without entering listening mode or hiding the
 // controller's model progress, permission prompt and Stop button.
 async function prepare(signal){
  if(signal?.aborted)return false;
  try{await waitFor(ensure,signal);}catch(error){if(signal?.aborted)return false;throw error;}
  return !signal?.aborted&&visible;
 }
 // The direct recitation action requests immersion for this session only.
 // Never override the explicit lightweight setting or unsupported dialogs.
 function requestImmersion(wanted){
  temporaryImmersion=wanted&&!lightToggle.checked&&!immersiveLabel.hidden&&!immersiveToggle.checked;
  if(temporaryImmersion)immersiveToggle.checked=true;
 }
 function newSession(surah){declaredShown=false;clearSummary();live.discardSession();reviewPage=1;lastFinishStatus=null;immersiveStop.disabled=false;if(surah)live.declare(surah);}
 // Open the book as soon as it is asked for. Presentation only: no capture,
 // and the owner's status, errors and Stop button stay in view.
 function open({surah=null}={}){
  if(!live||active||opening||!visible)return false;
  newSession(surah);opening=true;requestImmersion(true);
  if(!enterImmersion()){cancelOpening();return false;}
  return true;
 }
 function cancelOpening(){
  if(!opening)return;
  opening=false;leaveImmersion();if(temporaryImmersion){immersiveToggle.checked=false;temporaryImmersion=false;}
  live.discardSession();say(8);render();
 }
 async function begin(signal,{preferImmersion=false,surah=null}={}){
  if(!index&&!await prepare(signal))return false;
  if(signal?.aborted||!visible)return false;
  if(opening){
   // Already on screen, or deliberately minimized meanwhile: keep it so.
   opening=false;active=true;say(9);render();return true;
  }
  newSession(surah);active=true;requestImmersion(preferImmersion);
  if(!enterImmersion()){say(9);render();}return true;
 }
 function accept(event){if(!active||!live)return false;if(!live.accept(event))return false;say(live.follow?(live.state==='locked'?10:9):15);render();return true;}
 // The capture owner holds the audio: hand it the request, take back events.
 function takeRewind(){return active&&live?live.takeRewind():null;}
 // Returns the request of a second and last try when words remain unproven.
 function acceptRewind(request,events){
  if(!active||!live)return null;
  if(live.acceptRewind(request,events))render();
  return live.retryRewind(request);
 }
 function finish(interrupted=false,input=null){if(opening){cancelOpening();return;}if(!live||!active)return;active=false;leaveImmersion();if(temporaryImmersion){immersiveToggle.checked=false;temporaryImmersion=false;renderImmersion();}if(!visible){discardStoppedSession();return;}report=live.sessionSummary(interrupted);recoveryPoint=live.recoveryBookmark();outcomeReport=live.reviewOutcome();evidenceReport=live.evidenceSummary();technicalReport=live.technicalSummary();inputReport=input;diagnostic.open=false;live.position=live.provisional=null;live.state='idle';lastFinishStatus=interrupted?17:11;say(lastFinishStatus);render();renderSummary();}
 // This opt-in affects presentation only and never restarts capture. Release
 // a previously requested image and unselect both heavyweight options rather
 // than re-enabling them unexpectedly when the learner returns to normal.
 wireLiveLightweightPreference({toggle:lightToggle,onChange:light=>{
  if(light){leaveImmersion();animation?.cancel();graphicToggle.checked=false;immersiveToggle.checked=false;graphicReader.clear();}
  root.toggleAttribute('data-lightweight',light);
  graphicToggle.disabled=light||!live;immersiveToggle.disabled=light||!live;wordScroller.reset();render();
 }});
 graphicToggle.onchange=()=>{if(lightToggle.checked){graphicToggle.checked=false;graphicReader.clear();return;}if(graphicToggle.checked)refreshGraphic();else graphicReader.clear();};
 scrollToggle.onchange=()=>{
  page.classList.toggle('noor-live-scroll-viewport',scrollToggle.checked);
  if(scrollToggle.checked){animation?.cancel();page.tabIndex=0;}
  else page.removeAttribute('tabindex');
  wordScroller.reset();render();
 };
 search.oninput=updateSearch;retry.onclick=()=>void ensure().catch(()=>{});previous.disabled=next.disabled=follow.disabled=true;
 previous.onclick=()=>{if(live?.turn('previous')){say(15);render();}};next.onclick=()=>{if(live?.turn('next')){say(15);render();}};
 follow.onclick=()=>{if(!live)return;live.resumeFollow();say(active?(live.state==='locked'?10:9):(lastFinishStatus??8));render();};
 for(const surface of [page,graphic]){surface.addEventListener('touchstart',e=>{touch=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null;},{passive:true});surface.addEventListener('touchcancel',()=>touch=null);surface.addEventListener('touchend',e=>{const t=touch;touch=null;if(!t||e.touches.length||!e.changedTouches.length)return;const dir=mushafSwipeDirection(e.changedTouches[0].clientX-t[0],e.changedTouches[0].clientY-t[1]);if(dir==='next')next.click();else if(dir==='previous')previous.click();},{passive:true});}
 new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});translate();
 return {setVisible,prepare,open,begin,accept,takeRewind,acceptRewind,finish,chapterName:n=>index?chapterName(n):'',verseCount:n=>index?.surahs[n-1]?.count??0};
}
