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


// Original explanatory summaries; selection of Ibn Uthaymin (81 Quran, 18 Sunnah).
// Not a fixed enumeration authenticated from the Prophet. See docs/allah-names-sources.md.
export const ALLAH_NAMES=Object.freeze([
 {
  "id": "allah",
  "arabic": "اللَّه",
  "latin": "Allah",
  "ref": "59:22",
  "meaning": {
   "fr": "Le seul digne d’adoration, sans associé.",
   "en": "The only One worthy of worship, without partner.",
   "tr": "Ortağı olmayan, ibadete layık tek ilah.",
   "de": "Der einzig Anbetungswürdige ohne Teilhaber.",
   "ar": "المعبود بحق وحده لا شريك له."
  }
 },
 {
  "id": "rahman",
  "arabic": "الرَّحْمَٰن",
  "latin": "Ar-Raḥmān",
  "ref": "59:22",
  "meaning": {
   "fr": "Sa miséricorde embrasse la création.",
   "en": "His mercy encompasses creation.",
   "tr": "Rahmeti bütün yaratılmışları kuşatır.",
   "de": "Seine Barmherzigkeit umfasst die Schöpfung.",
   "ar": "وسعت رحمته الخلق."
  }
 },
 {
  "id": "rahim",
  "arabic": "الرَّحِيم",
  "latin": "Ar-Raḥīm",
  "ref": "59:22",
  "meaning": {
   "fr": "Il accorde abondamment Sa miséricorde.",
   "en": "He bestows abundant mercy.",
   "tr": "Bol merhamet ihsan eder.",
   "de": "Er gewährt reichlich Barmherzigkeit.",
   "ar": "ذو الرحمة الواصلة إلى عباده."
  }
 },
 {
  "id": "malik",
  "arabic": "الْمَلِك",
  "latin": "Al-Malik",
  "ref": "59:23",
  "meaning": {
   "fr": "Sa souveraineté est parfaite et absolue.",
   "en": "His sovereignty is perfect and absolute.",
   "tr": "Hükümranlığı eksiksiz ve mutlaktır.",
   "de": "Seine Herrschaft ist vollkommen und absolut.",
   "ar": "له الملك التام المطلق."
  }
 },
 {
  "id": "quddus",
  "arabic": "الْقُدُّوس",
  "latin": "Al-Quddūs",
  "ref": "59:23",
  "meaning": {
   "fr": "Il est exempt de toute imperfection.",
   "en": "He is free of every imperfection.",
   "tr": "Her türlü eksiklikten münezzehtir.",
   "de": "Er ist frei von jeder Unvollkommenheit.",
   "ar": "منزه عن كل نقص."
  }
 },
 {
  "id": "salam",
  "arabic": "السَّلَام",
  "latin": "As-Salām",
  "ref": "59:23",
  "meaning": {
   "fr": "Il est exempt de défaut et accorde la paix.",
   "en": "He is free of defect and grants peace.",
   "tr": "Kusurdan münezzehtir ve esenlik verir.",
   "de": "Er ist frei von Mängeln und schenkt Frieden.",
   "ar": "السالم من كل نقص وواهب السلام."
  }
 },
 {
  "id": "mumin",
  "arabic": "الْمُؤْمِن",
  "latin": "Al-Muʾmin",
  "ref": "59:23",
  "meaning": {
   "fr": "Il accorde la sécurité et confirme la vérité.",
   "en": "He grants security and confirms truth.",
   "tr": "Güven verir ve hakkı doğrular.",
   "de": "Er gewährt Sicherheit und bestätigt die Wahrheit.",
   "ar": "يمنح الأمن ويصدق الحق."
  }
 },
 {
  "id": "muhaymin",
  "arabic": "الْمُهَيْمِن",
  "latin": "Al-Muhaymin",
  "ref": "59:23",
  "meaning": {
   "fr": "Il veille sur toute chose et rien ne Lui échappe.",
   "en": "He watches over all things; nothing escapes Him.",
   "tr": "Her şeyi gözetir, hiçbir şey O’ndan gizli kalmaz.",
   "de": "Er wacht über alles; nichts entgeht Ihm.",
   "ar": "الرقيب على كل شيء لا يغيب عنه شيء."
  }
 },
 {
  "id": "aziz",
  "arabic": "الْعَزِيز",
  "latin": "Al-ʿAzīz",
  "ref": "59:23",
  "meaning": {
   "fr": "Sa puissance est invincible.",
   "en": "His might is invincible.",
   "tr": "Kudreti yenilmezdir.",
   "de": "Seine Macht ist unüberwindlich.",
   "ar": "له العزة التي لا تغلب."
  }
 },
 {
  "id": "jabbar",
  "arabic": "الْجَبَّار",
  "latin": "Al-Jabbār",
  "ref": "59:23",
  "meaning": {
   "fr": "Sa puissance domine et Il restaure ce qui est brisé.",
   "en": "His might prevails and He restores what is broken.",
   "tr": "Kudreti üstündür ve kırılmış olanı onarır.",
   "de": "Seine Macht setzt sich durch; Er richtet Zerbrochenes auf.",
   "ar": "القاهر الذي يجبر الكسير."
  }
 },
 {
  "id": "mutakabbir",
  "arabic": "الْمُتَكَبِّر",
  "latin": "Al-Mutakabbir",
  "ref": "59:23",
  "meaning": {
   "fr": "La grandeur suprême Lui appartient seul.",
   "en": "Supreme greatness belongs to Him alone.",
   "tr": "Mutlak büyüklük yalnız O’na aittir.",
   "de": "Die höchste Größe gebührt Ihm allein.",
   "ar": "له وحده الكبرياء."
  }
 },
 {
  "id": "khaliq",
  "arabic": "الْخَالِق",
  "latin": "Al-Khāliq",
  "ref": "59:24",
  "meaning": {
   "fr": "Il est le Créateur de toute chose.",
   "en": "He is the Creator of all things.",
   "tr": "Her şeyin yaratıcısıdır.",
   "de": "Er ist der Schöpfer aller Dinge.",
   "ar": "خالق كل شيء."
  }
 },
 {
  "id": "bari",
  "arabic": "الْبَارِئ",
  "latin": "Al-Bāriʾ",
  "ref": "59:24",
  "meaning": {
   "fr": "Il fait exister les créatures selon Sa volonté.",
   "en": "He brings creatures into being according to His will.",
   "tr": "Yaratılmışları iradesine göre var eder.",
   "de": "Er bringt die Geschöpfe nach Seinem Willen hervor.",
   "ar": "يبرأ الخلق على ما يشاء."
  }
 },
 {
  "id": "musawwir",
  "arabic": "الْمُصَوِّر",
  "latin": "Al-Muṣawwir",
  "ref": "59:24",
  "meaning": {
   "fr": "Il donne aux créatures leurs formes.",
   "en": "He gives creatures their forms.",
   "tr": "Yaratılmışlara şekillerini verir.",
   "de": "Er gibt den Geschöpfen ihre Gestalt.",
   "ar": "يصور المخلوقات كيف يشاء."
  }
 },
 {
  "id": "hakim",
  "arabic": "الْحَكِيم",
  "latin": "Al-Ḥakīm",
  "ref": "59:24",
  "meaning": {
   "fr": "Sa sagesse est parfaite dans Ses actes et décisions.",
   "en": "His wisdom is perfect in His acts and judgments.",
   "tr": "Fiillerinde ve hükümlerinde hikmeti eksiksizdir.",
   "de": "Seine Weisheit ist in Seinen Taten und Urteilen vollkommen.",
   "ar": "كامل الحكمة في أفعاله وأحكامه."
  }
 },
 {
  "id": "hayy",
  "arabic": "الْحَيّ",
  "latin": "Al-Ḥayy",
  "ref": "2:255",
  "meaning": {
   "fr": "Sa vie est parfaite et ne connaît pas la mort.",
   "en": "His life is perfect and never ends.",
   "tr": "Hayatı eksiksizdir, ölümü yoktur.",
   "de": "Sein Leben ist vollkommen und endet nie.",
   "ar": "له الحياة الكاملة التي لا يلحقها موت."
  }
 },
 {
  "id": "qayyum",
  "arabic": "الْقَيُّوم",
  "latin": "Al-Qayyūm",
  "ref": "2:255",
  "meaning": {
   "fr": "Il subsiste par Lui-même et soutient toute chose.",
   "en": "He is self-sustaining and sustains all things.",
   "tr": "Kendi zatıyla kaimdir ve her şeyi ayakta tutar.",
   "de": "Er besteht aus sich selbst und erhält alles.",
   "ar": "القائم بنفسه المقيم لكل شيء."
  }
 },
 {
  "id": "ali",
  "arabic": "الْعَلِيّ",
  "latin": "Al-ʿAliyy",
  "ref": "2:255",
  "meaning": {
   "fr": "Il possède une élévation et une grandeur parfaites.",
   "en": "His exaltedness and greatness are perfect.",
   "tr": "Yüceliği ve büyüklüğü eksiksizdir.",
   "de": "Seine Erhabenheit und Größe sind vollkommen.",
   "ar": "له العلو الكامل."
  }
 },
 {
  "id": "azim",
  "arabic": "الْعَظِيم",
  "latin": "Al-ʿAẓīm",
  "ref": "2:255",
  "meaning": {
   "fr": "Sa majesté dépasse tout ce que nous concevons.",
   "en": "His majesty surpasses all we can conceive.",
   "tr": "Azameti kavrayışımızın ötesindedir.",
   "de": "Seine Majestät übersteigt unser Begreifen.",
   "ar": "له العظمة التي لا تحيط بها العقول."
  }
 },
 {
  "id": "awwal",
  "arabic": "الْأَوَّل",
  "latin": "Al-Awwal",
  "ref": "57:3",
  "meaning": {
   "fr": "Rien ne Le précède.",
   "en": "Nothing precedes Him.",
   "tr": "O’ndan önce hiçbir şey yoktur.",
   "de": "Nichts geht Ihm voraus.",
   "ar": "ليس قبله شيء."
  }
 },
 {
  "id": "akhir",
  "arabic": "الْآخِر",
  "latin": "Al-Ākhir",
  "ref": "57:3",
  "meaning": {
   "fr": "Rien ne vient après Lui.",
   "en": "Nothing comes after Him.",
   "tr": "O’ndan sonra hiçbir şey yoktur.",
   "de": "Nichts kommt nach Ihm.",
   "ar": "ليس بعده شيء."
  }
 },
 {
  "id": "zahir",
  "arabic": "الظَّاهِر",
  "latin": "Aẓ-Ẓāhir",
  "ref": "57:3",
  "meaning": {
   "fr": "Rien n’est au-dessus de Lui.",
   "en": "Nothing is above Him.",
   "tr": "O’nun üstünde hiçbir şey yoktur.",
   "de": "Nichts steht über Ihm.",
   "ar": "ليس فوقه شيء."
  }
 },
 {
  "id": "batin",
  "arabic": "الْبَاطِن",
  "latin": "Al-Bāṭin",
  "ref": "57:3",
  "meaning": {
   "fr": "Rien n’échappe à Sa connaissance intime.",
   "en": "Nothing escapes His intimate knowledge.",
   "tr": "Hiçbir gizli şey O’nun ilminden kaçmaz.",
   "de": "Nichts entgeht Seinem innersten Wissen.",
   "ar": "لا يخفى عليه باطن شيء."
  }
 },
 {
  "id": "sami",
  "arabic": "السَّمِيع",
  "latin": "As-Samīʿ",
  "ref": "42:11",
  "meaning": {
   "fr": "Il entend toute chose sans aucune limite.",
   "en": "He hears all things without limit.",
   "tr": "Her şeyi sınırsızca işitir.",
   "de": "Er hört alles ohne Grenze.",
   "ar": "يسمع كل شيء بلا حد."
  }
 },
 {
  "id": "basir",
  "arabic": "الْبَصِير",
  "latin": "Al-Baṣīr",
  "ref": "42:11",
  "meaning": {
   "fr": "Il voit toute chose, sans que rien Lui soit caché.",
   "en": "He sees all things; nothing is hidden from Him.",
   "tr": "Her şeyi görür; hiçbir şey O’ndan gizli değildir.",
   "de": "Er sieht alles; nichts bleibt Ihm verborgen.",
   "ar": "يبصر كل شيء ولا يخفى عليه شيء."
  }
 },
 {
  "id": "ghafur",
  "arabic": "الْغَفُور",
  "latin": "Al-Ghafūr",
  "ref": "85:14",
  "meaning": {
   "fr": "Son pardon est immense pour ceux qui reviennent à Lui.",
   "en": "His forgiveness is vast for those who turn to Him.",
   "tr": "O’na dönenlere bağışlaması engindir.",
   "de": "Seine Vergebung ist weit für jene, die zu Ihm umkehren.",
   "ar": "واسع المغفرة لمن رجع إليه."
  }
 },
 {
  "id": "wadud",
  "arabic": "الْوَدُود",
  "latin": "Al-Wadūd",
  "ref": "85:14",
  "meaning": {
   "fr": "Il aime et accorde Son amour à Ses serviteurs.",
   "en": "He loves and grants His love to His servants.",
   "tr": "Kullarını sever ve sevgisini ihsan eder.",
   "de": "Er liebt und schenkt Seinen Dienern Seine Liebe.",
   "ar": "المحب لعباده الذي يتودد إليهم."
  }
 },
 {
  "id": "razzaq",
  "arabic": "الرَّزَّاق",
  "latin": "Ar-Razzāq",
  "ref": "51:58",
  "meaning": {
   "fr": "Il pourvoit aux besoins de Ses créatures.",
   "en": "He provides for the needs of His creatures.",
   "tr": "Yaratılmışların rızkını verir.",
   "de": "Er versorgt Seine Geschöpfe.",
   "ar": "يرزق خلقه."
  }
 },
 {
  "id": "matin",
  "arabic": "الْمَتِين",
  "latin": "Al-Matīn",
  "ref": "51:58",
  "meaning": {
   "fr": "Sa force ne connaît ni faiblesse ni fatigue.",
   "en": "His strength knows neither weakness nor fatigue.",
   "tr": "Kuvvetinde zayıflık ve yorgunluk yoktur.",
   "de": "Seine Kraft kennt weder Schwäche noch Ermüdung.",
   "ar": "قوته لا يلحقها ضعف ولا تعب."
  }
 },
 {
  "id": "fattah",
  "arabic": "الْفَتَّاح",
  "latin": "Al-Fattāḥ",
  "ref": "34:26",
  "meaning": {
   "fr": "Il tranche avec vérité et ouvre les voies du bien.",
   "en": "He judges with truth and opens ways to good.",
   "tr": "Hak ile hükmeder ve hayır yollarını açar.",
   "de": "Er richtet in Wahrheit und öffnet Wege zum Guten.",
   "ar": "يحكم بالحق ويفتح أبواب الخير."
  }
 },
 {
  "id": "alim",
  "arabic": "الْعَلِيم",
  "latin": "Al-ʿAlīm",
  "ref": "34:26",
  "meaning": {
   "fr": "Sa connaissance embrasse toute chose.",
   "en": "His knowledge encompasses everything.",
   "tr": "İlmi her şeyi kuşatır.",
   "de": "Sein Wissen umfasst alles.",
   "ar": "أحاط علمه بكل شيء."
  }
 },
 {
  "id": "ghaffar",
  "arabic": "الْغَفَّار",
  "latin": "Al-Ghaffār",
  "ref": "39:5",
  "meaning": {
   "fr": "Il pardonne encore et encore.",
   "en": "He forgives again and again.",
   "tr": "Tekrar tekrar bağışlar.",
   "de": "Er vergibt immer wieder.",
   "ar": "كثير المغفرة."
  }
 },
 {
  "id": "ahad",
  "arabic": "الْأَحَد",
  "latin": "Al-Aḥad",
  "ref": "112:1",
  "meaning": {
   "fr": "Il est unique, sans égal ni associé.",
   "en": "He is uniquely One, without equal or partner.",
   "tr": "Tektir; eşi ve ortağı yoktur.",
   "de": "Er ist einzig, ohne Gleichen oder Teilhaber.",
   "ar": "واحد لا نظير له ولا شريك."
  }
 },
 {
  "id": "samad",
  "arabic": "الصَّمَد",
  "latin": "Aṣ-Ṣamad",
  "ref": "112:2",
  "meaning": {
   "fr": "Tous dépendent de Lui et Lui ne dépend de personne.",
   "en": "All depend on Him; He depends on none.",
   "tr": "Herkes O’na muhtaçtır; O kimseye muhtaç değildir.",
   "de": "Alle sind auf Ihn angewiesen; Er auf niemanden.",
   "ar": "تصمد إليه الخلائق وهو غني عنها."
  }
 },
 {
  "id": "wahhab",
  "arabic": "الْوَهَّاب",
  "latin": "Al-Wahhāb",
  "ref": "3:8",
  "meaning": {
   "fr": "Il accorde Ses dons par pure générosité.",
   "en": "He grants gifts through pure generosity.",
   "tr": "Karşılıksız bağışlarda bulunur.",
   "de": "Er schenkt aus reiner Großzügigkeit.",
   "ar": "كثير الهبات بلا عوض."
  }
 },
 {
  "id": "wahid",
  "arabic": "الْوَاحِد",
  "latin": "Al-Wāḥid",
  "ref": "13:16",
  "meaning": {
   "fr": "Il est un dans Sa divinité, sans associé.",
   "en": "He is One in divinity, without partner.",
   "tr": "İlahlığında tektir, ortağı yoktur.",
   "de": "Er ist einzig in Seiner Göttlichkeit, ohne Teilhaber.",
   "ar": "المتفرد بالألوهية بلا شريك."
  }
 },
 {
  "id": "qahhar",
  "arabic": "الْقَهَّار",
  "latin": "Al-Qahhār",
  "ref": "13:16",
  "meaning": {
   "fr": "Toute la création est soumise à Sa puissance.",
   "en": "All creation is subject to His power.",
   "tr": "Bütün yaratılmışlar kudretine boyun eğer.",
   "de": "Die ganze Schöpfung untersteht Seiner Macht.",
   "ar": "خضع له كل شيء."
  }
 },
 {
  "id": "latif",
  "arabic": "اللَّطِيف",
  "latin": "Al-Laṭīf",
  "ref": "22:63",
  "meaning": {
   "fr": "Il connaît les choses subtiles et accorde des bienfaits avec douceur.",
   "en": "He knows subtle things and bestows kindness gently.",
   "tr": "İncelikleri bilir ve lütufla nimet verir.",
   "de": "Er kennt das Feinste und gewährt Güte auf sanfte Weise.",
   "ar": "يعلم دقائق الأمور ويلطف بعباده."
  }
 },
 {
  "id": "khabir",
  "arabic": "الْخَبِير",
  "latin": "Al-Khabīr",
  "ref": "22:63",
  "meaning": {
   "fr": "Il connaît la réalité de toute chose.",
   "en": "He knows the inner reality of all things.",
   "tr": "Her şeyin iç yüzünü bilir.",
   "de": "Er kennt die innere Wirklichkeit aller Dinge.",
   "ar": "العالم بحقائق الأمور."
  }
 },
 {
  "id": "ghani",
  "arabic": "الْغَنِيّ",
  "latin": "Al-Ghaniyy",
  "ref": "2:263",
  "meaning": {
   "fr": "Il se suffit à Lui-même et n’a besoin de rien.",
   "en": "He is self-sufficient and needs nothing.",
   "tr": "Hiçbir şeye muhtaç değildir.",
   "de": "Er ist sich selbst genug und bedarf nichts.",
   "ar": "الغني عن كل ما سواه."
  }
 },
 {
  "id": "halim",
  "arabic": "الْحَلِيم",
  "latin": "Al-Ḥalīm",
  "ref": "2:263",
  "meaning": {
   "fr": "Il ne précipite pas le châtiment malgré les fautes.",
   "en": "He does not hasten punishment despite wrongdoing.",
   "tr": "Hatalara rağmen cezalandırmada acele etmez.",
   "de": "Er eilt trotz Verfehlungen nicht mit der Strafe.",
   "ar": "لا يعاجل العصاة بالعقوبة."
  }
 },
 {
  "id": "hamid",
  "arabic": "الْحَمِيد",
  "latin": "Al-Ḥamīd",
  "ref": "11:73",
  "meaning": {
   "fr": "Il mérite toute louange en raison de Sa perfection.",
   "en": "He deserves all praise through His perfection.",
   "tr": "Kemali sebebiyle her türlü hamde layıktır.",
   "de": "Ihm gebührt aller Lobpreis aufgrund Seiner Vollkommenheit.",
   "ar": "المستحق للحمد كله لكماله."
  }
 },
 {
  "id": "majid",
  "arabic": "الْمَجِيد",
  "latin": "Al-Majīd",
  "ref": "11:73",
  "meaning": {
   "fr": "Sa gloire et Sa noblesse sont immenses.",
   "en": "His glory and nobility are vast.",
   "tr": "Şanı ve yüceliği engindir.",
   "de": "Seine Herrlichkeit und Erhabenheit sind unermesslich.",
   "ar": "عظيم المجد والشرف."
  }
 },
 {
  "id": "qarib",
  "arabic": "الْقَرِيب",
  "latin": "Al-Qarīb",
  "ref": "11:61",
  "meaning": {
   "fr": "Il est proche de ceux qui L’invoquent.",
   "en": "He is near to those who call upon Him.",
   "tr": "Kendisine dua edenlere yakındır.",
   "de": "Er ist denen nahe, die Ihn anrufen.",
   "ar": "قريب ممن دعاه."
  }
 },
 {
  "id": "mujib",
  "arabic": "الْمُجِيب",
  "latin": "Al-Mujīb",
  "ref": "11:61",
  "meaning": {
   "fr": "Il répond aux invocations selon Sa sagesse.",
   "en": "He answers supplications according to His wisdom.",
   "tr": "Dualara hikmetiyle karşılık verir.",
   "de": "Er erhört Bittgebete gemäß Seiner Weisheit.",
   "ar": "يجيب الدعاء بحكمته."
  }
 },
 {
  "id": "wasi",
  "arabic": "الْوَاسِع",
  "latin": "Al-Wāsiʿ",
  "ref": "2:115",
  "meaning": {
   "fr": "Sa connaissance et Ses bienfaits sont sans étroitesse.",
   "en": "His knowledge and bounty are vast.",
   "tr": "İlmi ve ihsanı geniştir.",
   "de": "Sein Wissen und Seine Gaben sind unermesslich.",
   "ar": "واسع العلم والفضل."
  }
 },
 {
  "id": "shakur",
  "arabic": "الشَّكُور",
  "latin": "Ash-Shakūr",
  "ref": "35:30",
  "meaning": {
   "fr": "Il récompense généreusement les bonnes œuvres.",
   "en": "He rewards good deeds generously.",
   "tr": "İyi amelleri bolca mükâfatlandırır.",
   "de": "Er belohnt gute Taten großzügig.",
   "ar": "يجزل الثواب على العمل الصالح."
  }
 },
 {
  "id": "qawiyy",
  "arabic": "الْقَوِيّ",
  "latin": "Al-Qawiyy",
  "ref": "42:19",
  "meaning": {
   "fr": "Sa force est parfaite et ne diminue jamais.",
   "en": "His strength is perfect and never diminishes.",
   "tr": "Gücü eksiksizdir ve azalmaz.",
   "de": "Seine Kraft ist vollkommen und nimmt nie ab.",
   "ar": "له القوة الكاملة التي لا تنقص."
  }
 },
 {
  "id": "wali",
  "arabic": "الْوَلِيّ",
  "latin": "Al-Waliyy",
  "ref": "42:28",
  "meaning": {
   "fr": "Il protège et soutient Ses serviteurs.",
   "en": "He protects and supports His servants.",
   "tr": "Kullarını korur ve destekler.",
   "de": "Er schützt und unterstützt Seine Diener.",
   "ar": "يتولى عباده ويحفظهم."
  }
 },
 {
  "id": "tawwab",
  "arabic": "التَّوَّاب",
  "latin": "At-Tawwāb",
  "ref": "2:37",
  "meaning": {
   "fr": "Il accueille le repentir sincère.",
   "en": "He accepts sincere repentance.",
   "tr": "Samimi tövbeyi kabul eder.",
   "de": "Er nimmt aufrichtige Reue an.",
   "ar": "يقبل توبة التائبين."
  }
 },
 {
  "id": "afuw",
  "arabic": "الْعَفُوّ",
  "latin": "Al-ʿAfuw",
  "ref": "4:99",
  "meaning": {
   "fr": "Il efface les fautes par Son pardon.",
   "en": "He effaces faults through His pardon.",
   "tr": "Affıyla kusurları siler.",
   "de": "Er tilgt Verfehlungen durch Seine Verzeihung.",
   "ar": "يمحو السيئات بعفوه."
  }
 },
 {
  "id": "rauf",
  "arabic": "الرَّؤُوف",
  "latin": "Ar-Raʾūf",
  "ref": "9:117",
  "meaning": {
   "fr": "Il témoigne d’une immense compassion envers Ses serviteurs.",
   "en": "He shows immense compassion to His servants.",
   "tr": "Kullarına engin şefkat gösterir.",
   "de": "Er zeigt Seinen Dienern großes Mitgefühl.",
   "ar": "شديد الرأفة بعباده."
  }
 },
 {
  "id": "wakil",
  "arabic": "الْوَكِيل",
  "latin": "Al-Wakīl",
  "ref": "6:102",
  "meaning": {
   "fr": "Il prend en charge les affaires de la création.",
   "en": "He takes care of the affairs of creation.",
   "tr": "Yaratılmışların işlerini gözetir.",
   "de": "Er sorgt für die Angelegenheiten der Schöpfung.",
   "ar": "القائم على أمور الخلق."
  }
 },
 {
  "id": "hasib",
  "arabic": "الْحَسِيب",
  "latin": "Al-Ḥasīb",
  "ref": "4:86",
  "meaning": {
   "fr": "Il tient compte de toute chose et suffit à Ses serviteurs.",
   "en": "He accounts for all things and suffices His servants.",
   "tr": "Her şeyin hesabını bilir ve kullarına yeter.",
   "de": "Er rechnet alles ab und genügt Seinen Dienern.",
   "ar": "المحاسب على كل شيء والكافي لعباده."
  }
 },
 {
  "id": "muqit",
  "arabic": "الْمُقِيت",
  "latin": "Al-Muqīt",
  "ref": "4:85",
  "meaning": {
   "fr": "Il dispense la subsistance et veille sur toute chose.",
   "en": "He grants sustenance and watches over all things.",
   "tr": "Rızık verir ve her şeyi gözetir.",
   "de": "Er gewährt Unterhalt und wacht über alles.",
   "ar": "يوصل الأقوات وهو على كل شيء مقتدر."
  }
 },
 {
  "id": "ala",
  "arabic": "الْأَعْلَى",
  "latin": "Al-Aʿlā",
  "ref": "87:1",
  "meaning": {
   "fr": "Le Très-Haut, au-dessus de toute imperfection.",
   "en": "The Most High, above every imperfection.",
   "tr": "En yüce, her eksiklikten münezzeh.",
   "de": "Der Allerhöchste, frei von jedem Mangel.",
   "ar": "الأعلى المنزه عن كل نقص."
  }
 },
 {
  "id": "akram",
  "arabic": "الْأَكْرَم",
  "latin": "Al-Akram",
  "ref": "96:3",
  "meaning": {
   "fr": "Sa générosité est sans égale.",
   "en": "His generosity is unmatched.",
   "tr": "Keremi eşsizdir.",
   "de": "Seine Großzügigkeit ist unvergleichlich.",
   "ar": "لا مثيل لكرمه."
  }
 },
 {
  "id": "ilah",
  "arabic": "الْإِلَٰه",
  "latin": "Al-Ilāh",
  "ref": "2:163",
  "meaning": {
   "fr": "L’unique divinité digne d’adoration.",
   "en": "The sole deity worthy of worship.",
   "tr": "İbadete layık tek ilah.",
   "de": "Die einzige anbetungswürdige Gottheit.",
   "ar": "الإله المعبود بحق وحده."
  }
 },
 {
  "id": "barr",
  "arabic": "الْبَرّ",
  "latin": "Al-Barr",
  "ref": "52:28",
  "meaning": {
   "fr": "Il comble Ses serviteurs de bonté.",
   "en": "He bestows goodness upon His servants.",
   "tr": "Kullarına bol iyilik ihsan eder.",
   "de": "Er erweist Seinen Dienern reichlich Güte.",
   "ar": "كثير البر والإحسان إلى عباده."
  }
 },
 {
  "id": "hafith",
  "arabic": "الْحَافِظ",
  "latin": "Al-Ḥāfiẓ",
  "ref": "12:64",
  "meaning": {
   "fr": "Il est le meilleur des gardiens.",
   "en": "He is the best of guardians.",
   "tr": "Koruyanların en hayırlısıdır.",
   "de": "Er ist der beste Beschützer.",
   "ar": "خير الحافظين."
  }
 },
 {
  "id": "hafiz",
  "arabic": "الْحَفِيظ",
  "latin": "Al-Ḥafīẓ",
  "ref": "11:57",
  "meaning": {
   "fr": "Il préserve et surveille toute chose.",
   "en": "He preserves and watches over all things.",
   "tr": "Her şeyi korur ve gözetir.",
   "de": "Er bewahrt und überwacht alles.",
   "ar": "حفيظ على كل شيء."
  }
 },
 {
  "id": "hafiyy",
  "arabic": "الْحَفِيّ",
  "latin": "Al-Ḥafiyy",
  "ref": "19:47",
  "meaning": {
   "fr": "Il témoigne de bienveillance et de sollicitude.",
   "en": "He shows kindness and gracious care.",
   "tr": "Lütuf ve ilgi gösterir.",
   "de": "Er erweist Güte und Fürsorge.",
   "ar": "لطيف بعباده محسن إليهم."
  }
 },
 {
  "id": "haqq",
  "arabic": "الْحَقّ",
  "latin": "Al-Ḥaqq",
  "ref": "22:6",
  "meaning": {
   "fr": "Il est la Vérité ; Son existence et Ses promesses sont vraies.",
   "en": "He is the Truth; His existence and promises are real.",
   "tr": "Haktır; varlığı ve vaatleri gerçektir.",
   "de": "Er ist die Wahrheit; Sein Dasein und Seine Verheißungen sind wahr.",
   "ar": "هو الحق ووجوده ووعده حق."
  }
 },
 {
  "id": "mubin",
  "arabic": "الْمُبِين",
  "latin": "Al-Mubīn",
  "ref": "24:25",
  "meaning": {
   "fr": "Il est la Vérité manifeste et rend la vérité claire.",
   "en": "He is the manifest Truth and makes truth clear.",
   "tr": "Apaçık haktır ve gerçeği açıklar.",
   "de": "Er ist die offenkundige Wahrheit und macht sie deutlich.",
   "ar": "الحق المبين الذي يبين الحق."
  }
 },
 {
  "id": "khallaq",
  "arabic": "الْخَلَّاق",
  "latin": "Al-Khallāq",
  "ref": "15:86",
  "meaning": {
   "fr": "Sa capacité de créer est immense et parfaite.",
   "en": "His power to create is vast and perfect.",
   "tr": "Yaratma kudreti engin ve eksiksizdir.",
   "de": "Seine Schöpferkraft ist unermesslich und vollkommen.",
   "ar": "كثير الخلق كامل القدرة."
  }
 },
 {
  "id": "raqib",
  "arabic": "الرَّقِيب",
  "latin": "Ar-Raqīb",
  "ref": "4:1",
  "meaning": {
   "fr": "Il observe les êtres et leurs actes ; rien ne Lui échappe.",
   "en": "He watches over beings and their deeds; nothing escapes Him.",
   "tr": "Varlıkları ve amellerini gözetir; hiçbir şey O’ndan gizli kalmaz.",
   "de": "Er wacht über Wesen und ihre Taten; nichts entgeht Ihm.",
   "ar": "يراقب الخلق وأعمالهم ولا يغيب عنه شيء."
  }
 },
 {
  "id": "shakir",
  "arabic": "الشَّاكِر",
  "latin": "Ash-Shākir",
  "ref": "2:158",
  "meaning": {
   "fr": "Il reconnaît et récompense le bien accompli.",
   "en": "He acknowledges and rewards good deeds.",
   "tr": "Yapılan iyiliği kabul eder ve ödüllendirir.",
   "de": "Er erkennt gute Taten an und belohnt sie.",
   "ar": "يشكر لعباده طاعتهم ويثيبهم عليها."
  }
 },
 {
  "id": "shahid",
  "arabic": "الشَّهِيد",
  "latin": "Ash-Shahīd",
  "ref": "4:166",
  "meaning": {
   "fr": "Il est témoin de toute chose.",
   "en": "He witnesses all things.",
   "tr": "Her şeye şahittir.",
   "de": "Er ist Zeuge aller Dinge.",
   "ar": "شهيد على كل شيء."
  }
 },
 {
  "id": "aalim",
  "arabic": "الْعَالِم",
  "latin": "Al-ʿĀlim",
  "ref": "59:22",
  "meaning": {
   "fr": "Il connaît ce qui est invisible et ce qui est apparent.",
   "en": "He knows the unseen and the visible.",
   "tr": "Gaybı ve görüneni bilir.",
   "de": "Er kennt das Verborgene und das Sichtbare.",
   "ar": "عالم الغيب والشهادة."
  }
 },
 {
  "id": "qadir",
  "arabic": "الْقَادِر",
  "latin": "Al-Qādir",
  "ref": "6:65",
  "meaning": {
   "fr": "Il a le pouvoir d’accomplir ce qu’Il veut.",
   "en": "He has the power to do what He wills.",
   "tr": "Dilediğini yapmaya kadirdir.",
   "de": "Er hat die Macht zu tun, was Er will.",
   "ar": "قادر على ما يشاء."
  }
 },
 {
  "id": "qahir",
  "arabic": "الْقَاهِر",
  "latin": "Al-Qāhir",
  "ref": "6:18",
  "meaning": {
   "fr": "Il domine toute la création par Sa puissance.",
   "en": "He prevails over creation by His power.",
   "tr": "Kudretiyle bütün yaratılmışlara hükmeder.",
   "de": "Er beherrscht die Schöpfung durch Seine Macht.",
   "ar": "القاهر فوق عباده."
  }
 },
 {
  "id": "qadeer",
  "arabic": "الْقَدِير",
  "latin": "Al-Qadīr",
  "ref": "2:20",
  "meaning": {
   "fr": "Sa capacité s’étend à toute chose.",
   "en": "His ability encompasses everything.",
   "tr": "Her şeye gücü yeter.",
   "de": "Seine Macht erstreckt sich auf alles.",
   "ar": "على كل شيء قدير."
  }
 },
 {
  "id": "kabir",
  "arabic": "الْكَبِير",
  "latin": "Al-Kabīr",
  "ref": "13:9",
  "meaning": {
   "fr": "Sa grandeur dépasse celle de toute créature.",
   "en": "His greatness surpasses every creature.",
   "tr": "Büyüklüğü bütün yaratılmışların üstündedir.",
   "de": "Seine Größe übertrifft jedes Geschöpf.",
   "ar": "له الكبرياء فوق خلقه."
  }
 },
 {
  "id": "karim",
  "arabic": "الْكَرِيم",
  "latin": "Al-Karīm",
  "ref": "82:6",
  "meaning": {
   "fr": "Il est infiniment généreux et noble.",
   "en": "He is supremely generous and noble.",
   "tr": "Keremi ve şerefi sonsuzdur.",
   "de": "Er ist überaus großzügig und edel.",
   "ar": "عظيم الكرم والشرف."
  }
 },
 {
  "id": "mutaali",
  "arabic": "الْمُتَعَالِي",
  "latin": "Al-Mutaʿālī",
  "ref": "13:9",
  "meaning": {
   "fr": "Il est exalté au-dessus de toute déficience.",
   "en": "He is exalted above every deficiency.",
   "tr": "Her eksiklikten yücedir.",
   "de": "Er ist über jeden Mangel erhaben.",
   "ar": "المتعالي عن كل نقص."
  }
 },
 {
  "id": "muhit",
  "arabic": "الْمُحِيط",
  "latin": "Al-Muḥīṭ",
  "ref": "4:126",
  "meaning": {
   "fr": "Sa connaissance et Sa puissance embrassent toute chose.",
   "en": "His knowledge and power encompass everything.",
   "tr": "İlmi ve kudreti her şeyi kuşatır.",
   "de": "Sein Wissen und Seine Macht umfassen alles.",
   "ar": "أحاط بكل شيء علما وقدرة."
  }
 },
 {
  "id": "muqtadir",
  "arabic": "الْمُقْتَدِر",
  "latin": "Al-Muqtadir",
  "ref": "54:55",
  "meaning": {
   "fr": "Sa puissance est totale ; rien ne Le rend incapable.",
   "en": "His power is complete; nothing defeats it.",
   "tr": "Kudreti tamdır; hiçbir şey O’nu aciz bırakamaz.",
   "de": "Seine Macht ist vollkommen; nichts vermag sie zu überwinden.",
   "ar": "كامل الاقتدار لا يعجزه شيء."
  }
 },
 {
  "id": "maleek",
  "arabic": "الْمَلِيك",
  "latin": "Al-Malīk",
  "ref": "54:55",
  "meaning": {
   "fr": "Il possède une royauté absolue et parfaite.",
   "en": "He possesses absolute and perfect kingship.",
   "tr": "Mutlak ve eksiksiz hükümranlık sahibidir.",
   "de": "Er besitzt absolute und vollkommene Königsherrschaft.",
   "ar": "له الملك الكامل المطلق."
  }
 },
 {
  "id": "mawla",
  "arabic": "الْمَوْلَى",
  "latin": "Al-Mawlā",
  "ref": "8:40",
  "meaning": {
   "fr": "Il est le protecteur et le soutien des croyants.",
   "en": "He is the protector and supporter of believers.",
   "tr": "Müminlerin koruyucusu ve destekçisidir.",
   "de": "Er ist der Beschützer und Beistand der Gläubigen.",
   "ar": "مولى المؤمنين وناصرهم."
  }
 },
 {
  "id": "nasir",
  "arabic": "النَّصِير",
  "latin": "An-Naṣīr",
  "ref": "8:40",
  "meaning": {
   "fr": "Il accorde le secours selon Sa sagesse.",
   "en": "He grants help according to His wisdom.",
   "tr": "Hikmetiyle yardım ihsan eder.",
   "de": "Er gewährt Hilfe gemäß Seiner Weisheit.",
   "ar": "ينصر من يشاء بحكمته."
  }
 },
 {
  "id": "warith",
  "arabic": "الْوَارِث",
  "latin": "Al-Wārith",
  "ref": "15:23",
  "meaning": {
   "fr": "Tout revient à Lui lorsque les créatures disparaissent.",
   "en": "All returns to Him when creatures perish.",
   "tr": "Yaratılmışlar yok olduğunda her şey O’na kalır.",
   "de": "Alles kehrt zu Ihm zurück, wenn die Geschöpfe vergehen.",
   "ar": "يبقى بعد فناء الخلق وإليه يرجع كل شيء."
  }
 },
 {
  "id": "jamil",
  "arabic": "الْجَمِيل",
  "latin": "Al-Jamīl",
  "ref": "muslim:91a",
  "meaning": {
   "fr": "Sa beauté est parfaite et Il aime la beauté.",
   "en": "His beauty is perfect and He loves beauty.",
   "tr": "Güzelliği eksiksizdir ve güzelliği sever.",
   "de": "Seine Schönheit ist vollkommen und Er liebt Schönheit.",
   "ar": "له الجمال الكامل ويحب الجمال."
  }
 },
 {
  "id": "jawad",
  "arabic": "الْجَوَاد",
  "latin": "Al-Jawād",
  "ref": "jami:1744",
  "meaning": {
   "fr": "Il accorde généreusement Ses bienfaits.",
   "en": "He bestows His blessings generously.",
   "tr": "Nimetlerini cömertçe ihsan eder.",
   "de": "Er gewährt Seine Gaben großzügig.",
   "ar": "كثير الجود والعطاء."
  }
 },
 {
  "id": "hakam",
  "arabic": "الْحَكَم",
  "latin": "Al-Ḥakam",
  "ref": "abudawud:4955",
  "meaning": {
   "fr": "Le jugement ultime Lui appartient.",
   "en": "Ultimate judgment belongs to Him.",
   "tr": "Nihai hüküm O’na aittir.",
   "de": "Das letzte Urteil gebührt Ihm.",
   "ar": "إليه الحكم الفصل."
  }
 },
 {
  "id": "hayiyy",
  "arabic": "الْحَيِيّ",
  "latin": "Al-Ḥayiyy",
  "ref": "abudawud:1488",
  "meaning": {
   "fr": "Le hadith associe Sa pudeur parfaite à Sa générosité envers celui qui L’invoque, sans l’assimiler aux créatures.",
   "en": "The hadith associates His perfect modesty with generosity towards those who call on Him, without likening Him to creation.",
   "tr": "Hadis, O’nun hayâ sıfatını dua edene ikramıyla birlikte bildirir; yaratılmışlara benzetilmez.",
   "de": "Der Hadith verbindet Seine vollkommene Schamhaftigkeit mit Großzügigkeit gegenüber Bittenden, ohne Ihn Geschöpfen gleichzusetzen.",
   "ar": "حياء يليق بجلاله، قرنه الحديث بكرمه على من دعاه، بلا تشبيه بالمخلوقين."
  }
 },
 {
  "id": "rabb",
  "arabic": "الرَّبّ",
  "latin": "Ar-Rabb",
  "ref": "muslim:479a",
  "meaning": {
   "fr": "Il est le Seigneur qui crée, possède et gouverne.",
   "en": "He is the Lord who creates, owns and governs.",
   "tr": "Yaratan, sahip olan ve yöneten Rabdir.",
   "de": "Er ist der Herr, der erschafft, besitzt und lenkt.",
   "ar": "الرب الخالق المالك المدبر."
  }
 },
 {
  "id": "rafiq",
  "arabic": "الرَّفِيق",
  "latin": "Ar-Rafīq",
  "ref": "bukhari:6927",
  "meaning": {
   "fr": "Il aime la douceur et agit avec une douceur parfaite.",
   "en": "He loves gentleness and acts with perfect gentleness.",
   "tr": "Yumuşaklığı sever ve kemal üzere lütfeder.",
   "de": "Er liebt Sanftmut und handelt mit vollkommener Sanftmut.",
   "ar": "يحب الرفق وهو رفيق بما يليق به."
  }
 },
 {
  "id": "subbuh",
  "arabic": "السُّبُّوح",
  "latin": "As-Subbūḥ",
  "ref": "muslim:487a",
  "meaning": {
   "fr": "Il est glorifié et exempt de toute imperfection.",
   "en": "He is glorified and free of all imperfection.",
   "tr": "Tesbih edilir ve her kusurdan münezzehtir.",
   "de": "Er wird gepriesen und ist frei von jedem Mangel.",
   "ar": "المنزه عن كل نقص المستحق للتسبيح."
  }
 },
 {
  "id": "sayyid",
  "arabic": "السَّيِّد",
  "latin": "As-Sayyid",
  "ref": "abudawud:4806",
  "meaning": {
   "fr": "La maîtrise et la noblesse suprêmes Lui appartiennent.",
   "en": "Supreme mastery and nobility belong to Him.",
   "tr": "En yüce efendilik ve şeref O’na aittir.",
   "de": "Höchste Herrschaft und Würde gebühren Ihm.",
   "ar": "له السيادة والشرف المطلقان."
  }
 },
 {
  "id": "shafi",
  "arabic": "الشَّافِي",
  "latin": "Ash-Shāfī",
  "ref": "bukhari:5675",
  "meaning": {
   "fr": "La guérison vient de Lui ; les traitements sont des moyens.",
   "en": "Healing comes from Him; treatments are means.",
   "tr": "Şifa O’ndandır; tedaviler birer vesiledir.",
   "de": "Heilung kommt von Ihm; Behandlungen sind Mittel.",
   "ar": "الشفاء منه والأدوية أسباب."
  }
 },
 {
  "id": "tayyib",
  "arabic": "الطَّيِّب",
  "latin": "Aṭ-Ṭayyib",
  "ref": "muslim:1015",
  "meaning": {
   "fr": "Il est pur de tout défaut et n’agrée que ce qui est bon.",
   "en": "He is free of every defect and accepts only what is good.",
   "tr": "Her kusurdan münezzehtir ve yalnız temiz olanı kabul eder.",
   "de": "Er ist frei von jedem Mangel und nimmt nur Gutes an.",
   "ar": "الطيب المنزه عن النقص لا يقبل إلا طيبا."
  }
 },
 {
  "id": "qabid",
  "arabic": "الْقَابِض",
  "latin": "Al-Qābiḍ",
  "ref": "abudawud:3451",
  "meaning": {
   "fr": "Il restreint ce qu’Il veut selon Sa sagesse, conjointement à Sa capacité d’élargir.",
   "en": "He restricts as He wills in wisdom, together with His power to expand.",
   "tr": "Hikmetiyle dilediğini daraltır; genişletme kudretiyle birlikte anılır.",
   "de": "Er schränkt nach Seiner Weisheit ein, zusammen mit Seiner Macht zu erweitern.",
   "ar": "يقبض ما يشاء بحكمته ويقرن بالباسط."
  }
 },
 {
  "id": "basit",
  "arabic": "الْبَاسِط",
  "latin": "Al-Bāsiṭ",
  "ref": "abudawud:3451",
  "meaning": {
   "fr": "Il élargit Ses dons selon Sa sagesse, conjointement à Sa capacité de restreindre.",
   "en": "He expands His gifts in wisdom, together with His power to restrict.",
   "tr": "Hikmetiyle nimetleri genişletir; daraltma kudretiyle birlikte anılır.",
   "de": "Er erweitert Seine Gaben nach Weisheit, zusammen mit Seiner Macht einzuschränken.",
   "ar": "يبسط ما يشاء بحكمته ويقرن بالقابض."
  }
 },
 {
  "id": "muqaddim",
  "arabic": "الْمُقَدِّم",
  "latin": "Al-Muqaddim",
  "ref": "bukhari:1120",
  "meaning": {
   "fr": "Il donne priorité à ce qu’Il veut selon Sa sagesse.",
   "en": "He brings forward what He wills according to His wisdom.",
   "tr": "Hikmetiyle dilediğini öne alır.",
   "de": "Er stellt nach Seiner Weisheit voran, was Er will.",
   "ar": "يقدم ما يشاء بحكمته."
  }
 },
 {
  "id": "muakhkhir",
  "arabic": "الْمُؤَخِّر",
  "latin": "Al-Muʾakhkhir",
  "ref": "bukhari:1120",
  "meaning": {
   "fr": "Il retarde ce qu’Il veut selon Sa sagesse.",
   "en": "He delays what He wills according to His wisdom.",
   "tr": "Hikmetiyle dilediğini erteler.",
   "de": "Er stellt nach Seiner Weisheit zurück, was Er will.",
   "ar": "يؤخر ما يشاء بحكمته."
  }
 },
 {
  "id": "muhsin",
  "arabic": "الْمُحْسِن",
  "latin": "Al-Muḥsin",
  "ref": "jami:1824",
  "meaning": {
   "fr": "Il dispense Ses bienfaits et aime l’excellence dans le bien.",
   "en": "He bestows kindness and loves excellence in doing good.",
   "tr": "İhsanda bulunur ve iyiliği güzel yapmayı sever.",
   "de": "Er gewährt Wohltaten und liebt vortreffliches Handeln.",
   "ar": "يحسن إلى خلقه ويحب الإحسان."
  }
 },
 {
  "id": "muti",
  "arabic": "الْمُعْطِي",
  "latin": "Al-Muʿṭī",
  "ref": "bukhari:3116",
  "meaning": {
   "fr": "Il est Celui qui accorde véritablement les dons.",
   "en": "He is the true giver of gifts.",
   "tr": "Nimetleri gerçekten veren O’dur.",
   "de": "Er ist der wahre Geber aller Gaben.",
   "ar": "هو المعطي حقيقة."
  }
 },
 {
  "id": "mannan",
  "arabic": "الْمَنَّان",
  "latin": "Al-Mannān",
  "ref": "abudawud:1495",
  "meaning": {
   "fr": "Il prodigue des bienfaits sans que nous puissions les mériter par nous-mêmes.",
   "en": "He bestows favors beyond what we could earn ourselves.",
   "tr": "Kendi gücümüzle hak edemeyeceğimiz nimetler ihsan eder.",
   "de": "Er gewährt Wohltaten, die wir nicht selbst verdienen könnten.",
   "ar": "كثير المن والعطاء على عباده."
  }
 },
 {
  "id": "witr",
  "arabic": "الْوِتْر",
  "latin": "Al-Witr",
  "ref": "bukhari:6410",
  "meaning": {
   "fr": "Il est unique et sans pair ; le hadith indique qu’Il aime l’impair.",
   "en": "He is unique and without pair; the hadith states that He loves odd numbers.",
   "tr": "Tektir ve eşi yoktur; hadis tek sayıyı sevdiğini bildirir.",
   "de": "Er ist einzig und ohne Gegenstück; der Hadith nennt Seine Liebe zum Ungeraden.",
   "ar": "واحد لا شريك له، يحب الوتر كما ورد في الحديث."
  }
 }
]);
const nameWords={
 title:tr('Les beaux noms d’Allah','The beautiful names of Allah','Allah’ın güzel isimleri','Die schönen Namen Allahs','أسماء الله الحسنى'),
 note:tr("Liste de travail d’Ibn ‘Uthaymīn : 81 noms du Coran, 18 de la Sunna. D’autres savants retiennent des listes différentes. Al-Bukhari 2736 mentionne 99 noms sans les énumérer ; l’énumération d’At-Tirmidhi 3507 est classée faible. Les explications sont des résumés, non des traductions exhaustives.","Ibn ‘Uthaymin’s scholarly selection: 81 names from the Quran and 18 from the Sunnah. Other scholars select different lists. Al-Bukhari 2736 mentions 99 names without listing them; the enumeration in At-Tirmidhi 3507 is graded weak. Explanations are summaries, not exhaustive translations.","İbn Useymin’in seçkisi: Kur’an’dan 81, sünnetten 18 isim. Diğer âlimlerin listeleri farklı olabilir. Buhari 2736 sayıyı bildirir, isimleri sıralamaz; Tirmizi 3507’deki liste zayıf kabul edilmiştir. Açıklamalar özet niteliğindedir.","Auswahl von Ibn Uthaymin: 81 Namen aus dem Koran und 18 aus der Sunna. Andere Gelehrte wählen andere Listen. Al-Bukhari 2736 nennt die Zahl ohne Auflistung; die Aufzählung bei At-Tirmidhi 3507 gilt als schwach. Erläuterungen sind Zusammenfassungen.","اختيار ابن عثيمين: 81 اسما من القرآن و18 من السنة. ولغيره من العلماء اختيارات أخرى. يذكر البخاري 2736 العدد دون سرد الأسماء، وسرد الترمذي 3507 ضعيف. الشروح مختصرة وليست تفسيرا شاملا."),
 search:tr('Rechercher un nom','Search a name','İsim ara','Namen suchen','ابحث عن اسم'),
 source:tr('Lire le verset','Read the verse','Ayeti oku','Vers lesen','اقرأ الآية'),
 sunnahSource:tr('Lire le hadith','Read the hadith','Hadisi oku','Hadith lesen','اقرأ الحديث'),
 secondarySource:tr('Voir la référence et sa qualification','See reference and grading','Kaynak ve sıhhat derecesi','Quelle und Einstufung ansehen','عرض المصدر ودرجته'),
 empty:tr('Aucun nom correspondant.','No matching name.','Eşleşen isim yok.','Kein passender Name.','لا يوجد اسم مطابق.'),
 count:tr('Noms affichés','Names displayed','Gösterilen isimler','Angezeigte Namen','الأسماء المعروضة'),
 hadith:tr('Hadith sur les 99 noms','Hadith about the 99 names','99 isim hakkındaki hadis','Hadith über die 99 Namen','حديث التسعة والتسعين اسما')
};
export function allahNameSource(item){
 const ref=String(item?.ref??'');
 if(/^\d{1,3}:\d{1,3}$/.test(ref))return {type:'quran',url:'https://quran.com/'+ref.replace(':','/'),label:ref};
 if(/^(bukhari|muslim|abudawud):\d+[a-z]?$/.test(ref))return {type:'sunnah',url:'https://sunnah.com/'+ref,label:ref};
 if(ref==='jami:1744'||ref==='jami:1824')return {type:'secondary',url:'https://timeand.date/en/names-of-allah/',label:'Sahih al-Jamiʿ '+ref.split(':')[1]+' (Al-Albani)'};
 throw Error('Unsupported divine name reference');
}
export function findAllahNames(query='',lang='fr'){
 return ALLAH_NAMES.filter(item=>normalizeDua(query,lang).split(' ').every(word=>normalizeDua([item.arabic,item.latin,item.meaning[lang]||item.meaning.fr,item.ref].join(' '),lang).includes(word)));
}
export function mountAllahNames(section){
 if(section.querySelector('#deen-allah-names'))return;
 const doc=section.ownerDocument,el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n};
 const panel=el('details','deen-allah-names'),summary=el('summary'),note=el('p','note'),link=el('a'),label=el('label'),input=el('input'),status=el('p','note'),grid=el('div','deen-allah-names-grid');
 panel.id='deen-allah-names';link.href='https://sunnah.com/bukhari:2736';link.target='_blank';link.rel='noopener noreferrer';input.type='search';input.maxLength=120;input.id='deen-allah-names-search';label.htmlFor=input.id;status.setAttribute('role','status');
 const searchText=el('span');label.append(searchText,input);panel.append(summary,note,link,label,status,grid);section.querySelector('#deen-duas-tools')?.before(panel);
 const lang=()=>doc.documentElement.lang.split('-')[0];
 const word=k=>nameWords[k][lang()]||nameWords[k].fr;
 function render(){summary.textContent=word('title')+' · '+ALLAH_NAMES.length;note.textContent=word('note');link.textContent=word('hadith');searchText.textContent=word('search');const found=findAllahNames(input.value,lang());status.textContent=found.length?word('count')+' : '+found.length+' / '+ALLAH_NAMES.length:word('empty');grid.replaceChildren();
 for(const item of found){const card=el('article','deen-allah-name'),ar=el('h3'),latin=el('p','deen-allah-name-latin'),meaning=el('p'),source=el('a');card.dataset.nameId=item.id;ar.lang='ar';ar.dir='rtl';ar.textContent=item.arabic;latin.dir='ltr';latin.textContent=item.latin;meaning.textContent=item.meaning[lang()]||item.meaning.fr;const origin=allahNameSource(item);source.href=origin.url;source.target='_blank';source.rel='noopener noreferrer';source.textContent=word(origin.type==='quran'?'source':origin.type==='sunnah'?'sunnahSource':'secondarySource')+' · '+origin.label;card.dataset.sourceType=origin.type;card.append(ar,latin,meaning,source);grid.append(card);}
 }
 input.addEventListener('input',render);new MutationObserver(render).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});render();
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
 mountAllahNames(section);
 mountDuaAudio(section);
 mountDhikrCounters(section,storage);
 mountTasbih(section,storage);
 mountDhikrRoutines(section,storage);
 mountDhikrReminders(section);
}
if(typeof document!=='undefined')mountDuas(document.getElementById('duas'));
