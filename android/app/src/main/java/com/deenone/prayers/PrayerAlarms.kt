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
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import java.time.LocalDate
import java.time.LocalTime

/**
 * Android-native prayer alarm foundation connected to the trusted WebView bridge.
 * Pass validated API prayer times and the API timezone; do not use device timezone.
 */
object PrayerAlarms {
    internal const val CHANNEL = PrayerReminderMode.SOUND_CHANNEL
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

    internal fun localizedContext(context: Context): Context {
        val language = context.getSharedPreferences("deen_native_prayers", Context.MODE_PRIVATE).getString("notification_language", null)
        if (language !in listOf("fr", "en", "tr", "de", "ar")) return context
        val config = android.content.res.Configuration(context.resources.configuration)
        config.setLocale(java.util.Locale.forLanguageTag(language!!))
        return context.createConfigurationContext(config)
    }

    fun ensureChannel(context: Context) {
        val localized = localizedContext(context)
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(
                CHANNEL,
                localized.getString(R.string.prayer_channel_name),
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = localized.getString(R.string.prayer_channel_description)
                // Defaults apply only on first creation; Android retains user changes.
                setSound(android.provider.Settings.System.DEFAULT_NOTIFICATION_URI,
                    android.media.AudioAttributes.Builder()
                        .setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION)
                        .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build())
                enableVibration(true)
                vibrationPattern = longArrayOf(0L, 250L, 150L, 250L)
            }
        )
        val vibrationName = when (localized.resources.configuration.locales[0].language) {
            "tr" -> "Namaz · Titreşim"
            "de" -> "Gebete · Vibration"
            "ar" -> "الصلاة · اهتزاز"
            "en" -> "Prayers · Vibration"
            else -> "Prières · Vibration"
        }
        manager.createNotificationChannel(
            NotificationChannel(PrayerReminderMode.VIBRATION_CHANNEL, vibrationName, NotificationManager.IMPORTANCE_HIGH).apply {
                setSound(null, null)
                enableVibration(true)
                vibrationPattern = longArrayOf(0L, 250L, 150L, 250L)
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

    fun appNotificationsAllowed(context: Context): Boolean {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return false
        return context.getSystemService(NotificationManager::class.java).areNotificationsEnabled()
    }

    // The standard sound test continues to use the ordinary channel. Delivery
    // uses the channel selected independently for each prayer.
    fun notificationsAllowed(context: Context, mode: Int = 1): Boolean {
        val channel = PrayerReminderMode.channelId(mode) ?: return false
        if (!appNotificationsAllowed(context)) return false
        val manager = context.getSystemService(NotificationManager::class.java)
        return manager.getNotificationChannel(channel)?.importance?.let {
            it != NotificationManager.IMPORTANCE_NONE
        } == true
    }

    internal fun notifyPrayer(context: Context, prayer: String, mode: Int): Boolean {
        val channel = PrayerReminderMode.channelId(mode) ?: return false
        ensureChannel(context)
        if (!notificationsAllowed(context, mode)) return false
        val openApp = PendingIntent.getActivity(
            context, 0,
            Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val localized = localizedContext(context)
        val localizedPrayer = when (prayer) {
            "Fajr" -> localized.getString(R.string.prayer_fajr)
            "Dhuhr" -> localized.getString(R.string.prayer_dhuhr)
            "Asr" -> localized.getString(R.string.prayer_asr)
            "Maghrib" -> localized.getString(R.string.prayer_maghrib)
            "Isha" -> localized.getString(R.string.prayer_isha)
            else -> return false
        }
        val notification = NotificationCompat.Builder(context, channel)
            .setSmallIcon(R.drawable.deen_one_notification)
            .setColor(0xFF075D55.toInt())
            .setContentTitle(localized.getString(R.string.prayer_notification_title, localizedPrayer))
            .setContentText(localized.getString(R.string.prayer_notification_body, localizedPrayer))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(openApp)
            .setAutoCancel(true)
            .build()
        // Notification permission or channel settings may change between
        // the earlier check and posting. Avoid crashing the broadcast receiver.
        try {
            context.getSystemService(NotificationManager::class.java)
                .notify(prayer.hashCode(), notification)
            runCatching { ReminderHistory.add(context, "notification", prayer) }
            return true
        } catch (_: SecurityException) {
            // Android revoked permission while the reminder was being delivered.
            return false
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
        val mode = PrayerReminderMode.mode(context, prayer)
        if (mode == 4) return
        PrayerAlarms.ensureChannel(context)
        if (!PrayerAlarms.notificationsAllowed(context, mode)) { ReminderHistory.add(context, "blocked", prayer); return }
        if (!PrayerScheduleCoordinator.claimDelivery(context, prayer, expectedAt)) return
        ReminderHistory.add(context, "alarm", prayer + " · " + ((System.currentTimeMillis() - expectedAt) / 1000) + " s")
        if (!PrayerAlarms.notifyPrayer(context, prayer, mode)) return
        if (mode == 2 &&
            System.currentTimeMillis() - expectedAt <= 120_000L) {
            val audio = context.getSystemService(android.media.AudioManager::class.java)
            val manager = context.getSystemService(NotificationManager::class.java)
            if (audio.ringerMode == android.media.AudioManager.RINGER_MODE_NORMAL &&
                manager.currentInterruptionFilter == NotificationManager.INTERRUPTION_FILTER_ALL) {
                // Android can deny a foreground-service start from an inexact alarm.
                // The standard notification above remains the fallback.
                runCatching {
                    ContextCompat.startForegroundService(context,
                        Intent(context, AdhanPlaybackService::class.java).setAction("play").putExtra("prayer", prayer))
                }.onFailure { ReminderHistory.add(context, "audio_error", "Foreground playback denied") }
            } else {
                ReminderHistory.add(context, "audio_error", "Silent mode or Do Not Disturb")
            }
        }
    }
}
