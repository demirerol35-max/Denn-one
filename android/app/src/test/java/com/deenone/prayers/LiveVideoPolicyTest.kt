package com.deenone.prayers

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class LiveVideoPolicyTest {
    private val url = "https://www.youtube-nocookie.com/embed/eC4LfEVxvKg?autoplay=0&playsinline=1&controls=1&rel=0"

    @Test fun onlyReviewedVideoSubframesOnTrustedPage() {
        assertTrue(LiveVideoPolicy.allows(url, false, true))
        assertTrue(LiveVideoPolicy.allows(url.replace("eC4LfEVxvKg", "Rs7St51oDDc"), false, true))
        assertFalse(LiveVideoPolicy.allows(url, true, true))
        assertFalse(LiveVideoPolicy.allows(url, false, false))
    }

    @Test fun blocksUnreviewedAndAmbiguousUrls() {
        for (bad in listOf(
            url.replace("https:", "http:"),
            url.replace("www.youtube-nocookie.com", "www.youtube-nocookie.com.evil.example"),
            url.replace("www.youtube-nocookie.com", "evil.example@www.youtube-nocookie.com"),
            url.replace("www.youtube-nocookie.com", "www.youtube-nocookie.com:443"),
            url.replace("eC4LfEVxvKg", "AAAAAAAAAAA"),
            url.replace("autoplay=0", "autoplay=1"),
            url + "&extra=1",
            url + "#fragment",
            "not a URL"
        )) assertFalse(bad, LiveVideoPolicy.allows(bad, false, true))
    }
}
