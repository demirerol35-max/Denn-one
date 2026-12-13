// Editorial catalogue: short original summaries, dated sources, no copied articles.
// No user data, third-party trackers, automatic embeds or inferred live status.
export const LANGS=['fr','en','tr','de','ar'];
export const SOURCES=Object.freeze({
 spa:{name:'Saudi Press Agency',host:'spa.gov.sa'},
 aloula:{name:'Aloula · Saudi Broadcasting Authority',host:'aloula.sba.sa'},
 diyanet:{name:'Diyanet',host:'www.diyanet.gov.tr'},
 quran:{name:'Quran.com',host:'quran.com'},
 sunnah:{name:'Sunnah.com',host:'sunnah.com'},
 unesco:{name:'UNESCO · UN',host:'indico.un.org'},
 heritage:{name:'UNESCO',host:'ich.unesco.org'},
 unesconews:{name:'UNESCO',host:'www.unesco.org'},
 worldheritage:{name:'UNESCO',host:'whc.unesco.org'},
 unitednations:{name:'United Nations',host:'www.un.org'}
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
 period:tr('Période concernée','Period covered','İlgili dönem','Berichtszeitraum','الفترة المعنية'),
 reviewed:tr('Source consultée le','Source reviewed on','Kaynağın incelendiği tarih','Quelle geprüft am','تاريخ مراجعة المصدر'),
 dated:tr('Publié le','Published','Yayın tarihi','Veröffentlicht am','تاريخ النشر'),
 archive:tr('Archives — pas une actualité récente','Archive — not recent news','Arşiv — güncel haber değil','Archiv — keine aktuelle Nachricht','الأرشيف — ليس خبرًا حديثًا'),
 empty:tr('Aucune actualité récente vérifiée.','No verified recent news.','Doğrulanmış güncel haber yok.','Keine verifizierten aktuellen Nachrichten.','لا توجد أخبار حديثة موثقة.'),
 refresh:tr('Actualiser les actualités','Refresh news','Haberleri yenile','Nachrichten aktualisieren','تحديث الأخبار'),
 refreshing:tr('Actualisation…','Refreshing…','Yenileniyor…','Wird aktualisiert…','جارٍ التحديث…'),
 feedDate:tr('Catalogue éditorial du','Editorial catalogue dated','Editoryal katalog tarihi','Redaktioneller Katalog vom','تاريخ الكتالوج التحريري'),
 feedOffline:tr('Dernier catalogue disponible — actualisation indisponible.','Last available catalogue — refresh unavailable.','Son mevcut katalog — güncelleme kullanılamıyor.','Letzter verfügbarer Katalog — Aktualisierung nicht verfügbar.','آخر كتالوج متاح — التحديث غير متاح.'),
 searchNews:tr('Rechercher une actualité','Search news','Haber ara','Nachrichten suchen','البحث في الأخبار'),
 filterNews:tr('Afficher','Show','Göster','Anzeigen','عرض'),
 allNews:tr('Toutes les actualités','All news','Tüm haberler','Alle Nachrichten','جميع الأخبار'),
 recentNews:tr('Récentes','Recent','Güncel','Aktuell','حديثة'),
 archivedNews:tr('Archives','Archive','Arşiv','Archiv','الأرشيف'),
 noMatches:tr('Aucun article correspondant.','No matching articles.','Eşleşen haber yok.','Keine passenden Artikel.','لا توجد مقالات مطابقة.'),
 featured:tr('À la une','Featured','Manşet','Im Fokus','أبرز الأخبار'),
 readArticle:tr('Lire dans Noor Al-Imene','Read in Noor Al-Imene','Noor Al-Imene’da oku','In Noor Al-Imene lesen','اقرأ في Noor Al-Imene'),
 closeArticle:tr('Fermer la lecture','Close article','Okumayı kapat','Artikel schließen','إغلاق المقال'),
 editorialSummary:tr('Résumé rédactionnel','Editorial summary','Editoryal özet','Redaktionelle Zusammenfassung','ملخص تحريري'),
 illustration:tr('Illustration thématique','Thematic illustration','Tematik çizim','Thematische Illustration','رسم توضيحي للموضوع'),
 more:tr('Voir les actualités','View news','Haberleri gör','Nachrichten ansehen','عرض الأخبار'),
 events:tr('Événements islamiques','Islamic events','İslami etkinlikler','Islamische Ereignisse','المناسبات الإسلامية'),
 next:tr('Suivant','Next','Sonraki','Weiter','التالي'),
 previous:tr('Précédent','Previous','Önceki','Zurück','السابق'),
 hadith:tr('Hadith du jour','Hadith of the day','Günün hadisi','Hadith des Tages','حديث اليوم'),
 authentic:tr('Recueil authentique (sahih)','Authentic collection (sahih)','Sahih kaynak','Authentische Sammlung (sahih)','مصدر صحيح'),
 hadithSummary:tr('Résumé du sens, consulter le texte original.','Summary of meaning; consult the original text.','Anlam özeti; asıl metne bakın.','Sinngemäße Zusammenfassung; Originaltext beachten.','خلاصة المعنى؛ راجع النص الأصلي.'),
 knowledge:tr('Le savais-tu ?','Did you know?','Biliyor muydun?','Wusstest du schon?','هل تعلم؟'),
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
 {id:'2-286',source:'quran',url:'https://quran.com/2/286',ref:'2:286',summary:tr('Méditer sur la responsabilité, la capacité humaine et la demande de pardon.','Reflect on responsibility, human capacity and seeking forgiveness.','Sorumluluk, insanın gücü ve bağışlanma dileği üzerine düşün.','Über Verantwortung, menschliche Möglichkeiten und die Bitte um Vergebung nachdenken.','تأمل المسؤولية والوسع وطلب المغفرة.')},
 {"id":"94-5-6","source":"quran","url":"https://quran.com/94/5-6","ref":"94:5–6","summary":{"fr":"Méditer sur l’espoir au milieu des difficultés.","en":"Reflect on hope amid hardship.","tr":"Zorluklar içinde umudu düşün.","de":"Über Hoffnung inmitten von Schwierigkeiten nachdenken.","ar":"تأمل الأمل في أوقات الشدة."}},
 {"id":"20-114","source":"quran","url":"https://quran.com/20/114","ref":"20:114","summary":{"fr":"Demander à Allah de grandir en connaissance.","en":"Ask Allah to increase your knowledge.","tr":"Allah’tan ilmini artırmasını dile.","de":"Allah um mehr Wissen bitten.","ar":"اسأل الله الزيادة في العلم."}},
 {"id":"16-90","source":"quran","url":"https://quran.com/16/90","ref":"16:90","summary":{"fr":"Réfléchir à la justice, à la bienfaisance et au soutien des proches.","en":"Reflect on justice, kindness and supporting relatives.","tr":"Adalet, iyilik ve akrabaya destek üzerine düşün.","de":"Über Gerechtigkeit, Güte und Hilfe für Angehörige nachdenken.","ar":"تأمل العدل والإحسان وصلة الأقارب."}},
 {"id":"17-23","source":"quran","url":"https://quran.com/17/23","ref":"17:23","summary":{"fr":"Méditer sur la bonté et le respect envers ses parents.","en":"Reflect on kindness and respect toward parents.","tr":"Anne babaya iyilik ve saygı üzerine düşün.","de":"Über Güte und Respekt gegenüber den Eltern nachdenken.","ar":"تأمل الإحسان إلى الوالدين واحترامهما."}},
 {"id":"39-53","source":"quran","url":"https://quran.com/39/53","ref":"39:53","summary":{"fr":"Ne pas désespérer de la miséricorde d’Allah et revenir à Lui.","en":"Reflect on not losing hope in Allah’s mercy and returning to Him.","tr":"Allah’ın rahmetinden ümit kesmemeyi ve O’na yönelmeyi düşün.","de":"Über Hoffnung auf Allahs Barmherzigkeit und die Umkehr zu Ihm nachdenken.","ar":"تأمل عدم اليأس من رحمة الله والرجوع إليه."}}
]);
export function localized(values,lang){return values[LANGS.includes(lang)?lang:'fr']}
export function safeSourceUrl(source,url){try{const u=new URL(url),s=SOURCES[source];return !!s&&u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(u.hostname===s.host||(source==='spa'&&u.hostname==='www.spa.gov.sa'))?u.href:null}catch{return null}}
export function localDay(now=new Date()){return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')}
function dayNumber(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;const n=Date.parse(s+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n/86400000:NaN}
export function newsForDay(day=localDay(),items=NEWS){const today=dayNumber(day);return items.filter(x=>safeSourceUrl(x.source,x.url)&&Number.isFinite(dayNumber(x.published))&&dayNumber(x.published)<=today&&dayNumber(x.checked)>=dayNumber(x.published)&&dayNumber(x.checked)<=today&&LANGS.every(l=>x.title?.[l]&&x.summary?.[l])).sort((a,b)=>b.published.localeCompare(a.published)).map(x=>({...x,archived:today-dayNumber(x.published)>14}))}
export function dailyForDay(day=localDay()){const n=dayNumber(day);return DAILY[Number.isFinite(n)?((n%DAILY.length)+DAILY.length)%DAILY.length:0]}

export const HADITHS=Object.freeze([
 {id:'bukhari-1',source:'sunnah',url:'https://sunnah.com/bukhari:1',ref:'Sahih al-Bukhari 1',summary:tr('La valeur des actes dépend de l’intention.','The value of deeds depends on intention.','Amellerin değeri niyete bağlıdır.','Der Wert der Taten hängt von der Absicht ab.','قيمة الأعمال مرتبطة بالنية.')},
 {id:'muslim-2699a',source:'sunnah',url:'https://sunnah.com/muslim:2699a',ref:'Sahih Muslim 2699a',summary:tr('Soulager les difficultés d’autrui est un acte de bienfaisance encouragé.','Helping others through hardship is encouraged.','Başkalarının sıkıntılarını hafifletmek teşvik edilir.','Anderen in Schwierigkeiten zu helfen, wird empfohlen.','تفريج كرب الآخرين من أعمال الخير المرغّب فيها.')},
 {"id":"bukhari-6464","source":"sunnah","url":"https://sunnah.com/bukhari:6464","ref":"Sahih al-Bukhari 6464","summary":{"fr":"La constance dans les bonnes actions, même modestes, est encouragée.","en":"Consistency in good deeds, even small ones, is encouraged.","tr":"Az da olsa iyi amellere devam etmek teşvik edilir.","de":"Beständigkeit bei guten Taten, auch kleinen, wird empfohlen.","ar":"المداومة على العمل الصالح ولو كان قليلا أمر محمود."}},
 {"id":"bukhari-12","source":"sunnah","url":"https://sunnah.com/bukhari:12","ref":"Sahih al-Bukhari 12","summary":{"fr":"Nourrir autrui et saluer aussi les personnes que l’on ne connaît pas.","en":"Feed others and greet people even when you do not know them.","tr":"İnsanlara yemek ikram et ve tanımadıklarına da selam ver.","de":"Anderen zu essen geben und auch Unbekannte grüßen.","ar":"إطعام الطعام وإلقاء السلام على من تعرف ومن لا تعرف."}},
 {"id":"muslim-2588","source":"sunnah","url":"https://sunnah.com/muslim:2588","ref":"Sahih Muslim 2588","summary":{"fr":"Le pardon, la générosité et l’humilité sont des vertus encouragées.","en":"Forgiveness, generosity and humility are encouraged virtues.","tr":"Affetmek, cömertlik ve tevazu teşvik edilen erdemlerdir.","de":"Vergebung, Großzügigkeit und Demut werden gefördert.","ar":"العفو والصدقة والتواضع من الفضائل المرغّب فيها."}},
 {"id":"bukhari-6018","source":"sunnah","url":"https://sunnah.com/bukhari:6018","ref":"Sahih al-Bukhari 6018","summary":{"fr":"Prendre soin de ses paroles et se montrer généreux envers ses voisins et ses invités.","en":"Mind your speech and show generosity toward neighbors and guests.","tr":"Sözlerine dikkat et, komşularına ve misafirlerine ikramda bulun.","de":"Auf seine Worte achten und Nachbarn sowie Gäste großzügig behandeln.","ar":"العناية بالكلام وإكرام الجار والضيف."}},
 {"id":"muslim-2593","source":"sunnah","url":"https://sunnah.com/muslim:2593","ref":"Sahih Muslim 2593","summary":{"fr":"Privilégier la douceur plutôt que la rudesse.","en":"Choose gentleness over harshness.","tr":"Sertlik yerine yumuşak huylu olmayı tercih et.","de":"Sanftmut statt Härte wählen.","ar":"اختيار الرفق بدل الشدة."}}
]);
export function hadithForDay(day=localDay()){const n=dayNumber(day);return HADITHS[Number.isFinite(n)?((n%HADITHS.length)+HADITHS.length)%HADITHS.length:0]}
export const CULTURE=Object.freeze({id:'unesco-arabic-2026',source:'unesco',url:'https://indico.un.org/event/1024479/overview',date:'2026-12-18',title:tr('Journée mondiale de la langue arabe','World Arabic Language Day','Dünya Arapça Günü','Welttag der arabischen Sprache','اليوم العالمي للغة العربية'),summary:tr('L’UNESCO prévoit une célébration le 18 décembre 2026 autour de la diversité culturelle et du dialogue.','UNESCO plans a celebration on December 18, 2026, focusing on cultural diversity and dialogue.','UNESCO, 18 Aralık 2026’da kültürel çeşitlilik ve diyalog temalı bir etkinlik planlıyor.','Die UNESCO plant für den 18. Dezember 2026 eine Feier zu kultureller Vielfalt und Dialog.','تعتزم اليونسكو الاحتفال في 18 ديسمبر 2026 بالتنوع الثقافي والحوار.')});

export const KNOWLEDGE=Object.freeze([
 {id:'baklava-heritage',source:'heritage',url:'https://ich.unesco.org/en/RL/artisanal-knowledge-and-cultural-practices-of-pakhlava-baklava-02411',title:tr('Le baklava, un savoir-faire partagé','Baklava, shared craftsmanship','Baklava, ortak bir ustalık','Baklava, gemeinsames Handwerk','البقلاوة، حرفة مشتركة'),summary:tr('En 2026, l’UNESCO a inscrit les pratiques et savoir-faire du pakhlava/baklava présentés par la Turquie et l’Azerbaïdjan au patrimoine culturel immatériel.','In 2026, UNESCO listed the pakhlava/baklava practices and skills nominated by Türkiye and Azerbaijan as intangible cultural heritage.','UNESCO, Türkiye ve Azerbaycan’ın sunduğu pakhlava/baklava bilgi ve uygulamalarını 2026’da somut olmayan kültürel miras listesine aldı.','2026 nahm die UNESCO die von der Türkei und Aserbaidschan vorgeschlagenen Pakhlava-/Baklava-Traditionen in die Liste des immateriellen Kulturerbes auf.','في عام 2026 أدرجت اليونسكو مهارات وممارسات البقلاوة التي رشحتها تركيا وأذربيجان ضمن التراث الثقافي غير المادي.')},
  {
    "id": "arabic-calligraphy",
    "source": "heritage",
    "url": "https://ich.unesco.org/en/RL/arabic-calligraphy-knowledge-skills-and-practices-01718",
    "title": {
      "fr": "La calligraphie arabe",
      "en": "Arabic calligraphy",
      "tr": "Arap hat sanatı",
      "de": "Arabische Kalligrafie",
      "ar": "الخط العربي"
    },
    "summary": {
      "fr": "La calligraphie arabe a été inscrite en 2021 au patrimoine culturel immatériel de l’humanité.",
      "en": "Arabic calligraphy entered UNESCO’s intangible cultural heritage list in 2021.",
      "tr": "Arap hat sanatı 2021 yılında UNESCO somut olmayan kültürel miras listesine alındı.",
      "de": "Arabische Kalligrafie wurde 2021 in die UNESCO-Liste des immateriellen Kulturerbes aufgenommen.",
      "ar": "أُدرج الخط العربي عام 2021 ضمن قائمة التراث الثقافي غير المادي للبشرية."
    }
  },
  {
    "id": "husn-i-hat",
    "source": "heritage",
    "url": "https://ich.unesco.org/en/decisions/16.COM/8.B.43",
    "title": {
      "fr": "Le Hüsn-i Hat en Turquie",
      "en": "Hüsn-i Hat in Türkiye",
      "tr": "Türkiye’de hüsn-i hat",
      "de": "Hüsn-i Hat in der Türkei",
      "ar": "فن حسن الخط في تركيا"
    },
    "summary": {
      "fr": "Cet art traditionnel de l’écriture a rejoint la liste du patrimoine immatériel de l’UNESCO en 2021.",
      "en": "This traditional calligraphic practice joined UNESCO’s intangible heritage list in 2021.",
      "tr": "Bu geleneksel yazı sanatı 2021 yılında UNESCO’nun somut olmayan miras listesine alındı.",
      "de": "Diese traditionelle Schriftkunst wurde 2021 in die UNESCO-Liste des immateriellen Erbes aufgenommen.",
      "ar": "أُدرج هذا الفن التقليدي للخط عام 2021 ضمن قائمة اليونسكو للتراث غير المادي."
    }
  },
  {
    "id": "fez",
    "source": "worldheritage",
    "url": "https://whc.unesco.org/en/list/170",
    "title": {
      "fr": "La médina de Fès",
      "en": "Medina of Fez",
      "tr": "Fas’ın Fes medinası",
      "de": "Medina von Fès",
      "ar": "مدينة فاس العتيقة"
    },
    "summary": {
      "fr": "Fondée au IXe siècle, Fès conserve un patrimoine urbain marqué par ses mosquées, ses médersas et ses fontaines.",
      "en": "Founded in the ninth century, Fez preserves urban heritage including mosques, madrasas and fountains.",
      "tr": "9. yüzyılda kurulan Fes, camileri, medreseleri ve çeşmeleriyle tarihi mirasını korur.",
      "de": "Das im 9. Jahrhundert gegründete Fès bewahrt sein städtisches Erbe mit Moscheen, Medresen und Brunnen.",
      "ar": "تحتفظ فاس التي تأسست في القرن التاسع بتراث عمراني يضم المساجد والمدارس والنوافير."
    }
  },
  {
    "id": "arabic-day",
    "source": "unitednations",
    "url": "https://www.un.org/en/observances/arabiclanguageday",
    "title": {
      "fr": "Pourquoi le 18 décembre ?",
      "en": "Why December 18?",
      "tr": "Neden 18 Aralık?",
      "de": "Warum der 18. Dezember?",
      "ar": "لماذا 18 ديسمبر؟"
    },
    "summary": {
      "fr": "La date commémore la décision de l’Assemblée générale de l’ONU en 1973 d’intégrer l’arabe parmi ses langues officielles et de travail.",
      "en": "The date marks the UN General Assembly’s 1973 decision to include Arabic among its official and working languages.",
      "tr": "Bu tarih, BM Genel Kurulunun 1973’te Arapçayı resmî ve çalışma dilleri arasına alma kararını anımsatır.",
      "de": "Das Datum erinnert an den Beschluss der UN-Generalversammlung von 1973, Arabisch als Amts- und Arbeitssprache aufzunehmen.",
      "ar": "يوافق هذا التاريخ قرار الجمعية العامة للأمم المتحدة عام 1973 بإدراج العربية ضمن لغاتها الرسمية ولغات العمل."
    }
  }
]);
export function knowledgeForDay(day=localDay()){const n=dayNumber(day);return KNOWLEDGE[Number.isFinite(n)?((n%KNOWLEDGE.length)+KNOWLEDGE.length)%KNOWLEDGE.length:0]}
