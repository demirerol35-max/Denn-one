import {COMMUNITY_PILOT_ENABLED,createCommunityFeedClient} from './feed-client.mjs';
import {COMMUNITY_RULES_VERSION,COMMUNITY_LIMITS,validatePostDraft,validateCommentDraft,validatePseudonym,validateReportDraft,COMMUNITY_REPORT_REASONS} from './contract.mjs';
import {parseVideoLink} from './video-link.mjs';
import {createVideoMountController} from './video-mount-controller.mjs';
import {createCommunityVideoServices} from './video-services.mjs';
export {createCommunityVideoServices};
// Separate release gate: production CSP and physical playback are not yet approved.
export const COMMUNITY_PLAYBACK_ENABLED=false;
const PLAYBACK_COPY={
 fr:['Lire la vidéo','Ce lecteur externe transmet des données de connexion à la plateforme.','Autoriser et afficher le lecteur','Fermer le lecteur','Vérification de la publication…','Lecteur affiché. Lance la vidéo si elle est disponible.','Vidéo indisponible ou autorisation expirée.','Lecture Facebook et Instagram en préparation.'],
 en:['Play video','This external player shares connection data with the platform.','Allow and show player','Close player','Checking the post…','Player displayed. Start the video if available.','Video unavailable or authorization expired.','Facebook and Instagram playback is being prepared.'],
 tr:['Videoyu oynat','Bu harici oynatıcı bağlantı verilerini platformla paylaşır.','İzin ver ve oynatıcıyı göster','Oynatıcıyı kapat','Gönderi doğrulanıyor…','Oynatıcı gösterildi. Varsa videoyu başlat.','Video kullanılamıyor veya izin süresi doldu.','Facebook ve Instagram oynatma özelliği hazırlanıyor.'],
 de:['Video abspielen','Dieser externe Player übermittelt Verbindungsdaten an die Plattform.','Zulassen und Player anzeigen','Player schließen','Beitrag wird geprüft…','Player angezeigt. Starte das Video, falls verfügbar.','Video nicht verfügbar oder Berechtigung abgelaufen.','Facebook- und Instagram-Wiedergabe wird vorbereitet.'],
 ar:['تشغيل الفيديو','يشارك المشغّل الخارجي بيانات الاتصال مع المنصة.','السماح وعرض المشغّل','إغلاق المشغّل','جارٍ التحقق من المنشور…','تم عرض المشغّل. شغّل الفيديو إذا كان متاحاً.','الفيديو غير متاح أو انتهت صلاحية الإذن.','تشغيل فيسبوك وإنستغرام قيد الإعداد.']
};
// No request, DOM change or preview data in ordinary builds.
// The same-origin authenticated resolution route must be deployed and reviewed
// before a caller can supply a real resolver. No automatic external requests.
const RESOLUTION_COPY={
 fr:['Résoudre le lien court','Cette action transmet le lien à notre serveur pour retrouver la vidéo publique.','Lien direct obtenu. Vérifie-le avant publication.','Impossible de résoudre ce lien. Réessaie ou colle le lien direct.','Limite atteinte. Réessaie plus tard.'],
 en:['Resolve short link','This sends the link to our server to find the public video.','Direct link found. Check it before publishing.','Unable to resolve this link. Retry or paste the direct link.','Limit reached. Try again later.'],
 tr:['Kısa bağlantıyı çöz','Bu işlem herkese açık videoyu bulmak için bağlantıyı sunucumuza gönderir.','Doğrudan bağlantı bulundu. Yayımlamadan önce kontrol et.','Bağlantı çözülemedi. Tekrar dene veya doğrudan bağlantıyı yapıştır.','Sınıra ulaşıldı. Daha sonra tekrar dene.'],
 de:['Kurzlink auflösen','Dabei wird der Link an unseren Server gesendet, um das öffentliche Video zu finden.','Direkter Link gefunden. Prüfe ihn vor der Veröffentlichung.','Link konnte nicht aufgelöst werden. Erneut versuchen oder direkten Link einfügen.','Limit erreicht. Später erneut versuchen.'],
 ar:['حل الرابط المختصر','يرسل هذا الإجراء الرابط إلى خادمنا للعثور على الفيديو العام.','تم العثور على الرابط المباشر. تحقّق منه قبل النشر.','تعذر حل الرابط. حاول مجدداً أو ألصق الرابط المباشر.','تم بلوغ الحد. حاول لاحقاً.']
};
const VIDEO_COPY={
 fr:['Lien vidéo facultatif','YouTube, TikTok, Facebook ou Instagram : utilise un lien public direct.','Lien vidéo invalide ou non pris en charge.','Ce lien court doit être remplacé par le lien direct de la vidéo.','Vidéo à vérifier avant publication','Vidéos à vérifier','Ouvrir la vidéo sur la plateforme externe','L’ouverture transmet des données de connexion à la plateforme.','J’ai visionné la vidéo et vérifié le contenu correspondant à cette révision.','Le lien est joint à la publication ; aucune lecture automatique.'],
 en:['Optional video link','YouTube, TikTok, Facebook or Instagram: use a direct public link.','Invalid or unsupported video link.','Replace this short link with the direct video link.','Video requires review before publication','Videos to review','Open video on external platform','Opening the video shares connection data with the platform.','I watched the video and reviewed the content for this revision.','The link is attached to the post; no automatic playback.'],
 tr:['İsteğe bağlı video bağlantısı','YouTube, TikTok, Facebook veya Instagram: doğrudan herkese açık bağlantı kullan.','Geçersiz veya desteklenmeyen video bağlantısı.','Bu kısa bağlantıyı doğrudan video bağlantısıyla değiştir.','Yayımdan önce video incelenmelidir','İncelenecek videolar','Videoyu harici platformda aç','Videoyu açmak bağlantı verilerini platformla paylaşır.','Videoyu izledim ve bu sürümün içeriğini inceledim.','Bağlantı gönderiye eklenir; otomatik oynatma yok.'],
 de:['Optionaler Videolink','YouTube, TikTok, Facebook oder Instagram: nutze einen direkten öffentlichen Link.','Ungültiger oder nicht unterstützter Videolink.','Ersetze diesen Kurzlink durch den direkten Videolink.','Video muss vor Veröffentlichung geprüft werden','Videos prüfen','Video auf externer Plattform öffnen','Beim Öffnen werden Verbindungsdaten an die Plattform übertragen.','Ich habe das Video angesehen und den Inhalt dieser Revision geprüft.','Der Link wird angehängt; keine automatische Wiedergabe.'],
 ar:['رابط فيديو اختياري','يوتيوب أو تيك توك أو فيسبوك أو إنستغرام: استخدم رابطاً عاماً مباشراً.','رابط فيديو غير صالح أو غير مدعوم.','استبدل الرابط المختصر بالرابط المباشر للفيديو.','يجب مراجعة الفيديو قبل النشر','فيديوهات للمراجعة','فتح الفيديو على المنصة الخارجية','يؤدي فتح الفيديو إلى مشاركة بيانات الاتصال مع المنصة.','شاهدت الفيديو وراجعت محتوى هذه النسخة.','يُرفق الرابط بالمنشور دون تشغيل تلقائي.']
};
const COPY={
 fr:['Actualiser le fil','Publications des membres','Connecte-toi au compte pour accéder au pilote.','Accès réservé aux membres autorisés ayant accepté les règles.','Aucune publication approuvée.','Impossible de charger le fil. Réessaie.','Voir plus','J’aime','Commentaires','Aucun commentaire approuvé.','Vidéo externe : lecture non encore activée.','Rappels','Questions','Entraide','Demandes de duas','Chargement…'],
 en:['Refresh feed','Member posts','Sign in to access the pilot.','Access is limited to authorized members who accepted the rules.','No approved posts.','Could not load the feed. Try again.','Load more','Like','Comments','No approved comments.','External video: playback not enabled yet.','Reminders','Questions','Mutual aid','Dua requests','Loading…'],
 tr:['Akışı yenile','Üye gönderileri','Pilot için hesabına giriş yap.','Yalnızca kuralları kabul eden yetkili üyeler erişebilir.','Onaylı gönderi yok.','Akış yüklenemedi. Tekrar dene.','Daha fazla','Beğen','Yorumlar','Onaylı yorum yok.','Harici video: oynatma henüz etkin değil.','Hatırlatmalar','Sorular','Yardımlaşma','Dua istekleri','Yükleniyor…'],
 de:['Feed aktualisieren','Beiträge der Mitglieder','Für den Pilotversuch anmelden.','Zugang nur für berechtigte Mitglieder mit akzeptierten Regeln.','Keine freigegebenen Beiträge.','Feed konnte nicht geladen werden. Erneut versuchen.','Mehr laden','Gefällt mir','Kommentare','Keine freigegebenen Kommentare.','Externes Video: Wiedergabe noch nicht aktiviert.','Erinnerungen','Fragen','Gegenseitige Hilfe','Bittgebete','Wird geladen…'],
 ar:['تحديث المنشورات','منشورات الأعضاء','سجّل الدخول للوصول إلى النسخة التجريبية.','الوصول للأعضاء المصرح لهم الذين قبلوا القواعد فقط.','لا توجد منشورات معتمدة.','تعذر تحميل المنشورات. حاول مجدداً.','المزيد','إعجاب','التعليقات','لا توجد تعليقات معتمدة.','فيديو خارجي: التشغيل غير مفعّل بعد.','تذكير','أسئلة','تعاون','طلبات الدعاء','جارٍ التحميل…']
};
const categories=['reminder','question','mutual-aid','dua-request'];
// Pilot rules are versioned; legal and editorial approval remains a release gate.
const WRITE={
 fr:['Règles du pilote','Respecter les membres et les sources. Aucun harcèlement, publicité, lien non autorisé ni donnée privée. Les publications et commentaires sont soumis à modération.','J’accepte les règles','Choisir un pseudonyme','Écrire une publication','Écrire un commentaire','Catégorie','Texte','Aperçu avant envoi','Confirmer et envoyer','Modifier','Annuler','Texte invalide ou trop long.','Envoi confirmé : en attente de modération.','Pseudonyme enregistré.','Règles acceptées.','Envoi non confirmé. Vérifie son état avant de renvoyer.','Pseudonyme public','Accès refusé ou limite atteinte.'],
 en:['Pilot rules','Respect members and sources. No harassment, advertising, unauthorized links or private data. Posts and comments are moderated.','I accept the rules','Choose a pseudonym','Write a post','Write a comment','Category','Text','Preview before sending','Confirm and send','Edit','Cancel','Invalid or excessively long text.','Submission confirmed: pending moderation.','Pseudonym saved.','Rules accepted.','Submission not confirmed. Check its status before sending again.','Public pseudonym','Access denied or limit reached.'],
 tr:['Pilot kuralları','Üyelere ve kaynaklara saygı gösterin. Taciz, reklam, izinsiz bağlantı ve özel veri paylaşımı yasaktır. Gönderi ve yorumlar denetlenir.','Kuralları kabul ediyorum','Takma ad seç','Gönderi yaz','Yorum yaz','Kategori','Metin','Göndermeden önce önizle','Onayla ve gönder','Düzenle','İptal','Geçersiz veya çok uzun metin.','Gönderim onaylandı: denetim bekleniyor.','Takma ad kaydedildi.','Kurallar kabul edildi.','Gönderim doğrulanmadı. Yeniden göndermeden önce durumunu kontrol et.','Herkese açık takma ad','Erişim reddedildi veya sınır aşıldı.'],
 de:['Pilotregeln','Respektiere Mitglieder und Quellen. Keine Belästigung, Werbung, unerlaubten Links oder privaten Daten. Beiträge und Kommentare werden moderiert.','Ich akzeptiere die Regeln','Pseudonym wählen','Beitrag schreiben','Kommentar schreiben','Kategorie','Text','Vorschau vor dem Senden','Bestätigen und senden','Bearbeiten','Abbrechen','Ungültiger oder zu langer Text.','Übermittlung bestätigt: Moderation ausstehend.','Pseudonym gespeichert.','Regeln akzeptiert.','Übermittlung nicht bestätigt. Prüfe den Status vor erneutem Senden.','Öffentliches Pseudonym','Zugriff verweigert oder Limit erreicht.'],
 ar:['قواعد النسخة التجريبية','احترم الأعضاء والمصادر. يُمنع التحرش والإعلانات والروابط غير المصرح بها والبيانات الخاصة. تخضع المنشورات والتعليقات للمراجعة.','أوافق على القواعد','اختر اسماً مستعاراً','اكتب منشوراً','اكتب تعليقاً','الفئة','النص','معاينة قبل الإرسال','تأكيد وإرسال','تعديل','إلغاء','النص غير صالح أو طويل جداً.','تم تأكيد الإرسال: بانتظار المراجعة.','تم حفظ الاسم المستعار.','تم قبول القواعد.','لم يتم تأكيد الإرسال. تحقق من حالته قبل إعادة الإرسال.','الاسم المستعار العلني','رُفض الوصول أو تم تجاوز الحد.']
};
const SAFETY={
 fr:['Signaler','Bloquer ce membre','Membres bloqués','Débloquer','Confirmer le blocage','Ce membre et ses contenus seront masqués dans les deux sens.','Confirmer le déblocage','Ce membre pourra de nouveau être visible si les règles du pilote le permettent.','Motif','Précisions facultatives','Signalement enregistré.','Blocage confirmé.','Blocage levé ou déjà absent.','Aucun membre bloqué.','Membre','Harcèlement','Vie privée','Spam','Contenu dangereux','Fausse attribution','Autre','Fermer la liste','Confirmer le signalement'],
 en:['Report','Block this member','Blocked members','Unblock','Confirm block','You and this member will no longer see each other’s content.','Confirm unblock','This member may be visible again if pilot rules allow it.','Reason','Optional details','Report recorded.','Block confirmed.','Block removed or already absent.','No blocked members.','Member','Harassment','Privacy','Spam','Unsafe content','False attribution','Other','Close list','Confirm report'],
 tr:['Bildir','Bu üyeyi engelle','Engellenen üyeler','Engeli kaldır','Engellemeyi onayla','Bu üye ve içerikleri karşılıklı olarak gizlenecek.','Engeli kaldırmayı onayla','Pilot kuralları izin verirse bu üye tekrar görünür olabilir.','Neden','İsteğe bağlı ayrıntılar','Bildirim kaydedildi.','Engelleme onaylandı.','Engel kaldırıldı veya zaten yok.','Engellenen üye yok.','Üye','Taciz','Gizlilik','Spam','Tehlikeli içerik','Yanlış atıf','Diğer','Listeyi kapat','Bildirimi onayla'],
 de:['Melden','Dieses Mitglied blockieren','Blockierte Mitglieder','Blockierung aufheben','Blockierung bestätigen','Die Inhalte beider Mitglieder werden gegenseitig ausgeblendet.','Aufhebung bestätigen','Das Mitglied kann wieder sichtbar sein, sofern die Pilotregeln es erlauben.','Grund','Optionale Details','Meldung erfasst.','Blockierung bestätigt.','Blockierung aufgehoben oder bereits nicht vorhanden.','Keine blockierten Mitglieder.','Mitglied','Belästigung','Privatsphäre','Spam','Gefährliche Inhalte','Falsche Zuschreibung','Sonstiges','Liste schließen','Meldung bestätigen'],
 ar:['إبلاغ','حظر هذا العضو','الأعضاء المحظورون','إلغاء الحظر','تأكيد الحظر','سيُخفى المحتوى بين العضوين في الاتجاهين.','تأكيد إلغاء الحظر','قد يظهر العضو مجدداً إذا سمحت قواعد النسخة التجريبية.','السبب','تفاصيل اختيارية','تم تسجيل البلاغ.','تم تأكيد الحظر.','أُلغي الحظر أو لم يكن موجوداً.','لا يوجد أعضاء محظورون.','عضو','مضايقة','الخصوصية','رسائل مزعجة','محتوى خطير','نسبة خاطئة','أخرى','إغلاق القائمة','تأكيد البلاغ']
};
const OWN={
 fr:['Mes publications','Mes commentaires','En attente','Approuvé','Refusé','Retiré','Aucun contenu personnel.','Fermer le suivi','Statut de modération'],
 en:['My posts','My comments','Pending','Approved','Rejected','Removed','No personal content.','Close status view','Moderation status'],
 tr:['Gönderilerim','Yorumlarım','Beklemede','Onaylandı','Reddedildi','Kaldırıldı','Kişisel içerik yok.','Durumu kapat','Denetim durumu'],
 de:['Meine Beiträge','Meine Kommentare','Ausstehend','Genehmigt','Abgelehnt','Entfernt','Keine eigenen Inhalte.','Statusansicht schließen','Moderationsstatus'],
 ar:['منشوراتي','تعليقاتي','قيد المراجعة','معتمد','مرفوض','مزال','لا يوجد محتوى شخصي.','إغلاق المتابعة','حالة المراجعة']
};
const EDIT={
 fr:['Modifier le contenu','Retirer du fil','Le nouveau texte sera soumis à une nouvelle modération.','Retirer ce contenu du fil ? Cette action ne supprime pas définitivement les données conservées.','Confirmer le retrait','Retrait confirmé.'],
 en:['Edit content','Withdraw from feed','The new text will require another moderation review.','Withdraw this content from the feed? This does not permanently erase retained data.','Confirm withdrawal','Withdrawal confirmed.'],
 tr:['İçeriği düzenle','Akıştan kaldır','Yeni metin yeniden denetlenecek.','Bu içerik akıştan kaldırılsın mı? Saklanan veriler kalıcı olarak silinmez.','Kaldırmayı onayla','Kaldırma onaylandı.'],
 de:['Inhalt bearbeiten','Aus dem Feed zurückziehen','Der neue Text wird erneut geprüft.','Diesen Inhalt aus dem Feed zurückziehen? Gespeicherte Daten werden dadurch nicht endgültig gelöscht.','Rückzug bestätigen','Rückzug bestätigt.'],
 ar:['تعديل المحتوى','سحب من المنشورات','سيخضع النص الجديد للمراجعة مرة أخرى.','هل تريد سحب المحتوى؟ لا يؤدي ذلك إلى حذف البيانات المحفوظة نهائياً.','تأكيد السحب','تم تأكيد السحب.']
};
const MOD={
 fr:['Modération privée','Publications à vérifier','Commentaires à vérifier','Aucun contenu en attente.','Prioritaire','Vérification manuelle','Standard','Approuver','Refuser','Motif de la décision','Confirmer la décision','Décision enregistrée.','Accès de modération indisponible.','Décision non confirmée. Actualise la file avant toute nouvelle décision.','Fermer la modération','Le commentaire ne peut être approuvé tant que sa publication ne l’est pas.','Vérifier mes droits de modération'],
 en:['Private moderation','Posts to review','Comments to review','No pending content.','Priority','Manual review','Standard','Approve','Reject','Decision reason','Confirm decision','Decision recorded.','Moderation access unavailable.','Decision not confirmed. Refresh the queue before another decision.','Close moderation','A comment cannot be approved until its post is approved.','Check my moderation permissions'],
 tr:['Özel moderasyon','İncelenecek gönderiler','İncelenecek yorumlar','Bekleyen içerik yok.','Öncelikli','Manuel inceleme','Standart','Onayla','Reddet','Karar gerekçesi','Kararı onayla','Karar kaydedildi.','Moderasyon erişimi yok.','Karar doğrulanmadı. Yeni karar vermeden önce listeyi yenile.','Moderasyonu kapat','Gönderi onaylanmadan yorum onaylanamaz.','Moderasyon yetkilerimi kontrol et'],
 de:['Private Moderation','Beiträge prüfen','Kommentare prüfen','Keine ausstehenden Inhalte.','Priorität','Manuelle Prüfung','Standard','Genehmigen','Ablehnen','Begründung','Entscheidung bestätigen','Entscheidung gespeichert.','Moderationszugriff nicht verfügbar.','Entscheidung nicht bestätigt. Liste vor einer neuen Entscheidung aktualisieren.','Moderation schließen','Ein Kommentar kann erst nach Genehmigung des Beitrags genehmigt werden.','Meine Moderationsrechte prüfen'],
 ar:['الإشراف الخاص','منشورات للمراجعة','تعليقات للمراجعة','لا يوجد محتوى قيد المراجعة.','أولوية','مراجعة يدوية','عادي','اعتماد','رفض','سبب القرار','تأكيد القرار','تم تسجيل القرار.','الوصول للإشراف غير متاح.','لم يتم تأكيد القرار. حدّث القائمة قبل اتخاذ قرار جديد.','إغلاق الإشراف','لا يمكن اعتماد التعليق قبل اعتماد المنشور.','التحقق من صلاحيات الإشراف']
};
const REPORT_MOD={
 fr:['Signalements à traiter','Ouvert','En cours','Prendre en charge','Clore : résolu','Clore : sans suite','Motif du signalement','Détails du signalement','Contenu signalé','La clôture du signalement ne retire pas automatiquement le contenu et ne sanctionne pas le membre.','Signalement modifié entre-temps. Actualise la file.','Page suivante','Signalement concernant un membre'],
 en:['Reports to review','Open','In review','Start review','Close: resolved','Close: dismissed','Report reason','Report details','Reported content','Closing a report does not automatically remove content or sanction the member.','Report changed in the meantime. Refresh the queue.','Next page','Member report'],
 tr:['İncelenecek bildirimler','Açık','İncelemede','İncelemeye başla','Kapat: çözüldü','Kapat: işlem yok','Bildirim nedeni','Bildirim ayrıntıları','Bildirilen içerik','Bildirimi kapatmak içeriği otomatik olarak kaldırmaz veya üyeye yaptırım uygulamaz.','Bildirim değişti. Listeyi yenile.','Sonraki sayfa','Üye bildirimi'],
 de:['Meldungen prüfen','Offen','In Prüfung','Prüfung beginnen','Schließen: erledigt','Schließen: verworfen','Meldegrund','Meldedetails','Gemeldeter Inhalt','Das Schließen entfernt keine Inhalte und verhängt keine Sanktion automatisch.','Meldung wurde geändert. Liste aktualisieren.','Nächste Seite','Mitgliedsmeldung'],
 ar:['بلاغات للمراجعة','مفتوح','قيد المراجعة','بدء المراجعة','إغلاق: تمت المعالجة','إغلاق: دون إجراء','سبب البلاغ','تفاصيل البلاغ','المحتوى المبلّغ عنه','إغلاق البلاغ لا يزيل المحتوى تلقائياً ولا يفرض عقوبة على العضو.','تغيّر البلاغ. حدّث القائمة.','الصفحة التالية','بلاغ عن عضو']
};
const DISC={
 fr:['Émettre un avertissement','Proposer une suspension','Proposer un bannissement','Durée en heures (1 à 720)','Message de l’avertissement','Cette proposition ne sanctionne pas le membre. Un fondateur indépendant doit décider.','Avertissement enregistré.','Proposition enregistrée, en attente d’une décision.','Décisions des fondateurs','Suspension temporaire','Bannissement permanent','Confirmer la sanction','Refuser la proposition','Accès fondateur avec authentification renforcée requis.','Décision définitive : restreint uniquement l’accès à la communauté.','heures'],
 en:['Issue warning','Propose suspension','Propose ban','Duration in hours (1 to 720)','Warning message','This proposal does not sanction the member. An independent founder must decide.','Warning recorded.','Proposal recorded, awaiting a decision.','Founder decisions','Temporary suspension','Permanent ban','Confirm sanction','Reject proposal','Founder access with stronger authentication required.','Final decision: restricts community access only.','hours'],
 tr:['Uyarı ver','Askıya alma öner','Yasaklama öner','Saat cinsinden süre (1–720)','Uyarı mesajı','Bu öneri üyeye yaptırım uygulamaz. Bağımsız bir kurucu karar vermelidir.','Uyarı kaydedildi.','Öneri kaydedildi, karar bekleniyor.','Kurucu kararları','Geçici askıya alma','Kalıcı yasak','Yaptırımı onayla','Öneriyi reddet','Güçlü kimlik doğrulamasıyla kurucu erişimi gerekli.','Kesin karar: yalnızca topluluk erişimini kısıtlar.','saat'],
 de:['Verwarnung erteilen','Sperre vorschlagen','Ausschluss vorschlagen','Dauer in Stunden (1–720)','Verwarnungstext','Dieser Vorschlag sanktioniert das Mitglied nicht. Ein unabhängiger Gründer muss entscheiden.','Verwarnung gespeichert.','Vorschlag gespeichert, Entscheidung ausstehend.','Gründerentscheidungen','Vorübergehende Sperre','Dauerhafter Ausschluss','Sanktion bestätigen','Vorschlag ablehnen','Gründerzugang mit stärkerer Authentifizierung erforderlich.','Endgültige Entscheidung: beschränkt nur den Gemeinschaftszugang.','Stunden'],
 ar:['إصدار تحذير','اقتراح تعليق','اقتراح حظر','المدة بالساعات (1 إلى 720)','رسالة التحذير','هذا الاقتراح لا يفرض عقوبة. يجب أن يقرر مؤسس مستقل.','تم تسجيل التحذير.','تم تسجيل الاقتراح بانتظار القرار.','قرارات المؤسسين','تعليق مؤقت','حظر دائم','تأكيد العقوبة','رفض الاقتراح','يلزم وصول المؤسس مع مصادقة معززة.','قرار نهائي: يقيّد الوصول إلى المجتمع فقط.','ساعة']
};
const APPEAL={
 fr:['Mes avertissements et décisions','Accès communautaire restreint','Aucune restriction signalée','Bannissement','Suspension jusqu’au','Avertissements','Décisions de sanction','Mes recours','Aucune décision enregistrée.','Contester cette décision','Explique ton recours','Envoyer le recours','Recours enregistré.','Recours en attente','Sanction maintenue','Sanction annulée','Restriction correspondante levée','La décision de recours ne garantit pas la levée de toute autre restriction.','Recours à examiner','Maintenir la sanction','Annuler la sanction','Un fondateur indépendant doit traiter ce recours.','Motif initial','Fermer mes décisions','Impossible de charger les décisions.','Historique : jusqu’à 30 éléments récents par catégorie.','Accès à la communauté uniquement ; les autres rubriques restent disponibles.'],
 en:['My warnings and decisions','Community access restricted','No restriction reported','Ban','Suspended until','Warnings','Sanction decisions','My appeals','No decisions recorded.','Appeal this decision','Explain your appeal','Submit appeal','Appeal recorded.','Appeal pending','Sanction upheld','Sanction overturned','Corresponding restriction lifted','The appeal decision does not guarantee removal of any other restriction.','Appeals to review','Uphold sanction','Overturn sanction','An independent founder must review this appeal.','Original reason','Close my decisions','Unable to load decisions.','History: up to 30 recent items per category.','Community access only; other features remain available.'],
 tr:['Uyarılarım ve kararlarım','Topluluk erişimi kısıtlı','Bildirilen kısıtlama yok','Yasak','Askıya alma bitişi','Uyarılar','Yaptırım kararları','İtirazlarım','Kayıtlı karar yok.','Bu karara itiraz et','İtirazını açıkla','İtirazı gönder','İtiraz kaydedildi.','İtiraz beklemede','Yaptırım onandı','Yaptırım iptal edildi','İlgili kısıtlama kaldırıldı','İtiraz kararı diğer kısıtlamaların kaldırılmasını garanti etmez.','İncelenecek itirazlar','Yaptırımı onayla','Yaptırımı iptal et','Bu itirazı bağımsız bir kurucu incelemelidir.','İlk gerekçe','Kararlarımı kapat','Kararlar yüklenemedi.','Geçmiş: kategori başına en fazla 30 son kayıt.','Yalnızca topluluk erişimi; diğer bölümler kullanılabilir.'],
 de:['Meine Verwarnungen und Entscheidungen','Gemeinschaftszugang eingeschränkt','Keine Einschränkung gemeldet','Ausschluss','Gesperrt bis','Verwarnungen','Sanktionsentscheidungen','Meine Einsprüche','Keine Entscheidungen erfasst.','Entscheidung anfechten','Begründe deinen Einspruch','Einspruch senden','Einspruch erfasst.','Einspruch ausstehend','Sanktion bestätigt','Sanktion aufgehoben','Zugehörige Einschränkung aufgehoben','Die Einspruchsentscheidung garantiert nicht die Aufhebung anderer Einschränkungen.','Einsprüche prüfen','Sanktion bestätigen','Sanktion aufheben','Ein unabhängiger Gründer muss diesen Einspruch prüfen.','Ursprüngliche Begründung','Meine Entscheidungen schließen','Entscheidungen konnten nicht geladen werden.','Verlauf: bis zu 30 aktuelle Einträge je Kategorie.','Nur Gemeinschaftszugang; andere Funktionen bleiben verfügbar.'],
 ar:['تحذيراتي وقراراتي','الوصول إلى المجتمع مقيّد','لا توجد قيود مبلّغ عنها','حظر','معلّق حتى','التحذيرات','قرارات العقوبات','اعتراضاتي','لا توجد قرارات مسجلة.','اعترض على هذا القرار','اشرح اعتراضك','إرسال الاعتراض','تم تسجيل الاعتراض.','الاعتراض قيد المراجعة','تم تأييد العقوبة','تم إلغاء العقوبة','رُفع القيد المعني','لا يضمن قرار الاعتراض رفع أي قيد آخر.','اعتراضات للمراجعة','تأييد العقوبة','إلغاء العقوبة','يجب أن يراجع مؤسس مستقل هذا الاعتراض.','السبب الأصلي','إغلاق قراراتي','تعذر تحميل القرارات.','السجل: حتى 30 عنصراً حديثاً لكل فئة.','الوصول إلى المجتمع فقط؛ تبقى الميزات الأخرى متاحة.']
};
const ADMIN={
 fr:['Administration des modérateurs','Rechercher un pseudonyme exact','Rechercher','Modérateurs actuels','Nommer modérateur','Révoquer le rôle','Modifier les autorisations','Publications','Commentaires','Signalements','Discipline','Vérifie l’identifiant du compte avec le membre avant de modifier ses droits.','Une nomination ne donne aucune autorisation de modération par défaut.','La révocation retire toutes les autorisations.','Modification enregistrée.','Aucun résultat.','Droits de fondateur et authentification renforcée requis.','Aucune modification confirmée. Actualise avant une nouvelle décision.','Fermer l’administration','Compte éligible','Modérateur','Compte non éligible à une nomination','La discipline nécessite le droit de traiter les signalements.'],
 en:['Moderator administration','Search exact pseudonym','Search','Current moderators','Appoint moderator','Revoke role','Edit permissions','Posts','Comments','Reports','Discipline','Verify the account identifier with the member before changing permissions.','Appointment grants no moderation permissions by default.','Revocation removes all permissions.','Change recorded.','No results.','Founder rights and stronger authentication required.','No change confirmed. Refresh before a new decision.','Close administration','Eligible account','Moderator','Account not eligible for appointment','Discipline requires report permissions.'],
 tr:['Moderatör yönetimi','Tam takma ad ara','Ara','Mevcut moderatörler','Moderatör ata','Rolü kaldır','Yetkileri düzenle','Gönderiler','Yorumlar','Bildirimler','Disiplin','Yetkileri değiştirmeden önce hesap kimliğini üyeyle doğrula.','Atama varsayılan olarak denetim yetkisi vermez.','Rol kaldırıldığında tüm yetkiler kaldırılır.','Değişiklik kaydedildi.','Sonuç yok.','Kurucu yetkisi ve güçlü kimlik doğrulama gerekli.','Değişiklik doğrulanmadı. Yeni karardan önce yenile.','Yönetimi kapat','Uygun hesap','Moderatör','Hesap atamaya uygun değil','Disiplin için bildirim yetkisi gerekir.'],
 de:['Moderatorenverwaltung','Exaktes Pseudonym suchen','Suchen','Aktuelle Moderatoren','Moderator ernennen','Rolle entziehen','Berechtigungen ändern','Beiträge','Kommentare','Meldungen','Disziplin','Kontokennung vor einer Rechteänderung mit dem Mitglied abgleichen.','Eine Ernennung vergibt standardmäßig keine Moderationsrechte.','Ein Rollenentzug entfernt alle Berechtigungen.','Änderung gespeichert.','Keine Ergebnisse.','Gründerrechte und stärkere Authentifizierung erforderlich.','Keine Änderung bestätigt. Vor neuer Entscheidung aktualisieren.','Verwaltung schließen','Berechtigtes Konto','Moderator','Konto nicht für Ernennung berechtigt','Disziplin setzt Meldungsrechte voraus.'],
 ar:['إدارة المشرفين','ابحث عن اسم مستعار مطابق','بحث','المشرفون الحاليون','تعيين مشرف','إلغاء الدور','تعديل الصلاحيات','المنشورات','التعليقات','البلاغات','الإجراءات التأديبية','تحقق من معرّف الحساب مع العضو قبل تغيير الصلاحيات.','التعيين لا يمنح صلاحيات إشراف افتراضياً.','إلغاء الدور يزيل جميع الصلاحيات.','تم تسجيل التغيير.','لا توجد نتائج.','يلزم دور المؤسس والمصادقة المعززة.','لم يتم تأكيد التغيير. حدّث القائمة قبل قرار جديد.','إغلاق الإدارة','حساب مؤهل','مشرف','الحساب غير مؤهل للتعيين','تتطلب الإجراءات التأديبية صلاحية البلاغات.']
};
const ROLE_SCOPES=['posts','comments','reports','discipline'];
export function mountCommunityFeed({doc=globalThis.document,rpc,sessionKey,enabled=COMMUNITY_PILOT_ENABLED,playbackEnabled=COMMUNITY_PLAYBACK_ENABLED,resolveVideoLink,metaPlayback}={}){
 if(enabled!==true||!doc||typeof rpc!=='function'||typeof sessionKey!=='function')return null;
 const section=doc.getElementById('community'),pilot=doc.getElementById('deen-community-pilot');
 if(!section||!pilot||doc.getElementById('deen-community-feed'))return null;
 const win=doc.defaultView;
 // Only trusted application configuration may supply the isolated reader origin.
 // The release gate stays closed unless the parent CSP and server are deployed.
 const metaConfig=(()=>{
  if(playbackEnabled!==true||metaPlayback?.enabled!==true||typeof metaPlayback.prepare!=='function')return null;
  try{
   const app=new URL(doc.location.origin),reader=new URL(metaPlayback.readerOrigin);
   if(app.protocol!=='https:'||reader.protocol!=='https:'||reader.origin!==metaPlayback.readerOrigin||app.hostname===reader.hostname||reader.username||reader.password)return null;
   return Object.freeze({prepare:metaPlayback.prepare,readerOrigin:reader.origin,appOrigin:app.origin});
  }catch{return null;}
 })();
 const playbackSupported=provider=>['youtube','tiktok'].includes(provider)||!!metaConfig&&['facebook','instagram'].includes(provider);
 const providerName=provider=>({youtube:'YouTube',tiktok:'TikTok',facebook:'Facebook',instagram:'Instagram'})[provider];
 const api=createCommunityFeedClient({enabled:true,rpc,sessionKey,online:()=>win.navigator.onLine!==false});
 const make=(tag,value,cls)=>{const n=doc.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n;};
 const root=make('div',undefined,'card');root.id='deen-community-feed';
 const heading=make('h3'),status=make('p'),editor=make('div'),list=make('div'),refresh=make('button'),more=make('button');editor.id='deen-community-editor';
 status.setAttribute('role','status');refresh.type=more.type='button';refresh.className=more.className='outline';
 root.append(heading,refresh,status,editor,list,more);section.append(root);pilot.hidden=true;
 let rows=[],next=null,controller=null,canWrite=false,eligible=false,needsRules=false,busy=false,message=null,comments=new Map(),draft=null,notice=null,safetyNotice=null,blockedRows=null,mine=null,editNotice=null,modScopes=[],modQueue=null,modNotice=null,disciplineNotice=null,personal=null,appealNotice=null,adminPage=null,adminNotice=null,adminQuery='';
 const lang=()=>doc.documentElement.lang.split('-')[0];
 const t=i=>(COPY[lang()]||COPY.fr)[i];
 const w=i=>(WRITE[lang()]||WRITE.fr)[i];
 const s=i=>(SAFETY[lang()]||SAFETY.fr)[i];
 const o=i=>(OWN[lang()]||OWN.fr)[i];
 const e=i=>(EDIT[lang()]||EDIT.fr)[i];
 const m=i=>(MOD[lang()]||MOD.fr)[i];
 const r=i=>(REPORT_MOD[lang()]||REPORT_MOD.fr)[i];
 const g=i=>(DISC[lang()]||DISC.fr)[i];
 const h=i=>(APPEAL[lang()]||APPEAL.fr)[i];
 const a=i=>(ADMIN[lang()]||ADMIN.fr)[i];
 const v=i=>(VIDEO_COPY[lang()]||VIDEO_COPY.fr)[i];
 const q=i=>(RESOLUTION_COPY[lang()]||RESOLUTION_COPY.fr)[i];
 const p=i=>(PLAYBACK_COPY[lang()]||PLAYBACK_COPY.fr)[i];
 let playback=null;
 function stopPlayback(){
  const current=playback;playback=null;
  if(!current)return;
  win.clearInterval(current.timer);win.clearTimeout(current.expiry);current.mount?.close();current.panel.replaceChildren();
 }
 function openPlayback(post,panel){
  if(playbackEnabled!==true||busy||draft||section.hidden||doc.hidden||!sessionKey()||!playbackSupported(post.videoProvider))return;
  stopPlayback();
  const owner=sessionKey(),current={panel,mount:null,timer:null,expiry:null};playback=current;
  const isCurrent=()=>playback===current&&sessionKey()===owner&&!section.hidden&&!doc.hidden&&win.navigator.onLine!==false;
  const status=make('p',p(1),'note');status.setAttribute('role','status');
  const host=make('div');host.style.width='100%';
  const close=button(p(3),()=>stopPlayback());
  const consent=button(p(2),async()=>{
   if(!isCurrent()||current.mount)return;consent.disabled=true;
   const mount=createVideoMountController({container:host,enabled:true,documentRef:doc,
    ...(metaConfig&&['facebook','instagram'].includes(post.videoProvider)?{
     metaReaderOrigin:metaConfig.readerOrigin,appOrigin:metaConfig.appOrigin,
     prepareMeta:async args=>{
      if(!isCurrent()||args.consent!==true||args.signal?.aborted)return {ok:false,code:'render-canceled'};
      const result=await metaConfig.prepare(args);
      if(!isCurrent()||args.signal?.aborted)return {ok:false,code:'render-canceled'};
      return result;
     }
    }:{}),
    authorize:async({id,revision,signal})=>{
     if(!isCurrent())return null;
     const result=await api.authorizeVideo({id,revision,provider:post.videoProvider,consent:true,signal});
     return isCurrent()&&result.ok?result.value:null;
    },
    onChange:state=>{
     if(!isCurrent())return;
     status.textContent=p(state.phase==='checking'?4:state.phase==='mounted'?5:6);
     if(state.phase==='mounted'){
      const frame=host.querySelector('iframe');
      if(frame){frame.style.width='100%';frame.style.aspectRatio=post.videoProvider==='youtube'?'16 / 9':'9 / 16';frame.style.border='0';}
     }
     if(state.phase==='unavailable'){win.clearInterval(current.timer);win.clearTimeout(current.expiry);}
    }
   });
   current.mount=mount;mount.setPost({id:post.id,revision:post.revision,provider:post.videoProvider});
   // Bound remote playback even if a revalidation request stalls.
   current.expiry=win.setTimeout(()=>{if(playback===current)stopPlayback();},30000);
   const result=await mount.open({consent:true,online:win.navigator.onLine!==false,title:providerName(post.videoProvider)+' — '+p(0),language:lang()});
   if(!isCurrent()){if(playback===current)stopPlayback();return;}
   if(result.phase!=='mounted'){win.clearTimeout(current.expiry);return;}
   let checking=false;
   current.timer=win.setInterval(async()=>{
    if(!isCurrent()){if(playback===current)stopPlayback();return;}
    if(checking)return;checking=true;
    try{
     const state=await mount.revalidate();
     if(!isCurrent())return;
     if(state.phase==='mounted'){
      win.clearTimeout(current.expiry);current.expiry=win.setTimeout(()=>{if(playback===current)stopPlayback();},30000);
     }
    }finally{checking=false;}
   },15000);
  });
  panel.append(status,consent,close,host);
 }
 function clear(){stopPlayback();controller?.abort();controller=null;rows=[];next=null;canWrite=false;eligible=false;needsRules=false;busy=false;comments.clear();message=null;draft=null;notice=null;safetyNotice=null;blockedRows=null;mine=null;editNotice=null;modScopes=[];modQueue=null;modNotice=null;disciplineNotice=null;personal=null;appealNotice=null;adminPage=null;adminNotice=null;adminQuery='';render();}
 function button(label,action){const b=make('button',label,'outline');b.type='button';b.onclick=action;return b;}
 function render(){
  stopPlayback();renderEditor();
  heading.textContent=t(1);refresh.textContent=t(0);refresh.disabled=busy||!!draft;status.textContent=message===null?'':t(message);more.textContent=t(6);more.hidden=!next;more.disabled=busy||!!draft;
  list.replaceChildren();
  for(const post of rows){
   const card=make('article',undefined,'card');const title=make('strong',post.pseudonym);
   const meta=make('p',t(11+categories.indexOf(post.category))+' · '+new Intl.DateTimeFormat(lang(),{dateStyle:'medium',timeStyle:'short'}).format(new Date(post.createdAt)),'note');
   const body=make('p',post.body);body.style.whiteSpace='pre-wrap';body.style.overflowWrap='anywhere';body.dir='auto';
   card.append(title,meta,body);
   if(post.videoProvider){
    if(playbackEnabled===true&&playbackSupported(post.videoProvider)){
     const panel=make('div');panel.className='community-playback-panel';
     const play=button(p(0)+' · '+providerName(post.videoProvider),()=>openPlayback(post,panel));
     play.disabled=busy||!!draft;card.append(play,panel);
    }else card.append(make('p',playbackEnabled===true?p(7):t(10),'note'));
   }
   const like=button(t(7)+' · '+post.likeCount,()=>void likePost(post));
   like.disabled=busy||!canWrite||!!draft;like.setAttribute('aria-pressed',String(post.liked));
   const comment=button(t(8)+' · '+post.commentCount,()=>void showComments(post.id));
   comment.disabled=busy||!!draft;card.append(like,comment);
   if(canWrite){const write=button(w(5),()=>openDraft('comment',post.id));write.disabled=busy||!!draft;card.append(write);}
   if(canWrite)appendSafety(card,'post',post.id);
   const page=comments.get(post.id);
   if(page){
    if(!page.items.length)card.append(make('p',t(9),'note'));
    for(const entry of page.items){const p=make('p',entry.pseudonym+' : '+entry.body);p.dir='auto';p.style.whiteSpace='pre-wrap';p.style.overflowWrap='anywhere';card.append(p);if(canWrite)appendSafety(card,'comment',entry.id);}
    if(page.next){const b=button(t(6),()=>void showComments(post.id,page.next));b.disabled=busy||!!draft;card.append(b);}
   }
   list.append(card);
  }
 }
 function appendSafety(card,kind,id){
  const report=button(s(0),()=>openSafety('report',kind,id));
  const block=button(s(1),()=>openSafety('block',kind,id));
  report.disabled=block.disabled=busy||!!draft;card.append(report,block);
 }
 function openSafety(kind,targetType,target){
  if(!canWrite||busy||draft)return;
  draft={kind,targetType,target,reason:COMMUNITY_REPORT_REASONS[0],value:'',preview:kind==='report'?null:true};
  notice=null;safetyNotice=null;render();
  editor.querySelector('select,button')?.focus();
 }
 function openOwn(kind,entry,withdraw){
  if(!canWrite||busy||draft||entry.status==='removed')return;
  draft={kind,own:true,withdraw,target:entry.id,revision:entry.revision,category:entry.category,value:entry.body,preview:withdraw?true:null};
  notice=null;safetyNotice=null;editNotice=null;render();
  editor.querySelector('input,textarea,button')?.focus();
 }
 function openDraft(kind,target=null){
  if(!canWrite||busy||draft)return;
  draft={kind,target,category:'reminder',value:'',preview:null,videoInput:'',videoPreview:null,videoError:null,resolutionNotice:null};notice=null;safetyNotice=null;render();
  editor.querySelector('input,textarea')?.focus();
 }
 function checkedDraft(d){
  return d.kind==='pseudonym'?validatePseudonym(d.value):d.kind==='post'?validatePostDraft({category:d.category,body:d.value}):validateCommentDraft({body:d.value});
 }
 function renderEditor(){
  editor.replaceChildren();
  if(notice!==null){const p=make('p',w(notice),'note');p.setAttribute('role','status');editor.append(p);}
  if(editNotice!==null){const p=make('p',e(editNotice),'note');p.setAttribute('role','status');editor.append(p);}
  if(safetyNotice!==null){const p=make('p',s(safetyNotice),'note');p.setAttribute('role','status');editor.append(p);}
  // This personal channel must not depend on feed eligibility or write access.
  if(appealNotice!==null){const p=make('p',h(appealNotice),'note');p.setAttribute('role','status');editor.append(p);}
  if(draft?.kind==='personalAppeal'){renderAppealForm(draft,false);return;}
  if(sessionKey()&&!draft){
   const b=button(h(0),()=>void loadPersonal());b.disabled=busy;editor.append(b);
   if(personal)renderPersonal();
  }
  if(needsRules&&eligible){
   const rules=make('div',undefined,'card');
   rules.append(make('h4',w(0)+' · '+COMMUNITY_RULES_VERSION),make('p',w(1)));
   const accept=button(w(2),()=>void acceptRules());accept.disabled=busy;rules.append(accept);editor.append(rules);return;
  }
  if(!canWrite)return;
  if(adminNotice!==null){const p=make('p',a(adminNotice),'note');p.setAttribute('role','status');editor.append(p);}
  if(disciplineNotice!==null){const p=make('p',g(disciplineNotice),'note');p.setAttribute('role','status');editor.append(p);}
  if(modNotice!==null){const p=make('p',m(modNotice),'note');p.setAttribute('role','status');editor.append(p);}
  if(!draft){
   const pseudonym=button(w(3),()=>openDraft('pseudonym')),post=button(w(4),()=>openDraft('post'));
   const blocked=button(s(2),()=>void showBlocked());blocked.disabled=busy;
   const myPosts=button(o(0),()=>void showMine('post')),myComments=button(o(1),()=>void showMine('comment'));myPosts.disabled=myComments.disabled=busy;
   pseudonym.disabled=post.disabled=busy;editor.append(pseudonym,post,myPosts,myComments,blocked);
   const checkMod=button(m(16),()=>void checkModeration());checkMod.disabled=busy;editor.append(checkMod);
   if(modScopes.some(x=>['posts','comments','reports'].includes(x)))renderModerationPanel();
   if(adminPage&&modScopes.includes('reports')&&modScopes.includes('discipline'))renderAdmin();
   if(mine){const panel=make('div',undefined,'card');panel.append(make('h4',o(mine.kind==='post'?0:1)));if(!mine.items.length)panel.append(make('p',o(6)));for(const entry of mine.items){const item=make('div',undefined,'card'),body=make('p',entry.body),state=make('strong',o(8)+' : '+o(2+['pending','approved','rejected','removed'].indexOf(entry.status)));body.dir='auto';body.style.whiteSpace='pre-wrap';body.style.overflowWrap='anywhere';item.append(state,body);if(entry.status!=='removed'){const edit=button(e(0),()=>openOwn(mine.kind,entry,false)),withdraw=button(e(1),()=>openOwn(mine.kind,entry,true));edit.disabled=withdraw.disabled=busy;item.append(edit,withdraw);}panel.append(item);}if(mine.next){const nextPage=button(t(6),()=>void showMine(mine.kind,mine.next));nextPage.disabled=busy;panel.append(nextPage);}const closeMine=button(o(7),()=>{mine=null;render();});closeMine.disabled=busy;panel.append(closeMine);editor.append(panel);}
   if(blockedRows!==null){const panel=make('div',undefined,'card');panel.append(make('h4',s(2)));if(!blockedRows.length)panel.append(make('p',s(13)));for(const entry of blockedRows){const row=make('p',entry.pseudonym||s(14));const unblock=button(s(3),()=>openSafety('unblock',null,entry.handle));unblock.disabled=busy;row.append(unblock);panel.append(row);}const close=button(s(21),()=>{blockedRows=null;render();});close.disabled=busy;panel.append(close);editor.append(panel);}return;
  }
  const d=draft;if(d.kind==='adminRole'){renderAdminDecision(d);return;}if(d.kind==='moderate'){renderModerationDecision(d);return;}if(d.kind==='reviewReport'){renderReportDecision(d);return;}if(d.kind==='founderAppeal'){renderAppealForm(d,true);return;}if(d.kind==='discipline'||d.kind==='sanctionDecision'){renderDiscipline(d);return;}if(['report','block','unblock'].includes(d.kind)){renderSafetyDraft(d);return;}
  if(d.withdraw){const form=make('div',undefined,'card');form.append(make('h4',e(1)),make('p',e(3)));const confirm=button(e(4),()=>void submitOwn(d));confirm.disabled=busy||d.uncertain===true;const cancel=button(w(11),()=>{draft=null;notice=null;render();});cancel.disabled=busy;form.append(confirm,cancel);editor.append(form);return;}
  const form=make('div',undefined,'card');
  form.append(make('h4',d.own?e(0):w(d.kind==='post'?4:d.kind==='comment'?5:3)));if(d.own)form.append(make('p',e(2),'note'));
  if(d.preview===null){
   if(d.kind==='post'){
    const label=make('label',w(6)),select=make('select');select.id='deen-community-category';
    label.htmlFor=select.id;
    for(const category of categories){const option=make('option',t(11+categories.indexOf(category)));option.value=category;select.append(option);}
    select.value=d.category;select.disabled=busy;select.onchange=()=>{d.category=select.value;};form.append(label,select);
   }
   const label=make('label',w(d.kind==='pseudonym'?17:7)),input=make(d.kind==='pseudonym'?'input':'textarea');
   input.id='deen-community-draft';label.htmlFor=input.id;input.value=d.value;input.dir='auto';input.autocomplete='off';input.disabled=busy;
   input.maxLength=COMMUNITY_LIMITS[d.kind]*2;
   input.oninput=()=>{d.value=input.value;};form.append(label,input);
   if(d.kind==='post'&&!d.own){
    const videoLabel=make('label',v(0)),videoInput=make('input');videoInput.id='deen-community-video-link';videoLabel.htmlFor=videoInput.id;videoInput.type='url';videoInput.dir='ltr';videoInput.autocomplete='off';videoInput.maxLength=2048;videoInput.value=d.videoInput;videoInput.disabled=busy;
    videoInput.oninput=()=>{d.videoInput=videoInput.value;d.videoError=null;d.resolutionNotice=null;};form.append(videoLabel,videoInput,make('p',v(1),'note'));
    if(typeof resolveVideoLink==='function'&&d.videoError===3){
     const resolve=button(q(0),()=>void resolveDraftVideo(d));resolve.disabled=busy;
     form.append(make('p',q(1),'note'),resolve);
    }
    if(d.resolutionNotice!==null){const result=make('p',q(d.resolutionNotice),'note');result.setAttribute('role','status');form.append(result);}
    if(d.videoError!==null){const error=make('p',v(d.videoError),'note');error.setAttribute('role','alert');form.append(error);}
   }
   const preview=button(w(8),()=>{
    const result=checkedDraft(d);if(!result.ok){notice=12;render();return;}
    if(d.kind==='post'&&!d.own){
     d.videoPreview=null;d.videoError=null;
     if(d.videoInput.trim()){
      const video=parseVideoLink(d.videoInput);
      if(!video.ok){d.videoError=video.code==='video-link-needs-resolution'?3:2;render();return;}
      d.videoPreview=video.value;
     }
    }
    d.preview=result.value;notice=null;render();
   });preview.disabled=busy;form.append(preview);
  }else{
   if(d.kind==='post')form.append(make('p',t(11+categories.indexOf(d.preview.category))));
   const text=make('p',d.kind==='pseudonym'?d.preview:d.preview.body);text.id='deen-community-draft-preview';text.dir='auto';text.style.whiteSpace='pre-wrap';text.style.overflowWrap='anywhere';form.append(text);
   if(d.kind==='post'&&!d.own&&d.videoPreview){
    const link=make('p',d.videoPreview.url,'note');link.dir='ltr';link.style.overflowWrap='anywhere';form.append(make('p',v(9)),link,make('p',v(4),'note'));
   }
   const send=button(w(9),()=>void (d.own?submitOwn(d):submitDraft(d)));send.disabled=busy||d.uncertain===true;form.append(send);
   const edit=button(w(10),()=>{d.preview=null;d.uncertain=false;notice=null;render();});edit.disabled=busy||d.uncertain===true;form.append(edit);
  }
  const cancel=button(w(11),()=>{draft=null;notice=null;render();});cancel.disabled=busy;form.append(cancel);editor.append(form);
 }
 function renderSafetyDraft(d){
  const form=make('div',undefined,'card');form.append(make('h4',s(d.kind==='report'?0:d.kind==='block'?4:6)));
  if(d.kind==='report'){
   if(d.preview===null){
    const reasonLabel=make('label',s(8)),select=make('select');select.id='deen-report-reason';reasonLabel.htmlFor=select.id;
    for(const [i,reason] of COMMUNITY_REPORT_REASONS.entries()){const o=make('option',s(15+i));o.value=reason;select.append(o);}
    select.value=d.reason;select.disabled=busy;select.onchange=()=>{d.reason=select.value;};
    const detailLabel=make('label',s(9)),input=make('textarea');input.id='deen-report-detail';detailLabel.htmlFor=input.id;input.value=d.value;input.maxLength=COMMUNITY_LIMITS.report*2;input.dir='auto';input.disabled=busy;input.oninput=()=>{d.value=input.value;};
    form.append(reasonLabel,select,detailLabel,input);
    const preview=button(w(8),()=>{const result=validateReportDraft({reason:d.reason,details:d.value});if(!result.ok){notice=12;render();return;}d.preview=result.value;notice=null;render();});preview.disabled=busy;form.append(preview);
   }else{
    form.append(make('p',s(15+COMMUNITY_REPORT_REASONS.indexOf(d.preview.reason))));
    const detail=make('p',d.preview.details);detail.dir='auto';detail.style.whiteSpace='pre-wrap';form.append(detail);
    const send=button(s(22),()=>void submitSafety(d));send.disabled=busy||d.uncertain===true;form.append(send);
   }
  }else{
   form.append(make('p',s(d.kind==='block'?5:7)));
   const send=button(s(d.kind==='block'?4:6),()=>void submitSafety(d));send.disabled=busy||d.uncertain===true;form.append(send);
  }
  const cancel=button(w(11),()=>{draft=null;notice=null;render();});cancel.disabled=busy;form.append(cancel);editor.append(form);
 }
 function renderModerationPanel(){
  const panel=make('div',undefined,'card');panel.id='deen-community-moderation';panel.append(make('h4',m(0)));
  for(const [kind,scope,label] of [['post','posts',1],['comment','comments',2]])if(modScopes.includes(scope)){const b=button(m(label),()=>void loadModeration(kind));b.disabled=busy;panel.append(b);}
  if(modScopes.includes('posts')){const b=button(v(5),()=>void loadModeration('video'));b.disabled=busy;panel.append(b);}
  if(modScopes.includes('reports')){const b=button(r(0),()=>void loadReports());b.disabled=busy;panel.append(b);}
  if(modScopes.includes('discipline')&&modScopes.includes('reports')){const b=button(g(8),()=>void loadSanctions());b.disabled=busy;panel.append(b);}
  if(modScopes.includes('discipline')&&modScopes.includes('reports')){const b=button(h(18),()=>void loadFounderAppeals());b.disabled=busy;panel.append(b);}
  if(modScopes.includes('discipline')&&modScopes.includes('reports')){const b=button(a(0),()=>void loadAdmin(null));b.disabled=busy;panel.append(b);}
  if(modQueue?.kind==='appeal')renderFounderAppeals(panel);else if(modQueue?.kind==='sanction')renderSanctions(panel);else if(modQueue?.kind==='report')renderReports(panel);else if(modQueue){if(!modQueue.items.length)panel.append(make('p',m(3)));for(const entry of modQueue.items){
   const item=make('div',undefined,'card'),body=make('p',entry.body);body.dir='auto';body.style.whiteSpace='pre-wrap';body.style.overflowWrap='anywhere';
   item.append(make('strong',entry.pseudonym),make('p',m({priority:4,manual:5,standard:6}[entry.queue]),'note'),body);
   if(entry.kind==='video')item.append(make('p',entry.videoProvider,'note'),make('p',v(4),'note'));
   for(const [outcome,label] of [['approved',7],['rejected',8]]){
    const b=button(m(label),()=>{if(busy||draft)return;draft={kind:'moderate',entry,outcome,value:'',preview:null,videoReviewed:false};modNotice=null;notice=null;render();});b.disabled=busy||(outcome==='approved'&&entry.kind==='comment'&&entry.parentStatus!=='approved');item.append(b);
   }
   if(entry.kind==='comment'&&entry.parentStatus!=='approved')item.append(make('p',m(15),'note'));panel.append(item);
  }}
  const close=button(m(14),()=>{modScopes=[];modQueue=null;modNotice=null;adminPage=null;adminNotice=null;adminQuery='';render();});close.disabled=busy;panel.append(close);editor.append(panel);
 }
 function renderAdmin(){
  const panel=make('div',undefined,'card');panel.id='deen-founder-admin';panel.append(make('h4',a(0)),make('p',a(11),'note'));
  const label=make('label',a(1)),input=make('input');input.id='deen-admin-search';label.htmlFor=input.id;input.value=adminQuery;input.maxLength=128;input.autocomplete='off';input.disabled=busy;input.oninput=()=>{adminQuery=input.value;};panel.append(label,input);
  const search=button(a(2),()=>void loadAdmin(adminQuery)),current=button(a(3),()=>void loadAdmin(null));search.disabled=current.disabled=busy;panel.append(search,current);
  if(!adminPage.items.length)panel.append(make('p',a(15)));
  for(const entry of adminPage.items){
   const item=make('div',undefined,'card'),id=make('p',entry.id,'note');id.dir='ltr';id.style.overflowWrap='anywhere';
   item.append(make('strong',entry.pseudonym||s(14)),id,make('p',a(entry.moderator?20:entry.eligible?19:21)));
   if(entry.moderator)item.append(make('p',entry.scopes.map(scope=>a(7+ROLE_SCOPES.indexOf(scope))).join(' · ')||'—'));
   const actions=entry.moderator?[['revoke',5],...(entry.eligible?[['scopes',6]]:[])]:entry.eligible?[['appoint',4]]:[];
   for(const [action,label] of actions){
    const b=button(a(label),()=>{if(busy||draft)return;draft={kind:'adminRole',action,entry,scopes:[...entry.scopes],value:'',query:adminPage.query};adminNotice=null;notice=null;render();});b.disabled=busy;item.append(b);
   }panel.append(item);
  }
  if(adminPage.next){const b=button(r(11),()=>void loadAdmin(adminPage.query,adminPage.next));b.disabled=busy;panel.append(b);}
  const close=button(a(18),()=>{adminPage=null;adminNotice=null;adminQuery='';render();});close.disabled=busy;panel.append(close);editor.append(panel);
 }
 function renderAdminDecision(d){
  const form=make('div',undefined,'card');form.append(make('h4',a({appoint:4,revoke:5,scopes:6}[d.action])),make('p',d.entry.pseudonym||s(14)),make('p',d.entry.id),make('p',a(11),'note'));
  if(d.action==='appoint')form.append(make('p',a(12),'note'));
  if(d.action==='revoke')form.append(make('p',a(13),'note'));
  if(d.action==='scopes'){
   for(const [i,scope] of ROLE_SCOPES.entries()){
    const label=make('label'),check=make('input');check.type='checkbox';check.checked=d.scopes.includes(scope);check.disabled=busy||d.uncertain===true;
    check.onchange=()=>{if(check.checked)d.scopes=[...new Set([...d.scopes,scope])];else d.scopes=d.scopes.filter(x=>x!==scope);};
    label.append(check,doc.createTextNode(a(7+i)));form.append(label);
   }form.append(make('p',a(22),'note'));
  }
  const label=make('label',m(9)),input=make('textarea');input.id='deen-admin-reason';label.htmlFor=input.id;input.value=d.value;input.maxLength=1000;input.disabled=busy||d.uncertain===true;input.oninput=()=>{d.value=input.value;};form.append(label,input);
  const confirm=button(m(10),()=>void submitAdmin(d));confirm.disabled=busy||d.uncertain===true;
  const cancel=button(w(11),()=>{draft=null;notice=null;render();});cancel.disabled=busy;form.append(confirm,cancel);editor.append(form);
 }
 async function loadAdmin(query=null,cursor=null){
  if(!canWrite||draft||busy||!modScopes.includes('reports')||!modScopes.includes('discipline'))return;
  const checked=query===null?{ok:true,value:null}:validatePseudonym(query);
  if(!checked.ok){notice=12;render();return;}
  const c=begin();if(!c)return;adminPage=null;adminNotice=null;notice=null;
  try{
   const result=await api.moderatorDirectory({query:checked.value,cursor,signal:c.signal});if(!active(c))return;
   if(!result.ok){adminNotice=16;message=null;return;}
   adminQuery=checked.value||'';adminPage={...result.value,query:checked.value};message=null;
  }finally{done(c);}
 }
 async function submitAdmin(d){
  if(!canWrite||draft!==d||busy||d.uncertain||!modScopes.includes('reports')||!modScopes.includes('discipline'))return;
  if(!d.value.trim()||[...d.value.trim()].length>500||(d.action==='scopes'&&d.scopes.includes('discipline')&&!d.scopes.includes('reports'))){notice=12;render();return;}
  const c=begin();if(!c)return;const owner=sessionKey();let success=false;
  try{
   const result=await (d.action==='scopes'?api.setModeratorScopes({id:d.entry.id,scopes:d.scopes,reason:d.value,confirmed:true,signal:c.signal}):api.setModerator({id:d.entry.id,enabled:d.action==='appoint',reason:d.value,confirmed:true,signal:c.signal}));
   if(!active(c))return;
   adminPage=null;message=null;
   if(!result.ok||result.value!==true){adminNotice=result.code==='access-denied'?16:17;d.uncertain=true;if(result.code==='access-denied')draft=null;return;}
   draft=null;notice=null;success=true;
  }finally{done(c);}
  if(success&&sessionKey()===owner&&!section.hidden){await loadAdmin(d.query);if(sessionKey()===owner&&!section.hidden&&adminPage){adminNotice=14;render();}}
 }
 function renderReports(panel){
  if(!modQueue.items.length)panel.append(make('p',m(3)));
  for(const entry of modQueue.items){
   const item=make('div',undefined,'card');
   item.append(make('strong',r(6)+' : '+s(15+COMMUNITY_REPORT_REASONS.indexOf(entry.reason))),make('p',r(entry.status==='open'?1:2)),make('p',m(entry.priority===0?4:6),'note'));
   if(entry.details){const detail=make('p',r(7)+' : '+entry.details);detail.dir='auto';detail.style.whiteSpace='pre-wrap';detail.style.overflowWrap='anywhere';item.append(detail);}
   if(entry.body!==null){const body=make('p',r(8)+' : '+entry.body);body.dir='auto';body.style.whiteSpace='pre-wrap';body.style.overflowWrap='anywhere';item.append(body);}
   else item.append(make('p',r(12)));
   for(const [action,label] of [['reviewing',3],['resolved',4],['dismissed',5]]){
    if(action==='reviewing'&&entry.status!=='open')continue;
    const b=button(r(label),()=>{if(busy||draft)return;draft={kind:'reviewReport',entry,action,value:'',preview:null};modNotice=null;notice=null;render();});b.disabled=busy;item.append(b);
   }
   if(entry.status==='reviewing'&&modScopes.includes('discipline')&&modScopes.includes('reports')){
    for(const [action,label] of [['warning',0],['temporary',1],['permanent',2]]){
     const b=button(g(label),()=>{if(busy||draft)return;draft={kind:'discipline',entry,action,value:'',duration:'',preview:null};modNotice=null;notice=null;disciplineNotice=null;render();});b.disabled=busy;item.append(b);
    }
   }
   panel.append(item);
  }
  if(modQueue.next){const b=button(r(11),()=>void loadReports(modQueue.next));b.disabled=busy;panel.append(b);}
 }
 function privateText(value){const p=make('p',value);p.dir='auto';p.style.whiteSpace='pre-wrap';p.style.overflowWrap='anywhere';return p;}
 function displayDate(value){return new Intl.DateTimeFormat(lang(),{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));}
 function renderPersonal(){
  const panel=make('div',undefined,'card');panel.id='deen-personal-decisions';
  const state=personal.status;
  panel.append(make('h4',h(state.restricted?1:2)),make('p',h(26),'note'),make('p',h(25),'note'));
  if(state.banned===true)panel.append(make('p',h(3)));
  if(state.suspendedUntil)panel.append(make('p',h(4)+' '+displayDate(state.suspendedUntil)));
  panel.append(make('h4',h(5)));
  if(!personal.warnings.length)panel.append(make('p',h(8)));
  for(const entry of personal.warnings){panel.append(make('p',displayDate(entry.createdAt),'note'),privateText(entry.message));}
  panel.append(make('h4',h(6)));
  if(!personal.decisions.length)panel.append(make('p',h(8)));
  for(const entry of personal.decisions){
   const card=make('div',undefined,'card');card.append(make('strong',g(entry.kind==='temporary'?9:10)),privateText(entry.reason),make('p',displayDate(entry.createdAt),'note'));
   if(entry.effectiveUntil)card.append(make('p',displayDate(entry.effectiveUntil)));
   if(!personal.appeals.some(x=>x.proposalId===entry.id)){
    const b=button(h(9),()=>{if(busy||draft)return;draft={kind:'personalAppeal',entry,value:''};appealNotice=null;notice=null;render();});b.disabled=busy;card.append(b);
   }panel.append(card);
  }
  panel.append(make('h4',h(7)));if(!personal.appeals.length)panel.append(make('p',h(8)));
  for(const entry of personal.appeals){
   const card=make('div',undefined,'card');card.append(make('strong',h({pending:13,upheld:14,overturned:15}[entry.status])),privateText(entry.explanation));
   if(entry.reviewReason)card.append(privateText(entry.reviewReason));
   if(entry.lifted)card.append(make('p',h(16)));
   if(entry.status==='overturned')card.append(make('p',h(17),'note'));panel.append(card);
  }
  const close=button(h(23),()=>{personal=null;appealNotice=null;render();});close.disabled=busy;panel.append(close);editor.append(panel);
 }
 async function loadPersonal(){
  if(!sessionKey()||draft||busy)return;const c=begin();if(!c)return;
  personal=null;appealNotice=null;
  try{
   const [status,warnings,decisions,appeals]=await Promise.all([api.mySanctionStatus(c.signal),api.myWarnings(c.signal),api.mySanctionDecisions(c.signal),api.myAppeals(c.signal)]);
   if(!active(c))return;
   if(![status,warnings,decisions,appeals].every(x=>x.ok)){appealNotice=24;message=null;return;}
   personal={status:status.value,warnings:warnings.value,decisions:decisions.value,appeals:appeals.value};message=null;
  }finally{done(c);}
 }
 function renderFounderAppeals(panel){
  if(!modQueue.items.length)panel.append(make('p',m(3)));
  for(const entry of modQueue.items){
   const card=make('div',undefined,'card');card.append(make('strong',g(entry.kind==='temporary'?9:10)),make('p',h(22),'note'),privateText(entry.originalReason),privateText(entry.explanation));
   if(!entry.canReview)card.append(make('p',h(21),'note'));
   for(const [action,label] of [['upheld',19],['overturned',20]]){
    const b=button(h(label),()=>{if(busy||draft||!entry.canReview)return;draft={kind:'founderAppeal',entry,action,value:''};modNotice=null;notice=null;render();});b.disabled=busy||!entry.canReview;card.append(b);
   }panel.append(card);
  }
 }
 async function loadFounderAppeals(){
  if(!canWrite||draft||!modScopes.includes('reports')||!modScopes.includes('discipline'))return;const c=begin();if(!c)return;modQueue=null;
  try{
   const result=await api.pendingAppeals(c.signal);if(!active(c))return;
   if(!result.ok){disciplineNotice=13;message=null;return;}
   modQueue={kind:'appeal',items:result.value};disciplineNotice=null;modNotice=null;message=null;
  }finally{done(c);}
 }
 function renderAppealForm(d,founder){
  const form=make('div',undefined,'card');form.append(make('h4',h(founder?(d.action==='upheld'?19:20):9)),privateText(founder?d.entry.explanation:d.entry.reason));
  if(founder){form.append(make('p',h(17),'note'),privateText(d.entry.originalReason));}
  const label=make('label',founder?m(9):h(10)),input=make('textarea');input.id='deen-appeal-reason';label.htmlFor=input.id;input.value=d.value;input.maxLength=founder?2000:3000;input.disabled=busy||d.uncertain===true;input.oninput=()=>{d.value=input.value;};form.append(label,input);
  const confirm=button(founder?m(10):h(11),()=>void submitAppealDecision(d,founder));confirm.disabled=busy||d.uncertain===true;
  const cancel=button(w(11),()=>{draft=null;notice=null;modNotice=null;render();});cancel.disabled=busy;form.append(confirm,cancel);editor.append(form);
 }
 async function submitAppealDecision(d,founder){
  if(!sessionKey()||draft!==d||busy||d.uncertain||(founder&&(!canWrite||!d.entry.canReview||!modScopes.includes('reports')||!modScopes.includes('discipline'))))return;
  if(!d.value.trim()||[...d.value.trim()].length>(founder?1000:1500)){notice=12;render();return;}
  const c=begin();if(!c)return;const owner=sessionKey();let success=false;
  try{
   const result=await (founder?api.reviewAppeal({id:d.entry.id,outcome:d.action,reason:d.value,confirmed:true,signal:c.signal}):api.submitAppeal({id:d.entry.id,explanation:d.value,confirmed:true,signal:c.signal}));
   if(!active(c))return;
   if(founder)modQueue=null;else personal=null;message=null;
   if(!result.ok||(founder&&result.value!==true)){notice=16;d.uncertain=true;if(result.code==='access-denied'){draft=null;if(founder){modScopes=[];modNotice=12;}else appealNotice=24;}return;}
   draft=null;notice=null;success=true;
  }finally{done(c);}
  if(success&&sessionKey()===owner&&!section.hidden){
   if(founder){await loadFounderAppeals();if(sessionKey()===owner&&!section.hidden&&modQueue?.kind==='appeal'){modNotice=11;render();}}
   else {await loadPersonal();if(sessionKey()===owner&&!section.hidden&&personal){appealNotice=12;render();}}
  }
 }
 function renderSanctions(panel){
  if(!modQueue.items.length)panel.append(make('p',m(3)));
  for(const entry of modQueue.items){
   const item=make('div',undefined,'card'),reason=make('p',entry.reason);reason.dir='auto';reason.style.whiteSpace='pre-wrap';
   item.append(make('strong',entry.pseudonym||s(14)),make('p',g(entry.kind==='temporary'?9:10)+(entry.kind==='temporary'?' · '+entry.durationHours+' '+g(15):'')),reason);
   for(const [action,label] of [['approved',11],['rejected',12]]){
    const b=button(g(label),()=>{if(busy||draft)return;draft={kind:'sanctionDecision',entry,action,value:'',preview:null};modNotice=null;notice=null;disciplineNotice=null;render();});b.disabled=busy;item.append(b);
   }panel.append(item);
  }
 }
 function renderDiscipline(d){
  const form=make('div',undefined,'card');
  const founder=d.kind==='sanctionDecision',warning=d.action==='warning';
  form.append(make('h4',g(founder?(d.action==='approved'?11:12):({warning:0,temporary:1,permanent:2}[d.action]))));
  if(founder){form.append(make('p',d.entry.pseudonym||s(14)),make('p',g(d.entry.kind==='temporary'?9:10)+(d.entry.kind==='temporary'?' · '+d.entry.durationHours+' '+g(15):'')),make('p',d.entry.reason),make('p',g(14),'note'));}
  else if(!warning)form.append(make('p',g(5),'note'));
  if(!founder&&d.action==='temporary'){
   const label=make('label',g(3)),input=make('input');input.id='deen-sanction-duration';label.htmlFor=input.id;input.type='number';input.min='1';input.max='720';input.step='1';input.value=d.duration;input.disabled=busy||d.uncertain===true;input.oninput=()=>{d.duration=input.value;};form.append(label,input);
  }
  const label=make('label',warning?g(4):m(9)),input=make('textarea');input.id='deen-discipline-reason';label.htmlFor=input.id;input.value=d.value;input.maxLength=warning?1000:2000;input.disabled=busy||d.uncertain===true;input.oninput=()=>{d.value=input.value;};form.append(label,input);
  const confirm=button(m(10),()=>void submitDiscipline(d));confirm.disabled=busy||d.uncertain===true;
  const cancel=button(w(11),()=>{draft=null;modNotice=null;notice=null;render();});cancel.disabled=busy;form.append(confirm,cancel);editor.append(form);
 }
 async function loadSanctions(){
  if(!canWrite||draft||!modScopes.includes('reports')||!modScopes.includes('discipline'))return;
  const c=begin();if(!c)return;modQueue=null;disciplineNotice=null;
  try{
   // SQL require_founder checks the real founder role and AAL2, not this UI.
   const result=await api.pendingSanctions(c.signal);if(!active(c))return;
   if(!result.ok){disciplineNotice=13;message=null;return;}
   modQueue={kind:'sanction',items:result.value};modNotice=null;message=null;
  }finally{done(c);}
 }
 async function submitDiscipline(d){
  if(!canWrite||draft!==d||busy||d.uncertain||!modScopes.includes('reports')||!modScopes.includes('discipline'))return;
  const founder=d.kind==='sanctionDecision',warning=d.action==='warning',duration=Number(d.duration);
  if(!d.value.trim()||[...d.value.trim()].length>(warning?500:1000)||(!founder&&d.action==='temporary'&&(!Number.isInteger(duration)||duration<1||duration>720))){notice=12;render();return;}
  const c=begin();if(!c)return;const owner=sessionKey();let success=false;
  try{
   const result=await (founder?api.decideSanction({id:d.entry.id,outcome:d.action,reason:d.value,confirmed:true,signal:c.signal}):warning?api.issueWarning({reportId:d.entry.id,message:d.value,confirmed:true,signal:c.signal}):api.proposeSanction({reportId:d.entry.id,kind:d.action,durationHours:d.action==='temporary'?duration:null,reason:d.value,confirmed:true,signal:c.signal}));
   if(!active(c))return;
   modQueue=null;message=null;
   if(!result.ok||(founder&&result.value!==true)){modNotice=13;d.uncertain=true;if(result.code==='access-denied'){draft=null;modScopes=[];modNotice=12;}return;}
   draft=null;notice=null;modNotice=founder?11:null;disciplineNotice=founder?null:warning?6:7;success=true;
  }finally{done(c);}
  if(success&&sessionKey()===owner&&!section.hidden){
   if(founder)await loadSanctions();else await loadReports();
   if(sessionKey()===owner&&!section.hidden&&modScopes.includes('reports')&&modScopes.includes('discipline')){modNotice=founder?11:null;disciplineNotice=founder?null:warning?6:7;render();}
  }
 }
 function renderReportDecision(d){
  const form=make('div',undefined,'card');
  form.append(make('h4',r({reviewing:3,resolved:4,dismissed:5}[d.action])),make('p',r(6)+' : '+s(15+COMMUNITY_REPORT_REASONS.indexOf(d.entry.reason))));
  if(d.action!=='reviewing')form.append(make('p',r(9),'note'));
  const label=make('label',m(9)),input=make('textarea');input.id='deen-report-review-reason';label.htmlFor=input.id;input.value=d.value;input.maxLength=2000;input.disabled=busy||d.uncertain===true;input.oninput=()=>{d.value=input.value;};form.append(label,input);
  const confirm=button(m(10),()=>void submitReportDecision(d));confirm.disabled=busy||d.uncertain===true;
  const cancel=button(w(11),()=>{draft=null;modNotice=null;notice=null;render();});cancel.disabled=busy;form.append(confirm,cancel);editor.append(form);
 }
 async function loadReports(cursor=null){
  if(!canWrite||draft||!modScopes.includes('reports'))return;
  const c=begin();if(!c)return;modQueue=null;
  try{
   const result=await api.moderationReports({cursor,signal:c.signal});if(!active(c))return;
   if(!result.ok){modScopes=[];modNotice=12;message=null;return;}
   modQueue={kind:'report',items:result.value.items,next:result.value.next};modNotice=null;message=null;
  }finally{done(c);}
 }
 async function submitReportDecision(d){
  if(!canWrite||draft!==d||busy||d.uncertain||!modScopes.includes('reports'))return;
  if(!d.value.trim()||[...d.value.trim()].length>1000){notice=12;render();return;}
  const c=begin();if(!c)return;const owner=sessionKey();let success=false;
  try{
   const result=await api.reviewReport({id:d.entry.id,status:d.entry.status,action:d.action,reason:d.value,confirmed:true,signal:c.signal});if(!active(c))return;
   modQueue=null;message=null;
   if(!result.ok||result.value!==true){modNotice=13;d.uncertain=true;if(result.code==='access-denied'){modScopes=[];draft=null;modNotice=12;}return;}
   draft=null;notice=null;modNotice=11;success=true;
  }finally{done(c);}
  if(success&&sessionKey()===owner&&!section.hidden){await loadReports();if(sessionKey()===owner&&!section.hidden&&modScopes.includes('reports')){modNotice=11;render();}}
 }
 function renderModerationDecision(d){
  const form=make('div',undefined,'card');form.append(make('h4',m(d.outcome==='approved'?7:8)),make('p',d.entry.body));
  const label=make('label',m(9)),input=make('textarea');input.id='deen-moderation-reason';label.htmlFor=input.id;input.value=d.value;input.maxLength=2000;input.disabled=busy||d.uncertain===true;input.oninput=()=>{d.value=input.value;};form.append(label,input);
  const confirm=button(m(10),()=>void submitModeration(d));confirm.disabled=busy||d.uncertain===true||(d.entry.kind==='video'&&d.outcome==='approved'&&!d.videoReviewed);
  if(d.entry.kind==='video'){
   const link=make('a',v(6));link.href=d.entry.videoUrl;link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';
   const raw=make('p',d.entry.videoUrl,'note');raw.dir='ltr';raw.style.overflowWrap='anywhere';
   form.append(raw,make('p',v(7),'note'));if(!busy&&!d.uncertain)form.append(link);
   if(d.outcome==='approved'){
    const check=make('input');check.type='checkbox';check.id='deen-video-reviewed';check.checked=d.videoReviewed;check.disabled=busy||d.uncertain===true;
    const reviewLabel=make('label',v(8));reviewLabel.htmlFor=check.id;
    check.onchange=()=>{d.videoReviewed=check.checked;confirm.disabled=busy||d.uncertain===true||!check.checked;};form.append(check,reviewLabel);
   }
  }
  const cancel=button(w(11),()=>{draft=null;modNotice=null;render();});cancel.disabled=busy;form.append(confirm,cancel);editor.append(form);
 }
 async function checkModeration(){
  if(!canWrite||draft)return;const c=begin();if(!c)return;
  modScopes=[];modQueue=null;modNotice=null;adminPage=null;adminNotice=null;adminQuery='';
  try{
   const result=await api.moderatorScopes(c.signal);if(!active(c))return;
   if(!result.ok){modNotice=12;message=null;return;}
   modScopes=result.value;message=null;if(!modScopes.some(x=>['posts','comments','reports'].includes(x)))modNotice=12;
  }finally{done(c);}
 }
 async function loadModeration(kind){
  if(!canWrite||draft||!modScopes.includes(kind==='comment'?'comments':'posts'))return;
  const c=begin();if(!c)return;modQueue=null;
  try{
   const result=await (kind==='video'?api.pendingVideoPosts(c.signal):api.moderationQueue({kind,signal:c.signal}));if(!active(c))return;
   if(!result.ok){modScopes=[];modNotice=12;message=null;return;}
   modQueue={kind,items:kind==='video'?result.value.map(entry=>({...entry,kind:'video'})):result.value};modNotice=null;message=null;
  }finally{done(c);}
 }
 async function submitModeration(d){
  if(!canWrite||draft!==d||busy||d.uncertain||!modScopes.includes(d.entry.kind==='comment'?'comments':'posts')||(d.entry.kind==='video'&&d.outcome==='approved'&&!d.videoReviewed))return;
  if(!d.value.trim()||[...d.value.trim()].length>1000){notice=12;render();return;}
  const c=begin();if(!c)return;const owner=sessionKey();let success=false;
  try{
   const args={id:d.entry.id,revision:d.entry.revision,outcome:d.outcome,reason:d.value,confirmed:true,signal:c.signal};
   const result=await (d.entry.kind==='video'?api.reviewVideoPost({...args,videoUrl:d.entry.videoUrl,videoReviewed:d.videoReviewed===true}):api.reviewContent({...args,kind:d.entry.kind}));if(!active(c))return;
   modQueue=null;message=null;
   if(!result.ok){modNotice=13;d.uncertain=true;if(result.code==='access-denied'){modScopes=[];draft=null;modNotice=12;}return;}
   draft=null;notice=null;modNotice=11;success=true;
  }finally{done(c);}
  if(success&&sessionKey()===owner&&!section.hidden){await loadModeration(d.entry.kind);if(sessionKey()===owner&&!section.hidden&&modScopes.length){modNotice=11;render();}}
 }
 async function showMine(kind,cursor=null){
  if(!canWrite||draft)return;
  const c=begin();if(!c)return;
  try{
   const result=await api.myContent({kind,cursor,signal:c.signal});if(!active(c))return;
   if(!result.ok){mine=null;notice=18;message=null;if(result.code==='access-denied'){canWrite=false;rows=[];next=null;comments.clear();blockedRows=null;}return;}
   const prior=cursor&&mine?.kind===kind?mine.items:[],seen=new Set(prior.map(x=>x.id));
   mine={kind,items:[...prior,...result.value.items.filter(x=>!seen.has(x.id))],next:result.value.next};notice=null;safetyNotice=null;message=null;
  }finally{done(c);}
 }
 async function showBlocked(){
  if(!canWrite||draft)return;const c=begin();if(!c)return;
  try{
   const result=await api.listBlocked(c.signal);if(!active(c))return;
   if(!result.ok){blockedRows=null;notice=18;message=null;if(result.code==='access-denied'){canWrite=false;rows=[];next=null;comments.clear();}return;}
   blockedRows=result.value;message=null;notice=null;safetyNotice=null;
  }finally{done(c);}
 }
 async function submitSafety(d){
  if(!canWrite||draft!==d||!d.preview||d.uncertain||busy)return;
  const c=begin();if(!c)return;let refreshFeed=false,refreshBlocked=false;
  try{
   const result=await (d.kind==='report'?api.reportContent({kind:d.targetType,id:d.target,draft:d.preview,confirmed:true,signal:c.signal}):d.kind==='block'?api.blockAuthor({kind:d.targetType,id:d.target,confirmed:true,signal:c.signal}):api.unblock({handle:d.target,confirmed:true,signal:c.signal}));
   if(!active(c))return;
   if(!result.ok){
    notice=result.code==='access-denied'||result.code==='rate-limited'?18:16;message=null;
    if(d.kind!=='report'||result.code==='access-denied'){rows=[];next=null;comments.clear();blockedRows=null;}
    if(result.code==='access-denied'){canWrite=false;draft=null;}else d.uncertain=true;
    return;
   }
   draft=null;notice=null;safetyNotice=d.kind==='report'?10:d.kind==='block'?11:12;message=null;
   if(d.kind!=='report'){rows=[];next=null;comments.clear();blockedRows=null;refreshFeed=true;refreshBlocked=d.kind==='unblock';}
  }finally{done(c);}
  if(refreshFeed&&!section.hidden&&sessionKey())await load(false);
  if(refreshBlocked&&!section.hidden&&sessionKey()&&canWrite){const owner=sessionKey(),saved=safetyNotice;await showBlocked();if(sessionKey()===owner&&!section.hidden&&canWrite){safetyNotice=saved;render();}}
 }
 async function acceptRules(){
  if(!eligible||!needsRules||busy)return;
  const c=begin();if(!c)return;
  try{
   const result=await api.acceptRules({version:COMMUNITY_RULES_VERSION,confirmed:true,signal:c.signal});if(!active(c))return;
   if(!result.ok){notice=result.code==='access-denied'||result.code==='rate-limited'?18:16;message=null;return;}
   needsRules=false;notice=15;
  }finally{done(c);}
  if(!section.hidden&&sessionKey())await load(false);
 }
 async function submitOwn(d){
  if(!canWrite||draft!==d||!d.preview||d.uncertain||busy)return;
  const c=begin();if(!c)return;const owner=sessionKey();let success=false;
  try{
   const args={kind:d.kind,id:d.target,revision:d.revision,confirmed:true,signal:c.signal};
   const result=await (d.withdraw?api.withdrawOwn(args):api.editOwn({...args,draft:d.preview}));
   if(!active(c))return;
   rows=[];next=null;comments.clear();mine=null;message=null;
   if(!result.ok){notice=result.code==='access-denied'||result.code==='rate-limited'?18:16;d.uncertain=true;return;}
   draft=null;success=true;notice=d.withdraw?null:13;editNotice=d.withdraw?5:null;
  }finally{done(c);}
  if(success&&sessionKey()===owner&&!section.hidden){
   const savedNotice=notice,savedEdit=editNotice;
   await load(false);
   if(sessionKey()===owner&&!section.hidden&&canWrite){await showMine(d.kind);if(sessionKey()===owner&&!section.hidden&&canWrite){notice=savedNotice;editNotice=savedEdit;render();}}
  }
 }
 async function resolveDraftVideo(d){
  if(!canWrite||draft!==d||busy||d.preview!==null||typeof resolveVideoLink!=='function')return;
  const source=d.videoInput.trim(),parsed=parseVideoLink(source);
  if(parsed.ok||parsed.code!=='video-link-needs-resolution')return;
  const owner=sessionKey(),c=begin();if(!c)return;
  try{
   let response;try{response=await resolveVideoLink(source,{consent:true,signal:c.signal});}catch{response=null;}
   if(!active(c)||draft!==d||sessionKey()!==owner)return;
   const canonical=parseVideoLink(response?.value?.url);
   const expected=/^https:\/\/(?:vm\.tiktok\.com|vt\.tiktok\.com|(?:www\.|m\.)?tiktok\.com)\//i.test(source)?'tiktok':'facebook';
   if(response?.ok===true&&canonical.ok&&canonical.value.url===response.value.url&&canonical.value.provider===expected){
    d.videoInput=canonical.value.url;d.videoError=null;d.resolutionNotice=2;
   }else{d.videoError=3;d.resolutionNotice=response?.code==='video-resolution-rate-limited'?4:3;}
   // Resolution is never submission: the user must preview and confirm again.
   message=null;
  }finally{done(c);}
 }
 async function submitDraft(d){
  if(!canWrite||draft!==d||!d.preview||d.uncertain||busy)return;
  const c=begin();if(!c)return;
  try{
   const result=await (d.kind==='post'?(d.videoPreview?api.createVideoPost({draft:d.preview,videoUrl:d.videoPreview.url,confirmed:true,signal:c.signal}):api.createPost({draft:d.preview,signal:c.signal})):d.kind==='comment'?api.createComment({id:d.target,draft:d.preview,signal:c.signal}):api.setPseudonym({value:d.preview,signal:c.signal}));
   if(!active(c))return;
   if(result.ok){draft=null;mine=null;notice=d.kind==='pseudonym'?14:13;message=null;return;}
   if(result.code==='access-denied'||result.code==='rate-limited'){notice=18;message=null;canWrite=false;draft=null;rows=[];next=null;comments.clear();}
   else {notice=16;d.uncertain=true;message=null;}
  }finally{done(c);}
 }
 function begin(){if(busy||section.hidden||!sessionKey())return null;busy=true;message=15;controller=new AbortController();render();return controller;}
 const active=c=>controller===c&&!c.signal.aborted&&!section.hidden;
 function done(c){if(active(c)){controller=null;busy=false;render();}}
 async function load(append=false){
  if(busy||section.hidden||draft)return;
  if(!sessionKey()){clear();message=2;render();return;}
  if(!append){rows=[];next=null;comments.clear();blockedRows=null;mine=null;personal=null;appealNotice=null;adminPage=null;adminNotice=null;adminQuery='';modScopes=[];modQueue=null;modNotice=null;canWrite=false;eligible=false;needsRules=false;draft=null;}
  const c=begin();if(!c)return;
  try{
   const cap=await api.capabilities(c.signal);if(!active(c))return;
   if(!cap.ok){rows=[];next=null;comments.clear();blockedRows=null;mine=null;eligible=false;needsRules=false;canWrite=false;message=cap.code==='sign-in'?2:cap.code==='access-denied'?3:5;return;}
   eligible=cap.value.eligible;needsRules=eligible&&cap.value.rulesVersion!==COMMUNITY_RULES_VERSION;
   if(!eligible||needsRules){rows=[];next=null;comments.clear();canWrite=false;message=3;return;}
   canWrite=cap.value.canWrite;
   const page=await api.feed({cursor:append?next:null,signal:c.signal});if(!active(c))return;
   if(!page.ok){rows=[];next=null;comments.clear();canWrite=false;draft=null;message=page.code==='access-denied'?3:5;return;}
   const prior=new Set(rows.map(r=>r.id));rows.push(...page.value.items.filter(r=>!prior.has(r.id)));next=page.value.next;message=rows.length?null:4;
  }finally{done(c);}
 }
 async function likePost(post){
  if(!canWrite||draft)return;const c=begin();if(!c)return;
  try{const result=await api.setLike({id:post.id,desired:!post.liked,signal:c.signal});if(!active(c))return;
   // Refresh authoritative counts after an idempotent reaction; never guess them.
   if(!result.ok){rows=[];next=null;comments.clear();canWrite=false;draft=null;message=result.code==='access-denied'?3:5;return;}
  }finally{done(c);}
  if(!section.hidden&&sessionKey())await load(false);
 }
 async function showComments(id,cursor=null){
  if(draft)return;const c=begin();if(!c)return;
  try{const page=await api.comments({id,cursor,signal:c.signal});if(!active(c))return;
   if(!page.ok){rows=[];next=null;comments.clear();canWrite=false;draft=null;message=page.code==='access-denied'?3:5;return;}
   const prior=cursor?comments.get(id)?.items||[]:[];const seen=new Set(prior.map(x=>x.id));
   comments.set(id,{items:[...prior,...page.value.items.filter(x=>!seen.has(x.id))],next:page.value.next});message=null;
  }finally{done(c);}
 }
 refresh.onclick=()=>void load();more.onclick=()=>void load(true);
 win.addEventListener('deen-auth-state',clear);win.addEventListener('offline',clear);
 win.addEventListener('pagehide',clear);
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)clear();});
 new win.MutationObserver(()=>{if(section.hidden)clear();}).observe(section,{attributes:true,attributeFilter:['hidden']});
 new win.MutationObserver(render).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 render();return {clear};
}
