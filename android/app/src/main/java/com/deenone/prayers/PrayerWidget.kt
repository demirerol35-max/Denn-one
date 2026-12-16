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
        ids.forEach { editor.remove("theme_$it").remove("opacity_$it").remove("pattern_$it").remove("scale_$it") }
        editor.apply()
    }

    override fun onDisabled(context: Context) { refresh(context) }

    companion object {
        fun refresh(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            var prayerActive = false
            var dailyActive = false
            listOf(PrayerWidget::class.java to R.layout.prayer_widget, PrayerHorizontalWidget::class.java to R.layout.prayer_widget_horizontal, PrayerNextWidget::class.java to R.layout.prayer_widget_next, PrayerRoyalWidget::class.java to R.layout.prayer_widget_royal,
                DailyReflectionWidget::class.java to R.layout.widget_daily_reflection, DailyVerseWidget::class.java to R.layout.widget_daily_verse, DailyHijriWidget::class.java to R.layout.widget_daily_hijri).forEach { (provider, layout) ->
                manager.getAppWidgetIds(ComponentName(context, provider)).forEach {
                    if (DailyWidgetViews.isDaily(layout)) dailyActive = true else prayerActive = true
                    render(context, manager, it, layout)
                }
            }
            val alarms = context.getSystemService(android.app.AlarmManager::class.java)
            val pending = PendingIntent.getBroadcast(context, 701,
                Intent(context, PrayerWidgetRefreshReceiver::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            alarms.cancel(pending)
            if (!prayerActive && !dailyActive) return
            val now = System.currentTimeMillis()
            val days = PrayerScheduleCoordinator.widgetDays(context)
            val next = days.flatMap { d -> d.timings.values.map { PrayerInstant.epochMillis(d.date, it, d.timezone) } }
                .filter { it > now }.minOrNull()
            val zone = (days.firstOrNull() ?: PrayerScheduleCoordinator.widgetLocation(context))?.let { java.time.ZoneId.of(it.timezone) } ?: java.time.ZoneId.systemDefault()
            val midnight = java.time.Instant.ofEpochMilli(now).atZone(zone).toLocalDate().plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli()
            val localZone = java.time.ZoneId.systemDefault()
            val deviceMidnight = java.time.Instant.ofEpochMilli(now).atZone(localZone).toLocalDate().plusDays(1).atStartOfDay(localZone).toInstant().toEpochMilli()
            val at = minOf(if (prayerActive) minOf(next ?: midnight, midnight) else Long.MAX_VALUE,
                if (dailyActive) deviceMidnight else Long.MAX_VALUE)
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
            val options = manager.getAppWidgetOptions(id)
            manager.updateAppWidget(id, buildViews(context, id, layout,
                options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0),
                options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0), WidgetStyle.read(context,id)))
        }

        /** Shared preview and widget rendering; no scheduling or data changes here. */
        fun buildViews(context: Context, id: Int, layout: Int, width: Int, height: Int,
                       style: WidgetStyle, interactive: Boolean = true): RemoteViews {
            if (DailyWidgetViews.isDaily(layout)) return DailyWidgetViews.build(context,id,layout,width,height,style,interactive)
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
            val palette = WidgetPalette.forTheme(style.normalized().theme)
            val compactHeight = height in 1..140
            val designWidth = if (width > 0) width else if (layout == R.layout.prayer_widget_next || layout == R.layout.prayer_widget) 160 else 300
            val designHeight = if (height > 0) height else when (layout) { R.layout.prayer_widget_horizontal -> 100; R.layout.prayer_widget_next -> 130; R.layout.prayer_widget_royal -> 220; else -> 180 }
            views.setImageViewBitmap(R.id.widget_background, WidgetArtwork.background(designWidth, designHeight, style))
            views.setTextViewTextSize(R.id.widget_title, android.util.TypedValue.COMPLEX_UNIT_SP, style.font(if (compactHeight) 12f else 15f))
            views.setTextViewTextSize(R.id.widget_date, android.util.TypedValue.COMPLEX_UNIT_SP, style.font(if (compactHeight) 10f else 11f))
            val narrow = width in 1..220
            val dateStyle = if (narrow) java.time.format.FormatStyle.SHORT else java.time.format.FormatStyle.MEDIUM
            val dateLabel = localDate.format(java.time.format.DateTimeFormatter.ofLocalizedDate(dateStyle).withLocale(localized.resources.configuration.locales[0]))
            val city = location?.city?.let { if (narrow) it.substringBefore(",").trim() else it }
            views.setTextViewText(R.id.widget_date, listOfNotNull(city, dateLabel).joinToString(" · "))
            if (layout == R.layout.prayer_widget_next) {
                val small = height in 1..140 || width in 1..140
                views.setTextViewTextSize(R.id.widget_next, android.util.TypedValue.COMPLEX_UNIT_SP, style.font(if (small) 15f else 21f))
                views.setTextViewTextSize(R.id.widget_countdown, android.util.TypedValue.COMPLEX_UNIT_SP, style.font(if (small) 23f else 34f))
            }
            if (layout == R.layout.prayer_widget) {
                rows.forEach { (_, _, view) ->
                    views.setTextViewTextSize(view, android.util.TypedValue.COMPLEX_UNIT_SP, style.font(if (height in 1..190) 12f else 16f))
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
                val name = localized.getString(label)
                val time = day?.timings?.get(key) ?: "—"
                val stacked = layout == R.layout.prayer_widget_horizontal || layout == R.layout.prayer_widget_royal
                val value = android.text.SpannableString(name + (if (stacked) "\n" else "  ") + time)
                value.setSpan(android.text.style.StyleSpan(android.graphics.Typeface.BOLD),value.length-time.length,value.length,android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
                if (stacked) value.setSpan(android.text.style.RelativeSizeSpan(1.12f),value.length-time.length,value.length,android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
                views.setTextViewText(view,value)
            }
            if (interactive) views.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(
                context, 700, Intent(context, MainActivity::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            ))
            val fg = palette.foreground
            val textIds = mutableListOf(R.id.widget_title, R.id.widget_date, R.id.widget_settings)
            if (layout != R.layout.prayer_widget_next) textIds.addAll(rows.map { it.third })
            if (layout == R.layout.prayer_widget_next || layout == R.layout.prayer_widget_royal) textIds.addAll(listOf(R.id.widget_next, R.id.widget_countdown))
            if (layout == R.layout.prayer_widget_royal) {
                textIds.addAll(listOf(R.id.widget_clock, R.id.widget_hijri, R.id.widget_qibla))
                val qibla = when (language) { "tr" -> "Kıble"; "ar" -> "القبلة"; "de" -> "Gebetsrichtung"; else -> "Qibla" }
                views.setTextViewText(R.id.widget_qibla, location?.qibla?.let { qibla + " · " + kotlin.math.round(it).toInt().mod(360) + "°" } ?: "$qibla · —")
                val hijri = runCatching {
                    val zone = location?.timezone?.let { java.time.ZoneId.of(it) } ?: java.time.ZoneId.systemDefault()
                    WidgetHijri.format(java.time.LocalDate.now(zone), language, WidgetHijri.offset(context))
                }.getOrNull()
                views.setTextViewText(R.id.widget_hijri, hijri ?: "—")
                views.setString(R.id.widget_clock, "setTimeZone", location?.timezone ?: java.time.ZoneId.systemDefault().id)
            }
            if (layout == R.layout.prayer_widget_royal) {
                views.setImageViewBitmap(R.id.widget_compass, compass(location?.qibla, palette.accent))
            }
            textIds.forEach { views.setTextColor(it, fg) }
            views.setTextColor(R.id.widget_title, palette.accent)
            views.setTextColor(R.id.widget_date, palette.muted)
            views.setTextColor(R.id.widget_settings, palette.accent)
            val compact = width in 1..279
            if (layout == R.layout.prayer_widget_horizontal || layout == R.layout.prayer_widget_royal) {
                rows.forEach { (_, _, view) -> views.setTextViewTextSize(view, android.util.TypedValue.COMPLEX_UNIT_SP, style.font(if (compact) 10f else 13f)) }
            }
            val nowForHighlight = now
            val upcoming = day?.let { d -> rows.mapNotNull { (key, _, view) ->
                d.timings[key]?.let { time -> view to PrayerInstant.epochMillis(d.date, time, d.timezone) }
            }.filter { it.second > nowForHighlight }.minByOrNull { it.second } }
            val accent = palette.accent
            if (layout != R.layout.prayer_widget_next) rows.forEach { (_, _, view) ->
                views.setInt(view, "setBackgroundColor", if (view == upcoming?.first) (accent and 0x00FFFFFF) or 0x26000000 else 0)
                if (view == upcoming?.first) views.setTextColor(view, accent)
            }
            if (layout == R.layout.prayer_widget_next || layout == R.layout.prayer_widget_royal) views.setTextColor(R.id.widget_next, accent)
            if (interactive) views.setOnClickPendingIntent(R.id.widget_settings, PendingIntent.getActivity(context, id,
                Intent(context, PrayerWidgetSettings::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
            if (layout == R.layout.prayer_widget_royal) {
                views.setTextViewTextSize(R.id.widget_clock, android.util.TypedValue.COMPLEX_UNIT_SP, style.font(if (height in 1..220) 26f else 32f))
                views.setTextViewTextSize(R.id.widget_next, android.util.TypedValue.COMPLEX_UNIT_SP, style.font(16f))
                views.setTextViewTextSize(R.id.widget_countdown, android.util.TypedValue.COMPLEX_UNIT_SP, style.font(if (height in 1..220) 22f else 28f))
            }
            return views
        }
    }
}

class PrayerHorizontalWidget : PrayerWidget(R.layout.prayer_widget_horizontal)
class PrayerNextWidget : PrayerWidget(R.layout.prayer_widget_next)
class PrayerRoyalWidget : PrayerWidget(R.layout.prayer_widget_royal)

class PrayerWidgetRefreshReceiver : android.content.BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) { PrayerWidget.refresh(context) }
}
