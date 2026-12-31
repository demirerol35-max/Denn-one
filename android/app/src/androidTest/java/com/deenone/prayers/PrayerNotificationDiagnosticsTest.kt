package com.deenone.prayers

import android.app.Notification
import android.app.NotificationManager
import android.media.AudioManager
import android.os.Build
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class PrayerNotificationDiagnosticsTest {
    @Test fun ordinaryTestPostsOnPrayerChannelWithoutChangingPrayerPreferences() {
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        val context = instrumentation.targetContext
        if (Build.VERSION.SDK_INT >= 33) {
            instrumentation.uiAutomation.executeShellCommand(
                "pm grant ${context.packageName} android.permission.POST_NOTIFICATIONS"
            ).let { ParcelFileDescriptor.AutoCloseInputStream(it).use { stream -> stream.readBytes() } }
        }
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.cancel(PrayerNotificationDiagnostics.TEST_NOTIFICATION_ID)
        val prefs = context.getSharedPreferences("deen_native_prayers", 0)
        val previous = prefs.all.toMap()
        PrayerAlarms.ensureChannel(context)
        assertTrue("Prayer notification blocked on test device", PrayerAlarms.notificationsAllowed(context))
        try {
            val state = PrayerNotificationDiagnostics.soundState(context)
            assertTrue(state.has("channelSoundEnabled"))
            assertTrue(state.has("ringerMode"))
            assertEquals(context.getSystemService(AudioManager::class.java)
                .getStreamVolume(AudioManager.STREAM_NOTIFICATION), state.getInt("notificationVolume"))
            assertTrue(state.has("doNotDisturb"))
            assertTrue(PrayerNotificationDiagnostics.sendTest(context))
            assertFalse("Rapid repeat should be rate-limited", PrayerNotificationDiagnostics.sendTest(context))
            val deadline = SystemClock.elapsedRealtime() + 10_000L
            var posted = manager.activeNotifications.firstOrNull {
                it.id == PrayerNotificationDiagnostics.TEST_NOTIFICATION_ID
            }
            while (posted == null && SystemClock.elapsedRealtime() < deadline) {
                SystemClock.sleep(100)
                posted = manager.activeNotifications.firstOrNull {
                    it.id == PrayerNotificationDiagnostics.TEST_NOTIFICATION_ID
                }
            }
            assertNotNull("Ordinary test notification not posted", posted)
            val notification = posted!!.notification
            val localized = PrayerAlarms.localizedContext(context)
            val (title, body) = PrayerNotificationDiagnostics.testText(localized.resources.configuration.locales[0].language)
            assertEquals(PrayerAlarms.CHANNEL, notification.channelId)
            assertEquals(title, notification.extras.getCharSequence(Notification.EXTRA_TITLE)?.toString())
            assertEquals(body, notification.extras.getCharSequence(Notification.EXTRA_TEXT)?.toString())
            assertEquals(previous, prefs.all.toMap())
        } finally {
            manager.cancel(PrayerNotificationDiagnostics.TEST_NOTIFICATION_ID)
        }
    }

    @Test fun vibrationAndDisabledModesUseTheirOwnDeliveryPolicy() {
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        val context = instrumentation.targetContext
        if (Build.VERSION.SDK_INT >= 33) {
            instrumentation.uiAutomation.executeShellCommand(
                "pm grant ${context.packageName} android.permission.POST_NOTIFICATIONS"
            ).let { ParcelFileDescriptor.AutoCloseInputStream(it).use { stream -> stream.readBytes() } }
        }
        val manager = context.getSystemService(NotificationManager::class.java)
        val prayer = "Asr"
        val id = prayer.hashCode()
        manager.cancel(id)
        PrayerAlarms.ensureChannel(context)
        try {
            assertFalse(PrayerAlarms.notificationsAllowed(context, 4))
            assertFalse(PrayerAlarms.notifyPrayer(context, prayer, 4))
            assertNotNull(manager.getNotificationChannel(PrayerReminderMode.VIBRATION_CHANNEL))
            assertTrue(PrayerAlarms.notificationsAllowed(context, 3))
            assertTrue(PrayerAlarms.notifyPrayer(context, prayer, 3))
            val deadline = SystemClock.elapsedRealtime() + 10_000L
            var posted = manager.activeNotifications.firstOrNull { it.id == id }
            while (posted == null && SystemClock.elapsedRealtime() < deadline) {
                SystemClock.sleep(100)
                posted = manager.activeNotifications.firstOrNull { it.id == id }
            }
            assertNotNull("Vibration prayer notification not posted", posted)
            assertEquals(PrayerReminderMode.VIBRATION_CHANNEL, posted!!.notification.channelId)
        } finally {
            manager.cancel(id)
        }
    }

    @Test fun allFiveLanguagesClearlyIdentifyTheTest() {
        val messages = listOf("fr","en","tr","de","ar").map { PrayerNotificationDiagnostics.testText(it) }
        assertEquals(5, messages.toSet().size)
        assertTrue(messages.all { it.first.isNotBlank() && it.second.isNotBlank() })
    }
}
