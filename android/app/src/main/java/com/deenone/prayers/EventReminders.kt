package com.deenone.prayers

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import org.json.JSONObject
import org.json.JSONArray
import java.time.LocalDate

/** Separate queue and channel. One alarm for the next timestamp, persistent across reboot. */
object EventReminders {
    private const val PREFS = "deen_events"
    private const val CHANNEL = "deen_religious_events"
    fun allowed(c: Context): Boolean {
        if (Build.VERSION.SDK_INT>=33 && androidx.core.content.ContextCompat.checkSelfPermission(c,android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED) return false
        val manager=c.getSystemService(NotificationManager::class.java)
        return manager.areNotificationsEnabled() && manager.getNotificationChannel(CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE
    }
    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun pending(c: Context, at: Long = 0) = PendingIntent.getBroadcast(c, 6901,
        Intent(c, EventReminderReceiver::class.java).putExtra("at", at), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    @Synchronized fun update(c: Context, payload: JSONObject): Boolean = runCatching {
        EventReminderPolicy.parse(payload.getJSONArray("events"))
        val nights = payload.optJSONArray("nights") ?: JSONArray(); require(nights.length() <= 80)
        for (i in 0 until nights.length()) {
            val o = nights.getJSONObject(i)
            // Validate every pending Maghrib request without manufacturing its actual time.
            EventReminderPolicy.parse(JSONArray().put(JSONObject(o.toString()).put("time", "12:00")))
        }
        require(payload.getString("language") in listOf("fr","tr","ar","en","de"))
        check(prefs(c).edit().putString("plan", payload.toString()).commit())
        reschedule(c)
        true
    }.getOrDefault(false)
    private fun entries(c: Context, payload: JSONObject): List<EventReminderPolicy.Entry> {
        val all = payload.getJSONArray("events")
        val nights = payload.optJSONArray("nights") ?: JSONArray()
        val days = PrayerScheduleCoordinator.widgetDays(c)
        // Refresh from the same prayer provider, including native background refreshes.
        val byId = EventReminderPolicy.parse(all).associateBy { it.id }.toMutableMap()
        for (i in 0 until nights.length()) {
            val n = nights.getJSONObject(i)
            val day = days.firstOrNull { it.date.toString() == n.optString("date") && it.timezone == n.optString("zone") } ?: continue
            val time = day.timings["Maghrib"] ?: continue
            val entry = EventReminderPolicy.parse(JSONArray().put(JSONObject(n.toString()).put("time", time))).single()
            byId[entry.id] = entry
        }
        return byId.values.toList()
    }
    @Synchronized fun reschedule(c: Context) {
        val alarms = c.getSystemService(AlarmManager::class.java)
        alarms.cancel(pending(c))
        val p = runCatching { JSONObject(prefs(c).getString("plan", "")!!) }.getOrNull() ?: return
        if (!p.optBoolean("enabled") || !allowed(c)) return
        ensureChannel(c, p.optString("language","fr"))
        val now = System.currentTimeMillis()
        val sent = prefs(c).getStringSet("delivered", emptySet()) ?: emptySet()
        val next = runCatching { EventReminderPolicy.eligible(entries(c,p), now, sent).firstOrNull() }.getOrNull() ?: return
        val at = next.instant()
        runCatching {
            if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(c,at))
            else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(c,at))
        }.onFailure { runCatching { alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(c,at)) } }
    }
    private fun ensureChannel(c: Context, language: String) {
        val name = mapOf("fr" to "Événements islamiques", "tr" to "Dinî günler", "ar" to "المناسبات الإسلامية", "en" to "Islamic events", "de" to "Islamische Ereignisse")[language] ?: "Islamic events"
        c.getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel(CHANNEL,name,NotificationManager.IMPORTANCE_DEFAULT))
    }
    @Synchronized fun receive(c: Context, at: Long) {
        val p = runCatching { JSONObject(prefs(c).getString("plan", "")!!) }.getOrNull() ?: return
        if (!p.optBoolean("enabled") || !allowed(c)) return
        val now = System.currentTimeMillis()
        if (at <= 0 || now < at || now-at > 60*60*1000) { reschedule(c); return }
        val sent = (prefs(c).getStringSet("delivered", emptySet()) ?: emptySet()).toMutableSet()
        val due = runCatching { entries(c,p).filter { it.instant()==at && it.id !in sent } }.getOrDefault(emptyList())
        ensureChannel(c,p.optString("language","fr"))
        for (entry in due) {
            val tap = PendingIntent.getActivity(c,6902,Intent(c,MainActivity::class.java).putExtra("openEvents",true)
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val notification = NotificationCompat.Builder(c,CHANNEL).setSmallIcon(com.deenone.prayers.R.drawable.deen_one_notification)
                .setContentTitle(entry.title).setContentText(entry.body).setStyle(NotificationCompat.BigTextStyle().bigText(entry.body))
                .setContentIntent(tap).setAutoCancel(true).setLocalOnly(false).setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setOnlyAlertOnce(true).build()
            runCatching { c.getSystemService(NotificationManager::class.java).notify(entry.id,6903,notification) }.onSuccess { sent.add(entry.id) }
        }
        // Keep only IDs in the active annual plan; prevents duplicate alerts after reboot.
        val active = runCatching { entries(c,p).map { it.id }.toSet() }.getOrDefault(emptySet())
        prefs(c).edit().putStringSet("delivered",sent.intersect(active)).commit()
        reschedule(c)
    }
}
class EventReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) { EventReminders.receive(context,intent.getLongExtra("at",0)) }
}
