const L=(fr,tr,ar,en,de)=>({fr,tr,ar,en,de});
export const EVENT_NAMES={
 rajab:L('Début des trois mois · Rajab','Üç Ayların Başlangıcı · Recep','بداية الأشهر الثلاثة · رجب','Three months begin · Rajab','Beginn der drei Monate · Radschab'),
 regaip:L('Nuit des souhaits','Regaip Kandili','ليلة الرغائب','Night of Wishes','Nacht der Wünsche'),
 miraj:L('Voyage nocturne et Ascension','Miraç Kandili','الإسراء والمعراج','Night Journey and Ascension','Nachtreise und Himmelfahrt'),
 shaban:L('Début de Chaabane','Şaban Başlangıcı','بداية شعبان','Shaaban begins','Beginn des Schaaban'),
 baraat:L('Nuit de la mi-Chaabane','Berat Kandili','ليلة النصف من شعبان','Mid-Shaaban night','Nacht zur Mitte des Schaaban'),
 ramadan:L('Début du Ramadan','Ramazan Başlangıcı','بداية رمضان','Ramadan begins','Beginn des Ramadan'),
 nuzul:L('Révélation du Coran · tradition régionale','Nüzul-i Kur’an · bölgesel gelenek','نزول القرآن · تقليد إقليمي','Revelation of the Quran · regional tradition','Offenbarung des Korans · regionale Tradition'),
 lastTen:L('Les dix dernières nuits','Son on gece','العشر الأواخر','The last ten nights','Die letzten zehn Nächte'),
 fitrEve:L('Veille de l’Aïd al-Fitr','Ramazan Bayramı arifesi','ليلة عيد الفطر','Eid al-Fitr eve','Vorabend des Fastenbrechenfestes'),
 fitr:L('Aïd al-Fitr','Ramazan Bayramı','عيد الفطر','Eid al-Fitr','Fest des Fastenbrechens'),
 dhulHijjah:L('Les dix premiers jours de Dhul-Hijja','Zilhiccenin ilk on günü','العشر الأوائل من ذي الحجة','First ten days of Dhul-Hijjah','Die ersten zehn Tage des Dhul-Hiddscha'),
 arafah:L('Jour d’Arafat','Arefe Günü','يوم عرفة','Day of Arafah','Tag von Arafat'),
 adha:L('Aïd al-Adha','Kurban Bayramı','عيد الأضحى','Eid al-Adha','Opferfest'),
 tashriq:L('Jours de Tachriq','Teşrik Günleri','أيام التشريق','Days of Tashriq','Taschriq-Tage'),
 newYear:L('Nouvel an hégirien','Hicrî Yılbaşı','رأس السنة الهجرية','Islamic New Year','Islamisches Neujahr'),
 tasua:L('Tassoua · 9 Muharram','Tâsûâ · 9 Muharrem','تاسوعاء · ٩ محرم','Tasua · 9 Muharram','Tasua · 9. Muharram'),
 ashura:L('Achoura','Aşure Günü','عاشوراء','Ashura','Aschura'),
 mawlid:L('Naissance du Prophète · commémoration traditionnelle','Mevlid Kandili','المولد النبوي · ذكرى تقليدية','Birth of the Prophet · traditional commemoration','Geburt des Propheten · traditionelle Gedenknacht')
};
for(const n of [21,23,25,27,29])EVENT_NAMES['qadr'+n]=L(`${n}e nuit du Ramadan`, `Ramazanın ${n}. gecesi`, `ليلة ${new Intl.NumberFormat('ar').format(n)} من رمضان`,`${n}${n===21?'st':n===23?'rd':'th'} night of Ramadan`,`${n}. Ramadannacht`);
export const UI={
 title:L('Événements','Dinî günler','المناسبات','Events','Ereignisse'),
 next:L('À l’horizon','Yaklaşan günler','القادم','Coming soon','Demnächst'),
 settings:L('Mon calendrier et mes rappels','Takvimim ve hatırlatmalarım','تقويمي وتذكيراتي','My calendar and reminders','Mein Kalender und Erinnerungen'),
 authority:L('Calendrier de référence','Takvim kaynağı','مرجع التقويم','Calendar authority','Kalenderquelle'),
 local:L('Observation locale · estimation à confirmer','Yerel gözlem · teyit edilecek tahmin','رؤية محلية · تقدير يحتاج تأكيدًا','Local observation · estimate to confirm','Lokale Sichtung · Schätzung bestätigen'),
 tradition:L('Événements affichés','Gösterilen günler','المناسبات المعروضة','Events shown','Angezeigte Ereignisse'),
 all:L('Tous, avec leurs traditions','Tümü, gelenek bilgisiyle','الكل مع بيان التقاليد','All, with tradition labels','Alle, mit Traditionshinweisen'),
 common:L('Sans commémorations optionnelles','İsteğe bağlı anmalar olmadan','دون الاحتفالات الاختيارية','Without optional commemorations','Ohne optionale Gedenktage'),
 kandil:L('Calendrier avec les nuits commémoratives','Kandiller dâhil takvim','التقويم مع الليالي التذكارية','Calendar including commemorative nights','Kalender mit Gedenknächten'),
 adjustment:L('Décalage des dates (jours)','Tarih düzeltmesi (gün)','تعديل التواريخ (أيام)','Date adjustment (days)','Datumskorrektur (Tage)'),
 offsetNote:L('Décale ce calendrier uniquement. Les horaires de prière restent ceux de votre ville.','Yalnız bu takvimi kaydırır. Namaz vakitleri seçtiğiniz şehre aittir.','يعدّل هذا التقويم فقط. تبقى مواقيت الصلاة لمدينتك.','Shifts this calendar only. Prayer times remain those of your city.','Verschiebt nur diesen Kalender. Gebetszeiten bleiben die Ihrer Stadt.'),
 sourceNote:L('Les dates suivent la source choisie. L’observation lunaire et les traditions locales peuvent différer.','Tarihler seçilen kaynağa göredir. Hilal gözlemi ve yerel gelenekler farklı olabilir.','التواريخ حسب المرجع المختار، وقد تختلف رؤية الهلال والتقاليد المحلية.','Dates follow your selected authority. Moon sighting and local traditions may differ.','Die Daten folgen der gewählten Quelle. Mondsichtung und lokale Traditionen können abweichen.'),
 published:L('Selon le calendrier publié','Yayımlanan takvime göre','حسب التقويم المنشور','From published calendar','Nach veröffentlichtem Kalender'),
 estimated:L('Date estimée · à confirmer','Tahmini tarih · teyit edilmeli','تاريخ تقديري · يحتاج تأكيدًا','Estimated date · confirm locally','Geschätztes Datum · lokal bestätigen'),
 adjusted:L('Date ajustée par vous','Sizin düzelttiğiniz tarih','تاريخ عدّلته بنفسك','Date adjusted by you','Von Ihnen angepasstes Datum'),
 observed:L('Date locale renseignée','Girilen yerel tarih','تاريخ محلي أدخلته','Entered local date','Eingetragenes lokales Datum'),
 traditionTag:L('Selon les traditions','Geleneklere göre','بحسب التقاليد','Tradition dependent','Je nach Tradition'),
 night:L('À partir du Maghrib','Akşam vaktinden itibaren','ابتداءً من المغرب','From Maghrib','Ab Maghrib'),
 missingMaghrib:L('Horaire du Maghrib à actualiser dans Prières','Akşam vaktini Namazlar bölümünden güncelleyin','حدّث وقت المغرب في قسم الصلاة','Refresh Maghrib time in Prayers','Maghrib-Zeit unter Gebete aktualisieren'),
 today:L('Aujourd’hui','Bugün','اليوم','Today','Heute'),
 live:L('En ce moment','Şimdi','الآن','Happening now','Jetzt'),
 countdown:L('Temps restant','Kalan süre','الوقت المتبقي','Time remaining','Verbleibende Zeit'),
 units:L(['j','h','min','s'],['g','sa','dk','sn'],['ي','س','د','ث'],['d','h','min','s'],['T','Std','Min','Sek']),
 explore:L('Découvrir','Keşfet','اكتشف','Explore','Entdecken'),
 content:L('Sens et repères','Anlam ve bilgiler','معانٍ وإرشادات','Meaning and guidance','Bedeutung und Orientierung'),
 dua:L('Invocation','Dua','دعاء','Supplication','Bittgebet'),
 meaning:L('Sens de l’invocation','Duanın anlamı','معنى الدعاء','Meaning of the supplication','Bedeutung des Bittgebets'),
 sources:L('Références','Kaynaklar','المراجع','References','Quellen'),
 share:L('Partager une carte','Kart paylaş','مشاركة بطاقة','Share a card','Karte teilen'),
 saveCard:L('Enregistrer la carte','Kartı kaydet','حفظ البطاقة','Save card','Karte speichern'),
 cardNote:L('Vœux personnels · sans attribution religieuse','Kişisel dilekler · dinî alıntı değildir','تهنئة شخصية وليست نصًا دينيًا','Personal wishes · not a religious quotation','Persönliche Wünsche · kein religiöses Zitat'),
 wishes:L('Qu’Allah t’accorde paix, bonté et sérénité.','Allah sana huzur, iyilik ve gönül ferahlığı versin.','رزقك الله السلام والخير والطمأنينة.','May Allah grant you peace, goodness and serenity.','Möge Allah dir Frieden, Güte und Gelassenheit schenken.'),
 reminders:L('Activer mes rappels','Hatırlatmalarımı aç','تفعيل التذكيرات','Enable my reminders','Meine Erinnerungen aktivieren'),
 before:L('Jours avant l’événement','Etkinlikten önceki günler','الأيام قبل المناسبة','Days before the event','Tage vor dem Ereignis'),
 time:L('Heure des rappels anticipés','Ön hatırlatma saati','وقت التذكيرات المسبقة','Advance reminder time','Uhrzeit der Voraberinnerungen'),
 maghrib:L('Le soir au Maghrib','O akşam, akşam vaktinde','في المساء عند المغرب','That evening at Maghrib','Am Abend zu Maghrib'),
 save:L('Enregistrer','Kaydet','حفظ','Save','Speichern'),
 saved:L('Préférences enregistrées','Tercihler kaydedildi','تم حفظ التفضيلات','Preferences saved','Einstellungen gespeichert'),
 error:L('Enregistrement impossible. Réessayez.','Kaydedilemedi. Yeniden deneyin.','تعذّر الحفظ. حاول مجددًا.','Could not save. Try again.','Speichern fehlgeschlagen. Erneut versuchen.'),
 nativeReady:L('Rappels programmés sur Android. La montre les reçoit si le partage des notifications est activé.','Hatırlatmalar Android’de planlandı. Bildirim paylaşımı açıksa saate de gelir.','تمت جدولة التذكيرات على أندرويد، وتصل إلى الساعة عند تفعيل مشاركة الإشعارات.','Reminders scheduled on Android. Your watch receives them if notification sharing is enabled.','Erinnerungen auf Android geplant. Bei aktivierter Benachrichtigungsfreigabe erscheinen sie auch auf der Uhr.'),
 nativeDenied:L('Autorisez les notifications de Deen One dans les paramètres Android.','Android ayarlarında Deen One bildirimlerine izin verin.','اسمح بإشعارات Deen One في إعدادات أندرويد.','Allow Deen One notifications in Android settings.','Deen-One-Benachrichtigungen in den Android-Einstellungen erlauben.'),
 webNote:L('Sur le Web, les rappels locaux apparaissent pendant l’ouverture de l’application. Utilisez l’APK pour les recevoir application fermée.','Web’de yerel hatırlatmalar uygulama açıkken görünür. Kapalıyken almak için APK kullanın.','على الويب تظهر التذكيرات المحلية أثناء فتح التطبيق. استخدم APK لاستقبالها وهو مغلق.','On the web, local reminders appear while the app is open. Use the APK for reminders when closed.','Im Web erscheinen lokale Erinnerungen bei geöffneter App. Für Erinnerungen bei geschlossener App nutzen Sie die APK.'),
 exactNote:L('Android peut retarder les rappels si les alarmes exactes sont désactivées.','Kesin alarmlar kapalıysa Android hatırlatmaları geciktirebilir.','قد يؤخّر أندرويد التذكيرات إذا عُطّلت المنبهات الدقيقة.','Android may delay reminders if exact alarms are disabled.','Android kann Erinnerungen verzögern, wenn genaue Alarme deaktiviert sind.'),
 year:L('Année','Yıl','السنة','Year','Jahr'),
 upcoming:L('À venir','Yaklaşan','القادمة','Upcoming','Bevorstehend'),
 allYear:L('Toute l’année','Tüm yıl','السنة كاملة','Full year','Ganzes Jahr'),
 selectEvents:L('Choisir mes événements','Etkinliklerimi seç','اختيار المناسبات','Choose my events','Meine Ereignisse wählen'),
 reminderBody:L('Un moment pour se préparer, se recueillir et partager.','Hazırlanmak, düşünmek ve paylaşmak için bir zaman.','وقت للاستعداد والتأمل والمشاركة.','A time to prepare, reflect and share.','Zeit zur Vorbereitung, Besinnung und zum Teilen.'),
 dayBefore:L('jour(s) avant','gün önce','أيام قبل','day(s) before','Tag(e) vorher')
};
const general=L('Prenez un moment pour lire le Coran, invoquer Allah et faire le bien. Cette invocation générale n’est pas propre à cette date.','Kur’an okumaya, dua etmeye ve iyilik yapmaya vakit ayırın. Bu genel dua yalnız bu tarihe özgü değildir.','خصص وقتًا للقرآن والدعاء وفعل الخير. هذا الدعاء عام وليس خاصًا بهذه المناسبة.','Make time for Quran, supplication and good deeds. This general supplication is not specific to this date.','Nehmen Sie sich Zeit für Koran, Bittgebet und gute Taten. Dieses allgemeine Bittgebet ist nicht an dieses Datum gebunden.');
const tradition=L('Cette commémoration varie selon les communautés. Aucun rituel particulier ni mérite chiffré n’est prescrit ici.','Bu anma topluluklara göre değişir. Burada özel bir ibadet şekli veya sayısal sevap belirtilmez.','تختلف هذه الذكرى بين المجتمعات. لا يُقرَّر هنا طقس خاص أو ثواب محدد.','Observance varies between communities. No special ritual or quantified reward is prescribed here.','Die Begehung unterscheidet sich nach Gemeinschaft. Hier werden weder besondere Rituale noch bezifferte Belohnungen vorgeschrieben.');
const qadr=L('Recherchez la Nuit du Destin dans les nuits impaires des dix dernières nuits du Ramadan. La 27e nuit est souvent commémorée, mais la date exacte n’est pas certaine.','Kadir Gecesini Ramazanın son on gecesinin tek gecelerinde arayın. 27. gece yaygın olarak anılır; kesin tarih bilinmez.','التمسوا ليلة القدر في الوتر من العشر الأواخر. تُحيى ليلة ٢٧ في مجتمعات كثيرة، لكن موعدها الدقيق غير مقطوع به.','Seek the Night of Decree in the odd nights of Ramadan’s last ten nights. The 27th is widely observed, but its exact date is not certain.','Suchen Sie die Nacht der Bestimmung in den ungeraden Nächten der letzten zehn Ramadannächte. Die 27. Nacht wird oft begangen; das genaue Datum ist nicht sicher.');
export const GUIDANCE={general,tradition,qadr,
 rajab:L('Rajab ouvre la période de Rajab, Chaabane et Ramadan appelée « les trois mois » dans la tradition turque. Rajab est l’un des quatre mois sacrés.','Recep, Türk geleneğinde üç aylar denilen Recep, Şaban ve Ramazan dönemini başlatır. Recep dört haram aydan biridir.','يبدأ رجب فترة رجب وشعبان ورمضان المسماة الأشهر الثلاثة في التقليد التركي. ورجب من الأشهر الحرم الأربعة.','Rajab opens the period of Rajab, Shaaban and Ramadan known as the three months in Turkish tradition. Rajab is one of the four sacred months.','Radschab eröffnet die in der türkischen Tradition so genannten drei Monate Radschab, Schaaban und Ramadan. Radschab ist einer der vier heiligen Monate.'),
 ramadan:L('Le Ramadan est le mois du jeûne et de la révélation du Coran. Confirmez le premier jour auprès de l’autorité que vous suivez.','Ramazan oruç ve Kur’an’ın indirildiği aydır. İlk günü takip ettiğiniz yetkili kurumdan teyit edin.','رمضان شهر الصيام ونزول القرآن. تحقق من بدايته لدى الجهة التي تتبعها.','Ramadan is the month of fasting and Quranic revelation. Confirm its first day with the authority you follow.','Ramadan ist der Monat des Fastens und der Koranoffenbarung. Bestätigen Sie den ersten Tag bei Ihrer zuständigen Stelle.'),
 newYear:L('Repère du calendrier hégirien et occasion de réflexion. Aucun rite annuel particulier n’est prescrit ici.','Hicrî takvimde bir dönüm noktası ve düşünme fırsatı. Burada özel yıllık bir ibadet önerilmez.','علامة في التقويم الهجري وفرصة للتأمل. لا تُقرَّر هنا عبادة سنوية خاصة.','A marker in the Hijri calendar and an opportunity to reflect. No particular annual rite is prescribed here.','Ein Orientierungspunkt im Hidschra-Kalender und Anlass zur Besinnung. Hier wird kein besonderes jährliches Ritual vorgeschrieben.'),
 tashriq:L('Les jours de Tachriq sont des jours de nourriture, de boisson et de rappel d’Allah. Ils ne sont pas proposés comme jours de jeûne.','Teşrik günleri yeme, içme ve Allah’ı anma günleridir. Oruç günleri olarak önerilmez.','أيام التشريق أيام أكل وشرب وذكر لله، ولا تُعرض هنا كأيام صيام.','The days of Tashriq are days of eating, drinking and remembering Allah. They are not offered as fasting days.','Die Taschriq-Tage sind Tage des Essens, Trinkens und Gedenkens an Allah. Sie werden hier nicht als Fastentage vorgeschlagen.')
};
export const DUAS={
 general:{arabic:'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',reference:'Quran 2:201',url:'https://quran.com/2/201',meaning:L('Notre Seigneur, accorde-nous le bien ici-bas et dans l’au-delà, et préserve-nous du châtiment du Feu.','Rabbimiz, bize dünyada da ahirette de iyilik ver; bizi ateşin azabından koru.','طلب الخير في الدنيا والآخرة والوقاية من عذاب النار.','Our Lord, give us goodness in this life and the next, and protect us from the punishment of the Fire.','Unser Herr, schenke uns Gutes im Diesseits und Jenseits und bewahre uns vor der Strafe des Feuers.')},
 qadr:{arabic:'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',reference:'Jamiʿ at-Tirmidhi 3513',url:'https://sunnah.com/tirmidhi:3513',meaning:L('Ô Allah, Tu pardonnes et Tu aimes le pardon ; pardonne-moi.','Allah’ım, Sen affedicisin, affetmeyi seversin; beni affet.','سؤال الله العفو والمغفرة.','O Allah, You pardon and love to pardon; pardon me.','O Allah, Du vergibst und liebst die Vergebung; vergib mir.')}
};
export function words(lang){const language=['fr','tr','ar','en','de'].includes(lang)?lang:'fr';return Object.fromEntries(Object.entries(UI).map(([k,v])=>[k,v[language]]))}
export function eventContent(event,lang='fr'){
 const language=EVENT_NAMES.rajab[lang]?lang:'fr',isQadr=event.id.startsWith('qadr')||event.id==='lastTen',dua=DUAS[isQadr?'qadr':'general'];
 const refs=[{label:dua.reference,url:dua.url}];
 let body=GUIDANCE[event.id]||general;
 if(isQadr){body=qadr;refs.push({label:'Sahih al-Bukhari 2017',url:'https://sunnah.com/bukhari:2017'},{label:'Quran 97:1–5',url:'https://quran.com/97'})}
 if(event.id==='rajab')refs.push({label:'Quran 9:36',url:'https://quran.com/9/36'});
 if(event.id==='ramadan')refs.push({label:'Quran 2:185',url:'https://quran.com/2/185'});
 if(event.id==='miraj')refs.push({label:'Quran 17:1',url:'https://quran.com/17/1'});
 if(event.id==='regaip')refs.push({label:'TDV · Regaib Gecesi',url:'https://islamansiklopedisi.org.tr/regaib-gecesi'});
 if(event.id==='tashriq')refs.push({label:'Sahih Muslim 1141a',url:'https://sunnah.com/muslim:1141a'});
 return {name:EVENT_NAMES[event.id]?.[language]||event.id,body:body[language],tradition:event.tradition?tradition[language]:'',dua:{...dua,meaning:dua.meaning[language]},refs:refs.map(ref=>({...ref,label:ref.label.replace(/^Quran /,({fr:'Coran',tr:'Kur’an',ar:'القرآن',en:'Quran',de:'Koran'})[language]+' ').replace('TDV · Regaib Gecesi',({fr:'TDV · Nuit des souhaits',tr:'TDV · Regaib Gecesi',ar:'TDV · ليلة الرغائب',en:'TDV · Night of Wishes',de:'TDV · Nacht der Wünsche'})[language])}))};
}
