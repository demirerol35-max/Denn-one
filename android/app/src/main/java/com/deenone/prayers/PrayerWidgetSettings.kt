package com.deenone.prayers

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.os.Bundle
import android.view.View
import android.widget.*

class PrayerWidgetSettings : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
        val manager = AppWidgetManager.getInstance(this)
        val info = if (id == AppWidgetManager.INVALID_APPWIDGET_ID) null else manager.getAppWidgetInfo(id)
        val layouts = setOf(R.layout.prayer_widget,R.layout.prayer_widget_horizontal,R.layout.prayer_widget_next,R.layout.prayer_widget_royal,R.layout.widget_daily_reflection,R.layout.widget_daily_verse,R.layout.widget_daily_hijri)
        if (info == null || info.provider.packageName != packageName || info.initialLayout !in layouts) { finish(); return }
        val original = WidgetStyle.read(this,id)
        fun dp(n: Int) = (n * resources.displayMetrics.density + .5f).toInt()
        val panel = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(20),dp(20),dp(20),dp(20)) }
        val localized = PrayerAlarms.localizedContext(this)
        val language = localized.resources.configuration.locales[0].language
        panel.layoutDirection = if (language == "ar") View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
        val labels = when(language) {
            "fr" -> listOf("Personnaliser le widget","Émeraude et or","Nuit","Ivoire","Rouge et or","Fond","Dégradé","Arches","Étoiles","Opacité","Taille du texte","Compacte","Standard","Grande","Aperçu","Enregistrer","Annuler")
            "tr" -> listOf("Widget’i kişiselleştir","Zümrüt ve altın","Gece","Fildişi","Kırmızı ve altın","Arka plan","Gradyan","Kemerler","Yıldızlar","Opaklık","Yazı boyutu","Küçük","Standart","Büyük","Önizleme","Kaydet","İptal")
            "ar" -> listOf("تخصيص الأداة","زمردي وذهبي","ليلي","عاجي","أحمر وذهبي","الخلفية","تدرج","أقواس","نجوم","العتامة","حجم النص","صغير","قياسي","كبير","معاينة","حفظ","إلغاء")
            "de" -> listOf("Widget anpassen","Smaragd und Gold","Nacht","Elfenbein","Rot und Gold","Hintergrund","Verlauf","Bögen","Sterne","Deckkraft","Textgröße","Kompakt","Standard","Groß","Vorschau","Speichern","Abbrechen")
            else -> listOf("Customize widget","Emerald and gold","Night","Ivory","Red and gold","Background","Gradient","Arches","Stars","Opacity","Text size","Compact","Standard","Large","Preview","Save","Cancel")
        }
        fun heading(text: String) = TextView(this).apply { this.text=text; textSize=16f; setPadding(0,dp(14),0,dp(4));setTypeface(null,android.graphics.Typeface.BOLD) }
        panel.addView(TextView(this).apply { text=labels[0]; textSize=24f;setTypeface(null,android.graphics.Typeface.BOLD) })
        fun choices(values: List<String>, start: Int, selected: Int): RadioGroup = RadioGroup(this).apply {
            orientation=RadioGroup.VERTICAL
            values.forEachIndexed { index, label -> addView(RadioButton(this@PrayerWidgetSettings).apply { this.id=start+index;text=label;minHeight=dp(44) }) }
            check(start+selected)
        }
        val themes=choices(labels.subList(1,5),100,original.theme)
        val patterns=choices(labels.subList(6,9),200,original.pattern)
        val sizes=choices(labels.subList(11,14),300,original.textScale)
        val opacityLabel=heading("")
        val opacity=SeekBar(this).apply {max=100;progress=original.opacity}
        panel.addView(heading(labels[14]))
        val opts=manager.getAppWidgetOptions(id)
        val defaultWidth=when(info.initialLayout){R.layout.prayer_widget_next->130;R.layout.prayer_widget,R.layout.widget_daily_hijri->160;else->300}
        val defaultHeight=when(info.initialLayout){R.layout.prayer_widget_next->130;R.layout.prayer_widget_horizontal->100;R.layout.prayer_widget_royal->230;R.layout.widget_daily_reflection,R.layout.widget_daily_hijri->130;else->180}
        val w=opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,defaultWidth).takeIf{it>0}?:defaultWidth
        val h=opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,defaultHeight).takeIf{it>0}?:defaultHeight
        val previewWidth=minOf(dp(w.coerceIn(110,480)), (resources.displayMetrics.widthPixels-dp(40)).coerceAtLeast(dp(110)))
        val previewHeight=dp(h.coerceIn(85,400))
        val preview=FrameLayout(this)
        panel.addView(preview,LinearLayout.LayoutParams(previewWidth,previewHeight).apply{gravity=android.view.Gravity.CENTER_HORIZONTAL})
        panel.addView(themes);panel.addView(heading(labels[5]));panel.addView(patterns);panel.addView(opacityLabel);panel.addView(opacity);panel.addView(heading(labels[10]));panel.addView(sizes)
        fun current()=WidgetStyle(themes.checkedRadioButtonId-100,opacity.progress,patterns.checkedRadioButtonId-200,sizes.checkedRadioButtonId-300).normalized()
        fun render(){
            opacityLabel.text=labels[9]+" : "+opacity.progress+"%"
            preview.removeAllViews()
            val views=PrayerWidget.buildViews(this,id,info.initialLayout,w,h,current(),interactive=false)
            preview.addView(views.apply(this,preview),FrameLayout.LayoutParams(-1,-1))
        }
        themes.setOnCheckedChangeListener{_,_->render()};patterns.setOnCheckedChangeListener{_,_->render()};sizes.setOnCheckedChangeListener{_,_->render()}
        opacity.setOnSeekBarChangeListener(object:SeekBar.OnSeekBarChangeListener{
            override fun onProgressChanged(bar:SeekBar?,progress:Int,fromUser:Boolean){if(fromUser)render()}
            override fun onStartTrackingTouch(bar:SeekBar?){}
            override fun onStopTrackingTouch(bar:SeekBar?){}
        })
        panel.addView(Button(this).apply{text=labels[15];setOnClickListener{WidgetStyle.write(this@PrayerWidgetSettings,id,current());PrayerWidget.refresh(this@PrayerWidgetSettings);finish()}})
        panel.addView(Button(this).apply{text=labels[16];setOnClickListener{finish()}})
        setContentView(ScrollView(this).apply{addView(panel)})
        render()
    }
}
