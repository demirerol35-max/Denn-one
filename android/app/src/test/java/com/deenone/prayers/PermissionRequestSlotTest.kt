package com.deenone.prayers

import org.junit.Assert.*
import org.junit.Test

class PermissionRequestSlotTest {
    @Test fun cancelledPageCannotGiveItsOsResultToNewRequest() {
        val slot = PermissionRequestSlot<Any>()
        val first = Any()
        val second = Any()
        assertTrue(slot.begin(first))
        assertSame(first, slot.cancel())
        assertTrue(slot.inFlight)
        assertFalse(slot.begin(second))
        assertNull(slot.complete())
        assertFalse(slot.inFlight)
        assertTrue(slot.begin(second))
        assertSame(second, slot.complete())
        assertFalse(slot.inFlight)
    }

    @Test fun unrelatedCancellationCannotCancelOriginalRequest() {
        val slot = PermissionRequestSlot<Any>()
        val first = Any()
        assertTrue(slot.begin(first))
        slot.cancelIfSame(Any())
        assertSame(first, slot.complete())
        assertNull(slot.complete())
    }

    @Test fun matchingCancellationKeepsDialogReservedUntilCompletion() {
        val slot = PermissionRequestSlot<Any>()
        val first = Any()
        assertTrue(slot.begin(first))
        slot.cancelIfSame(first)
        assertTrue(slot.inFlight)
        assertFalse(slot.begin(Any()))
        assertNull(slot.complete())
        assertFalse(slot.inFlight)
    }
}
