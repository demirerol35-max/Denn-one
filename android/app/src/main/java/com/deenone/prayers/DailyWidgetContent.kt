package com.deenone.prayers

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.util.TypedValue
import android.widget.RemoteViews
import org.json.JSONObject
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

/** The bundled JSON is checked against the existing web catalogues in CI.
 * No generated religious text, external connection or user data is required. */
object DailyWidgetContent {
    val languages = listOf("fr","en","tr","de","ar")
    data class Verse(val ref: String, val arabic: String, val title: Map<String,String>)
    data class Catalogue(val reflections: List<List<String>>, val verses: List<Verse>) {
        fun reflection(date: LocalDate, language: String): String =
            reflections[index(date, reflections.size)][languages.indexOf(language).coerceAtLeast(0)]
        fun verse(date: LocalDate): Verse = verses[index(date,verses.size)]
    }
    fun index(date: LocalDate, size: Int): Int {
        require(size > 0)
        return Math.floorMod(date.toEpochDay(),size.toLong()).toInt()
    }
    fun parse(text: String): Catalogue {
        val root = JSONObject(text)
        require(root.getInt("version") == 1)
        val langs = root.getJSONArray("languages")
        require((0 until langs.length()).map { langs.getString(it) } == languages)
        val rows = root.getJSONArray("reflections")
        require(rows.length() == 365)
        val reflections = (0 until rows.length()).map { i ->
            val row=rows.getJSONArray(i)
            require(row.length()==languages.size)
            (0 until row.length()).map { row.getString(it).also { s -> require(s.isNotBlank()) } }
        }
        val list=root.getJSONArray("verses")
        require(list.length()>0)
        val verses=(0 until list.length()).map { i ->
            val row=list.getJSONObject(i)
            val ref=row.getString("ref")
            val ar=row.getString("arabic")
            require(ref.matches(Regex("[1-9][0-9]{0,2}:[1-9][0-9]{0,2}")) && ar.isNotBlank() && ar.length<=100)
            val title=row.getJSONObject("title")
            Verse(ref,ar,languages.associateWith { title.getString(it).also { s -> require(s.isNotBlank()) } })
        }
        require(verses.map { it.ref }.toSet().size==verses.size)
        return Catalogue(reflections,verses)
    }
    @Volatile private var catalogue: Catalogue?=null
    fun load(context: Context): Catalogue? {
        catalogue?.let { return it }
        return synchronized(this) {
            catalogue ?: runCatching {
                context.assets.open("web/data/widget-daily.json").bufferedReader(Charsets.UTF_8).use { parse(it.readText()) }
            }.getOrNull()?.also { catalogue=it }
        }
    }
}

object DailyWidgetViews {
    fun isDaily(layout:Int)=layout==R.layout.widget_daily_reflection||layout==R.layout.widget_daily_verse||layout==R.layout.widget_daily_hijri
    fun build(context:Context,id:Int,layout:Int,width:Int,height:Int,style:WidgetStyle,interactive:Boolean):RemoteViews {
        val localized=PrayerAlarms.localizedContext(context)
        val locale=localized.resources.configuration.locales[0]
        val lang=locale.language
        val date=LocalDate.now()
        val dateLabel=date.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(locale))
        val palette=WidgetPalette.forTheme(style.normalized().theme)
        val views=RemoteViews(context.packageName,layout)
        val w=if(width>0)width else if(layout==R.layout.widget_daily_hijri)160 else 300
        val h=if(height>0)height else if(layout==R.layout.widget_daily_verse)180 else 130
        views.setImageViewBitmap(R.id.widget_background,WidgetArtwork.background(w,h,style))
        val title:Int
        val body:String
        val subtitle:String
        val detail:String
        val size:Float
        when(layout){
            R.layout.widget_daily_reflection->{
                title=R.string.widget_daily_reflection
                body=DailyWidgetContent.load(context)?.reflection(date,lang)?:localized.getString(R.string.widget_daily_unavailable)
                subtitle=dateLabel
                detail=localized.getString(R.string.widget_daily_original)
                size=if(w<260||h<125)14f else 17f
            }
            R.layout.widget_daily_verse->{
                val verse=DailyWidgetContent.load(context)?.verse(date)
                title=R.string.widget_daily_verse
                body=verse?.arabic?:localized.getString(R.string.widget_daily_unavailable)
                subtitle=verse?.let { localized.getString(R.string.widget_daily_quran,it.ref) }?:dateLabel
                detail=verse?.title?.get(lang)?:verse?.title?.get("fr")?:""
                size=if(w<260||h<155)17f else 21f
            }
            else->{
                title=R.string.widget_daily_hijri
                val offset=WidgetHijri.offset(context)
                body=runCatching { WidgetHijri.format(date,lang,offset) }.getOrDefault("—")
                subtitle=dateLabel
                detail=localized.getString(R.string.widget_daily_hijri_note)+(if(offset==0) "" else " · "+(if(offset>0) "+" else "−")+kotlin.math.abs(offset))
                size=if(w<180||h<125)18f else 23f
            }
        }
        views.setTextViewText(R.id.widget_title,localized.getString(title))
        views.setTextViewText(R.id.widget_daily_body,body)
        views.setTextViewText(R.id.widget_date,subtitle)
        views.setTextViewText(R.id.widget_daily_detail,detail)
        views.setTextViewTextSize(R.id.widget_title,TypedValue.COMPLEX_UNIT_SP,style.font(if(w<180)12f else 14f))
        views.setTextViewTextSize(R.id.widget_date,TypedValue.COMPLEX_UNIT_SP,style.font(11f))
        views.setTextViewTextSize(R.id.widget_daily_body,TypedValue.COMPLEX_UNIT_SP,style.font(size))
        views.setTextViewTextSize(R.id.widget_daily_detail,TypedValue.COMPLEX_UNIT_SP,style.font(10f))
        views.setTextColor(R.id.widget_title,palette.accent)
        views.setTextColor(R.id.widget_settings,palette.accent)
        views.setTextColor(R.id.widget_daily_body,palette.foreground)
        views.setTextColor(R.id.widget_date,palette.muted)
        views.setTextColor(R.id.widget_daily_detail,palette.muted)
        if(interactive){
            views.setOnClickPendingIntent(R.id.widget_root,PendingIntent.getActivity(context,700,Intent(context,MainActivity::class.java),PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
            views.setOnClickPendingIntent(R.id.widget_settings,PendingIntent.getActivity(context,id,Intent(context,PrayerWidgetSettings::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id),PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        }
        return views
    }
}

class DailyReflectionWidget:PrayerWidget(R.layout.widget_daily_reflection)
class DailyVerseWidget:PrayerWidget(R.layout.widget_daily_verse)
class DailyHijriWidget:PrayerWidget(R.layout.widget_daily_hijri)
