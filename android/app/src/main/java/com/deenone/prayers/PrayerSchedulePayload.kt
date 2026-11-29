package com.deenone.prayers

import org.json.JSONObject
import java.time.LocalDate
import java.time.ZoneId
import java.time.LocalTime

/**
 * Validates the prayer schedule passed from the Deen One web layer.
 * The trusted Android WebView bridge passes these validated values to native alarms.
 */
object PrayerSchedulePayload {
    data class Schedule(
        val date: LocalDate,
        val timezone: String,
        val timings: Map<String, String>,
        val city: String? = null,
        val qibla: Double? = null
    )

    private val names = listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")
    // Accept plain HH:mm or an API timezone suffix, never arbitrary trailing text.
    private val clock = Regex("^(([01]\\d|2[0-3]):[0-5]\\d)(?: \\([^()\\s]+\\))?$")

    fun parse(json: String): Schedule? = runCatching {
        val data = JSONObject(json)
        val date = LocalDate.parse(data.getString("date"))
        val timezone = data.getString("timezone")
        ZoneId.of(timezone) // reject invalid timezone before scheduling
        val raw = data.getJSONObject("timings")
        val timings = names.associateWith { prayer ->
            val rawTime = raw.getString(prayer).trim()
            val value = clock.matchEntire(rawTime)?.groupValues?.get(1)
                ?: error("Invalid time for $prayer")
            LocalTime.parse(value)
            value
        }
        val city = data.optString("city", "").trim().take(100).takeIf { it.isNotEmpty() && it != "null" }
        val qibla = data.optDouble("qibla").takeIf { it.isFinite() && it >= 0 && it < 360 }
        Schedule(date, timezone, timings, city, qibla)
    }.getOrNull()
}
