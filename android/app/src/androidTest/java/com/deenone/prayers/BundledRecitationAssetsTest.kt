package com.deenone.prayers

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class BundledRecitationAssetsTest {
    @Test fun reviewedRecitationModulesAndEntryArePackaged() {
        val assets = InstrumentationRegistry.getInstrumentation().targetContext.assets
        val modules = listOf(
            "recitation-core.mjs",
            "recitation-i18n.mjs",
            "recitation-capture.mjs",
            "recitation-model-prep.mjs",
            "recitation-review-ui.mjs",
            "remote-exams-ui.mjs",
            "remote-exams-crypto.mjs"
        )
        modules.forEach { path ->
            assets.open("web/$path").use { stream ->
                assertTrue("Empty packaged module: $path", stream.read() >= 0)
            }
        }
        val html = assets.open("web/vision.html").bufferedReader().use { it.readText() }
        assertTrue("Missing review module entry", html.contains("src=\"./recitation-review-ui.mjs\""))
        val shell = assets.open("web/service-worker.js").bufferedReader().use { it.readText() }
        modules.forEach { path ->
            assertTrue("Missing static cache module: $path", shell.contains("'./$path'"))
        }
        val review = assets.open("web/recitation-review-ui.mjs").bufferedReader().use { it.readText() }
        assertTrue("Missing review entry point", review.contains("mountRecitationReview"))
        assertTrue("Missing daily goal", review.contains("dailyVerseProgress"))
        assertTrue("Missing weekly progress", review.contains("weeklyVerseProgress"))
        assertTrue("Missing exam summary", review.contains("examProgress"))
    }
}
