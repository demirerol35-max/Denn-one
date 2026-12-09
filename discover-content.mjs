// Editorial catalogue: short original summaries, dated sources, no copied articles.
// No user data, third-party trackers, automatic embeds or inferred live status.
export const LANGS=['fr','en','tr','de','ar'];
export const SOURCES=Object.freeze({
 spa:{name:'Saudi Press Agency',host:'spa.gov.sa'},
 aloula:{name:'Aloula · Saudi Broadcasting Authority',host:'aloula.sba.sa'},
 diyanet:{name:'Diyanet',host:'www.diyanet.gov.tr'},
 quran:{name:'Quran.com',host:'quran.com'},
 sunnah:{name:'Sunnah.com',host:'sunnah.com'},
 unesco:{name:'UNESCO · UN',host:'indico.un.org'}
});
const tr=(fr,en,tr,de,ar)=>({fr,en,tr,de,ar});
export const LABELS=Object.freeze({
 heading:tr('Découvrir et s’informer','Discover and stay informed','Keşfet ve bilgilen','Entdecken und informieren','اكتشف وتابع الأخبار'),
 news:tr('Actualités','News','Haberler','Nachrichten','الأخبار'),
 live:tr('Direct des mosquées','Mosque broadcasts','Camilerden canlı yayın','Moschee-Livestreams','البث المباشر من المساجد'),
 daily:tr('Verset à méditer','Verse for reflection','Tefekkür ayeti','Vers zum Nachdenken','آية للتدبر'),
 sources:tr('Sources','Sources','Kaynaklar','Quellen','المصادر'),
 open:tr('Ouvrir la source','Open source','Kaynağı aç','Quelle öffnen','فتح المصدر'),
 watch:tr('Ouvrir le diffuseur','Open broadcaster','Yayıncıyı aç','Sender öffnen','فتح موقع البث'),
 external:tr('Lien externe ; connexion nécessaire. Diffusion selon disponibilité du fournisseur.','External link; internet required. Stream subject to broadcaster availability.','Harici bağlantı; internet gerekir. Yayın, sağlayıcının erişimine bağlıdır.','Externer Link; Internet erforderlich. Übertragung je nach Verfügbarkeit des Anbieters.','رابط خارجي؛ يتطلب الإنترنت. البث حسب توفره لدى المزود.'),
 dated:tr('Publié le','Published','Yayın tarihi','Veröffentlicht am','تاريخ النشر'),
 archive:tr('Archives — pas une actualité récente','Archive — not recent news','Arşiv — güncel haber değil','Archiv — keine aktuelle Nachricht','الأرشيف — ليس خبرًا حديثًا'),
 empty:tr('Aucune actualité récente vérifiée.','No verified recent news.','Doğrulanmış güncel haber yok.','Keine verifizierten aktuellen Nachrichten.','لا توجد أخبار حديثة موثقة.'),
 refresh:tr('Actualiser les actualités','Refresh news','Haberleri yenile','Nachrichten aktualisieren','تحديث الأخبار'),
 refreshing:tr('Actualisation…','Refreshing…','Yenileniyor…','Wird aktualisiert…','جارٍ التحديث…'),
 feedDate:tr('Catalogue éditorial du','Editorial catalogue dated','Editoryal katalog tarihi','Redaktioneller Katalog vom','تاريخ الكتالوج التحريري'),
 feedOffline:tr('Dernier catalogue disponible — actualisation indisponible.','Last available catalogue — refresh unavailable.','Son mevcut katalog — güncelleme kullanılamıyor.','Letzter verfügbarer Katalog — Aktualisierung nicht verfügbar.','آخر كتالوج متاح — التحديث غير متاح.'),
 more:tr('Voir les actualités','View news','Haberleri gör','Nachrichten ansehen','عرض الأخبار'),
 events:tr('Événements islamiques','Islamic events','İslami etkinlikler','Islamische Ereignisse','المناسبات الإسلامية'),
 next:tr('Suivant','Next','Sonraki','Weiter','التالي'),
 previous:tr('Précédent','Previous','Önceki','Zurück','السابق'),
 hadith:tr('Hadith du jour','Hadith of the day','Günün hadisi','Hadith des Tages','حديث اليوم'),
 authentic:tr('Recueil authentique (sahih)','Authentic collection (sahih)','Sahih kaynak','Authentische Sammlung (sahih)','مصدر صحيح'),
 hadithSummary:tr('Résumé du sens, consulter le texte original.','Summary of meaning; consult the original text.','Anlam özeti; asıl metne bakın.','Sinngemäße Zusammenfassung; Originaltext beachten.','خلاصة المعنى؛ راجع النص الأصلي.'),
 culture:tr('Découverte culturelle','Cultural discovery','Kültürel keşif','Kulturelle Entdeckung','اكتشاف ثقافي'),
 autoplayOn:tr('Activer le défilement','Enable rotation','Otomatik geçişi aç','Automatischen Wechsel aktivieren','تفعيل التمرير التلقائي'),
 autoplayOff:tr('Mettre en pause','Pause rotation','Otomatik geçişi duraklat','Automatischen Wechsel pausieren','إيقاف التمرير مؤقتًا'),
 reflection:tr('Piste de réflexion, pas une traduction littérale.','Reflection prompt, not a literal translation.','Tefekkür önerisi, birebir çeviri değildir.','Denkanstoß, keine wörtliche Übersetzung.','فكرة للتدبر وليست ترجمة حرفية.')
});
export const NEWS=Object.freeze([
 {id:'spa-20261208-quba',source:'spa',url:'https://www.spa.gov.sa/en/N2746299',published:'2026-12-08',eventPeriod:'2026-12-08',checked:'2026-12-09',
 title:tr('La mosquée de Quba accueille les pèlerins','Quba Mosque welcomes pilgrims','Kuba Camii umrecileri ağırlıyor','Quba-Moschee empfängt Pilger','مسجد قباء يستقبل المعتمرين'),
 summary:tr('Le 8 décembre, SPA a signalé une forte affluence de visiteurs et de pèlerins de la Omra à la mosquée de Quba, à Médine.','On December 8, SPA reported many visitors and Umrah pilgrims at Quba Mosque in Madinah.','SPA, 8 Aralık’ta Medine’deki Kuba Camii’nde çok sayıda ziyaretçi ve umreci bulunduğunu bildirdi.','Am 8. Dezember berichtete SPA über zahlreiche Besucher und Umra-Pilger in der Quba-Moschee in Medina.','أفادت وكالة الأنباء السعودية في 8 ديسمبر بتوافد أعداد كبيرة من الزوار والمعتمرين إلى مسجد قباء في المدينة المنورة.')},
 {id:'spa-20261202-mosques',source:'spa',url:'https://spa.gov.sa/en/N2741717',published:'2026-12-02',eventPeriod:'2026-Q2',checked:'2026-12-09',
 title:tr('Fréquentation des deux saintes mosquées','Visits to the Two Holy Mosques','İki kutsal camiye ziyaretler','Besuche der beiden heiligen Moscheen','زيارات الحرمين الشريفين'),
 summary:tr('Selon SPA, plus de 130,5 millions de visites de fidèles ont été comptabilisées au deuxième trimestre 2026 dans les deux mosquées.','SPA reports more than 130.5 million worshipper visits to the two mosques in the second quarter of 2026.','SPA, 2026 yılının ikinci çeyreğinde iki camiye 130,5 milyondan fazla ibadet ziyareti bildirildiğini aktarıyor.','Laut SPA wurden im zweiten Quartal 2026 mehr als 130,5 Millionen Besuche von Gläubigen in beiden Moscheen erfasst.','أفادت وكالة الأنباء السعودية بتسجيل أكثر من 130.5 مليون زيارة للمصلين في الحرمين خلال الربع الثاني من عام 2026.')},
 {id:'spa-20261129-umrah',source:'spa',url:'https://spa.gov.sa/en/w2738818',published:'2026-11-29',eventPeriod:'2026-Q2',checked:'2026-12-09',
 title:tr('Statistiques de la Omra','Umrah statistics','Umre istatistikleri','Umra-Statistik','إحصاءات العمرة'),
 summary:tr('L’agence statistique saoudienne a publié un total de 4 094 293 pèlerins de la Omra pour le deuxième trimestre 2026, rapporte SPA.','SPA reports that Saudi statistics authorities counted 4,094,293 Umrah performers in the second quarter of 2026.','SPA’ya göre Suudi istatistik kurumu 2026 yılının ikinci çeyreğinde 4.094.293 umreci kaydetti.','Laut SPA meldete die saudische Statistikbehörde 4.094.293 Umra-Pilger im zweiten Quartal 2026.','أفادت وكالة الأنباء السعودية بأن هيئة الإحصاء سجلت 4,094,293 معتمرًا في الربع الثاني من عام 2026.')}
]);
export const LIVE=Object.freeze([
 {id:'makkah',source:'aloula',url:'https://aloula.sba.sa/en/live/quran',title:tr('La Mecque','Makkah','Mekke','Mekka','مكة المكرمة'),channel:tr('Chaîne du Coran','Quran Channel','Kur’an kanalı','Korankanal','قناة القرآن الكريم')},
 {id:'madinah',source:'aloula',url:'https://aloula.sba.sa/en',title:tr('Médine','Madinah','Medine','Medina','المدينة المنورة'),channel:tr('Chaîne de la Sunna — à sélectionner chez le diffuseur','Sunnah Channel — select on broadcaster site','Sünnet kanalı — yayıncı sitesinde seç','Sunna-Kanal — beim Sender auswählen','قناة السنة النبوية — اخترها في موقع البث')}
]);
export const DAILY=Object.freeze([
 {id:'49-13',source:'quran',url:'https://quran.com/49/13',ref:'49:13',summary:tr('Méditer sur la diversité humaine et la valeur de la piété.','Reflect on human diversity and the value of piety.','İnsan çeşitliliği ve takvanın değeri üzerine düşün.','Über menschliche Vielfalt und den Wert der Gottesfurcht nachdenken.','تأمل تنوع البشر وقيمة التقوى.')},
 {id:'2-286',source:'quran',url:'https://quran.com/2/286',ref:'2:286',summary:tr('Méditer sur la responsabilité, la capacité humaine et la demande de pardon.','Reflect on responsibility, human capacity and seeking forgiveness.','Sorumluluk, insanın gücü ve bağışlanma dileği üzerine düşün.','Über Verantwortung, menschliche Möglichkeiten und die Bitte um Vergebung nachdenken.','تأمل المسؤولية والوسع وطلب المغفرة.')}
]);
export function localized(values,lang){return values[LANGS.includes(lang)?lang:'fr']}
export function safeSourceUrl(source,url){try{const u=new URL(url),s=SOURCES[source];return !!s&&u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(u.hostname===s.host||(source==='spa'&&u.hostname==='www.spa.gov.sa'))?u.href:null}catch{return null}}
export function localDay(now=new Date()){return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')}
function dayNumber(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;const n=Date.parse(s+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n/86400000:NaN}
export function newsForDay(day=localDay(),items=NEWS){const today=dayNumber(day);return items.filter(x=>safeSourceUrl(x.source,x.url)&&Number.isFinite(dayNumber(x.published))&&dayNumber(x.published)<=today&&dayNumber(x.checked)>=dayNumber(x.published)&&dayNumber(x.checked)<=today&&LANGS.every(l=>x.title?.[l]&&x.summary?.[l])).sort((a,b)=>b.published.localeCompare(a.published)).map(x=>({...x,archived:today-dayNumber(x.published)>14}))}
export function dailyForDay(day=localDay()){const n=dayNumber(day);return DAILY[Number.isFinite(n)?((n%DAILY.length)+DAILY.length)%DAILY.length:0]}

export const HADITHS=Object.freeze([
 {id:'bukhari-1',source:'sunnah',url:'https://sunnah.com/bukhari:1',ref:'Sahih al-Bukhari 1',summary:tr('La valeur des actes dépend de l’intention.','The value of deeds depends on intention.','Amellerin değeri niyete bağlıdır.','Der Wert der Taten hängt von der Absicht ab.','قيمة الأعمال مرتبطة بالنية.')},
 {id:'muslim-2699a',source:'sunnah',url:'https://sunnah.com/muslim:2699a',ref:'Sahih Muslim 2699a',summary:tr('Soulager les difficultés d’autrui est un acte de bienfaisance encouragé.','Helping others through hardship is encouraged.','Başkalarının sıkıntılarını hafifletmek teşvik edilir.','Anderen in Schwierigkeiten zu helfen, wird empfohlen.','تفريج كرب الآخرين من أعمال الخير المرغّب فيها.')}
]);
export function hadithForDay(day=localDay()){const n=dayNumber(day);return HADITHS[Number.isFinite(n)?((n%HADITHS.length)+HADITHS.length)%HADITHS.length:0]}
export const CULTURE=Object.freeze({id:'unesco-arabic-2026',source:'unesco',url:'https://indico.un.org/event/1024479/overview',date:'2026-12-18',title:tr('Journée mondiale de la langue arabe','World Arabic Language Day','Dünya Arapça Günü','Welttag der arabischen Sprache','اليوم العالمي للغة العربية'),summary:tr('L’UNESCO prévoit une célébration le 18 décembre 2026 autour de la diversité culturelle et du dialogue.','UNESCO plans a celebration on December 18, 2026, focusing on cultural diversity and dialogue.','UNESCO, 18 Aralık 2026’da kültürel çeşitlilik ve diyalog temalı bir etkinlik planlıyor.','Die UNESCO plant für den 18. Dezember 2026 eine Feier zu kultureller Vielfalt und Dialog.','تعتزم اليونسكو الاحتفال في 18 ديسمبر 2026 بالتنوع الثقافي والحوار.')});
