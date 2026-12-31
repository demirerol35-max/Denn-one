package com.deenone.prayers
import android.content.Context
object PrayerReminderMode {
    internal const val SOUND_CHANNEL = "deen_prayer_reminders"
    internal const val VIBRATION_CHANNEL = "deen_prayer_vibration"

    internal fun channelId(mode: Int): String? = when (mode) {
        1, 2 -> SOUND_CHANNEL
        3 -> VIBRATION_CHANNEL
        else -> null
    }

    val prayers = listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")
    fun resolve(selected: Int, fullAdhan: Boolean): Int =
        if (selected in 1..4) selected else if (fullAdhan) 2 else 1

    fun mode(context: Context, prayer: String?): Int {
        val prefs = context.getSharedPreferences("deen_native_prayers", Context.MODE_PRIVATE)
        val selected = if (prayer in prayers) prefs.getInt("mode_" + prayer, 0) else 0
        return resolve(selected, prefs.getBoolean("full_adhan", false))
    }
}
