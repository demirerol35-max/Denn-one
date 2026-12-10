package com.deenone.prayers

import org.json.JSONObject
import java.time.*

internal object DhikrReminderPolicy {
    val periods = listOf("morning", "evening")
    data class Setting(val enabled: Boolean, val time: LocalTime)
    data class Plan(val language: String, val settings: Map<String, Setting>)
    fun defaults() = Plan("fr", mapOf("morning" to Setting(false, LocalTime.of(7,0)), "evening" to Setting(false, LocalTime.of(19,0))))
    fun parse(raw: JSONObject): Plan {
        val language = raw.getString("language")
        require(language in listOf("fr","en","tr","de","ar"))
        val settings = periods.associateWith { period ->
            val item = raw.getJSONObject(period)
            val enabled = item.get("enabled"); require(enabled is Boolean)
            val time = item.getString("time"); require(time.matches(Regex("[0-9]{2}:[0-9]{2}")))
            Setting(enabled, LocalTime.parse(time))
        }
        return Plan(language, settings)
    }
    fun encode(plan: Plan): JSONObject = JSONObject().put("language",plan.language).also { o ->
        for ((period,s) in plan.settings) o.put(period,JSONObject().put("enabled",s.enabled).put("time",s.time.toString()))
    }
    fun next(setting: Setting, now: Instant, zone: ZoneId, delivered: String?): Instant? {
        if (!setting.enabled) return null
        var date = now.atZone(zone).toLocalDate()
        var at = date.atTime(setting.time).atZone(zone).toInstant()
        if (!at.isAfter(now) || delivered == date.toString()) { date = date.plusDays(1); at = date.atTime(setting.time).atZone(zone).toInstant() }
        return at
    }
    fun validDelivery(setting: Setting, at: Instant, now: Instant, zone: ZoneId, delivered: String?): Boolean {
        val date = at.atZone(zone).toLocalDate()
        return setting.enabled && !at.isAfter(now) && Duration.between(at,now) <= Duration.ofHours(1) &&
            date == now.atZone(zone).toLocalDate() && delivered != date.toString() &&
            date.atTime(setting.time).atZone(zone).toInstant() == at
    }
}
