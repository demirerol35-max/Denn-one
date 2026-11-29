package com.deenone.prayers

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

class PrayerWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { render(context, manager, it) }
    }

    companion object {
        fun refresh(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            manager.getAppWidgetIds(ComponentName(context, PrayerWidget::class.java))
                .forEach { render(context, manager, it) }
        }

        private fun render(context: Context, manager: AppWidgetManager, id: Int) {
            val views = RemoteViews(context.packageName, R.layout.prayer_widget)
            val day = PrayerScheduleCoordinator.widgetDay(context)
            val rows = listOf(
                Triple("Fajr", R.string.prayer_fajr, R.id.widget_fajr),
                Triple("Dhuhr", R.string.prayer_dhuhr, R.id.widget_dhuhr),
                Triple("Asr", R.string.prayer_asr, R.id.widget_asr),
                Triple("Maghrib", R.string.prayer_maghrib, R.id.widget_maghrib),
                Triple("Isha", R.string.prayer_isha, R.id.widget_isha)
            )
            views.setTextViewText(R.id.widget_date, day?.date?.toString() ?: "—")
            rows.forEach { (key, label, view) ->
                views.setTextViewText(view, context.getString(label) + "  " + (day?.timings?.get(key) ?: "—"))
            }
            views.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(
                context, 700, Intent(context, MainActivity::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            ))
            manager.updateAppWidget(id, views)
        }
    }
}
