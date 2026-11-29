(()=>{
const home=document.getElementById('home'),anchor=document.getElementById('app-theme');if(!home||!anchor)return;
const key='deen-home-density-v1',modes=['compact','standard','comfort'];let saved='standard';try{const v=localStorage.getItem(key);if(modes.includes(v))saved=v;}catch(e){}
home.dataset.density=saved;
const css=document.createElement('style');css.textContent=`
#home[data-density="compact"] :is(.deen-home-essentials,.deen-home-secondary){gap:7px}
#home[data-density="compact"] :is(.deen-home-essentials,.deen-home-secondary) .action{min-height:84px;padding:9px;border-radius:12px}
#home[data-density="compact"] :is(.deen-home-essentials,.deen-home-secondary) .emoji{width:34px;height:34px;font-size:21px;margin-bottom:5px}
#home[data-density="compact"] :is(.deen-home-essentials,.deen-home-secondary) .action strong{font-size:14px}
#home[data-density="comfort"] :is(.deen-home-essentials,.deen-home-secondary){grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
#home[data-density="comfort"] :is(.deen-home-essentials,.deen-home-secondary) .action{min-height:160px;padding:20px}
#home[data-density="comfort"] :is(.deen-home-essentials,.deen-home-secondary) .action strong{font-size:19px}
#home[data-density="comfort"] :is(.deen-home-essentials,.deen-home-secondary) .action p{font-size:15px}
`;document.head.append(css);
const words={fr:['Taille des cartes de l’accueil','Compact','Standard','Confort','Enregistrer','Impossible de sauvegarder'],en:['Home card size','Compact','Standard','Comfort','Save','Unable to save'],tr:['Ana sayfa kart boyutu','Kompakt','Standart','Rahat','Kaydet','Kaydedilemedi'],de:['Kartengröße der Startseite','Kompakt','Standard','Komfort','Speichern','Speichern fehlgeschlagen'],ar:['حجم بطاقات الرئيسية','مدمج','قياسي','مريح','حفظ','تعذر الحفظ']};
let draft=saved;const panel=document.createElement('div');panel.className='card';anchor.insertAdjacentElement('afterend',panel);
function render(){const w=words[document.documentElement.lang.split('-')[0]]||words.fr;panel.replaceChildren();const label=document.createElement('label');label.textContent=w[0];label.htmlFor='deen-home-density';const select=document.createElement('select');select.id='deen-home-density';select.style.cssText='display:block;width:100%;padding:10px;margin:10px 0';modes.forEach((v,i)=>select.add(new Option(w[i+1],v)));select.value=draft;const preview=document.createElement('div');preview.style.cssText='display:grid;gap:6px;margin:10px 0';function paint(){preview.replaceChildren();preview.style.gridTemplateColumns='repeat('+(draft==='comfort'?2:3)+',minmax(0,1fr))';for(const icon of ['📖','🧭','📿','🌙','🕌','🎓']){const tile=document.createElement('div');tile.className='outline';tile.style.cssText='text-align:center;min-width:0;padding:'+(draft==='compact'?6:draft==='comfort'?20:12)+'px;font-size:'+(draft==='compact'?18:draft==='comfort'?30:24)+'px';tile.textContent=icon;preview.append(tile);}}select.onchange=()=>{draft=select.value;paint();};const status=document.createElement('p');status.className='note';status.setAttribute('role','status');const save=document.createElement('button');save.type='button';save.className='btn';save.textContent=w[4];save.onclick=()=>{try{localStorage.setItem(key,draft);home.dataset.density=draft;status.textContent='✓';}catch(e){status.textContent=w[5];}};panel.append(label,select,preview,save,status);paint();}
render();new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();