package com.deenone.prayers

import org.junit.Assert.*
import org.junit.Test
import org.json.JSONObject
import org.json.JSONArray

class QuranMediaPolicyTest {
    private val url = "https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3"
    private fun queue() = JSONObject().put("surah", 1).put("title", "Al-Fatiha").put("reciter", "ar.alafasy")
        .put("tracks", JSONArray().put(JSONObject().put("verse", 1).put("url", url)))
    @Test fun permitsReviewedRecitersOnly() {
        assertTrue(QuranMediaPolicy.validAudioUrl(url))
        assertTrue(QuranMediaPolicy.validAudioUrl(url.replace("ar.alafasy", "ar.husary")))
        assertTrue(QuranMediaPolicy.validAudioUrl(url.replace("128/ar.alafasy", "192/ar.abdurrahmaansudais")))
        for (bad in listOf(url.replace("https:", "http:"), url.replace("cdn.islamic.network", "cdn.islamic.network.evil.test"),
            url.replace("https://", "https://user@"), url + "?secret=yes", url + "#fragment", url.replace("/1.mp3", "/6237.mp3"),
            url.replace(".network/", ".network:444/"), "file:///data/data/private")) assertFalse(bad, QuranMediaPolicy.validAudioUrl(bad))
    }
    @Test fun validatesWholeQueueBeforePlayingOrDownloading() {
        assertEquals(1, QuranMediaPolicy.validate(queue()).getInt("surah"))
        for (invalid in listOf(queue().put("surah", 0), queue().put("reciter", "ar.husary"), queue().put("index", 1),
            queue().put("tracks", JSONArray()), queue().put("title", "x".repeat(161)),
            queue().put("tracks", JSONArray().put(JSONObject().put("verse", 2).put("url", url))))) {
            assertTrue(runCatching { QuranMediaPolicy.validate(invalid) }.isFailure)
        }
    }
    @Test fun settingsAreBounded() {
        assertEquals(1f, QuranMediaPolicy.speed(Double.NaN))
        assertEquals(.75f, QuranMediaPolicy.speed(-2.0))
        assertEquals(1.5f, QuranMediaPolicy.speed(100.0))
        assertEquals(1, QuranMediaPolicy.repetitions(999))
        assertEquals(10000L, QuranMediaPolicy.gap(10))
        assertEquals(0L, QuranMediaPolicy.gap(999))
    }
}
