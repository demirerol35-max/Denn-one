package com.deenone.prayers

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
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
}
