/* Deen One — optional on-device profile, not a server account. */
(()=>{
 const root=document.getElementById('deen-welcome');if(!root)return;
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
 const friday=document.createElement('p');friday.className='note';friday.hidden=true;wish.before(friday);
 let timezone;
 window.addEventListener('deen-prayer-timings',e=>{timezone=e.detail?.timezone;render()});
 function getName(){if(!authenticated)return '';try{return JSON.parse(localStorage.getItem(key)||'{}').name||'';}catch(_){return '';}}
 function render(){const name=getName();heading.textContent=name?'Salam Aleykoum '+name+' !':'Salam Aleykoum !';
  const day=Math.floor(Date.now()/86400000);wish.textContent=wishes[day%wishes.length];
  if(dailyModule){try{const daily=dailyModule.homeDaily({language:document.documentElement.lang.split('-')[0],timezone,authenticated,name});heading.textContent=daily.greeting+' !';wish.textContent=daily.message;friday.textContent=daily.fridayGreeting;friday.hidden=!daily.isFriday;root.dir=daily.direction;root.dataset.friday=String(daily.isFriday)}catch{}}
  edit.textContent=name?'Modifier mon prénom':'Ajouter mon prénom';edit.hidden=!authenticated;panel.hidden=!authenticated||!!name;input.value=name;notice.textContent=authenticated?'Personnalisation de ton compte connecté.':'Connecte-toi pour afficher et modifier ton prénom.';
 }
 edit.addEventListener('click',()=>{panel.hidden=!panel.hidden;if(!panel.hidden)input.focus();});
 save.addEventListener('click',()=>{const name=input.value.trim().replace(/\s+/g,' ').slice(0,40);
  if(!name){notice.textContent='Indique un prénom.';return;}
  try{localStorage.setItem(key,JSON.stringify({name}));notice.textContent='Prénom enregistré sur cet appareil.';render();if(window.deenCloud?.saveName)window.deenCloud.saveName(name).catch(()=>{});}
  catch(_){notice.textContent='Impossible d’enregistrer sur cet appareil.';}
 });
 window.addEventListener('deen-auth-state',e=>{authenticated=!!e.detail?.user;render()});
 window.addEventListener('deen-profile-updated',render);
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 setInterval(()=>{if(!panel.contains(document.activeElement))render()},60000);
 render();
})();
