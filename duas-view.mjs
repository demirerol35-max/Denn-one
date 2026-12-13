import {mountProphetStories} from './prophet-stories.mjs';
// Enhance the existing five sourced invocations without replacing their Arabic,
// translated meanings, references or copy controls. No network or personal data.
import {DUA_LATIN,LEGACY_DUA_REFS,readDuaFavorites,toggleDuaFavorite} from './duas-preferences.mjs';
import {DAILY_DUAS,DAILY_DUA_TOPICS,dailyDuaUrl,dailyDuaSourceLabel} from './duas-daily.mjs';
import {QURAN_DUAS} from './duas-quran.mjs';
import {qudsiArabic} from './qudsi-arabic.mjs';
import {mountDuaAudio,matchedRecording,savedDuaAudio,downloadDuaAudio,removeDuaAudio,audioPracticeControls,cachedDuaRecordingUrls} from './duas-audio.mjs';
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
 openVerse:tr('Lire dans Noor Al-Imene','Read in Noor Al-Imene','Noor Al-Imene’da oku','In Noor Al-Imene lesen','اقرأ في Noor Al-Imene'),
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


// Original study summaries of the traditional collection; never presented as verbatim divine speech.
export const QUDSI_HADITHS=Object.freeze([
 {
  "id": 1,
  "topic": "mercy",
  "narrator": "Abu Hurayra",
  "collections": "Muslim; al-Bukhari; an-Nasa’i; Ibn Majah",
  "title": {
   "fr": "La miséricorde divine",
   "en": "Divine mercy",
   "tr": "İlahi rahmet",
   "de": "Göttliche Barmherzigkeit",
   "ar": "الرحمة الإلهية"
  },
  "summary": {
   "fr": "Dès la création, Allah a établi la primauté de Sa miséricorde sur Sa colère.",
   "en": "At creation, Allah established the precedence of His mercy over His wrath.",
   "tr": "Allah yaratılışta rahmetinin gazabına üstün geldiğini bildirmiştir.",
   "de": "Bei der Schöpfung bestimmte Allah den Vorrang Seiner Barmherzigkeit vor Seinem Zorn.",
   "ar": "بيّن الحديث سبق رحمة الله وغلبتها على غضبه منذ الخلق."
  },
  "ref": "qudsi40:1",
  "format": "summary"
 },
 {
  "id": 2,
  "topic": "faith",
  "narrator": "Abu Hurayra",
  "collections": "Al-Bukhari; an-Nasa’i",
  "title": {
   "fr": "La résurrection et l’unicité",
   "en": "Resurrection and oneness",
   "tr": "Diriliş ve tevhid",
   "de": "Auferstehung und Einzigkeit",
   "ar": "البعث والتوحيد"
  },
  "summary": {
   "fr": "Nier la résurrection ou attribuer une descendance à Allah contredit Sa puissance et Son unicité absolues.",
   "en": "Denying resurrection or attributing offspring to Allah contradicts His absolute power and oneness.",
   "tr": "Dirilişi inkâr etmek veya Allah’a çocuk isnat etmek O’nun mutlak kudretine ve birliğine aykırıdır.",
   "de": "Die Auferstehung zu leugnen oder Allah Nachkommen zuzuschreiben widerspricht Seiner absoluten Macht und Einzigkeit.",
   "ar": "إنكار البعث ونسبة الولد إلى الله يناقضان كمال قدرته وتوحيده."
  },
  "ref": "qudsi40:2",
  "format": "summary"
 },
 {
  "id": 3,
  "topic": "faith",
  "narrator": "Zayd ibn Khalid al-Juhani",
  "collections": "Al-Bukhari; Malik; an-Nasa’i",
  "title": {
   "fr": "Reconnaissance pour la pluie",
   "en": "Gratitude for rain",
   "tr": "Yağmur nimetine şükür",
   "de": "Dankbarkeit für den Regen",
   "ar": "شكر نعمة المطر"
  },
  "summary": {
   "fr": "Après la pluie, le croyant reconnaît la grâce d’Allah plutôt que d’attribuer aux astres un pouvoir divin.",
   "en": "After rainfall, believers acknowledge Allah’s grace rather than attributing divine power to stars.",
   "tr": "Mümin yağmurdan sonra nimeti Allah’tan bilir, yıldızlara ilahi güç atfetmez.",
   "de": "Nach dem Regen erkennt der Gläubige Allahs Gnade an, statt den Sternen göttliche Macht zuzuschreiben.",
   "ar": "ينسب المؤمن نعمة المطر إلى فضل الله ولا يجعل للكواكب تصرفا إلهيا."
  },
  "ref": "qudsi40:3",
  "format": "summary"
 },
 {
  "id": 4,
  "topic": "faith",
  "narrator": "Abu Hurayra",
  "collections": "Al-Bukhari; Muslim",
  "title": {
   "fr": "Ne pas maudire le temps",
   "en": "Do not curse time",
   "tr": "Zamana sövmemek",
   "de": "Die Zeit nicht verfluchen",
   "ar": "النهي عن سب الدهر"
  },
  "summary": {
   "fr": "Les jours et les nuits sont soumis à Allah ; maudire le temps à cause des malheurs revient à méconnaître Celui qui gouverne les événements.",
   "en": "Days and nights are subject to Allah; cursing time over misfortune overlooks the One who governs events.",
   "tr": "Gece ve gündüz Allah’ın yönetimindedir; musibetlerden dolayı zamana sövmek olayları yöneteni göz ardı eder.",
   "de": "Tag und Nacht unterstehen Allah; die Zeit wegen Unglücks zu verfluchen verkennt den Lenker der Ereignisse.",
   "ar": "الليل والنهار تحت تدبير الله، فلا يسب الدهر بسبب المصائب."
  },
  "ref": "qudsi40:4",
  "format": "summary"
 },
 {
  "id": 5,
  "topic": "sincerity",
  "narrator": "Abu Hurayra",
  "collections": "Muslim; Ibn Majah",
  "title": {
   "fr": "La sincérité exclusive",
   "en": "Exclusive sincerity",
   "tr": "İhlâs",
   "de": "Aufrichtige Hingabe",
   "ar": "الإخلاص"
  },
  "summary": {
   "fr": "L’adoration ne doit pas rechercher un associé à Allah dans son intention ; une œuvre faite ainsi est rejetée.",
   "en": "Worship must not direct its intention to a partner alongside Allah; such a deed is rejected.",
   "tr": "İbadetin niyetinde Allah’a ortak koşulmamalıdır; böyle yapılan amel reddedilir.",
   "de": "Anbetung darf in ihrer Absicht keinen Teilhaber neben Allah suchen; ein solches Werk wird verworfen.",
   "ar": "لا يجعل العابد مع الله شريكا في قصده، فالعمل المشوب بالشرك مردود."
  },
  "ref": "qudsi40:5",
  "format": "summary"
 },
 {
  "id": 6,
  "topic": "sincerity",
  "narrator": "Abu Hurayra",
  "collections": "Muslim; at-Tirmidhi; an-Nasa’i",
  "title": {
   "fr": "Les intentions mises à nu",
   "en": "Intentions exposed",
   "tr": "Niyetlerin ortaya çıkması",
   "de": "Offengelegte Absichten",
   "ar": "انكشاف النيات"
  },
  "summary": {
   "fr": "Le récit de trois personnes jugées rappelle que le savoir, la générosité et le courage perdent leur valeur spirituelle lorsqu’ils visent la réputation.",
   "en": "The account of three people judged warns that knowledge, generosity and courage lose spiritual worth when pursued for reputation.",
   "tr": "Yargılanan üç kişinin kıssası, ilim, cömertlik ve cesaretin şöhret amacıyla manevi değerini yitirdiğini hatırlatır.",
   "de": "Der Bericht über drei Gerichtete warnt vor Wissen, Großzügigkeit und Mut um des Ansehens willen.",
   "ar": "تذكر قصة الثلاثة بأن العلم والإنفاق والشجاعة تفقد ثمرتها الأخروية إذا قصد بها السمعة."
  },
  "ref": "qudsi40:6",
  "format": "summary"
 },
 {
  "id": 7,
  "topic": "worship",
  "narrator": "Uqba ibn Amir",
  "collections": "An-Nasa’i",
  "title": {
   "fr": "La prière loin des regards",
   "en": "Prayer away from others",
   "tr": "Gözlerden uzak namaz",
   "de": "Gebet fern von Blicken",
   "ar": "الصلاة بعيدا عن الأنظار"
  },
  "summary": {
   "fr": "Un berger prie et lance l’appel à la prière en solitude, par crainte révérencielle d’Allah ; le récit souligne la valeur de cette sincérité.",
   "en": "A shepherd calls to prayer and prays in solitude out of reverence for Allah; the account emphasizes sincere worship.",
   "tr": "Bir çoban yalnızken Allah korkusuyla ezan okuyup namaz kılar; kıssa samimi ibadetin değerini gösterir.",
   "de": "Ein Hirte ruft allein zum Gebet und betet aus Ehrfurcht vor Allah; der Bericht betont Aufrichtigkeit.",
   "ar": "راع يؤذن ويصلي وحده خشية لله، وفي الحديث بيان فضل الإخلاص."
  },
  "ref": "qudsi40:7",
  "format": "summary"
 },
 {
  "id": 8,
  "topic": "worship",
  "narrator": "Abu Hurayra",
  "collections": "Muslim; Malik; at-Tirmidhi; Abu Dawud; an-Nasa’i; Ibn Majah",
  "title": {
   "fr": "Le dialogue de la Fatiha",
   "en": "The dialogue of Al-Fatiha",
   "tr": "Fâtiha’nın anlamı",
   "de": "Der Dialog der Fatiha",
   "ar": "مناجاة الفاتحة"
  },
  "summary": {
   "fr": "Le hadith présente la Fatiha comme un échange entre le Seigneur et Son serviteur, de la louange à la demande de guidance.",
   "en": "The hadith presents Al-Fatiha as an exchange between the Lord and His servant, from praise to seeking guidance.",
   "tr": "Hadis Fâtiha’yı hamdden hidayet isteğine uzanan Rab ile kul arasındaki münacat olarak anlatır.",
   "de": "Der Hadith beschreibt die Fatiha als Zwiesprache zwischen Herrn und Diener, vom Lob bis zur Bitte um Rechtleitung.",
   "ar": "يبيّن الحديث ما في الفاتحة من مناجاة بين العبد وربه من الثناء إلى طلب الهداية."
  },
  "ref": "qudsi40:8",
  "format": "summary"
 },
 {
  "id": 9,
  "topic": "worship",
  "narrator": "Abu Hurayra",
  "collections": "At-Tirmidhi; Abu Dawud; an-Nasa’i; Ibn Majah; Ahmad",
  "title": {
   "fr": "Le compte de la prière",
   "en": "Accountability for prayer",
   "tr": "Namazın hesabı",
   "de": "Rechenschaft über das Gebet",
   "ar": "حساب الصلاة"
  },
  "summary": {
   "fr": "La prière occupe la première place dans le bilan des actes ; les prières volontaires peuvent compléter les manques des obligations.",
   "en": "Prayer comes first in the reckoning of deeds; voluntary prayers may make up deficiencies in obligatory worship.",
   "tr": "Amellerin hesabında namaz ilk sıradadır; nafile namazlar farzlardaki eksikleri tamamlayabilir.",
   "de": "Das Gebet steht zuerst bei der Abrechnung; freiwillige Gebete können Mängel der Pflichtgebete ergänzen.",
   "ar": "الصلاة أول ما يحاسب عليه العبد من عمله، وتكمل النوافل ما نقص من الفريضة."
  },
  "ref": "qudsi40:9",
  "format": "summary"
 },
 {
  "id": 10,
  "topic": "worship",
  "narrator": "Abu Hurayra",
  "collections": "Al-Bukhari; Muslim; Malik; at-Tirmidhi; an-Nasa’i; Ibn Majah",
  "title": {
   "fr": "La récompense du jeûne",
   "en": "The reward of fasting",
   "tr": "Orucun mükâfatı",
   "de": "Der Lohn des Fastens",
   "ar": "جزاء الصيام"
  },
  "summary": {
   "fr": "Le jeûne pratiqué pour Allah reçoit une récompense particulière ; il protège et procure une joie ici-bas et dans l’au-delà.",
   "en": "Fasting for Allah carries a special reward; it protects and brings joy in this life and the next.",
   "tr": "Allah için tutulan orucun özel mükâfatı vardır; korur, dünyada ve ahirette sevinç verir.",
   "de": "Fasten für Allah hat besonderen Lohn; es schützt und schenkt Freude im Diesseits und Jenseits.",
   "ar": "للصيام لله جزاء خاص، وهو وقاية وسبب فرح في الدنيا والآخرة."
  },
  "ref": "qudsi40:10",
  "format": "summary"
 },
 {
  "id": 11,
  "topic": "charity",
  "narrator": "Abu Hurayra",
  "collections": "Al-Bukhari; Muslim",
  "title": {
   "fr": "Donner avec confiance",
   "en": "Giving with trust",
   "tr": "Güvenle infak",
   "de": "Vertrauensvoll geben",
   "ar": "الإنفاق مع التوكل"
  },
  "summary": {
   "fr": "Le hadith encourage à donner en plaçant sa confiance dans la générosité d’Allah, sans transformer cette promesse en calcul financier.",
   "en": "The hadith encourages giving with trust in Allah’s generosity, not treating the promise as a financial calculation.",
   "tr": "Hadis Allah’ın cömertliğine güvenerek infakı teşvik eder; vaat mali bir hesap değildir.",
   "de": "Der Hadith ermutigt zum Geben im Vertrauen auf Allahs Großzügigkeit, nicht als finanzielle Rechnung.",
   "ar": "يحث الحديث على الإنفاق ثقة بكرم الله دون تحويل الوعد إلى حساب مالي."
  },
  "ref": "qudsi40:11",
  "format": "summary"
 },
 {
  "id": 12,
  "topic": "charity",
  "narrator": "Abu Masud al-Ansari",
  "collections": "Muslim; al-Bukhari; an-Nasa’i",
  "title": {
   "fr": "La clémence envers le débiteur",
   "en": "Leniency towards debtors",
   "tr": "Borçluya kolaylık",
   "de": "Nachsicht gegenüber Schuldnern",
   "ar": "التجاوز عن المعسر"
  },
  "summary": {
   "fr": "Un homme habitué à faciliter les dettes des personnes en difficulté bénéficie lui-même de la clémence d’Allah.",
   "en": "A man who regularly eased the burden of struggling debtors receives Allah’s leniency himself.",
   "tr": "Zor durumdaki borçlulara kolaylık gösteren kişi Allah’ın bağışlamasına mazhar olur.",
   "de": "Ein Mann, der bedrängten Schuldnern entgegenkam, erfährt selbst Allahs Nachsicht.",
   "ar": "رجل كان يتجاوز عن المعسرين فجازاه الله بالتجاوز عنه."
  },
  "ref": "qudsi40:12",
  "format": "summary"
 },
 {
  "id": 13,
  "topic": "charity",
  "narrator": "Adi ibn Hatim",
  "collections": "Al-Bukhari",
  "title": {
   "fr": "Même un petit bien",
   "en": "Even a small good deed",
   "tr": "Küçük iyiliğin değeri",
   "de": "Auch eine kleine gute Tat",
   "ar": "فضل اليسير من الخير"
  },
  "summary": {
   "fr": "La responsabilité personnelle devant Allah donne son importance à toute aumône et même à une parole bienveillante.",
   "en": "Personal accountability before Allah gives value to every act of charity and even a kind word.",
   "tr": "Allah huzurundaki kişisel sorumluluk, her sadakaya ve güzel söze değer kazandırır.",
   "de": "Persönliche Verantwortung vor Allah verleiht jeder Spende und auch einem freundlichen Wort Bedeutung.",
   "ar": "المحاسبة أمام الله تبين قيمة الصدقة ولو يسيرة والكلمة الطيبة."
  },
  "ref": "qudsi40:13",
  "format": "summary"
 },
 {
  "id": 14,
  "topic": "worship",
  "narrator": "Abu Hurayra",
  "collections": "Muslim; al-Bukhari; at-Tirmidhi; an-Nasa’i",
  "title": {
   "fr": "Les assemblées de rappel",
   "en": "Gatherings of remembrance",
   "tr": "Zikir meclisleri",
   "de": "Versammlungen des Gedenkens",
   "ar": "مجالس الذكر"
  },
  "summary": {
   "fr": "Les anges recherchent les assemblées consacrées au rappel d’Allah ; le récit met en avant la miséricorde accordée à leurs participants.",
   "en": "Angels seek gatherings devoted to remembering Allah; the account highlights the mercy granted to participants.",
   "tr": "Melekler Allah’ın zikredildiği meclisleri arar; hadis katılanlara verilen rahmeti anlatır.",
   "de": "Engel suchen Versammlungen des Allah-Gedenkens; der Bericht hebt die Barmherzigkeit für Teilnehmende hervor.",
   "ar": "تلتمس الملائكة مجالس ذكر الله، ويبين الحديث فضل الرحمة بأهلها."
  },
  "ref": "qudsi40:14",
  "format": "summary"
 },
 {
  "id": 15,
  "topic": "mercy",
  "narrator": "Abu Hurayra",
  "collections": "Al-Bukhari; Muslim; at-Tirmidhi; Ibn Majah",
  "title": {
   "fr": "Espérer en Allah",
   "en": "Hope in Allah",
   "tr": "Allah’a hüsnüzan",
   "de": "Hoffnung auf Allah",
   "ar": "حسن الظن بالله"
  },
  "summary": {
   "fr": "Le rappel d’Allah et les efforts pour se rapprocher de Lui s’accompagnent de l’espérance en Sa miséricorde.",
   "en": "Remembering Allah and striving to draw near to Him go together with hope in His mercy.",
   "tr": "Allah’ı zikretmek ve O’na yaklaşmak için çabalamak rahmetini ummakla birleşir.",
   "de": "Allahs Gedenken und das Streben nach Seiner Nähe gehen mit Hoffnung auf Seine Barmherzigkeit einher.",
   "ar": "يجمع الحديث بين حسن الظن بالله وذكره والسعي إلى التقرب إليه."
  },
  "ref": "qudsi40:15",
  "format": "summary"
 },
 {
  "id": 16,
  "topic": "sincerity",
  "narrator": "Ibn Abbas",
  "collections": "Al-Bukhari; Muslim",
  "title": {
   "fr": "Le poids des intentions",
   "en": "The weight of intentions",
   "tr": "Niyetlerin değeri",
   "de": "Das Gewicht der Absichten",
   "ar": "ميزان النيات"
  },
  "summary": {
   "fr": "Allah multiplie la récompense du bien et ne multiplie pas de la même façon les fautes ; le récit distingue intentions et actes.",
   "en": "Allah multiplies the reward of good without multiplying wrongdoing in the same way; the account distinguishes intentions and actions.",
   "tr": "Allah iyiliğin sevabını katlar, kötülüğü aynı şekilde katlamaz; hadis niyetle ameli ayırır.",
   "de": "Allah vervielfacht den Lohn des Guten, nicht aber Verfehlungen in gleicher Weise; Absicht und Tat werden unterschieden.",
   "ar": "يضاعف الله الحسنات ولا يضاعف السيئات على النحو نفسه، ويفرق الحديث بين الهم والعمل."
  },
  "ref": "qudsi40:16",
  "format": "summary"
 },
 {
  "id": 17,
  "topic": "justice",
  "narrator": "Abu Dharr al-Ghifari",
  "collections": "Muslim; at-Tirmidhi; Ibn Majah",
  "title": {
   "fr": "L’interdiction de l’injustice",
   "en": "The prohibition of oppression",
   "tr": "Zulmün yasaklanması",
   "de": "Das Verbot von Unrecht",
   "ar": "تحريم الظلم"
  },
  "summary": {
   "fr": "Allah interdit l’injustice entre les personnes, invite à Lui demander guidance et pardon, et rappelle que chacun répond de ses actes.",
   "en": "Allah forbids oppression between people, invites them to seek guidance and forgiveness, and reminds them of accountability.",
   "tr": "Allah insanlar arasında zulmü yasaklar, hidayet ve af istemeye çağırır, herkesin amelinden sorumlu olduğunu bildirir.",
   "de": "Allah verbietet Unrecht unter Menschen, lädt zur Bitte um Rechtleitung und Vergebung ein und erinnert an Verantwortung.",
   "ar": "يحرم الله الظلم بين العباد ويدعوهم إلى طلب الهداية والمغفرة ويذكرهم بالجزاء على أعمالهم."
  },
  "ref": "qudsi40:17",
  "format": "summary"
 },
 {
  "id": 18,
  "topic": "charity",
  "narrator": "Abu Hurayra",
  "collections": "Muslim",
  "title": {
   "fr": "Visiter et aider les personnes vulnérables",
   "en": "Visiting and helping vulnerable people",
   "tr": "Muhtaçları ziyaret ve yardım",
   "de": "Bedürftige besuchen und helfen",
   "ar": "عيادة المريض وإغاثة المحتاج"
  },
  "summary": {
   "fr": "Visiter le malade, nourrir l’affamé et donner à boire à l’assoiffé sont des œuvres dont la récompense est auprès d’Allah.",
   "en": "Visiting the sick, feeding the hungry and giving drink to the thirsty are deeds whose reward is with Allah.",
   "tr": "Hastayı ziyaret etmek, aç olanı doyurmak ve susayana su vermek Allah katında karşılığı olan amellerdir.",
   "de": "Kranke besuchen, Hungrige speisen und Durstigen zu trinken geben sind Taten, deren Lohn bei Allah liegt.",
   "ar": "عيادة المريض وإطعام الجائع وسقي العطشان أعمال يجد العبد أجرها عند الله."
  },
  "ref": "qudsi40:18",
  "format": "summary"
 },
 {
  "id": 19,
  "topic": "justice",
  "narrator": "Abu Hurayra",
  "collections": "Abu Dawud; Ibn Majah; Ahmad; variant in Muslim",
  "title": {
   "fr": "Se préserver de l’orgueil",
   "en": "Guarding against arrogance",
   "tr": "Kibirden korunmak",
   "de": "Sich vor Hochmut schützen",
   "ar": "التحذير من الكبر"
  },
  "summary": {
   "fr": "La grandeur absolue appartient à Allah ; le récit met en garde contre l’arrogance humaine.",
   "en": "Absolute greatness belongs to Allah; the account warns against human arrogance.",
   "tr": "Mutlak büyüklük Allah’a aittir; hadis insanın kibirlenmesine karşı uyarır.",
   "de": "Absolute Größe gebührt Allah; der Bericht warnt vor menschlichem Hochmut.",
   "ar": "الكبرياء والعظمة المطلقة لله، وفي الحديث تحذير من كبر الإنسان."
  },
  "ref": "qudsi40:19",
  "format": "summary"
 },
 {
  "id": 20,
  "topic": "justice",
  "narrator": "Abu Hurayra",
  "collections": "Muslim; Malik; Abu Dawud",
  "title": {
   "fr": "La réconciliation",
   "en": "Reconciliation",
   "tr": "Barışmak",
   "de": "Versöhnung",
   "ar": "الإصلاح بين المتخاصمين"
  },
  "summary": {
   "fr": "Le récit du pardon accordé le lundi et le jeudi avertit que l’hostilité entre personnes peut en retarder le bénéfice jusqu’à leur réconciliation.",
   "en": "The account of forgiveness on Mondays and Thursdays warns that hostility can delay its benefit until reconciliation.",
   "tr": "Pazartesi ve perşembe bağışlanmasına dair hadis, düşmanlığın barışıncaya kadar bundan yararlanmayı geciktirebileceğini bildirir.",
   "de": "Der Bericht über Vergebung am Montag und Donnerstag warnt, dass Feindschaft den Nutzen bis zur Versöhnung verzögern kann.",
   "ar": "يذكر الحديث المغفرة يومي الاثنين والخميس ويحذر من الشحناء التي تؤخرها حتى الإصلاح."
  },
  "ref": "qudsi40:20",
  "format": "summary"
 },
 {
  "id": 21,
  "topic": "justice",
  "narrator": "Abu Hurayra",
  "collections": "Al-Bukhari; Ibn Majah; Ahmad",
  "title": {
   "fr": "Les droits des personnes",
   "en": "People’s rights",
   "tr": "Kul hakları",
   "de": "Die Rechte der Menschen",
   "ar": "حقوق العباد"
  },
  "summary": {
   "fr": "Trahir sa parole, asservir une personne libre et priver un travailleur de son salaire sont de graves injustices.",
   "en": "Breaking a pledged word, enslaving a free person and withholding a worker’s wages are grave wrongs.",
   "tr": "Verilen sözü bozmak, özgür insanı köleleştirmek ve işçinin ücretini vermemek ağır zulümlerdir.",
   "de": "Wortbruch, Versklavung eines freien Menschen und Vorenthalten des Arbeitslohns sind schweres Unrecht.",
   "ar": "الغدر بالعهد واسترقاق الحر ومنع الأجير أجره من عظائم الظلم."
  },
  "ref": "qudsi40:21",
  "format": "summary"
 },
 {
  "id": 22,
  "topic": "justice",
  "narrator": "Abu Said al-Khudri",
  "collections": "Ibn Majah",
  "title": {
   "fr": "Le courage moral",
   "en": "Moral courage",
   "tr": "Ahlaki cesaret",
   "de": "Moralischer Mut",
   "ar": "الشجاعة في قول الحق"
  },
  "summary": {
   "fr": "Le récit avertit contre le silence motivé par la seule peur du regard des autres lorsqu’une parole juste est requise.",
   "en": "The account warns against remaining silent solely out of fear of others when a truthful word is called for.",
   "tr": "Hadis, doğru söz gerektiğinde yalnız insanların korkusuyla susmaya karşı uyarır.",
   "de": "Der Bericht warnt davor, allein aus Menschenfurcht zu schweigen, wenn ein wahres Wort gefordert ist.",
   "ar": "يحذر الحديث من ترك القول الواجب خوفا من الناس."
  },
  "ref": "qudsi40:22",
  "format": "summary"
 },
 {
  "id": 23,
  "topic": "mercy",
  "narrator": "Abu Hurayra",
  "collections": "Muslim 2566 (primary reference)",
  "title": {
   "fr": "S’aimer pour Allah",
   "en": "Loving one another for Allah",
   "tr": "Allah için sevmek",
   "de": "Einander um Allahs willen lieben",
   "ar": "المحبة في الله"
  },
  "summary": {
   "fr": "Le hadith évoque la protection accordée au Jour dernier à ceux dont l’affection mutuelle est motivée par Allah.",
   "en": "The hadith describes protection on the Last Day for those whose mutual affection is for Allah.",
   "tr": "Hadis, Allah için birbirini sevenlere ahirette verilecek himayeyi anlatır.",
   "de": "Der Hadith beschreibt Schutz am Jüngsten Tag für Menschen, die einander um Allahs willen lieben.",
   "ar": "يبين الحديث فضل المتحابين في الله وما لهم من الظل يوم القيامة."
  },
  "ref": "qudsi40:23",
  "format": "summary"
 },
 {
  "id": 24,
  "topic": "mercy",
  "narrator": "Abu Hurayra",
  "collections": "Muslim; al-Bukhari; Malik; at-Tirmidhi",
  "title": {
   "fr": "L’amour d’Allah",
   "en": "Allah’s love",
   "tr": "Allah’ın sevgisi",
   "de": "Allahs Liebe",
   "ar": "محبة الله"
  },
  "summary": {
   "fr": "Le récit rapporte que l’amour d’Allah pour un serviteur est annoncé à Jibril et aux habitants du ciel, puis qu’une acceptation lui est accordée sur terre.",
   "en": "The account describes Allah’s love for a servant being announced to Gabriel and the inhabitants of heaven, followed by acceptance on earth.",
   "tr": "Allah’ın bir kulunu sevmesinin Cebrail’e ve gök ehline bildirildiği, ardından yeryüzünde kabul nasip olduğu anlatılır.",
   "de": "Allahs Liebe zu einem Diener wird Gabriel und den Himmelsbewohnern bekanntgegeben; danach wird ihm Annahme auf Erden gewährt.",
   "ar": "يذكر الحديث إخبار جبريل وأهل السماء بمحبة الله لعبد ثم وضع القبول له في الأرض."
  },
  "ref": "qudsi40:24",
  "format": "summary"
 },
 {
  "id": 25,
  "topic": "worship",
  "narrator": "Abu Hurayra",
  "collections": "Al-Bukhari",
  "title": {
   "fr": "Les obligations puis les œuvres volontaires",
   "en": "Duties then voluntary deeds",
   "tr": "Farzlar ve nafileler",
   "de": "Pflichten und freiwillige Werke",
   "ar": "الفرائض ثم النوافل"
  },
  "summary": {
   "fr": "Le rapprochement d’Allah commence par les obligations, puis se poursuit par les œuvres volontaires ; le récit évoque l’amour et la protection divins.",
   "en": "Drawing near to Allah begins with duties and continues through voluntary deeds; the account describes divine love and protection.",
   "tr": "Allah’a yakınlaşma farzlarla başlar, nafilelerle sürer; hadis ilahi sevgi ve himayeyi anlatır.",
   "de": "Die Annäherung an Allah beginnt mit Pflichten und setzt sich mit freiwilligen Werken fort; der Bericht nennt göttliche Liebe und Schutz.",
   "ar": "يبدأ التقرب إلى الله بالفرائض ثم النوافل، ويبين الحديث فضل المحبة والحفظ."
  },
  "ref": "qudsi40:25",
  "format": "summary"
 },
 {
  "id": 26,
  "topic": "sincerity",
  "narrator": "Abu Umama",
  "collections": "At-Tirmidhi; Ahmad; Ibn Majah",
  "title": {
   "fr": "La foi dans la discrétion",
   "en": "Faith in modest circumstances",
   "tr": "Gösterişsiz iman",
   "de": "Glaube in Bescheidenheit",
   "ar": "الإيمان في الخفاء"
  },
  "summary": {
   "fr": "Le récit valorise la prière, la sincérité loin des regards et la patience lorsque les moyens de subsistance sont modestes.",
   "en": "The account values prayer, sincerity away from public attention and patience with modest means.",
   "tr": "Hadis namazı, gizli ihlâsı ve sınırlı rızka sabretmeyi över.",
   "de": "Der Bericht würdigt Gebet, Aufrichtigkeit fern der Öffentlichkeit und Geduld bei bescheidenen Mitteln.",
   "ar": "يبرز الحديث فضل الصلاة والإخلاص في السر والصبر على الكفاف."
  },
  "ref": "qudsi40:26",
  "format": "summary"
 },
 {
  "id": 27,
  "topic": "hereafter",
  "narrator": "Masruq / Abdullah ibn Masud",
  "collections": "Muslim; at-Tirmidhi; an-Nasa’i; Ibn Majah",
  "title": {
   "fr": "La vie après la mort",
   "en": "Life after death",
   "tr": "Ölümden sonraki hayat",
   "de": "Das Leben nach dem Tod",
   "ar": "حياة الشهداء في البرزخ"
  },
  "summary": {
   "fr": "En commentant le verset 3:169, le récit décrit la récompense des martyrs dans l’au-delà. Il ne prescrit aucune action violente.",
   "en": "Explaining verse 3:169, the account describes the reward of martyrs in the hereafter. It does not prescribe violence.",
   "tr": "3:169 ayetini açıklayan hadis şehitlerin ahiretteki nimetini anlatır; şiddet emri vermez.",
   "de": "Zur Erklärung von Vers 3:169 beschreibt der Bericht den Lohn der Märtyrer im Jenseits; er schreibt keine Gewalt vor.",
   "ar": "يفسر الحديث الآية 3:169 بذكر نعيم الشهداء بعد الموت، وليس فيه أمر بفعل العنف."
  },
  "ref": "qudsi40:27",
  "format": "summary"
 },
 {
  "id": 28,
  "topic": "hereafter",
  "narrator": "Jundub ibn Abdullah",
  "collections": "Al-Bukhari",
  "title": {
   "fr": "Préserver la vie",
   "en": "Preserving life",
   "tr": "Hayatı korumak",
   "de": "Das Leben bewahren",
   "ar": "حفظ النفس"
  },
  "summary": {
   "fr": "Le récit d’un homme accablé par sa souffrance rappelle la gravité de l’atteinte à sa propre vie. Il ne permet pas de juger le destin d’une personne particulière.",
   "en": "The account of a man overwhelmed by suffering warns of the gravity of taking one’s own life. It does not authorize judgment of any individual’s fate.",
   "tr": "Acısına dayanamayan bir kişinin kıssası cana kıymanın ağırlığını hatırlatır; herhangi bir kişinin sonu hakkında hüküm verdirmez.",
   "de": "Der Bericht über einen von Leid überwältigten Mann erinnert an die Schwere der Selbsttötung; er erlaubt kein Urteil über das Schicksal einzelner Menschen.",
   "ar": "تذكر القصة بحرمة الاعتداء على النفس، ولا تسوغ الحكم على مصير شخص بعينه."
  },
  "ref": "qudsi40:28",
  "format": "summary"
 },
 {
  "id": 29,
  "topic": "mercy",
  "narrator": "Abu Hurayra",
  "collections": "Al-Bukhari",
  "title": {
   "fr": "La patience dans le deuil",
   "en": "Patience in bereavement",
   "tr": "Kayıp karşısında sabır",
   "de": "Geduld in der Trauer",
   "ar": "الصبر عند الفقد"
  },
  "summary": {
   "fr": "Le récit promet une immense récompense au croyant qui endure la perte d’un être cher en espérant la récompense d’Allah.",
   "en": "The account promises great reward to a believer who endures the loss of a loved one while hoping for Allah’s reward.",
   "tr": "Hadis sevdiğini kaybedip Allah’tan ecir umarak sabreden mümine büyük mükâfat bildirir.",
   "de": "Der Bericht verheißt großen Lohn für gläubige Menschen, die den Verlust eines geliebten Menschen im Vertrauen auf Allahs Lohn ertragen.",
   "ar": "يبشر الحديث المؤمن الصابر المحتسب عند فقد حبيبه بعظيم الأجر."
  },
  "ref": "qudsi40:29",
  "format": "summary"
 },
 {
  "id": 30,
  "topic": "hereafter",
  "narrator": "Abu Hurayra / Aisha",
  "collections": "Al-Bukhari; Malik",
  "title": {
   "fr": "La rencontre avec Allah",
   "en": "Meeting Allah",
   "tr": "Allah’a kavuşmak",
   "de": "Die Begegnung mit Allah",
   "ar": "لقاء الله"
  },
  "summary": {
   "fr": "Le Prophète distingue la crainte naturelle de mourir de la disposition du croyant lorsqu’il reçoit l’annonce de la miséricorde divine.",
   "en": "The Prophet distinguishes natural fear of death from the believer’s disposition on receiving glad tidings of divine mercy.",
   "tr": "Peygamber ölümün doğal korkusuyla mümine rahmet müjdelendiğinde oluşan hali ayırır.",
   "de": "Der Prophet unterscheidet natürliche Todesfurcht von der Haltung des Gläubigen bei der frohen Botschaft göttlicher Barmherzigkeit.",
   "ar": "يفرق النبي بين كراهية الموت الطبيعية وحال المؤمن حين يبشر برحمة الله."
  },
  "ref": "qudsi40:30",
  "format": "summary"
 },
 {
  "id": 31,
  "topic": "mercy",
  "narrator": "Jundub",
  "collections": "Muslim",
  "title": {
   "fr": "Ne pas désespérer autrui",
   "en": "Do not deny others hope",
   "tr": "Başkalarını ümitsizliğe düşürmemek",
   "de": "Anderen Hoffnung nicht absprechen",
   "ar": "عدم التألي على الله"
  },
  "summary": {
   "fr": "Un homme prétend qu’Allah ne pardonnera jamais à un autre ; le récit montre le danger de s’arroger le jugement divin.",
   "en": "A man claims Allah will never forgive another; the account shows the danger of presuming to pronounce divine judgment.",
   "tr": "Bir kişi Allah’ın başkasını asla bağışlamayacağını söyler; hadis ilahi hükme kalkışmanın tehlikesini gösterir.",
   "de": "Ein Mann behauptet, Allah werde einem anderen niemals vergeben; der Bericht warnt vor der Anmaßung göttlichen Urteils.",
   "ar": "يزعم رجل أن الله لن يغفر لآخر، وفي الحديث تحذير من التألي على الله."
  },
  "ref": "qudsi40:31",
  "format": "summary"
 },
 {
  "id": 32,
  "topic": "mercy",
  "narrator": "Abu Hurayra",
  "collections": "Muslim; al-Bukhari; an-Nasa’i; Ibn Majah",
  "title": {
   "fr": "La grandeur du pardon",
   "en": "The vastness of forgiveness",
   "tr": "Bağışlamanın enginliği",
   "de": "Die Weite der Vergebung",
   "ar": "سعة المغفرة"
  },
  "summary": {
   "fr": "Le récit d’un homme qui craignait le jugement d’Allah malgré ses graves fautes illustre l’étendue du pardon divin.",
   "en": "The account of a man who feared Allah’s judgment despite grave wrongdoing illustrates the vastness of divine forgiveness.",
   "tr": "Ağır hatalarına rağmen Allah’ın hesabından korkan kişinin kıssası ilahi affın enginliğini gösterir.",
   "de": "Der Bericht über einen Mann, der trotz schwerer Verfehlungen Allahs Gericht fürchtete, zeigt die Weite göttlicher Vergebung.",
   "ar": "قصة رجل خشي حساب الله مع كثرة ذنوبه تبين سعة المغفرة."
  },
  "ref": "qudsi40:32",
  "format": "summary"
 },
 {
  "id": 33,
  "topic": "mercy",
  "narrator": "Abu Hurayra",
  "collections": "Muslim; al-Bukhari",
  "title": {
   "fr": "Revenir après une faute",
   "en": "Returning after a sin",
   "tr": "Günahtan sonra dönmek",
   "de": "Umkehr nach einer Sünde",
   "ar": "تجديد التوبة"
  },
  "summary": {
   "fr": "Le récit répète l’accueil du repentir lorsque le serviteur reconnaît sa faute et revient à Allah ; ce n’est pas une permission de pécher volontairement.",
   "en": "The account repeats the acceptance of repentance when a servant acknowledges wrongdoing and turns back to Allah; it is not permission to sin deliberately.",
   "tr": "Kul hatasını kabul edip Allah’a döndüğünde tövbenin kabulü anlatılır; bu, bilerek günah işleme izni değildir.",
   "de": "Der Bericht wiederholt die Annahme der Reue, wenn der Diener seine Schuld erkennt und umkehrt; er erlaubt kein absichtliches Sündigen.",
   "ar": "يكرر الحديث قبول التوبة عند اعتراف العبد بذنبه ورجوعه إلى الله، وليس إذنا بتعمد المعصية."
  },
  "ref": "qudsi40:33",
  "format": "summary"
 },
 {
  "id": 34,
  "topic": "mercy",
  "narrator": "Anas ibn Malik",
  "collections": "At-Tirmidhi; Ahmad",
  "title": {
   "fr": "L’espoir du pardon",
   "en": "Hope for forgiveness",
   "tr": "Af ümidi",
   "de": "Hoffnung auf Vergebung",
   "ar": "رجاء المغفرة"
  },
  "summary": {
   "fr": "L’invocation, l’espérance, la demande de pardon et l’unicité d’Allah sont au cœur de ce récit sur l’immensité de Sa miséricorde.",
   "en": "Supplication, hope, seeking forgiveness and Allah’s oneness are central to this account of His vast mercy.",
   "tr": "Dua, ümit, istiğfar ve tevhid Allah’ın engin rahmetini anlatan bu hadisin merkezindedir.",
   "de": "Bittgebet, Hoffnung, Vergebungsbitte und Allahs Einzigkeit stehen im Mittelpunkt dieses Berichts über Seine Barmherzigkeit.",
   "ar": "الدعاء والرجاء والاستغفار والتوحيد من معاني هذا الحديث في سعة رحمة الله."
  },
  "ref": "qudsi40:34",
  "format": "summary"
 },
 {
  "id": 35,
  "topic": "worship",
  "narrator": "Abu Hurayra",
  "collections": "Al-Bukhari; Muslim; Malik; at-Tirmidhi; Abu Dawud",
  "title": {
   "fr": "Le dernier tiers de la nuit",
   "en": "The final third of the night",
   "tr": "Gecenin son üçte biri",
   "de": "Das letzte Drittel der Nacht",
   "ar": "الثلث الأخير من الليل"
  },
  "summary": {
   "fr": "Le hadith invite à profiter du dernier tiers de la nuit pour invoquer Allah, Lui présenter ses besoins et demander pardon.",
   "en": "The hadith encourages using the final third of the night to call upon Allah, present one’s needs and seek forgiveness.",
   "tr": "Hadis gecenin son üçte birinde Allah’a dua etmeyi, ihtiyaçlarını arz etmeyi ve af dilemeyi teşvik eder.",
   "de": "Der Hadith ermutigt dazu, im letzten Nachtdrittel Allah anzurufen, Bedürfnisse vorzutragen und um Vergebung zu bitten.",
   "ar": "يرغب الحديث في الدعاء والسؤال والاستغفار في الثلث الأخير من الليل."
  },
  "ref": "qudsi40:35",
  "format": "summary"
 },
 {
  "id": 36,
  "topic": "hereafter",
  "narrator": "Anas ibn Malik",
  "collections": "Al-Bukhari; Muslim; at-Tirmidhi; Ibn Majah",
  "title": {
   "fr": "L’intercession au Jour dernier",
   "en": "Intercession on the Last Day",
   "tr": "Ahirette şefaat",
   "de": "Fürsprache am Jüngsten Tag",
   "ar": "الشفاعة يوم القيامة"
  },
  "summary": {
   "fr": "Le long récit de l’intercession souligne que celle-ci dépend de la permission d’Allah et rapporte le rôle du Prophète au Jour dernier.",
   "en": "The long account of intercession emphasizes that it depends on Allah’s permission and describes the Prophet’s role on the Last Day.",
   "tr": "Uzun şefaat hadisi şefaatin Allah’ın iznine bağlı olduğunu ve Peygamberin ahiretteki rolünü anlatır.",
   "de": "Der lange Bericht betont, dass Fürsprache von Allahs Erlaubnis abhängt, und schildert die Rolle des Propheten am Jüngsten Tag.",
   "ar": "يبين الحديث الطويل أن الشفاعة بإذن الله ويذكر مقام النبي يوم القيامة."
  },
  "ref": "qudsi40:36",
  "format": "summary"
 },
 {
  "id": 37,
  "topic": "hereafter",
  "narrator": "Abu Hurayra",
  "collections": "Al-Bukhari; Muslim; at-Tirmidhi; Ibn Majah",
  "title": {
   "fr": "Les bienfaits du Paradis",
   "en": "The blessings of Paradise",
   "tr": "Cennetin nimetleri",
   "de": "Die Gaben des Paradieses",
   "ar": "نعيم الجنة"
  },
  "summary": {
   "fr": "Les récompenses préparées pour les serviteurs pieux dépassent l’expérience et l’imagination humaines ; le récit renvoie aussi à Coran 32:17.",
   "en": "The rewards prepared for righteous servants surpass human experience and imagination; the account also points to Quran 32:17.",
   "tr": "Salih kullara hazırlanan nimetler insan deneyimi ve hayalini aşar; hadis 32:17 ayetine de işaret eder.",
   "de": "Die für rechtschaffene Diener bereiteten Gaben übersteigen menschliche Erfahrung und Vorstellung; der Bericht verweist auch auf Koran 32:17.",
   "ar": "ما أعد للصالحين من النعيم يفوق إدراك البشر، ويشير الحديث إلى الآية 32:17."
  },
  "ref": "qudsi40:37",
  "format": "summary"
 },
 {
  "id": 38,
  "topic": "hereafter",
  "narrator": "Abu Hurayra",
  "collections": "At-Tirmidhi; Abu Dawud; an-Nasa’i",
  "title": {
   "fr": "L’effort et la maîtrise des désirs",
   "en": "Effort and self-restraint",
   "tr": "Çaba ve nefsin terbiyesi",
   "de": "Anstrengung und Selbstbeherrschung",
   "ar": "المجاهدة وضبط الشهوات"
  },
  "summary": {
   "fr": "Le récit de Jibril illustre que la voie du Paradis comporte des efforts, tandis que des désirs trompeurs peuvent conduire au mal.",
   "en": "The account of Gabriel illustrates that the path to Paradise involves effort, while deceptive desires can lead to wrongdoing.",
   "tr": "Cebrail kıssası cennet yolunda çaba gerektiğini, aldatıcı arzuların kötülüğe götürebileceğini gösterir.",
   "de": "Der Bericht über Gabriel zeigt, dass der Weg zum Paradies Anstrengung erfordert und trügerische Begierden zum Übel führen können.",
   "ar": "يبين خبر جبريل أن طريق الجنة يحتاج مجاهدة وأن الشهوات قد تجر إلى الشر."
  },
  "ref": "qudsi40:38",
  "format": "summary"
 },
 {
  "id": 39,
  "topic": "hereafter",
  "narrator": "Abu Said al-Khudri",
  "collections": "Muslim; al-Bukhari; at-Tirmidhi",
  "title": {
   "fr": "Miséricorde et justice dans l’au-delà",
   "en": "Mercy and justice in the hereafter",
   "tr": "Ahirette rahmet ve adalet",
   "de": "Barmherzigkeit und Gerechtigkeit im Jenseits",
   "ar": "الرحمة والعدل في الآخرة"
  },
  "summary": {
   "fr": "Le récit du débat entre le Paradis et l’Enfer rappelle que la puissance, l’orgueil ou la faiblesse sociale ne déterminent pas seuls la valeur d’une personne devant Allah.",
   "en": "The account of Paradise and Hell reminds readers that power, arrogance or social weakness alone do not determine a person’s worth before Allah.",
   "tr": "Cennet ve cehennemin konuşması güç, kibir veya toplumsal zayıflığın Allah katındaki değeri tek başına belirlemediğini hatırlatır.",
   "de": "Der Bericht über Paradies und Hölle erinnert daran, dass Macht, Hochmut oder soziale Schwäche allein den Wert vor Allah nicht bestimmen.",
   "ar": "يذكر خبر احتجاج الجنة والنار بأن المكانة الدنيوية ليست وحدها ميزان العبد عند الله."
  },
  "ref": "qudsi40:39",
  "format": "summary"
 },
 {
  "id": 40,
  "topic": "hereafter",
  "narrator": "Abu Said al-Khudri",
  "collections": "Al-Bukhari; Muslim; at-Tirmidhi",
  "title": {
   "fr": "L’agrément d’Allah",
   "en": "Allah’s pleasure",
   "tr": "Allah’ın rızası",
   "de": "Allahs Wohlgefallen",
   "ar": "رضوان الله"
  },
  "summary": {
   "fr": "Au-delà des bienfaits du Paradis, le récit présente l’agrément durable d’Allah comme une récompense encore plus grande.",
   "en": "Beyond the blessings of Paradise, the account presents Allah’s lasting pleasure as an even greater reward.",
   "tr": "Cennet nimetlerinin ötesinde Allah’ın kalıcı rızası daha büyük bir mükâfat olarak anlatılır.",
   "de": "Über die Gaben des Paradieses hinaus erscheint Allahs bleibendes Wohlgefallen als noch größerer Lohn.",
   "ar": "يبيّن الحديث أن رضوان الله الدائم أعظم من سائر نعيم الجنة."
  },
  "ref": "qudsi40:40",
  "format": "summary"
 }
]);
const qudsiWords={
 arabic:tr('Lire le texte arabe','Read Arabic text','Arapça metni oku','Arabischen Text lesen','قراءة النص العربي'),
 closeArabic:tr('Masquer le texte arabe','Hide Arabic text','Arapça metni gizle','Arabischen Text ausblenden','إخفاء النص العربي'),
 arabicNote:tr('15 textes arabes classiques sont intégrés hors connexion après comparaison de deux transcriptions numériques du même recueil. Relecture religieuse indépendante à réaliser. Les résumés restent distincts des textes et ne sont pas des traductions intégrales.','15 classical Arabic texts are included offline after comparing two digital transcriptions of the same collection. Independent scholarly review is pending. Summaries remain separate and are not full translations.','Aynı derlemenin iki dijital aktarımı karşılaştırılarak 15 klasik Arapça metin çevrimdışı eklendi. Bağımsız ilmî inceleme bekleniyor. Özetler ayrı olup tam çeviri değildir.','15 klassische arabische Texte sind nach Vergleich zweier digitaler Abschriften derselben Sammlung offline enthalten. Eine unabhängige fachliche Prüfung steht aus. Zusammenfassungen sind getrennt und keine vollständigen Übersetzungen.','أدرجت 15 رواية عربية كلاسيكية دون اتصال بعد مقارنة نسختين رقميتين من المجموعة نفسها. لا تزال المراجعة العلمية المستقلة مطلوبة. الخلاصات منفصلة وليست ترجمات كاملة.'),
 editorialNotes:tr('Les appels de notes de cette transcription sont omis ; consulter la source pour les annotations.','Editorial note markers are omitted from this transcription; consult the source for annotations.','Bu aktarımda dipnot işaretleri çıkarılmıştır; açıklamalar için kaynağa bakın.','Fußnotenzeichen dieser Abschrift wurden weggelassen; Anmerkungen siehe Quelle.','حذفت علامات الحواشي من هذا النقل؛ راجع المصدر للاطلاع على التعليقات.'),
 disputedQudsi:tr('Classement discuté : at-Tirmidhi 2347 (hasan selon at-Tirmidhi, faible selon Darussalam). Texte local non publié.','Disputed grading: al-Tirmidhi 2347 (hasan according to al-Tirmidhi, weak according to Darussalam). Local text withheld.','Derecelendirme ihtilaflı: Tirmizî 2347 (Tirmizî’ye göre hasen, Darussalam’a göre zayıf). Yerel metin yayımlanmadı.','Umstrittene Einstufung: at-Tirmidhi 2347 (hasan nach at-Tirmidhi, schwach nach Darussalam). Lokaler Text zurückgestellt.','اختلاف في الحكم: الترمذي 2347 (حسن عند الترمذي، ضعيف بحسب دار السلام). لم ينشر النص محليًا.'),
 pendingArabic:tr('Texte arabe local en attente de vérification.','Local Arabic text pending verification.','Yerel Arapça metnin doğrulanması bekleniyor.','Lokaler arabischer Text noch nicht geprüft.','النص العربي المحلي قيد التحقق.'),
 title:tr('40 hadiths Qudsi','40 Hadith Qudsi','40 kudsî hadis','40 Qudsi-Hadithe','الأحاديث القدسية الأربعون'),
 note:tr('Un hadith Qudsi rapporte un enseignement attribué à Allah par le Prophète. Il ne fait pas partie du Coran. Ces fiches proposent des résumés originaux, pas des citations ni des traductions intégrales ; chaque numéro renvoie au texte complet du recueil. Les qualifications des récits peuvent différer selon les spécialistes.','A Hadith Qudsi reports a teaching attributed to Allah by the Prophet. It is not part of the Quran. These cards offer original summaries, not quotations or complete translations; each number links to the full collection text. Hadith grading may differ among specialists.','Kudsî hadis Peygamberin Allah’a nispet ederek aktardığı bir öğretidir, Kur’an’dan değildir. Bu kartlar özgün özetlerdir, alıntı veya tam çeviri değildir; her numara derlemedeki tam metne bağlanır. Sıhhat değerlendirmeleri farklı olabilir.','Ein Qudsi-Hadith überliefert eine vom Propheten Allah zugeschriebene Lehre und ist kein Teil des Korans. Diese Karten sind eigene Zusammenfassungen, keine Zitate oder vollständigen Übersetzungen; jede Nummer führt zum Volltext der Sammlung. Einstufungen können sich unterscheiden.','الحديث القدسي ما يرويه النبي عن ربه وليس من القرآن. هذه البطاقات خلاصات بالمعنى وليست نصوص الحديث ولا ترجمات كاملة، ولكل رقم رابط إلى النص الكامل في المجموعة. قد تختلف أحكام المحدثين على الروايات.'),
 search:tr('Rechercher un hadith','Search a hadith','Hadis ara','Hadith suchen','ابحث عن حديث'),
 all:tr('Tous les thèmes','All topics','Tüm konular','Alle Themen','كل الموضوعات'),
 mercy:tr('Miséricorde et pardon','Mercy and forgiveness','Rahmet ve mağfiret','Barmherzigkeit und Vergebung','الرحمة والمغفرة'),
 faith:tr('Foi et unicité','Faith and oneness','İman ve tevhid','Glaube und Einzigkeit','الإيمان والتوحيد'),
 sincerity:tr('Sincérité','Sincerity','İhlâs','Aufrichtigkeit','الإخلاص'),
 worship:tr('Adoration','Worship','İbadet','Anbetung','العبادة'),
 charity:tr('Générosité et entraide','Generosity and help','Cömertlik ve yardımlaşma','Großzügigkeit und Hilfe','الكرم والتعاون'),
 justice:tr('Justice et comportement','Justice and conduct','Adalet ve ahlak','Gerechtigkeit und Verhalten','العدل والأخلاق'),
 hereafter:tr('Au-delà','Hereafter','Ahiret','Jenseits','الآخرة'),
 count:tr('Hadiths affichés','Hadiths displayed','Gösterilen hadisler','Angezeigte Hadithe','الأحاديث المعروضة'),
 summary:tr('Résumé du sens','Summary of meaning','Anlam özeti','Sinngemäße Zusammenfassung','خلاصة المعنى'),
 narrator:tr('Rapporteur','Narrator','Ravi','Überlieferer','الراوي'),
 source:tr('Lire le texte intégral et ses références','Read the full text and its references','Tam metni ve kaynakları oku','Volltext und Quellen lesen','قراءة النص الكامل ومراجعه'),
 empty:tr('Aucun hadith correspondant.','No matching hadith.','Eşleşen hadis yok.','Kein passender Hadith.','لا يوجد حديث مطابق.')
};
export function qudsiSource(item){
 if(!Number.isInteger(item?.id)||item.id<1||item.id>40||item.ref!=='qudsi40:'+item.id)throw Error('Invalid Qudsi reference');
 return 'https://sunnah.com/'+item.ref;
}
export function findQudsiHadiths(query='',topic='all',lang='fr'){
 return QUDSI_HADITHS.filter(item=>(topic==='all'||item.topic===topic)&&normalizeDua(query,lang).split(' ').every(word=>normalizeDua([item.id,item.title[lang]||item.title.fr,item.summary[lang]||item.summary.fr,item.title.ar,item.narrator,item.collections].join(' '),lang).includes(word)));
}
export function mountQudsiHadiths(section){
 if(section.querySelector('#deen-qudsi-hadiths'))return;
 const doc=section.ownerDocument,el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n};
 const panel=el('details','deen-allah-names deen-qudsi-hadiths'),heading=el('summary'),note=el('p','note'),label=el('label'),searchText=el('span'),input=el('input'),topicLabel=el('label'),topicText=el('span'),select=el('select'),status=el('p','note'),grid=el('div','deen-qudsi-grid');
 panel.id='deen-qudsi-hadiths';input.id='deen-qudsi-search';input.type='search';input.maxLength=120;label.htmlFor=input.id;label.append(searchText,input);select.id='deen-qudsi-topic';topicLabel.htmlFor=select.id;topicLabel.append(topicText,select);status.setAttribute('role','status');
 panel.append(heading,note,label,topicLabel,status,grid);section.querySelector('#deen-allah-names')?.after(panel);
 const lang=()=>doc.documentElement.lang.split('-')[0];
 const word=k=>qudsiWords[k][lang()]||qudsiWords[k].fr;
 function render(){const previous=select.value||'all';heading.textContent=word('title');note.textContent=word('note')+' '+word('arabicNote');searchText.textContent=word('search');topicText.textContent=word('all');select.replaceChildren(...['all',...new Set(QUDSI_HADITHS.map(x=>x.topic))].map(k=>{const o=el('option');o.value=k;o.textContent=word(k);return o}));select.value=previous;
 const found=findQudsiHadiths(input.value,select.value,lang());status.textContent=found.length?word('count')+' : '+found.length+' / '+QUDSI_HADITHS.length:word('empty');grid.replaceChildren();
 for(const item of found){const card=el('article','deen-qudsi-card'),title=el('h3'),badge=el('small'),summary=el('p'),provenance=el('p','note'),link=el('a');card.dataset.qudsiId=String(item.id);badge.textContent=word(item.topic)+' · '+word('summary');title.textContent=item.id+' · '+(item.title[lang()]||item.title.fr);summary.textContent=item.summary[lang()]||item.summary.fr;provenance.textContent=word('narrator')+' : '+item.narrator+' · '+item.collections;link.href=qudsiSource(item);link.target='_blank';link.rel='noopener noreferrer';link.textContent=word('source');card.append(badge,title,summary,provenance);if([3,5,7,8,9,10,12,13,14,15,19].includes(item.id)){const note=el('p','note deen-qudsi-editorial');note.textContent=word('editorialNotes');card.append(note)}const arabic=qudsiArabic(item.id);if(arabic){const toggle=el('button','outline deen-qudsi-arabic-toggle'),body=el('p','deen-qudsi-arabic');toggle.type='button';toggle.textContent=word('arabic');toggle.setAttribute('aria-expanded','false');body.id='deen-qudsi-arabic-'+item.id;body.lang='ar';body.dir='rtl';body.hidden=true;body.textContent=arabic;toggle.setAttribute('aria-controls',body.id);toggle.onclick=()=>{body.hidden=!body.hidden;toggle.setAttribute('aria-expanded',String(!body.hidden));toggle.textContent=word(body.hidden?'arabic':'closeArabic')};card.append(toggle,body)}else{const pending=el('p','note deen-qudsi-pending');pending.textContent=word(item.id===26?'disputedQudsi':'pendingArabic');card.append(pending)}card.append(link);grid.append(card);}
 }
 input.addEventListener('input',render);select.addEventListener('change',render);new MutationObserver(render).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});render();
}

const duaFilterWords={
 fr:['Type de source','Tous les types','Coran','Hadith','Recueil d’invocations','Audio','Tous les audios ou textes','Avec audio','Téléchargés sur cet appareil','Sans audio','Lecture des téléchargements…','Stockage local indisponible.'],
 en:['Source type','All types','Quran','Hadith','Supplication collection','Audio','All audio or text entries','With audio','Downloaded on this device','Without audio','Checking downloads…','Local storage unavailable.'],
 tr:['Kaynak türü','Tüm türler','Kur’an','Hadis','Dua derlemesi','Ses','Tüm sesli veya yazılı dualar','Sesli','Bu cihaza indirilenler','Sessiz metinler','İndirilenler kontrol ediliyor…','Yerel depolama kullanılamıyor.'],
 de:['Quellentyp','Alle Typen','Koran','Hadith','Bittgebetssammlung','Audio','Alle Audio- oder Texteinträge','Mit Audio','Auf diesem Gerät heruntergeladen','Ohne Audio','Downloads werden geprüft…','Lokaler Speicher nicht verfügbar.'],
 ar:['نوع المصدر','جميع الأنواع','القرآن','الحديث','مجموعة أدعية','الصوت','جميع المواد الصوتية والنصية','مع تسجيل صوتي','تم تنزيلها على هذا الجهاز','بدون تسجيل صوتي','جارٍ فحص التنزيلات…','التخزين المحلي غير متاح.']
};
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
 const sourceLabel=el('label'),sourceText=el('span'),sourceFilter=el('select');sourceFilter.id='deen-duas-source-filter';sourceLabel.htmlFor=sourceFilter.id;sourceLabel.append(sourceText,sourceFilter);
 const audioLabel=el('label'),audioText=el('span'),audioFilter=el('select');audioFilter.id='deen-duas-audio-filter';audioLabel.htmlFor=audioFilter.id;audioLabel.append(audioText,audioFilter);
 let cachedUrls=new Set(),cacheState='idle',cacheRequest=0;
 const clear=el('button','outline');clear.type='button';
 const latinLabel=el('label','deen-dua-toggle'),latin=el('input'),latinText=el('span');latin.type='checkbox';latin.id='deen-duas-latin';latinLabel.append(latin,latinText);
 const favoriteLabel=el('label','deen-dua-toggle'),favoriteOnly=el('input'),favoriteText=el('span');favoriteOnly.type='checkbox';favoriteOnly.id='deen-duas-favorites';favoriteLabel.append(favoriteOnly,favoriteText);
 const latinNote=el('p','note deen-dua-latin-note');latinNote.hidden=true;let storage;try{storage=globalThis.localStorage}catch{}
 const status=el('p','note');status.setAttribute('role','status');
 tools.append(searchLabel,categoryLabel,sourceLabel,audioLabel,clear,latinLabel,favoriteLabel,latinNote,status);section.querySelector('h2')?.after(tools);
 for(const {card,topic} of rows){card.dataset.duaTopic=topic;card.classList.add('deen-dua-entry');card.dataset.duaRef=card.dataset.duaRef||LEGACY_DUA_REFS[card.querySelector('h3')?.dataset.i18n];card.dataset.duaType=card.dataset.duaType||'quran';const badge=el('small','deen-dua-topic');card.prepend(badge);const phonetic=el('div','deen-dua-phonetic');phonetic.dir='ltr';phonetic.lang='und-Latn';phonetic.textContent=DUA_LATIN[card.dataset.duaRef]||'';phonetic.hidden=true;card.querySelector('.arabic')?.after(phonetic);const favorite=el('button','outline deen-dua-favorite');favorite.type='button';favorite.onclick=()=>{try{toggleDuaFavorite(storage,card.dataset.duaRef);apply()}catch{copyStatus.textContent=localExtra('saveError')}};card.append(favorite);if(card.dataset.duaType==='quran'){const open=el('button','outline deen-dua-open-verse'),note=el('small','deen-dua-verse-note');open.type='button';open.onclick=()=>{const form=doc.getElementById('quran-reference-search'),input=form?.querySelector('input'),submit=form?.querySelector('button[type=submit]'),tab=doc.querySelector('[data-tab="quran"]');if(!input||!submit||submit.disabled||!tab||!/^\d{1,3}:\d{1,3}$/.test(card.dataset.duaRef)){copyStatus.textContent=localExtra('verseUnavailable');return}tab.click();for(let parent=form.parentElement;parent;parent=parent.parentElement){if(parent.tagName==='DETAILS')parent.open=true}input.value=card.dataset.duaRef;form.requestSubmit(submit)};card.append(open,note)}}
 const matchedUrls=new Map(rows.map(({card})=>[card,matchedRecording(card.dataset.duaRef,card.querySelector('.arabic')?.textContent)?.url||null]));
 async function refreshDownloads(){
  const request=++cacheRequest;cacheState='loading';cachedUrls=new Set();apply();
  try{const urls=await cachedDuaRecordingUrls();if(request!==cacheRequest)return;cachedUrls=urls;cacheState='ready'}
  catch{if(request!==cacheRequest)return;cacheState='error'}
  apply();
 }
 const filterLabels=()=>duaFilterWords[lang()]||duaFilterWords.fr;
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
   const url=matchedUrls.get(card),media=audioFilter.value,source=sourceFilter.value;
   const sourceMatch=!source||source==='all'||source===card.dataset.duaType;
   const mediaMatch=!media||media==='all'||(media==='audio'&&!!url)||(media==='text'&&!url)||(media==='downloaded'&&cacheState==='ready'&&cachedUrls.has(url));
   card.hidden=!sourceMatch||!mediaMatch||(favoriteOnly.checked&&!saved)||!matchesDua(content,topic,search.value,category.value,lang());if(!card.hidden)count++;
  }
  status.textContent=audioFilter.value==='downloaded'&&cacheState==='loading'?filterLabels()[10]:audioFilter.value==='downloaded'&&cacheState==='error'?filterLabels()[11]:count?t.count+' : '+count+' / '+rows.length:t.empty;
 }
 function translate(){
  const t=labels(),current=category.value||'all';for(const {card,item} of rows){if(!item)continue;const l=Object.hasOwn(texts,lang())?lang():'fr';card.querySelector('h3').textContent=item.title[l];card.querySelector('p:not(.note)').textContent=item.meaning[l];if(item.source){card.querySelector('.note').textContent=dailyDuaSourceLabel(item,l)+' — '+localExtra(item.compilation?'compilation':item.instruction?'instruction':'hadith');card.querySelector('.deen-dua-source').textContent=localExtra(item.compilation?'compilationSource':'hadithSource');}else{card.querySelector('.note').textContent=extraLabels.ref[l]+' '+item.ref+' — '+extraLabels.note[l];}}latinText.textContent=localExtra('latin');favoriteText.textContent=localExtra('favorites');latinNote.textContent=localExtra('latinNote');searchText.textContent=t.search;categoryText.textContent=t.category;clear.textContent=t.clear;copyStatus.textContent='';for(const {card} of rows){const button=card.querySelector('.deen-dua-copy');if(button){clearTimeout(copyTimers.get(button));button.textContent=currentCopyLabels()[0];}const verse=card.querySelector('.deen-dua-open-verse');if(verse){verse.textContent=localExtra('openVerse');card.querySelector('.deen-dua-verse-note').textContent=localExtra('openVerseNote');}}
  category.replaceChildren(...['all',...new Set(rows.map(x=>x.topic))].map(key=>{const option=el('option');option.value=key;option.textContent=t[key];return option}));
  category.value=current;
  const f=filterLabels(),oldSource=sourceFilter.value||'all',oldAudio=audioFilter.value||'all';
  sourceText.textContent=f[0];audioText.textContent=f[5];
  const options=(select,keys,words,previous)=>{select.replaceChildren(...keys.map((key,i)=>{const option=el('option');option.value=key;option.textContent=words[i];return option}));select.value=previous};
  options(sourceFilter,['all','quran','hadith','compilation'],f.slice(1,5),oldSource);options(audioFilter,['all','audio','downloaded','text'],f.slice(6,10),oldAudio);apply();
 }
 search.addEventListener('input',apply);category.addEventListener('change',apply);sourceFilter.addEventListener('change',apply);
 audioFilter.addEventListener('change',()=>{if(audioFilter.value==='downloaded')refreshDownloads();else apply()});
 clear.addEventListener('click',()=>{search.value='';category.value='all';sourceFilter.value='all';audioFilter.value='all';favoriteOnly.checked=false;apply();search.focus()});latin.addEventListener('change',apply);favoriteOnly.addEventListener('change',apply);
 new MutationObserver(()=>{if(!section.hidden){if(audioFilter.value==='downloaded')refreshDownloads();else apply()}}).observe(section,{attributes:true,attributeFilter:['hidden']});globalThis.addEventListener?.('storage',apply);
 globalThis.addEventListener?.('deen-dua-audio-cache-changed',()=>{if(audioFilter.value==='downloaded')refreshDownloads()});
 new MutationObserver(translate).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 // Existing language code may update text after changing lang.
 queueMicrotask(apply);
 translate();
 mountAllahNames(section);
 mountQudsiHadiths(section);
 mountDuaAudio(section);
 mountDhikrCounters(section,storage);
 mountTasbih(section,storage);
 mountDhikrRoutines(section,storage);
 mountDhikrReminders(section);
}

export const PRAYER_LESSONS=Object.freeze([
 {
  "id": "intention",
  "pose": "prepare",
  "ref": "bukhari:1",
  "title": {
   "fr": "L’intention",
   "en": "Intention",
   "tr": "Niyet",
   "de": "Absicht",
   "ar": "النية"
  },
  "body": {
   "fr": "Forme l’intention dans ton cœur pour Allah. Aucune formule prononcée n’est imposée ici.",
   "en": "Form your intention in your heart for Allah. No spoken formula is imposed here.",
   "tr": "Allah için kalben niyet et. Burada sözlü bir kalıp zorunlu tutulmaz.",
   "de": "Fasse die Absicht im Herzen für Allah. Hier wird keine gesprochene Formel vorgeschrieben.",
   "ar": "انو بقلبك لله، ولا نلزمك بصيغة لفظية."
  }
 },
 {
  "id": "hands",
  "pose": "hands",
  "ref": "bukhari:164",
  "title": {
   "fr": "Les mains",
   "en": "Hands",
   "tr": "Eller",
   "de": "Hände",
   "ar": "اليدان"
  },
  "body": {
   "fr": "Lave les mains jusqu’aux poignets. Le récit de ‘Uthman décrit trois lavages.",
   "en": "Wash your hands to the wrists. Uthman’s report describes washing three times.",
   "tr": "Ellerini bileklere kadar yıka. Osman’ın rivayetinde üç defa yıkanır.",
   "de": "Wasche die Hände bis zu den Handgelenken. Uthmans Bericht beschreibt drei Waschungen.",
   "ar": "اغسل الكفين إلى الرسغين؛ وصف عثمان الغسل ثلاثا."
  }
 },
 {
  "id": "mouth",
  "pose": "mouth",
  "ref": "bukhari:164",
  "title": {
   "fr": "La bouche",
   "en": "Mouth",
   "tr": "Ağız",
   "de": "Mund",
   "ar": "المضمضة"
  },
  "body": {
   "fr": "Rince doucement la bouche avec de l’eau, puis recrache-la.",
   "en": "Gently rinse your mouth with water, then spit it out.",
   "tr": "Ağzını suyla nazikçe çalkala ve suyu çıkar.",
   "de": "Spüle den Mund vorsichtig mit Wasser und spucke es aus.",
   "ar": "تمضمض بالماء برفق ثم مجه."
  }
 },
 {
  "id": "nose",
  "pose": "nose",
  "ref": "bukhari:164",
  "title": {
   "fr": "Le nez",
   "en": "Nose",
   "tr": "Burun",
   "de": "Nase",
   "ar": "الاستنشاق"
  },
  "body": {
   "fr": "Fais entrer un peu d’eau dans le nez, puis expulse-la doucement. Ne force pas.",
   "en": "Draw a little water into the nose, then gently expel it. Do not force it.",
   "tr": "Burnuna az su çekip nazikçe çıkar. Zorlama.",
   "de": "Ziehe etwas Wasser in die Nase und stoße es sanft aus. Nicht erzwingen.",
   "ar": "استنشق قليلا من الماء ثم استنثر برفق دون تكلف."
  }
 },
 {
  "id": "face",
  "pose": "face",
  "ref": "5:6",
  "title": {
   "fr": "Le visage",
   "en": "Face",
   "tr": "Yüz",
   "de": "Gesicht",
   "ar": "الوجه"
  },
  "body": {
   "fr": "Lave tout le visage, de la naissance habituelle des cheveux au menton et d’une oreille à l’autre.",
   "en": "Wash the whole face, from the usual hairline to the chin and from ear to ear.",
   "tr": "Yüzünü normal saç bitiminden çeneye ve kulaktan kulağa yıka.",
   "de": "Wasche das ganze Gesicht vom üblichen Haaransatz bis zum Kinn und von Ohr zu Ohr.",
   "ar": "اغسل الوجه كله من منابت الشعر المعتادة إلى الذقن ومن الأذن إلى الأذن."
  }
 },
 {
  "id": "arms",
  "pose": "arms",
  "ref": "5:6",
  "title": {
   "fr": "Les avant-bras",
   "en": "Forearms",
   "tr": "Kollar",
   "de": "Unterarme",
   "ar": "اليدان إلى المرفقين"
  },
  "body": {
   "fr": "Lave les bras, coudes compris, en commençant habituellement à droite.",
   "en": "Wash the arms including the elbows, usually beginning on the right.",
   "tr": "Kolları dirsekler dahil yıka, genellikle sağdan başla.",
   "de": "Wasche die Arme einschließlich der Ellenbogen, gewöhnlich rechts beginnend.",
   "ar": "اغسل الذراعين مع المرفقين، والبدء باليمين من السنة."
  }
 },
 {
  "id": "head",
  "pose": "head",
  "ref": "5:6",
  "title": {
   "fr": "La tête",
   "en": "Head",
   "tr": "Baş",
   "de": "Kopf",
   "ar": "مسح الرأس"
  },
  "body": {
   "fr": "Passe les mains mouillées sur la tête. L’étendue exigée diffère selon les écoles.",
   "en": "Wipe the head with wet hands. The required extent differs among schools.",
   "tr": "Islak ellerle başını mesh et. Gerekli miktar mezheplere göre değişir.",
   "de": "Streiche mit nassen Händen über den Kopf. Der erforderliche Umfang variiert nach Rechtsschule.",
   "ar": "امسح الرأس بيدين مبللتين، ويختلف القدر الواجب بين المذاهب."
  }
 },
 {
  "id": "feet",
  "pose": "feet",
  "ref": "5:6",
  "title": {
   "fr": "Les pieds",
   "en": "Feet",
   "tr": "Ayaklar",
   "de": "Füße",
   "ar": "القدمان"
  },
  "body": {
   "fr": "Lave les pieds, chevilles comprises. Le passage sur certaines chaussettes relève de conditions distinctes.",
   "en": "Wash the feet including the ankles. Wiping over certain socks has separate conditions.",
   "tr": "Ayakları topuk eklemleri dahil yıka. Bazı çoraplar üzerine mesh ayrı şartlara bağlıdır.",
   "de": "Wasche die Füße einschließlich der Knöchel. Das Streichen über bestimmte Socken hat eigene Voraussetzungen.",
   "ar": "اغسل القدمين مع الكعبين، وللمسح على بعض الجوارب شروط خاصة."
  }
 },
 {
  "id": "ready",
  "pose": "prepare",
  "ref": "bukhari:757",
  "title": {
   "fr": "Se préparer à prier",
   "en": "Prepare for prayer",
   "tr": "Namaza hazırlık",
   "de": "Gebetsvorbereitung",
   "ar": "الاستعداد للصلاة"
  },
  "body": {
   "fr": "Vérifie l’heure, la purification, la tenue couvrante et l’orientation vers la Qibla ; forme l’intention de la prière.",
   "en": "Check the time, purification, appropriate covering and Qibla direction; form your prayer intention.",
   "tr": "Vakti, temizliği, örtünmeyi ve kıbleyi kontrol et; namaza niyet et.",
   "de": "Prüfe Zeit, Reinheit, angemessene Bedeckung und Qibla; fasse die Gebetsabsicht.",
   "ar": "تحقق من الوقت والطهارة والستر واستقبال القبلة وانْو الصلاة."
  }
 },
 {
  "id": "takbir",
  "pose": "takbir",
  "ref": "bukhari:757",
  "title": {
   "fr": "Takbir d’ouverture",
   "en": "Opening takbir",
   "tr": "İftitah tekbiri",
   "de": "Eröffnungstakbir",
   "ar": "تكبيرة الإحرام"
  },
  "body": {
   "fr": "Debout si tu en es capable, commence par le takbir. Lever les mains est une pratique attestée dont les détails varient.",
   "en": "Stand if able and begin with the takbir. Raising the hands is an established practice with varying details.",
   "tr": "Gücün yetiyorsa ayakta tekbirle başla. Elleri kaldırma sünnetinin ayrıntıları değişir.",
   "de": "Beginne, wenn möglich stehend, mit dem Takbir. Das Heben der Hände ist überliefert, mit unterschiedlichen Einzelheiten.",
   "ar": "ابدأ قائما إن استطعت بالتكبير، ورفع اليدين سنة تختلف بعض تفاصيلها."
  }
 },
 {
  "id": "recite",
  "pose": "stand",
  "ref": "bukhari:756",
  "title": {
   "fr": "Réciter debout",
   "en": "Recite standing",
   "tr": "Ayakta kıraat",
   "de": "Im Stehen rezitieren",
   "ar": "القيام والقراءة"
  },
  "body": {
   "fr": "Récite Al-Fatiha. Dans les deux premières rakats, on ajoute habituellement un passage du Coran ; dans les suivantes, Al-Fatiha suffit dans le parcours présenté. Les règles derrière l’imam diffèrent.",
   "en": "Recite Al-Fatiha. Usually add Quran in the first two units; in later units Al-Fatiha suffices in this guide. Rules behind an imam differ.",
   "tr": "Fâtiha’yı oku. İlk iki rekâtta genellikle Kur’an’dan bir bölüm eklenir; sonraki rekâtlarda bu rehberde Fâtiha yeterlidir. İmama uyma hükümleri farklıdır.",
   "de": "Rezitiere die Fatiha. In den ersten zwei Gebetseinheiten folgt gewöhnlich Koran; danach genügt hier die Fatiha. Hinter dem Imam gelten unterschiedliche Regeln.",
   "ar": "اقرأ الفاتحة ويضاف عادة قرآن في الأوليين، وتكفي الفاتحة في الباقيتين في هذا المسار؛ وتختلف أحكام القراءة خلف الإمام."
  }
 },
 {
  "id": "ruku",
  "pose": "bow",
  "ref": "bukhari:757",
  "title": {
   "fr": "Inclinaison (Ruku)",
   "en": "Bowing (Ruku)",
   "tr": "Rükû",
   "de": "Verbeugung (Ruku)",
   "ar": "الركوع"
  },
  "body": {
   "fr": "Incline-toi, pose les mains sur les genoux si possible et reste immobile un instant.",
   "en": "Bow, place your hands on your knees if able and become still for a moment.",
   "tr": "Rükûya eğil, mümkünse ellerini dizlerine koy ve bir an dur.",
   "de": "Verbeuge dich, lege nach Möglichkeit die Hände auf die Knie und verweile ruhig.",
   "ar": "اركع وضع يديك على ركبتيك إن استطعت واطمئن."
  }
 },
 {
  "id": "rise",
  "pose": "stand",
  "ref": "bukhari:757",
  "title": {
   "fr": "Se redresser",
   "en": "Rise from bowing",
   "tr": "Rükûdan doğrulma",
   "de": "Aufrichten",
   "ar": "الرفع من الركوع"
  },
  "body": {
   "fr": "Redresse-toi complètement et marque un temps de stabilité avant la prosternation.",
   "en": "Stand fully upright and pause before prostrating.",
   "tr": "Tam doğrul ve secdeden önce bir süre sükûnetle dur.",
   "de": "Richte dich ganz auf und verweile vor der Niederwerfung.",
   "ar": "اعتدل قائما واطمئن قبل السجود."
  }
 },
 {
  "id": "sujud",
  "pose": "prostrate",
  "ref": "bukhari:812",
  "title": {
   "fr": "Prosternation (Sujud)",
   "en": "Prostration (Sujud)",
   "tr": "Secde",
   "de": "Niederwerfung (Sujud)",
   "ar": "السجود"
  },
  "body": {
   "fr": "Pose le front avec le nez, les deux mains, les genoux et les orteils au sol dans la mesure de tes capacités. Reste posé, sans précipitation.",
   "en": "Place forehead with nose, both hands, knees and toes on the ground as able. Remain still without rushing.",
   "tr": "Gücün yettiğince alın ve burun, iki el, dizler ve ayak parmakları yere değsin. Acele etmeden dur.",
   "de": "Setze Stirn mit Nase, Hände, Knie und Zehen soweit möglich auf. Verweile ohne Eile.",
   "ar": "اسجد على الجبهة مع الأنف واليدين والركبتين وأطراف القدمين قدر الاستطاعة واطمئن."
  }
 },
 {
  "id": "sit",
  "pose": "sit",
  "ref": "bukhari:757",
  "title": {
   "fr": "Entre les deux prosternations",
   "en": "Between prostrations",
   "tr": "İki secde arasında",
   "de": "Zwischen den Niederwerfungen",
   "ar": "الجلوس بين السجدتين"
  },
  "body": {
   "fr": "Assieds-toi et reste calme un instant avant d’effectuer la deuxième prosternation.",
   "en": "Sit calmly for a moment before the second prostration.",
   "tr": "İkinci secdeden önce otur ve bir an sükûnetle bekle.",
   "de": "Setze dich ruhig, bevor die zweite Niederwerfung folgt.",
   "ar": "اجلس مطمئنا قبل السجدة الثانية."
  }
 },
 {
  "id": "tashahhud",
  "pose": "sit",
  "ref": "bukhari:831",
  "title": {
   "fr": "Tashahhud",
   "en": "Tashahhud",
   "tr": "Teşehhüt",
   "de": "Taschahhud",
   "ar": "التشهد"
  },
  "body": {
   "fr": "Assieds-toi pour réciter le tashahhud après la deuxième rakat ; à la dernière assise, complète avec les prières sur le Prophète. Les formulations et gestes peuvent varier.",
   "en": "Sit for tashahhud after the second unit; at the final sitting add prayers upon the Prophet. Wording and gestures may vary.",
   "tr": "İkinci rekâttan sonra teşehhüt için otur; son oturuşta Peygambere salavatı ekle. Lafız ve hareketler değişebilir.",
   "de": "Sitze nach der zweiten Einheit zum Taschahhud; ergänze beim letzten Sitzen Segenswünsche für den Propheten. Wortlaut und Gesten können variieren.",
   "ar": "اجلس للتشهد بعد الثانية، وفي الجلوس الأخير أضف الصلاة على النبي، وتختلف بعض الصيغ والهيئات."
  }
 },
 {
  "id": "salam",
  "pose": "sit",
  "ref": "muslim:498",
  "title": {
   "fr": "Salutation finale",
   "en": "Final salutation",
   "tr": "Selam",
   "de": "Abschlussgruß",
   "ar": "التسليم"
  },
  "body": {
   "fr": "Termine la prière par le taslim. La forme habituelle comporte un salut à droite puis à gauche ; les détails juridiques varient.",
   "en": "End prayer with taslim. The common form is a greeting to the right and then left; legal details vary.",
   "tr": "Namazı selamla bitir. Yaygın şekil sağa sonra sola selamdır; fıkhi ayrıntılar değişir.",
   "de": "Beende das Gebet mit Taslim. Üblich ist der Gruß nach rechts und links; Rechtsdetails variieren.",
   "ar": "اختم الصلاة بالتسليم، والمعتاد السلام يمينا ثم يسارا، وتختلف بعض الأحكام."
  }
 },
 {
  "id": "calm",
  "pose": "bow",
  "ref": "bukhari:757",
  "title": {
   "fr": "Éviter la précipitation",
   "en": "Avoid rushing",
   "tr": "Acele etmemek",
   "de": "Eile vermeiden",
   "ar": "ترك العجلة"
  },
  "body": {
   "fr": "Prends le temps de te stabiliser à chaque position. Ce guide n’évalue pas la validité de ta prière.",
   "en": "Become still at each position. This guide does not judge the validity of your prayer.",
   "tr": "Her duruşta sükûnetle bekle. Bu rehber namazının geçerliliğine hükmetmez.",
   "de": "Verweile ruhig in jeder Haltung. Diese Anleitung beurteilt nicht die Gültigkeit deines Gebets.",
   "ar": "اطمئن في كل هيئة، ولا يحكم هذا الدليل على صحة صلاتك."
  }
 },
 {
  "id": "missed",
  "pose": "prepare",
  "ref": "muslim:684a",
  "title": {
   "fr": "Prière oubliée ou manquée",
   "en": "Forgotten or missed prayer",
   "tr": "Unutulan veya kaçırılan namaz",
   "de": "Vergessenes oder versäumtes Gebet",
   "ar": "الصلاة الفائتة"
  },
  "body": {
   "fr": "Si tu as oublié une prière, accomplis-la lorsque tu t’en souviens. Le rattrapage d’abandons volontaires et son ordre font l’objet de précisions juridiques ; demande conseil à une personne qualifiée.",
   "en": "If you forgot a prayer, perform it when you remember. Deliberately missed prayers and the order of making them up involve legal details; seek qualified advice.",
   "tr": "Unuttuğun namazı hatırlayınca kıl. Kasten kaçırılan namazların kazası ve sırası fıkhi ayrıntılar içerir; ehline danış.",
   "de": "Bete ein vergessenes Gebet, sobald du dich erinnerst. Absichtlich versäumte Gebete und Nachholreihenfolge haben Rechtsdetails; frage eine Fachperson.",
   "ar": "صل ما نسيت إذا ذكرت، وأما المتروك عمدا وترتيب القضاء ففيهما تفصيل فقهي فاسأل أهل العلم."
  }
 },
 {
  "id": "ability",
  "pose": "sit",
  "ref": "bukhari:1117",
  "title": {
   "fr": "Prier selon ses capacités",
   "en": "Pray according to ability",
   "tr": "Gücüne göre namaz",
   "de": "Nach Fähigkeit beten",
   "ar": "الصلاة حسب الاستطاعة"
  },
  "body": {
   "fr": "Prie debout si possible, sinon assis, et si cela est impossible, sur le côté selon tes capacités. Ne te mets pas en danger.",
   "en": "Pray standing if able, otherwise seated, and if that is impossible on your side according to ability. Do not endanger yourself.",
   "tr": "Mümkünse ayakta, değilse oturarak, o da mümkün değilse gücüne göre yan üzere kıl. Kendini tehlikeye atma.",
   "de": "Bete nach Möglichkeit stehend, sonst sitzend und wenn auch das nicht möglich ist, auf der Seite. Gefährde dich nicht.",
   "ar": "صل قائما إن استطعت وإلا فقاعدا وإلا فعلى جنب بحسب استطاعتك ولا تعرض نفسك للضرر."
  }
 }
]);
export const PRAYER_RAKATS=Object.freeze({Fajr:2,Dhuhr:4,Asr:4,Maghrib:3,Isha:4});
export function prayerLessonPlan(mode,prayer='Fajr'){
 if(mode==='wudu')return ['intention','hands','mouth','nose','face','arms','head','feet'].map(id=>({id,rakat:0}));
 if(mode==='tips')return ['calm','missed','ability'].map(id=>({id,rakat:0}));
 if(mode!=='prayer'||!Object.hasOwn(PRAYER_RAKATS,prayer))throw Error('Unknown prayer lesson');
 const n=PRAYER_RAKATS[prayer],plan=[{id:'ready',rakat:0},{id:'takbir',rakat:1}];
 for(let r=1;r<=n;r++){for(const id of ['recite','ruku','rise','sujud','sit','sujud'])plan.push({id,rakat:r});if(r===2||r===n)plan.push({id:'tashahhud',rakat:r});}
 return [...plan,{id:'salam',rakat:n}];
}
export function prayerLessonSource(ref){
 if(/^\d+:\d+$/.test(ref))return 'https://quran.com/'+ref.replace(':','/');
 if(/^(bukhari|muslim):\d+[a-z]?$/.test(ref))return 'https://sunnah.com/'+ref;
 throw Error('Invalid prayer reference');
}
const lessonWords={
 title:tr('Apprendre la prière','Learn to pray','Namazı öğren','Beten lernen','تعلم الصلاة'),
 note:tr('Parcours d’initiation sunnite : les obligations, gestes et récitations ont des détails différents selon les écoles. Les schémas sont simplifiés ; ils ne mesurent pas la validité de la prière. Apprends les récitations avec un enseignant qualifié.','Sunni introductory guide: duties, gestures and recitations have differing details among schools. Diagrams are simplified and do not assess prayer validity. Learn recitations with a qualified teacher.','Sünni başlangıç rehberi: farzlar, hareketler ve kıraat ayrıntıları mezheplere göre değişir. Şemalar basittir, namazın sıhhatini ölçmez. Kıraati ehil bir öğretmenden öğren.','Sunnitische Einführung: Pflichten, Gesten und Rezitation unterscheiden sich im Detail nach Rechtsschule. Schemata sind vereinfacht und bewerten keine Gültigkeit. Lerne Rezitation mit qualifizierter Lehrkraft.','دليل تمهيدي سني، تختلف تفاصيل الأحكام والهيئات والقراءة بين المذاهب. الرسوم مبسطة ولا تقيس صحة الصلاة. تعلم القراءة مع معلم مؤهل.'),
 wudu:tr('Ablutions','Ablution','Abdest','Gebetswaschung','الوضوء'),
 prayer:tr('Prière pas à pas','Prayer step by step','Adım adım namaz','Gebet Schritt für Schritt','الصلاة خطوة خطوة'),
 tips:tr('Conseils et rattrapage','Tips and missed prayers','Öneriler ve kaza','Hinweise und Nachholen','إرشادات وقضاء'),
 choose:tr('Choisir un parcours','Choose a lesson','Bir ders seç','Lektion auswählen','اختر الدرس'),
 select:tr('Choisir la prière obligatoire','Choose obligatory prayer','Farz namazı seç','Pflichtgebet auswählen','اختر الصلاة المفروضة'),
 prev:tr('Précédent','Previous','Önceki','Zurück','السابق'),
 next:tr('Suivant','Next','Sonraki','Weiter','التالي'),
 restart:tr('Recommencer','Restart','Baştan başla','Neu beginnen','ابدأ من جديد'),
 source:tr('Référence','Source','Kaynak','Quelle','المصدر'),
 step:tr('Étape','Step','Adım','Schritt','الخطوة'),
 rakat:tr('Rakat','Rakʿah','Rekât','Gebetseinheit','ركعة'),
 fatiha:tr('Ouvrir Al-Fatiha dans le Coran','Open Al-Fatiha in the Quran','Kur’an’da Fâtiha’yı aç','Fatiha im Koran öffnen','افتح الفاتحة في القرآن'),
 transition:tr('Lors des changements de position, les formules de transition sont à apprendre ; elles ne sont pas toutes détaillées ici.','Learn the transition phrases between positions; not all are detailed here.','Geçiş zikirlerini öğren; hepsi burada ayrıntılı değildir.','Lerne die Übergangsformeln; nicht alle sind hier aufgeführt.','تعلم أذكار الانتقال؛ لم نفصلها كلها هنا.'),
 diagram:tr('Schéma indicatif','Illustrative diagram','Temsili şema','Schematische Darstellung','رسم توضيحي'),
 wuduNote:tr('Exemple tiré du récit de ‘Uthman. Le lavage triple n’est pas une condition générale ; les écoles distinguent obligations et actes recommandés. Évite le gaspillage.','Example from Uthman’s report. Washing three times is not a general requirement; schools distinguish duties and recommendations. Avoid waste.','Osman’ın rivayetinden örnek. Üç kez yıkamak genel şart değildir; farzlar ve sünnetler ayrılır. İsraftan kaçın.','Beispiel aus Uthmans Bericht. Dreimaliges Waschen ist keine allgemeine Bedingung; Rechtsschulen unterscheiden Pflichten und Empfehlungen. Vermeide Verschwendung.','مثال من رواية عثمان؛ التثليث ليس شرطا عاما، وتفرق المذاهب بين الواجب والمستحب. تجنب الإسراف.')
};
const lessonPrayerNames={Fajr:tr('Fajr','Fajr','Sabah','Fajr','الفجر'),Dhuhr:tr('Dhuhr','Dhuhr','Öğle','Dhuhr','الظهر'),Asr:tr('Asr','Asr','İkindi','Asr','العصر'),Maghrib:tr('Maghrib','Maghrib','Akşam','Maghrib','المغرب'),Isha:tr('Isha','Isha','Yatsı','Isha','العشاء')};
// Original schematic silhouettes. The educational illustrations are not depictions of the Prophet.
const lessonShapes={
 prepare:['M32 17L88 17L98 96L22 96Z','M39 25H81V89H39Z','M55 32H65V45H55Z'],
 stand:['M60 32V65L48 96M60 65L72 96','M43 40L60 48L77 40'],
 takbir:['M60 32V65L48 96M60 65L72 96','M60 38L39 49L34 23M60 38L81 49L86 23'],
 bow:['M80 48L45 48L45 75L45 96M45 75L57 96','M65 48L48 72L43 78'],
 prostrate:['M43 76L72 58L87 77L75 94L105 94','M43 76L57 90L35 94'],
 sit:['M58 43V73L77 87L45 95','M58 73L48 87L80 96','M58 51L77 77'],
 hands:['M38 85V42L42 25L47 43L50 19L55 43L61 24L66 48L72 35L75 63L64 85Z','M77 88L94 67','M26 30L22 40M93 19L89 30'],
 mouth:['M40 23Q83 15 86 55L79 64L77 82Q58 95 43 78','M52 67Q66 73 79 67','M96 60L84 68'],
 nose:['M42 20Q80 13 83 47L91 61L77 64L77 84Q49 96 40 77','M102 49L91 56'],
 face:['M34 26Q60 5 86 26L92 58Q90 93 60 100Q30 93 28 58Z','M44 48H50M70 48H76M60 50V65M48 77H72'],
 arms:['M26 25L50 70L99 70L99 87L46 88L12 36Z','M50 72L50 87','M65 28L56 52M78 32L70 56'],
 head:['M31 58Q28 15 60 12Q92 15 89 58','M37 33Q60 16 83 33','M37 23L46 19M74 19L83 23'],
 feet:['M35 17V65L23 80Q17 96 36 96H82Q100 96 90 83L62 69V17','M35 65H62','M81 34L75 44M91 48L85 58']
};

/* Consistent side-view joint coordinates, in the order head, neck, hip,
   knee, ankle, toe, elbow, hand. Original educational schematic. */
const LESSON_POSES=Object.freeze({
 stand:[[106,26],[101,43],[98,88],[97,109],[97,131],[114,135],[119,62],[104,65]],
 takbir:[[106,26],[101,43],[98,88],[97,109],[97,131],[114,135],[122,62],[129,27]],
 bow:[[143,60],[126,58],[76,60],[78,101],[78,131],[95,135],[116,81],[80,100]],
 prostrate:[[141,120],[124,105],[78,77],[96,130],[58,128],[72,135],[118,116],[143,135]],
 sit:[[92,46],[86,63],[82,108],[109,130],[61,130],[75,135],[104,88],[110,119]]
});
export function prayerPoseFrame(from,to,fraction=1){
 const start=LESSON_POSES[from],end=LESSON_POSES[to];
 if(!start||!end||!Number.isFinite(fraction))throw Error('Unknown prayer pose');
 const t=Math.max(0,Math.min(1,fraction));
 return start.map((p,i)=>p.map((n,j)=>n+(end[i][j]-n)*t));
}
function articulatedPrayerDrawing(doc,pose,label){
 const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 180 150');svg.setAttribute('role','img');svg.setAttribute('aria-label',label);svg.classList.add('deen-lesson-diagram','deen-articulated-pose');svg.dataset.pose=pose;
 function add(tag,attrs){const n=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));svg.append(n);return n}
 add('rect',{x:4,y:4,width:172,height:142,rx:14,fill:'#b89a5610',stroke:'#b89a56'});
 add('path',{d:'M24 139H159L151 143H32Z',fill:'#b89a5655',stroke:'#b89a56'});
 const farLeg=add('path',{fill:'none',stroke:'#75958a','stroke-width':9,'stroke-linecap':'round','stroke-linejoin':'round'});
 const farArm=add('path',{fill:'none',stroke:'#75958a','stroke-width':7,'stroke-linecap':'round','stroke-linejoin':'round'});
 const torso=add('path',{fill:'none',stroke:'#216b55','stroke-width':23,'stroke-linecap':'round','stroke-linejoin':'round'});
 const leg=add('path',{fill:'none',stroke:'#216b55','stroke-width':12,'stroke-linecap':'round','stroke-linejoin':'round'});
 const arm=add('path',{fill:'none',stroke:'#b89a56','stroke-width':9,'stroke-linecap':'round','stroke-linejoin':'round'});
 const head=add('circle',{r:12,fill:'#b89a56',stroke:'#216b55','stroke-width':1.5});
 const hand=add('circle',{r:4.5,fill:'#b89a56'});
 const outline=add('path',{fill:'none',stroke:'#e8c976','stroke-width':1.7,'stroke-linecap':'round'});
 const line=pts=>'M'+pts.map(p=>p.join(' ')).join('L');
 const shift=(p,x,y)=>[p[0]+x,p[1]+y];
 function paint(points){const [h,n,hip,k,a,t,e,w]=points;
 farLeg.setAttribute('d',line([shift(hip,-5,-2),shift(k,-5,-2),shift(a,-5,-2),shift(t,-5,-2)]));
 farArm.setAttribute('d',line([shift(n,-4,1),shift(e,-6,-2),shift(w,-6,-2)]));
 torso.setAttribute('d',line([n,hip]));leg.setAttribute('d',line([hip,k,a,t]));arm.setAttribute('d',line([n,e,w]));
 head.setAttribute('cx',h[0]);head.setAttribute('cy',h[1]);hand.setAttribute('cx',w[0]);hand.setAttribute('cy',w[1]);outline.setAttribute('d',line([shift(n,-6,3),shift(hip,-6,0)]));}
 paint(prayerPoseFrame(pose,pose));return {svg,paint};
}
const movementWords={
 replay:tr('Voir le mouvement','Show the movement','Hareketi göster','Bewegung zeigen','شاهد الحركة'),
 note:tr('Démonstration schématique, sans cadence imposée.','Schematic demonstration, without prescribing a pace.','Temsili gösterim; zorunlu hız yoktur.','Schematische Demonstration ohne vorgegebenes Tempo.','عرض توضيحي دون تحديد سرعة لازمة.'),
 offline:tr('Télécharger pour écouter hors connexion','Download for offline listening','Çevrimdışı dinlemek için indir','Zum Offline-Hören herunterladen','تنزيل للاستماع دون اتصال'),
 remove:tr('Supprimer le téléchargement','Remove download','İndirmeyi sil','Download löschen','حذف التنزيل'),
 saved:tr('Disponible hors connexion sur cet appareil.','Available offline on this device.','Bu cihazda çevrimdışı kullanılabilir.','Auf diesem Gerät offline verfügbar.','متاح دون اتصال على هذا الجهاز.'),
 downloading:tr('Téléchargement en cours…','Downloading…','İndiriliyor…','Wird heruntergeladen…','جارٍ التنزيل…'),
 failed:tr('Téléchargement ou stockage indisponible.','Download or storage unavailable.','İndirme veya depolama kullanılamıyor.','Download oder Speicher nicht verfügbar.','التنزيل أو التخزين غير متاح.'),
 source:tr('Enregistrement source','Source recording','Kaynak kayıt','Originalaufnahme','التسجيل الأصلي'),
 ikhlas:tr('Ouvrir Al-Ikhlas dans le Coran','Open Al-Ikhlas in the Quran','Kur’an’da İhlâs’ı aç','Al-Ikhlas im Koran öffnen','افتح الإخلاص في القرآن')
};

function lessonDrawing(doc,pose,label){
 const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 120 112');svg.setAttribute('role','img');svg.setAttribute('aria-label',label);svg.classList.add('deen-lesson-diagram');
 const add=(tag,attrs)=>{const n=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));svg.append(n);return n};
 add('rect',{x:5,y:5,width:110,height:102,rx:14,fill:'#b89a5617',stroke:'#b89a56'});
 for(const d of lessonShapes[pose]||lessonShapes.prepare)add('path',{d,fill:'none',stroke:'currentColor','stroke-width':4,'stroke-linecap':'round','stroke-linejoin':'round'});
 const heads={stand:[60,22],takbir:[60,22],bow:[91,48],prostrate:[32,83],sit:[58,32]};if(heads[pose])add('circle',{cx:heads[pose][0],cy:heads[pose][1],r:8,fill:'none',stroke:'currentColor','stroke-width':3});
 return svg;
}

const PRAYER_SHORT_FORMULAS=[
 {
  "id": "takbir",
  "arabic": "اللَّهُ أَكْبَرُ",
  "latin": "Allāhu akbar",
  "ref": "bukhari:789",
  "audioRef": "bukhari:6218-takbir",
  "meaning": {
   "fr": "Allah est plus grand que tout.",
   "en": "Allah is greater than everything.",
   "tr": "Allah her şeyden büyüktür.",
   "de": "Allah ist größer als alles.",
   "ar": "الله أكبر من كل شيء."
  }
 },
 {
  "id": "ruku",
  "arabic": "سُبْحَانَ رَبِّيَ الْعَظِيمِ",
  "latin": "Subḥāna rabbiya l-ʿaẓīm",
  "ref": "muslim:772",
  "audioRef": null,
  "meaning": {
   "fr": "Glorifier mon Seigneur, le Très-Grand.",
   "en": "Glorify my Lord, the Magnificent.",
   "tr": "Yüce Rabbimi tesbih ederim.",
   "de": "Meinen Herrn, den Gewaltigen, preisen.",
   "ar": "تنزيه ربي العظيم."
  }
 },
 {
  "id": "rise",
  "arabic": "سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ",
  "latin": "Samiʿa llāhu liman ḥamidah",
  "ref": "bukhari:789",
  "audioRef": "bukhari:799-hears",
  "meaning": {
   "fr": "Allah entend celui qui Le loue.",
   "en": "Allah hears the one who praises Him.",
   "tr": "Allah kendisine hamd edeni işitir.",
   "de": "Allah hört denjenigen, der Ihn lobt.",
   "ar": "يسمع الله من حمده."
  }
 },
 {
  "id": "praise",
  "arabic": "رَبَّنَا وَلَكَ الْحَمْدُ",
  "latin": "Rabbanā wa laka l-ḥamd",
  "ref": "bukhari:789",
  "audioRef": null,
  "meaning": {
   "fr": "Notre Seigneur, à Toi la louange.",
   "en": "Our Lord, all praise is Yours.",
   "tr": "Rabbimiz, hamd sanadır.",
   "de": "Unser Herr, Dir gebührt das Lob.",
   "ar": "ربنا لك الحمد."
  }
 },
 {
  "id": "sujud",
  "arabic": "سُبْحَانَ رَبِّيَ الْأَعْلَى",
  "latin": "Subḥāna rabbiya l-aʿlā",
  "ref": "muslim:772",
  "audioRef": null,
  "meaning": {
   "fr": "Glorifier mon Seigneur, le Très-Haut.",
   "en": "Glorify my Lord, the Most High.",
   "tr": "En yüce Rabbimi tesbih ederim.",
   "de": "Meinen Herrn, den Allerhöchsten, preisen.",
   "ar": "تنزيه ربي الأعلى."
  }
 },
 {
  "id": "salam",
  "arabic": "السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ",
  "latin": "As-salāmu ʿalaykum wa raḥmatu llāh",
  "ref": "nasai:1324",
  "audioRef": null,
  "meaning": {
   "fr": "Que la paix et la miséricorde d’Allah soient sur vous.",
   "en": "May Allah’s peace and mercy be upon you.",
   "tr": "Allah’ın selamı ve rahmeti üzerinize olsun.",
   "de": "Allahs Frieden und Barmherzigkeit seien mit euch.",
   "ar": "الدعاء بالسلام ورحمة الله."
  }
 },
 {
  "id": "fatiha",
  "arabic": "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\nالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ\nالرَّحْمَٰنِ الرَّحِيمِ\nمَالِكِ يَوْمِ الدِّينِ\nإِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ\nاهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ\nصِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ",
  "latin": "Bismi llāhi r-raḥmāni r-raḥīm\nAl-ḥamdu lillāhi rabbi l-ʿālamīn\nAr-raḥmāni r-raḥīm\nMāliki yawmi d-dīn\nIyyāka naʿbudu wa iyyāka nastaʿīn\nIhdinā ṣ-ṣirāṭa l-mustaqīm\nṢirāṭa lladhīna anʿamta ʿalayhim ghayri l-maghḍūbi ʿalayhim wa lā ḍ-ḍāllīn",
  "ref": "1:1",
  "audioRef": null,
  "meaning": {
   "fr": "Louange au Seigneur des mondes, affirmation de l’adoration exclusive et demande de guidance sur le droit chemin. Texte de la sourate 1, lecture Hafs.",
   "en": "Praise of the Lord of the worlds, affirmation of exclusive worship and a request for guidance on the straight path. Surah 1, Hafs reading.",
   "tr": "Âlemlerin Rabbine hamd, yalnız O’na ibadet ve doğru yol için hidayet dileği. 1. sure, Hafs okuyuşu.",
   "de": "Lob des Herrn der Welten, Bekenntnis ausschließlicher Anbetung und Bitte um Rechtleitung. Sure 1, Hafs-Lesung.",
   "ar": "حمد رب العالمين وإفراده بالعبادة والاستعانة وطلب الهداية إلى الصراط المستقيم. سورة الفاتحة برواية حفص."
  }
 },
 {
  "id": "ikhlas",
  "arabic": "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\nقُلْ هُوَ اللَّهُ أَحَدٌ\nاللَّهُ الصَّمَدُ\nلَمْ يَلِدْ وَلَمْ يُولَدْ\nوَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ",
  "latin": "Bismi llāhi r-raḥmāni r-raḥīm\nQul huwa llāhu aḥad\nAllāhu ṣ-ṣamad\nLam yalid wa lam yūlad\nWa lam yakun lahu kufuwan aḥad",
  "ref": "112:1",
  "audioRef": null,
  "meaning": {
   "fr": "Exemple facultatif de sourate après Al-Fatiha : Allah est unique, indépendant de tout, sans descendance, origine ni égal. Lecture Hafs.",
   "en": "Optional example after Al-Fatiha: Allah is One, self-sufficient, with no offspring, parentage or equal. Hafs reading.",
   "tr": "Fâtiha sonrası isteğe bağlı sure örneği: Allah tektir, hiçbir şeye muhtaç değildir; doğurmamış, doğmamış ve dengi yoktur. Hafs okuyuşu.",
   "de": "Freiwilliges Surenbeispiel nach der Fatiha: Allah ist einzig, unabhängig, ohne Nachkommen, Abstammung oder Ebenbürtigen. Hafs-Lesung.",
   "ar": "مثال لسورة بعد الفاتحة: توحيد الله وصمديته وتنزيهه عن الولد والوالد والمثيل. برواية حفص."
  }
 }
];
const PRAYER_REUSED_FORMULAS=Object.freeze({between:'abudawud:874-between',tashahhud:'muslim:402a-tashahhud',salawat:'bukhari:3370-ibrahim',refuge:'muslim:588a-refuge',opening:'abudawud:775-opening',wuduTestimony:'muslim:234b-testimony',bowPardon:'muslim:484a-bowing',bowHoliness:'muslim:487a-holiness',risePraise:'bukhari:799-blessedpraise',prostrationPardon:'muslim:483-allpardon',prostrationSubmission:'muslim:771a-sujud'});
export function prayerFormula(id){
 const short=PRAYER_SHORT_FORMULAS.find(x=>x.id===id);if(short)return short;
 const ref=PRAYER_REUSED_FORMULAS[id];if(!ref)return null;
 const item=DAILY_DUAS.find(x=>x.ref===ref);if(!item)throw Error('Missing prayer formula '+id);
 return {id,arabic:item.arabic,latin:item.latin,ref:item.source,audioRef:item.ref,meaning:item.meaning};
}
export function prayerFormulaPlan(id,rakat,total){
 if(id==='takbir')return ['takbir','opening'];
 if(id==='recite')return rakat<=2?['fatiha','ikhlas']:['fatiha'];
 if(id==='ruku')return ['takbir','ruku'];
 if(id==='rise')return ['rise','praise'];
 if(id==='sujud')return ['takbir','sujud'];
 if(id==='sit')return ['takbir','between'];
 if(id==='tashahhud')return rakat===total?['takbir','tashahhud','salawat','refuge']:['takbir','tashahhud'];
 if(id==='salam')return ['salam'];
 return [];
}
// Additional transmitted examples, never represented as required consecutive recitations.
export function prayerOptionalFormulas(kind,lesson){
 if(kind==='wudu'&&lesson==='feet')return ['wuduTestimony'];
 if(kind!=='prayer')return [];
 if(lesson==='ruku')return ['bowPardon','bowHoliness'];
 if(lesson==='rise')return ['risePraise'];
 if(lesson==='sujud')return ['bowPardon','bowHoliness','prostrationPardon','prostrationSubmission'];
 return [];
}
const prayerFormulaWords={
 optional:tr('Autres formules facultatives','Other optional wordings','Diğer isteğe bağlı zikirler','Weitere freiwillige Formeln','أذكار أخرى مستحبة'),
 afterWudu:tr('Après avoir terminé les ablutions','After completing ablution','Abdest tamamlandıktan sonra','Nach Abschluss der Gebetswaschung','بعد إتمام الوضوء'),
 optionalNote:tr('Exemples rapportés à ce moment de la prière ; il ne s’agit pas d’une liste à réciter intégralement ni d’une obligation.','Examples reported for this part of prayer; not a mandatory list or sequence.','Namazın bu bölümünde rivayet edilen örneklerdir; hepsini sırayla okumak zorunlu değildir.','Überlieferte Beispiele für diesen Gebetsabschnitt; keine Pflichtliste oder festgelegte Reihenfolge.','أمثلة مأثورة في هذا الموضع من الصلاة، وليست قائمة يلزم جمعها أو ترتيبها.'),
 optionalWuduNote:tr('Exemple de témoignage rapporté après les ablutions, sans l’imposer comme condition de validité.','An example of testimony reported after ablution, not a condition of validity.','Abdestten sonra rivayet edilen şehadet örneği; sıhhat şartı değildir.','Überliefertes Glaubenszeugnis nach der Gebetswaschung, keine Gültigkeitsbedingung.','مثال للشهادة المأثورة بعد الوضوء، وليست شرطا لصحته.'),

 heading:tr('À réciter — exemples attestés','Recitation — transmitted examples','Okunacaklar — rivayet örnekleri','Rezitation — überlieferte Beispiele','أذكار القراءة — أمثلة مأثورة'),
 meaning:tr('Sens résumé','Summary of meaning','Anlam özeti','Sinngemäße Bedeutung','خلاصة المعنى'),
 latin:tr('Phonétique indicative','Approximate transliteration','Yaklaşık okunuş','Ungefähre Umschrift','كتابة صوتية تقريبية'),
 audio:tr('Écouter la formule','Listen to wording','İfadeyi dinle','Formel anhören','استمع إلى الذكر'),
 unavailable:tr('Audio non vérifié pour cette formulation.','No verified recording for this wording.','Bu lafız için doğrulanmış ses yok.','Keine geprüfte Aufnahme dieser Fassung.','لا تسجيل متحقق لهذه الصيغة.'),
 network:tr('Audio en ligne (hors connexion si déjà téléchargé dans Invocations).','Online audio (offline if previously downloaded in Supplications).','Çevrimiçi ses (Dualar bölümünde önceden indirilmişse çevrimdışı).','Online-Audio (offline, falls in Bittgebeten heruntergeladen).','صوت عبر الإنترنت، ويعمل دون اتصال إذا سبق تنزيله في الأدعية.'),
 error:tr('Lecture indisponible. Vérifie la connexion.','Playback unavailable. Check your connection.','Oynatma kullanılamıyor. Bağlantıyı kontrol et.','Wiedergabe nicht verfügbar. Verbindung prüfen.','التشغيل غير متاح؛ تحقق من الاتصال.'),
 stop:tr('Arrêter l’écoute','Stop listening','Dinlemeyi durdur','Wiedergabe beenden','أوقف الاستماع'),
 opening:tr('Invocation d’ouverture facultative','Optional opening supplication','İsteğe bağlı açılış duası','Freiwilliges Eröffnungsgebet','دعاء الاستفتاح المستحب'),
 ikhlas:tr('Exemple de sourate supplémentaire','Example additional surah','Ek sure örneği','Beispiel einer zusätzlichen Sure','مثال لسورة إضافية'),
 refuge:tr('Invocation avant le salut final','Supplication before final greeting','Selam öncesi dua','Bittgebet vor dem Abschlussgruß','دعاء قبل التسليم'),
 transition:tr('Le takbir accompagne les changements de position, sauf le redressement du rukūʿ. Après la deuxième prosternation, se relever pour la rakat suivante avec le takbir ; les détails des écoles varient.','Takbir accompanies posture changes except rising from ruku. After the second prostration, rise for the next unit with takbir; school details vary.','Rükûdan doğrulma dışında geçişlerde tekbir getirilir. İkinci secdeden sonraki rekâta tekbirle kalkılır; mezhep ayrıntıları değişir.','Takbir begleitet die Haltungswechsel außer dem Aufrichten aus der Verbeugung. Nach der zweiten Niederwerfung mit Takbir zur nächsten Einheit aufstehen; Rechtsdetails variieren.','يكبر في الانتقالات إلا الرفع من الركوع، ويكبر عند القيام للركعة التالية بعد السجدة الثانية؛ وتختلف التفاصيل بين المذاهب.')
};

export function mountPrayerLearning(doc){
 const section=doc.getElementById('prayer');if(!section||doc.getElementById('deen-prayer-learning'))return;
 const el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n};
 const panel=el('details','deen-allah-names deen-prayer-learning'),heading=el('summary'),note=el('p','note'),modeLabel=el('label'),modeText=el('span'),mode=el('select'),prayerLabel=el('label'),prayerText=el('span'),prayer=el('select'),progress=el('p','note'),bar=el('progress'),card=el('article','deen-lesson-card'),footer=el('p','note'),nav=el('div','deen-lesson-nav'),prev=el('button','outline'),next=el('button','outline'),reset=el('button','outline');
 panel.id='deen-prayer-learning';mode.id='deen-lesson-mode';prayer.id='deen-lesson-prayer';modeLabel.htmlFor=mode.id;prayerLabel.htmlFor=prayer.id;modeLabel.append(modeText,mode);prayerLabel.append(prayerText,prayer);progress.setAttribute('role','status');bar.max=1;bar.value=0;for(const b of [prev,next,reset])b.type='button';prev.id='deen-lesson-prev';next.id='deen-lesson-next';reset.id='deen-lesson-reset';nav.append(prev,next,reset);panel.append(heading,note,modeLabel,prayerLabel,progress,bar,card,nav,footer);section.querySelector('h2')?.after(panel);
 const lang=()=>doc.documentElement.lang.split('-')[0],word=k=>lessonWords[k][lang()]||lessonWords[k].fr,loc=o=>o[lang()]||o.fr;
 let index=0,kind='wudu',selected='Fajr',activeAudio=null,motion=null;
 const win=doc.defaultView;
 const stepLabel=el('label','deen-lesson-step-label'),stepText=el('span'),stepSelect=el('select');stepSelect.id='deen-lesson-step';stepLabel.htmlFor=stepSelect.id;stepLabel.append(stepText,stepSelect);bar.after(stepLabel);
 const stopMotion=()=>{if(!motion)return;win.cancelAnimationFrame(motion.frame);motion.finish();motion=null;};
 const stopAudio=()=>{if(!activeAudio)return;const old=activeAudio;activeAudio=null;old.controller?.abort();old.download.hidden=true;old.download.disabled=true;old.audio.pause();old.audio.removeAttribute('src');old.audio.load();old.audio.remove();old.practice.remove();if(old.url)URL.revokeObjectURL(old.url);old.button.textContent=loc(prayerFormulaWords.audio);};
 doc.addEventListener('play',e=>{if(activeAudio&&e.target!==activeAudio.audio)stopAudio()},true);doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stopAudio()});new MutationObserver(()=>{if(section.hidden){stopAudio();stopMotion()}}).observe(section,{attributes:true,attributeFilter:['hidden']});panel.addEventListener('toggle',()=>{if(!panel.open){stopAudio();stopMotion()}});
 function render(){
 stopAudio();stopMotion();heading.textContent=word('title');note.textContent=word('note');modeText.textContent=word('choose');prayerText.textContent=word('select');
 mode.replaceChildren(...['wudu','prayer','tips'].map(k=>{const o=el('option');o.value=k;o.textContent=word(k);return o}));mode.value=kind;
 prayer.replaceChildren(...Object.entries(PRAYER_RAKATS).map(([k,n])=>{const o=el('option');o.value=k;o.textContent=loc(lessonPrayerNames[k])+' · '+n;return o}));prayer.value=selected;prayerLabel.hidden=kind!=='prayer';
 const plan=prayerLessonPlan(kind,selected),at=plan[index],item=PRAYER_LESSONS.find(x=>x.id===at.id);progress.textContent=word('step')+' '+(index+1)+' / '+plan.length+(at.rakat?' · '+word('rakat')+' '+at.rakat+' / '+PRAYER_RAKATS[selected]:'');bar.value=(index+1)/plan.length;
 stepText.textContent=word('step');stepSelect.replaceChildren(...plan.map((entry,i)=>{const option=el('option'),lesson=PRAYER_LESSONS.find(x=>x.id===entry.id);option.value=String(i);option.textContent=(i+1)+' · '+loc(lesson.title)+(entry.rakat?' · '+word('rakat')+' '+entry.rakat:'');return option}));stepSelect.value=String(index);
 card.dataset.lessonId=item.id;card.dataset.rakat=String(at.rakat);card.replaceChildren();const title=el('h3'),body=el('p'),source=el('a');title.textContent=loc(item.title);body.textContent=loc(item.body);source.href=prayerLessonSource(item.ref);source.target='_blank';source.rel='noopener noreferrer';source.textContent=word('source')+' · '+item.ref;card.append(title);
 const labelText=word('diagram')+' — '+loc(item.title);
 if(Object.hasOwn(LESSON_POSES,item.pose)){
  const drawing=articulatedPrayerDrawing(doc,item.pose,labelText);card.append(drawing.svg);
  const previous=plan[index-1],prevPose=previous?PRAYER_LESSONS.find(x=>x.id===previous.id)?.pose:null;
  const from=Object.hasOwn(LESSON_POSES,prevPose)?prevPose:'stand';
  if(kind==='prayer'&&from!==item.pose){
   const replay=el('button','outline deen-lesson-motion'),hint=el('small','note');replay.type='button';replay.textContent=loc(movementWords.replay);hint.textContent=loc(movementWords.note);drawing.svg.dataset.motion='idle';
   replay.onclick=()=>{stopMotion();const finish=()=>{drawing.paint(prayerPoseFrame(item.pose,item.pose));drawing.svg.dataset.motion='idle';};
    if(!win?.requestAnimationFrame||win.matchMedia?.('(prefers-reduced-motion: reduce)').matches){finish();return}
    const start=win.performance.now();drawing.svg.dataset.motion='playing';drawing.paint(prayerPoseFrame(from,item.pose,0));
    const state={frame:0,finish};motion=state;const tick=now=>{if(motion!==state)return;const t=Math.min(1,Math.max(0,(now-start)/1000)),ease=t*t*(3-2*t);drawing.paint(prayerPoseFrame(from,item.pose,ease));if(t<1)state.frame=win.requestAnimationFrame(tick);else{finish();motion=null;}};state.frame=win.requestAnimationFrame(tick);
   };card.append(replay,hint);
  }
 }else card.append(lessonDrawing(doc,item.pose,labelText));
 card.append(body);
 const ids=prayerFormulaPlan(item.id,at.rakat,PRAYER_RAKATS[selected]),optionalIds=prayerOptionalFormulas(kind,item.id);
 if(ids.length||optionalIds.length){const formulas=el('div','deen-prayer-formulas'),label=el('h4');label.textContent=loc(prayerFormulaWords.heading);if(ids.length)formulas.append(label);
 const optional=el('details','deen-prayer-optional'),optionalHeading=el('summary'),optionalNote=el('p','note');
 optionalHeading.textContent=loc(prayerFormulaWords[kind==='wudu'?'afterWudu':'optional']);optionalNote.textContent=loc(prayerFormulaWords[kind==='wudu'?'optionalWuduNote':'optionalNote']);optional.append(optionalHeading,optionalNote);
 optional.addEventListener('toggle',()=>{if(!optional.open&&activeAudio&&optional.contains(activeAudio.audio))stopAudio()});
 for(const id of [...ids,...optionalIds]){const f=prayerFormula(id),block=el('div','deen-prayer-formula'),ar=el('p','deen-lesson-formula'),latin=el('p','deen-prayer-latin'),meaning=el('p'),refLink=el('a');block.dataset.formulaId=id;ar.lang='ar';ar.dir='rtl';ar.textContent=f.arabic;latin.dir='ltr';latin.textContent=f.latin;meaning.textContent=loc(prayerFormulaWords.meaning)+' : '+loc(f.meaning);refLink.href=/^\d+:\d+$/.test(f.ref)?'https://quran.com/'+f.ref.replace(':','/'):'https://sunnah.com/'+f.ref;refLink.target='_blank';refLink.rel='noopener noreferrer';refLink.textContent=word('source')+' · '+f.ref;
 if(['opening','ikhlas','refuge'].includes(id)){const hint=el('small');hint.textContent=loc(prayerFormulaWords[id]);block.append(hint);}
 block.append(ar,latin,meaning,refLink);
 const recording=f.audioRef&&matchedRecording(f.audioRef,f.arabic);if(recording){
 const button=el('button','outline deen-prayer-audio'),download=el('button','outline deen-prayer-download'),status=el('p','note'),credit=el('small'),license=el('a'),original=el('a');
 button.type=download.type='button';download.hidden=true;download.disabled=true;button.textContent=loc(prayerFormulaWords.audio);status.setAttribute('role','status');
 license.href=recording.license;original.href=recording.source;for(const link of [license,original]){link.target='_blank';link.rel='noopener noreferrer'}license.textContent='CC BY 4.0';original.textContent=loc(movementWords.source);credit.append(doc.createTextNode(recording.credit+' · '),license,doc.createTextNode(' · '),original);
 function setSource(active,blob){if(activeAudio!==active)return;active.audio.pause();active.audio.removeAttribute('src');active.audio.load();if(active.url)URL.revokeObjectURL(active.url);active.url=blob?URL.createObjectURL(blob):null;active.audio.src=active.url||recording.url;active.saved=!!blob;download.hidden=false;download.disabled=false;download.textContent=loc(blob?movementWords.remove:movementWords.offline);status.textContent=loc(blob?movementWords.saved:prayerFormulaWords.network);}
 button.onclick=async()=>{if(activeAudio?.button===button){stopAudio();return}stopAudio();const audio=el('audio');audio.controls=true;audio.preload='none';audio.setAttribute('aria-label',loc(prayerFormulaWords.audio));const practice=audioPracticeControls(audio);const active={audio,practice,button,download,url:null,saved:false,controller:null};activeAudio=active;button.textContent=loc(prayerFormulaWords.stop);status.textContent=loc(prayerFormulaWords.network);button.after(audio,practice);audio.addEventListener('error',()=>{if(activeAudio===active)status.textContent=loc(prayerFormulaWords.error)});const blob=await savedDuaAudio(f.audioRef);if(activeAudio===active)setSource(active,blob);};
 download.onclick=async()=>{const active=activeAudio;if(!active||active.button!==button||download.disabled)return;download.disabled=true;const controller=new AbortController();active.controller=controller;const timer=win.setTimeout(()=>controller.abort(),25000);try{if(active.saved){await removeDuaAudio(f.audioRef);if(activeAudio===active)setSource(active,null);}else{status.textContent=loc(movementWords.downloading);const blob=await downloadDuaAudio(f.audioRef,{signal:controller.signal});if(activeAudio===active)setSource(active,blob);}}catch{if(activeAudio===active)status.textContent=loc(movementWords.failed)}finally{win.clearTimeout(timer);if(activeAudio===active){active.controller=null;download.disabled=false;}}};
 block.append(button,download,status,credit);}

 else if(!['fatiha','ikhlas'].includes(id)){const n=el('small','note');n.textContent=loc(prayerFormulaWords.unavailable);block.append(n);}
 (optionalIds.includes(id)?optional:formulas).append(block);}
 if(optionalIds.length)formulas.append(optional);card.append(formulas);}
 if(item.id==='recite'){for(const [ref,key] of (at.rakat<=2?[['1:1','fatiha'],['112:1','ikhlas']]:[['1:1','fatiha']])){const b=el('button','outline deen-lesson-quran');b.type='button';b.dataset.quranRef=ref;b.textContent=key==='fatiha'?word('fatiha'):loc(movementWords.ikhlas);b.onclick=()=>{const form=doc.getElementById('quran-reference-search'),input=form?.querySelector('input'),submit=form?.querySelector('button[type=submit]');if(!input||!submit||submit.disabled)return;doc.querySelector('[data-tab="quran"]')?.click();for(let p=form.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;input.value=ref;form.requestSubmit(submit)};card.append(b);}}
 card.append(source);prev.textContent=word('prev');next.textContent=word('next');reset.textContent=word('restart');prev.disabled=index===0;next.disabled=index===plan.length-1;footer.textContent=kind==='wudu'?word('wuduNote'):kind==='prayer'?loc(prayerFormulaWords.transition):'';
 }
 stepSelect.onchange=()=>{const target=Number(stepSelect.value);if(Number.isInteger(target)&&target>=0&&target<prayerLessonPlan(kind,selected).length){index=target;render()}};
 mode.onchange=()=>{kind=mode.value;index=0;render()};prayer.onchange=()=>{selected=prayer.value;index=0;render()};prev.onclick=()=>{if(index>0){index--;render()}};next.onclick=()=>{if(index<prayerLessonPlan(kind,selected).length-1){index++;render()}};reset.onclick=()=>{index=0;render()};
 const learning=doc.getElementById('arabic'),shortcut=el('button','outline deen-lesson-shortcut');shortcut.type='button';shortcut.id='deen-prayer-learning-shortcut';shortcut.onclick=()=>{doc.querySelector('[data-tab="prayer"]')?.click();panel.open=true;panel.scrollIntoView({block:'start'});heading.focus()};learning?.querySelector('h2')?.after(shortcut);
 panel.addEventListener('deen-review-lesson',event=>{
  const id=event.detail;if(typeof id!=='string')return;
  const found=['wudu','prayer','tips'].map(mode=>({mode,index:prayerLessonPlan(mode,selected).findIndex(item=>item.id===id)})).find(item=>item.index>=0);
  if(!found)return;kind=found.mode;index=found.index;panel.open=true;render();panel.scrollIntoView({block:'start'});heading.focus();
 });
 const translate=()=>{shortcut.textContent=word('title');render()};new MutationObserver(translate).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});translate();
}


export const PRAYER_SCHOOL_TOPICS=Object.freeze([
 {
  "id": "intention",
  "source": "https://dorar.net/en/feqhia/32",
  "title": {
   "fr": "Intention des ablutions",
   "en": "Intention for ablution",
   "tr": "Abdestte niyet",
   "de": "Absicht bei der Gebetswaschung",
   "ar": "نية الوضوء"
  },
  "schools": {
   "hanafi": {
    "fr": "Recommandée ; pas une condition de validité selon l’avis de référence.",
    "en": "Recommended; not a validity condition in the relied-upon view.",
    "tr": "Müstehaptır; esas görüşte sıhhat şartı değildir.",
    "de": "Empfohlen; nach maßgeblicher Ansicht keine Gültigkeitsbedingung.",
    "ar": "مستحبة وليست شرط صحة في المعتمد."
   },
   "maliki": {
    "fr": "Nécessaire à la validité.",
    "en": "Required for validity.",
    "tr": "Sıhhat için gereklidir.",
    "de": "Für die Gültigkeit erforderlich.",
    "ar": "لا بد منها لصحة الوضوء."
   },
   "shafii": {
    "fr": "Nécessaire à la validité.",
    "en": "Required for validity.",
    "tr": "Sıhhat için gereklidir.",
    "de": "Für die Gültigkeit erforderlich.",
    "ar": "لا بد منها لصحة الوضوء."
   },
   "hanbali": {
    "fr": "Nécessaire à la validité.",
    "en": "Required for validity.",
    "tr": "Sıhhat için gereklidir.",
    "de": "Für die Gültigkeit erforderlich.",
    "ar": "لا بد منها لصحة الوضوء."
   }
  }
 },
 {
  "id": "head",
  "source": "https://dorar.net/en/feqhia/33",
  "title": {
   "fr": "Étendue du passage sur la tête",
   "en": "Extent of wiping the head",
   "tr": "Başın mesh miktarı",
   "de": "Umfang des Kopfstreichens",
   "ar": "مقدار مسح الرأس"
  },
  "schools": {
   "hanafi": {
    "fr": "Au minimum un quart de la tête selon l’avis courant.",
    "en": "At least one quarter of the head in the common view.",
    "tr": "Yaygın görüşte başın en az dörtte biri.",
    "de": "Nach verbreiteter Ansicht mindestens ein Viertel des Kopfes.",
    "ar": "ربع الرأس على الأقل في المشهور."
   },
   "maliki": {
    "fr": "Toute la tête selon l’avis connu.",
    "en": "The whole head in the well-known view.",
    "tr": "Meşhur görüşte başın tamamı.",
    "de": "Nach bekannter Ansicht der ganze Kopf.",
    "ar": "مسح جميع الرأس في المشهور."
   },
   "shafii": {
    "fr": "Une partie de la tête suffit, avec des conditions de détail.",
    "en": "Wiping part of the head suffices, subject to details.",
    "tr": "Ayrıntılı şartlarla başın bir kısmı yeterlidir.",
    "de": "Ein Teil des Kopfes genügt unter näheren Voraussetzungen.",
    "ar": "يكفي مسح بعض الرأس مع تفاصيله."
   },
   "hanbali": {
    "fr": "Toute la tête selon l’avis de référence.",
    "en": "The whole head in the relied-upon view.",
    "tr": "Esas görüşte başın tamamı.",
    "de": "Nach maßgeblicher Ansicht der ganze Kopf.",
    "ar": "مسح جميع الرأس في المعتمد."
   }
  }
 },
 {
  "id": "mouthnose",
  "source": "https://dorar.net/en/feqhia/33",
  "title": {
   "fr": "Rinçage de la bouche et du nez",
   "en": "Rinsing mouth and nose",
   "tr": "Ağız ve buruna su verme",
   "de": "Mund und Nase spülen",
   "ar": "المضمضة والاستنشاق"
  },
  "schools": {
   "hanafi": {
    "fr": "Recommandé dans les petites ablutions.",
    "en": "Recommended in minor ablution.",
    "tr": "Abdestte sünnettir.",
    "de": "Bei der kleinen Gebetswaschung empfohlen.",
    "ar": "سنة في الوضوء."
   },
   "maliki": {
    "fr": "Recommandé dans les petites ablutions.",
    "en": "Recommended in minor ablution.",
    "tr": "Abdestte sünnettir.",
    "de": "Bei der kleinen Gebetswaschung empfohlen.",
    "ar": "سنة في الوضوء."
   },
   "shafii": {
    "fr": "Recommandé dans les petites ablutions.",
    "en": "Recommended in minor ablution.",
    "tr": "Abdestte sünnettir.",
    "de": "Bei der kleinen Gebetswaschung empfohlen.",
    "ar": "سنة في الوضوء."
   },
   "hanbali": {
    "fr": "Obligatoire selon l’avis de référence.",
    "en": "Required in the relied-upon view.",
    "tr": "Esas görüşte farzdır.",
    "de": "Nach maßgeblicher Ansicht verpflichtend.",
    "ar": "واجب في المعتمد."
   }
  }
 },
 {
  "id": "hands",
  "source": "https://dorar.net/en/feqhia/76",
  "title": {
   "fr": "Lever les mains dans la prière",
   "en": "Raising hands in prayer",
   "tr": "Namazda elleri kaldırmak",
   "de": "Hände im Gebet heben",
   "ar": "رفع اليدين في الصلاة"
  },
  "schools": {
   "hanafi": {
    "fr": "Habituellement au takbir d’ouverture seulement.",
    "en": "Usually at the opening takbir only.",
    "tr": "Genellikle sadece iftitah tekbirinde.",
    "de": "Üblicherweise nur beim Eröffnungstakbir.",
    "ar": "غالبا عند تكبيرة الإحرام فقط."
   },
   "maliki": {
    "fr": "Avis connu : à l’ouverture ; d’autres avis existent dans l’école.",
    "en": "Well-known view: at the opening; other views exist within the school.",
    "tr": "Meşhur görüş: başlangıçta; mezhepte başka görüşler vardır.",
    "de": "Bekannte Ansicht: zur Eröffnung; weitere Ansichten bestehen.",
    "ar": "المشهور عند الإحرام، وفي المذهب أقوال أخرى."
   },
   "shafii": {
    "fr": "À l’ouverture, avant et après le rukūʿ ; aussi en se relevant du premier tashahhud.",
    "en": "At opening, before and after bowing; also when rising from the first tashahhud.",
    "tr": "Başlangıçta, rükû öncesi ve sonrası; ilk teşehhüdden kalkarken de.",
    "de": "Zur Eröffnung, vor und nach der Verbeugung; auch beim Aufstehen nach dem ersten Taschahhud.",
    "ar": "عند الإحرام وقبل الركوع وبعده وعند القيام من التشهد الأول."
   },
   "hanbali": {
    "fr": "À l’ouverture, avant et après le rukūʿ ; d’autres détails ont des variantes.",
    "en": "At opening, before and after bowing; further details have variants.",
    "tr": "Başlangıçta, rükû öncesi ve sonrası; diğer ayrıntılarda farklı rivayetler vardır.",
    "de": "Zur Eröffnung, vor und nach der Verbeugung; weitere Einzelheiten variieren.",
    "ar": "عند الإحرام وقبل الركوع وبعده، وفي بعض التفاصيل روايات."
   }
  }
 }
]);
export const PRAYER_KIDS_QUIZ=Object.freeze([
 {
  "id": "qibla",
  "lesson": "ready",
  "question": {
   "fr": "Vers quoi se tourne-t-on pour prier ?",
   "en": "Which direction do we face in prayer?",
   "tr": "Namazda nereye yöneliriz?",
   "de": "Wohin wenden wir uns beim Gebet?",
   "ar": "إلى أين نتجه في الصلاة؟"
  },
  "options": [
   {
    "fr": "La Qibla",
    "en": "Qibla",
    "tr": "Kıble",
    "de": "Qibla",
    "ar": "القبلة"
   },
   {
    "fr": "La fenêtre",
    "en": "The window",
    "tr": "Pencere",
    "de": "Das Fenster",
    "ar": "النافذة"
   },
   {
    "fr": "Le téléphone",
    "en": "The phone",
    "tr": "Telefon",
    "de": "Das Telefon",
    "ar": "الهاتف"
   }
  ],
  "correct": 0
 },
 {
  "id": "face",
  "lesson": "face",
  "question": {
   "fr": "Que lave-t-on lors des ablutions ?",
   "en": "What do we wash during ablution?",
   "tr": "Abdestte neyi yıkarız?",
   "de": "Was waschen wir beim Wudu?",
   "ar": "ماذا نغسل في الوضوء؟"
  },
  "options": [
   {
    "fr": "Les cheveux uniquement",
    "en": "Only hair",
    "tr": "Sadece saç",
    "de": "Nur die Haare",
    "ar": "الشعر فقط"
   },
   {
    "fr": "Le visage",
    "en": "The face",
    "tr": "Yüz",
    "de": "Das Gesicht",
    "ar": "الوجه"
   },
   {
    "fr": "Les vêtements",
    "en": "Clothes",
    "tr": "Elbise",
    "de": "Kleidung",
    "ar": "الثياب"
   }
  ],
  "correct": 1
 },
 {
  "id": "arms",
  "lesson": "arms",
  "question": {
   "fr": "Jusqu’où lave-t-on les bras ?",
   "en": "How far do we wash the arms?",
   "tr": "Kollar nereye kadar yıkanır?",
   "de": "Bis wohin werden die Arme gewaschen?",
   "ar": "إلى أين نغسل اليدين؟"
  },
  "options": [
   {
    "fr": "Aux poignets",
    "en": "To the wrists",
    "tr": "Bileklere",
    "de": "Bis zu den Handgelenken",
    "ar": "إلى الرسغين"
   },
   {
    "fr": "Aux épaules",
    "en": "To the shoulders",
    "tr": "Omuzlara",
    "de": "Bis zu den Schultern",
    "ar": "إلى الكتفين"
   },
   {
    "fr": "Coudes compris",
    "en": "Including elbows",
    "tr": "Dirsekler dahil",
    "de": "Mit Ellenbogen",
    "ar": "مع المرفقين"
   }
  ],
  "correct": 2
 },
 {
  "id": "head",
  "lesson": "head",
  "question": {
   "fr": "Que fait-on avec la tête pendant les ablutions ?",
   "en": "What do we do with the head during ablution?",
   "tr": "Abdestte başa ne yapılır?",
   "de": "Was tun wir beim Wudu am Kopf?",
   "ar": "ماذا نفعل بالرأس في الوضوء؟"
  },
  "options": [
   {
    "fr": "On la couvre",
    "en": "Cover it",
    "tr": "Örteriz",
    "de": "Bedecken",
    "ar": "نغطيه"
   },
   {
    "fr": "On passe les mains mouillées",
    "en": "Wipe with wet hands",
    "tr": "Islak elle mesh",
    "de": "Mit nassen Händen streichen",
    "ar": "نمسحه بالماء"
   },
   {
    "fr": "On saute toujours cette étape",
    "en": "Always skip it",
    "tr": "Her zaman atlarız",
    "de": "Immer auslassen",
    "ar": "نتركه دائما"
   }
  ],
  "correct": 1
 },
 {
  "id": "feet",
  "lesson": "feet",
  "question": {
   "fr": "Que faut-il inclure dans le lavage des pieds ?",
   "en": "What is included when washing feet?",
   "tr": "Ayakları yıkarken ne dahil edilir?",
   "de": "Was gehört zur Fußwaschung?",
   "ar": "ماذا يدخل في غسل القدمين؟"
  },
  "options": [
   {
    "fr": "Les chevilles",
    "en": "The ankles",
    "tr": "Ayak bilekleri",
    "de": "Die Knöchel",
    "ar": "الكعبان"
   },
   {
    "fr": "Seulement les talons",
    "en": "Only heels",
    "tr": "Sadece topuklar",
    "de": "Nur die Fersen",
    "ar": "العقبان فقط"
   },
   {
    "fr": "Seulement les orteils",
    "en": "Only toes",
    "tr": "Sadece parmaklar",
    "de": "Nur die Zehen",
    "ar": "الأصابع فقط"
   }
  ],
  "correct": 0
 },
 {
  "id": "takbir",
  "lesson": "takbir",
  "question": {
   "fr": "Par quelle formule commence la prière ?",
   "en": "Which wording opens prayer?",
   "tr": "Namaz hangi sözle başlar?",
   "de": "Mit welcher Formel beginnt das Gebet?",
   "ar": "بماذا تبدأ الصلاة؟"
  },
  "options": [
   {
    "fr": "Le salut final",
    "en": "Final greeting",
    "tr": "Son selam",
    "de": "Abschlussgruß",
    "ar": "التسليم"
   },
   {
    "fr": "Une conversation",
    "en": "A conversation",
    "tr": "Sohbet",
    "de": "Ein Gespräch",
    "ar": "حديث عادي"
   },
   {
    "fr": "Allāhu akbar",
    "en": "Allāhu akbar",
    "tr": "Allāhu akbar",
    "de": "Allāhu akbar",
    "ar": "الله أكبر"
   }
  ],
  "correct": 2
 },
 {
  "id": "recite",
  "lesson": "recite",
  "question": {
   "fr": "Quelle sourate apprend-on pour la prière ?",
   "en": "Which surah do we learn for prayer?",
   "tr": "Namaz için hangi sureyi öğreniriz?",
   "de": "Welche Sure lernen wir für das Gebet?",
   "ar": "أي سورة نتعلم للصلاة؟"
  },
  "options": [
   {
    "fr": "Al-Fatiha",
    "en": "Al-Fatiha",
    "tr": "Fâtiha",
    "de": "Al-Fatiha",
    "ar": "الفاتحة"
   },
   {
    "fr": "Un texte inventé",
    "en": "An invented text",
    "tr": "Uydurma metin",
    "de": "Erfundener Text",
    "ar": "نص مخترع"
   },
   {
    "fr": "Aucune",
    "en": "None",
    "tr": "Hiçbiri",
    "de": "Keine",
    "ar": "لا شيء"
   }
  ],
  "correct": 0
 },
 {
  "id": "ruku",
  "lesson": "ruku",
  "question": {
   "fr": "Que signifie Ruku ?",
   "en": "What is Ruku?",
   "tr": "Rükû nedir?",
   "de": "Was ist Ruku?",
   "ar": "ما الركوع؟"
  },
  "options": [
   {
    "fr": "S’asseoir",
    "en": "Sitting",
    "tr": "Oturmak",
    "de": "Sitzen",
    "ar": "الجلوس"
   },
   {
    "fr": "S’incliner",
    "en": "Bowing",
    "tr": "Eğilmek",
    "de": "Verbeugen",
    "ar": "الانحناء"
   },
   {
    "fr": "Courir",
    "en": "Running",
    "tr": "Koşmak",
    "de": "Laufen",
    "ar": "الجري"
   }
  ],
  "correct": 1
 },
 {
  "id": "sujud",
  "lesson": "sujud",
  "question": {
   "fr": "Combien de prosternations comporte une rakat ?",
   "en": "How many prostrations in one rak'ah?",
   "tr": "Bir rekâtta kaç secde vardır?",
   "de": "Wie viele Niederwerfungen pro Rakʿah?",
   "ar": "كم سجدة في الركعة؟"
  },
  "options": [
   {
    "fr": "Une",
    "en": "One",
    "tr": "Bir",
    "de": "Eine",
    "ar": "واحدة"
   },
   {
    "fr": "Trois",
    "en": "Three",
    "tr": "Üç",
    "de": "Drei",
    "ar": "ثلاث"
   },
   {
    "fr": "Deux",
    "en": "Two",
    "tr": "İki",
    "de": "Zwei",
    "ar": "اثنتان"
   }
  ],
  "correct": 2
 },
 {
  "id": "fajr",
  "lesson": "ready",
  "question": {
   "fr": "Combien de rakats obligatoires à Fajr ?",
   "en": "How many obligatory rak'ahs in Fajr?",
   "tr": "Sabah farzı kaç rekâttır?",
   "de": "Wie viele Pflichteinheiten beim Fajr?",
   "ar": "كم ركعة في فرض الفجر؟"
  },
  "options": [
   {
    "fr": "Deux",
    "en": "Two",
    "tr": "İki",
    "de": "Zwei",
    "ar": "اثنتان"
   },
   {
    "fr": "Trois",
    "en": "Three",
    "tr": "Üç",
    "de": "Drei",
    "ar": "ثلاث"
   },
   {
    "fr": "Quatre",
    "en": "Four",
    "tr": "Dört",
    "de": "Vier",
    "ar": "أربع"
   }
  ],
  "correct": 0
 },
 {
  "id": "maghrib",
  "lesson": "ready",
  "question": {
   "fr": "Combien de rakats obligatoires à Maghrib ?",
   "en": "How many obligatory rak'ahs in Maghrib?",
   "tr": "Akşam farzı kaç rekâttır?",
   "de": "Wie viele Pflichteinheiten beim Maghrib?",
   "ar": "كم ركعة في فرض المغرب؟"
  },
  "options": [
   {
    "fr": "Quatre",
    "en": "Four",
    "tr": "Dört",
    "de": "Vier",
    "ar": "أربع"
   },
   {
    "fr": "Trois",
    "en": "Three",
    "tr": "Üç",
    "de": "Drei",
    "ar": "ثلاث"
   },
   {
    "fr": "Deux",
    "en": "Two",
    "tr": "İki",
    "de": "Zwei",
    "ar": "اثنتان"
   }
  ],
  "correct": 1
 },
 {
  "id": "calm",
  "lesson": "calm",
  "question": {
   "fr": "Comment effectuer les gestes de la prière ?",
   "en": "How should we perform prayer movements?",
   "tr": "Namaz hareketleri nasıl yapılır?",
   "de": "Wie führen wir Gebetsbewegungen aus?",
   "ar": "كيف نؤدي حركات الصلاة؟"
  },
  "options": [
   {
    "fr": "Le plus vite possible",
    "en": "As fast as possible",
    "tr": "Çok hızlı",
    "de": "Möglichst schnell",
    "ar": "بسرعة شديدة"
   },
   {
    "fr": "Sans attention",
    "en": "Without attention",
    "tr": "Dikkatsizce",
    "de": "Ohne Aufmerksamkeit",
    "ar": "بلا انتباه"
   },
   {
    "fr": "Calmement",
    "en": "Calmly",
    "tr": "Sükûnetle",
    "de": "Ruhig",
    "ar": "بطمأنينة"
   }
  ],
  "correct": 2
 }
,
{
  "id": "intention",
  "lesson": "intention",
  "question": {
    "fr": "Où forme-t-on son intention de prier ?",
    "en": "Where do we form the intention to pray?",
    "tr": "Namaz niyeti nerede edilir?",
    "de": "Wo fasst man die Absicht zum Gebet?",
    "ar": "أين تكون نية الصلاة؟"
  },
  "options": [
    {
      "fr": "Dans le cœur",
      "en": "In the heart",
      "tr": "Kalpte",
      "de": "Im Herzen",
      "ar": "في القلب"
    },
    {
      "fr": "Sur un écran",
      "en": "On a screen",
      "tr": "Ekranda",
      "de": "Auf einem Bildschirm",
      "ar": "على الشاشة"
    },
    {
      "fr": "Sur un papier",
      "en": "On paper",
      "tr": "Kâğıtta",
      "de": "Auf Papier",
      "ar": "على الورق"
    }
  ],
  "correct": 0
},
{
  "id": "hands",
  "lesson": "hands",
  "question": {
    "fr": "Jusqu’où lave-t-on les mains au début des ablutions ?",
    "en": "How far do we wash the hands at the start of ablution?",
    "tr": "Abdestin başında eller nereye kadar yıkanır?",
    "de": "Bis wohin wäscht man die Hände zu Beginn der Gebetswaschung?",
    "ar": "إلى أين نغسل الكفين في بداية الوضوء؟"
  },
  "options": [
    {
      "fr": "Seulement les doigts",
      "en": "Only fingers",
      "tr": "Sadece parmaklar",
      "de": "Nur die Finger",
      "ar": "الأصابع فقط"
    },
    {
      "fr": "Jusqu’aux poignets",
      "en": "To the wrists",
      "tr": "Bileklere kadar",
      "de": "Bis zu den Handgelenken",
      "ar": "إلى الرسغين"
    },
    {
      "fr": "Seulement les ongles",
      "en": "Only nails",
      "tr": "Sadece tırnaklar",
      "de": "Nur die Nägel",
      "ar": "الأظافر فقط"
    }
  ],
  "correct": 1
},
{
  "id": "mouth",
  "lesson": "mouth",
  "question": {
    "fr": "Que fait-on après avoir rincé la bouche ?",
    "en": "What do we do after rinsing the mouth?",
    "tr": "Ağzımızı çalkaladıktan sonra ne yaparız?",
    "de": "Was tun wir nach dem Ausspülen des Mundes?",
    "ar": "ماذا نفعل بعد المضمضة؟"
  },
  "options": [
    {
      "fr": "On court",
      "en": "Run",
      "tr": "Koşarız",
      "de": "Wir laufen",
      "ar": "نجري"
    },
    {
      "fr": "On garde l’eau dans la bouche",
      "en": "Keep the water in the mouth",
      "tr": "Suyu ağızda tutarız",
      "de": "Wasser im Mund behalten",
      "ar": "نبقي الماء في الفم"
    },
    {
      "fr": "On recrache l’eau",
      "en": "Spit out the water",
      "tr": "Suyu çıkarırız",
      "de": "Wasser ausspucken",
      "ar": "نمج الماء"
    }
  ],
  "correct": 2
},
{
  "id": "nose",
  "lesson": "nose",
  "question": {
    "fr": "Comment rincer le nez pendant les ablutions ?",
    "en": "How should we rinse the nose during ablution?",
    "tr": "Abdestte burun nasıl temizlenir?",
    "de": "Wie spült man die Nase bei der Gebetswaschung?",
    "ar": "كيف نستنشق الماء في الوضوء؟"
  },
  "options": [
    {
      "fr": "Doucement, sans forcer",
      "en": "Gently, without forcing",
      "tr": "Nazikçe, zorlamadan",
      "de": "Sanft, ohne Zwang",
      "ar": "برفق دون تكلف"
    },
    {
      "fr": "Avec force",
      "en": "Forcefully",
      "tr": "Zorlayarak",
      "de": "Mit Gewalt",
      "ar": "بعنف"
    },
    {
      "fr": "En se précipitant",
      "en": "In a rush",
      "tr": "Aceleyle",
      "de": "In Eile",
      "ar": "بعجلة"
    }
  ],
  "correct": 0
},
{
  "id": "rise",
  "lesson": "rise",
  "question": {
    "fr": "Après le Ruku, que fait-on avant de se prosterner ?",
    "en": "After bowing, what do we do before prostrating?",
    "tr": "Rükûdan sonra secdeden önce ne yaparız?",
    "de": "Was tun wir nach der Verbeugung vor der Niederwerfung?",
    "ar": "ماذا نفعل بعد الركوع وقبل السجود؟"
  },
  "options": [
    {
      "fr": "On se précipite",
      "en": "Rush",
      "tr": "Acele ederiz",
      "de": "Wir eilen",
      "ar": "نتعجل"
    },
    {
      "fr": "On se redresse calmement",
      "en": "Stand upright calmly",
      "tr": "Sükûnetle doğruluruz",
      "de": "Ruhig aufrichten",
      "ar": "نعتدل قائمين بطمأنينة"
    },
    {
      "fr": "On termine la prière",
      "en": "End prayer",
      "tr": "Namazı bitiririz",
      "de": "Das Gebet beenden",
      "ar": "ننهي الصلاة"
    }
  ],
  "correct": 1
},
{
  "id": "sit",
  "lesson": "sit",
  "question": {
    "fr": "Que fait-on entre les deux prosternations ?",
    "en": "What do we do between two prostrations?",
    "tr": "İki secde arasında ne yaparız?",
    "de": "Was tun wir zwischen zwei Niederwerfungen?",
    "ar": "ماذا نفعل بين السجدتين؟"
  },
  "options": [
    {
      "fr": "On saute",
      "en": "Jump",
      "tr": "Zıplarız",
      "de": "Wir springen",
      "ar": "نقفز"
    },
    {
      "fr": "On court",
      "en": "Run",
      "tr": "Koşarız",
      "de": "Wir laufen",
      "ar": "نجري"
    },
    {
      "fr": "On s’assied calmement",
      "en": "Sit calmly",
      "tr": "Sükûnetle otururuz",
      "de": "Ruhig sitzen",
      "ar": "نجلس بطمأنينة"
    }
  ],
  "correct": 2
},
{
  "id": "salam",
  "lesson": "salam",
  "question": {
    "fr": "Comment termine-t-on habituellement la prière ?",
    "en": "How do we normally end prayer?",
    "tr": "Namaz genellikle nasıl bitirilir?",
    "de": "Wie beendet man gewöhnlich das Gebet?",
    "ar": "بماذا نختم الصلاة عادة؟"
  },
  "options": [
    {
      "fr": "Par le taslim (salutation)",
      "en": "With taslim (greeting)",
      "tr": "Selam ile",
      "de": "Mit Taslim (Gruß)",
      "ar": "بالتسليم"
    },
    {
      "fr": "En courant",
      "en": "By running",
      "tr": "Koşarak",
      "de": "Durch Laufen",
      "ar": "بالجري"
    },
    {
      "fr": "En ouvrant une autre application",
      "en": "By opening another app",
      "tr": "Başka uygulama açarak",
      "de": "Durch Öffnen einer anderen App",
      "ar": "بفتح تطبيق آخر"
    }
  ],
  "correct": 0
},
{
  "id": "ability",
  "lesson": "ability",
  "question": {
    "fr": "Si une personne ne peut pas prier debout, que peut-elle faire ?",
    "en": "If someone cannot pray standing, what can they do?",
    "tr": "Ayakta namaz kılamayan kişi ne yapabilir?",
    "de": "Was kann jemand tun, der nicht im Stehen beten kann?",
    "ar": "ماذا يفعل من لا يستطيع الصلاة قائما؟"
  },
  "options": [
    {
      "fr": "Se mettre en danger",
      "en": "Put themselves in danger",
      "tr": "Kendini tehlikeye atmak",
      "de": "Sich gefährden",
      "ar": "يعرض نفسه للخطر"
    },
    {
      "fr": "Prier assise selon ses capacités",
      "en": "Pray seated according to ability",
      "tr": "Gücüne göre oturarak kılmak",
      "de": "Nach Fähigkeit sitzend beten",
      "ar": "يصلي قاعدا حسب استطاعته"
    },
    {
      "fr": "Forcer malgré son incapacité",
      "en": "Force themselves despite inability",
      "tr": "Gücü yetmediği halde zorlamak",
      "de": "Sich trotz Unfähigkeit zwingen",
      "ar": "يتكلف ما لا يستطيع"
    }
  ],
  "correct": 1
}
]);
const schoolNames={hanafi:tr('Hanafite','Hanafi','Hanefî','Hanafitisch','الحنفي'),maliki:tr('Malikite','Maliki','Mâlikî','Malikitisch','المالكي'),shafii:tr('Chaféite','Shafi’i','Şâfiî','Schafiitisch','الشافعي'),hanbali:tr('Hanbalite','Hanbali','Hanbelî','Hanbalitisch','الحنبلي')};
const studyWords={
 schools:tr('Comprendre les quatre écoles sunnites','Understand the four Sunni schools','Dört Sünni mezhebi tanı','Die vier sunnitischen Rechtsschulen verstehen','التعرف على المذاهب السنية الأربعة'),
 schoolNote:tr('Repères introductifs, non exhaustifs, sur quelques avis de référence. Les nuances et les avis internes varient. Ne juge pas la prière d’autrui à partir de ces fiches ; demande conseil à un enseignant qualifié.','Introductory, non-exhaustive notes on selected mainstream views. Details and internal opinions vary. Do not judge others’ prayers from these cards; consult a qualified teacher.','Bazı esas görüşlere dair sınırlı giriş bilgileri. Ayrıntılar ve mezhep içi görüşler değişebilir. Başkasının namazına bu kartlarla hükmetme; ehil bir öğretmene danış.','Einführende, nicht vollständige Hinweise zu ausgewählten Lehrmeinungen. Einzelheiten und innerschulische Ansichten variieren. Beurteile fremde Gebete nicht anhand dieser Karten; frage eine Fachperson.','مدخل مختصر لبعض الأقوال المعتمدة، مع وجود تفصيل وخلاف داخل المذاهب. لا تحكم على صلاة غيرك بهذه البطاقات واستشر معلما مؤهلا.'),
 compare:tr('Comparer toutes les écoles','Compare all schools','Tüm mezhepleri karşılaştır','Alle Schulen vergleichen','مقارنة المذاهب'),
 source:tr('Source de fiqh comparé','Comparative fiqh source','Karşılaştırmalı fıkıh kaynağı','Quelle zum vergleichenden Fiqh','مصدر الفقه المقارن'),
 quiz:tr('Mes premières prières — quiz','My first prayers — quiz','İlk namazlarım — test','Meine ersten Gebete — Quiz','صلواتي الأولى — اختبار'),
 quizNote:tr('Pour apprendre en famille, à ton rythme. Pas de chronomètre, de classement ni d’évaluation de ta foi. Tes réponses restent dans cette session.','Learn with your family at your own pace. No timer, rankings or assessment of faith. Answers remain in this session.','Ailenle kendi hızında öğren. Süre, sıralama veya iman değerlendirmesi yok. Cevapların yalnız bu oturumda kalır.','Lerne mit deiner Familie im eigenen Tempo. Keine Zeitmessung, Rangliste oder Glaubensbewertung. Antworten bleiben in dieser Sitzung.','تعلم مع أسرتك على مهلك، بلا مؤقت ولا ترتيب ولا تقييم للإيمان. تبقى إجاباتك في هذه الجلسة.'),
 question:tr('Question','Question','Soru','Frage','السؤال'),
 correct:tr('Bonne réponse !','Correct!','Doğru cevap!','Richtig!','إجابة صحيحة!'),
 retry:tr('Regarde la bonne réponse et retiens-la.','Look at the correct answer and remember it.','Doğru cevaba bak ve öğren.','Schau dir die richtige Antwort an und merke sie dir.','انظر إلى الإجابة الصحيحة وتعلمها.'),
 next:tr('Question suivante','Next question','Sonraki soru','Nächste Frage','السؤال التالي'),
 finish:tr('Voir mon bilan','See my review','Sonucu gör','Übersicht ansehen','عرض النتيجة'),
 done:tr('Bravo, tu as terminé le quiz !','Well done, you completed the quiz!','Tebrikler, testi bitirdin!','Gut gemacht, du hast das Quiz beendet!','أحسنت، أكملت الاختبار!'),
 result:tr('Bonnes réponses','Correct answers','Doğru cevaplar','Richtige Antworten','الإجابات الصحيحة'),
 restart:tr('Recommencer','Try again','Tekrar dene','Noch einmal','أعد المحاولة'),
 lesson:tr('Revoir la leçon','Review the lesson','Dersi tekrar gör','Lektion wiederholen','راجع الدرس'),
 reference:tr('Lire la référence','Read the source','Kaynağı oku','Quelle lesen','اقرأ المصدر'),
 mistakes:tr('À revoir ensemble','Review together','Birlikte tekrar edelim','Gemeinsam wiederholen','لنراجع معا'),
 retryMistakes:tr('Revoir les questions manquées','Review missed questions','Yanlış soruları tekrar et','Falsche Antworten wiederholen','راجع الأسئلة التي أخطأت فيها')
};
export function prayerQuizResult(answers){
 const accepted=PRAYER_KIDS_QUIZ.filter(item=>Number.isInteger(answers?.[item.id])&&answers[item.id]>=0&&answers[item.id]<item.options.length);
 return {answered:accepted.length,correct:accepted.filter(item=>answers[item.id]===item.correct).length,total:PRAYER_KIDS_QUIZ.length};
}
export function mountPrayerStudy(doc){
 const guide=doc.getElementById('deen-prayer-learning');if(!guide||doc.getElementById('deen-prayer-schools'))return;
 const el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n};
 const lang=()=>doc.documentElement.lang.split('-')[0],loc=o=>o[lang()]||o.fr,word=k=>loc(studyWords[k]);
 const schools=el('details','deen-allah-names deen-prayer-study'),schoolTitle=el('summary'),schoolNote=el('p','note'),select=el('select'),grid=el('div','deen-school-grid');
 schools.id='deen-prayer-schools';select.id='deen-school-select';schools.append(schoolTitle,schoolNote,select,grid);guide.after(schools);let choice='all';
 function renderSchools(){schoolTitle.textContent=word('schools');schoolNote.textContent=word('schoolNote');select.setAttribute('aria-label',word('schools'));select.replaceChildren(...['all',...Object.keys(schoolNames)].map(k=>{const o=el('option');o.value=k;o.textContent=k==='all'?word('compare'):loc(schoolNames[k]);return o}));select.value=choice;grid.replaceChildren();
 for(const topic of PRAYER_SCHOOL_TOPICS){const card=el('article','deen-school-card'),title=el('h3'),link=el('a');card.dataset.schoolTopic=topic.id;title.textContent=loc(topic.title);card.append(title);for(const [k,value] of Object.entries(topic.schools)){if(choice!=='all'&&choice!==k)continue;const row=el('div','deen-school-row'),name=el('strong'),text=el('p');row.dataset.school=k;name.textContent=loc(schoolNames[k]);text.textContent=loc(value);row.append(name,text);card.append(row);}link.href=topic.source;link.target='_blank';link.rel='noopener noreferrer';link.textContent=word('source');card.append(link);grid.append(card);}}
 select.onchange=()=>{choice=select.value;renderSchools()};
 const quiz=el('details','deen-allah-names deen-prayer-study'),quizTitle=el('summary'),quizNote=el('p','note'),progress=el('p','note'),bar=el('progress'),area=el('div','deen-quiz-area'),shortcut=el('button','outline deen-lesson-shortcut');
 quiz.id='deen-prayer-kids-quiz';quiz.append(quizTitle,quizNote,progress,bar,area);schools.after(quiz);progress.setAttribute('role','status');bar.max=PRAYER_KIDS_QUIZ.length;
 let index=0,answers=Object.create(null),finished=false,questions=PRAYER_KIDS_QUIZ;
 function openLesson(id){guide.dispatchEvent(new CustomEvent('deen-review-lesson',{detail:id}))}
 function begin(list){questions=list;index=0;answers=Object.create(null);finished=false;renderQuiz()}
 function renderQuiz(){quizTitle.textContent=word('quiz');quizNote.textContent=word('quizNote');shortcut.textContent=word('quiz');const answeredItems=questions.filter(q=>Object.hasOwn(answers,q.id)),result={answered:answeredItems.length,correct:answeredItems.filter(q=>answers[q.id]===q.correct).length,total:questions.length};bar.max=result.total;bar.value=result.answered;area.replaceChildren();if(finished){delete area.dataset.quizId;progress.textContent=word('done');const p=el('h3'),restart=el('button','outline');p.textContent=word('result')+' : '+result.correct+' / '+result.total;restart.type='button';restart.id='deen-kids-restart';restart.textContent=word('restart');restart.onclick=()=>begin(PRAYER_KIDS_QUIZ);area.append(p,restart);const missed=questions.filter(q=>answers[q.id]!==q.correct);if(missed.length){const label=el('h4'),review=el('button','outline'),list=el('div','deen-kids-review');label.textContent=word('mistakes');review.type='button';review.id='deen-kids-retry-missed';review.textContent=word('retryMistakes');review.onclick=()=>begin(missed);for(const q of missed){const row=el('article','deen-kids-review-item'),question=el('p'),answer=el('p'),lesson=el('button','outline');question.textContent=loc(q.question);answer.textContent=loc(q.options[q.correct]);lesson.type='button';lesson.textContent=word('lesson');lesson.onclick=()=>openLesson(q.lesson);row.append(question,answer,lesson);list.append(row)}area.append(label,list,review)}return;}
 const item=questions[index],title=el('h3'),options=el('div','deen-kids-options'),feedback=el('div','deen-kids-feedback');progress.textContent=word('question')+' '+(index+1)+' / '+result.total;title.textContent=loc(item.question);area.dataset.quizId=item.id;area.append(title,options,feedback);feedback.setAttribute('role','status');const answered=Object.hasOwn(answers,item.id);
 item.options.forEach((value,i)=>{const b=el('button','outline');b.type='button';b.dataset.answer=String(i);b.textContent=loc(value);b.disabled=answered;if(answered){b.dataset.correct=String(i===item.correct);if(i===answers[item.id])b.setAttribute('aria-pressed','true');}b.onclick=()=>{if(Object.hasOwn(answers,item.id))return;answers[item.id]=i;renderQuiz()};options.append(b)});
 if(answered){const msg=el('p'),explain=el('p'),source=el('a'),next=el('button','outline');const lesson=PRAYER_LESSONS.find(x=>x.id===item.lesson);msg.textContent=word(answers[item.id]===item.correct?'correct':'retry')+' '+loc(item.options[item.correct]);explain.textContent=['fajr','maghrib','sujud'].includes(item.id)?loc(item.options[item.correct]):loc(lesson.body);source.href=prayerLessonSource(lesson.ref);source.target='_blank';source.rel='noopener noreferrer';source.textContent=word('reference');const reviewLesson=el('button','outline');reviewLesson.type='button';reviewLesson.className='outline deen-kids-review-lesson';reviewLesson.textContent=word('lesson');reviewLesson.onclick=()=>openLesson(item.lesson);next.type='button';next.id='deen-kids-next';next.textContent=word(index===result.total-1?'finish':'next');next.onclick=()=>{if(index===result.total-1)finished=true;else index++;renderQuiz()};feedback.append(msg,explain,reviewLesson,source,next);}
 }
 shortcut.id='deen-prayer-kids-shortcut';shortcut.type='button';shortcut.onclick=()=>{doc.querySelector('[data-tab="prayer"]')?.click();quiz.open=true;quiz.scrollIntoView({block:'start'});quizTitle.focus()};doc.getElementById('arabic')?.querySelector('#deen-prayer-learning-shortcut')?.after(shortcut);
 const translate=()=>{renderSchools();renderQuiz()};new MutationObserver(translate).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});translate();
}

if(typeof document!=='undefined'){mountDuas(document.getElementById('duas'));mountPrayerLearning(document);mountPrayerStudy(document);mountProphetStories(document);}
