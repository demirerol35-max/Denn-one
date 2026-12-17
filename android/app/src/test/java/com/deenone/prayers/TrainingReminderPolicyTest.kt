package com.deenone.prayers

import org.junit.Test
import org.junit.Assert.*
import java.time.*

class TrainingReminderPolicyTest {
    private val zone=ZoneId.of("Europe/Paris")
    private val plan=TrainingReminderPolicy.Plan(true,LocalTime.of(19,0),"fr")
    @Test fun defaultsAndStrictValidation(){
        assertFalse(TrainingReminderPolicy.Plan().enabled)
        assertEquals(plan,TrainingReminderPolicy.parse(TrainingReminderPolicy.encode(plan)))
        assertTrue(runCatching{TrainingReminderPolicy.parse(TrainingReminderPolicy.encode(plan).put("time","25:00"))}.isFailure)
        assertTrue(runCatching{TrainingReminderPolicy.parse(TrainingReminderPolicy.encode(plan).put("enabled","true"))}.isFailure)
        assertTrue(runCatching{TrainingReminderPolicy.parse(TrainingReminderPolicy.encode(plan).put("language","xx"))}.isFailure)
    }
    @Test fun localTimeDstAndDuplicateProtection(){
        val now=Instant.parse("2027-03-27T16:00:00Z")
        val at=Instant.parse("2027-03-27T18:00:00Z")
        assertEquals(at,TrainingReminderPolicy.next(plan,now,zone,null))
        assertEquals(Instant.parse("2027-03-28T17:00:00Z"),TrainingReminderPolicy.next(plan,now,zone,"2027-03-27"))
        assertNull(TrainingReminderPolicy.next(plan.copy(enabled=false),now,zone,null))
        assertTrue(TrainingReminderPolicy.validDelivery(plan,at,at.plusSeconds(60),zone,null))
        assertFalse(TrainingReminderPolicy.validDelivery(plan,at,at.minusSeconds(1),zone,null))
        assertFalse(TrainingReminderPolicy.validDelivery(plan,at,at.plusSeconds(3601),zone,null))
        assertFalse(TrainingReminderPolicy.validDelivery(plan,at,at,zone,"2027-03-27"))
        assertFalse(TrainingReminderPolicy.validDelivery(plan.copy(enabled=false),at,at,zone,null))
        assertFalse(TrainingReminderPolicy.validDelivery(plan.copy(time=LocalTime.of(20,0)),at,at,zone,null))
    }
}
