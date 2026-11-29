package com.deenone.prayers

import android.app.AlarmManager
import android.app.PendingIntent
import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

class ReminderTestReceiver : BroadcastReceiver() {
    companion object {
        fun schedule(context: Context, language: String): Boolean {
            if (!PrayerAlarms.notificationsAllowed(context) || !PrayerAlarms.exactAlarmsAllowed(context)) return false
            val at = SystemClock.elapsedRealtime() + 60_000L
            val pending = PendingIntent.getBroadcast(context, 820,
                Intent(context, ReminderTestReceiver::class.java).putExtra("at", at).putExtra("language", language),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            return runCatching {
                context.getSystemService(AlarmManager::class.java).setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pending)
            }.isSuccess
        }
    }
    override fun onReceive(context: Context, intent: Intent) {
        val at = intent.getLongExtra("at", -1L)
        val now = SystemClock.elapsedRealtime()
        if (at < 0 || now < at || now - at > 120_000L || !PrayerAlarms.notificationsAllowed(context)) return
        val words = when (intent.getStringExtra("language")) {
            "tr" -> arrayOf("Bildirim testi", "Bu bir testtir, namaz vakti değildir.")
            "de" -> arrayOf("Benachrichtigungstest", "Dies ist ein Test, keine Gebetszeit.")
            "ar" -> arrayOf("اختبار الإشعار", "هذا اختبار وليس وقت الصلاة.")
            "en" -> arrayOf("Reminder test", "This is a test, not a prayer time.")
            else -> arrayOf("Test du rappel", "Ceci est un test, pas une heure de prière.")
        }
        PrayerAlarms.ensureChannel(context)
        runCatching {
            context.getSystemService(NotificationManager::class.java).notify(819,
                NotificationCompat.Builder(context, "deen_prayer_reminders")
                    .setSmallIcon(R.drawable.deen_one_notification).setContentTitle(words[0])
                    .setContentText(words[1]).setAutoCancel(true).build())
            ReminderHistory.add(context, "test", "60 s")
            if (context.getSharedPreferences("deen_native_prayers", Context.MODE_PRIVATE).getBoolean("full_adhan", false)) {
                ContextCompat.startForegroundService(context, Intent(context, AdhanPlaybackService::class.java).setAction("play"))
            }
        }
    }
}
