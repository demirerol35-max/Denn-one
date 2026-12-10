// Fixed, reviewed text-to-recording mapping; do not infer IDs for other duas.
// The publisher permits streaming and redistribution under CC BY 4.0.
const credit='Recitation by Muhammad Jumah for OpenDua.',license='https://opendua.org/licence/audio';
const recording=(file,slug,arabic)=>Object.freeze({url:'https://audio.opendua.org/hisn/v0.0.3/'+file+'.mp3',source:'https://opendua.org/dua/'+slug,credit,license,arabic});
export const DUA_RECORDINGS=Object.freeze({
 'bukhari:6325-wake':recording('OD-001','when-you-wake-up-1','الْحَمْدُ للَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا، وَإِلَيْهِ النُّشُورُ'),
 'muslim:2708a-stay':recording('OD-216','a-layover-stopping-along-the-way-on-the-journey','أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ'),
 '2:201':recording('OD-235','between-the-yemenite-corner-and-the-black-stone','﴿رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ﴾'),
 'muslim:2691-praise':recording('OD-254','excellence-of-remembering-allah-1','سُبْحَانَ اللَّهِ وَبِحَمْدِهِ'),
 'bukhari:6115-anger':recording('OD-193','anger','أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ'),
 '21:87':recording('OD-124','anguish-3','لاَ إِلَهَ إِلاَّ أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظّالِمِينَ'),
 'muslim:2726a-morning':recording('OD-094','morning-and-evening-20','سُبْحَانَ اللَّهِ وَبِحَمْدِهِ: عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ'),
 'bukhari:834-pardon':recording('OD-057','after-the-final-tash-ahhud-and-before-ending-the-prayer-3',"اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْماً كَثِيراً، وَلاَ يَغْفِرُ الذُّنوبَ إِلاَّ أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ وَارْحَمْنِي، إِنَّكَ أَنْتَ الغَفورُ الرَّحيمُ")
});
export function duaRecording(ref){return Object.hasOwn(DUA_RECORDINGS,ref)?DUA_RECORDINGS[ref]:null}
// Ignore only vowel marks, tatweel, whitespace and punctuation. Preserve word order.
export function normalizeRecordingText(text){return String(text??'').normalize('NFC').replace(/[\p{M}\p{P}\s\u0640]/gu,'')}
export function matchedRecording(ref,arabic){
 const item=duaRecording(ref);return item&&normalizeRecordingText(arabic)===normalizeRecordingText(item.arabic)?item:null;
}
// Explicit, separate download cache. Only reviewed recordings; never cache account data.
export const DUA_AUDIO_CACHE='deen-dua-audio-v1';
export const MAX_DUA_AUDIO_BYTES=2*1024*1024;
const validMime=value=>['audio/mpeg','audio/mp3','application/octet-stream'].includes((value||'').split(';')[0].trim().toLowerCase());
function requireRecording(ref){const item=duaRecording(ref);if(!item)throw Error('Unknown recording');return item}
function abortIfNeeded(signal){if(signal?.aborted)throw new DOMException('Cancelled','AbortError')}
function mp3Header(bytes){return bytes.length>=3&&((bytes[0]===73&&bytes[1]===68&&bytes[2]===51)||(bytes[0]===255&&(bytes[1]&224)===224))}
async function checkedAudio(response,signal){
 if(!response?.ok||response.type==='opaque'||!validMime(response.headers.get('content-type'))||!response.body)throw Error('Audio unavailable');
 const length=Number(response.headers.get('content-length')||0);
 if(!Number.isFinite(length)||length<0||length>MAX_DUA_AUDIO_BYTES)throw Error('Audio too large');
 const reader=response.body.getReader(),chunks=[];let total=0;
 try{while(true){abortIfNeeded(signal);const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_DUA_AUDIO_BYTES)throw Error('Audio too large');chunks.push(value)}abortIfNeeded(signal)}
 catch(error){try{await reader.cancel()}catch{}throw error}
 const blob=new Blob(chunks,{type:'audio/mpeg'});
 if(!mp3Header(new Uint8Array(await blob.slice(0,3).arrayBuffer())))throw Error('Invalid MP3 header');
 return blob;
}
export async function savedDuaAudio(ref,cacheStorage=globalThis.caches){
 const recording=requireRecording(ref);
 try{const cache=await cacheStorage?.open(DUA_AUDIO_CACHE),response=await cache?.match(recording.url);return response?await checkedAudio(response):null}catch{return null}
}
export async function downloadDuaAudio(ref,{cacheStorage=globalThis.caches,fetcher=globalThis.fetch,signal}={}){
 const recording=requireRecording(ref);abortIfNeeded(signal);
 if(!cacheStorage)throw Error('Storage unavailable');
 const cache=await cacheStorage.open(DUA_AUDIO_CACHE);
 const response=await fetcher(recording.url,{mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal});
 const blob=await checkedAudio(response,signal);abortIfNeeded(signal);
 await cache.put(recording.url,new Response(blob,{headers:{'content-type':'audio/mpeg','content-length':String(blob.size)}}));
 return blob;
}
export async function removeDuaAudio(ref,cacheStorage=globalThis.caches){
 const recording=requireRecording(ref);if(!cacheStorage)throw Error('Storage unavailable');
 const cache=await cacheStorage.open(DUA_AUDIO_CACHE);return cache.delete(recording.url);
}
const words={
 fr:['Écouter l’invocation','Fermer l’audio','Lecture en ligne : connexion au fournisseur OpenDua.','Audio indisponible. Réessayez en ligne.','Licence CC BY 4.0','Enregistrement source'],
 en:['Listen to supplication','Close audio','Online playback connects to OpenDua.','Audio unavailable. Try again online.','CC BY 4.0 licence','Source recording'],
 tr:['Duayı dinle','Sesi kapat','Çevrimiçi dinleme OpenDua’ya bağlanır.','Ses kullanılamıyor. Çevrimiçi tekrar deneyin.','CC BY 4.0 lisansı','Kaynak kayıt'],
 de:['Bittgebet anhören','Audio schließen','Online-Wiedergabe verbindet sich mit OpenDua.','Audio nicht verfügbar. Online erneut versuchen.','CC BY 4.0 Lizenz','Originalaufnahme'],
 ar:['استمع إلى الدعاء','إغلاق الصوت','التشغيل عبر الإنترنت يتصل بمزود OpenDua.','الصوت غير متاح. حاول مجددًا عبر الإنترنت.','ترخيص CC BY 4.0','التسجيل الأصلي']
};
const offlineWords={
 fr:['Télécharger pour écouter hors connexion','Supprimer le téléchargement','Disponible hors connexion sur cet appareil.','Téléchargement en cours…','Téléchargement enregistré.','Téléchargement supprimé.','Téléchargement ou stockage indisponible. Réessayez en ligne.'],
 en:['Download for offline listening','Remove download','Available offline on this device.','Downloading…','Download saved.','Download removed.','Download or storage unavailable. Try again online.'],
 tr:['Çevrimdışı dinlemek için indir','İndirmeyi sil','Bu cihazda çevrimdışı kullanılabilir.','İndiriliyor…','İndirme kaydedildi.','İndirme silindi.','İndirme veya depolama kullanılamıyor. Çevrimiçi tekrar deneyin.'],
 de:['Zum Offline-Hören herunterladen','Download löschen','Auf diesem Gerät offline verfügbar.','Wird heruntergeladen…','Download gespeichert.','Download gelöscht.','Download oder Speicher nicht verfügbar. Online erneut versuchen.'],
 ar:['تنزيل للاستماع دون اتصال','حذف التنزيل','متاح دون اتصال على هذا الجهاز.','جارٍ التنزيل…','تم حفظ التنزيل.','تم حذف التنزيل.','التنزيل أو التخزين غير متاح. حاول مجددًا عبر الإنترنت.']
};
export function mountDuaAudio(section){
 const doc=section.ownerDocument;let active=null;const panels=[];
 const el=(tag,cls)=>{const node=doc.createElement(tag);if(cls)node.className=cls;return node};
 const lang=()=>doc.documentElement.lang.split('-')[0];
 const labels=()=>words[lang()]||words.fr,offline=()=>offlineWords[lang()]||offlineWords.fr;
 function detachSource(record){record.audio.pause();record.audio.removeAttribute('src');record.audio.load();if(record.objectUrl){URL.revokeObjectURL(record.objectUrl);record.objectUrl=null}}
 function stop(){if(!active)return;const record=active;active=null;record.controller?.abort();detachSource(record);record.audio.remove();record.panel.hidden=true;record.button.setAttribute('aria-expanded','false');record.button.textContent=labels()[0]}
 function setSource(record,blob){
  if(active!==record)return;
  detachSource(record);record.saved=!!blob;
  if(blob){record.objectUrl=URL.createObjectURL(blob);record.audio.src=record.objectUrl}else record.audio.src=record.recording.url;
  record.notice.textContent=blob?offline()[2]:labels()[2];
  record.download.textContent=offline()[blob?1:0];
  record.download.disabled=false;
 }
 for(const card of section.querySelectorAll('.deen-dua-entry')){
  const ref=card.dataset.duaRef,recording=matchedRecording(ref,card.querySelector('.arabic')?.textContent);if(!recording)continue;
  const button=el('button','outline deen-dua-listen'),panel=el('div','deen-dua-audio-panel'),notice=el('p','note'),status=el('p','note'),download=el('button','outline deen-dua-download'),credit=el('small','deen-dua-audio-credit'),lic=el('a'),source=el('a');
  button.type=download.type='button';button.setAttribute('aria-expanded','false');panel.hidden=true;status.setAttribute('aria-live','polite');
  lic.href=recording.license;source.href=recording.source;for(const link of [lic,source]){link.target='_blank';link.rel='noopener noreferrer'}
  credit.append(doc.createTextNode(recording.credit+' · '),lic,doc.createTextNode(' · '),source);
  panel.append(notice,download,status,credit);card.append(button,panel);panels.push({button,notice,lic,source});
  button.onclick=async()=>{
   if(active?.panel===panel){stop();return}stop();const audio=el('audio','deen-dua-audio');audio.controls=true;audio.preload='none';audio.setAttribute('aria-label',card.querySelector('h3')?.textContent||labels()[0]);
   status.textContent='';notice.textContent=labels()[2];download.textContent=offline()[0];download.disabled=true;
   const record={audio,panel,button,card,recording,download,notice,objectUrl:null,controller:null,saved:false};active=record;
   audio.addEventListener('error',()=>{if(active===record)status.textContent=labels()[3]});
   panel.prepend(audio);panel.hidden=false;button.setAttribute('aria-expanded','true');button.textContent=labels()[1];
   const blob=await savedDuaAudio(ref);if(active===record)setSource(record,blob);
  };
  download.onclick=async()=>{
   const record=active;if(!record||record.panel!==panel||download.disabled)return;
   download.disabled=true;const controller=new AbortController();record.controller=controller;
   const timer=setTimeout(()=>controller.abort(),25000);
   try{
    if(record.saved){await removeDuaAudio(ref);if(active!==record)return;setSource(record,null);status.textContent=offline()[5]}
    else{status.textContent=offline()[3];const blob=await downloadDuaAudio(ref,{signal:controller.signal});if(active!==record)return;setSource(record,blob);status.textContent=offline()[4]}
   }catch{if(active===record)status.textContent=offline()[6]}
   finally{clearTimeout(timer);if(active===record){record.controller=null;download.disabled=false}}
  };
 }
 function translate(){stop();const t=labels();for(const {button,notice,lic,source} of panels){button.textContent=t[0];notice.textContent=t[2];lic.textContent=t[4];source.textContent=t[5]}}
 new MutationObserver(translate).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 new MutationObserver(()=>{if(section.hidden||active?.card.hidden)stop()}).observe(section,{subtree:true,attributes:true,attributeFilter:['hidden']});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop()});
 doc.addEventListener('play',e=>{if(active&&e.target!==active.audio)stop()},true);
 doc.addEventListener('click',e=>{if(active&&e.target.closest?.('#adhan-play,#adhan-test-sound,#self-play,#practice-start,#tilawa-try,[data-tab="self-training"],[data-go="self-training"]'))stop()},true);
 translate();return {stop};
}
