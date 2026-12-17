package com.deenone.prayers

import android.content.Context
import android.content.ContextWrapper
import android.content.SharedPreferences
import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import android.widget.FrameLayout
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File

/** Render the same RemoteViews as the launcher in an isolated emulator, without any account. */
@RunWith(AndroidJUnit4::class)
class WidgetPreviewTest {
    @Test fun renderSevenWidgetLayouts() {
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        // Do not depend on a network refresh or a previous test opening the app.
        // Scope the demonstration timetable to this test, leaving actual alarms untouched.
        val target = instrumentation.targetContext
        val fixture = target.getSharedPreferences("noor_widget_fixture", Context.MODE_PRIVATE)
        val day = java.time.LocalDate.now(java.time.ZoneId.of("Europe/Paris"))
        val example = """{"date":"$day","timezone":"Europe/Paris","city":"Mulhouse","qibla":64,
            "timings":{"Fajr":"06:58","Dhuhr":"12:27","Asr":"14:22","Maghrib":"16:39","Isha":"17:55"}}"""
        fixture.edit().clear().putString("schedule", example).apply()
        val context = object : ContextWrapper(target) {
            override fun getSharedPreferences(name: String?, mode: Int): SharedPreferences =
                if (name == "deen_native_prayers") fixture else super.getSharedPreferences(name, mode)
        }
        assertTrue(PrayerScheduleCoordinator.widgetDay(context)?.timings?.size == 5)
        val directory = InstrumentationRegistry.getArguments().getString("additionalTestOutputDir")
        val sizes = listOf(
            Triple(R.layout.prayer_widget, 186, 218),
            Triple(R.layout.prayer_widget_horizontal, 344, 116),
            Triple(R.layout.prayer_widget_next, 186, 156),
            Triple(R.layout.prayer_widget_royal, 344, 276),
            Triple(R.layout.widget_daily_verse, 344, 216),
            Triple(R.layout.widget_daily_reflection, 344, 172),
            Triple(R.layout.widget_daily_hijri, 260, 156)
        )
        val density = context.resources.displayMetrics.density
        for ((layout, width, height) in sizes) {
            val name = context.resources.getResourceEntryName(layout)
            val w = (width * density).toInt()
            val h = (height * density).toInt()
            val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val views = PrayerWidget.buildViews(context, 0, layout, width, height, WidgetStyle(), false)
            instrumentation.runOnMainSync {
                val root = views.apply(context, FrameLayout(context))
                root.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY),
                    View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY))
                root.layout(0, 0, w, h)
                root.draw(Canvas(bitmap))
            }
            assertTrue(name, android.graphics.Color.alpha(bitmap.getPixel(w / 2, h / 2)) > 0)
            if (!directory.isNullOrBlank()) {
                val output = File(directory, "widgets").apply { mkdirs() }
                File(output, "$name.png").outputStream().use {
                    assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it))
                }
            }
            bitmap.recycle()
        }
    }
}
