package com.deenone.prayers

import org.junit.Assert.*
import org.junit.Test

class RendererRecoveryPolicyTest {
    @Test fun repeatedLossesStopAutomaticRecoveryUntilTheWindowHasPassed() {
        val policy = RendererRecoveryPolicy(limit = 3, windowMs = 60_000)
        assertTrue(policy.allow(1_000)); assertTrue(policy.allow(2_000)); assertTrue(policy.allow(3_000))
        assertFalse(policy.allow(4_000))
        // A refusal is not a recovery: it must not postpone the next one.
        assertFalse(policy.allow(60_999))
        assertTrue(policy.allow(61_000))
        assertFalse(policy.allow(61_001))
    }

    @Test fun occasionalLossesAlwaysRecover() {
        val policy = RendererRecoveryPolicy()
        for (i in 0L..50L) assertTrue(policy.allow(i * 120_000))
    }

    @Test fun aPageFailingAfterEverySlowLoadDoesNotReloadForEver() {
        // Interval observed on a slow emulator whose renderer fails on its own.
        val policy = RendererRecoveryPolicy()
        assertEquals(3, (0L..3L).count { policy.allow(it * 75_000) })
    }
}
