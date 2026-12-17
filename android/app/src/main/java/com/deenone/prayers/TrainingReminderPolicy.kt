package com.deenone.prayers

import org.json.JSONObject
import java.time.*

internal object TrainingReminderPolicy {
    data class Plan(val enabled:Boolean=false,val time:LocalTime=LocalTime.of(19,0),val language:String="fr")
    fun parse(raw:JSONObject):Plan {
        val enabled=raw.get("enabled");require(enabled is Boolean)
        val time=raw.getString("time");require(time.matches(Regex("(?:[01][0-9]|2[0-3]):[0-5][0-9]")))
        val language=raw.getString("language");require(language in listOf("fr","en","tr","de","ar"))
        return Plan(enabled,LocalTime.parse(time),language)
    }
    fun encode(p:Plan)=JSONObject().put("enabled",p.enabled).put("time",p.time.toString()).put("language",p.language)
    fun next(p:Plan,now:Instant,zone:ZoneId,delivered:String?):Instant? =
        DhikrReminderPolicy.next(DhikrReminderPolicy.Setting(p.enabled,p.time),now,zone,delivered)
    fun validDelivery(p:Plan,at:Instant,now:Instant,zone:ZoneId,delivered:String?):Boolean =
        DhikrReminderPolicy.validDelivery(DhikrReminderPolicy.Setting(p.enabled,p.time),at,now,zone,delivered)
}
