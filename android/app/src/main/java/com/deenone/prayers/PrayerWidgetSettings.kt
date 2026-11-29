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
        val labels = when (resources.configuration.locales[0].language) {
            "fr" -> listOf("Apparence du widget", "Sombre", "Clair", "Opacité : ", "Enregistrer")
            "tr" -> listOf("Widget görünümü", "Koyu", "Açık", "Opaklık: ", "Kaydet")
            "ar" -> listOf("مظهر الأداة", "داكن", "فاتح", "العتامة: ", "حفظ")
            "de" -> listOf("Widget-Erscheinungsbild", "Dunkel", "Hell", "Deckkraft: ", "Speichern")
            else -> listOf("Widget appearance", "Dark", "Light", "Opacity: ", "Save")
        }
        panel.addView(TextView(this).apply { text = labels[0]; textSize = 24f })
        val themes = RadioGroup(this)
        val red = when (resources.configuration.locales[0].language) {
            "fr" -> "Rouge et or"
            "tr" -> "Kırmızı ve altın"
            "ar" -> "أحمر وذهبي"
            "de" -> "Rot und Gold"
            else -> "Red and gold"
        }
        listOf("Royal", labels[1], labels[2], red).forEachIndexed { index, label ->
            themes.addView(RadioButton(this).apply { this.id = index + 100; text = label })
        }
        themes.check(prefs.getInt("theme_$id", 0).coerceIn(0, 3) + 100)
        panel.addView(themes)
        val label = TextView(this)
        val opacity = SeekBar(this).apply { max = 100; progress = prefs.getInt("opacity_$id", 100) }
        fun updateLabel() { label.text = labels[3] + opacity.progress + "%" }
        updateLabel()
        opacity.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(bar: SeekBar?, progress: Int, fromUser: Boolean) { updateLabel() }
            override fun onStartTrackingTouch(bar: SeekBar?) {}
            override fun onStopTrackingTouch(bar: SeekBar?) {}
        })
        panel.addView(label); panel.addView(opacity)
        panel.addView(Button(this).apply {
            text = labels[4]
            setOnClickListener {
                prefs.edit().putInt("theme_$id", themes.checkedRadioButtonId - 100).putInt("opacity_$id", opacity.progress).apply()
                PrayerWidget.refresh(this@PrayerWidgetSettings)
                finish()
            }
        })
        setContentView(panel)
    }
}
