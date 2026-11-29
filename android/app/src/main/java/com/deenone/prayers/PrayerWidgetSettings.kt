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
        val fr = resources.configuration.locales[0].language == "fr"
        panel.addView(TextView(this).apply { text = if (fr) "Apparence du widget" else "Widget appearance"; textSize = 24f })
        val themes = RadioGroup(this)
        listOf("Royal", if (fr) "Sombre" else "Dark", if (fr) "Clair" else "Light").forEachIndexed { index, label ->
            themes.addView(RadioButton(this).apply { this.id = index + 100; text = label })
        }
        themes.check(prefs.getInt("theme_$id", 0) + 100)
        panel.addView(themes)
        val label = TextView(this)
        val opacity = SeekBar(this).apply { max = 100; progress = prefs.getInt("opacity_$id", 100) }
        fun updateLabel() { label.text = (if (fr) "Opacité : " else "Opacity: ") + opacity.progress + "%" }
        updateLabel()
        opacity.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(bar: SeekBar?, progress: Int, fromUser: Boolean) { updateLabel() }
            override fun onStartTrackingTouch(bar: SeekBar?) {}
            override fun onStopTrackingTouch(bar: SeekBar?) {}
        })
        panel.addView(label); panel.addView(opacity)
        panel.addView(Button(this).apply {
            text = if (fr) "Enregistrer" else "Save"
            setOnClickListener {
                prefs.edit().putInt("theme_$id", themes.checkedRadioButtonId - 100).putInt("opacity_$id", opacity.progress).apply()
                PrayerWidget.refresh(this@PrayerWidgetSettings)
                finish()
            }
        })
        setContentView(panel)
    }
}
