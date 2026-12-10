package com.deenone.prayers
import org.junit.Test
import org.junit.Assert.*
import java.time.*
class DhikrReminderPolicyTest {
    private val zone=ZoneId.of("Europe/Paris")
    private val on=DhikrReminderPolicy.Setting(true,LocalTime.of(7,0))
    @Test fun defaultsAndRoundTrip(){
        val p=DhikrReminderPolicy.defaults();assertTrue(p.settings.values.none{it.enabled})
        assertEquals(p,DhikrReminderPolicy.parse(DhikrReminderPolicy.encode(p)))
        val malformed=DhikrReminderPolicy.encode(p);malformed.getJSONObject("morning").put("time","25:00")
        assertTrue(runCatching{DhikrReminderPolicy.parse(malformed)}.isFailure)
    }
    @Test fun nextIsLocalAndDeduplicatedAcrossDst(){
        val now=Instant.parse("2027-03-27T05:00:00Z")
        assertEquals(Instant.parse("2027-03-27T06:00:00Z"),DhikrReminderPolicy.next(on,now,zone,null))
        assertEquals(Instant.parse("2027-03-28T05:00:00Z"),DhikrReminderPolicy.next(on,now,zone,"2027-03-27"))
        assertNull(DhikrReminderPolicy.next(on.copy(enabled=false),now,zone,null))
    }
    @Test fun rejectsEarlyStaleChangedAndDuplicateAlarms(){
        val at=Instant.parse("2027-03-27T06:00:00Z")
        assertTrue(DhikrReminderPolicy.validDelivery(on,at,at.plusSeconds(60),zone,null))
        assertFalse(DhikrReminderPolicy.validDelivery(on,at,at.minusSeconds(1),zone,null))
        assertFalse(DhikrReminderPolicy.validDelivery(on,at,at.plusSeconds(3601),zone,null))
        assertFalse(DhikrReminderPolicy.validDelivery(on,at,at,zone,"2027-03-27"))
        assertFalse(DhikrReminderPolicy.validDelivery(on.copy(time=LocalTime.of(8,0)),at,at,zone,null))
    }
}
