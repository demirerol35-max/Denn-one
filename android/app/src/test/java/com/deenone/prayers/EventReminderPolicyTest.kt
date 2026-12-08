package com.deenone.prayers
import org.junit.Test
import org.junit.Assert.*
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant

class EventReminderPolicyTest {
    private fun entry(id: String="1448:regaip:1", date: String="2026-12-09", time: String="09:00") = JSONObject()
        .put("id",id).put("date",date).put("time",time).put("zone","Europe/Paris").put("title","Regaip Kandili").put("body","J-1")
    @Test fun resolvesParisAndSkipsDeliveredOrExpired() {
        val parsed=EventReminderPolicy.parse(JSONArray().put(entry()))
        assertEquals(Instant.parse("2026-12-09T08:00:00Z").toEpochMilli(),parsed.single().instant())
        assertEquals(1,EventReminderPolicy.eligible(parsed,Instant.parse("2026-12-08T08:00:00Z").toEpochMilli(),emptySet()).size)
        assertTrue(EventReminderPolicy.eligible(parsed,0,setOf("1448:regaip:1")).isEmpty())
        assertTrue(EventReminderPolicy.eligible(parsed,parsed.single().instant(),emptySet()).isEmpty())
    }
    @Test fun rejectsDuplicateMalformedAndOversizedPlans() {
        val invalid=listOf(JSONArray().put(entry()).put(entry()),JSONArray().put(entry().put("zone","invalid")),JSONArray().put(entry().put("title","x".repeat(161))),JSONArray().put(entry(date="2026-02-31")),JSONArray().put(entry(time="28:00")),JSONArray().put(entry(id="other")))
        for (array in invalid) assertTrue(runCatching { EventReminderPolicy.parse(array) }.isFailure)
    }
    @Test fun daylightSavingUsesLocationZone() {
        val winter=EventReminderPolicy.parse(JSONArray().put(entry(date="2027-03-27"))).single()
        val summer=EventReminderPolicy.parse(JSONArray().put(entry(date="2027-03-28"))).single()
        assertEquals(23*60*60*1000L,summer.instant()-winter.instant())
    }
}
