package com.deenone.prayers

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

open class PrayerWidget(private val layout: Int = R.layout.prayer_widget) : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        refresh(context)
    }

    override fun onDisabled(context: Context) { refresh(context) }

    companion object {
        fun refresh(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            var active = false
            listOf(PrayerWidget::class.java to R.layout.prayer_widget, PrayerHorizontalWidget::class.java to R.layout.prayer_widget_horizontal, PrayerNextWidget::class.java to R.layout.prayer_widget_next, PrayerRoyalWidget::class.java to R.layout.prayer_widget_royal).forEach { (provider, layout) ->
                manager.getAppWidgetIds(ComponentName(context, provider)).forEach { active = true; render(context, manager, it, layout) }
            }
            val alarms = context.getSystemService(android.app.AlarmManager::class.java)
            val pending = PendingIntent.getBroadcast(context, 701,
                Intent(context, PrayerWidgetRefreshReceiver::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            alarms.cancel(pending)
            if (!active) return
            val now = System.currentTimeMillis()
            val days = PrayerScheduleCoordinator.widgetDays(context)
            val next = days.flatMap { d -> d.timings.values.map { PrayerInstant.epochMillis(d.date, it, d.timezone) } }
                .filter { it > now }.minOrNull()
            val zone = days.firstOrNull()?.let { java.time.ZoneId.of(it.timezone) } ?: java.time.ZoneId.systemDefault()
            val midnight = java.time.Instant.ofEpochMilli(now).atZone(zone).toLocalDate().plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli()
            val at = minOf(next ?: midnight, midnight)
            try {
                if (PrayerAlarms.exactAlarmsAllowed(context)) alarms.setExactAndAllowWhileIdle(android.app.AlarmManager.RTC, at, pending)
                else alarms.setAndAllowWhileIdle(android.app.AlarmManager.RTC, at, pending)
            } catch (_: SecurityException) {
                alarms.setAndAllowWhileIdle(android.app.AlarmManager.RTC, at, pending)
            }
        }

        private fun render(context: Context, manager: AppWidgetManager, id: Int, layout: Int) {
            val views = RemoteViews(context.packageName, layout)
            val day = PrayerScheduleCoordinator.widgetDay(context)
            val rows = listOf(
                Triple("Fajr", R.string.prayer_fajr, R.id.widget_fajr),
                Triple("Dhuhr", R.string.prayer_dhuhr, R.id.widget_dhuhr),
                Triple("Asr", R.string.prayer_asr, R.id.widget_asr),
                Triple("Maghrib", R.string.prayer_maghrib, R.id.widget_maghrib),
                Triple("Isha", R.string.prayer_isha, R.id.widget_isha)
            )
            views.setTextViewText(R.id.widget_date, day?.date?.toString() ?: "—")
            if (layout == R.layout.prayer_widget_next || layout == R.layout.prayer_widget_royal) {
                val now = System.currentTimeMillis()
                val next = PrayerScheduleCoordinator.widgetDays(context).flatMap { d -> rows.mapNotNull { (key, label, _) ->
                    d.timings[key]?.let { time -> Triple(label, time, PrayerInstant.epochMillis(d.date, time, d.timezone)) }
                } }.filter { it.third > now }.minByOrNull { it.third }
                views.setTextViewText(R.id.widget_next, next?.let { context.getString(it.first) + "  " + it.second } ?: "—")
                views.setViewVisibility(R.id.widget_countdown, if (next == null) android.view.View.GONE else android.view.View.VISIBLE)
                if (next != null) {
                    views.setChronometer(R.id.widget_countdown, android.os.SystemClock.elapsedRealtime() + next.third - now, null, true)
                    views.setChronometerCountDown(R.id.widget_countdown, true)
                }
            }
            if (layout != R.layout.prayer_widget_next) rows.forEach { (key, label, view) ->
                views.setTextViewText(view, context.getString(label) + (if (layout == R.layout.prayer_widget_horizontal) "\n" else "  ") + (day?.timings?.get(key) ?: "—"))
            }
            views.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(
                context, 700, Intent(context, MainActivity::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            ))
            manager.updateAppWidget(id, views)
        }
    }
}

class PrayerHorizontalWidget : PrayerWidget(R.layout.prayer_widget_horizontal)
class PrayerNextWidget : PrayerWidget(R.layout.prayer_widget_next)
class PrayerRoyalWidget : PrayerWidget(R.layout.prayer_widget_royal)

class PrayerWidgetRefreshReceiver : android.content.BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) { PrayerWidget.refresh(context) }
}
