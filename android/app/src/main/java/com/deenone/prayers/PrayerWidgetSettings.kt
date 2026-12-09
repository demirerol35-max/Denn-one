package com.deenone.prayers

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.os.Bundle
import android.widget.*

class PrayerWidgetSettings : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
        if (id == AppWidgetManager.INVALID_APPWIDGET_ID || AppWidgetManager.getInstance(this).getAppWidgetInfo(id) == null) { finish(); return }
        val prefs = getSharedPreferences("widget_style", MODE_PRIVATE)
        val panel = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(32, 32, 32, 32) }
        val localized = PrayerAlarms.localizedContext(this)
        val language = localized.resources.configuration.locales[0].language
        panel.layoutDirection = if (language == "ar") android.view.View.LAYOUT_DIRECTION_RTL else android.view.View.LAYOUT_DIRECTION_LTR
        val labels = when (language) {
            "fr" -> listOf("Apparence du widget", "Sombre", "Clair", "Opacité : ", "Enregistrer")
            "tr" -> listOf("Widget görünümü", "Koyu", "Açık", "Opaklık: ", "Kaydet")
            "ar" -> listOf("مظهر الأداة", "داكن", "فاتح", "العتامة: ", "حفظ")
            "de" -> listOf("Widget-Erscheinungsbild", "Dunkel", "Hell", "Deckkraft: ", "Speichern")
            else -> listOf("Widget appearance", "Dark", "Light", "Opacity: ", "Save")
        }
        panel.addView(TextView(this).apply { text = labels[0]; textSize = 24f })
        val themes = RadioGroup(this)
        val red = when (language) {
            "fr" -> "Rouge et or"
            "tr" -> "Kırmızı ve altın"
            "ar" -> "أحمر وذهبي"
            "de" -> "Rot und Gold"
            else -> "Red and gold"
        }
        val royal = when (language) { "fr" -> "Émeraude et or"; "tr" -> "Zümrüt ve altın"; "ar" -> "زمردي وذهبي"; "de" -> "Smaragd und Gold"; else -> "Emerald and gold" }
        listOf(royal, labels[1], labels[2], red).forEachIndexed { index, label ->
            themes.addView(RadioButton(this).apply { this.id = index + 100; text = label })
        }
        themes.check(prefs.getInt("theme_$id", 0).coerceIn(0, 3) + 100)
        panel.addView(themes)
        val label = TextView(this)
        val opacity = SeekBar(this).apply { max = 100; progress = prefs.getInt("opacity_$id", 100) }
        val preview = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(24, 20, 24, 20)
        }
        val title = TextView(this).apply { text = "Deen One"; textSize = 20f }
        val times = TextView(this).apply { textSize = 16f }
        val day = PrayerScheduleCoordinator.widgetDay(this)
        times.text = listOf(
            "Fajr" to R.string.prayer_fajr, "Dhuhr" to R.string.prayer_dhuhr,
            "Asr" to R.string.prayer_asr, "Maghrib" to R.string.prayer_maghrib,
            "Isha" to R.string.prayer_isha
        ).joinToString("\n") { (key, res) -> localized.getString(res) + "   " + (day?.timings?.get(key) ?: "—") }
        preview.addView(title)
        preview.addView(times)
        fun updateLabel() {
            label.text = labels[3] + opacity.progress + "%"
            val theme = themes.checkedRadioButtonId - 100
            val bg = when (theme) { 1 -> 0x181B22; 2 -> 0xF2F0E8; 3 -> 0x781F2C; else -> 0x073E35 }
            val fg = when (theme) { 1 -> 0xFFFFFFFF.toInt(); 2 -> 0xFF174437.toInt(); 3 -> 0xFFFFE0AE.toInt(); else -> 0xFFF4E3AF.toInt() }
            preview.setBackgroundColor(bg or ((opacity.progress * 255 / 100) shl 24))
            title.setTextColor(fg)
            times.setTextColor(fg)
        }
        themes.setOnCheckedChangeListener { _, _ -> updateLabel() }
        updateLabel()
        opacity.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(bar: SeekBar?, progress: Int, fromUser: Boolean) { updateLabel() }
            override fun onStartTrackingTouch(bar: SeekBar?) {}
            override fun onStopTrackingTouch(bar: SeekBar?) {}
        })
        panel.addView(label); panel.addView(opacity)
        panel.addView(preview)
        panel.addView(Button(this).apply {
            text = labels[4]
            setOnClickListener {
                prefs.edit().putInt("theme_$id", themes.checkedRadioButtonId - 100).putInt("opacity_$id", opacity.progress).apply()
                PrayerWidget.refresh(this@PrayerWidgetSettings)
                finish()
            }
        })
        setContentView(ScrollView(this).apply { addView(panel) })
    }
}
