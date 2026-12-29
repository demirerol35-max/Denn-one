// Group existing routes without duplicating their handlers or changing the approved Home.
export const MENU_GROUPS=Object.freeze([
  {
    "id": "essentials",
    "routes": [
      "home",
      "prayer",
      "qibla",
      "quran",
      "arabic",
      "prayer-learning"
    ],
    "labels": {
      "fr": "L’essentiel",
      "en": "Essentials",
      "tr": "Temel bölümler",
      "de": "Das Wichtigste",
      "ar": "الأساسيات"
    }
  },
  {
    "id": "study",
    "routes": [
      "self-training",
      "quiz",
      "verse-training"
    ],
    "labels": {
      "fr": "Récitation et mémorisation",
      "en": "Recitation and memorization",
      "tr": "Tilavet ve ezber",
      "de": "Rezitation und Auswendiglernen",
      "ar": "التلاوة والحفظ"
    }
  },
  {
    "id": "daily",
    "routes": [
      "duas",
      "allah-names",
      "qudsi",
      "dhikr",
      "tasbih",
      "dhikr-routines",
      "dhikr-reminders",
      "routine"
    ],
    "labels": {
      "fr": "Spiritualité au quotidien",
      "en": "Daily spirituality",
      "tr": "Günlük manevi yaşam",
      "de": "Spiritualität im Alltag",
      "ar": "العبادة اليومية"
    }
  },
  {
    "id": "discover",
    "routes": [
      "calendar",
      "events",
      "mosques",
      "solidarity",
      "community",
      "prophets"
    ],
    "labels": {
      "fr": "Calendrier et communauté",
      "en": "Calendar and community",
      "tr": "Takvim ve topluluk",
      "de": "Kalender und Gemeinschaft",
      "ar": "التقويم والمجتمع"
    }
  },
  {
    "id": "account",
    "routes": [
      "account",
      "settings"
    ],
    "labels": {
      "fr": "Mon espace",
      "en": "My space",
      "tr": "Kişisel alanım",
      "de": "Mein Bereich",
      "ar": "مساحتي الشخصية"
    }
  }
].map(group=>Object.freeze({...group,routes:Object.freeze(group.routes),labels:Object.freeze(group.labels)})));
export const MENU_LABELS=Object.freeze({"fr":["Menu","Apprendre l’arabe","Fermer"],"en":["Menu","Learn Arabic","Close"],"tr":["Menü","Arapça öğren","Kapat"],"de":["Menü","Arabisch lernen","Schließen"],"ar":["القائمة","تعلم العربية","إغلاق"]});
export const MENU_SHORTCUTS=Object.freeze([["prayer-schools","essentials","prayer-learning","#deen-prayer-schools",["Écoles de prière","Schools of prayer","Namaz mezhepleri","Gebetsschulen","مذاهب الصلاة"]],["prayer-quiz","study","prayer-learning","#deen-prayer-kids-quiz",["Quiz de prière","Prayer quiz","Namaz bilgi yarışması","Gebetsquiz","اختبار الصلاة"]],["news","discover","home","#deen-discover .discover-news",["Actualités islamiques","Islamic news","İslami haberler","Islamische Nachrichten","الأخبار الإسلامية"]],["live","discover","home","#deen-discover .discover-card[data-kind='live']",["La Mecque et Médine en direct","Makkah and Madinah live","Mekke ve Medine canlı","Mekka und Medina live","مكة والمدينة بث مباشر"]],["prayer-settings","account","prayer","#deen-prayer-settings",["Réglages des horaires et rappels","Prayer time and reminder settings","Namaz vakti ve hatırlatma ayarları","Gebetszeiten- und Erinnerungseinstellungen","إعدادات المواقيت والتذكيرات"]]].map(([id,group,route,target,labels])=>Object.freeze({id,group,route,target,labels:Object.freeze(labels)})));
export const PRAYER_ROUTE_LABELS=Object.freeze({fr:['Horaires de prière','Qibla'],en:['Prayer times','Qibla'],tr:['Namaz vakitleri','Kıble'],de:['Gebetszeiten','Qibla'],ar:['مواقيت الصلاة','القبلة']});
export const INDEPENDENT_LABELS=Object.freeze({"community":["Communauté","Community","Topluluk","Gemeinschaft","المجتمع"],"prayer-learning":["Apprendre la prière et les ablutions","Learn prayer and ablution","Namaz ve abdest öğren","Gebet und Gebetswaschung lernen","تعلم الصلاة والوضوء"],"prophets":["Histoires des prophètes — Adam et Nuh, que la paix soit sur eux","Prophet stories — Adam and Nuh, peace be upon them","Peygamber kıssaları — Âdem ve Nuh (aleyhimesselâm)","Prophetengeschichten — Adam und Nuh, Friede sei mit ihnen","قصص الأنبياء — آدم ونوح عليهما السلام"],"allah-names":["99 noms d’Allah","99 names of Allah","Allah’ın 99 ismi","99 Namen Allahs","أسماء الله الحسنى"],"qudsi":["Hadiths Qudsi","Qudsi hadiths","Kudsî hadisler","Qudsi-Hadithe","الأحاديث القدسية"],"tasbih":["Tasbih guidé","Guided tasbih","Rehberli tesbih","Geführter Tasbih","التسبيح الموجّه"],"dhikr-routines":["Routines de Dhikr","Dhikr routines","Zikir rutinleri","Dhikr-Routinen","روتين الأذكار"],"dhikr-reminders":["Rappels de Dhikr","Dhikr reminders","Zikir hatırlatıcıları","Dhikr-Erinnerungen","تذكيرات الأذكار"]});
export function menuRouteGroups(){return MENU_GROUPS.flatMap(g=>g.routes)}
export function mountMenuLayout(doc){
 const drawer=doc.getElementById('deen-main-tabs'),bottom=doc.getElementById('deen-bottom-nav');
 if(!drawer||!bottom||drawer.dataset.groupedMenu==='true')return;
 const originals=Array.from(drawer.querySelectorAll('[data-tab]'));
 const routes=new Map(originals.map(node=>[node.dataset.tab,node]));
 if(menuRouteGroups().some(route=>!routes.has(route))||routes.size!==menuRouteGroups().length)return;
 drawer.dataset.groupedMenu='true';
 const closeDrawer=doc.getElementById('deen-drawer-close');
 const lang=()=>doc.documentElement.lang.split('-')[0];
 const words=()=>MENU_LABELS[lang()]||MENU_LABELS.fr;
 const prayerWords=()=>PRAYER_ROUTE_LABELS[lang()]||PRAYER_ROUTE_LABELS.fr;
 const independentLabel=route=>INDEPENDENT_LABELS[route]?.[({fr:0,en:1,tr:2,de:3,ar:4})[lang()]??0];
 const extraLabels={
  account:['Mon compte','My account','Hesabım','Mein Konto','حسابي'],
  mosques:['Mosquées proches','Nearby mosques','Yakındaki camiler','Moscheen in der Nähe','المساجد القريبة']
 };
 const labelFor=route=>extraLabels[route]?.[({fr:0,en:1,tr:2,de:3,ar:4})[lang()]??0]||(route==='prayer'?prayerWords()[0]:route==='qibla'?prayerWords()[1]:route==='arabic'?words()[1]:independentLabel(route)||routes.get(route).textContent.trim());
 const menuSearch={
  fr:['Rechercher une rubrique','Aucune rubrique trouvée','Solidarité et dons'],
  en:['Find a section','No sections found','Solidarity and donations'],
  de:['Bereich suchen','Kein Bereich gefunden','Hilfe und Spenden'],
  tr:['Bölüm ara','Bölüm bulunamadı','Dayanışma ve bağış'],
  ar:['ابحث عن قسم','لم يُعثر على أقسام','التضامن والتبرعات']
 };
 const searchWords=()=>menuSearch[lang()]||menuSearch.fr;
 const clean=label=>label.replace(/^[^\p{L}\p{N}]+/u,'');
 function addSearch(list){
  const field=make('input','noor-menu-search'),empty=make('p','noor-menu-empty');
  field.type='search';empty.setAttribute('role','status');empty.hidden=true;
  list.prepend(field);list.append(empty);
  field.addEventListener('input',()=>filterMenu(list));
 }
 function filterMenu(list){
  const field=list.querySelector('.noor-menu-search'),empty=list.querySelector('.noor-menu-empty');
  const [hint,none]=searchWords();
  field.placeholder=hint;field.setAttribute('aria-label',hint);
  const normalize=text=>text.toLocaleLowerCase(lang()).normalize('NFD').replace(/\p{M}/gu,'');
  const terms=normalize(field.value.trim()).split(/\s+/);
  let count=0;
  for(const panel of list.querySelectorAll('.deen-menu-group')){
   const heading=panel.querySelector('h3').textContent;
   let visible=0;
   for(const b of panel.querySelectorAll('.deen-menu-route')){
    const name=normalize(heading+' '+b.textContent);
    b.hidden=!terms.every(term=>name.includes(term));
    if(!b.hidden)visible++;
   }
   count+=visible;panel.hidden=!visible;
  }
  empty.textContent=none;empty.hidden=!!count;
 }
 const shortcutLabel=entry=>entry.labels[({fr:0,en:1,tr:2,de:3,ar:4})[lang()]??0];
 const make=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n};
 let homeDialog=null;
 let drawerWasOpen=false,drawerPage=null;
 const activePage=()=>doc.querySelector('.page:not([hidden])')?.id||'home';
 const communityCopy=Object.freeze({
  fr:['Notre communauté','Pilote en préparation','L’espace de partage sera ouvert après validation du serveur et de la modération. Aucune publication réelle n’est encore disponible.','Aucune donnée communautaire n’est collectée depuis cet écran.'],
  en:['Our community','Pilot in preparation','The sharing space will open after server and moderation validation. No real posts are available yet.','No community data is collected from this screen.'],
  tr:['Topluluğumuz','Pilot hazırlık aşamasında','Paylaşım alanı sunucu ve moderasyon doğrulandıktan sonra açılacak. Henüz gerçek gönderi bulunmuyor.','Bu ekrandan topluluk verisi toplanmaz.'],
  de:['Unsere Gemeinschaft','Pilot in Vorbereitung','Der Austauschbereich öffnet nach Prüfung von Server und Moderation. Es gibt noch keine echten Beiträge.','Auf diesem Bildschirm werden keine Gemeinschaftsdaten erhoben.'],
  ar:['مجتمعنا','النسخة التجريبية قيد الإعداد','ستُفتح مساحة المشاركة بعد التحقق من الخادم والإشراف. لا توجد منشورات حقيقية بعد.','لا تُجمع بيانات المجتمع من هذه الشاشة.']
 });
 const communityShortcut=make('button','card action gold');
 communityShortcut.id='deen-home-community';communityShortcut.type='button';
 communityShortcut.style.cssText='width:100%;margin-block:12px;min-height:48px;text-align:start';
 communityShortcut.onclick=()=>routes.get('community').click();
 doc.getElementById('home')?.querySelector('#deen-home-universes')?.after(communityShortcut);
 if(!communityShortcut.isConnected)doc.getElementById('home')?.append(communityShortcut);
 // Headings and proxy buttons are used only inside menus. Original data-tab
 // buttons and their event handlers stay authoritative for navigation and audio.
 function groupPanel(group,mode){
  const panel=make('section','deen-menu-group');panel.dataset.menuGroup=group.id;
  const heading=make('h3','deen-menu-group-title');heading.id='deen-menu-'+mode+'-'+group.id;panel.setAttribute('aria-labelledby',heading.id);panel.append(heading);
  for(const route of group.routes){
   const b=make('button','outline deen-menu-route');b.type='button';b.dataset.menuRoute=route;
   b.onclick=()=>{if(mode==='home')homeDialog?.close();routes.get(route).click()};panel.append(b);
  }
  for(const entry of MENU_SHORTCUTS.filter(x=>x.group===group.id)){
   const b=make('button','outline deen-menu-route');b.type='button';b.dataset.menuShortcut=entry.id;
   b.textContent=shortcutLabel(entry);b.onclick=()=>{
    if(mode==='home')homeDialog?.close();
    routes.get(entry.route).click();
    // Existing components retain their state and handlers; reveal their own content directly.
    const target=doc.querySelector(entry.target);
    if(target){if(target.tagName==='DETAILS')target.open=true;
     const focus=target.querySelector(':scope > summary')||target;
     if(!focus.matches('button,a,input,select,summary,[tabindex]'))focus.tabIndex=-1;
     const reveal=()=>{target.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});focus.focus({preventScroll:true})};
     if(mode==='home')doc.defaultView.requestAnimationFrame(reveal);else reveal();
    }
   };panel.append(b);
  }
  return panel;
 }
 const grouped=make('div','deen-menu-groups');grouped.id='deen-drawer-groups';
 for(const group of MENU_GROUPS)grouped.append(groupPanel(group,'drawer'));
 addSearch(grouped);drawer.append(grouped);
 function sync(){
  const language=lang(),active=doc.querySelector('.page:not([hidden])')?.id||'home';
  const community=communityCopy[language]||communityCopy.fr;
  if(closeDrawer){closeDrawer.title=words()[2];closeDrawer.setAttribute('aria-label',words()[2])}
  communityShortcut.textContent=community[0];
  for(const [i,id] of ['deen-community-page-title','deen-community-status','deen-community-description','deen-community-privacy'].entries()){
   const node=doc.getElementById(id);if(node&&node.textContent!==community[i])node.textContent=community[i];
  }
  const communityTab=routes.get('community');if(communityTab.textContent!==labelFor('community'))communityTab.textContent=labelFor('community');
  for(const group of MENU_GROUPS){
   for(const panel of [grouped.querySelector('[data-menu-group="'+group.id+'"]'),homeDialog?.querySelector('[data-menu-group="'+group.id+'"]')]){
    if(!panel)continue;
    panel.querySelector('h3').textContent=group.labels[language]||group.labels.fr;
    for(const b of panel.querySelectorAll('[data-menu-route]')){
     const route=b.dataset.menuRoute;b.textContent=route==='solidarity'?searchWords()[2]:clean(labelFor(route));b.setAttribute('aria-current',route===active?'page':'false');
    }
    for(const b of panel.querySelectorAll('[data-menu-shortcut]'))b.textContent=shortcutLabel(MENU_SHORTCUTS.find(entry=>entry.id===b.dataset.menuShortcut));
   }
  }
  filterMenu(grouped);if(homeDialog)filterMenu(homeDialog.querySelector('.deen-menu-groups'));
  if(homeDialog){homeDialog.querySelector('h2').textContent=words()[0];homeDialog.querySelector(':scope > button').setAttribute('aria-label',words()[2])}
  // The Arabic course and the new independent pages have explicit labels.
  const arabic=routes.get('arabic');if(arabic.textContent!==words()[1])arabic.textContent=words()[1];
  for(const [route,titleId,linkId,i] of [['prayer','deen-prayer-page-title','deen-open-prayer-times',0],['qibla','deen-qibla-page-title','deen-open-qibla',1]]){
   const label=prayerWords()[i],icon=i?'🧭 ':'🕌 ';
   const original=routes.get(route);if(original.textContent!==icon+label)original.textContent=icon+label;
   const title=doc.getElementById(titleId),link=doc.getElementById(linkId);if(title&&title.textContent!==label)title.textContent=label;if(link&&link.textContent!==icon+label)link.textContent=icon+label;
  }
  for(const [route,titleId] of [['prayer-learning','deen-prayer-learning-page-title'],['prophets','deen-prophets-page-title'],['allah-names','deen-allah-names-page-title'],['qudsi','deen-qudsi-page-title'],['tasbih','deen-tasbih-page-title'],['dhikr-routines','deen-dhikr-routines-page-title'],['dhikr-reminders','deen-dhikr-reminders-page-title'],['arabic','deen-learning-title']]){
   const label=labelFor(route),original=routes.get(route),title=doc.getElementById(titleId);
   if(original.textContent!==label)original.textContent=label;if(title&&title.textContent!==label)title.textContent=label;
  }
  if(active!=='home'){
   const heading=doc.getElementById('deen-page-name');
   const label=active==='solidarity'?searchWords()[2]:clean(labelFor(active));
   if(heading&&heading.textContent!==label)heading.textContent=label;
   doc.title=label+' · Noor Al-Imene';
  }
 }
 function drawerState(){
  const open=drawer.classList.contains('deen-menu-open'),page=activePage();
  if(open&&!drawerWasOpen){drawerPage=page;grouped.querySelector('.noor-menu-search').value='';}
  const restoreFocus=!open&&drawerWasOpen&&drawerPage===page;
  drawerWasOpen=open;grouped.hidden=!open;sync();
  // Existing focus trap sees the visible proxy buttons; move focus away from
  // hidden original tabs after the original drawer opener has run.
  if(open&&(!drawer.contains(doc.activeElement)||originals.includes(doc.activeElement))){
   (grouped.querySelector('[aria-current="page"]')||closeDrawer)?.focus({preventScroll:true});
  }
  // The legacy toolbar opener is hidden. Return focus to the visible bottom
  // menu when dismissing a drawer, but not when selecting another route.
  if(restoreFocus)bottom.querySelector('button:last-child')?.focus({preventScroll:true});
 }
 const menuButton=bottom.querySelector('button:last-child');
 menuButton?.addEventListener('click',event=>{
  if(doc.body.classList.contains('deen-inside-page'))return;
  event.preventDefault();event.stopImmediatePropagation();
  if(homeDialog?.open)return;
  const dialog=make('dialog','deen-universe-dialog deen-grouped-home-menu');homeDialog=dialog;
  dialog.setAttribute('aria-labelledby','deen-grouped-menu-title');
  const close=make('button');close.type='button';close.textContent='×';close.onclick=()=>dialog.close();
  const title=make('h2');title.id='deen-grouped-menu-title';dialog.append(close,title);
  const list=make('div','deen-menu-groups');for(const group of MENU_GROUPS)list.append(groupPanel(group,'home'));addSearch(list);dialog.append(list);
  doc.body.append(dialog);sync();
  dialog.addEventListener('close',()=>{dialog.remove();if(homeDialog===dialog)homeDialog=null;if(!doc.getElementById('home')?.hidden)menuButton.focus()},{once:true});
  dialog.showModal();
 },true);
 new MutationObserver(drawerState).observe(drawer,{attributes:true,attributeFilter:['class']});
 new MutationObserver(sync).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 doc.getElementById('app-language')?.addEventListener('change',()=>queueMicrotask(sync));
 doc.defaultView.addEventListener('deen-language-changed',()=>queueMicrotask(sync));
 for(const node of originals)new MutationObserver(sync).observe(node,{attributes:true,attributeFilter:['aria-current']});
 drawerState();
}
if(typeof document!=='undefined')mountMenuLayout(document);
