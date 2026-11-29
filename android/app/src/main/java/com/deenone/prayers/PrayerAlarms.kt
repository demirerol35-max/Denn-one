package com.deenone.prayers

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.AudioManager
import android.provider.Settings
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import java.time.LocalDate
import java.time.LocalTime
import org.json.JSONObject

/**
 * Android-native prayer alarm foundation connected to the trusted WebView bridge.
 * Pass validated API prayer times and the API timezone; do not use device timezone.
 */
object PrayerAlarms {
    private const val CHANNEL = "deen_prayer_reminders"
    internal const val TEST_NOTIFICATION_ID = 2000000001
    private val prayers = listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")

    fun scheduleDay(
        context: Context,
        date: LocalDate,
        timezone: String,
        timings: Map<String, String>,
        notificationsEnabled: Boolean
    ) {
        val alarms = context.getSystemService(AlarmManager::class.java)
        for ((index, prayer) in prayers.withIndex()) {
            val pending = pending(context, index, prayer)
            alarms.cancel(pending)
            if (!notificationsEnabled) continue
            val time = timings[prayer]?.trim()?.take(5) ?: continue
            val localTime = runCatching { LocalTime.parse(time) }.getOrNull() ?: continue
            val at = PrayerInstant.epochMillis(date, localTime.toString(), timezone)
            if (at <= System.currentTimeMillis()) continue
            // PendingIntent identity ignores extras. Update the stored expected
            // timestamp so a late broadcast from an older location is rejected.
            val scheduledPending = pending(context, index, prayer, at)
            // Exact-alarm permission can be revoked between the check and scheduling.
            // Fall back to an inexact alarm instead of crashing the application.
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !alarms.canScheduleExactAlarms()) {
                    alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, scheduledPending)
                } else {
                    alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, scheduledPending)
                }
            } catch (_: SecurityException) {
                // A second permission/security failure must not crash scheduling.
                runCatching {
                    alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, scheduledPending)
                }
            }
        }
    }

    private fun pending(context: Context, index: Int, prayer: String, expectedAt: Long = 0L): PendingIntent =
        PendingIntent.getBroadcast(
            context, index,
            Intent(context, PrayerAlarmReceiver::class.java)
                .putExtra("prayer", prayer)
                .putExtra("expectedAt", expectedAt),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

    fun cancelAll(context: Context) {
        val alarms = context.getSystemService(AlarmManager::class.java)
        prayers.forEachIndexed { index, prayer -> alarms.cancel(pending(context, index, prayer)) }
    }

    fun ensureChannel(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(
                CHANNEL,
                context.getString(R.string.prayer_channel_name),
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = context.getString(R.string.prayer_channel_description)
                // Defaults for a new installation only. Android preserves the
                // user's existing channel sound, importance and vibration choice.
                setSound(Settings.System.DEFAULT_NOTIFICATION_URI,
                    AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                enableVibration(true)
            }
        )
    }

    fun exactAlarmsAllowed(context: Context): Boolean =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
            context.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()

    private fun weekRequestCode(date: LocalDate, index: Int): Int =
        Math.toIntExact(date.toEpochDay() * 10L + index + 100_000L)

    private fun weekPending(
        context: Context, date: LocalDate, index: Int, prayer: String, at: Long
    ): PendingIntent = PendingIntent.getBroadcast(
        context, weekRequestCode(date, index),
        Intent(context, PrayerAlarmReceiver::class.java)
            .putExtra("prayer", prayer)
            .putExtra("expectedAt", at)
            .putExtra("weekDate", date.toString()),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    fun cancelWeek(context: Context, days: List<LocalDate>) {
        val manager = context.getSystemService(AlarmManager::class.java)
        for (date in days) prayers.forEachIndexed { index, prayer ->
            manager.cancel(weekPending(context, date, index, prayer, 0L))
        }
    }

    fun scheduleWeek(context: Context, days: List<PrayerSchedulePayload.Schedule>, enabled: Boolean) {
        val manager = context.getSystemService(AlarmManager::class.java)
        for (day in days) {
            prayers.forEachIndexed { index, prayer ->
                val time = LocalTime.parse(day.timings.getValue(prayer))
                val at = PrayerInstant.epochMillis(day.date, time.toString(), day.timezone)
                val pending = weekPending(context, day.date, index, prayer, at)
                manager.cancel(pending)
                if (!enabled || at <= System.currentTimeMillis()) return@forEachIndexed
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !manager.canScheduleExactAlarms()) {
                        manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
                    } else {
                        manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
                    }
                } catch (_: SecurityException) {
                    // Keep processing other prayers even if this alarm is denied.
                    runCatching {
                        manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
                    }
                }
            }
        }
    }

    fun notificationsAllowed(context: Context): Boolean {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return false
        val manager = context.getSystemService(NotificationManager::class.java)
        if (!manager.areNotificationsEnabled()) return false
        val channel = manager.getNotificationChannel(CHANNEL)
        return channel == null || channel.importance != NotificationManager.IMPORTANCE_NONE
    }

    fun soundStatus(context: Context): JSONObject {
        ensureChannel(context)
        val manager = context.getSystemService(NotificationManager::class.java)
        val channel = manager.getNotificationChannel(CHANNEL)
        val audio = context.getSystemService(AudioManager::class.java)
        val mode = when (audio.ringerMode) {
            AudioManager.RINGER_MODE_NORMAL -> "normal"
            AudioManager.RINGER_MODE_VIBRATE -> "vibrate"
            AudioManager.RINGER_MODE_SILENT -> "silent"
            else -> "unknown"
        }
        val filter = manager.currentInterruptionFilter
        return JSONObject()
            .put("channelSoundEnabled", channel != null &&
                channel.importance >= NotificationManager.IMPORTANCE_DEFAULT && channel.sound != null)
            .put("ringerMode", mode)
            .put("notificationVolume", audio.getStreamVolume(AudioManager.STREAM_NOTIFICATION))
            .put("doNotDisturb", filter != NotificationManager.INTERRUPTION_FILTER_ALL &&
                filter != NotificationManager.INTERRUPTION_FILTER_UNKNOWN)
    }

    fun soundSettingsIntent(context: Context): Intent =
        Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
            .putExtra(Settings.EXTRA_CHANNEL_ID, CHANNEL)

    private fun notification(context: Context, title: String, body: String): NotificationCompat.Builder {
        val openApp = PendingIntent.getActivity(
            context, 0,
            Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra("openPrayer", true)
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        return NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.deen_one_notification)
            .setColor(0xFF075D55.toInt())
            .setContentTitle(title)
            .setContentText(body)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(openApp)
            .setAutoCancel(true)
    }

    /** A real notification on the prayer channel, without changing alarms or consent. */
    fun testNotification(context: Context): Boolean {
        if (!notificationsAllowed(context)) return false
        ensureChannel(context)
        val test = notification(context, context.getString(R.string.prayer_test_title),
            context.getString(R.string.prayer_test_body)).setTimeoutAfter(30_000L).build()
        return try {
            context.getSystemService(NotificationManager::class.java).notify(TEST_NOTIFICATION_ID, test)
            true
        } catch (_: SecurityException) { false }
    }

    internal fun notifyPrayer(context: Context, prayer: String) {
        if (!notificationsAllowed(context)) return
        ensureChannel(context)
        val localizedPrayer = when (prayer) {
            "Fajr" -> context.getString(R.string.prayer_fajr)
            "Dhuhr" -> context.getString(R.string.prayer_dhuhr)
            "Asr" -> context.getString(R.string.prayer_asr)
            "Maghrib" -> context.getString(R.string.prayer_maghrib)
            "Isha" -> context.getString(R.string.prayer_isha)
            else -> return
        }
        val notification = notification(context,
            context.getString(R.string.prayer_notification_title, localizedPrayer),
            context.getString(R.string.prayer_notification_body, localizedPrayer)).build()
        // Notification permission or channel settings may change between
        // the earlier check and posting. Avoid crashing the broadcast receiver.
        try {
            context.getSystemService(NotificationManager::class.java)
                .notify(prayer.hashCode(), notification)
        } catch (_: SecurityException) {
            // Android revoked permission while the reminder was being delivered.
        }
    }
}

class PrayerAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val prayer = intent.getStringExtra("prayer") ?: return
        if (prayer !in listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")) return
        // A pending broadcast may arrive after reminders have been disabled or
        // after its stored schedule has expired. Never notify in those cases.
        // Do not use hasSchedule here: at the instant of the final prayer
        // there may be no *future* prayers left, but Isha must still fire.
        // The exact stored timestamp below validates this broadcast instead.
        if (!PrayerScheduleCoordinator.isEnabled(context)) return
        val expectedAt = intent.getLongExtra("expectedAt", 0L)
        if (expectedAt <= 0L) return
        val weekDate = intent.getStringExtra("weekDate")
        val currentExpectedAt = if (weekDate != null)
            PrayerScheduleCoordinator.expectedWeekAlarmTime(context, weekDate, prayer)
        else PrayerScheduleCoordinator.expectedAlarmTime(context, prayer)
        if (currentExpectedAt != expectedAt) return
        // A clock adjustment or an early delivery must never announce a prayer
        // before its scheduled instant, even by a millisecond.
        if (!PrayerAlarmTiming.isDue(expectedAt, System.currentTimeMillis())) return
        if (!PrayerAlarms.notificationsAllowed(context)) return
        if (!PrayerScheduleCoordinator.claimDelivery(context, prayer, expectedAt)) return
        PrayerAlarms.notifyPrayer(context, prayer)
    }
}
