// Presentation only: keep the original verified Mushaf, image elements and navigation handlers.
const labels={
 fr:['Lecture épurée','Quitter la lecture épurée','Page précédente','Page suivante','Navigation du Mushaf'],
 en:['Focus reading','Exit focus reading','Previous page','Next page','Mushaf navigation'],
 tr:['Odaklı okuma','Odaklı okumadan çık','Önceki sayfa','Sonraki sayfa','Mushaf gezinme'],
 de:['Fokussiert lesen','Fokusmodus verlassen','Vorherige Seite','Nächste Seite','Mushaf-Navigation'],
 ar:['قراءة بلا تشتيت','إنهاء القراءة بلا تشتيت','الصفحة السابقة','الصفحة التالية','التنقل في المصحف']
};
if(typeof document!=='undefined'){
 const byId=id=>document.getElementById(id);
 const reader=byId('mushaf-reader'),quran=byId('quran'),tools=byId('quran-tools'),library=byId('quran-mushaf-options'),prev=byId('mushaf-prev'),next=byId('mushaf-next'),counter=byId('mushaf-counter'),surface=byId('mushaf-page-surface');
 const header=reader?.firstElementChild;
 if(header&&quran&&tools&&library&&prev&&next&&counter&&surface&&!byId('mushaf-focus-toggle')){
  const button=(id)=>{const b=document.createElement('button');b.type='button';b.className='outline';b.id=id;return b};
  const toggle=button('mushaf-focus-toggle'),back=button('mushaf-focus-prev'),forward=button('mushaf-focus-next');
  const nav=document.createElement('div'),pageNumber=document.createElement('span');
  nav.id='mushaf-focus-nav';nav.setAttribute('role','group');nav.hidden=true;
  pageNumber.id='mushaf-focus-counter';pageNumber.setAttribute('aria-hidden','true');
  toggle.setAttribute('aria-pressed','false');toggle.setAttribute('aria-controls','mushaf-reader');
  header.classList.add('mushaf-focus-header');header.append(toggle);nav.append(back,pageNumber,forward);header.append(nav);
  let active=false;
  const usable=()=>!reader.hidden&&!quran.hidden&&tools.open&&library.open;
  const words=()=>labels[document.documentElement.lang.split('-')[0]]||labels.fr;
  function sync(){
   const w=words();toggle.textContent=w[active?1:0];toggle.setAttribute('aria-pressed',String(active));nav.hidden=!active;nav.setAttribute('aria-label',w[4]);
   back.textContent='→';back.setAttribute('aria-label',w[2]);forward.textContent='←';forward.setAttribute('aria-label',w[3]);
   back.disabled=prev.disabled;forward.disabled=next.disabled;pageNumber.textContent=counter.textContent;
  }
  function setActive(value,restoreFocus=false){
   active=Boolean(value&&usable());document.body.classList.toggle('mushaf-focus-reading',active);sync();
   if(active){header.scrollIntoView({block:'start',behavior:'instant'});toggle.focus({preventScroll:true})}
   else if(restoreFocus&&usable()){toggle.focus({preventScroll:true});toggle.scrollIntoView({block:'nearest',behavior:'instant'})}
  }
  toggle.onclick=()=>setActive(!active,true);
  back.onclick=()=>{if(!prev.disabled)prev.click()};forward.onclick=()=>{if(!next.disabled)next.click()};
  const observer=new MutationObserver(()=>{if(active&&!usable())setActive(false);else sync()});
  for(const node of [reader,quran])observer.observe(node,{attributes:true,attributeFilter:['hidden']});
  for(const node of [tools,library])observer.observe(node,{attributes:true,attributeFilter:['open']});
  for(const node of [prev,next])observer.observe(node,{attributes:true,attributeFilter:['disabled']});
  observer.observe(counter,{childList:true,characterData:true,subtree:true});
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  document.addEventListener('keydown',e=>{if(active&&e.key==='Escape'&&!document.fullscreenElement){e.preventDefault();e.stopImmediatePropagation();setActive(false,true)}},true);
  sync();
 }
}
