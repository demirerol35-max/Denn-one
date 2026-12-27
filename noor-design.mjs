import {mountProgress} from "./spiritual-progress.mjs";
// The existing router owns history, audio and Android back. Jump to the original
// controls in place, including the review panel, children's quiz and local news.
const words = {
  fr: ["Récite toi-même", "Invocations", "Enfants", "Actualités", "Soutenir Noor Al-Imene", "Dons facultatifs · Collecte inactive", "Retour en haut", "Révisions", "Micro", "Apprendre", "Raccourcis"],
  en: ["Recite yourself", "Supplications", "Children", "News", "Support Noor Al-Imene", "Optional donations · Collection inactive", "Back to top", "Review", "Microphone", "Learn", "Shortcuts"],
  tr: ["Kendin oku", "Dualar", "Çocuklar", "Haberler", "Noor Al-Imene’ye destek ol", "Bağış isteğe bağlıdır · Şu anda kapalı", "Başa dön", "Tekrar", "Mikrofon", "Öğren", "Kısayollar"],
  de: ["Selbst rezitieren", "Bittgebete", "Kinder", "Nachrichten", "Noor Al-Imene unterstützen", "Freiwillige Spenden · Derzeit inaktiv", "Nach oben", "Wiederholen", "Mikrofon", "Lernen", "Schnellzugriff"],
  ar: ["رتّل بنفسك", "الأدعية", "الأطفال", "الأخبار", "ادعم نور الإيمان", "التبرع اختياري · جمع التبرعات متوقف", "العودة إلى الأعلى", "المراجعة", "الميكروفون", "تعلّم", "اختصارات"]
};
const paths = {
  compass:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM17 7l-3 7-7 3 3-7Z M10 10l4 4',
  story:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  letters:'M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zm2 6q-3 6 8 3l-1-3m-3 6v.2',
  prayer:'M4 21V11Q4 7 12 3q8 4 8 8v10H4m5 0v-6q0-2 3-4 3 2 3 4v6',
  voice:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8',
  duas:'M3 19V9a1.5 1.5 0 0 1 3 0v5l-1-2q2-2 4 1l2 3v5H5zM21 19V9a1.5 1.5 0 0 0-3 0v5l1-2q-2-2-4 1l-2 3v5h6zM12 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1z',
  kids:'M4 13a8 8 0 1 0 16 0 8 8 0 1 0-16 0M9 12v1m6-1v1m-6 3q3 3 6 0M12 5Q17 2 12 2T11 8',
  news:'M5 21h14a2 2 0 0 0 2-2V7h-4M3 19V3h14v16a2 2 0 0 0 2 2M3 19q0 2 2 2M7 7h6v4H7zM7 15h6M7 18h4',
  heart:'M12 21 3.8 12A5.6 5.6 0 0 1 12 4.5 5.6 5.6 0 0 1 20.2 12Z',
  top:'M5 14l7-7 7 7M12 7v14M5 3h14',
  person:'M5 21v-2a7 6 0 0 1 14 0v2M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0'
};
const $=selector=>document.querySelector(selector);
const make=(tag,cls)=>Object.assign(document.createElement(tag),{className:cls});
function glyph(name){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','noor-icon');path.setAttribute('d',paths[name]);svg.append(path);
  return svg;
}
function jump(node){
  if(!node)return;
  if(node.matches('details'))node.open=true;
  const target=node.querySelector(':scope > summary')||node;
  if(!target.matches('input,button,select,summary,[tabindex]'))target.tabIndex=-1;
  requestAnimationFrame(()=>{
    target.focus({preventScroll:true});
    node.scrollIntoView({block:'start',behavior:'instant'});
  });
}
function action(label,icon,route,selector){
  const button=make('button','noor-action'),span=make('span','noor-label');
  button.type='button';span.dataset.noorLabel=label;
  if(icon)button.append(glyph(icon));
  button.append(span);
  button.onclick=()=>{
    if(route)$('[data-tab="'+route+'"]')?.click();
    if(selector)jump($(selector));
  };
  return button;
}
const quick=make('nav','noor-quick');
quick.append(action(0,'voice','self-training'),action(1,'duas','duas'),
  action(2,'kids'),action(3,'news',null,'#deen-discover .discover-news'));
const familyDialog=$('#noor-family'),kids=quick.children[2];
kids.setAttribute('aria-haspopup','dialog');
kids.setAttribute('aria-controls',familyDialog.id);
const familyLinks=make('nav','noor-family-links');
familyDialog.querySelector('h2').after(familyLinks);
const activities=[
  ['#deen-prayer-kids-quiz','prayer-learning','kids'],
  ['#deen-adam-book','prophets','story'],
  ['#deen-arabic-course','arabic','letters'],
  ['#deen-prayer-learning','prayer-learning','prayer']
];
for(const [target,route,icon] of activities){
  const button=make('button','noor-action');
  button.type='button';
  button.append(glyph(icon),make('span','noor-label'));
  button.onclick=()=>{
    familyDialog.close();
    $('[data-tab="'+route+'"]').click();
    jump($(target));
  };
  familyLinks.append(button);
}
kids.onclick=()=>{
  $('.deen-universe-trigger[aria-controls="noor-family"]').click();
  familyDialog.addEventListener('close',()=>{if(!$('#home').hidden)kids.focus()},{once:true});
};
const support=action(4,'heart','solidarity'),status=make('small','noor-status');
support.id='noor-support';status.dataset.noorLabel=5;support.append(status);
const reflection=$('#deen-daily-reflection'),prayers=$('#home .prayer-home');
const prayerActions=make('div','noor-prayer-actions');
const adhan=prayers.querySelector('.deen-adhan-details'),qibla=action(0,'compass','qibla');
qibla.id='noor-home-qibla';
qibla.lastChild.removeAttribute('data-noor-label');
adhan.before(prayerActions);prayerActions.append(adhan,qibla);
function arrange(){
  const anchor=prayers.hidden?$('#home .makkah-clock-card'):prayers;
  if(anchor.nextElementSibling!==quick)anchor.after(quick);
  if(reflection&&quick.nextElementSibling!==reflection)quick.after(reflection);
  const community=$('#deen-home-community');
  if(community&&community.nextElementSibling!==support)community.after(support);
}
arrange();
new MutationObserver(arrange).observe($('#home'),{childList:true});
new MutationObserver(arrange).observe(prayers,{attributes:true,attributeFilter:['hidden']});
const practice=make('nav','noor-jumps');
practice.append(action(8,'voice',null,'#deen-recite-engine'),action(7,null,null,'#deen-review-plan'));
const coachLink=make('button','noor-action');
coachLink.type='button';coachLink.id='noor-coach-open';coachLink.textContent='Noor AI';
coachLink.onclick=()=>{
  const panel=$('#deen-review-plan');
  if(!panel)return;
  const show=()=>jump($('#deen-noor-coach'));
  if(panel.open)show();
  else{panel.addEventListener('toggle',show,{once:true});panel.open=true;}
};
practice.append(coachLink);
// The three-mode welcome is the first interaction; keep the tool shortcuts
// (including Noor AI) directly below it, with their original handlers intact.
($('#noor-quick-recite')||$('.practice-head')).after(practice);
const family=make('nav','noor-jumps');
family.append(action(9,null,null,'#deen-prayer-learning'),action(2,'kids',null,'#deen-prayer-kids-quiz'));
$('#deen-prayer-learning').before(family);
const topButton=action(6,'top');
topButton.id='noor-up';topButton.hidden=true;
topButton.onclick=()=>jump($('.page:not([hidden])'));
$('#deen-page-toolbar').append(topButton);
const settingsIndex=make('nav','noor-settings-links');
const settingsTargets=['[data-i18n=appLanguage]','[data-i18n=appearanceTitle]','#settings-access-title',
  '[data-i18n=settingsMore6]','#settings-privacy-title','#settings-test-title'];
for(const selector of settingsTargets){
  const link=make('button','noor-action');
  link.type='button';link.onclick=()=>jump($('#settings '+selector));settingsIndex.append(link);
}
$('#settings .section-title').after(settingsIndex);
function updateUp(){
  topButton.hidden=window.scrollY<innerHeight || !$('#duas:not([hidden]),#allah-names:not([hidden]),#qudsi:not([hidden]),#settings:not([hidden]),#events:not([hidden])');
}
addEventListener('scroll',updateUp,{passive:true});
const profile=$('#deen-account-shortcut');
const avatar=make('span','noor-avatar');avatar.append(glyph('person'));
if(profile.firstChild?.nodeType===Node.TEXT_NODE)profile.firstChild.remove();
profile.prepend(avatar);
function updateLanguage(){
  const labels=words[document.documentElement.lang.split('-')[0]]||words.fr;
  for(const el of document.querySelectorAll('[data-noor-label]'))el.textContent=labels[el.dataset.noorLabel];
  for(const [i,[selector]] of activities.entries()){
    familyLinks.children[i].lastChild.textContent=$(selector+' > summary').textContent;
  }
  for(const [i,selector] of settingsTargets.entries()){
    settingsIndex.children[i].textContent=$('#settings '+selector).textContent.replace(/^[^\p{L}\p{N}]+/u,'');
  }
  for(const nav of [quick,family,practice,familyLinks,settingsIndex])nav.setAttribute('aria-label',labels[10]);
  topButton.setAttribute('aria-label',labels[6]);
  qibla.lastChild.textContent=({ar:'القبلة',tr:'Kıble'})[document.documentElement.lang]||'Qibla';
}
updateLanguage();
new MutationObserver(()=>queueMicrotask(updateLanguage)).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

// Only use the date, zone and timings returned for the page being viewed.
// A stale home schedule or tomorrow's sunrise must not highlight a prayer.
import {nextHomePrayer} from './home-prayer.mjs';
const prayerList=$('#prayer-list'),prayerPage=$('#prayer');
const focus=make('div','noor-next-prayer'),title=make('strong',''),clock=make('span','');
const nextLabels={
 fr:['Prochaine prière','Temps restant'],en:['Next prayer','Time remaining'],
 tr:['Sonraki namaz','Kalan süre'],de:['Nächstes Gebet','Verbleibende Zeit'],ar:['الصلاة القادمة','الوقت المتبقي']
};
clock.dir='ltr';clock.setAttribute('role','timer');clock.setAttribute('aria-live','off');
focus.append(title,clock);focus.hidden=true;prayerList.before(focus);
let timer,upcoming=null;
function refreshPrayer(){
 clearInterval(timer);upcoming=null;focus.hidden=true;
 for(const el of prayerList.querySelectorAll('[aria-current]'))el.removeAttribute('aria-current');
 const {day,zone}=prayerList.dataset;
 if(document.hidden||prayerPage.hidden||!day||!zone||prayerList.children.length!==6)return;
 const cards=[...prayerList.children],timings=Object.fromEntries(cards.map(card=>[card.dataset.prayer,card.querySelector('time')?.dateTime]));
 upcoming=nextHomePrayer({date:day,timezone:zone,timings},null);
 if(!upcoming)return;
 const nextCard=cards.find(el=>el.dataset.prayer===upcoming.key);
 if(!nextCard)return;
 nextCard.setAttribute('aria-current','time');
 const labels=nextLabels[document.documentElement.lang]||nextLabels.fr;
 title.textContent=labels[0]+' · '+nextCard.querySelector('small').textContent;
 clock.setAttribute('aria-label',labels[1]);
 focus.hidden=false;
 timer=setInterval(updateClock,1000);updateClock();
}
function updateClock(){
 if(!upcoming)return;
 const seconds=Math.ceil((upcoming.at-Date.now())/1000);
 if(seconds<=0){refreshPrayer();return}
 clock.textContent=[Math.floor(seconds/3600),Math.floor(seconds%3600/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
const changes=new MutationObserver(refreshPrayer);
changes.observe(prayerList,{childList:true});
changes.observe(prayerPage,{attributes:true,attributeFilter:['hidden']});
changes.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
document.addEventListener('visibilitychange',refreshPrayer);
refreshPrayer();

mountProgress();
