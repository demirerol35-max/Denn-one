(()=>{
const home=document.getElementById('home'),anchor=document.getElementById('app-theme');if(!home||!anchor)return;
const key='deen-home-background-v1';
const modes=['theme','geometry','photo','emerald','arches','stars','ivory','ruby','horizon','crescent'];
const themes=['system','light','dark','royal','red'];
const words={
 fr:['Galerie de thèmes','Fond de l’accueil','Selon mon appareil','Clair','Sombre','Royal','Rouge et or','Fond du thème','Motif géométrique','Photo personnelle','Émeraude','Arches dorées','Nuit étoilée','Ivoire','Rubis','Horizon','Croissant de lune','Enregistrer le fond','Annuler','Supprimer la photo','Impossible de charger ou sauvegarder la photo','Fond enregistré','Aperçu','Les thèmes modifient l’apparence de l’application ; les fonds concernent uniquement l’accueil. Les photos restent sur cet appareil.','Réinitialiser le fond'],
 en:['Theme gallery','Home background','Follow device','Light','Dark','Royal','Red and gold','Theme background','Geometric pattern','Personal photo','Emerald','Golden arches','Starry night','Ivory','Ruby','Horizon','Crescent moon','Save background','Cancel','Remove photo','Unable to load or save photo','Background saved','Preview','Themes change the app appearance; backgrounds apply only to Home. Photos stay on this device.','Reset background'],
 tr:['Tema galerisi','Ana sayfa arka planı','Cihazı izle','Açık','Koyu','Royal','Kırmızı ve altın','Tema arka planı','Geometrik desen','Kişisel fotoğraf','Zümrüt','Altın kemerler','Yıldızlı gece','Fildişi','Yakut','Ufuk','Hilal','Arka planı kaydet','İptal','Fotoğrafı sil','Fotoğraf yüklenemedi veya kaydedilemedi','Arka plan kaydedildi','Önizleme','Temalar uygulama görünümünü, arka planlar yalnız ana sayfayı değiştirir. Fotoğraflar cihazda kalır.','Arka planı sıfırla'],
 de:['Designgalerie','Startseitenhintergrund','Geräteeinstellung','Hell','Dunkel','Royal','Rot und Gold','Designhintergrund','Geometrisches Muster','Eigenes Foto','Smaragd','Goldene Bögen','Sternennacht','Elfenbein','Rubin','Horizont','Mondsichel','Hintergrund speichern','Abbrechen','Foto entfernen','Foto konnte nicht geladen oder gespeichert werden','Hintergrund gespeichert','Vorschau','Designs ändern die App-Optik; Hintergründe gelten nur für die Startseite. Fotos bleiben auf diesem Gerät.','Hintergrund zurücksetzen'],
 ar:['معرض السمات','خلفية الرئيسية','حسب الجهاز','فاتح','داكن','ملكي','أحمر وذهبي','خلفية السمة','نمط هندسي','صورة شخصية','زمردي','أقواس ذهبية','ليلة مرصعة بالنجوم','عاجي','ياقوتي','أفق','هلال','حفظ الخلفية','إلغاء','حذف الصورة','تعذر تحميل الصورة أو حفظها','تم حفظ الخلفية','معاينة','تغير السمات مظهر التطبيق، وتخص الخلفيات الصفحة الرئيسية فقط. تبقى الصور على هذا الجهاز.','إعادة ضبط الخلفية']
};
const lang=()=>words[document.documentElement.lang.split('-')[0]]||words.fr;
const motionWords={
 fr:['Animer le fond','Animation lente et facultative. Le réglage de réduction des animations de votre appareil est respecté.'],
 en:['Animate background','Optional slow animation. Your device’s reduced-motion preference is respected.'],
 tr:['Arka planı hareketlendir','İsteğe bağlı yavaş animasyon. Cihazınızın hareketi azaltma ayarına uyulur.'],
 de:['Hintergrund animieren','Optionale langsame Animation. Die Einstellung für reduzierte Bewegung wird berücksichtigt.'],
 ar:['تحريك الخلفية','حركة بطيئة اختيارية تحترم إعداد تقليل الحركة في جهازك.']
};
const canAnimate=mode=>modes.includes(mode)&&mode!=='theme'&&mode!=='photo';
const safePhoto=value=>typeof value==='string'&&value.length<=4000000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)?value:'';
function normalize(x){const mode=modes.includes(x?.mode)?x.mode:'theme',photo=safePhoto(x?.photo);return {mode:mode==='photo'&&!photo?'theme':mode,photo,...(canAnimate(mode)&&x?.animated===true?{animated:true}:{})}}
let saved=normalize(null);
try{saved=normalize(JSON.parse(localStorage.getItem(key)||'null'))}catch{}
let draft={...saved},generation=0;
const panel=document.createElement('details');panel.id='deen-background-gallery';panel.className='card';anchor.insertAdjacentElement('afterend',panel);
const patterns={
 geometry:['repeating-conic-gradient(from 45deg,#b99b5020 0deg 90deg,transparent 90deg 180deg)','42px 42px'],
 emerald:['radial-gradient(ellipse at 85% 12%,#b99b502e,transparent 58%),linear-gradient(145deg,#17584944,#082d2922)','cover'],
 arches:['radial-gradient(ellipse at 50% 100%,transparent 49%,#b99b5033 50%,#b99b5033 52%,transparent 53%)','82px 100px'],
 stars:['radial-gradient(circle,#b99b5077 1px,transparent 1.8px),radial-gradient(circle,#b99b5038 1px,transparent 1.8px)','37px 43px,61px 67px'],
 ivory:['linear-gradient(135deg,#d9ba7638,transparent 60%),repeating-linear-gradient(45deg,#b99b5012 0 1px,transparent 1px 14px)','cover'],
 ruby:['radial-gradient(ellipse at 85% 5%,#8c30483b,transparent 66%),linear-gradient(160deg,#8c30481a,transparent)','cover'],
 horizon:['radial-gradient(ellipse at 50% 115%,#b99b5040,transparent 66%),repeating-linear-gradient(170deg,transparent 0 24px,#b99b5015 25px 26px,transparent 27px 43px)','cover'],
 crescent:['radial-gradient(circle at 75% 22%,transparent 0 24px,#b99b5040 25px 29px,transparent 30px),radial-gradient(circle at 75% 22%,transparent 0 38px,#b99b5020 39px 40px,transparent 41px)','cover']
};
const themeSamples={system:['#f7f8f3','#19312b','#b99b50'],light:['#f7f8f3','#ffffff','#174437'],dark:['#0d1e1b','#19312b','#b99b50'],royal:['#082d29','#12483b','#f2d89a'],red:['#381321','#602331','#ffd886']};
function paint(el,s){
 const p=patterns[s.mode];
 el.style.backgroundImage=p?p[0]:s.mode==='photo'&&safePhoto(s.photo)?'linear-gradient(#0005,#0005),url("'+s.photo+'")':'';
 el.style.backgroundSize=p?p[1]:'cover';el.style.backgroundPosition='center';el.style.borderRadius='16px';
 el.dataset.backgroundMotion=String(canAnimate(s.mode)&&s.animated===true);
}
function apply(){paint(home,saved);home.dataset.backgroundMode=saved.mode;}
function syncVisibility(){document.documentElement.dataset.deenBackgroundHidden=String(document.hidden)}
syncVisibility();document.addEventListener('visibilitychange',syncVisibility);
function make(tag,cls){const node=document.createElement(tag);if(cls)node.className=cls;return node}
function button(label,cls='outline'){const b=make('button',cls);b.type='button';b.textContent=label;return b}
function render(){
 const w=lang();panel.replaceChildren();
 const heading=make('summary');heading.textContent=w[0];panel.append(heading);
 const note=make('p','note');note.textContent=w[23];panel.append(note);
 const themeGrid=make('div','deen-theme-grid');themeGrid.setAttribute('role','group');themeGrid.setAttribute('aria-label',w[0]);panel.append(themeGrid);
 function paintThemes(){for(const b of themeGrid.querySelectorAll('button'))b.setAttribute('aria-pressed',String(anchor.value===b.dataset.themeChoice))}
 for(const [i,t] of themes.entries()){
  const b=button('','outline deen-theme-tile');b.dataset.themeChoice=t;
  const sample=make('span','deen-theme-sample'),accent=make('span','deen-theme-accent'),label=make('span');const [bg,card,fg]=themeSamples[t];
  sample.style.background=t==='system'?'linear-gradient(110deg,'+bg+' 50%,'+card+' 50%)':bg;accent.style.background=card;accent.style.borderColor=fg;accent.style.color=fg;accent.textContent='Noor Al-Imene';sample.append(accent);label.textContent=w[2+i];b.append(sample,label);
  b.onclick=()=>{const previous=anchor.value;try{anchor.value=t;if(typeof anchor.onchange==='function')anchor.onchange.call(anchor);else anchor.dispatchEvent(new Event('change',{bubbles:true}));paintThemes();paintPreview();}catch{anchor.value=previous;status.textContent=w[20]}};
  themeGrid.append(b);
 }
 const title=make('h4');title.textContent=w[1];panel.append(title);
 const preview=make('div','deen-background-preview');preview.setAttribute('aria-label',w[22]);const previewCard=make('span');previewCard.textContent='Noor Al-Imene';preview.append(previewCard);panel.append(preview);
 const grid=make('div','deen-theme-grid');grid.setAttribute('role','group');grid.setAttribute('aria-label',w[1]);panel.append(grid);
 const order=['theme','geometry','photo','emerald','arches','stars','ivory','ruby','horizon','crescent'];
 const file=make('input');file.id='deen-background-photo';file.type='file';file.accept='image/jpeg,image/png,image/webp';file.setAttribute('aria-label',w[9]);
 const status=make('p','note');status.setAttribute('role','status');
 const mw=motionWords[document.documentElement.lang.split('-')[0]]||motionWords.fr;
 const motion=make('input');motion.type='checkbox';motion.id='deen-background-motion';
 const motionLabel=make('label','deen-background-motion-label');motionLabel.htmlFor=motion.id;motionLabel.append(motion,document.createTextNode(mw[0]));
 const motionNote=make('p','note');motionNote.id='deen-background-motion-note';motionNote.textContent=mw[1];motion.setAttribute('aria-describedby',motionNote.id);
 motion.onchange=()=>{draft.animated=canAnimate(draft.mode)&&motion.checked;paintPreview()};
 function paintPreview(){
  const p=themeSamples[anchor.value]||themeSamples.system;preview.style.backgroundColor=p[0];previewCard.style.background=p[1];previewCard.style.color=p[2];paint(preview,draft);
  for(const b of grid.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.backgroundChoice===draft.mode));
  file.hidden=draft.mode!=='photo';motion.disabled=!canAnimate(draft.mode);motion.checked=!motion.disabled&&draft.animated===true;
 }
 order.forEach((mode,i)=>{
  const b=button('','outline deen-theme-tile');b.dataset.backgroundChoice=mode;const sample=make('span','deen-background-sample'),label=make('span');
  sample.style.backgroundColor=({emerald:'#175849',arches:'#174437',stars:'#29313e',ivory:'#e7e0ce',ruby:'#792a40',horizon:'#174437',crescent:'#29313e',geometry:'#174437'})[mode]||'#e4e9e3';paint(sample,{mode,photo:draft.photo});if(mode==='photo'&&!draft.photo)sample.textContent='＋';label.textContent=w[7+i];b.append(sample,label);
  b.onclick=()=>{generation++;draft.mode=mode;if(!canAnimate(mode))delete draft.animated;status.textContent='';paintPreview();if(mode==='photo'&&!draft.photo)file.focus()};
  grid.append(b);
 });
 panel.append(file,motionLabel,motionNote,status);
 file.onchange=async()=>{
  const f=file.files?.[0];if(!f)return;const ticket=++generation;let url;
  try{
   if(f.size>20*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error();
   url=URL.createObjectURL(f);const img=new Image();img.src=url;await img.decode();
   if(!img.width||!img.height||img.width*img.height>50000000)throw Error();
   const ratio=Math.min(1,1080/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));const ctx=canvas.getContext('2d');if(!ctx)throw Error();ctx.drawImage(img,0,0,canvas.width,canvas.height);const photo=safePhoto(canvas.toDataURL('image/jpeg',.75));if(!photo)throw Error();
   if(ticket!==generation)return;draft={mode:'photo',photo};render();
  }catch{if(ticket===generation)status.textContent=w[20]}finally{if(url)URL.revokeObjectURL(url)}
 };
 const actions=make('div','deen-background-actions'),save=button(w[17],'btn'),cancel=button(w[18]),remove=button(w[19]),reset=button(w[24]);
 save.id='deen-background-save';cancel.id='deen-background-cancel';reset.id='deen-background-reset';
 save.onclick=()=>{try{if(draft.mode==='photo'&&!safePhoto(draft.photo))throw Error();const next=normalize(draft);localStorage.setItem(key,JSON.stringify(next));saved=next;apply();status.textContent=w[21]}catch{status.textContent=w[20]}};
 cancel.onclick=()=>{generation++;draft={...saved};render()};
 remove.onclick=()=>{generation++;draft={mode:'theme',photo:''};render()};
 reset.onclick=()=>{generation++;draft={mode:'theme',photo:draft.photo};render()};
 actions.append(save,cancel,remove,reset);panel.append(actions);paintThemes();paintPreview();
}
apply();render();
anchor.addEventListener('change',()=>queueMicrotask(render));
new MutationObserver(()=>{generation++;render()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang','theme','data-theme','data-palette']});
})();
