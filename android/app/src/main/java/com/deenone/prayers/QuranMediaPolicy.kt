package com.deenone.prayers

import org.json.JSONObject
import java.net.URI

/** Shared, strict boundary for playlist, cache and WebView requests. */
object QuranMediaPolicy {
    const val MAX_TRACKS = 286
    const val MAX_DOWNLOAD_BYTES = 200L * 1024 * 1024
    val reciters = setOf("ar.alafasy", "ar.husary", "ar.abdurrahmaansudais")
    fun validAudioUrl(value: String): Boolean = runCatching {
        val uri = URI(value)
        val match = Regex("/quran/audio/(64|128|192)/(ar\\.[a-z]+)/([0-9]+)\\.mp3").matchEntire(uri.path ?: "")
        uri.scheme == "https" && uri.host == "cdn.islamic.network" && uri.rawAuthority == uri.host &&
            uri.rawQuery == null && uri.rawFragment == null && match != null &&
            match.groupValues[2] in reciters && (match.groupValues[3].toIntOrNull() ?: 0) in 1..6236
    }.getOrDefault(false)
    fun validate(raw: JSONObject): JSONObject {
        require(raw.toString().length < 180000)
        require(raw.getInt("surah") in 1..114)
        require(raw.getString("reciter") in reciters)
        require(raw.getString("title").length in 1..160)
        val tracks = raw.getJSONArray("tracks")
        require(tracks.length() in 1..MAX_TRACKS)
        for (i in 0 until tracks.length()) {
            val track = tracks.getJSONObject(i)
            require(track.getInt("verse") == i + 1)
            val url = track.getString("url")
            require(validAudioUrl(url) && url.contains("/" + raw.getString("reciter") + "/"))
        }
        require(raw.optInt("index", 0) in 0 until tracks.length())
        return raw
    }
    fun speed(value: Double): Float = if (value.isFinite()) value.coerceIn(0.75, 1.5).toFloat() else 1f
    fun repetitions(value: Int): Int = if (value in listOf(1, 3, 5, 10)) value else 1
    fun gap(value: Int): Long = if (value in listOf(0, 3, 5, 10)) value * 1000L else 0L
}
