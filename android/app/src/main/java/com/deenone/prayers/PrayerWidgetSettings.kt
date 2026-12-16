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
        val night = (resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK) ==
            android.content.res.Configuration.UI_MODE_NIGHT_YES
        val colors = WidgetPalette.forTheme(if (night) 1 else 2)
        val accent = android.content.res.ColorStateList.valueOf(colors.accent)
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
        val galleryLabels=when(language){
            "fr" -> listOf("Galerie de fonds","Mosaïque","Croissant","Horizon","Émeraude classique","Arches dorées","Mosaïque émeraude","Nuit étoilée","Croissant nocturne","Mosaïque ivoire","Horizon ivoire","Arches rubis","Horizon rubis","Choisir un fond ne change ni l’opacité ni la taille du texte.")
            "tr" -> listOf("Arka plan galerisi","Mozaik","Hilal","Ufuk","Klasik zümrüt","Altın kemerler","Zümrüt mozaik","Yıldızlı gece","Gece hilali","Fildişi mozaik","Fildişi ufuk","Yakut kemerler","Yakut ufuk","Arka plan seçimi opaklığı veya yazı boyutunu değiştirmez.")
            "de" -> listOf("Hintergrundgalerie","Mosaik","Mondsichel","Horizont","Klassischer Smaragd","Goldene Bögen","Smaragdmosaik","Sternennacht","Nachtsichel","Elfenbeinmosaik","Elfenbeinhorizont","Rubinbögen","Rubinhorizont","Die Hintergrundwahl ändert weder Deckkraft noch Textgröße.")
            "ar" -> listOf("معرض الخلفيات","زخرفة هندسية","هلال","أفق","زمردي كلاسيكي","أقواس ذهبية","زخرفة زمردية","ليلة مرصعة بالنجوم","هلال ليلي","زخرفة عاجية","أفق عاجي","أقواس ياقوتية","أفق ياقوتي","اختيار الخلفية لا يغير العتامة أو حجم النص.")
            else -> listOf("Background gallery","Lattice","Crescent","Horizon","Classic emerald","Golden arches","Emerald lattice","Starry night","Night crescent","Ivory lattice","Ivory horizon","Ruby arches","Ruby horizon","Choosing a background does not change opacity or text size.")
        }
        fun heading(text: String) = TextView(this).apply { this.text=text; setTextColor(colors.accent); textSize=16f; setPadding(0,dp(14),0,dp(4));setTypeface(null,android.graphics.Typeface.BOLD) }
        panel.addView(TextView(this).apply { text=labels[0]; setTextColor(colors.foreground); textSize=24f;setTypeface(android.graphics.Typeface.SERIF,android.graphics.Typeface.BOLD) })
        fun choices(values: List<String>, start: Int, selected: Int): RadioGroup = RadioGroup(this).apply {
            orientation=RadioGroup.VERTICAL
            values.forEachIndexed { index, label -> addView(RadioButton(this@PrayerWidgetSettings).apply { this.id=start+index;text=label;minHeight=dp(48);setTextColor(colors.foreground);buttonTintList=accent }) }
            check(start+selected)
        }
        val themes=choices(labels.subList(1,5),100,original.theme)
        val patterns=choices(labels.subList(6,9)+galleryLabels.subList(1,4),200,original.pattern)
        val sizes=choices(labels.subList(11,14),300,original.textScale)
        val opacityLabel=heading("")
        val opacity=SeekBar(this).apply {max=100;progress=original.opacity;thumbTintList=accent;progressTintList=accent}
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
        panel.addView(heading(galleryLabels[0]))
        val galleryHint=TextView(this).apply{text=galleryLabels[13];textSize=13f;setTextColor(colors.muted)}
        panel.addView(galleryHint)
        val gallery=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL}
        val tiles=mutableListOf<LinearLayout>()
        WidgetGallery.presets.chunked(3).forEachIndexed{rowIndex,presets->
            val row=LinearLayout(this).apply{orientation=LinearLayout.HORIZONTAL}
            presets.forEachIndexed{colIndex,preset->
                val index=rowIndex*3+colIndex
                val name=galleryLabels[4+index]
                val tile=LinearLayout(this).apply{
                    orientation=LinearLayout.VERTICAL
                    gravity=android.view.Gravity.CENTER
                    isClickable=true;isFocusable=true
                    contentDescription=name
                    setPadding(dp(3),dp(5),dp(3),dp(5))
                }
                val img=ImageView(this).apply{
                    scaleType=ImageView.ScaleType.FIT_XY
                    setImageBitmap(WidgetArtwork.background(160,94,WidgetStyle(preset.theme,100,preset.pattern)))
                    importantForAccessibility=View.IMPORTANT_FOR_ACCESSIBILITY_NO
                }
                tile.addView(img,LinearLayout.LayoutParams(-1,dp(64)))
                tile.addView(TextView(this).apply{
                    text=name;textSize=12f;setTextColor(colors.foreground);gravity=android.view.Gravity.CENTER
                    minHeight=dp(42);importantForAccessibility=View.IMPORTANT_FOR_ACCESSIBILITY_NO
                },LinearLayout.LayoutParams(-1,-2))
                tile.setOnClickListener{themes.check(100+preset.theme);patterns.check(200+preset.pattern)}
                tiles.add(tile)
                row.addView(tile,LinearLayout.LayoutParams(0,-2,1f))
            }
            gallery.addView(row,LinearLayout.LayoutParams(-1,-2))
        }
        panel.addView(gallery)
        panel.addView(themes);panel.addView(heading(labels[5]));panel.addView(patterns);panel.addView(opacityLabel);panel.addView(opacity);panel.addView(heading(labels[10]));panel.addView(sizes)
        fun current()=WidgetStyle(themes.checkedRadioButtonId-100,opacity.progress,patterns.checkedRadioButtonId-200,sizes.checkedRadioButtonId-300).normalized()
        fun render(){
            opacityLabel.text=labels[9]+" : "+opacity.progress+"%"
            val selected=current()
            tiles.forEachIndexed{i,tile->
                val preset=WidgetGallery.presets[i]
                val active=selected.theme==preset.theme&&selected.pattern==preset.pattern
                tile.isSelected=active
                tile.background=android.graphics.drawable.GradientDrawable().apply{
                    cornerRadius=dp(10).toFloat()
                    setColor(android.graphics.Color.TRANSPARENT)
                    setStroke(dp(if(active)2 else 1),if(active)colors.accent else 0x33888888)
                }
            }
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
        panel.addView(Button(this).apply{text=labels[15];isAllCaps=false;setTextColor(0xFFFFF2C6.toInt());backgroundTintList=android.content.res.ColorStateList.valueOf(0xFF104B32.toInt());setOnClickListener{WidgetStyle.write(this@PrayerWidgetSettings,id,current());PrayerWidget.refresh(this@PrayerWidgetSettings);finish()}})
        panel.addView(Button(this).apply{text=labels[16];isAllCaps=false;setTextColor(colors.foreground);backgroundTintList=android.content.res.ColorStateList.valueOf(colors.bottom);setOnClickListener{finish()}})
        val scroll = ScrollView(this).apply { setBackgroundColor(colors.top); addView(panel) }
        installSafeWindowInsets(this, scroll)
        setContentView(scroll)
        androidx.core.view.ViewCompat.requestApplyInsets(scroll)
        render()
    }
}
