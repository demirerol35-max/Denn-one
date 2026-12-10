// Enhance the existing five sourced invocations without replacing their Arabic,
// translated meanings, references or copy controls. No network or personal data.
const texts={
 fr:{search:'Rechercher une invocation',category:'Thème',all:'Toutes',knowledge:'Connaissance',wellbeing:'Bien ici-bas et dans l’au-delà',forgiveness:'Pardon',patience:'Patience',family:'Famille',count:'Invocations affichées',empty:'Aucune invocation correspondante.',clear:'Effacer'},
 en:{search:'Search supplications',category:'Topic',all:'All',knowledge:'Knowledge',wellbeing:'Good in this life and the next',forgiveness:'Forgiveness',patience:'Patience',family:'Family',count:'Supplications displayed',empty:'No matching supplications.',clear:'Clear'},
 tr:{search:'Dua ara',category:'Konu',all:'Tümü',knowledge:'İlim',wellbeing:'Dünya ve ahiret iyiliği',forgiveness:'Bağışlanma',patience:'Sabır',family:'Aile',count:'Gösterilen dualar',empty:'Eşleşen dua yok.',clear:'Temizle'},
 de:{search:'Bittgebete suchen',category:'Thema',all:'Alle',knowledge:'Wissen',wellbeing:'Gutes im Diesseits und Jenseits',forgiveness:'Vergebung',patience:'Geduld',family:'Familie',count:'Angezeigte Bittgebete',empty:'Keine passenden Bittgebete.',clear:'Löschen'},
 ar:{search:'ابحث عن دعاء',category:'الموضوع',all:'الكل',knowledge:'العلم',wellbeing:'خير الدنيا والآخرة',forgiveness:'المغفرة',patience:'الصبر',family:'الأسرة',count:'الأدعية المعروضة',empty:'لا توجد أدعية مطابقة.',clear:'مسح'}
};
export const DUA_TOPICS=Object.freeze({duasFull0:'knowledge',duasFull3:'wellbeing',duasFull6:'forgiveness',duasFull9:'patience',duasFull12:'family'});
export function normalizeDua(text,lang='fr'){
 return String(text??'').toLocaleLowerCase(Object.hasOwn(texts,lang)?lang:'fr').normalize('NFKD').replace(/\p{M}/gu,'').replace(/\u0640/g,'').replace(/\s+/g,' ').trim();
}
export function matchesDua(text,topic,query,filter,lang){
 return (filter==='all'||topic===filter)&&normalizeDua(query,lang).split(' ').every(word=>normalizeDua(text,lang).includes(word));
}
export function mountDuas(section){
 if(!section||section.querySelector('#deen-duas-tools'))return;
 const doc=section.ownerDocument,rows=[...section.querySelectorAll(':scope > .card')].map(card=>({card,topic:DUA_TOPICS[card.querySelector('h3')?.dataset.i18n]})).filter(x=>x.topic);
 if(!rows.length)return;
 const el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n};
 const tools=el('div','deen-duas-tools');tools.id='deen-duas-tools';
 const searchLabel=el('label'),searchText=el('span'),search=el('input');search.type='search';search.maxLength=120;search.id='deen-duas-search';searchLabel.htmlFor=search.id;searchLabel.append(searchText,search);
 const categoryLabel=el('label'),categoryText=el('span'),category=el('select');category.id='deen-duas-category';categoryLabel.htmlFor=category.id;categoryLabel.append(categoryText,category);
 const clear=el('button','outline');clear.type='button';
 const status=el('p','note');status.setAttribute('role','status');
 tools.append(searchLabel,categoryLabel,clear,status);section.querySelector('h2')?.after(tools);
 for(const {card,topic} of rows){card.dataset.duaTopic=topic;card.classList.add('deen-dua-entry');const badge=el('small','deen-dua-topic');card.prepend(badge)}
 const copyLabels={
 fr:['Copier l’invocation','✓ Copié','Copie indisponible'],
 en:['Copy supplication','✓ Copied','Copy unavailable'],
 tr:['Duayı kopyala','✓ Kopyalandı','Kopyalama kullanılamıyor'],
 de:['Bittgebet kopieren','✓ Kopiert','Kopieren nicht verfügbar'],
 ar:['نسخ الدعاء','✓ تم النسخ','النسخ غير متاح']
 };
 const copyTimers=new WeakMap();
 const copyStatus=el('p','note deen-dua-copy-status');copyStatus.setAttribute('role','status');copyStatus.setAttribute('aria-live','polite');tools.append(copyStatus);
 const currentCopyLabels=()=>copyLabels[lang()]||copyLabels.fr;
 // Handle existing copy controls before the legacy bubbling listener.
 // Preserve the original Arabic, meaning and source in the copied text.
 section.addEventListener('click',async event=>{
  const button=event.target.closest('.deen-dua-copy');
  if(!button||!section.contains(button))return;
  event.preventDefault();event.stopImmediatePropagation();
  const card=button.closest('.card');
  const value=[card?.querySelector('.arabic')?.textContent,card?.querySelector('p:not(.note)')?.textContent,card?.querySelector('.note')?.textContent].map(x=>x?.trim()).filter(Boolean).join('\n\n');
  clearTimeout(copyTimers.get(button));button.disabled=true;
  try{if(!value||!globalThis.navigator?.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(value);copyStatus.textContent=currentCopyLabels()[1];}
  catch{copyStatus.textContent=currentCopyLabels()[2];}
  finally{button.disabled=false;button.textContent=copyStatus.textContent;copyTimers.set(button,setTimeout(()=>{button.textContent=currentCopyLabels()[0];copyStatus.textContent=''},1800));}
 },true);
 const lang=()=>doc.documentElement.lang.split('-')[0];
 const labels=()=>texts[lang()]||texts.fr;
 function apply(){
  let count=0;const t=labels();
  for(const {card,topic} of rows){
   card.querySelector('.deen-dua-topic').textContent=t[topic];
   const content=[card.querySelector('h3')?.textContent,card.querySelector('.arabic')?.textContent,card.querySelector('p:not(.note)')?.textContent,card.querySelector('.note')?.textContent,t[topic]].join(' ');
   card.hidden=!matchesDua(content,topic,search.value,category.value,lang());if(!card.hidden)count++;
  }
  status.textContent=count?t.count+' : '+count+' / '+rows.length:t.empty;
 }
 function translate(){
  const t=labels(),current=category.value||'all';searchText.textContent=t.search;categoryText.textContent=t.category;clear.textContent=t.clear;copyStatus.textContent='';for(const {card} of rows){const button=card.querySelector('.deen-dua-copy');if(button){clearTimeout(copyTimers.get(button));button.textContent=currentCopyLabels()[0];}}
  category.replaceChildren(...['all',...new Set(rows.map(x=>x.topic))].map(key=>{const option=el('option');option.value=key;option.textContent=t[key];return option}));
  category.value=current;apply();
 }
 search.addEventListener('input',apply);category.addEventListener('change',apply);clear.addEventListener('click',()=>{search.value='';category.value='all';apply();search.focus()});
 new MutationObserver(translate).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 // Existing language code may update text after changing lang.
 queueMicrotask(apply);
 translate();
}
if(typeof document!=='undefined')mountDuas(document.getElementById('duas'));
