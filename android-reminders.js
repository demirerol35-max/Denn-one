(function(){
 const panel=document.getElementById('deen-android-reminders');
 const status=document.getElementById('deen-android-reminders-state');
 const toggle=document.getElementById('deen-android-reminders-toggle');
 const bridge=window.DeenOneAndroid;
 if(!panel||!status||!toggle||!bridge||typeof bridge.postMessage!=='function')return;
 panel.hidden=false;
 const browserPermission=document.getElementById('adhan-allow-notifications');
 if(browserPermission)browserPermission.hidden=true;
 const browserPreference=document.getElementById('adhan-notify-enabled');
 if(browserPreference)browserPreference.closest('label').hidden=true;
 // Inside the APK, browser Notification/Push APIs are not the source of
 // prayer reminders. Hide the misleading web-only warning and diagnostics.
 const webLimitation=document.getElementById('deen-notification-limitation');
 const browserDiagnostic=document.getElementById('deen-notification-diagnostic-button');
 const browserDiagnosticResult=document.getElementById('deen-notification-diagnostic-result');
 if(webLimitation)webLimitation.hidden=true;
 if(browserDiagnostic)browserDiagnostic.hidden=true;
 if(browserDiagnosticResult)browserDiagnosticResult.hidden=true;
 // These two buttons exercise browser Notification, not Android native alarms.
 // Hide them in the APK rather than reporting a false "unsupported" error.
 for(const id of ['adhan-test-notification','deen-test-ordinary-notification']){
  const button=document.getElementById(id);
  if(button)button.hidden=true;
 }
 const translations={
  fr:['Vérification des rappels Android…','Rappels Android activés','Rappels Android désactivés','Autoriser les rappels Android','Désactiver les rappels Android','Autorisation des notifications refusée dans Android','Aucun horaire de prière valide enregistré. Ouvre la rubrique Prières avec Internet pour renouveler les rappels.','Les alarmes exactes ne sont pas autorisées : les rappels peuvent arriver en retard'],
  en:['Checking Android reminders…','Android reminders enabled','Android reminders disabled','Allow Android reminders','Disable Android reminders','Android notification permission denied','No valid prayer schedule saved. Open Prayers with an internet connection to renew reminders.','Exact alarms are not allowed: reminders may arrive late'],
  tr:['Android hatırlatıcıları kontrol ediliyor…','Android hatırlatıcıları açık','Android hatırlatıcıları kapalı','Android hatırlatıcılarına izin ver','Android hatırlatıcılarını kapat','Android bildirim izni reddedildi','Geçerli namaz vakti kaydı yok. Hatırlatmaları yenilemek için internet bağlantısıyla Namazlar bölümünü aç.','Kesin alarm izni yok: hatırlatmalar gecikebilir'],
  de:['Android-Erinnerungen werden geprüft…','Android-Erinnerungen aktiviert','Android-Erinnerungen deaktiviert','Android-Erinnerungen erlauben','Android-Erinnerungen deaktivieren','Android-Benachrichtigungen nicht erlaubt','Keine gültigen Gebetszeiten gespeichert. Öffne Gebete mit Internetverbindung, um Erinnerungen zu erneuern.','Exakte Alarme sind nicht erlaubt: Erinnerungen können verspätet sein'],
  ar:['جارٍ التحقق من تذكيرات أندرويد…','تذكيرات أندرويد مفعلة','تذكيرات أندرويد معطلة','السماح بتذكيرات أندرويد','إيقاف تذكيرات أندرويد','إذن إشعارات أندرويد مرفوض','لا توجد مواقيت صلاة صالحة محفوظة. افتح قسم الصلاة مع اتصال بالإنترنت لتجديد التذكيرات.','المنبهات الدقيقة غير مسموحة: قد تتأخر التذكيرات']
 };
 const soundWords={
  fr:{test:'Tester le son du rappel',settings:'Régler le son dans Android',sent:'Notification de test envoyée. Vérifie le son sur ton téléphone.',failed:'Le test n’a pas pu être envoyé. Vérifie les autorisations Android et réessaie.',settingsFailed:'Ouvre les paramètres Android, puis les notifications de Noor Al-Imene.',waiting:'Envoi de la notification de test…',muted:'Le son des rappels est désactivé dans Android.',silent:'Le téléphone est en mode silencieux.',vibrate:'Le téléphone est en mode vibreur.',volume:'Le volume des notifications est à zéro.',dnd:'Ne pas déranger est actif : il peut couper le son.',ready:'Un son Android est configuré pour les rappels.',legacy:'Dans les paramètres Android, ouvre les notifications de Noor Al-Imene et vérifie le son de « Rappels de prière ».',adhan:'La voix de l’adhan choisie ici fonctionne uniquement lorsque l’application reste active. Les rappels en arrière-plan utilisent le son Android.',blocked:'Rappels bloqués : autorise les notifications dans Android.'},
  en:{test:'Test reminder sound',settings:'Set sound in Android',sent:'Test notification sent. Check the sound on your phone.',failed:'The test could not be sent. Check Android permissions and try again.',settingsFailed:'Open Android settings, then Noor Al-Imene notifications.',waiting:'Sending a test notification…',muted:'Reminder sound is disabled in Android.',silent:'Your phone is in silent mode.',vibrate:'Your phone is in vibrate mode.',volume:'Notification volume is zero.',dnd:'Do Not Disturb is on and may mute the sound.',ready:'An Android sound is configured for reminders.',legacy:'In Android settings, open Noor Al-Imene notifications and check the sound for “Prayer reminders”.',adhan:'The Adhan voice selected here plays only while the app remains active. Background reminders use the Android sound.',blocked:'Reminders blocked: allow notifications in Android.'},
  tr:{test:'Hatırlatma sesini dene',settings:'Android ses ayarlarını aç',sent:'Deneme bildirimi gönderildi. Telefonunuzdaki sesi kontrol edin.',failed:'Deneme gönderilemedi. Android izinlerini kontrol edip yeniden deneyin.',settingsFailed:'Android ayarlarından Noor Al-Imene bildirimlerini açın.',waiting:'Deneme bildirimi gönderiliyor…',muted:'Hatırlatma sesi Android ayarlarında kapalı.',silent:'Telefon sessiz modda.',vibrate:'Telefon titreşim modunda.',volume:'Bildirim ses seviyesi sıfır.',dnd:'Rahatsız Etmeyin açık: sesi susturabilir.',ready:'Hatırlatmalar için bir Android sesi ayarlandı.',legacy:'Android ayarlarından Noor Al-Imene bildirimlerini açıp “Namaz hatırlatıcıları” sesini kontrol edin.',adhan:'Burada seçilen ezan sesi yalnızca uygulama etkin kaldığında çalar. Arka plan hatırlatmaları Android bildirim sesini kullanır.',blocked:'Hatırlatmalar engellendi: Android bildirimlerine izin verin.'},
  de:{test:'Erinnerungston testen',settings:'Ton in Android einstellen',sent:'Testbenachrichtigung gesendet. Prüfe den Ton auf deinem Telefon.',failed:'Der Test konnte nicht gesendet werden. Prüfe die Android-Berechtigungen und versuche es erneut.',settingsFailed:'Öffne die Android-Einstellungen und dann die Benachrichtigungen von Noor Al-Imene.',waiting:'Testbenachrichtigung wird gesendet…',muted:'Der Erinnerungston ist in Android deaktiviert.',silent:'Das Telefon ist im Lautlosmodus.',vibrate:'Das Telefon ist im Vibrationsmodus.',volume:'Die Benachrichtigungslautstärke ist null.',dnd:'Nicht stören ist aktiviert und kann den Ton stummschalten.',ready:'Für Erinnerungen ist ein Android-Ton eingestellt.',legacy:'Öffne in den Android-Einstellungen die Benachrichtigungen von Noor Al-Imene und prüfe den Ton für „Gebetserinnerungen“.',adhan:'Die hier gewählte Adhan-Stimme wird nur bei aktiver App abgespielt. Erinnerungen im Hintergrund verwenden den Android-Ton.',blocked:'Erinnerungen blockiert: Erlaube Benachrichtigungen in Android.'},
  ar:{test:'اختبار صوت التذكير',settings:'ضبط الصوت في أندرويد',sent:'تم إرسال إشعار تجريبي. تحقق من الصوت على هاتفك.',failed:'تعذر إرسال الاختبار. تحقق من أذونات أندرويد وأعد المحاولة.',settingsFailed:'افتح إعدادات أندرويد ثم إشعارات Noor Al-Imene.',waiting:'جارٍ إرسال إشعار تجريبي…',muted:'صوت التذكيرات معطل في أندرويد.',silent:'الهاتف في الوضع الصامت.',vibrate:'الهاتف في وضع الاهتزاز.',volume:'مستوى صوت الإشعارات صفر.',dnd:'وضع عدم الإزعاج مفعل وقد يكتم الصوت.',ready:'تم ضبط صوت أندرويد للتذكيرات.',legacy:'في إعدادات أندرويد، افتح إشعارات Noor Al-Imene وتحقق من صوت «تذكيرات الصلاة».',adhan:'يعمل صوت الأذان المختار هنا فقط عندما يبقى التطبيق نشطاً. تستخدم تذكيرات الخلفية صوت أندرويد.',blocked:'التذكيرات محظورة: اسمح بالإشعارات في أندرويد.'}
 };
 const deliveryWords={
  fr:['Toutes les prières sont désactivées dans les réglages par prière.','Les catégories Android bloquent tous les rappels configurés.','Certaines prières sont bloquées par les catégories Android.','L’adhan complet peut être joué en arrière-plan si tu l’as choisi et qu’Android autorise la lecture. Le test ci-dessus vérifie uniquement le son de notification.'],
  en:['All prayers are off in the per-prayer settings.','Android notification categories block all configured reminders.','Android notification categories block some prayers.','Full Adhan can play in the background if selected and Android allows playback. The test above checks only the notification sound.'],
  tr:['Namaz ayarlarında tüm vakitler kapalı.','Android bildirim kategorileri ayarlanan tüm hatırlatmaları engelliyor.','Android bildirim kategorileri bazı vakitleri engelliyor.','Seçiliyse ve Android izin verirse tam ezan arka planda çalabilir. Yukarıdaki test yalnızca bildirim sesini kontrol eder.'],
  de:['Alle Gebete sind in den Einstellungen pro Gebet deaktiviert.','Android-Benachrichtigungskategorien blockieren alle konfigurierten Erinnerungen.','Android-Benachrichtigungskategorien blockieren einige Gebete.','Der vollständige Adhan kann im Hintergrund abgespielt werden, wenn er gewählt ist und Android es zulässt. Der Test oben prüft nur den Benachrichtigungston.'],
  ar:['تم إيقاف جميع الصلوات في إعدادات كل صلاة.','تحظر فئات إشعارات أندرويد جميع التذكيرات المضبوطة.','تحظر فئات إشعارات أندرويد بعض الصلوات.','يمكن تشغيل الأذان الكامل في الخلفية عند اختياره وإذا سمح أندرويد بالتشغيل. يختبر الزر أعلاه صوت الإشعار فقط.']
 };
 let enabled=false,snapshot=null,lastResult=null,pendingTest=false,testAvailableAt=0,testTimer;
 const lang=()=>document.getElementById('app-language')?.value||localStorage.getItem('deen-app-language')||'fr';
 const labels=()=>translations[lang()]||translations.fr;
 const words=()=>soundWords[lang()]||soundWords.fr;
 const send=type=>bridge.postMessage(JSON.stringify({type}));
 const syncLanguage=()=>bridge.postMessage(JSON.stringify({type:'notificationLanguage',language:lang()}));
 // The web calendar is the source of truth; do not overwrite native settings if storage is unavailable.
 const syncHijriOffset=()=>{
  let offset;
  try{const value=Number(localStorage.getItem('deen-hijri-offset')||0);offset=Number.isInteger(value)&&Math.abs(value)<=2?value:0}catch{return}
  try{bridge.postMessage(JSON.stringify({type:'widgetHijriOffset',offset}))}catch{}
 };
 const refresh=()=>send('status');
 syncLanguage();syncHijriOffset();
 const toggles=[toggle],views=[];
 function addControls(container,suffix){
  const note=document.createElement('p'),sound=document.createElement('p'),result=document.createElement('p');
  note.className=sound.className=result.className='note';
  sound.id='deen-android-sound-state'+suffix;
  result.id='deen-android-test-result'+suffix;
  result.setAttribute('role','status');
  const row=document.createElement('div');row.className='row';
  const test=document.createElement('button'),settings=document.createElement('button');
  for(const button of [test,settings]){button.type='button';button.className='outline';row.append(button)}
  test.id='deen-android-reminders-test'+suffix;
  settings.id='deen-android-reminders-sound'+suffix;
  container.append(sound,row,result,note);
  views.push({note,sound,result,test,settings});
  test.addEventListener('click',()=>{
   if(snapshot?.soundControlsAvailable!==true||pendingTest||Date.now()<testAvailableAt)return;
   pendingTest=true;lastResult='waiting';testAvailableAt=Date.now()+5000;render();
   clearTimeout(testTimer);
   testTimer=setTimeout(()=>{if(pendingTest){pendingTest=false;lastResult='failed';render()}},8000);
   send('testNotification');
   setTimeout(render,5000);
  });
  settings.addEventListener('click',()=>{if(snapshot?.soundControlsAvailable===true)send('soundSettings')});
 }
 addControls(panel,'');
 const feedback=document.getElementById('adhan-settings-feedback');
 if(feedback){
  const controls=document.createElement('div');controls.id='deen-android-settings-controls';
  const settingsToggle=document.createElement('button');settingsToggle.type='button';settingsToggle.className='outline';
  controls.append(settingsToggle);toggles.push(settingsToggle);
  feedback.insertAdjacentElement('afterend',controls);addControls(controls,'-settings');
 }
 function render(){
  const t=labels(),w=words(),data=snapshot;
  const rawDelivery=data?.delivery;
  const delivery=rawDelivery&&typeof rawDelivery.appAllowed==='boolean'&&typeof rawDelivery.ordinaryTestAllowed==='boolean'&&
   Number.isInteger(rawDelivery.configuredCount)&&rawDelivery.configuredCount>=0&&rawDelivery.configuredCount<=5&&
   Number.isInteger(rawDelivery.blockedCount)&&rawDelivery.blockedCount>=0&&rawDelivery.blockedCount<=rawDelivery.configuredCount?rawDelivery:null;
  const d=deliveryWords[lang()]||deliveryWords.fr;
  let text=data?(enabled?t[1]:t[2]):t[0];
  if(data){
   if(enabled){
    if(delivery?.appAllowed===false||(!delivery&&data.notificationPermissionGranted===false))text=w.blocked;
    else if(delivery?.configuredCount===0)text=d[0];
    else if(delivery?.blockedCount>0)text=delivery.blockedCount===delivery.configuredCount?d[1]:text+' · '+d[2];
   }
   if(!data.hasSchedule)text+=' · '+t[6];
   if(enabled&&data.exactAlarmsAllowed===false)text+=' · '+t[7];
  }
  status.textContent=text;
  if(feedback)feedback.textContent=text;
  for(const button of toggles){button.textContent=enabled?t[4]:t[3];button.disabled=!data}
  const supported=data?.soundControlsAvailable===true;
  const diagnostics=[];
  if(supported&&data.sound){
   if(data.sound.channelSoundEnabled===false)diagnostics.push(w.muted);
   if(data.sound.ringerMode==='silent')diagnostics.push(w.silent);
   if(data.sound.ringerMode==='vibrate')diagnostics.push(w.vibrate);
   if(data.sound.notificationVolume===0)diagnostics.push(w.volume);
   if(data.sound.doNotDisturb===true)diagnostics.push(w.dnd);
   if(!diagnostics.length&&data.sound.channelSoundEnabled===true)diagnostics.push(w.ready);
  }
  for(const view of views){
   view.test.hidden=view.settings.hidden=!supported;
   view.test.textContent=w.test;view.settings.textContent=w.settings;
   view.test.disabled=!(delivery?.ordinaryTestAllowed??data?.notificationPermissionGranted)||pendingTest||Date.now()<testAvailableAt;
   view.sound.textContent=diagnostics.join(' ');
   view.result.textContent=lastResult?w[lastResult]:'';
   view.note.textContent=(supported?'':w.legacy+' ')+(delivery?d[3]:w.adhan);
  }
 }
 bridge.onmessage=event=>{
  let data;try{data=JSON.parse(event.data)}catch{return}
  if(!data||typeof data.enabled!=='boolean')return;
  snapshot=data;enabled=data.enabled;
  if(data.type==='testNotification'){
   clearTimeout(testTimer);pendingTest=false;lastResult=data.ok===true?'sent':'failed';
  }
  if(data.type==='soundSettings'&&data.ok===false)lastResult='settingsFailed';
  render();
 };
 for(const button of toggles)button.addEventListener('click',()=>{
  for(const toggle of toggles)toggle.disabled=true;
  send(enabled?'disable':'enable');
  setTimeout(refresh,1200);
 });
 document.getElementById('app-language')?.addEventListener('change',()=>queueMicrotask(()=>{syncLanguage();render()}));
 window.addEventListener('deen-language-changed',()=>{syncLanguage();render()});
 window.addEventListener('deen-adhan-preferences-saved',()=>{render();refresh()});
 window.addEventListener('deen-hijri-offset-changed',syncHijriOffset);
 const refreshOnReturn=()=>{syncHijriOffset();refresh()};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshOnReturn()});
 window.addEventListener('focus',refreshOnReturn);
 window.addEventListener('pageshow',refreshOnReturn);
 render();refresh();
})();
