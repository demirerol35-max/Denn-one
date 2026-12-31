package com.deenone.prayers

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class NativeRecitationPcmTest {
    @Test fun startSeparatesAnActiveRecorderFromAnUnfinishedRelease() {
        assertEquals("busy", nativeRecitationStartBlock(true, true, false))
        assertEquals("busy", nativeRecitationStartBlock(true, true, true))
        assertEquals("releasing", nativeRecitationStartBlock(true, false, false))
        assertEquals("releasing", nativeRecitationStartBlock(false, false, true))
        assertEquals("releasing", nativeRecitationStartBlock(true, false, true))
        assertNull(nativeRecitationStartBlock(false, false, false))
    }

    @Test fun signedSamplesUseLittleEndianAndRespectLength() {
        val input = shortArrayOf(Short.MIN_VALUE, -1, 0, 1, Short.MAX_VALUE, 42)
        assertArrayEquals(byteArrayOf(0, -128, -1, -1, 0, 0, 1, 0, -1, 127), pcmBytes(input, 5))
    }

    private fun fill(queue: NativeFrameQueue): Int {
        var n = 0
        while (queue.offer(byteArrayOf((n % 100).toByte()))) n++
        return n
    }

    @Test fun queueHoldsFourSecondsAndThirtyOnlyWhileTheEngineLoads() {
        assertEquals(40, fill(NativeFrameQueue(false)))
        val queue = NativeFrameQueue(true)
        assertEquals(300, fill(queue))
        // Refused, never dropped: the first frame is still the first one.
        for (n in 0 until 300) assertEquals((n % 100).toByte(), queue.poll()!![0])
        assertTrue(queue.isEmpty())
        queue.live()
        assertEquals(40, fill(queue))
        queue.clear()
        assertNull(queue.poll())
        assertTrue(queue.offer(byteArrayOf(1)))
        assertFalse(queue.isEmpty())
    }
}
