// Group existing routes without duplicating their handlers or changing the approved Home.
export const MENU_GROUPS=Object.freeze([
  {
    "id": "essentials",
    "routes": [
      "home",
      "prayer",
      "quran",
      "arabic"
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
      "dhikr",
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
      "solidarity"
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
export const MENU_LABELS=Object.freeze({"fr":["Menu","Apprendre","Fermer"],"en":["Menu","Learn","Close"],"tr":["Menü","Öğren","Kapat"],"de":["Menü","Lernen","Schließen"],"ar":["القائمة","التعلم","إغلاق"]});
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
 const labelFor=route=>route==='arabic'?words()[1]:routes.get(route).textContent.trim();
 const make=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n};
 let homeDialog=null;
 let drawerWasOpen=false,drawerPage=null;
 const activePage=()=>doc.querySelector('.page:not([hidden])')?.id||'home';
 // Headings and proxy buttons are used only inside menus. Original data-tab
 // buttons and their event handlers stay authoritative for navigation and audio.
 function groupPanel(group,mode){
  const panel=make('section','deen-menu-group');panel.dataset.menuGroup=group.id;
  const heading=make('h3','deen-menu-group-title');heading.id='deen-menu-'+mode+'-'+group.id;panel.setAttribute('aria-labelledby',heading.id);panel.append(heading);
  for(const route of group.routes){
   const b=make('button','outline deen-menu-route');b.type='button';b.dataset.menuRoute=route;
   b.onclick=()=>{if(mode==='home')homeDialog?.close();routes.get(route).click()};panel.append(b);
  }
  return panel;
 }
 const grouped=make('div','deen-menu-groups');grouped.id='deen-drawer-groups';
 for(const group of MENU_GROUPS)grouped.append(groupPanel(group,'drawer'));
 drawer.append(grouped);
 function sync(){
  const language=lang(),active=doc.querySelector('.page:not([hidden])')?.id||'home';
  for(const group of MENU_GROUPS){
   for(const panel of [grouped.querySelector('[data-menu-group="'+group.id+'"]'),homeDialog?.querySelector('[data-menu-group="'+group.id+'"]')]){
    if(!panel)continue;
    panel.querySelector('h3').textContent=group.labels[language]||group.labels.fr;
    for(const b of panel.querySelectorAll('[data-menu-route]')){
     const route=b.dataset.menuRoute;b.textContent=labelFor(route);b.setAttribute('aria-current',route===active?'page':'false');
    }
   }
  }
  if(homeDialog){homeDialog.querySelector('h2').textContent=words()[0];homeDialog.querySelector(':scope > button').setAttribute('aria-label',words()[2])}
  // The canonical Arabic route now covers the complete learning area.
  const arabic=routes.get('arabic');if(arabic.textContent!==words()[1])arabic.textContent=words()[1];
  if(active==='arabic'){const heading=doc.getElementById('deen-page-name');if(heading)heading.textContent=words()[1];doc.title=words()[1]+' · Noor Al-Imene'}
 }
 function drawerState(){
  const open=drawer.classList.contains('deen-menu-open'),page=activePage();
  if(open&&!drawerWasOpen)drawerPage=page;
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
  const list=make('div','deen-menu-groups');for(const group of MENU_GROUPS)list.append(groupPanel(group,'home'));dialog.append(list);
  doc.body.append(dialog);sync();
  dialog.addEventListener('close',()=>{dialog.remove();if(homeDialog===dialog)homeDialog=null;if(!doc.getElementById('home')?.hidden)menuButton.focus()},{once:true});
  dialog.showModal();
 },true);
 new MutationObserver(drawerState).observe(drawer,{attributes:true,attributeFilter:['class']});
 new MutationObserver(sync).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 for(const node of originals)new MutationObserver(sync).observe(node,{attributes:true,attributeFilter:['aria-current']});
 drawerState();
}
if(typeof document!=='undefined')mountMenuLayout(document);
