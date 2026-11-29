package com.deenone.prayers

import org.json.JSONObject
import java.time.LocalDate
import java.time.ZoneId

/**
 * Validated batch of consecutive daily schedules. The native bridge can use
 * this when the web layer has obtained real API times for the next seven days.
 * Never extrapolate one day's prayer times to other dates.
 */
object PrayerWeekPayload {
    data class RefreshSource(val endpoint: String, val params: Map<String, String>)
    data class Week(val timezone: String, val days: List<PrayerSchedulePayload.Schedule>, val refreshSource: RefreshSource? = null)

    private fun parseSource(root: JSONObject): RefreshSource? {
        val source = root.optJSONObject("refreshSource") ?: return null
        val endpoint = source.getString("endpoint")
        require(endpoint == "timings" || endpoint == "timingsByCity")
        val raw = source.getJSONObject("params")
        val allowed = if (endpoint == "timings") setOf("latitude", "longitude", "method") else setOf("city", "country", "method")
        require(raw.keys().asSequence().all { it in allowed })
        val params = raw.keys().asSequence().associateWith { raw.getString(it) }
        params["method"]?.let { require(it.matches(Regex("[0-9]{1,2}"))) }
        if (endpoint == "timings") {
            require(params["latitude"]?.toDoubleOrNull()?.let { it.isFinite() && it in -90.0..90.0 } == true)
            require(params["longitude"]?.toDoubleOrNull()?.let { it.isFinite() && it in -180.0..180.0 } == true)
        } else {
            require(listOf("city", "country").all { key -> params[key]?.let { it.isNotBlank() && it.length <= 150 && it.none { ch -> ch.isISOControl() } } == true })
        }
        return RefreshSource(endpoint, params)
    }

    fun matchesDay(week: Week?, day: PrayerSchedulePayload.Schedule): Boolean =
        week?.days?.firstOrNull { it.date == day.date }?.let {
            it.timezone == day.timezone && it.timings == day.timings && it.city == day.city && it.qibla == day.qibla
        } == true

    fun parse(json: String, requireToday: Boolean = true, allowExpired: Boolean = false): Week? = runCatching {
        val root = JSONObject(json)
        val timezone = root.getString("timezone")
        ZoneId.of(timezone)
        val raw = root.getJSONArray("days")
        require(raw.length() in 1..7) { "Expected 1 to 7 days" }
        val days = (0 until raw.length()).map { index ->
            val item = raw.getJSONObject(index)
            require(item.getString("timezone") == timezone) { "Mixed timezones" }
            PrayerSchedulePayload.parse(item.toString())
                ?: error("Invalid day at index $index")
        }
        require(days.zipWithNext().all { (a, b) -> b.date == a.date.plusDays(1) }) {
            "Days must be consecutive"
        }
        val today = LocalDate.now(ZoneId.of(timezone))
        if (requireToday) require(days.first().date == today) { "Batch must start today" }
        else if (!allowExpired) require(!days.last().date.isBefore(today)) { "Batch has expired" }
        Week(timezone, days, parseSource(root))
    }.getOrNull()
}
