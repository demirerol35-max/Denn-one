// Enhance the existing five sourced invocations without replacing their Arabic,
// translated meanings, references or copy controls. No network or personal data.
import {DUA_LATIN,LEGACY_DUA_REFS,readDuaFavorites,toggleDuaFavorite} from './duas-preferences.mjs';
import {DAILY_DUAS,DAILY_DUA_TOPICS,dailyDuaUrl,dailyDuaSourceLabel} from './duas-daily.mjs';
import {QURAN_DUAS} from './duas-quran.mjs';
import {mountDuaAudio} from './duas-audio.mjs';
const texts={
 fr:{search:'Rechercher une invocation',category:'Thème',all:'Toutes',knowledge:'Connaissance',wellbeing:'Bien ici-bas et dans l’au-delà',forgiveness:'Pardon',patience:'Patience',family:'Famille',count:'Invocations affichées',empty:'Aucune invocation correspondante.',clear:'Effacer'},
 en:{search:'Search supplications',category:'Topic',all:'All',knowledge:'Knowledge',wellbeing:'Good in this life and the next',forgiveness:'Forgiveness',patience:'Patience',family:'Family',count:'Supplications displayed',empty:'No matching supplications.',clear:'Clear'},
 tr:{search:'Dua ara',category:'Konu',all:'Tümü',knowledge:'İlim',wellbeing:'Dünya ve ahiret iyiliği',forgiveness:'Bağışlanma',patience:'Sabır',family:'Aile',count:'Gösterilen dualar',empty:'Eşleşen dua yok.',clear:'Temizle'},
 de:{search:'Bittgebete suchen',category:'Thema',all:'Alle',knowledge:'Wissen',wellbeing:'Gutes im Diesseits und Jenseits',forgiveness:'Vergebung',patience:'Geduld',family:'Familie',count:'Angezeigte Bittgebete',empty:'Keine passenden Bittgebete.',clear:'Löschen'},
 ar:{search:'ابحث عن دعاء',category:'الموضوع',all:'الكل',knowledge:'العلم',wellbeing:'خير الدنيا والآخرة',forgiveness:'المغفرة',patience:'الصبر',family:'الأسرة',count:'الأدعية المعروضة',empty:'لا توجد أدعية مطابقة.',clear:'مسح'}
};
// Arabic invocation excerpts; meanings are original explanatory paraphrases.
const tr=(fr,en,tr,de,ar)=>({fr,en,tr,de,ar});
export const EXTRA_DUAS=Object.freeze([...QURAN_DUAS,
 {ref:'21:87',topic:'patience',arabic:'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',title:tr('Invocation de Younous','Supplication of Yunus','Yunus peygamberin duası','Bittgebet von Yunus','دعاء يونس'),meaning:tr('Reconnaître l’unicité d’Allah, Le glorifier et reconnaître ses propres torts.','Affirm Allah’s oneness, glorify Him and acknowledge one’s own wrongdoing.','Allah’ın birliğini kabul etmek, O’nu tesbih etmek ve kendi hatasını itiraf etmek.','Allahs Einzigkeit bekennen, Ihn preisen und eigenes Unrecht anerkennen.','الإقرار بتوحيد الله وتنزيهه والاعتراف بظلم النفس.')},
 {ref:'23:118',topic:'forgiveness',arabic:'رَبِّ اغْفِرْ وَارْحَمْ وَأَنْتَ خَيْرُ الرَّاحِمِينَ',title:tr('Demander la miséricorde','Ask for mercy','Merhamet dilemek','Um Barmherzigkeit bitten','طلب الرحمة'),meaning:tr('Implorer le pardon et la miséricorde du Seigneur, le meilleur de ceux qui font miséricorde.','Ask the Lord, the best of those who show mercy, for forgiveness and compassion.','Merhamet edenlerin en hayırlısı olan Rabden bağışlanma ve merhamet dilemek.','Den Herrn, den Besten der Barmherzigen, um Vergebung und Erbarmen bitten.','طلب المغفرة والرحمة من الرب، خير الراحمين.')},
 {ref:'28:24',topic:'wellbeing',arabic:'رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ',title:tr('Invocation de Moussa dans le besoin','Supplication of Musa in need','Musa peygamberin ihtiyaç duası','Bittgebet von Musa in Not','دعاء موسى عند الحاجة'),meaning:tr('Exprimer devant Allah son besoin de tout bien qu’Il accorde.','Express one’s need before Allah for whatever good He grants.','Allah’ın ihsan edeceği her türlü hayra muhtaç olduğunu dile getirmek.','Vor Allah die Bedürftigkeit nach allem Guten ausdrücken, das Er gewährt.','الإقرار بالحاجة إلى كل خير ينزله الله.')},
 {ref:'25:74',topic:'family',arabic:'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',title:tr('Pour le bonheur de sa famille','For family well-being','Ailenin huzuru için','Für das Wohl der Familie','دعاء للأهل والذرية'),meaning:tr('Demander que les époux et les descendants soient une joie, et devenir un exemple pour les personnes pieuses.','Ask for joy through spouses and descendants, and to become an example for those mindful of Allah.','Eşlerin ve neslin göz aydınlığı olmasını ve takva sahiplerine örnek olmayı dilemek.','Um Freude durch Ehepartner und Nachkommen bitten und ein Vorbild für Gottesbewusste sein.','طلب قرة العين في الأزواج والذرية وأن نكون قدوة للمتقين.')},
 {ref:'3:8',topic:'faith',arabic:'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً إِنَّكَ أَنْتَ الْوَهَّابُ',title:tr('Rester ferme dans la foi','Remain steadfast in faith','İmanda sebat etmek','Im Glauben standhaft bleiben','الثبات على الهداية'),meaning:tr('Demander à Allah de préserver les cœurs sur la voie de la guidance et d’accorder Sa miséricorde.','Ask Allah to keep hearts on the path of guidance and grant His mercy.','Allah’tan kalpleri hidayette sabit tutmasını ve rahmetini ihsan etmesini dilemek.','Allah bitten, die Herzen auf dem Weg der Rechtleitung zu bewahren und Seine Barmherzigkeit zu schenken.','سؤال الله الثبات على الهداية وهبة الرحمة.')}
]);
const extraLabels={
 openVerse:tr('Lire dans Deen One','Read in Deen One','Deen One’da oku','In Deen One lesen','اقرأ في Deen One'),
 openVerseNote:tr('Écoute possible dans le lecteur du Coran ; le verset complet peut dépasser cet extrait.','Listen using the Quran reader; the full verse may be longer than this excerpt.','Kur’an okuyucusunda dinlenebilir; ayetin tamamı bu alıntıdan uzun olabilir.','Im Koran-Player anhören; der vollständige Vers kann länger als dieser Auszug sein.','يمكن الاستماع في قارئ القرآن؛ قد تكون الآية الكاملة أطول من هذا المقطع.'),
 verseUnavailable:tr('Le lecteur du Coran est indisponible.','Quran reader unavailable.','Kur’an okuyucusu kullanılamıyor.','Koran-Player nicht verfügbar.','قارئ القرآن غير متاح.'),
 hadith:tr('Hadith — extrait et résumé du sens','Hadith — excerpt and summary of meaning','Hadis — alıntı ve anlam özeti','Hadith — Auszug und sinngemäße Zusammenfassung','حديث — مقتطف وخلاصة المعنى'),
 instruction:tr('Formule conforme à l’enseignement du hadith','Formula based on the hadith’s instruction','Hadisin öğüdüne uygun ifade','Formel gemäß der Anweisung des Hadiths','صيغة موافقة لتوجيه الحديث'),
 compilation:tr('Formulation du recueil — sens résumé ; phonétique OpenDua adaptée (CC BY 4.0)','Collected wording — summary of meaning; adapted OpenDua transliteration (CC BY 4.0)','Derleme lafzı — anlam özeti; uyarlanmış OpenDua okunuşu (CC BY 4.0)','Sammelfassung — sinngemäße Zusammenfassung; angepasste OpenDua Umschrift (CC BY 4.0)','صيغة الحصن — خلاصة المعنى؛ نقل صوتي مقتبس بتصرف من OpenDua (CC BY 4.0)'),
 compilationSource:tr('Consulter le recueil et ses références','Read the collection and its references','Derlemeyi ve kaynaklarını oku','Sammlung und Quellen lesen','قراءة الحصن ومراجعه'),
 hadithSource:tr('Consulter le hadith complet','Read the full hadith','Hadisin tamamını oku','Vollständigen Hadith lesen','قراءة الحديث كاملًا'),
 latin:tr('Afficher la phonétique','Show transliteration','Latin harfleriyle okunuş','Umschrift anzeigen','عرض الكتابة اللاتينية'),
 latinNote:tr('Aide à la lecture approximative ; ne remplace pas l’apprentissage de la prononciation arabe.','Approximate reading aid; not a substitute for learning Arabic pronunciation.','Yaklaşık okuma yardımıdır; Arapça telaffuz öğreniminin yerini tutmaz.','Ungefähre Lesehilfe; ersetzt nicht das Erlernen der arabischen Aussprache.','مساعدة تقريبية للقراءة لا تغني عن تعلم النطق العربي.'),
 favorites:tr('Mes favoris','My favorites','Favorilerim','Meine Favoriten','المفضلة'),
 add:tr('Ajouter aux favoris','Add to favorites','Favorilere ekle','Zu Favoriten hinzufügen','إضافة إلى المفضلة'),
 remove:tr('Retirer des favoris','Remove from favorites','Favorilerden çıkar','Aus Favoriten entfernen','إزالة من المفضلة'),
 saveError:tr('Enregistrement local indisponible.','Local storage unavailable.','Yerel kayıt kullanılamıyor.','Lokales Speichern nicht verfügbar.','الحفظ المحلي غير متاح.'),
 faith:tr('Foi et guidance','Faith and guidance','İman ve hidayet','Glaube und Rechtleitung','الإيمان والهداية'),
 ref:tr('Coran','Quran','Kur’an','Koran','القرآن'),
 note:tr('Passage coranique et résumé du sens','Quranic excerpt and summary of meaning','Kur’an’dan alıntı ve anlam özeti','Koranauszug und sinngemäße Zusammenfassung','مقطع قرآني وخلاصة المعنى')

};
export const DUA_TOPICS=Object.freeze({duasFull0:'knowledge',duasFull3:'wellbeing',duasFull6:'forgiveness',duasFull9:'patience',duasFull12:'family'});
export function normalizeDua(text,lang='fr'){
 return String(text??'').toLocaleLowerCase(Object.hasOwn(texts,lang)?lang:'fr').normalize('NFKD').replace(/\p{M}/gu,'').replace(/\u0640/g,'').replace(/\s+/g,' ').trim();
}
export function matchesDua(text,topic,query,filter,lang){
 return (filter==='all'||topic===filter)&&normalizeDua(query,lang).split(' ').every(word=>normalizeDua(text,lang).includes(word));
}

 // Daily manual remembrance aid, not a measure of worship or recitation accuracy.
 // Targets are reported in Muslim 2691, 2702a and 2726a respectively.
export const DHIKR_TARGETS=Object.freeze({'muslim:2691-praise':100,'muslim:2702a-repent':100,'muslim:2726a-morning':3});
export const DHIKR_STORAGE_KEY='deen-dhikr-daily-v1';
export function dhikrLocalDay(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
export function normalizeDhikrDay(raw,day){
 let input;try{input=typeof raw==='string'&&raw.length<=4096?JSON.parse(raw):null}catch{}
 const counts={};
 for(const [ref,target] of Object.entries(DHIKR_TARGETS)){
  const n=input?.day===day?input?.counts?.[ref]:0;
  counts[ref]=Number.isSafeInteger(n)&&n>=0&&n<=target?n:0;
 }
 return {day,counts};
}
export function changeDhikrDay(state,day,ref,action){
 if(!Object.hasOwn(DHIKR_TARGETS,ref)||!['add','undo','reset'].includes(action))throw Error('Invalid remembrance counter action');
 const next=normalizeDhikrDay(JSON.stringify(state),day),count=next.counts[ref];
 next.counts[ref]=action==='reset'?0:Math.min(DHIKR_TARGETS[ref],Math.max(0,count+(action==='add'?1:-1)));
 return next;
}
const dhikrWords={
 title:tr('Compteur de dhikr','Dhikr counter','Zikir sayacı','Dhikr-Zähler','عداد الذكر'),
 today:tr('Aujourd’hui · comptage manuel','Today · manual count','Bugün · manuel sayım','Heute · manuell zählen','اليوم · عدّ يدوي'),
 add:tr('Compter une répétition','Count one repetition','Bir tekrar say','Eine Wiederholung zählen','عدّ تكرار واحد'),
 undo:tr('Annuler une répétition','Undo one repetition','Bir tekrarı geri al','Eine Wiederholung zurücknehmen','التراجع عن تكرار واحد'),
 reset:tr('Remettre à zéro','Reset','Sıfırla','Zurücksetzen','إعادة التعيين'),
 confirm:tr('Remettre ce compteur du jour à zéro ?','Reset this counter for today?','Bugünkü bu sayaç sıfırlansın mı?','Diesen Tageszähler zurücksetzen?','إعادة عداد اليوم إلى الصفر؟'),
 done:tr('Objectif de comptage atteint','Counting target reached','Sayım hedefine ulaşıldı','Zählziel erreicht','تم بلوغ هدف العدّ'),
 note:tr('Repère tiré du hadith, sans obligation ni mesure de la valeur de votre adoration.','A reference from the hadith, not an obligation or a measure of worship.','Hadisteki sayı bir rehberdir; zorunluluk veya ibadetin değerinin ölçüsü değildir.','Orientierung aus dem Hadith, keine Pflicht und kein Maß für den Wert der Anbetung.','عدد وارد في الحديث للاستئناس، وليس إلزامًا أو مقياسًا لقيمة العبادة.'),
 local:tr('Conservé sur cet appareil pour la journée en cours.','Kept on this device for the current day.','Bugün için bu cihazda saklanır.','Für den aktuellen Tag auf diesem Gerät gespeichert.','محفوظ على هذا الجهاز لليوم الحالي.'),
 session:tr('Stockage indisponible : compteur conservé seulement pendant cette session.','Storage unavailable: count kept only for this session.','Depolama kullanılamıyor: sayaç yalnızca bu oturumda saklanır.','Speicher nicht verfügbar: Zähler nur für diese Sitzung.','التخزين غير متاح: يُحفظ العدّ خلال هذه الجلسة فقط.')
};
export function mountDhikrCounters(section,storage){
 const doc=section.ownerDocument,win=doc.defaultView,panels=[];
 let memory=normalizeDhikrDay(null,dhikrLocalDay()),sessionOnly=!storage;
 const lang=()=>doc.documentElement.lang.split('-')[0];
 const label=key=>dhikrWords[key][lang()]||dhikrWords[key].fr;
 const read=()=>{
  const day=dhikrLocalDay();
  if(!sessionOnly){try{memory=normalizeDhikrDay(storage.getItem(DHIKR_STORAGE_KEY),day)}catch{sessionOnly=true}}
  memory=normalizeDhikrDay(JSON.stringify(memory),day);return memory;
 };
 const el=(tag,cls)=>{const node=doc.createElement(tag);if(cls)node.className=cls;return node};
 const render=()=>{
  const state=read();
  for(const p of panels){
   const count=state.counts[p.ref],target=DHIKR_TARGETS[p.ref],format=new Intl.NumberFormat(lang()||'fr');
   p.title.textContent=label('title');p.today.textContent=label('today');p.note.textContent=label('note');
   p.output.textContent=format.format(count)+' / '+format.format(target);p.progress.max=target;p.progress.value=count;p.progress.setAttribute('aria-label',label('title'));
   p.add.textContent='+1 · '+label('add');p.undo.textContent='−1 · '+label('undo');p.reset.textContent=label('reset');
   p.add.disabled=count>=target;p.undo.disabled=p.reset.disabled=count===0;
   p.done.textContent=count===target?label('done'):'';p.storageNote.textContent=label(sessionOnly?'session':'local');
  }
 };
 const update=(ref,action)=>{
  const state=read();memory=changeDhikrDay(state,state.day,ref,action);
  if(!sessionOnly){try{storage.setItem(DHIKR_STORAGE_KEY,JSON.stringify(memory))}catch{sessionOnly=true}}
  render();
 };
 for(const card of section.querySelectorAll('.deen-dua-entry')){
  const ref=card.dataset.duaRef;if(!Object.hasOwn(DHIKR_TARGETS,ref))continue;
  const panel=el('div','deen-dhikr-panel'),title=el('strong'),today=el('small'),output=el('output','deen-dhikr-count'),progress=el('progress'),actions=el('div','deen-dhikr-actions'),add=el('button','outline deen-dhikr-add'),undo=el('button','outline deen-dhikr-undo'),reset=el('button','outline deen-dhikr-reset'),done=el('small','deen-dhikr-done'),note=el('small'),storageNote=el('small');
  output.setAttribute('aria-live','polite');output.setAttribute('aria-atomic','true');
  add.type=undo.type=reset.type='button';add.onclick=()=>update(ref,'add');undo.onclick=()=>update(ref,'undo');reset.onclick=()=>{if(win?.confirm(label('confirm')))update(ref,'reset')};
  actions.append(add,undo,reset);panel.append(title,today,output,progress,actions,done,note,storageNote);card.append(panel);
  panels.push({ref,title,today,output,progress,add,undo,reset,done,note,storageNote});
 }
 const refresh=()=>{if(!section.hidden)render()};
 new MutationObserver(render).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 new MutationObserver(refresh).observe(section,{attributes:true,attributeFilter:['hidden']});
 win?.addEventListener('storage',e=>{if(e.key===DHIKR_STORAGE_KEY||e.key===null)refresh()});
 win?.addEventListener('focus',refresh);doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)refresh()});
 win?.setInterval(()=>{if(!doc.hidden&&!section.hidden&&memory.day!==dhikrLocalDay())render()},1000);
 render();
}


 // Separate sessions for the two reported after-prayer forms and a free counter.
 // A tap is a manual tally, not evidence of recitation or performance of prayer.
const tasbihStep=(arabic,latin,target)=>Object.freeze({arabic,latin,target});
const tasbihFirst=tasbihStep('سُبْحَانَ اللَّهِ','Subḥān Allāh',33),tasbihSecond=tasbihStep('الْحَمْدُ لِلَّهِ','Al-ḥamdu lillāh',33);
export const TASBIH_SERIES=Object.freeze({
 prayer34:Object.freeze([tasbihFirst,tasbihSecond,tasbihStep('اللَّهُ أَكْبَرُ','Allāhu akbar',34)]),
 prayer99:Object.freeze([tasbihFirst,tasbihSecond,tasbihStep('اللَّهُ أَكْبَرُ','Allāhu akbar',33),tasbihStep('لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ','Lā ilāha illā llāhu waḥdahu lā sharīka lah, lahu l-mulku wa lahu l-ḥamdu wa huwa ʿalā kulli shayʾin qadīr',1)]),
 free:Object.freeze([])
});
export const TASBIH_STORAGE_KEY='deen-tasbih-v1';
export const TASBIH_FREE_LIMIT=999999;
export function tasbihLimit(mode){if(!Object.hasOwn(TASBIH_SERIES,mode))throw Error('Unknown tasbih mode');return mode==='free'?TASBIH_FREE_LIMIT:TASBIH_SERIES[mode].reduce((n,s)=>n+s.target,0)}
export function normalizeTasbih(raw){
 let input;try{input=typeof raw==='string'&&raw.length<=2048?JSON.parse(raw):null}catch{}
 const counts={};
 for(const mode of Object.keys(TASBIH_SERIES)){const n=input?.counts?.[mode];counts[mode]=Number.isSafeInteger(n)&&n>=0&&n<=tasbihLimit(mode)?n:0}
 return {mode:Object.hasOwn(TASBIH_SERIES,input?.mode)?input.mode:'prayer34',counts};
}
export function changeTasbih(state,mode,action){
 if(!Object.hasOwn(TASBIH_SERIES,mode)||!['select','add','undo','reset'].includes(action))throw Error('Invalid tasbih action');
 const next=normalizeTasbih(JSON.stringify(state));next.mode=mode;
 if(action!=='select')next.counts[mode]=action==='reset'?0:Math.min(tasbihLimit(mode),Math.max(0,next.counts[mode]+(action==='add'?1:-1)));
 return next;
}
export function tasbihStage(mode,total){
 const limit=tasbihLimit(mode);
 if(!Number.isSafeInteger(total)||total<0||total>limit)throw Error('Invalid tasbih count');
 if(mode==='free')return {index:0,count:total,step:null,complete:false};
 const steps=TASBIH_SERIES[mode];let remaining=total;
 for(let index=0;index<steps.length;index++){const step=steps[index];if(remaining<step.target)return {index,count:remaining,step,complete:false};remaining-=step.target}
 const step=steps[steps.length-1];return {index:steps.length-1,count:step.target,step,complete:true};
}
const tasbihWords={
 title:tr('Tasbih · chapelet numérique','Tasbih · digital counter','Tesbih · dijital sayaç','Tasbih · digitaler Zähler','التسبيح · عداد رقمي'),
 choose:tr('Choisir une série','Choose a series','Bir seri seç','Eine Reihe wählen','اختر سلسلة'),
 prayer34:tr('Après la prière · 33/33/34','After prayer · 33/33/34','Namazdan sonra · 33/33/34','Nach dem Gebet · 33/33/34','بعد الصلاة · ٣٣/٣٣/٣٤'),
 prayer99:tr('Après la prière · 33/33/33 + formule finale','After prayer · 33/33/33 + final formula','Namazdan sonra · 33/33/33 + son zikir','Nach dem Gebet · 33/33/33 + Schlussformel','بعد الصلاة · ٣٣/٣٣/٣٣ + الذكر الأخير'),
 free:tr('Compteur libre','Free counter','Serbest sayaç','Freier Zähler','عداد حر'),
 step:tr('Étape','Step','Adım','Schritt','المرحلة'),
 total:tr('Total','Total','Toplam','Gesamt','المجموع'),
 done:tr('Série terminée. Recommencer à votre convenance.','Series complete. Restart when you wish.','Seri tamamlandı. Dilediğinizde yeniden başlayın.','Reihe beendet. Nach Wunsch neu beginnen.','اكتملت السلسلة. ابدأ من جديد متى شئت.'),
 freeNote:tr('Aucun nombre religieux imposé ; le plafond est uniquement technique.','No prescribed religious target; the limit is technical only.','Dini bir hedef yoktur; üst sınır yalnızca tekniktir.','Kein religiös vorgegebenes Ziel; die Obergrenze ist rein technisch.','لا عدد ديني مفروض؛ الحد الأقصى تقني فقط.'),
 local:tr('Chaque série reste sur cet appareil jusqu’à sa remise à zéro.','Each series stays on this device until reset.','Her seri sıfırlanana kadar bu cihazda saklanır.','Jede Reihe bleibt bis zum Zurücksetzen auf diesem Gerät.','تبقى كل سلسلة على هذا الجهاز حتى تصفيرها.'),
 resetConfirm:tr('Remettre cette série à zéro ?','Reset this series?','Bu seri sıfırlansın mı?','Diese Reihe zurücksetzen?','تصفير هذه السلسلة؟'),
 source:tr('Source du hadith','Hadith source','Hadis kaynağı','Hadith-Quelle','مصدر الحديث'),
 expand:tr('Plein écran','Full screen','Tam ekran','Vollbild','ملء الشاشة'),
 close:tr('Fermer le plein écran','Close full screen','Tam ekranı kapat','Vollbild schließen','إغلاق ملء الشاشة'),
 vibration:tr('Vibration au toucher','Vibration on tap','Dokununca titreşim','Vibration beim Tippen','الاهتزاز عند اللمس'),
 vibrationUnavailable:tr('Vibration non disponible sur cet appareil.','Vibration unavailable on this device.','Bu cihazda titreşim kullanılamıyor.','Vibration auf diesem Gerät nicht verfügbar.','الاهتزاز غير متاح على هذا الجهاز.')
};
export const TASBIH_HAPTIC_KEY='deen-tasbih-haptic-v1';
export function tasbihVibration(mode,before,after,enabled){
 if(!enabled||after!==before+1)return null;
 const completed=mode!=='free'&&tasbihStage(mode,after).complete;
 const transitioned=mode!=='free'&&tasbihStage(mode,before).index!==tasbihStage(mode,after).index;
 return completed?[30,65,50]:transitioned?[20,45,20]:12;
}
export function mountTasbih(section,storage){
 if(section.querySelector('#deen-tasbih'))return;
 const doc=section.ownerDocument,win=doc.defaultView,el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n};
 let memory=normalizeTasbih(null),sessionOnly=!storage,haptic=false;try{haptic=storage?.getItem(TASBIH_HAPTIC_KEY)==='1'}catch{}
 const lang=()=>doc.documentElement.lang.split('-')[0];
 const label=(key,words=tasbihWords)=>words[key][lang()]||words[key].fr;
 const read=()=>{if(!sessionOnly){try{memory=normalizeTasbih(storage.getItem(TASBIH_STORAGE_KEY))}catch{sessionOnly=true}}return memory};
 const panel=el('details','deen-tasbih'),summary=el('summary'),body=el('div','deen-tasbih-body'),modeLabel=el('label'),modeText=el('span'),mode=el('select'),stepText=el('small'),arabic=el('div','deen-tasbih-arabic'),latin=el('div','deen-tasbih-latin'),count=el('output','deen-tasbih-count'),total=el('small'),progress=el('progress'),actions=el('div','deen-dhikr-actions'),add=el('button','outline deen-tasbih-add'),undo=el('button','outline deen-tasbih-undo'),reset=el('button','outline deen-tasbih-reset'),notice=el('small'),source=el('a'),local=el('small');
 const toolbar=el('div','deen-tasbih-toolbar'),expand=el('button','outline deen-tasbih-expand'),hapticLabel=el('label','deen-tasbih-haptic'),hapticInput=el('input'),hapticText=el('span'),hapticStatus=el('small'),dialog=el('dialog','deen-tasbih-dialog'),heading=el('h2'),close=el('button','outline deen-tasbih-close'),dialogHeader=el('header');
 panel.id='deen-tasbih';mode.id='deen-tasbih-mode';modeLabel.htmlFor=mode.id;
 dialog.id='deen-tasbih-dialog';heading.id='deen-tasbih-dialog-title';dialog.setAttribute('aria-labelledby',heading.id);expand.type=close.type='button';hapticInput.type='checkbox';hapticInput.checked=haptic;hapticLabel.append(hapticInput,hapticText);hapticStatus.setAttribute('aria-live','polite');
 toolbar.append(expand,hapticLabel,hapticStatus);dialogHeader.append(heading,close);dialog.append(dialogHeader);
 for(const key of Object.keys(TASBIH_SERIES)){const option=el('option');option.value=key;mode.append(option)}
 modeLabel.append(modeText,mode);arabic.lang='ar';arabic.dir='rtl';latin.dir='ltr';latin.lang='und-Latn';
 count.setAttribute('aria-live','polite');count.setAttribute('aria-atomic','true');
 add.type=undo.type=reset.type='button';source.target='_blank';source.rel='noopener noreferrer';
 actions.append(undo,reset);body.append(toolbar,modeLabel,stepText,arabic,latin,count,total,progress,add,actions,notice,source,local);panel.append(summary,body);
 section.querySelector('#deen-duas-tools')?.after(panel);section.append(dialog);
 const canVibrate=typeof win?.navigator?.vibrate==='function';
 hapticInput.disabled=!canVibrate;expand.disabled=typeof dialog.showModal!=='function';
 hapticInput.onchange=()=>{haptic=hapticInput.checked;try{storage?.setItem(TASBIH_HAPTIC_KEY,haptic?'1':'0')}catch{};hapticStatus.textContent=''};
 function closeScreen(){if(dialog.open)dialog.close()}
 expand.onclick=()=>{if(dialog.open)return;try{dialog.append(body);dialog.showModal();expand.hidden=true;close.focus()}catch{panel.append(body);expand.hidden=false}};
 close.onclick=closeScreen;
 dialog.addEventListener('close',()=>{panel.append(body);expand.hidden=false;if(!section.hidden&&panel.open)expand.focus()});
 new MutationObserver(()=>{if(section.hidden)closeScreen()}).observe(section,{attributes:true,attributeFilter:['hidden']});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)closeScreen()});
 function render(){
  const state=read(),key=state.mode,n=state.counts[key],stage=tasbihStage(key,n),free=key==='free',format=new Intl.NumberFormat(lang()||'fr');
  summary.textContent=heading.textContent=label('title');expand.textContent=label('expand');close.textContent=label('close');hapticText.textContent=label('vibration');if(!canVibrate)hapticStatus.textContent=label('vibrationUnavailable');modeText.textContent=label('choose');for(const opt of mode.options)opt.textContent=label(opt.value);mode.value=key;
  stepText.hidden=arabic.hidden=latin.hidden=progress.hidden=total.hidden=source.hidden=free;
  stepText.textContent=free?'':label('step')+' '+format.format(stage.index+1)+' / '+format.format(TASBIH_SERIES[key].length);
  arabic.textContent=stage.step?.arabic||'';latin.textContent=stage.step?.latin||'';
  count.textContent=free?format.format(n):format.format(stage.count)+' / '+format.format(stage.step.target);
  total.textContent=label('total')+' '+format.format(n)+' / '+format.format(tasbihLimit(key));progress.max=tasbihLimit(key);progress.value=n;progress.setAttribute('aria-label',label('total'));
  add.textContent='+1 · '+label('add',dhikrWords);undo.textContent='−1 · '+label('undo',dhikrWords);reset.textContent=label('reset',dhikrWords);
  add.disabled=n>=tasbihLimit(key);undo.disabled=reset.disabled=n===0;body.classList.toggle('deen-tasbih-complete',stage.complete);
  notice.textContent=free?label('freeNote'):stage.complete?label('done'):label('note',dhikrWords);
  if(!free){source.href=key==='prayer34'?'https://sunnah.com/muslim:596a':'https://sunnah.com/muslim:597a';source.textContent=label('source')+' · '+(key==='prayer34'?'Muslim 596a':'Muslim 597a')}else source.removeAttribute('href');
  local.textContent=sessionOnly?label('session',dhikrWords):label('local');
 }
 function update(key,action){const state=read(),before=state.counts[key];memory=changeTasbih(state,key,action);if(!sessionOnly){try{storage.setItem(TASBIH_STORAGE_KEY,JSON.stringify(memory))}catch{sessionOnly=true}}if(action==='add'&&canVibrate){const pattern=tasbihVibration(key,before,memory.counts[key],haptic);if(pattern!==null){try{if(!win.navigator.vibrate(pattern))hapticStatus.textContent=label('vibrationUnavailable')}catch{hapticStatus.textContent=label('vibrationUnavailable')}}}render()}
 mode.onchange=()=>update(mode.value,'select');add.onclick=()=>update(read().mode,'add');undo.onclick=()=>update(read().mode,'undo');reset.onclick=()=>{if(win?.confirm(label('resetConfirm')))update(read().mode,'reset')};
 new MutationObserver(render).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 new MutationObserver(()=>{if(!section.hidden)render()}).observe(section,{attributes:true,attributeFilter:['hidden']});
 win?.addEventListener('storage',e=>{if(e.key===TASBIH_STORAGE_KEY||e.key===null)render()});win?.addEventListener('focus',render);
 render();
}


 // Personal morning/evening reading lists. A manual check is not a religious ruling
 // or evidence that a prescribed number of repetitions was completed.
export const DHIKR_ROUTINE_KEY='deen-dhikr-routines-v1';
const routineShared=['muslim:2691-praise','muslim:2702a-repent','bukhari:6306-forgiveness','muslim:2708a-stay','bukhari:6406-praise'];
export const ROUTINE_OPTIONS=Object.freeze({
 morning:Object.freeze(['muslim:2723b-morning','muslim:2726a-morning',...routineShared]),
 evening:Object.freeze(['muslim:2723a-evening','muslim:2723c-night',...routineShared])
});
const ROUTINE_DEFAULTS=Object.freeze({morning:Object.freeze(['muslim:2723b-morning','muslim:2726a-morning']),evening:Object.freeze(['muslim:2723a-evening'])});
const routineItems=new Map(DAILY_DUAS.map(item=>[item.ref,item]));
export function normalizeRoutine(raw,day){
 let input;try{input=typeof raw==='string'&&raw.length<=4096?JSON.parse(raw):null}catch{}
 const selected={},done={};
 for(const period of Object.keys(ROUTINE_OPTIONS)){
  const valid=ROUTINE_OPTIONS[period];
  const selection=Array.isArray(input?.selected?.[period])?input.selected[period]:ROUTINE_DEFAULTS[period];
  selected[period]=valid.filter(ref=>selection.includes(ref));
  const checked=input?.day===day&&Array.isArray(input?.done?.[period])?input.done[period]:[];
  done[period]=selected[period].filter(ref=>checked.includes(ref));
 }
 return {day,selected,done};
}
export function changeRoutine(state,day,period,ref,action){
 if(!Object.hasOwn(ROUTINE_OPTIONS,period)||!ROUTINE_OPTIONS[period].includes(ref)||!['select','check'].includes(action))throw Error('Invalid routine action');
 const next=normalizeRoutine(JSON.stringify(state),day);
 if(action==='select'){
  next.selected[period]=next.selected[period].includes(ref)?next.selected[period].filter(x=>x!==ref):[...next.selected[period],ref];
  next.done[period]=next.done[period].filter(x=>next.selected[period].includes(x));
 }else if(next.selected[period].includes(ref)){
  next.done[period]=next.done[period].includes(ref)?next.done[period].filter(x=>x!==ref):[...next.done[period],ref];
 }
 return normalizeRoutine(JSON.stringify(next),day);
}
const routineWords={
 title:tr('Mes routines de dhikr','My dhikr routines','Zikir rutinlerim','Meine Dhikr-Routinen','أورادي الشخصية'),
 morning:tr('Matin','Morning','Sabah','Morgen','الصباح'),
 evening:tr('Soir','Evening','Akşam','Abend','المساء'),
 customize:tr('Personnaliser cette routine','Customize this routine','Bu rutini özelleştir','Diese Routine anpassen','تخصيص هذا الورد'),
 optional:tr('Liste personnelle facultative. Les ajouts ne sont pas des prescriptions propres à ce moment de la journée.','Optional personal list. Additions are not prescriptions specific to this time of day.','İsteğe bağlı kişisel liste. Eklenenler bu vakte özgü dini bir öneri değildir.','Freiwillige persönliche Liste. Ergänzungen sind keine besonderen Vorschriften für diese Tageszeit.','قائمة شخصية اختيارية، والإضافات ليست أذكارًا مخصوصة بهذا الوقت.'),
 check:tr('Marquer comme lu','Mark as read','Okundu olarak işaretle','Als gelesen markieren','وضع علامة تمت القراءة'),
 empty:tr('Aucune invocation sélectionnée. Personnalisez votre liste.','No supplications selected. Customize your list.','Dua seçilmedi. Listenizi özelleştirin.','Keine Bittgebete ausgewählt. Liste anpassen.','لم يتم اختيار دعاء. خصص قائمتك.'),
 today:tr('Lu aujourd’hui','Read today','Bugün okunan','Heute gelesen','المقروء اليوم'),
 storage:tr('Sélection conservée sur cet appareil ; les coches sont remises à zéro chaque jour.','Selection kept on this device; checkmarks reset each day.','Seçim cihazda saklanır; işaretler her gün sıfırlanır.','Auswahl bleibt auf diesem Gerät; Häkchen werden täglich zurückgesetzt.','تحفظ الاختيارات على هذا الجهاز وتصفّر العلامات كل يوم.')
};
export function mountDhikrRoutines(section,storage){
 if(section.querySelector('#deen-dhikr-routines'))return;
 const doc=section.ownerDocument,win=doc.defaultView,el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n};
 let memory=normalizeRoutine(null,dhikrLocalDay()),sessionOnly=!storage;
 const lang=()=>doc.documentElement.lang.split('-')[0];
 const label=key=>routineWords[key][lang()]||routineWords[key].fr;
 const local=row=>row[lang()]||row.fr;
 function read(){
  const day=dhikrLocalDay();
  if(!sessionOnly){try{memory=normalizeRoutine(storage.getItem(DHIKR_ROUTINE_KEY),day)}catch{sessionOnly=true}}
  memory=normalizeRoutine(JSON.stringify(memory),day);return memory;
 }
 const panel=el('details','deen-routines'),summary=el('summary'),note=el('p'),storageNote=el('small'),groups=[];
 panel.id='deen-dhikr-routines';panel.append(summary,note);
 for(const period of Object.keys(ROUTINE_OPTIONS)){
  const group=el('section','deen-routine-group'),title=el('h3'),status=el('output'),progress=el('progress'),empty=el('small'),items=el('div','deen-routine-items'),settings=el('details','deen-routine-settings'),settingsTitle=el('summary'),choices=el('div','deen-routine-choices'),rows=[];
  group.dataset.routinePeriod=period;status.setAttribute('aria-live','polite');settings.append(settingsTitle,choices);
  for(const ref of ROUTINE_OPTIONS[period]){
   const item=routineItems.get(ref);if(!item)continue;
   const choice=el('label'),select=el('input'),choiceText=el('span'),row=el('div','deen-routine-entry'),name=el('strong'),arabic=el('div','deen-routine-arabic'),latin=el('small'),meaning=el('small'),source=el('a'),checkLabel=el('label'),check=el('input'),checkText=el('span');
   select.type=check.type='checkbox';select.dataset.routineRef=ref;check.dataset.routineRef=ref;
   select.onchange=()=>update(period,ref,'select');check.onchange=()=>update(period,ref,'check');
   arabic.lang='ar';arabic.dir='rtl';arabic.textContent=item.arabic;latin.dir='ltr';latin.lang='und-Latn';latin.textContent=item.latin;
   source.href=dailyDuaUrl(item);source.target='_blank';source.rel='noopener noreferrer';source.textContent=dailyDuaSourceLabel(item,lang());
   choice.append(select,choiceText);checkLabel.append(check,checkText);row.append(name,arabic,latin,meaning,source,checkLabel);choices.append(choice);items.append(row);rows.push({ref,item,row,name,meaning,select,choiceText,check,checkText});
  }
  group.append(title,status,progress,empty,items,settings);panel.append(group);groups.push({period,title,status,progress,empty,settingsTitle,rows});
 }
 panel.append(storageNote);section.querySelector('#deen-tasbih')?.after(panel);
 function render(){
  const state=read(),format=new Intl.NumberFormat(lang()||'fr');
  summary.textContent=label('title');note.textContent=label('optional');storageNote.textContent=sessionOnly?(dhikrWords.session[lang()]||dhikrWords.session.fr):label('storage');
  for(const g of groups){
   const selected=state.selected[g.period],done=state.done[g.period];
   g.title.textContent=label(g.period);g.settingsTitle.textContent=label('customize');g.status.textContent=label('today')+' : '+format.format(done.length)+' / '+format.format(selected.length);g.progress.max=Math.max(1,selected.length);g.progress.value=done.length;g.progress.hidden=selected.length===0;g.progress.setAttribute('aria-label',label('today'));g.empty.hidden=selected.length>0;g.empty.textContent=label('empty');
   for(const r of g.rows){r.name.textContent=r.choiceText.textContent=local(r.item.title);r.meaning.textContent=local(r.item.meaning);r.checkText.textContent=label('check');r.select.checked=selected.includes(r.ref);r.row.hidden=!r.select.checked;r.check.checked=done.includes(r.ref)}
  }
 }
 function update(period,ref,action){const state=read();memory=changeRoutine(state,state.day,period,ref,action);if(!sessionOnly){try{storage.setItem(DHIKR_ROUTINE_KEY,JSON.stringify(memory))}catch{sessionOnly=true}}render()}
 new MutationObserver(render).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 new MutationObserver(()=>{if(!section.hidden)render()}).observe(section,{attributes:true,attributeFilter:['hidden']});
 win?.addEventListener('storage',e=>{if(e.key===DHIKR_ROUTINE_KEY||e.key===null)render()});
 win?.addEventListener('focus',render);doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)render()});
 win?.setInterval(()=>{if(!doc.hidden&&!section.hidden&&memory.day!==dhikrLocalDay())render()},1000);
 render();
}


const reminderWords={
 title:tr('Rappels de dhikr','Dhikr reminders','Zikir hatırlatmaları','Dhikr-Erinnerungen','تذكيرات الأذكار'),
 save:tr('Enregistrer les rappels','Save reminders','Hatırlatmaları kaydet','Erinnerungen speichern','حفظ التذكيرات'),
 unsupported:tr('Les rappels en arrière-plan sont disponibles dans l’application Android compatible.','Background reminders are available in the compatible Android app.','Arka plan hatırlatmaları uyumlu Android uygulamasında kullanılabilir.','Hintergrunderinnerungen sind in der kompatiblen Android-App verfügbar.','تتوفر تذكيرات الخلفية في تطبيق أندرويد المتوافق.'),
 pending:tr('Vérification…','Checking…','Kontrol ediliyor…','Wird geprüft…','جارٍ التحقق…'),
 off:tr('Rappels désactivés','Reminders off','Hatırlatmalar kapalı','Erinnerungen aus','التذكيرات متوقفة'),
 active:tr('Rappels Android enregistrés','Android reminders saved','Android hatırlatmaları kaydedildi','Android-Erinnerungen gespeichert','تم حفظ تذكيرات أندرويد'),
 blocked:tr('Notifications bloquées dans Android. Vérifiez les autorisations.','Notifications blocked in Android. Check permissions.','Android bildirimleri engellendi. İzinleri kontrol edin.','Android-Benachrichtigungen blockiert. Berechtigungen prüfen.','الإشعارات محظورة في أندرويد. تحقق من الأذونات.'),
 delayed:tr('Rappels enregistrés ; Android peut les retarder.','Reminders saved; Android may delay them.','Hatırlatmalar kaydedildi; Android geciktirebilir.','Erinnerungen gespeichert; Android kann sie verzögern.','تم الحفظ؛ قد يؤخر أندرويد التذكيرات.'),
 failed:tr('Impossible de confirmer la programmation. Réessayez.','Could not confirm scheduling. Try again.','Planlama doğrulanamadı. Tekrar deneyin.','Planung nicht bestätigt. Erneut versuchen.','تعذر تأكيد الجدولة. حاول مرة أخرى.'),
 note:tr('Heures locales du téléphone, à choisir librement. Aucun lien avec les horaires de prière.','Choose local phone times freely. Independent of prayer times.','Telefonun yerel saatlerini serbestçe seçin. Namaz vakitlerinden bağımsızdır.','Lokale Gerätezeiten frei wählen. Unabhängig von Gebetszeiten.','اختر أوقات الهاتف المحلية بحرية، مستقلة عن مواقيت الصلاة.')
};
export function mountDhikrReminders(section){
 const doc=section.ownerDocument,win=doc.defaultView,el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n};
 const bridge=win?.DeenOneDhikr,available=typeof bridge?.postMessage==='function',panel=el('details','deen-dhikr-reminders'),summary=el('summary'),note=el('small'),form=el('div','deen-dhikr-reminder-controls'),status=el('small'),save=el('button','outline');
 panel.id='deen-dhikr-reminders';status.setAttribute('role','status');save.type='button';form.hidden=!available;panel.append(summary,note,form,status);section.querySelector('#deen-dhikr-routines')?.after(panel);
 const rows={},periods=['morning','evening'];let busy=false,id=0,timer,statusKey=available?'pending':'unsupported',ready=false;
 const lang=()=>doc.documentElement.lang.split('-')[0];
 const label=(key,words=reminderWords)=>words[key][lang()]||words[key].fr;
 for(const period of periods){const row=el('div','deen-dhikr-reminder-row'),l=el('label'),check=el('input'),name=el('span'),time=el('input');check.type='checkbox';time.type='time';time.required=true;time.value=period==='morning'?'07:00':'19:00';l.append(check,name);row.append(l,time);form.append(row);rows[period]={check,name,time};check.onchange=render}
 form.append(save);
 function render(){
  summary.textContent=label('title');note.textContent=label('note');save.textContent=label('save');status.textContent=label(statusKey);
  for(const period of periods){const r=rows[period];r.name.textContent=label(period,routineWords);r.time.setAttribute('aria-label',r.name.textContent);r.check.disabled=busy||!ready;r.time.disabled=busy||!ready||!r.check.checked}
  save.disabled=busy||!ready;
 }
 function request(type,payload){
  if(!available||busy)return;busy=true;statusKey='pending';const token=++id;render();
  timer=win.setTimeout(()=>{if(id===token){busy=false;statusKey='failed';render()}},60000);
  try{bridge.postMessage(JSON.stringify({id:token,type,payload}))}catch{win.clearTimeout(timer);busy=false;statusKey='failed';render()}
 }
 if(available){
  bridge.onmessage=event=>{
   let r;try{r=JSON.parse(event.data)}catch{return}if(!busy||r.id!==id)return;
   win.clearTimeout(timer);busy=false;
   if(!r.ok||!r.plan){statusKey='failed';render();return}
   ready=true;
   for(const period of periods){const p=r.plan[period];if(p){rows[period].check.checked=p.enabled===true;rows[period].time.value=p.time}}
   statusKey=!periods.some(p=>rows[p].check.checked)?'off':!r.allowed?'blocked':!r.scheduled?'failed':!r.exact?'delayed':'active';render();
  };
  save.onclick=()=>{const payload={language:['fr','en','tr','de','ar'].includes(lang())?lang():'fr'};for(const period of periods){const r=rows[period];if(!r.time.validity.valid)return;payload[period]={enabled:r.check.checked,time:r.time.value}}request('save',payload)};
  panel.addEventListener('toggle',()=>{if(panel.open&&!busy&&!ready)request('get')});
 }
 new MutationObserver(render).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});render();
}

export function mountDuas(section){
 if(!section||section.querySelector('#deen-duas-tools'))return;
 const doc=section.ownerDocument,rows=[...section.querySelectorAll(':scope > .card')].map(card=>({card,topic:DUA_TOPICS[card.querySelector('h3')?.dataset.i18n]})).filter(x=>x.topic);
 if(!rows.length)return;
 const el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n};
 const guide=section.querySelector('[data-i18n="duasFull15"]')?.closest('.card');
 for(const item of [...EXTRA_DUAS,...DAILY_DUAS]){
  const card=el('div','card'),title=el('h3'),arabic=el('div','arabic'),meaning=el('p'),reference=el('p','note'),button=el('button','outline deen-dua-copy');
  card.dataset.duaRef=item.ref;arabic.lang='ar';arabic.dir='rtl';arabic.textContent=item.arabic;button.type='button';card.dataset.duaType=item.compilation?'compilation':item.source?'hadith':'quran';card.append(title,arabic,meaning,reference,button);if(item.source){const source=el('a','deen-dua-source');source.href=dailyDuaUrl(item);source.target='_blank';source.rel='noopener noreferrer';card.append(source)}if(guide)guide.before(card);else section.append(card);rows.push({card,topic:item.topic,item});
 }
 const tools=el('div','deen-duas-tools');tools.id='deen-duas-tools';
 const searchLabel=el('label'),searchText=el('span'),search=el('input');search.type='search';search.maxLength=120;search.id='deen-duas-search';searchLabel.htmlFor=search.id;searchLabel.append(searchText,search);
 const categoryLabel=el('label'),categoryText=el('span'),category=el('select');category.id='deen-duas-category';categoryLabel.htmlFor=category.id;categoryLabel.append(categoryText,category);
 const clear=el('button','outline');clear.type='button';
 const latinLabel=el('label','deen-dua-toggle'),latin=el('input'),latinText=el('span');latin.type='checkbox';latin.id='deen-duas-latin';latinLabel.append(latin,latinText);
 const favoriteLabel=el('label','deen-dua-toggle'),favoriteOnly=el('input'),favoriteText=el('span');favoriteOnly.type='checkbox';favoriteOnly.id='deen-duas-favorites';favoriteLabel.append(favoriteOnly,favoriteText);
 const latinNote=el('p','note deen-dua-latin-note');latinNote.hidden=true;let storage;try{storage=globalThis.localStorage}catch{}
 const status=el('p','note');status.setAttribute('role','status');
 tools.append(searchLabel,categoryLabel,clear,latinLabel,favoriteLabel,latinNote,status);section.querySelector('h2')?.after(tools);
 for(const {card,topic} of rows){card.dataset.duaTopic=topic;card.classList.add('deen-dua-entry');card.dataset.duaRef=card.dataset.duaRef||LEGACY_DUA_REFS[card.querySelector('h3')?.dataset.i18n];card.dataset.duaType=card.dataset.duaType||'quran';const badge=el('small','deen-dua-topic');card.prepend(badge);const phonetic=el('div','deen-dua-phonetic');phonetic.dir='ltr';phonetic.lang='und-Latn';phonetic.textContent=DUA_LATIN[card.dataset.duaRef]||'';phonetic.hidden=true;card.querySelector('.arabic')?.after(phonetic);const favorite=el('button','outline deen-dua-favorite');favorite.type='button';favorite.onclick=()=>{try{toggleDuaFavorite(storage,card.dataset.duaRef);apply()}catch{copyStatus.textContent=localExtra('saveError')}};card.append(favorite);if(card.dataset.duaType==='quran'){const open=el('button','outline deen-dua-open-verse'),note=el('small','deen-dua-verse-note');open.type='button';open.onclick=()=>{const form=doc.getElementById('quran-reference-search'),input=form?.querySelector('input'),submit=form?.querySelector('button[type=submit]'),tab=doc.querySelector('[data-tab="quran"]');if(!input||!submit||submit.disabled||!tab||!/^\d{1,3}:\d{1,3}$/.test(card.dataset.duaRef)){copyStatus.textContent=localExtra('verseUnavailable');return}tab.click();for(let parent=form.parentElement;parent;parent=parent.parentElement){if(parent.tagName==='DETAILS')parent.open=true}input.value=card.dataset.duaRef;form.requestSubmit(submit)};card.append(open,note)}}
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
 const localExtra=key=>extraLabels[key][lang()]||extraLabels[key].fr;
 const labels=()=>({...texts[lang()]||texts.fr,faith:localExtra('faith'),...Object.fromEntries(Object.entries(DAILY_DUA_TOPICS).map(([key,row])=>[key,row[lang()]||row.fr]))});
 function apply(){
  let count=0;const t=labels(),favorites=readDuaFavorites(storage);latinNote.hidden=!latin.checked;
  for(const {card,topic} of rows){
   card.querySelector('.deen-dua-topic').textContent=t[topic];const saved=favorites.includes(card.dataset.duaRef),button=card.querySelector('.deen-dua-favorite');button.setAttribute('aria-pressed',String(saved));button.textContent=(saved?'★ ':'☆ ')+localExtra(saved?'remove':'add');card.querySelector('.deen-dua-phonetic').hidden=!latin.checked;
   const content=[card.querySelector('h3')?.textContent,card.querySelector('.arabic')?.textContent,card.querySelector('p:not(.note)')?.textContent,card.querySelector('.note')?.textContent,t[topic],DUA_LATIN[card.dataset.duaRef]].join(' ');
   card.hidden=(favoriteOnly.checked&&!saved)||!matchesDua(content,topic,search.value,category.value,lang());if(!card.hidden)count++;
  }
  status.textContent=count?t.count+' : '+count+' / '+rows.length:t.empty;
 }
 function translate(){
  const t=labels(),current=category.value||'all';for(const {card,item} of rows){if(!item)continue;const l=Object.hasOwn(texts,lang())?lang():'fr';card.querySelector('h3').textContent=item.title[l];card.querySelector('p:not(.note)').textContent=item.meaning[l];if(item.source){card.querySelector('.note').textContent=dailyDuaSourceLabel(item,l)+' — '+localExtra(item.compilation?'compilation':item.instruction?'instruction':'hadith');card.querySelector('.deen-dua-source').textContent=localExtra(item.compilation?'compilationSource':'hadithSource');}else{card.querySelector('.note').textContent=extraLabels.ref[l]+' '+item.ref+' — '+extraLabels.note[l];}}latinText.textContent=localExtra('latin');favoriteText.textContent=localExtra('favorites');latinNote.textContent=localExtra('latinNote');searchText.textContent=t.search;categoryText.textContent=t.category;clear.textContent=t.clear;copyStatus.textContent='';for(const {card} of rows){const button=card.querySelector('.deen-dua-copy');if(button){clearTimeout(copyTimers.get(button));button.textContent=currentCopyLabels()[0];}const verse=card.querySelector('.deen-dua-open-verse');if(verse){verse.textContent=localExtra('openVerse');card.querySelector('.deen-dua-verse-note').textContent=localExtra('openVerseNote');}}
  category.replaceChildren(...['all',...new Set(rows.map(x=>x.topic))].map(key=>{const option=el('option');option.value=key;option.textContent=t[key];return option}));
  category.value=current;apply();
 }
 search.addEventListener('input',apply);category.addEventListener('change',apply);clear.addEventListener('click',()=>{search.value='';category.value='all';favoriteOnly.checked=false;apply();search.focus()});latin.addEventListener('change',apply);favoriteOnly.addEventListener('change',apply);new MutationObserver(()=>{if(!section.hidden)apply()}).observe(section,{attributes:true,attributeFilter:['hidden']});globalThis.addEventListener?.('storage',apply);
 new MutationObserver(translate).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 // Existing language code may update text after changing lang.
 queueMicrotask(apply);
 translate();
 mountDuaAudio(section);
 mountDhikrCounters(section,storage);
 mountTasbih(section,storage);
 mountDhikrRoutines(section,storage);
 mountDhikrReminders(section);
}
if(typeof document!=='undefined')mountDuas(document.getElementById('duas'));
