package com.deenone.prayers

import android.net.Uri
import org.json.JSONObject
import java.net.URL
import javax.net.ssl.HttpsURLConnection
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

/** Blocking network client. Call only on a background thread. */
object PrayerRefreshClient {
    private val format = DateTimeFormatter.ofPattern("dd-MM-uuuu", Locale.ROOT)
    private val names = listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")

    fun fetchDay(source: PrayerWeekPayload.RefreshSource, date: LocalDate, timezone: String): JSONObject? = runCatching {
        require(source.endpoint in setOf("timings", "timingsByCity"))
        ZoneId.of(timezone)
        val uri = Uri.parse("https://api.aladhan.com/v1/${source.endpoint}/${date.format(format)}").buildUpon()
        source.params.forEach { (key, value) -> uri.appendQueryParameter(key, value) }
        val connection = URL(uri.build().toString()).openConnection() as HttpsURLConnection
        connection.connectTimeout = 10000
        connection.readTimeout = 10000
        connection.instanceFollowRedirects = false
        try {
            require(connection.responseCode == 200)
            val body = connection.inputStream.bufferedReader(Charsets.UTF_8).use { reader ->
                val buffer = CharArray(65537)
                var total = 0
                while (total < buffer.size) {
                    val count = reader.read(buffer, total, buffer.size - total)
                    if (count < 0) break
                    total += count
                }
                require(total <= 65536)
                String(buffer, 0, total)
            }
            val root = JSONObject(body)
            require(root.getInt("code") == 200)
            val data = root.getJSONObject("data")
            require(data.getJSONObject("meta").getString("timezone") == timezone)
            require(data.getJSONObject("date").getJSONObject("gregorian").getString("date") == date.format(format))
            val raw = data.getJSONObject("timings")
            val timings = JSONObject()
            names.forEach { name ->
                val match = Regex("^([01]?\\d|2[0-3]):([0-5]\\d)(?:\\s*\\([^()]*\\))?$").matchEntire(raw.getString(name).trim())
                    ?: error("Invalid prayer time")
                timings.put(name, match.groupValues[1].padStart(2, '0') + ":" + match.groupValues[2])
            }
            val day = JSONObject().put("date", date.toString()).put("timezone", timezone).put("timings", timings)
            require(PrayerSchedulePayload.parse(day.toString()) != null)
            day
        } finally {
            connection.disconnect()
        }
    }.getOrNull()
}
