package com.deenone.prayers

import org.junit.Assert.assertEquals
import org.junit.Test

class AdhanVoicesTest {
    @Test fun fajrOverridesGeneral() {
        assertEquals(3, AdhanVoices.resolve("Fajr", 1, 3, false))
        assertEquals(1, AdhanVoices.resolve("Isha", 1, 3, false))
    }
    @Test fun defaultAndInvalidChoicesFallBack() {
        assertEquals(2, AdhanVoices.resolve("Fajr", 2, -1, false))
        assertEquals(0, AdhanVoices.resolve("Asr", 999, -1, false))
    }
    @Test fun personalAudioMustExist() {
        assertEquals(100, AdhanVoices.resolve("Fajr", 1, 100, true))
        assertEquals(1, AdhanVoices.resolve("Fajr", 1, 100, false))
        assertEquals(0, AdhanVoices.resolve("Isha", 100, -1, false))
    }
    @Test fun catalogueLabelsMatchCount() {
        assertEquals(AdhanVoices.COUNT, AdhanVoices.labels("Adhan").size)
    }
}
