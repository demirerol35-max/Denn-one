// Use the owner's approved artwork when the full-resolution local asset exists.
// Keep the original opening screen if the asset is missing or fails to decode.
// Do not change the existing session, Skip or automatic dismissal behavior.
(function(){
 const overlay=document.getElementById('deen-opening');
 // Only release the temporary native immersive opening; never request it from the web.
 let notified=false;
 function notifyOpeningFinished(){
  if(notified)return;notified=true;
  try{window.DeenOneAndroid?.postMessage(JSON.stringify({type:'openingFinished'}));}catch{}
 }
 if(!overlay||document.documentElement.classList.contains('deen-opening-seen')||overlay.classList.contains('deen-opening-done')){notifyOpeningFinished();return;}
 // Wait until the existing fade-out has removed the overlay, avoiding a resize mid-fade.
 const removal=new MutationObserver(()=>{if(!overlay.isConnected){removal.disconnect();notifyOpeningFinished();}});
 if(overlay.parentNode)removal.observe(overlay.parentNode,{childList:true});

 // A saved in-app language takes precedence over the browser's locale.
 // Keep the original localized fallback when no supported preference exists.
 let lang;try{lang=localStorage.getItem('deen-app-language');}catch{}
 const copy={
  fr:['« Lis, au nom de ton Seigneur qui a créé. »',"Sourate Al-'Alaq · 96:1",'Passer','Bienvenue sur Noor Al-Imene'],
  en:['“Read in the name of your Lord who created.”',"Surah Al-Alaq · 96:1",'Skip','Welcome to Noor Al-Imene'],
  tr:['“Yaratan Rabbinin adıyla oku!”','Alak Suresi · 96:1','Geç','Noor Al-Imene’ye hoş geldiniz'],
  de:['„Lies im Namen deines Herrn, Der erschaffen hat.“','Sure Al-Alaq · 96:1','Überspringen','Willkommen bei Noor Al-Imene'],
  ar:['« اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ »','سورة العلق · ٩٦:١','تخطي','مرحبًا بكم في نور الإيمان']
 };
 if(!Object.hasOwn(copy,lang)){
  const browserLang=((navigator.languages&&navigator.languages[0])||navigator.language||'fr').toLowerCase().split('-')[0];
  lang=Object.hasOwn(copy,browserLang)?browserLang:'en';
 }
 const [translation,reference,skipLabel,dialogLabel]=copy[lang];
 overlay.lang=lang;overlay.dir=lang==='ar'?'rtl':'ltr';overlay.setAttribute('aria-label',dialogLabel);
 const message=document.getElementById('deen-opening-translation'),ref=document.getElementById('deen-opening-reference'),skip=document.getElementById('deen-opening-skip');
 if(message){message.textContent=translation;message.lang=lang;message.dir=lang==='ar'?'rtl':'auto';}
 if(ref)ref.textContent=reference;
 if(skip)skip.textContent=skipLabel;
 const stage=document.createElement('div');stage.className='deen-opening-stage';
 const image=document.createElement('img');
 image.className='deen-opening-artwork';
 image.alt='Noor Al-Imene — نور الإيمان';
 image.decoding='async';
 image.fetchPriority='high';
 const current=()=>overlay.isConnected&&!overlay.classList.contains('deen-opening-done');
 image.addEventListener('load',()=>{
  if(!current()||image.naturalWidth<=0||image.naturalHeight<=0)return;
  // Reuse the localized text nodes; do not bake text into the approved image.
  const verse=document.createElement('div');verse.className='deen-opening-artwork-message';
  for(const id of ['deen-opening-hint','deen-opening-translation','deen-opening-reference']){
   const node=document.getElementById(id);if(node)verse.append(node);
  }
  stage.append(verse);
  const controls=overlay.querySelector('.deen-opening-inner');if(controls)stage.append(controls);
  overlay.classList.add('deen-opening-artwork-ready');
 },{once:true});
 image.addEventListener('error',()=>{stage.remove();if(current())overlay.classList.add('deen-opening-artwork-fallback');},{once:true});
 stage.append(image);overlay.prepend(stage);
 image.src='./noor-opening.webp';
})();
