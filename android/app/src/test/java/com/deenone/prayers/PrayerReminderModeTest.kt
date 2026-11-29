package com.deenone.prayers

import org.junit.Assert.assertEquals
import org.junit.Test

class PrayerReminderModeTest {
    @Test fun defaultPreservesExistingPreference() {
        assertEquals(1, PrayerReminderMode.resolve(0, false))
        assertEquals(2, PrayerReminderMode.resolve(0, true))
    }
    @Test fun explicitModesOverrideGlobalPreference() {
        for (mode in 1..4) {
            assertEquals(mode, PrayerReminderMode.resolve(mode, false))
            assertEquals(mode, PrayerReminderMode.resolve(mode, true))
        }
    }
    @Test fun invalidValuesFallBackToGlobalPreference() {
        for (mode in listOf(Int.MIN_VALUE, -1, 5, Int.MAX_VALUE)) {
            assertEquals(1, PrayerReminderMode.resolve(mode, false))
            assertEquals(2, PrayerReminderMode.resolve(mode, true))
        }
    }
    @Test fun fiveCanonicalPrayersInOrder() {
        assertEquals(listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"), PrayerReminderMode.prayers)
    }
}
