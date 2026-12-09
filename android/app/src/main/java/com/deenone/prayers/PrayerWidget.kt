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

    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: android.os.Bundle) {
        refresh(context)
    }

    override fun onDeleted(context: Context, ids: IntArray) {
        val editor = context.getSharedPreferences("widget_style", Context.MODE_PRIVATE).edit()
        ids.forEach { editor.remove("theme_$it").remove("opacity_$it") }
        editor.apply()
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
            val zone = (days.firstOrNull() ?: PrayerScheduleCoordinator.widgetLocation(context))?.let { java.time.ZoneId.of(it.timezone) } ?: java.time.ZoneId.systemDefault()
            val midnight = java.time.Instant.ofEpochMilli(now).atZone(zone).toLocalDate().plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli()
            val at = minOf(next ?: midnight, midnight)
            try {
                if (PrayerAlarms.exactAlarmsAllowed(context)) alarms.setExactAndAllowWhileIdle(android.app.AlarmManager.RTC, at, pending)
                else alarms.setAndAllowWhileIdle(android.app.AlarmManager.RTC, at, pending)
            } catch (_: SecurityException) {
                alarms.setAndAllowWhileIdle(android.app.AlarmManager.RTC, at, pending)
            }
        }

        private fun compass(bearing: Double?, color: Int): android.graphics.Bitmap {
            val bitmap = android.graphics.Bitmap.createBitmap(144, 144, android.graphics.Bitmap.Config.ARGB_8888)
            val canvas = android.graphics.Canvas(bitmap)
            val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
                this.color = color
                strokeWidth = 2f
                style = android.graphics.Paint.Style.STROKE
            }
            canvas.drawCircle(72f, 72f, 57f, paint)
            paint.style = android.graphics.Paint.Style.FILL
            paint.textSize = 15f
            paint.textAlign = android.graphics.Paint.Align.CENTER
            canvas.drawText("N", 72f, 30f, paint)
            if (bearing != null) {
                canvas.save()
                canvas.rotate(bearing.toFloat(), 72f, 72f)
                val arrow = android.graphics.Path().apply {
                    moveTo(72f, 34f); lineTo(86f, 101f); lineTo(72f, 88f); lineTo(58f, 101f); close()
                }
                canvas.drawPath(arrow, paint)
                canvas.restore()
            } else canvas.drawText("—", 72f, 78f, paint)
            return bitmap
        }

        private fun render(context: Context, manager: AppWidgetManager, id: Int, layout: Int) {
            val localized = PrayerAlarms.localizedContext(context)
            val language = localized.resources.configuration.locales[0].language
            val views = RemoteViews(context.packageName, layout)
            val day = PrayerScheduleCoordinator.widgetDay(context)
            val location = PrayerScheduleCoordinator.widgetLocation(context)
            val now = System.currentTimeMillis()
            val zone = location?.timezone?.let { java.time.ZoneId.of(it) } ?: java.time.ZoneId.systemDefault()
            val localDate = java.time.Instant.ofEpochMilli(now).atZone(zone).toLocalDate()
            val rows = listOf(
                Triple("Fajr", R.string.prayer_fajr, R.id.widget_fajr),
                Triple("Dhuhr", R.string.prayer_dhuhr, R.id.widget_dhuhr),
                Triple("Asr", R.string.prayer_asr, R.id.widget_asr),
                Triple("Maghrib", R.string.prayer_maghrib, R.id.widget_maghrib),
                Triple("Isha", R.string.prayer_isha, R.id.widget_isha)
            )
            val options = manager.getAppWidgetOptions(id)
            val width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0)
            val height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0)
            val narrow = width in 1..220
            val dateStyle = if (narrow) java.time.format.FormatStyle.SHORT else java.time.format.FormatStyle.MEDIUM
            val dateLabel = localDate.format(java.time.format.DateTimeFormatter.ofLocalizedDate(dateStyle).withLocale(localized.resources.configuration.locales[0]))
            val city = location?.city?.let { if (narrow) it.substringBefore(",").trim() else it }
            views.setTextViewText(R.id.widget_date, listOfNotNull(city, dateLabel).joinToString(" · "))
            if (layout == R.layout.prayer_widget_next) {
                val small = height in 1..140 || width in 1..140
                views.setTextViewTextSize(R.id.widget_next, android.util.TypedValue.COMPLEX_UNIT_SP, if (small) 16f else 22f)
                views.setTextViewTextSize(R.id.widget_countdown, android.util.TypedValue.COMPLEX_UNIT_SP, if (small) 21f else 30f)
            }
            if (layout == R.layout.prayer_widget) {
                rows.forEach { (_, _, view) ->
                    views.setTextViewTextSize(view, android.util.TypedValue.COMPLEX_UNIT_SP, if (height in 1..190) 12f else 16f)
                }
            }
            if (layout == R.layout.prayer_widget_next || layout == R.layout.prayer_widget_royal) {
                val next = PrayerScheduleCoordinator.widgetDays(context).flatMap { d -> rows.mapNotNull { (key, label, _) ->
                    d.timings[key]?.let { time -> Triple(label, time, PrayerInstant.epochMillis(d.date, time, d.timezone)) }
                } }.filter { it.third > now }.minByOrNull { it.third }
                views.setTextViewText(R.id.widget_next, next?.let { localized.getString(it.first) + "  " + it.second } ?: "—")
                views.setViewVisibility(R.id.widget_countdown, if (next == null) android.view.View.GONE else android.view.View.VISIBLE)
                if (next != null) {
                    views.setChronometer(R.id.widget_countdown, android.os.SystemClock.elapsedRealtime() + next.third - now, null, true)
                    views.setChronometerCountDown(R.id.widget_countdown, true)
                }
            }
            if (layout != R.layout.prayer_widget_next) rows.forEach { (key, label, view) ->
                views.setTextViewText(view, localized.getString(label) + (if ((layout == R.layout.prayer_widget_horizontal || layout == R.layout.prayer_widget_royal)) "\n" else "  ") + (day?.timings?.get(key) ?: "—"))
            }
            views.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(
                context, 700, Intent(context, MainActivity::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            ))
            val prefs = context.getSharedPreferences("widget_style", Context.MODE_PRIVATE)
            val theme = prefs.getInt("theme_$id", 0)
            val opacity = prefs.getInt("opacity_$id", 100).coerceIn(0, 100)
            val bg = when (theme) { 1 -> 0x181B22; 2 -> 0xF2F0E8; 3 -> 0x781F2C; else -> 0x073E35 }
            val fg = when (theme) { 1 -> 0xFFFFFFFF.toInt(); 2 -> 0xFF174437.toInt(); 3 -> 0xFFFFE0AE.toInt(); else -> 0xFFF4E3AF.toInt() }
            views.setInt(R.id.widget_root, "setBackgroundColor", bg or ((opacity * 255 / 100) shl 24))
            val textIds = mutableListOf(R.id.widget_title, R.id.widget_date, R.id.widget_settings)
            if (layout != R.layout.prayer_widget_next) textIds.addAll(rows.map { it.third })
            if (layout == R.layout.prayer_widget_next || layout == R.layout.prayer_widget_royal) textIds.addAll(listOf(R.id.widget_next, R.id.widget_countdown))
            if (layout == R.layout.prayer_widget_royal) {
                textIds.addAll(listOf(R.id.widget_clock, R.id.widget_hijri, R.id.widget_qibla))
                val qibla = when (language) { "tr" -> "Kıble"; "ar" -> "القبلة"; "de" -> "Gebetsrichtung"; else -> "Qibla" }
                views.setTextViewText(R.id.widget_qibla, location?.qibla?.let { qibla + " · " + kotlin.math.round(it).toInt().mod(360) + "°" } ?: "$qibla · —")
                val hijri = runCatching {
                    val zone = location?.timezone?.let { java.time.ZoneId.of(it) } ?: java.time.ZoneId.systemDefault()
                    WidgetHijri.format(java.time.LocalDate.now(zone), language)
                }.getOrNull()
                views.setTextViewText(R.id.widget_hijri, hijri ?: "—")
                views.setString(R.id.widget_clock, "setTimeZone", location?.timezone ?: java.time.ZoneId.systemDefault().id)
            }
            if (layout == R.layout.prayer_widget_royal) {
                views.setImageViewBitmap(R.id.widget_compass, compass(location?.qibla, fg))
            }
            textIds.forEach { views.setTextColor(it, fg) }
            val compact = width in 1..279
            if (layout == R.layout.prayer_widget_horizontal || layout == R.layout.prayer_widget_royal) {
                rows.forEach { (_, _, view) -> views.setTextViewTextSize(view, android.util.TypedValue.COMPLEX_UNIT_SP, if (compact) 10f else 14f) }
            }
            val nowForHighlight = now
            val upcoming = day?.let { d -> rows.mapNotNull { (key, _, view) ->
                d.timings[key]?.let { time -> view to PrayerInstant.epochMillis(d.date, time, d.timezone) }
            }.filter { it.second > nowForHighlight }.minByOrNull { it.second } }
            val accent = when (theme) { 1 -> 0xFF8CDEC0.toInt(); 2 -> 0xFF126047.toInt(); 3 -> 0xFFFFD16B.toInt(); else -> 0xFFFFD16B.toInt() }
            if (layout != R.layout.prayer_widget_next) rows.forEach { (_, _, view) ->
                views.setInt(view, "setBackgroundColor", if (view == upcoming?.first) (accent and 0x00FFFFFF) or 0x26000000 else 0)
                if (view == upcoming?.first) views.setTextColor(view, accent)
            }
            if (layout == R.layout.prayer_widget_next || layout == R.layout.prayer_widget_royal) views.setTextColor(R.id.widget_next, accent)
            views.setOnClickPendingIntent(R.id.widget_settings, PendingIntent.getActivity(context, id,
                Intent(context, PrayerWidgetSettings::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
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
