package com.deenone.prayers

import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId

internal object EventReminderPolicy {
    data class Entry(val id: String, val date: LocalDate, val time: String, val zone: String, val title: String, val body: String) {
        fun instant(): Long = PrayerInstant.epochMillis(date, time, zone)
    }
    fun parse(array: JSONArray): List<Entry> {
        require(array.length() <= 180)
        val result = (0 until array.length()).map { i ->
            val o = array.getJSONObject(i)
            val id = o.getString("id"); require(id.matches(Regex("[0-9]{4}:[a-zA-Z0-9]+:(?:[137]|maghrib)")))
            val date = LocalDate.parse(o.getString("date")); require(date.year in 1900..2100)
            val time = o.getString("time"); require(time.matches(Regex("[0-2][0-9]:[0-5][0-9]"))); LocalTime.parse(time)
            val zone = o.getString("zone"); ZoneId.of(zone)
            val title = o.getString("title"); val body = o.getString("body")
            require(title.length in 1..160 && body.length in 1..600)
            Entry(id,date,time,zone,title,body)
        }
        require(result.map { it.id }.distinct().size == result.size)
        return result
    }
    fun eligible(entries: List<Entry>, now: Long, delivered: Set<String>) = entries.filter { it.instant() > now && it.id !in delivered }.sortedBy { it.instant() }
}
