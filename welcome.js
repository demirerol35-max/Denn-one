/* Deen One — optional on-device profile, not a server account. */
(()=>{
 const root=document.getElementById('deen-welcome');if(!root)return;
 const festiveStyle=document.createElement('style');
 festiveStyle.textContent=`
 #deen-welcome[data-friday="true"],#deen-welcome[data-occasion="ramadan"],#deen-welcome[data-occasion="eid-fitr"],#deen-welcome[data-occasion="eid-adha"]{outline:1px solid #b99850;outline-offset:-1px}
 #deen-welcome .deen-festive-label{font-weight:600;letter-spacing:.025em;border-inline-start:3px solid #b99850;padding-inline-start:.65rem}
 #deen-welcome[data-occasion="ramadan"] .deen-occasion:not([hidden])::before{content:"☾ ";color:#b99850}
 #deen-welcome[data-occasion="eid-fitr"] .deen-occasion:not([hidden])::before,#deen-welcome[data-occasion="eid-adha"] .deen-occasion:not([hidden])::before{content:"✦ ";color:#b99850}
 `;
 document.head.append(festiveStyle);
 const heading=root.querySelector('#deen-welcome-title');
 const wish=root.querySelector('#deen-welcome-wish');
 const input=document.getElementById('deen-profile-name');
 const save=document.getElementById('deen-profile-save');
 const edit=document.getElementById('deen-profile-edit');
 const panel=document.getElementById('deen-profile-panel');
 const notice=document.getElementById('deen-profile-notice');
 const key='deen-one-local-profile-v1';
 const wishes=['Qu’Allah facilite ta journée 🤲','Que cette journée t’apporte paix et sérénité 🌿','Qu’Allah bénisse tes efforts aujourd’hui 🤲','Une nouvelle journée pour apprendre et faire le bien ✨','Que la paix accompagne tes pas aujourd’hui 🌙'];
 let authenticated=false;
 let dailyModule=null;
 import('./home-daily.mjs').then(module=>{dailyModule=module;render()}).catch(()=>{});
 const friday=document.createElement('p');friday.className='note deen-festive-label';friday.hidden=true;wish.before(friday);
 const fridayDetails=document.createElement('div');fridayDetails.className='deen-friday-details';fridayDetails.hidden=true;(document.getElementById('deen-occasion')||root).append(fridayDetails);
 const fridayWords={
 fr:['Lire la sourate Al-Kahf (18)','Prends un moment pour les salawat.','Pense à la prière du vendredi et vérifie l’horaire auprès de ta mosquée.','Qu’Allah accepte nos prières et nous accorde Sa miséricorde.'],
 en:['Read Surah Al-Kahf (18)','Take a moment for salawat.','Remember Friday prayer and check the time with your mosque.','May Allah accept our prayers and grant us His mercy.'],
 tr:['Kehf suresini oku (18)','Salavat getirmek için zaman ayır.','Cuma namazını hatırla ve saatini caminden öğren.','Allah dualarımızı kabul etsin ve bize merhamet etsin.'],
 de:['Lies Sure Al-Kahf (18)','Nimm dir Zeit für Salawat.','Denke an das Freitagsgebet und erkundige dich bei deiner Moschee nach der Uhrzeit.','Möge Allah unsere Gebete annehmen und uns Barmherzigkeit schenken.'],
 ar:['اقرأ سورة الكهف (١٨)','خصص وقتاً للصلاة على النبي.','تذكر صلاة الجمعة وتحقق من موعدها لدى مسجدك.','اللهم تقبل دعاءنا وارحمنا.']};
 let fridayRenderKey=null;
 function renderFridayDetails(isFriday){
  const lang=document.documentElement.lang.split('-')[0];
  const words=Object.hasOwn(fridayWords,lang)?fridayWords[lang]:fridayWords.fr;
  fridayDetails.hidden=!isFriday;
  const renderKey=lang+':'+isFriday;
  if(fridayRenderKey===renderKey)return;
  fridayRenderKey=renderKey;
  const expanded=fridayDetails.querySelector('details')?.open||false;
  fridayDetails.replaceChildren();
  if(!isFriday)return;
  const kahf=document.createElement('button');kahf.type='button';kahf.className='outline';kahf.textContent=words[0];kahf.addEventListener('click',()=>window.dispatchEvent(new Event('deen-open-al-kahf')));fridayDetails.append(kahf);
  const details=document.createElement('details'),summary=document.createElement('summary');
  summary.textContent=({fr:'Invocations et rappels',en:'Supplications and reminders',tr:'Dualar ve hatırlatmalar',de:'Bittgebete und Erinnerungen',ar:'أدعية وتذكيرات'})[lang]||'Supplications and reminders';
  details.append(summary);details.open=expanded;fridayDetails.append(details);
  for(const word of words.slice(1)){
   const p=document.createElement('p');p.className='note';p.textContent=word;details.append(p);
  }
  const salawat=document.createElement('p');salawat.lang='ar';salawat.dir='rtl';salawat.textContent='اللهم صل وسلم على نبينا محمد';details.append(salawat);
 }

 const dates=document.createElement('p');dates.className='note';heading.before(dates);dates.hidden=!!document.getElementById('makkah-digital');
 const occasion=document.createElement('p');occasion.className='note deen-festive-label deen-occasion';occasion.hidden=true;wish.before(occasion);
 const months={
 fr:['Muharram','Safar','Rabi al-awwal','Rabi al-thani','Jumada al-awwal','Jumada al-thani','Rajab','Chaabane','Ramadan','Chawwal','Dhou al-qi’da','Dhou al-hijja'],
 en:['Muharram','Safar','Rabi I','Rabi II','Jumada I','Jumada II','Rajab','Sha’ban','Ramadan','Shawwal','Dhu al-Qi’dah','Dhu al-Hijjah'],
 tr:['Muharrem','Safer','Rebiülevvel','Rebiülahir','Cemaziyelevvel','Cemaziyelahir','Recep','Şaban','Ramazan','Şevval','Zilkade','Zilhicce'],
 de:['Muharram','Safar','Rabi I','Rabi II','Dschumada I','Dschumada II','Radschab','Schaaban','Ramadan','Schawwal','Dhu al-Qa’da','Dhu al-Hiddscha'],
 ar:['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة']};
 const occasions={fr:['Ramadan Moubarak','Aïd al-Fitr Moubarak','Aïd al-Adha Moubarak'],en:['Ramadan Mubarak','Eid al-Fitr Mubarak','Eid al-Adha Mubarak'],tr:['Ramazanınız mübarek olsun','Ramazan Bayramınız kutlu olsun','Kurban Bayramınız kutlu olsun'],de:['Gesegneter Ramadan','Gesegnetes Fastenbrechenfest','Gesegnetes Opferfest'],ar:['رمضان مبارك','عيد الفطر مبارك','عيد الأضحى مبارك']};
 function renderDates(){
  const raw=document.documentElement.lang.split('-')[0],lang=Object.hasOwn(months,raw)?raw:'fr';
  const now=new Date(),configured=window.deenConfiguredCalendar?.(now),zone=configured?.timezone;
  const opts={timeZone:zone,calendar:'gregory'};
  const h=configured?.hijri;
  const valid=h&&Number.isInteger(h.year)&&h.year>0&&Number.isInteger(h.month)&&h.month>=1&&h.month<=12&&Number.isInteger(h.day)&&h.day>=1&&h.day<=30;
  dates.textContent=new Intl.DateTimeFormat(lang,{...opts,hour:'2-digit',minute:'2-digit'}).format(now)+' · '+new Intl.DateTimeFormat(lang,{...opts,dateStyle:'full'}).format(now)+(valid?' · '+new Intl.NumberFormat(lang,{useGrouping:false}).format(h.day)+' '+months[lang][h.month-1]+' '+new Intl.NumberFormat(lang,{useGrouping:false}).format(h.year):'');
  const index=valid?(h.month===9?0:h.month===10&&h.day===1?1:h.month===12&&h.day===10?2:-1):-1;
  occasion.hidden=index<0||!!document.getElementById('deen-occasion');occasion.textContent=index<0?'':occasions[lang][index];root.dataset.occasion=index<0?'': ['ramadan','eid-fitr','eid-adha'][index];
 }
 window.addEventListener('deen-hijri-offset-changed',render);
 window.addEventListener('deen-local-day-changed',render);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
 setInterval(()=>{if(!document.hidden)renderDates()},15000);
 // Greetings and celebrations share the local clock and configured calendar.
 // A manually selected prayer city does not change the user's local Friday.
 function getName(){if(!authenticated)return '';try{return JSON.parse(localStorage.getItem(key)||'{}').name||'';}catch(_){return '';}}
 function render(){renderDates();const name=getName();
  const lang=document.documentElement.lang.split('-')[0];
  const ui=({fr:['Bienvenue','Modifier mon prénom','Ajouter mon prénom','Personnalisation de ton compte connecté.','Connecte-toi pour personnaliser ton accueil.'],en:['Welcome','Edit my first name','Add my first name','Customize your signed-in account.','Sign in to personalize your home.'],tr:['Hoş geldiniz','Adımı düzenle','Adımı ekle','Hesabını kişiselleştir.','Ana sayfanı kişiselleştirmek için giriş yap.'],de:['Willkommen','Vornamen ändern','Vornamen hinzufügen','Dein angemeldetes Konto personalisieren.','Melde dich zur Personalisierung an.'],ar:['مرحباً','تعديل اسمي','إضافة اسمي','تخصيص حسابك المتصل.','سجل الدخول لتخصيص الصفحة الرئيسية.']})[lang]||['Bienvenue','Modifier mon prénom','Ajouter mon prénom','Personnalisation de ton compte connecté.','Connecte-toi pour personnaliser ton accueil.'];
  heading.textContent=authenticated?(({fr:'As-salam alaykoum',tr:'Selamün aleyküm',ar:'السلام عليكم',en:'Assalamu alaikum',de:'Assalamu alaikum'})[lang]||'As-salam alaykoum')+(name?' '+name:'')+' !':ui[0];
  const day=Math.floor(Date.now()/86400000);wish.textContent=wishes[day%wishes.length];
  if(dailyModule){try{const daily=dailyModule.homeDaily({language:document.documentElement.lang.split('-')[0],authenticated,name});heading.textContent=authenticated?daily.greeting+' !':ui[0];wish.textContent=daily.message;friday.textContent=daily.fridayGreeting;friday.hidden=!daily.isFriday||!!document.getElementById('deen-occasion');renderFridayDetails(daily.isFriday);root.dir=daily.direction;root.dataset.friday=String(daily.isFriday)}catch{}}
  if(!edit||!panel||!input||!notice)return;
  edit.textContent=name?ui[1]:ui[2];edit.hidden=!authenticated;panel.hidden=!authenticated||!!name;input.value=name;notice.textContent=authenticated?ui[3]:ui[4];
 }
 edit?.addEventListener('click',()=>{panel.hidden=!panel.hidden;if(!panel.hidden)input.focus();});
 save?.addEventListener('click',()=>{if(!authenticated)return;const name=input.value.trim().replace(/\s+/g,' ').slice(0,40);
  if(!name){notice.textContent='Indique un prénom.';return;}
  try{localStorage.setItem(key,JSON.stringify({name}));notice.textContent='Prénom enregistré sur cet appareil.';render();if(window.deenCloud?.saveName)window.deenCloud.saveName(name).catch(()=>{});}
  catch(_){notice.textContent='Impossible d’enregistrer sur cet appareil.';}
 });
 window.addEventListener('deen-auth-state',e=>{authenticated=!!e.detail?.user;render()});
 window.addEventListener('deen-profile-updated',render);
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 setInterval(()=>{if(!document.hidden&&!panel?.contains(document.activeElement))render()},60000);
 render();
})();
