package com.deenone.prayers
import android.app.NotificationManager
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
        instrumentation.uiAutomation.executeShellCommand("pm grant ${context.packageName} android.permission.POST_NOTIFICATIONS").close()
        val prefs=context.getSharedPreferences("deen_events",0)
        prefs.edit().clear().commit()
        val prayerBefore=context.getSharedPreferences("deen_native_prayers",0).all.toString()
        val now=ZonedDateTime.now(ZoneId.of("Europe/Paris")).withSecond(0).withNano(0)
        val e=JSONObject().put("id","1448:regaip:1").put("date",now.toLocalDate().toString()).put("time",now.format(DateTimeFormatter.ofPattern("HH:mm"))).put("zone","Europe/Paris").put("title","Regaip Kandili").put("body","Rappel de test")
        val payload=JSONObject().put("events",JSONArray().put(e)).put("nights",JSONArray()).put("enabled",true).put("language","fr")
        assertTrue(EventReminders.update(context,payload))
        EventReminders.reschedule(context)
        EventReminders.receive(context,now.toInstant().toEpochMilli())
        val manager=context.getSystemService(NotificationManager::class.java)
        assertTrue(manager.activeNotifications.any { it.tag=="1448:regaip:1" })
        val first=manager.activeNotifications.first { it.tag=="1448:regaip:1" }.postTime
        EventReminders.receive(context,now.toInstant().toEpochMilli())
        assertEquals(first,manager.activeNotifications.first { it.tag=="1448:regaip:1" }.postTime)
        assertEquals(prayerBefore,context.getSharedPreferences("deen_native_prayers",0).all.toString())
        assertTrue(EventReminders.update(context,payload.put("enabled",false)))
        manager.cancel("1448:regaip:1",6903)
        prefs.edit().clear().commit()
    }
}
