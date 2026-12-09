package com.deenone.prayers
import android.app.NotificationManager
import android.os.SystemClock
import android.os.ParcelFileDescriptor
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Test
import org.junit.Assert.*
import org.junit.runner.RunWith
import org.json.JSONArray
import org.json.JSONObject
import java.time.ZonedDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter

@RunWith(AndroidJUnit4::class)
class EventRemindersTest {
    @Test fun eventNotificationSurvivesRestoreWithoutTouchingPrayerSettingsOrDuplicating() {
        val instrumentation=InstrumentationRegistry.getInstrumentation()
        val context=instrumentation.targetContext
        // Read to EOF so the shell permission command has completed before delivery.
        instrumentation.uiAutomation.executeShellCommand("pm grant ${context.packageName} android.permission.POST_NOTIFICATIONS").let {
            ParcelFileDescriptor.AutoCloseInputStream(it).use { stream -> stream.readBytes() }
        }
        assertTrue("Notification permission/channel not available", EventReminders.allowed(context))
        val prefs=context.getSharedPreferences("deen_events",0)
        prefs.edit().clear().commit()
        val prayerBefore=context.getSharedPreferences("deen_native_prayers",0).all.toString()
        val now=ZonedDateTime.now(ZoneId.of("Europe/Paris")).withSecond(0).withNano(0)
        val e=JSONObject().put("id","1448:regaip:1").put("date",now.toLocalDate().toString()).put("time",now.format(DateTimeFormatter.ofPattern("HH:mm"))).put("zone","Europe/Paris").put("title","Regaip Kandili").put("body","Rappel de test")
        val payload=JSONObject().put("events",JSONArray().put(e)).put("nights",JSONArray()).put("enabled",true).put("language","fr")
        assertTrue("Event plan rejected", EventReminders.update(context,payload))
        EventReminders.reschedule(context)
        EventReminders.receive(context,now.toInstant().toEpochMilli())
        val manager=context.getSystemService(NotificationManager::class.java)
        // Android notification delivery is asynchronous across binder processes.
        val deadline=SystemClock.elapsedRealtime()+10000
        var posted=manager.activeNotifications.firstOrNull { it.tag=="1448:regaip:1" }
        while(posted==null && SystemClock.elapsedRealtime()<deadline){
            SystemClock.sleep(100)
            posted=manager.activeNotifications.firstOrNull { it.tag=="1448:regaip:1" }
        }
        assertNotNull("Event notification not posted; delivered=${prefs.getStringSet("delivered",emptySet())}",posted)
        val first=posted!!.postTime
        assertTrue("Event not marked delivered",prefs.getStringSet("delivered",emptySet())!!.contains("1448:regaip:1"))
        EventReminders.receive(context,now.toInstant().toEpochMilli())
        // Allow a duplicate (if any) to propagate before checking the post timestamp.
        SystemClock.sleep(500)
        assertEquals("Duplicate event notification",first,manager.activeNotifications.first { it.tag=="1448:regaip:1" }.postTime)
        assertEquals("Prayer preferences changed",prayerBefore,context.getSharedPreferences("deen_native_prayers",0).all.toString())
        assertTrue("Could not disable event plan",EventReminders.update(context,payload.put("enabled",false)))
        manager.cancel("1448:regaip:1",6903)
        prefs.edit().clear().commit()
    }
}
