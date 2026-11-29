package com.deenone.prayers

import java.time.LocalDate
import java.time.chrono.HijrahDate
import java.time.temporal.ChronoField

object WidgetHijri {
    private val months = mapOf(
            "fr" to listOf("Mouharram", "Safar", "Rabi al-Awwal", "Rabi ath-Thani", "Joumada al-Oula", "Joumada ath-Thania", "Rajab", "Chaabane", "Ramadan", "Chawwal", "Dhou al-Qada", "Dhou al-Hijja"),
            "en" to listOf("Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Ula", "Jumada al-Thani", "Rajab", "Shaban", "Ramadan", "Shawwal", "Dhu al-Qadah", "Dhu al-Hijjah"),
            "tr" to listOf("Muharrem", "Safer", "Rebiülevvel", "Rebiülahir", "Cemaziyelevvel", "Cemaziyelahir", "Recep", "Şaban", "Ramazan", "Şevval", "Zilkade", "Zilhicce"),
            "de" to listOf("Muharram", "Safar", "Rabi al-Awwal", "Rabi ath-Thani", "Dschumada al-Ula", "Dschumada ath-Thania", "Radschab", "Schaban", "Ramadan", "Schawwal", "Dhu al-Qada", "Dhu al-Hiddscha"),
            "ar" to listOf("محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة")
    )
    fun format(date: LocalDate, language: String): String {
        val hijri = HijrahDate.from(date)
        val names = months[language] ?: months.getValue("fr")
        val suffix = when (language) { "tr" -> "Hicrî"; "ar" -> "هـ"; else -> "AH" }
        return "${hijri.get(ChronoField.DAY_OF_MONTH)} ${names[hijri.get(ChronoField.MONTH_OF_YEAR)-1]} ${hijri.get(ChronoField.YEAR_OF_ERA)} $suffix"
    }
}
