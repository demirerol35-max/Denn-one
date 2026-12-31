package com.deenone.prayers

import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject
import android.Manifest
import android.app.Activity
import android.app.AlertDialog
import android.provider.Settings
import android.os.Build
import android.content.pm.PackageManager
import android.webkit.GeolocationPermissions
import android.webkit.WebChromeClient
import android.webkit.PermissionRequest
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Bundle
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebSettings
import android.webkit.CookieManager
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView

/**
 * Development WebView shell for the existing Noor Al-Imene site.
 * The origin-restricted WebView message bridge schedules native prayer alarms.
 */
class MainActivity : Activity() {
    private var eventReminderBridge: EventReminderBridge? = null
    private var dhikrReminderBridge: DhikrReminderBridge? = null
    private var trainingReminderBridge: TrainingReminderBridge? = null
    private var privateFileBridge: PrivateFileBridge? = null
    private var fileSelection: android.webkit.ValueCallback<Array<Uri>>? = null
    private var quranMediaBridge: QuranMediaBridge? = null
    private var nativeRecitationBridge: NativeRecitationBridge? = null
    private lateinit var webView: WebView
    private lateinit var offlineNotice: View
    private var mainPageFailed = false
    private var openingImmersive = false
    // Set while the renderer process of this activity's WebView is gone.
    private var rendererLost = false
    private var recoveryState: Bundle? = null
    private var recoveryUrl: String? = null
    private var started = false

    private fun finishOpeningImmersive() {
        if (!openingImmersive) return
        openingImmersive = false
        if (!::webView.isInitialized || isDestroyed) return
        val root = webView.parent as? View ?: webView
        androidx.core.view.WindowCompat.getInsetsController(window, root)
            .show(androidx.core.view.WindowInsetsCompat.Type.systemBars())
        androidx.core.view.ViewCompat.requestApplyInsets(root)
    }
    private val locationSlot = PermissionRequestSlot<Pair<String, GeolocationPermissions.Callback>>()
    private val microphoneSlot = PermissionRequestSlot<PermissionRequest>()
    private val microphoneRequestCode = 1403
    private val locationRequestCode = 1401
    private val notificationRequestCode = 1402
    private var notificationConsentPending = false
    private var reminderDialogOpen = false

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (privateFileBridge?.result(requestCode, resultCode, data) == true) return
        if (requestCode == 1491) {
            fileSelection?.onReceiveValue(if (resultCode == RESULT_OK && data?.data != null) arrayOf(data.data!!) else null)
            fileSelection = null
            return
        }
        if (requestCode != 1488 || resultCode != RESULT_OK) return
        val uri = data?.data ?: return
        val app = applicationContext
        Thread {
            val ok = AdhanCache.importCustom(app, uri)
            if (ok) app.getSharedPreferences("deen_native_prayers", MODE_PRIVATE).edit()
                .putBoolean("full_adhan", true).putInt("adhan_voice", AdhanCache.CUSTOM).apply()
            runOnUiThread {
                android.widget.Toast.makeText(app, if (ok) "✓ Adhan" else "⚠ Audio", android.widget.Toast.LENGTH_LONG).show()
            }
        }.start()
    }

    private fun prayerDialogText(fr: String, en: String, tr: String, de: String, ar: String): String {
        return when (PrayerAlarms.localizedContext(this).resources.configuration.locales[0].language) {
            "en" -> en
            "tr" -> tr
            "de" -> de
            "ar" -> ar
            else -> fr
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Create the notification channel before checking its permission state.
        // Users can then manage prayer reminders in Android system settings.
        PrayerAlarms.ensureChannel(this)
        val bundledWeb = BundledWebContent(this).also { it.installWorkerHandler() }
        webView = WebView(this).apply {
            // Match the opening artwork while the first web frame is loading.
            setBackgroundColor(android.graphics.Color.rgb(6, 59, 44))
            settings.javaScriptEnabled = true
            settings.userAgentString = settings.userAgentString + " DeenOneAndroid/1"
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            settings.setSupportMultipleWindows(false)
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, false)
            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(view: WebView, callback: android.webkit.ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                    if (!isTrustedPrayerPage()) return false
                    fileSelection?.onReceiveValue(null)
                    fileSelection = callback
                    return runCatching {
                        startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json"), 1491)
                        true
                    }.getOrElse { fileSelection = null; callback.onReceiveValue(null); true }
                }
                override fun onPermissionRequest(request: PermissionRequest) {
                    if (!isTrustedMicrophoneRequest(request) || microphoneSlot.inFlight || locationSlot.inFlight ||
                        nativeRecitationBridge?.permissionInFlight == true || nativeRecitationBridge?.recording == true) {
                        request.deny()
                        return
                    }
                    QuranPlaybackService.interrupt()
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                    } else {
                        if (!microphoneSlot.begin(request)) { request.deny(); return }
                        try {
                            requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), microphoneRequestCode)
                        } catch (_: Exception) {
                            microphoneSlot.complete()?.deny()
                        }
                    }
                }

                override fun onPermissionRequestCanceled(request: PermissionRequest) {
                    microphoneSlot.cancelIfSame(request)
                }

                override fun onGeolocationPermissionsShowPrompt(
                    origin: String, callback: GeolocationPermissions.Callback
                ) {
                    val uri = runCatching { Uri.parse(origin) }.getOrNull()
                    if (uri?.scheme != "https" || uri.host != "demirerol35-max.github.io" ||
                        uri.port != -1 || uri.userInfo != null || !isTrustedPrayerPage() ||
                        locationSlot.inFlight || microphoneSlot.inFlight || nativeRecitationBridge?.permissionInFlight == true) {
                        callback.invoke(origin, false, false)
                        return
                    }
                    if (hasLocationPermission()) {
                        callback.invoke(origin, true, false)
                    } else {
                        if (!locationSlot.begin(origin to callback)) {
                            callback.invoke(origin, false, false)
                            return
                        }
                        // Android 12+ lets users choose approximate location.
                        // Request both permissions so that choice works correctly.
                        try {
                            requestPermissions(
                                arrayOf(
                                    Manifest.permission.ACCESS_FINE_LOCATION,
                                    Manifest.permission.ACCESS_COARSE_LOCATION
                                ),
                                locationRequestCode
                            )
                        } catch (_: Exception) {
                            locationSlot.complete()?.let { (o, cb) -> cb.invoke(o, false, false) }
                        }
                    }
                }
            }
            webViewClient = object : WebViewClient() {
                override fun onRenderProcessGone(view: WebView, detail: android.webkit.RenderProcessGoneDetail): Boolean {
                    recoverFromRendererLoss(view)
                    // false would let Android end the whole application.
                    return true
                }
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): android.webkit.WebResourceResponse? = bundledWeb.intercept(request)
                override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
                    nativeRecitationBridge?.cancel()
                    mainPageFailed = false
                    microphoneSlot.cancel()?.deny()
                    // Revoke callbacks belonging to the previous document. Keep
                    // OS-dialog slots reserved until their actual results arrive.
                    locationSlot.cancel()?.let { (origin, callback) ->
                        callback.invoke(origin, false, false)
                    }
                }
                override fun onReceivedError(
                    view: WebView, request: WebResourceRequest, error: WebResourceError
                ) {
                    if (request.isForMainFrame && ::offlineNotice.isInitialized) {
                        mainPageFailed = true
                        finishOpeningImmersive()
                        offlineNotice.visibility = View.VISIBLE
                    }
                }
                override fun onPageFinished(view: WebView, url: String) {
                    if (!isTrustedPrayerPage()) finishOpeningImmersive()
                    if (::offlineNotice.isInitialized &&
                        isTrustedPrayerPage() &&
                        !mainPageFailed) {
                        offlineNotice.visibility = View.GONE
                        openQuranFromNotification()
                    }
                }
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    val uri = request.url
                    val internal = uri.scheme == "https" &&
                        uri.host == "demirerol35-max.github.io" &&
                        (uri.path == "/Denn-one" || uri.path?.startsWith("/Denn-one/") == true)
                    if (internal) return false
                    // Only the two official email links, from their exact trusted pages
                    // and following a real user gesture. No arbitrary mailto recipients or data.
                    if (request.isForMainFrame && request.hasGesture() && uri.scheme == "mailto") {
                        val source = runCatching { Uri.parse(view.url ?: "") }.getOrNull()
                        if (source?.scheme == "https" && source.host == "demirerol35-max.github.io" &&
                            source.port == -1 && source.userInfo == null) {
                            val allowed = when (uri.toString()) {
                                "mailto:alimenenoor@gmail.com?subject=Noor%20Al-Imene%20-%20Account%20deletion" ->
                                    source.path == "/Denn-one/delete-account.html"
                                "mailto:alimenenoor@gmail.com?subject=Noor%20Al-Imene%20-%20Contact" ->
                                    source.path == "/Denn-one/vision.html"
                                else -> false
                            }
                            if (allowed) runCatching { startActivity(Intent(Intent.ACTION_SENDTO, uri)) }
                        }
                        return true
                    }
                    if (LiveVideoPolicy.allows(uri.toString(), request.isForMainFrame, isTrustedPrayerPage())) return false
                    if (request.isForMainFrame) {
                        // Only hand known safe web links to external apps.
                        if (uri.scheme == "https" || uri.scheme == "http") {
                            runCatching { startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                        }
                    }
                    return true
                }
            }
        }
        val root = FrameLayout(this).apply {
            setBackgroundColor(android.graphics.Color.rgb(6, 59, 44))
        }
        root.addView(webView, FrameLayout.LayoutParams(-1, -1))
        offlineNotice = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(40, 40, 40, 40)
            setBackgroundColor(android.graphics.Color.WHITE)
            addView(TextView(this@MainActivity).apply {
                text = "Noor Al-Imene ne peut pas charger la page. Vérifie ta connexion Internet. Les rappels de prière déjà programmés sur ce téléphone restent actifs si tu les as autorisés."
                textSize = 18f
                gravity = Gravity.CENTER
            })
            addView(Button(this@MainActivity).apply {
                text = "Réessayer"
                setOnClickListener { webView.reload() }
            })
            visibility = View.GONE
        }
        root.addView(offlineNotice, FrameLayout.LayoutParams(-1, -1))
        // Only a fresh launcher start may temporarily hide system bars.
        openingImmersive = savedInstanceState == null && intent?.action == Intent.ACTION_MAIN &&
            intent?.getBooleanExtra("openQuran", false) != true &&
            intent?.getBooleanExtra("openDhikr", false) != true &&
            intent?.getBooleanExtra("openEvents", false) != true
        installSafeWindowInsets(this, root) { openingImmersive }
        setContentView(root)
        if (openingImmersive) {
            val controller = androidx.core.view.WindowCompat.getInsetsController(window, root)
            controller.systemBarsBehavior =
                androidx.core.view.WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            controller.hide(androidx.core.view.WindowInsetsCompat.Type.systemBars())
            // Independent escape hatch, even when the page, image or bridge fails.
            root.postDelayed({ finishOpeningImmersive() }, 4500L)
        }
        androidx.core.view.ViewCompat.requestApplyInsets(root)
        // Only the trusted Noor Al-Imene HTTPS origin can send native schedule messages.
        // This avoids exposing a broad JavascriptInterface to arbitrary pages.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(
                webView,
                "DeenOneAndroid",
                setOf("https://demirerol35-max.github.io")
            ) { _, message, sourceOrigin, isMainFrame, replyProxy ->
                if (!isMainFrame ||
                    sourceOrigin.scheme != "https" ||
                    sourceOrigin.host != "demirerol35-max.github.io" ||
                    sourceOrigin.port != -1
                ) return@addWebMessageListener
                // GitHub Pages shares an origin across repositories. Only the
                // Noor Al-Imene repository path may control native prayer alarms.
                if (!isTrustedPrayerPage()) return@addWebMessageListener
                val request = runCatching { JSONObject(message.data ?: "") }.getOrNull()
                val type = request?.optString("type")
                if (type == "openingFinished") {
                    finishOpeningImmersive()
                    return@addWebMessageListener
                }
                val success = when (type) {
                    "notificationLanguage" -> {
                        val lang = request.optString("language")
                        if (lang !in listOf("fr", "en", "tr", "de", "ar")) false else {
                            getSharedPreferences("deen_native_prayers", MODE_PRIVATE).edit().putString("notification_language", lang).apply()
                            PrayerAlarms.ensureChannel(this)
                            PrayerWidget.refresh(this)
                            true
                        }
                    }
                    "widgetHijriOffset" -> {
                        val offset = WidgetHijri.validOffset(request.opt("offset"))
                        if (offset == null) false else {
                            if (WidgetHijri.storeOffset(this, offset)) PrayerWidget.refresh(this)
                            true
                        }
                    }
                    "schedule" -> {
                        val payload = request.optJSONObject("payload")?.toString()
                        payload != null && PrayerScheduleCoordinator.update(this, payload)
                    }
                    "scheduleWeek" -> {
                        val payload = request.optJSONObject("payload")?.toString()
                        payload != null && PrayerScheduleCoordinator.updateWeek(this, payload)
                    }
                    "enable" -> {
                        // Do not repeatedly request consent when reminders are already active.
                        if (PrayerScheduleCoordinator.isEnabled(this) &&
                            PrayerAlarms.appNotificationsAllowed(this)) {
                            refreshReminderStatusInWebView()
                        } else if (!reminderDialogOpen) {
                            reminderDialogOpen = true
                            AlertDialog.Builder(this)
                            .setTitle(prayerDialogText("Rappels des cinq prières", "Five daily prayer reminders", "Beş vakit namaz hatırlatmaları", "Erinnerungen an die fünf Gebete", "تذكيرات الصلوات الخمس"))
                            .setMessage(prayerDialogText("Autoriser Noor Al-Imene à programmer les rappels de prière sur ce téléphone ?", "Allow Noor Al-Imene to schedule prayer reminders on this phone?", "Noor Al-Imene bu telefonda namaz hatırlatmaları planlasın mı?", "Darf Noor Al-Imene Gebetserinnerungen auf diesem Telefon planen?", "هل تسمح لتطبيق Noor Al-Imene بجدولة تذكيرات الصلاة على هذا الهاتف؟"))
                            .setNegativeButton(prayerDialogText("Non", "No", "Hayır", "Nein", "لا"), null)
                            .setPositiveButton(prayerDialogText("Autoriser", "Allow", "İzin ver", "Erlauben", "سماح")) { _, _ ->
                                if (Build.VERSION.SDK_INT >= 33 &&
                                    checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                                    notificationConsentPending = true
                                    requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), notificationRequestCode)
                                } else {
                                    if (PrayerAlarms.appNotificationsAllowed(this)) {
                                        PrayerScheduleCoordinator.setEnabled(this, true)
                                        offerExactAlarmPermission()
                                    } else {
                                        showNotificationSettingsDialog()
                                    }
                                    refreshReminderStatusInWebView()
                                }
                            }
                            .setOnDismissListener { reminderDialogOpen = false }
                            .show()
                        }
                        // Consent is asynchronous: this is an acknowledgement of the request,
                        // not confirmation that reminders are enabled.
                        true
                    }
                    "disable" -> {
                        PrayerScheduleCoordinator.setEnabled(this, false)
                        refreshReminderStatusInWebView()
                        true
                    }
                    "reminderHistory" -> {
                        val words = when (request.optString("language")) {
                            "tr" -> arrayOf("Hatırlatma geçmişi", "Kayıt yok", "Temizle", "Kapat", "Alarm", "Bildirim", "Engellendi", "Ses başladı", "Ses bitti", "Ses hatası", "Test")
                            "de" -> arrayOf("Erinnerungsverlauf", "Keine Einträge", "Löschen", "Schließen", "Alarm", "Benachrichtigung", "Blockiert", "Audio gestartet", "Audio beendet", "Audiofehler", "Test")
                            "ar" -> arrayOf("سجل التذكيرات", "لا توجد سجلات", "مسح", "إغلاق", "منبه", "إشعار", "محظور", "بدأ الصوت", "انتهى الصوت", "خطأ صوتي", "اختبار")
                            "en" -> arrayOf("Reminder history", "No entries", "Clear", "Close", "Alarm", "Notification posted", "Blocked", "Audio started", "Audio completed", "Audio error", "Test")
                            else -> arrayOf("Historique des rappels", "Aucun événement", "Effacer", "Fermer", "Alarme", "Notification envoyée", "Bloqué", "Audio démarré", "Audio terminé", "Erreur audio", "Test")
                        }
                        val events = ReminderHistory.read(this)
                        val keys = listOf("alarm", "notification", "blocked", "audio_start", "audio_end", "audio_error", "test")
                        val format = java.text.DateFormat.getDateTimeInstance()
                        val lines = (0 until events.length()).map { i ->
                            val event = events.getJSONObject(i)
                            val key = event.optString("event")
                            val index = keys.indexOf(key)
                            format.format(java.util.Date(event.optLong("at"))) + " · " +
                                (if (index >= 0) words[index + 4] else key) + " " + event.optString("detail")
                        }
                        AlertDialog.Builder(this).setTitle(words[0])
                            .setMessage(if (lines.isEmpty()) words[1] else lines.joinToString("\n"))
                            .setNeutralButton(words[2]) { _, _ -> ReminderHistory.clear(this) }
                            .setPositiveButton(words[3], null).show()
                        true
                    }
                    "testNotification" -> PrayerNotificationDiagnostics.sendTest(this)
                    "soundSettings" -> PrayerNotificationDiagnostics.openSettings(this)
                    "testReminderDelayed" -> {
                        val lang = request.optString("language")
                        val words = when (lang) {
                            "tr" -> arrayOf("60 saniye sonra test. Ekranı kilitleyin.", "Bildirim ve kesin alarm izinlerini kontrol edin.")
                            "de" -> arrayOf("Test in 60 Sekunden. Bildschirm sperren.", "Benachrichtigungs- und Alarmberechtigungen prüfen.")
                            "ar" -> arrayOf("اختبار بعد 60 ثانية. اقفل الشاشة.", "تحقق من أذونات الإشعارات والمنبهات الدقيقة.")
                            "en" -> arrayOf("Test in 60 seconds. Lock your screen.", "Check notification and exact alarm permissions.")
                            else -> arrayOf("Test dans 60 secondes. Verrouillez l’écran.", "Vérifiez les autorisations de notification et d’alarmes exactes.")
                        }
                        val ok = ReminderTestReceiver.schedule(this, lang)
                        AlertDialog.Builder(this).setMessage(words[if (ok) 0 else 1]).setPositiveButton("OK", null).show()
                        ok
                    }
                    "testReminder" -> {
                        val words = when (request.optString("language")) {
                            "tr" -> arrayOf("Bildirim testi", "Bu bir testtir, namaz vakti değildir.", "Bildirimler kapalı")
                            "de" -> arrayOf("Benachrichtigungstest", "Dies ist ein Test, keine Gebetszeit.", "Benachrichtigungen deaktiviert")
                            "ar" -> arrayOf("اختبار الإشعار", "هذا اختبار وليس وقت الصلاة.", "الإشعارات معطلة")
                            "en" -> arrayOf("Reminder test", "This is a test, not a prayer time.", "Notifications disabled")
                            else -> arrayOf("Test du rappel", "Ceci est un test, pas une heure de prière.", prayerDialogText("Notifications désactivées", "Notifications disabled", "Bildirimler kapalı", "Benachrichtigungen deaktiviert", "الإشعارات معطلة"))
                        }
                        if (!PrayerAlarms.notificationsAllowed(this)) {
                            AlertDialog.Builder(this).setMessage(words[2]).setPositiveButton("OK", null).show()
                            false
                        } else {
                            PrayerAlarms.ensureChannel(this)
                            val notification = androidx.core.app.NotificationCompat.Builder(this, "deen_prayer_reminders")
                                .setSmallIcon(R.drawable.deen_one_notification)
                                .setContentTitle(words[0]).setContentText(words[1]).setAutoCancel(true).build()
                            runCatching {
                                getSystemService(android.app.NotificationManager::class.java).notify(819, notification)
                                ReminderHistory.add(this, "test", "0 s")
                                if (getSharedPreferences("deen_native_prayers", MODE_PRIVATE).getBoolean("full_adhan", false)) {
                                    androidx.core.content.ContextCompat.startForegroundService(this,
                                        Intent(this, AdhanPlaybackService::class.java).setAction("play"))
                                }
                            }.isSuccess
                        }
                    }
                    "batterySettings" -> {
                        val words = when (request.optString("language")) {
                            "tr" -> arrayOf("Pil tanılama", "Pil optimizasyonu etkin", "Pil optimizasyonundan muaf", "Arka plan kısıtlı", "Arka plan kısıtlaması algılanmadı", "Ayarlar", "Kapat")
                            "de" -> arrayOf("Akku-Diagnose", "Akkuoptimierung aktiv", "Von Akkuoptimierung ausgenommen", "Hintergrund eingeschränkt", "Keine Hintergrundeinschränkung erkannt", "Einstellungen", "Schließen")
                            "ar" -> arrayOf("تشخيص البطارية", "تحسين البطارية مفعل", "مستثنى من تحسين البطارية", "الخلفية مقيدة", "لم يتم اكتشاف قيود الخلفية", "الإعدادات", "إغلاق")
                            "en" -> arrayOf("Battery diagnostics", "Battery optimization active", "Exempt from battery optimization", "Background restricted", "No background restriction detected", "Settings", "Close")
                            else -> arrayOf("Diagnostic batterie", "Optimisation de batterie active", "Exempté de l’optimisation", "Arrière-plan restreint", "Aucune restriction d’arrière-plan détectée", "Paramètres", "Fermer")
                        }
                        val power = getSystemService(android.os.PowerManager::class.java)
                        val activity = getSystemService(android.app.ActivityManager::class.java)
                        val optimized = !power.isIgnoringBatteryOptimizations(packageName)
                        val restricted = if (Build.VERSION.SDK_INT >= 28) activity.isBackgroundRestricted else null
                        val message = words[if (optimized) 1 else 2] +
                            (if (restricted == null) "" else "\n" + words[if (restricted) 3 else 4])
                        AlertDialog.Builder(this).setTitle(words[0]).setMessage(message)
                            .setPositiveButton(words[5]) { _, _ ->
                                runCatching { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + packageName))) }
                            }.setNegativeButton(words[6], null).show()
                        true
                    }
                    "prayerModes" -> {
                        val prefs = getSharedPreferences("deen_native_prayers", MODE_PRIVATE)
                        val words = when (request.optString("language")) {
                            "tr" -> arrayOf("Namaz hatırlatmaları", "Varsayılan", "Bildirim", "Ezan", "Titreşim", "Kapalı", "Kaydet", "İptal")
                            "de" -> arrayOf("Gebetserinnerungen", "Standard", "Benachrichtigung", "Adhan", "Vibration", "Aus", "Speichern", "Abbrechen")
                            "ar" -> arrayOf("تذكيرات الصلاة", "افتراضي", "إشعار", "أذان", "اهتزاز", "إيقاف", "حفظ", "إلغاء")
                            "en" -> arrayOf("Prayer reminders", "Default", "Notification", "Adhan", "Vibration", "Off", "Save", "Cancel")
                            else -> arrayOf("Rappels par prière", "Par défaut", "Notification", "Adhan", "Vibration", "Désactivé", "Enregistrer", "Annuler")
                        }
                        val layout = android.widget.LinearLayout(this).apply { orientation = android.widget.LinearLayout.VERTICAL; setPadding(32, 16, 32, 16) }
                        val choices = PrayerReminderMode.prayers.map { prayer ->
                            layout.addView(android.widget.TextView(this).apply { text = prayer })
                            android.widget.Spinner(this).apply {
                                adapter = android.widget.ArrayAdapter(this@MainActivity, android.R.layout.simple_spinner_dropdown_item, words.slice(1..5))
                                setSelection(prefs.getInt("mode_" + prayer, 0).coerceIn(0, 4))
                                layout.addView(this)
                            }
                        }
                        val scroll = android.widget.ScrollView(this).apply { addView(layout) }
                        AlertDialog.Builder(this).setTitle(words[0]).setView(scroll)
                            .setPositiveButton(words[6]) { _, _ ->
                                val edit = prefs.edit()
                                PrayerReminderMode.prayers.forEachIndexed { i, prayer -> edit.putInt("mode_" + prayer, choices[i].selectedItemPosition) }
                                edit.apply()
                                refreshReminderStatusInWebView()
                            }.setNegativeButton(words[7], null).show()
                        true
                    }
                    "adhanVolume" -> {
                        val prefs = getSharedPreferences("deen_native_prayers", MODE_PRIVATE)
                        val words = when (request.optString("language")) {
                            "tr" -> arrayOf("Ezan sesi", "Kaydet", "İptal")
                            "de" -> arrayOf("Adhan-Lautstärke", "Speichern", "Abbrechen")
                            "ar" -> arrayOf("مستوى صوت الأذان", "حفظ", "إلغاء")
                            "en" -> arrayOf("Adhan volume", "Save", "Cancel")
                            else -> arrayOf("Volume de l’Adhan", "Enregistrer", "Annuler")
                        }
                        val layout = android.widget.LinearLayout(this).apply {
                            orientation = android.widget.LinearLayout.VERTICAL
                            setPadding(48, 24, 48, 24)
                        }
                        val value = android.widget.TextView(this)
                        val slider = android.widget.SeekBar(this).apply {
                            max = 100
                            progress = prefs.getInt("adhan_volume", 100).coerceIn(0, 100)
                        }
                        value.text = slider.progress.toString() + "%"
                        slider.setOnSeekBarChangeListener(object : android.widget.SeekBar.OnSeekBarChangeListener {
                            override fun onProgressChanged(bar: android.widget.SeekBar?, progress: Int, fromUser: Boolean) {
                                value.text = progress.toString() + "%"
                            }
                            override fun onStartTrackingTouch(bar: android.widget.SeekBar?) {}
                            override fun onStopTrackingTouch(bar: android.widget.SeekBar?) {}
                        })
                        layout.addView(value)
                        layout.addView(slider)
                        AlertDialog.Builder(this).setTitle(words[0]).setView(layout)
                            .setPositiveButton(words[1]) { _, _ -> prefs.edit().putInt("adhan_volume", slider.progress).apply() }
                            .setNegativeButton(words[2], null).show()
                        true
                    }
                    "adhanSettings" -> {
                        val prefs = getSharedPreferences("deen_native_prayers", MODE_PRIVATE)
                        val lang = request.optString("language")
                        val words = when (lang) {
                            "tr" -> arrayOf("Namaz hatırlatıcı sesi", "Normal bildirim", "Tam ezan", "İptal")
                            "de" -> arrayOf("Gebetserinnerungston", "Normale Benachrichtigung", "Vollständiger Adhan", "Abbrechen")
                            "ar" -> arrayOf("صوت تذكير الصلاة", "إشعار عادي", "الأذان الكامل", "إلغاء")
                            "en" -> arrayOf("Prayer reminder sound", "Standard notification", "Full Adhan", "Cancel")
                            else -> arrayOf("Son du rappel de prière", "Notification classique", "Adhan complet", "Annuler")
                        }
                        val labels = when (lang) {
                            "tr" -> arrayOf("Dinle", "Kaydet", "Ses kullanılamıyor")
                            "de" -> arrayOf("Anhören", "Speichern", "Audio nicht verfügbar")
                            "ar" -> arrayOf("استماع", "حفظ", "الصوت غير متاح")
                            "en" -> arrayOf("Preview", "Save", "Audio unavailable")
                            else -> arrayOf("Écouter", "Enregistrer", "Audio indisponible")
                        }
                        val customLabel = when (lang) {
                            "tr" -> "Kendi ezanını içe aktar"
                            "de" -> "Eigenen Adhan importieren"
                            "ar" -> "استيراد أذان خاص"
                            "en" -> "Import personal Adhan"
                            else -> "Importer mon Adhan"
                        }
                        val offlineWords = when (lang) {
                            "tr" -> arrayOf("Çevrimdışı hazır", "İndirilebilir")
                            "de" -> arrayOf("Offline verfügbar", "Download verfügbar")
                            "ar" -> arrayOf("متاح دون إنترنت", "قابل للتنزيل")
                            "en" -> arrayOf("Offline ready", "Available to download")
                            else -> arrayOf("Disponible hors connexion", "À télécharger")
                        }
                        val voiceLabels = AdhanVoices.labels(words[2]).mapIndexed { index, label ->
                            label + " · " + offlineWords[if (AdhanCache.isOfflineReady(this, index)) 0 else 1]
                        }.toTypedArray()
                        val customChoice = AdhanVoices.COUNT + 1
                        val replaceChoice = customChoice + 1
                        val existingCustom = AdhanCache.hasCustom(this)
                        val replaceLabel = when (lang) {
                            "tr" -> "Kişisel ezanı değiştir"
                            "de" -> "Eigenen Adhan ersetzen"
                            "ar" -> "استبدال الأذان الخاص"
                            "en" -> "Replace personal Adhan"
                            else -> "Remplacer mon Adhan"
                        }
                        var selected = if (!prefs.getBoolean("full_adhan", false)) 0 else if (prefs.getInt("adhan_voice", 0) == AdhanCache.CUSTOM) customChoice else prefs.getInt("adhan_voice", 0).coerceIn(0, AdhanVoices.COUNT - 1) + 1
                        var preview: android.media.MediaPlayer? = null
                        fun releasePreview() { preview?.release(); preview = null }
                        val dialog = AlertDialog.Builder(this).setTitle(words[0])
                            .setSingleChoiceItems(arrayOf(words[1]) + voiceLabels + arrayOf(customLabel) + (if (existingCustom) arrayOf(replaceLabel) else emptyArray<String>()), selected) { _, which ->
                                releasePreview()
                                selected = which
                            }
                            .setNeutralButton(labels[0], null)
                            .setPositiveButton(labels[1]) { _, _ ->
                                if (selected == customChoice && existingCustom) {
                                    prefs.edit().putBoolean("full_adhan", true).putInt("adhan_voice", AdhanCache.CUSTOM).apply()
                                    return@setPositiveButton
                                }
                                if (selected == customChoice || selected == replaceChoice) {
                                    startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                                        setType("audio/*")
                                        addCategory(Intent.CATEGORY_OPENABLE)
                                    }, 1488)
                                    return@setPositiveButton
                                }
                                prefs.edit().putBoolean("full_adhan", selected != 0)
                                    .putInt("adhan_voice", (selected - 1).coerceIn(0, AdhanVoices.COUNT - 1)).apply()
                                if (selected == 0) stopService(Intent(this, AdhanPlaybackService::class.java))
                                else {
                                    val index = selected - 1
                                    val app = applicationContext
                                    val messages = when (lang) {
                                        "tr" -> arrayOf("Ezan çevrimdışı hazır", "İndirme başarısız")
                                        "de" -> arrayOf("Adhan offline verfügbar", "Download fehlgeschlagen")
                                        "ar" -> arrayOf("الأذان متاح دون إنترنت", "فشل التنزيل")
                                        "en" -> arrayOf("Adhan ready offline", "Download failed")
                                        else -> arrayOf("Adhan disponible hors connexion", "Téléchargement impossible")
                                    }
                                    Thread {
                                        val ok = AdhanCache.download(app, index)
                                        runOnUiThread {
                                            android.widget.Toast.makeText(app, messages[if (ok) 0 else 1], android.widget.Toast.LENGTH_LONG).show()
                                        }
                                    }.start()
                                }
                            }
                            .setNegativeButton(words[3], null).create()
                        dialog.setOnDismissListener { releasePreview() }
                        dialog.show()
                        val fajrWords = when (lang) {
                            "tr" -> arrayOf("Sabah ezanı", "Genel ezanı kullan")
                            "de" -> arrayOf("Fajr-Adhan", "Standard-Adhan verwenden")
                            "ar" -> arrayOf("أذان الفجر", "استخدام الأذان العام")
                            "en" -> arrayOf("Fajr Adhan", "Use general Adhan")
                            else -> arrayOf("Adhan du Fajr", "Utiliser l’Adhan général")
                        }
                        val fajrButton = Button(this).apply {
                            text = fajrWords[0]
                            setOnClickListener {
                                releasePreview()
                                val choices = listOf(-1) + (0 until AdhanVoices.COUNT).toList() +
                                    (if (AdhanCache.hasCustom(this@MainActivity)) listOf(AdhanCache.CUSTOM) else emptyList())
                                val names = arrayOf(fajrWords[1]) + voiceLabels +
                                    (if (AdhanCache.hasCustom(this@MainActivity)) arrayOf(customLabel) else emptyArray<String>())
                                var choice = choices.indexOf(prefs.getInt("adhan_fajr_voice", -1)).coerceAtLeast(0)
                                AlertDialog.Builder(this@MainActivity).setTitle(fajrWords[0])
                                    .setSingleChoiceItems(names, choice) { _, which -> choice = which }
                                    .setPositiveButton(labels[1]) { _, _ ->
                                        val voice = choices[choice]
                                        prefs.edit().putInt("adhan_fajr_voice", voice).apply()
                                        if (voice in 0 until AdhanVoices.COUNT) {
                                            val app = applicationContext
                                            Thread {
                                                val ok = AdhanCache.download(app, voice)
                                                val message = when (lang) {
                                                    "tr" -> if (ok) "Ezan çevrimdışı hazır" else "İndirme başarısız"
                                                    "de" -> if (ok) "Adhan offline verfügbar" else "Download fehlgeschlagen"
                                                    "ar" -> if (ok) "الأذان متاح دون إنترنت" else "فشل التنزيل"
                                                    "en" -> if (ok) "Adhan ready offline" else "Download failed"
                                                    else -> if (ok) "Adhan disponible hors connexion" else "Téléchargement impossible"
                                                }
                                                runOnUiThread {
                                                    android.widget.Toast.makeText(app, message, android.widget.Toast.LENGTH_LONG).show()
                                                }
                                            }.start()
                                        }
                                    }.setNegativeButton(words[3], null).show()
                            }
                        }
                        dialog.listView.addFooterView(fajrButton, null, false)
                        dialog.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener {
                            if (preview != null) { releasePreview() }
                            else if (selected > 0 && selected != replaceChoice && (selected != customChoice || existingCustom)) {
                                try {
                                    val player = android.media.MediaPlayer()
                                    preview = player
                                    player.setAudioAttributes(android.media.AudioAttributes.Builder()
                                        .setUsage(android.media.AudioAttributes.USAGE_MEDIA).build())
                                    val gain = prefs.getInt("adhan_volume", 100).coerceIn(0, 100) / 100f
                                    player.setVolume(gain, gain)
                                    player.setDataSource(AdhanCache.source(this, if (selected == customChoice) AdhanCache.CUSTOM else selected - 1))
                                    player.setOnPreparedListener { if (preview === it && dialog.isShowing) it.start() }
                                    player.setOnCompletionListener { if (preview === it) releasePreview() }
                                    player.setOnErrorListener { _, _, _ ->
                                        releasePreview()
                                        android.widget.Toast.makeText(this, labels[2], android.widget.Toast.LENGTH_SHORT).show()
                                        true
                                    }
                                    player.prepareAsync()
                                } catch (_: Exception) {
                                    releasePreview()
                                    android.widget.Toast.makeText(this, labels[2], android.widget.Toast.LENGTH_SHORT).show()
                                }
                            }
                        }
                        true
                    }
                    "status" -> true
                    else -> false
                }
                replyProxy.postMessage(
                    JSONObject().put("type", type ?: "")
                        .put("ok", success)
                        .put("enabled", PrayerScheduleCoordinator.isEnabled(this))
                        .put("hasSchedule", PrayerScheduleCoordinator.hasSchedule(this))
                        .put("notificationPermissionGranted",
                            PrayerAlarms.notificationsAllowed(this))
                        .put("exactAlarmsAllowed", PrayerAlarms.exactAlarmsAllowed(this))
                        .put("soundControlsAvailable", true)
                        .put("sound", PrayerNotificationDiagnostics.soundState(this))
                        .put("delivery", PrayerNotificationDiagnostics.deliveryState(this))
                        .toString()
                )
            }
        }

        eventReminderBridge = EventReminderBridge(this, webView) { isTrustedPrayerPage() }.also { it.attach() }
        EventReminders.reschedule(this)
        dhikrReminderBridge = DhikrReminderBridge(this, webView) { isTrustedPrayerPage() }.also { it.attach() }
        trainingReminderBridge = TrainingReminderBridge(this, webView) { isTrustedPrayerPage() }.also { it.attach() }
        privateFileBridge = PrivateFileBridge(this, webView) { isTrustedPrayerPage() }.also { it.attach() }
        quranMediaBridge = QuranMediaBridge(this, webView) { isTrustedPrayerPage() }.also { it.attach() }
        nativeRecitationBridge = NativeRecitationBridge(this, webView, { isTrustedPrayerPage() },
            { !microphoneSlot.inFlight && !locationSlot.inFlight }).also { it.attach() }

        // Rotation is handled in place; other configuration changes or process
        // recreation still use WebView history. Recover if no history was saved.
        val recovering = savedInstanceState?.getBoolean(RENDERER_RECOVERY) == true
        val pendingCallback = savedInstanceState?.getString(RENDERER_RECOVERY_URL)
        if (pendingCallback != null) webView.loadUrl(pendingCallback)
        else if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            // A one-time sign-in code already used by the lost page is not replayed.
            val callback = if (recovering) null else oauthCallbackUrl(intent?.data)
            webView.loadUrl(callback ?: "https://demirerol35-max.github.io/Denn-one/vision.html")
        }
        if (savedInstanceState == null) {
            // The native permission must not depend on browser Notification API
            // support or on the user discovering the reminders panel.
            webView.post { offerFirstRunNotificationConsent() }
        }
    }

    // OAuth returns through a dedicated Android deep link. Only an authorization
    // code or OAuth error is forwarded to the trusted Noor Al-Imene page; never tokens.
    private fun oauthCallbackUrl(uri: Uri?): String? {
        if (uri?.scheme != "deenone" || uri.host != "auth" || uri.path != "/callback") return null
        if (uri.encodedAuthority != "auth" || uri.encodedPath != "/callback" || uri.fragment != null) return null
        val allowed = setOf("code", "error", "error_code", "error_description")
        if (uri.queryParameterNames.any { it !in allowed }) return null
        if (uri.queryParameterNames.any { uri.getQueryParameters(it).size != 1 }) return null
        val code = uri.getQueryParameter("code")
        val error = uri.getQueryParameter("error")
        if ((code.isNullOrBlank()) == (error.isNullOrBlank())) return null
        val builder = Uri.parse("https://demirerol35-max.github.io/Denn-one/vision.html").buildUpon()
        uri.queryParameterNames.forEach { key ->
            uri.getQueryParameter(key)?.let { builder.appendQueryParameter(key, it) }
        }
        return builder.build().toString()
    }

    override fun onNewIntent(newIntent: Intent) {
        super.onNewIntent(newIntent)
        setIntent(newIntent)
        openQuranFromNotification()
        oauthCallbackUrl(newIntent.data)?.let { callback ->
            if (rendererLost) recoveryUrl = callback
            else if (::webView.isInitialized) webView.loadUrl(callback)
        }
    }

    private fun openQuranFromNotification() {
        if (::webView.isInitialized && isTrustedPrayerPage() && intent?.getBooleanExtra("openTraining", false) == true) {
            webView.evaluateJavascript("(function(){const tab=document.querySelector('[data-tab=self-training]');const panel=document.getElementById('deen-review-plan');if(!tab||!panel)return false;tab.click();panel.open=true;return true})()") { result ->
                if(result=="true")intent?.removeExtra("openTraining")
            }
        }
        if (::webView.isInitialized && isTrustedPrayerPage() && intent?.getBooleanExtra("openDhikr", false) == true) {
            intent.removeExtra("openDhikr")
            webView.evaluateJavascript("document.querySelector('[data-tab=duas]')?.click();document.getElementById('deen-dhikr-routines')?.setAttribute('open','')", null)
        }
        if (::webView.isInitialized && isTrustedPrayerPage() && intent?.getBooleanExtra("openEvents", false) == true) {
            intent.removeExtra("openEvents")
            webView.evaluateJavascript("document.querySelector('[data-tab=events]')?.click()", null)
        }
        if (::webView.isInitialized && isTrustedPrayerPage() && intent?.getBooleanExtra("openQuran", false) == true) {
            intent.removeExtra("openQuran")
            webView.evaluateJavascript("document.querySelector('[data-tab=quran]')?.click()", null)
        }
    }

    private fun offerFirstRunNotificationConsent() {
        if (Build.VERSION.SDK_INT < 33 ||
            PrayerAlarms.appNotificationsAllowed(this)) return
        val prefs = getSharedPreferences("deen_native_prayers", MODE_PRIVATE)
        if (prefs.getBoolean("notification_onboarding_shown", false)) return
        AlertDialog.Builder(this)
            .setTitle(prayerDialogText("Notifications des cinq prières", "Five daily prayer notifications", "Beş vakit namaz bildirimleri", "Benachrichtigungen für die fünf Gebete", "إشعارات الصلوات الخمس"))
            .setMessage(prayerDialogText("Veux-tu recevoir les rappels des cinq prières, même lorsque Noor Al-Imene est fermée ? Android va te demander l'autorisation des notifications.", "Receive reminders for the five prayers even when Noor Al-Imene is closed? Android will ask for notification permission.", "Noor Al-Imene kapalıyken de beş vakit namaz hatırlatmaları almak ister misin? Android bildirim izni isteyecek.", "Möchtest du auch bei geschlossener App Gebetserinnerungen erhalten? Android fragt nach der Benachrichtigungsberechtigung.", "هل تريد تلقي تذكيرات الصلوات الخمس حتى عند إغلاق التطبيق؟ سيطلب أندرويد إذن الإشعارات."))
            .setNegativeButton(prayerDialogText("Plus tard", "Later", "Daha sonra", "Später", "لاحقًا")) { _, _ ->
                // Keep the onboarding available at the next launch if postponed.
            }
            .setPositiveButton(prayerDialogText("Autoriser", "Allow", "İzin ver", "Erlauben", "سماح")) { _, _ ->
                prefs.edit().putBoolean("notification_onboarding_shown", true).apply()
                notificationConsentPending = true
                requestPermissions(
                    arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                    notificationRequestCode
                )
            }
            .show()
    }

    private fun hasLocationPermission(): Boolean =
        checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

    private fun isTrustedMicrophoneRequest(request: PermissionRequest): Boolean {
        val origin = request.origin
        return isTrustedPrayerPage() && origin.scheme == "https" &&
            origin.host == "demirerol35-max.github.io" && origin.port == -1 &&
            origin.userInfo == null &&
            request.resources.contentEquals(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
    }

    private fun isTrustedPrayerPage(): Boolean {
        val page = runCatching { Uri.parse(webView.url ?: "") }.getOrNull()
        return page?.scheme == "https" &&
            page.host == "demirerol35-max.github.io" &&
            page.path == "/Denn-one/vision.html" &&
            page.port == -1 &&
            page.userInfo == null
    }

    private fun showNotificationSettingsDialog() {
        AlertDialog.Builder(this)
            .setTitle(prayerDialogText("Notifications désactivées", "Notifications disabled", "Bildirimler kapalı", "Benachrichtigungen deaktiviert", "الإشعارات معطلة"))
            .setMessage(prayerDialogText("Les notifications de Noor Al-Imene sont bloquées. Autorise-les dans les paramètres Android pour recevoir les rappels de prière.", "Noor Al-Imene notifications are blocked. Allow them in Android settings to receive prayer reminders.", "Noor Al-Imene bildirimleri engellendi. Namaz hatırlatmaları için Android ayarlarından izin ver.", "Noor Al-Imene-Benachrichtigungen sind blockiert. Erlaube sie in den Android-Einstellungen.", "إشعارات Noor Al-Imene محظورة. اسمح بها في إعدادات أندرويد لتلقي تذكيرات الصلاة."))
            .setNegativeButton(prayerDialogText("Plus tard", "Later", "Daha sonra", "Später", "لاحقًا"), null)
            .setPositiveButton(prayerDialogText("Ouvrir les paramètres", "Open settings", "Ayarları aç", "Einstellungen öffnen", "فتح الإعدادات")) { _, _ ->
                runCatching {
                    startActivity(
                        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                            .putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                    )
                }.onFailure {
                    runCatching {
                        startActivity(
                            Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
                                .setData(Uri.parse("package:$packageName"))
                        )
                    }.onFailure {
                        AlertDialog.Builder(this)
                            .setMessage(prayerDialogText("Ouvre les paramètres Android, puis Applications, Noor Al-Imene et Notifications.", "Open Android settings, then Apps, Noor Al-Imene and Notifications.", "Android ayarlarında Uygulamalar, Noor Al-Imene ve Bildirimler bölümünü aç.", "Öffne Android-Einstellungen, dann Apps, Noor Al-Imene und Benachrichtigungen.", "افتح إعدادات أندرويد ثم التطبيقات وNoor Al-Imene والإشعارات."))
                            .setPositiveButton("OK", null)
                            .show()
                    }
                }
            }
            .show()
    }

    private fun offerExactAlarmPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
            PrayerAlarms.exactAlarmsAllowed(this)) return
        AlertDialog.Builder(this)
            .setTitle(prayerDialogText("Rappels de prière à l'heure", "On-time prayer reminders", "Zamanında namaz hatırlatmaları", "Pünktliche Gebetserinnerungen", "تذكيرات الصلاة في وقتها"))
            .setMessage(prayerDialogText("Android limite actuellement les alarmes exactes. Les rappels peuvent arriver en retard. Tu peux autoriser les alarmes et rappels dans les paramètres pour améliorer leur ponctualité.", "Android currently restricts exact alarms. Reminders may arrive late. Allow alarms and reminders in settings to improve punctuality.", "Android kesin alarmları kısıtlıyor. Hatırlatmalar gecikebilir. Ayarlardan alarmlara ve hatırlatıcılara izin verebilirsin.", "Android beschränkt exakte Alarme. Erinnerungen können verspätet sein. Erlaube Alarme und Erinnerungen in den Einstellungen.", "يقيّد أندرويد المنبهات الدقيقة. قد تتأخر التذكيرات. يمكنك السماح بالمنبهات والتذكيرات في الإعدادات."))
            .setNegativeButton(prayerDialogText("Plus tard", "Later", "Daha sonra", "Später", "لاحقًا"), null)
            .setPositiveButton(prayerDialogText("Ouvrir les paramètres", "Open settings", "Ayarları aç", "Einstellungen öffnen", "فتح الإعدادات")) { _, _ ->
                runCatching {
                    startActivity(
                        Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM)
                            .setData(Uri.parse("package:$packageName"))
                    )
                }.onFailure {
                    AlertDialog.Builder(this)
                        .setMessage(prayerDialogText("Ouvre les paramètres Android, puis autorise les alarmes et rappels pour Noor Al-Imene.", "Open Android settings and allow alarms and reminders for Noor Al-Imene.", "Android ayarlarını aç ve Noor Al-Imene için alarmlara ve hatırlatıcılara izin ver.", "Öffne die Android-Einstellungen und erlaube Alarme und Erinnerungen für Noor Al-Imene.", "افتح إعدادات أندرويد واسمح بالمنبهات والتذكيرات لتطبيق Noor Al-Imene."))
                        .setPositiveButton("OK", null)
                        .show()
                }
            }
            .show()
    }

    private fun refreshReminderStatusInWebView() {
        if (rendererLost) return
        // The web layer listens for focus and asks the native bridge for status.
        // Never claim reminders are active before Android has handled consent.
        webView.evaluateJavascript("window.dispatchEvent(new Event('focus'))", null)
    }

    override fun onRequestPermissionsResult(
        requestCode: Int, permissions: Array<out String>, grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == TrainingReminderBridge.REQUEST) { trainingReminderBridge?.permissionResult(); return }
        if (requestCode == DhikrReminderBridge.REQUEST) { dhikrReminderBridge?.permissionResult(); return }
        if (requestCode == EventReminderBridge.REQUEST) { eventReminderBridge?.permissionResult(); return }
        if (requestCode == NativeRecitationBridge.REQUEST) { nativeRecitationBridge?.permissionResult(); return }
        if (requestCode == microphoneRequestCode) {
            val request = microphoneSlot.complete()
            if (request != null) {
                if (grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED &&
                    checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED &&
                    isTrustedMicrophoneRequest(request)) {
                    request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                } else request.deny()
            }
            return
        }
        if (requestCode == notificationRequestCode) {
            if (notificationConsentPending) {
                if (grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED &&
                    PrayerAlarms.appNotificationsAllowed(this)) {
                    PrayerScheduleCoordinator.setEnabled(this, true)
                    offerExactAlarmPermission()
                } else {
                    AlertDialog.Builder(this)
                        .setTitle(prayerDialogText("Notifications non autorisées", "Notifications not permitted", "Bildirim izni verilmedi", "Benachrichtigungen nicht erlaubt", "الإشعارات غير مسموحة"))
                        .setMessage(prayerDialogText("Les rappels de prière restent désactivés. Tu pourras autoriser les notifications de Noor Al-Imene dans les paramètres Android.", "Prayer reminders remain disabled. You can allow Noor Al-Imene notifications in Android settings.", "Namaz hatırlatmaları kapalı kalır. Android ayarlarından Noor Al-Imene bildirimlerine izin verebilirsin.", "Gebetserinnerungen bleiben deaktiviert. Du kannst Noor Al-Imene-Benachrichtigungen in den Android-Einstellungen erlauben.", "تبقى تذكيرات الصلاة معطلة. يمكنك السماح بإشعارات Noor Al-Imene في إعدادات أندرويد."))
                        .setPositiveButton(prayerDialogText("Compris", "Got it", "Anladım", "Verstanden", "فهمت"), null)
                        .show()
                }
            }
            refreshReminderStatusInWebView()
            notificationConsentPending = false
            return
        }
        if (requestCode != locationRequestCode) return
        locationSlot.complete()?.let { (origin, callback) ->
            // The user may have navigated away while Android displayed the
            // permission prompt. Never grant location to a different page.
            callback.invoke(
                origin,
                hasLocationPermission() && isTrustedPrayerPage(),
                false
            )
        }
    }

    /**
     * Android ends the WebView renderer first when memory is short. The page,
     * and anything it was listening to, is gone; browser storage and native
     * preferences are not. Rebuild through the normal activity recreation, only
     * while visible, so a phone short of memory is not loaded in the background.
     * Nothing here starts a microphone or a recitation.
     */
    private fun recoverFromRendererLoss(view: WebView) {
        if (rendererLost || view !== webView) return
        rendererLost = true
        // The page can no longer ask for its own recording to stop.
        nativeRecitationBridge?.cancel()
        finishOpeningImmersive()
        // Navigation history lives in this process; read it before destroy().
        recoveryState = Bundle().also { state -> runCatching { view.saveState(state) } }
        (view.parent as? android.view.ViewGroup)?.removeView(view)
        view.destroy()
        if (isFinishing || isDestroyed) return
        if (!rendererRecovery.allow(android.os.SystemClock.elapsedRealtime())) showRendererNotice()
        else if (started) recreate()
    }

    /** Repeated losses: stop reloading automatically and let the user decide. */
    private fun showRendererNotice() {
        rendererRetryNeeded = true
        val notice = offlineNotice as LinearLayout
        (notice.getChildAt(0) as TextView).text = prayerDialogText("L’affichage s’est arrêté plusieurs fois. Ferme quelques applications puis réessaie. Ta progression enregistrée est conservée.", "The display stopped several times. Close some apps, then try again. Your saved progress is kept.", "Görüntü birkaç kez durdu. Bazı uygulamaları kapatıp yeniden dene. Kaydedilen ilerlemen korunur.", "Die Anzeige wurde mehrmals beendet. Schließe einige Apps und versuche es erneut. Dein gespeicherter Fortschritt bleibt erhalten.", "توقف العرض عدة مرات. أغلق بعض التطبيقات ثم حاول مجددًا. تقدمك المحفوظ باقٍ.")
        (notice.getChildAt(1) as Button).apply {
            text = prayerDialogText("Réessayer", "Try again", "Yeniden dene", "Erneut versuchen", "إعادة المحاولة")
            setOnClickListener { recreate() }
        }
        notice.visibility = View.VISIBLE
    }
    private var rendererRetryNeeded = false

    override fun onStart() {
        super.onStart()
        started = true
        if (rendererLost && !rendererRetryNeeded) recreate()
    }

    override fun onStop() {
        started = false
        super.onStop()
    }

    override fun onPause() {
        finishOpeningImmersive()
        nativeRecitationBridge?.pause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        nativeRecitationBridge?.resume()
        DhikrReminders.reschedule(this)
        TrainingReminders.reschedule(this)
        // Refresh the visible channel label after an Android language change.
        PrayerAlarms.ensureChannel(this)
        // Re-evaluate the stored local date and restore today's alarms after
        // returning from Android settings or a period in the background.
        PrayerScheduleCoordinator.restore(this)
        if (::webView.isInitialized) refreshReminderStatusInWebView()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        // Keep the existing WebView, DOM, history, media and permission bridges.
        // Android relays the new viewport to it; refresh system-bar/cutout insets.
        if (::webView.isInitialized) {
            androidx.core.view.ViewCompat.requestApplyInsets(webView.parent as? View ?: webView)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        if (rendererLost) {
            recoveryState?.let { outState.putAll(it) }
            outState.putBoolean(RENDERER_RECOVERY, true)
            recoveryUrl?.let { outState.putString(RENDERER_RECOVERY_URL, it) }
        } else if (::webView.isInitialized) webView.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    private var backDispatchPending = false

    @Deprecated("Legacy Android back navigation")
    override fun onBackPressed() {
        if (backDispatchPending) return
        if (!::webView.isInitialized || !isTrustedPrayerPage()) {
            performLegacyBack()
            return
        }
        backDispatchPending = true
        // The trusted document knows which overlay or internal page is visible.
        // Do not invoke JS on other origins or the legal/support pages.
        webView.evaluateJavascript("(function(){try{return typeof window.deenNavigateBack==='function'?window.deenNavigateBack():'fallback'}catch(e){return 'fallback'}})()") { result ->
            backDispatchPending = false
            if (isFinishing || isDestroyed) return@evaluateJavascript
            when (result) {
                "\"handled\"" -> Unit
                "\"root\"" -> performSystemBack()
                else -> performLegacyBack()
            }
        }
    }

    @Suppress("DEPRECATION")
    private fun performSystemBack() { super.onBackPressed() }

    private fun performLegacyBack() {
        if (::webView.isInitialized && webView.canGoBack()) webView.goBack() else performSystemBack()
    }

    override fun onDestroy() {
        fileSelection?.onReceiveValue(null)
        fileSelection = null
        privateFileBridge?.close()
        eventReminderBridge?.close()
        dhikrReminderBridge?.close()
        trainingReminderBridge?.close()
        microphoneSlot.cancel()?.deny()
        locationSlot.cancel()?.let { (origin, callback) -> callback.invoke(origin, false, false) }
        nativeRecitationBridge?.close()
        quranMediaBridge?.close()
        webView.destroy()
        super.onDestroy()
    }

    companion object {
        private const val RENDERER_RECOVERY = "noorRendererRecovery"
        private const val RENDERER_RECOVERY_URL = "noorRendererRecoveryUrl"
        // Shared by successive activities: recreation must not reset the count.
        internal val rendererRecovery = RendererRecoveryPolicy()
    }
}
