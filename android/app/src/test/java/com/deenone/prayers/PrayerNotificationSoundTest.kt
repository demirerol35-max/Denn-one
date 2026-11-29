package com.deenone.prayers

import android.Manifest
import android.app.Application
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.media.AudioManager
import android.provider.Settings
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [28])
class PrayerNotificationSoundTest {
    private val context: Application get() = RuntimeEnvironment.getApplication()
    private val manager get() = context.getSystemService(NotificationManager::class.java)
    private val channelId = "deen_prayer_reminders"

    @Test fun newChannelUsesNotificationSoundAndVibration() {
        PrayerAlarms.ensureChannel(context)
        val channel = manager.getNotificationChannel(channelId)
        assertEquals(Settings.System.DEFAULT_NOTIFICATION_URI, channel.sound)
        assertTrue(channel.shouldVibrate())
        assertEquals(NotificationManager.IMPORTANCE_HIGH, channel.importance)
    }

    @Test fun existingSilentChannelIsPreservedAndReported() {
        manager.createNotificationChannel(NotificationChannel(channelId, "User setting",
            NotificationManager.IMPORTANCE_LOW).apply { setSound(null, null); enableVibration(false) })
        PrayerAlarms.ensureChannel(context)
        val channel = manager.getNotificationChannel(channelId)
        assertNull(channel.sound)
        assertFalse(channel.shouldVibrate())
        assertEquals(NotificationManager.IMPORTANCE_LOW, channel.importance)
        assertFalse(PrayerAlarms.soundStatus(context).getBoolean("channelSoundEnabled"))
    }

    @Test fun vibrateModeAndZeroVolumeAreReportedWithoutChangingThem() {
        val audio = context.getSystemService(AudioManager::class.java)
        audio.ringerMode = AudioManager.RINGER_MODE_VIBRATE
        audio.setStreamVolume(AudioManager.STREAM_NOTIFICATION, 0, 0)
        val status = PrayerAlarms.soundStatus(context)
        assertEquals("vibrate", status.getString("ringerMode"))
        assertEquals(0, status.getInt("notificationVolume"))
        assertEquals(AudioManager.RINGER_MODE_VIBRATE, audio.ringerMode)
        assertEquals(0, audio.getStreamVolume(AudioManager.STREAM_NOTIFICATION))
    }

    @Test fun testUsesRealPrayerChannelWithoutReplacingPrayerOrEnablingAlarms() {
        val prefs = context.getSharedPreferences("deen_native_prayers", Context.MODE_PRIVATE)
        val before = prefs.all.toMap()
        PrayerAlarms.notifyPrayer(context, "Fajr")
        assertTrue(PrayerAlarms.testNotification(context))
        assertEquals(before, prefs.all)
        assertFalse(PrayerScheduleCoordinator.isEnabled(context))
        val notifications = manager.activeNotifications
        assertTrue(notifications.any { it.id == "Fajr".hashCode() })
        val test = notifications.single { it.id == PrayerAlarms.TEST_NOTIFICATION_ID }.notification
        assertEquals(channelId, test.channelId)
        assertEquals(context.getString(R.string.prayer_test_title), test.extras.getString(Notification.EXTRA_TITLE))
        assertEquals(30_000L, test.timeoutAfter)
    }

    @Test fun blockedChannelDoesNotPostATestNotification() {
        manager.createNotificationChannel(NotificationChannel(channelId, "Blocked", NotificationManager.IMPORTANCE_NONE))
        assertFalse(PrayerAlarms.testNotification(context))
        assertTrue(manager.activeNotifications.isEmpty())
    }

    @Test @Config(sdk = [33]) fun runtimePermissionDenialDoesNotPostATestNotification() {
        shadowOf(context).denyPermissions(Manifest.permission.POST_NOTIFICATIONS)
        assertFalse(PrayerAlarms.testNotification(context))
        assertTrue(manager.activeNotifications.isEmpty())
    }

    @Test fun settingsTargetOnlyThisAppsPrayerChannel() {
        val intent = PrayerAlarms.soundSettingsIntent(context)
        assertEquals(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS, intent.action)
        assertEquals(context.packageName, intent.getStringExtra(Settings.EXTRA_APP_PACKAGE))
        assertEquals(channelId, intent.getStringExtra(Settings.EXTRA_CHANNEL_ID))
    }
}
