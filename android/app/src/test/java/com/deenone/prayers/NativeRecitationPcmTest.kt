package com.deenone.prayers

import org.junit.Assert.assertArrayEquals
import org.junit.Test

class NativeRecitationPcmTest {
    @Test fun signedSamplesUseLittleEndianAndRespectLength() {
        val input = shortArrayOf(Short.MIN_VALUE, -1, 0, 1, Short.MAX_VALUE, 42)
        assertArrayEquals(byteArrayOf(0, -128, -1, -1, 0, 0, 1, 0, -1, 127), pcmBytes(input, 5))
    }
}
