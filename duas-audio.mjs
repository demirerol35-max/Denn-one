// Fixed, reviewed text-to-recording mapping; do not infer IDs for other duas.
// The publisher permits streaming and redistribution under CC BY 4.0.
const credit='Recitation by Muhammad Jumah for OpenDua.',license='https://opendua.org/licence/audio';
const recording=(file,slug,arabic)=>Object.freeze({url:'https://audio.opendua.org/hisn/v0.0.3/'+file+'.mp3',source:'https://opendua.org/dua/'+slug,credit,license,arabic});
export const DUA_RECORDINGS=Object.freeze({
 'bukhari:6325-wake':recording('OD-001','when-you-wake-up-1','الْحَمْدُ للَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا، وَإِلَيْهِ النُّشُورُ'),
 'muslim:2708a-stay':recording('OD-216','a-layover-stopping-along-the-way-on-the-journey','أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ'),
 '2:201':recording('OD-235','between-the-yemenite-corner-and-the-black-stone','﴿رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ﴾')
});
export function duaRecording(ref){return Object.hasOwn(DUA_RECORDINGS,ref)?DUA_RECORDINGS[ref]:null}
// Ignore only vowel marks, tatweel, whitespace and punctuation. Preserve word order.
export function normalizeRecordingText(text){return String(text??'').normalize('NFC').replace(/[\p{M}\p{P}\s\u0640]/gu,'')}
export function matchedRecording(ref,arabic){
 const item=duaRecording(ref);return item&&normalizeRecordingText(arabic)===normalizeRecordingText(item.arabic)?item:null;
}
const words={
 fr:['Écouter l’invocation','Fermer l’audio','Lecture en ligne : connexion au fournisseur OpenDua.','Audio indisponible. Réessayez en ligne.','Licence CC BY 4.0','Enregistrement source'],
 en:['Listen to supplication','Close audio','Online playback connects to OpenDua.','Audio unavailable. Try again online.','CC BY 4.0 licence','Source recording'],
 tr:['Duayı dinle','Sesi kapat','Çevrimiçi dinleme OpenDua’ya bağlanır.','Ses kullanılamıyor. Çevrimiçi tekrar deneyin.','CC BY 4.0 lisansı','Kaynak kayıt'],
 de:['Bittgebet anhören','Audio schließen','Online-Wiedergabe verbindet sich mit OpenDua.','Audio nicht verfügbar. Online erneut versuchen.','CC BY 4.0 Lizenz','Originalaufnahme'],
 ar:['استمع إلى الدعاء','إغلاق الصوت','التشغيل عبر الإنترنت يتصل بمزود OpenDua.','الصوت غير متاح. حاول مجددًا عبر الإنترنت.','ترخيص CC BY 4.0','التسجيل الأصلي']
};
export function mountDuaAudio(section){
 const doc=section.ownerDocument;let active=null;const panels=[];
 const el=(tag,cls)=>{const node=doc.createElement(tag);if(cls)node.className=cls;return node};
 const labels=()=>words[doc.documentElement.lang.split('-')[0]]||words.fr;
 function stop(){if(!active)return;const {audio,panel,button}=active;active=null;audio.pause();audio.removeAttribute('src');audio.load();audio.remove();panel.hidden=true;button.setAttribute('aria-expanded','false');button.textContent=labels()[0]}
 for(const card of section.querySelectorAll('.deen-dua-entry')){
  const recording=matchedRecording(card.dataset.duaRef,card.querySelector('.arabic')?.textContent);if(!recording)continue;
  const button=el('button','outline deen-dua-listen'),panel=el('div','deen-dua-audio-panel'),notice=el('p','note'),status=el('p','note'),credit=el('small','deen-dua-audio-credit'),lic=el('a'),source=el('a');
  button.type='button';button.setAttribute('aria-expanded','false');panel.hidden=true;status.setAttribute('aria-live','polite');
  lic.href=recording.license;source.href=recording.source;for(const link of [lic,source]){link.target='_blank';link.rel='noopener noreferrer'}
  credit.append(doc.createTextNode(recording.credit+' · '),lic,doc.createTextNode(' · '),source);
  panel.append(notice,status,credit);card.append(button,panel);panels.push({button,notice,lic,source});
  button.onclick=()=>{
   if(active?.panel===panel){stop();return}stop();const audio=el('audio','deen-dua-audio');audio.controls=true;audio.preload='none';audio.setAttribute('aria-label',card.querySelector('h3')?.textContent||labels()[0]);
   // Only assign the network URL after the explicit user action; no autoplay.
   status.textContent='';audio.addEventListener('error',()=>{if(active?.audio===audio)status.textContent=labels()[3]});
   active={audio,panel,button,card};panel.prepend(audio);panel.hidden=false;button.setAttribute('aria-expanded','true');button.textContent=labels()[1];audio.src=recording.url;
  };
 }
 function translate(){stop();const t=labels();for(const {button,notice,lic,source} of panels){button.textContent=t[0];notice.textContent=t[2];lic.textContent=t[4];source.textContent=t[5]}}
 new MutationObserver(translate).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 new MutationObserver(()=>{if(section.hidden||active?.card.hidden)stop()}).observe(section,{subtree:true,attributes:true,attributeFilter:['hidden']});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop()});
 // Existing Quran capture-phase listener pauses Quran playback on HTML media play.
 // Also stop this clip if any other media element starts.
 doc.addEventListener('play',e=>{if(active&&e.target!==active.audio)stop()},true);
 doc.addEventListener('click',e=>{if(active&&e.target.closest?.('#adhan-play,#adhan-test-sound,#self-play,#practice-start,#tilawa-try,[data-tab="self-training"],[data-go="self-training"]'))stop()},true);
 translate();return {stop};
}
