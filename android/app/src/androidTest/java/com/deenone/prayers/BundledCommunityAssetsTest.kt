package com.deenone.prayers

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class BundledCommunityAssetsTest {
    @Test fun reviewedClientGraphIsPresentAndPrivateServerFilesAreAbsent() {
        val assets = InstrumentationRegistry.getInstrumentation().targetContext.assets
        val expected = listOf(
            "community/feed-client.mjs",
            "community/feed-view.mjs",
            "community/contract.mjs",
            "community/video-link.mjs",
            "community/video-mount-controller.mjs",
            "community/video-player.mjs",
            "community/video-frame.mjs",
            "community/meta-reader-frame.mjs",
            "community/video-services.mjs",
            "community/video-resolution-client.mjs",
            "community/meta-render-client.mjs"
        )
        expected.forEach { path ->
            assets.open("web/$path").use { stream ->
                assertTrue("Empty packaged module: $path", stream.read() >= 0)
            }
        }
        val actual = assets.list("web/community").orEmpty().toSet()
        assertTrue("Missing reviewed modules", actual.containsAll(expected.map { it.substringAfter('/') }))
        assertTrue("Unexpected community asset in APK: $actual", actual.all { name ->
            expected.any { it.substringAfter('/') == name }
        })
    }
}
