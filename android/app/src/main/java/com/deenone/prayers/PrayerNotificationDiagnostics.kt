package com.deenone.prayers

import android.app.Activity
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.os.SystemClock
import android.provider.Settings
import androidx.core.app.NotificationCompat
import org.json.JSONObject

/** The ordinary prayer notification, not the full Adhan media playback. */
internal object PrayerNotificationDiagnostics {
    const val TEST_NOTIFICATION_ID = 821
    private var lastTestAt: Long? = null

    fun soundState(context: Context): JSONObject = runCatching {
        val audio = context.getSystemService(AudioManager::class.java)
        val manager = context.getSystemService(NotificationManager::class.java)
        val channel = manager.getNotificationChannel(PrayerAlarms.CHANNEL)
        val filter = manager.currentInterruptionFilter
        JSONObject()
            .put("channelSoundEnabled", channel != null &&
                channel.importance >= NotificationManager.IMPORTANCE_DEFAULT &&
                !channel.sound?.toString().isNullOrBlank())
            .put("ringerMode", when (audio.ringerMode) {
                AudioManager.RINGER_MODE_NORMAL -> "normal"
                AudioManager.RINGER_MODE_VIBRATE -> "vibrate"
                AudioManager.RINGER_MODE_SILENT -> "silent"
                else -> "unknown"
            })
            .put("notificationVolume", audio.getStreamVolume(AudioManager.STREAM_NOTIFICATION))
            .put("doNotDisturb", when (filter) {
                NotificationManager.INTERRUPTION_FILTER_ALL -> false
                NotificationManager.INTERRUPTION_FILTER_PRIORITY,
                NotificationManager.INTERRUPTION_FILTER_ALARMS,
                NotificationManager.INTERRUPTION_FILTER_NONE -> true
                else -> JSONObject.NULL
            })
    }.getOrElse { JSONObject() }

    fun deliveryState(context: Context): JSONObject = runCatching {
        val modes = PrayerReminderMode.prayers.map { PrayerReminderMode.mode(context, it) }.filter { it != 4 }
        JSONObject()
            .put("appAllowed", PrayerAlarms.appNotificationsAllowed(context))
            .put("configuredCount", modes.size)
            .put("blockedCount", modes.count { !PrayerAlarms.notificationsAllowed(context, it) })
            .put("ordinaryTestAllowed", PrayerAlarms.notificationsAllowed(context))
    }.getOrElse { JSONObject() }

    // Only the explicit test button calls this. It never schedules a prayer,
    // changes consent, starts media playback or bypasses Android sound settings.
    @Synchronized
    fun sendTest(context: Context): Boolean {
        val now = SystemClock.elapsedRealtime()
        if (lastTestAt?.let { now - it < 5_000L } == true) return false
        return runCatching {
            PrayerAlarms.ensureChannel(context)
            if (!PrayerAlarms.notificationsAllowed(context)) return false
            val localized = PrayerAlarms.localizedContext(context)
            val (title, body) = testText(localized.resources.configuration.locales[0].language)
            val notification = NotificationCompat.Builder(context, PrayerAlarms.CHANNEL)
                .setSmallIcon(R.drawable.deen_one_notification)
                .setContentTitle(title)
                .setContentText(body)
                .setAutoCancel(true)
                .build()
            context.getSystemService(NotificationManager::class.java)
                .notify(TEST_NOTIFICATION_ID, notification)
            lastTestAt = now
            // The system accepted the post request; this does not prove sound
            // was audible or that Android actually presented the notification.
            runCatching { ReminderHistory.add(context, "test", "0 s") }
            true
        }.getOrDefault(false)
    }

    fun openSettings(activity: Activity): Boolean = runCatching {
        PrayerAlarms.ensureChannel(activity)
        val vibrationBlocked = PrayerReminderMode.prayers.any {
            PrayerReminderMode.mode(activity, it) == 3 && !PrayerAlarms.notificationsAllowed(activity, 3)
        }
        if (!PrayerAlarms.appNotificationsAllowed(activity) || vibrationBlocked) {
            activity.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, activity.packageName))
            return@runCatching true
        }
        activity.startActivity(
            Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, activity.packageName)
                .putExtra(Settings.EXTRA_CHANNEL_ID, PrayerAlarms.CHANNEL)
        )
        true
    }.getOrElse {
        runCatching {
            activity.startActivity(
                Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, activity.packageName)
            )
            true
        }.getOrDefault(false)
    }

    internal fun testText(language: String): Pair<String, String> = when (language) {
        "tr" -> "Bildirim testi" to "Bu bir testtir, namaz vakti değildir."
        "de" -> "Benachrichtigungstest" to "Dies ist ein Test, keine Gebetszeit."
        "ar" -> "اختبار الإشعار" to "هذا اختبار وليس وقت الصلاة."
        "en" -> "Reminder test" to "This is a test, not a prayer time."
        else -> "Test du rappel" to "Ceci est un test, pas une heure de prière."
    }
}
