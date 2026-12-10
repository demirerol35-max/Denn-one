// Enhance the existing five sourced invocations without replacing their Arabic,
// translated meanings, references or copy controls. No network or personal data.
const texts={
 fr:{search:'Rechercher une invocation',category:'Thème',all:'Toutes',knowledge:'Connaissance',wellbeing:'Bien ici-bas et dans l’au-delà',forgiveness:'Pardon',patience:'Patience',family:'Famille',count:'Invocations affichées',empty:'Aucune invocation correspondante.',clear:'Effacer'},
 en:{search:'Search supplications',category:'Topic',all:'All',knowledge:'Knowledge',wellbeing:'Good in this life and the next',forgiveness:'Forgiveness',patience:'Patience',family:'Family',count:'Supplications displayed',empty:'No matching supplications.',clear:'Clear'},
 tr:{search:'Dua ara',category:'Konu',all:'Tümü',knowledge:'İlim',wellbeing:'Dünya ve ahiret iyiliği',forgiveness:'Bağışlanma',patience:'Sabır',family:'Aile',count:'Gösterilen dualar',empty:'Eşleşen dua yok.',clear:'Temizle'},
 de:{search:'Bittgebete suchen',category:'Thema',all:'Alle',knowledge:'Wissen',wellbeing:'Gutes im Diesseits und Jenseits',forgiveness:'Vergebung',patience:'Geduld',family:'Familie',count:'Angezeigte Bittgebete',empty:'Keine passenden Bittgebete.',clear:'Löschen'},
 ar:{search:'ابحث عن دعاء',category:'الموضوع',all:'الكل',knowledge:'العلم',wellbeing:'خير الدنيا والآخرة',forgiveness:'المغفرة',patience:'الصبر',family:'الأسرة',count:'الأدعية المعروضة',empty:'لا توجد أدعية مطابقة.',clear:'مسح'}
};
// Arabic invocation excerpts; meanings are original explanatory paraphrases.
const tr=(fr,en,tr,de,ar)=>({fr,en,tr,de,ar});
export const EXTRA_DUAS=Object.freeze([
 {ref:'21:87',topic:'patience',arabic:'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',title:tr('Invocation de Younous','Supplication of Yunus','Yunus peygamberin duası','Bittgebet von Yunus','دعاء يونس'),meaning:tr('Reconnaître l’unicité d’Allah, Le glorifier et reconnaître ses propres torts.','Affirm Allah’s oneness, glorify Him and acknowledge one’s own wrongdoing.','Allah’ın birliğini kabul etmek, O’nu tesbih etmek ve kendi hatasını itiraf etmek.','Allahs Einzigkeit bekennen, Ihn preisen und eigenes Unrecht anerkennen.','الإقرار بتوحيد الله وتنزيهه والاعتراف بظلم النفس.')},
 {ref:'23:118',topic:'forgiveness',arabic:'رَبِّ اغْفِرْ وَارْحَمْ وَأَنْتَ خَيْرُ الرَّاحِمِينَ',title:tr('Demander la miséricorde','Ask for mercy','Merhamet dilemek','Um Barmherzigkeit bitten','طلب الرحمة'),meaning:tr('Implorer le pardon et la miséricorde du Seigneur, le meilleur de ceux qui font miséricorde.','Ask the Lord, the best of those who show mercy, for forgiveness and compassion.','Merhamet edenlerin en hayırlısı olan Rabden bağışlanma ve merhamet dilemek.','Den Herrn, den Besten der Barmherzigen, um Vergebung und Erbarmen bitten.','طلب المغفرة والرحمة من الرب، خير الراحمين.')},
 {ref:'28:24',topic:'wellbeing',arabic:'رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ',title:tr('Invocation de Moussa dans le besoin','Supplication of Musa in need','Musa peygamberin ihtiyaç duası','Bittgebet von Musa in Not','دعاء موسى عند الحاجة'),meaning:tr('Exprimer devant Allah son besoin de tout bien qu’Il accorde.','Express one’s need before Allah for whatever good He grants.','Allah’ın ihsan edeceği her türlü hayra muhtaç olduğunu dile getirmek.','Vor Allah die Bedürftigkeit nach allem Guten ausdrücken, das Er gewährt.','الإقرار بالحاجة إلى كل خير ينزله الله.')},
 {ref:'25:74',topic:'family',arabic:'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',title:tr('Pour le bonheur de sa famille','For family well-being','Ailenin huzuru için','Für das Wohl der Familie','دعاء للأهل والذرية'),meaning:tr('Demander que les époux et les descendants soient une joie, et devenir un exemple pour les personnes pieuses.','Ask for joy through spouses and descendants, and to become an example for those mindful of Allah.','Eşlerin ve neslin göz aydınlığı olmasını ve takva sahiplerine örnek olmayı dilemek.','Um Freude durch Ehepartner und Nachkommen bitten und ein Vorbild für Gottesbewusste sein.','طلب قرة العين في الأزواج والذرية وأن نكون قدوة للمتقين.')},
 {ref:'3:8',topic:'faith',arabic:'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً إِنَّكَ أَنْتَ الْوَهَّابُ',title:tr('Rester ferme dans la foi','Remain steadfast in faith','İmanda sebat etmek','Im Glauben standhaft bleiben','الثبات على الهداية'),meaning:tr('Demander à Allah de préserver les cœurs sur la voie de la guidance et d’accorder Sa miséricorde.','Ask Allah to keep hearts on the path of guidance and grant His mercy.','Allah’tan kalpleri hidayette sabit tutmasını ve rahmetini ihsan etmesini dilemek.','Allah bitten, die Herzen auf dem Weg der Rechtleitung zu bewahren und Seine Barmherzigkeit zu schenken.','سؤال الله الثبات على الهداية وهبة الرحمة.')}
]);
const extraLabels={
 faith:tr('Foi et guidance','Faith and guidance','İman ve hidayet','Glaube und Rechtleitung','الإيمان والهداية'),
 ref:tr('Coran','Quran','Kur’an','Koran','القرآن'),
 note:tr('Passage coranique et résumé du sens','Quranic excerpt and summary of meaning','Kur’an’dan alıntı ve anlam özeti','Koranauszug und sinngemäße Zusammenfassung','مقطع قرآني وخلاصة المعنى'),
 source:tr('Lire le verset à la source','Read the source verse','Ayeti kaynağından oku','Vers an der Quelle lesen','اقرأ الآية في مصدرها')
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
 const guide=section.querySelector('[data-i18n="duasFull15"]')?.closest('.card');
 for(const item of EXTRA_DUAS){
  const card=el('div','card'),title=el('h3'),arabic=el('div','arabic'),meaning=el('p'),reference=el('p','note'),button=el('button','outline deen-dua-copy'),source=el('a','deen-dua-source');
  card.dataset.duaRef=item.ref;arabic.lang='ar';arabic.dir='rtl';arabic.textContent=item.arabic;button.type='button';source.href='https://quran.com/'+item.ref.replace(':','/');source.target='_blank';source.rel='noopener noreferrer';
  card.append(title,arabic,meaning,reference,button,source);if(guide)guide.before(card);else section.append(card);rows.push({card,topic:item.topic,item});
 }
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
 const copyStatus=el('p','note deen-dua-copy-status');copyStatus.setAttribute('aria-live','polite');tools.append(copyStatus);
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
 const labels=()=>({...texts[lang()]||texts.fr,faith:extraLabels.faith[lang()]||extraLabels.faith.fr});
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
  const t=labels(),current=category.value||'all';for(const {card,item} of rows){if(!item)continue;const l=Object.hasOwn(texts,lang())?lang():'fr';card.querySelector('h3').textContent=item.title[l];card.querySelector('p:not(.note)').textContent=item.meaning[l];card.querySelector('.note').textContent=extraLabels.ref[l]+' '+item.ref+' — '+extraLabels.note[l];card.querySelector('.deen-dua-source').textContent=extraLabels.source[l];}searchText.textContent=t.search;categoryText.textContent=t.category;clear.textContent=t.clear;copyStatus.textContent='';for(const {card} of rows){const button=card.querySelector('.deen-dua-copy');if(button){clearTimeout(copyTimers.get(button));button.textContent=currentCopyLabels()[0];}}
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
