package com.deenone.prayers

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class BundledRecitationAssetsTest {
    // The storage generation (-rN) is independent of the public app revision.
    private fun publicShellRevision(shell: String): String? =
        Regex("const CACHE = 'deen-one-shell-v([0-9]+)(?:-r[0-9]+)?';")
            .find(shell)?.groupValues?.get(1)?.let { "V$it" }

    @Test fun shellStorageGenerationDoesNotChangePublicRevision() {
        fun cache(name: String) = "const CACHE = '$name';"
        listOf("deen-one-shell-v335", "deen-one-shell-v335-r2", "deen-one-shell-v335-r103").forEach { name ->
            assertEquals(name, "V335", publicShellRevision(cache(name)))
        }
        assertEquals("V336", publicShellRevision(cache("deen-one-shell-v336-r1")))
        listOf("deen-one-shell-v335-r", "deen-one-shell-v335-extra", "deen-one-shell-v335-r2-v336").forEach { name ->
            assertNull(name, publicShellRevision(cache(name)))
        }
    }

    @Test fun reviewedRecitationModulesAndEntryArePackaged() {
        val assets = InstrumentationRegistry.getInstrumentation().targetContext.assets
        val modules = listOf(
            "recitation-core.mjs",
            "recitation-i18n.mjs",
            "recitation-capture.mjs",
            "recitation-model-prep.mjs",
            "recitation-v251-prep.mjs",
            "recitation-worklet.js",
            "recitation-classic-match.mjs",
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
        val shell = assets.open("web/service-worker.js").bufferedReader().use { it.readText() }
        val revision = publicShellRevision(shell) ?: throw AssertionError("Missing shell revision")
        val reviewUrl = "./recitation-review-ui.mjs?shell=$revision"
        val core = assets.open("web/recitation-core.mjs").bufferedReader().use { it.readText() }
        assertTrue("Recitation build and offline shell revision disagree", core.contains("RECITATION_BUILD='$revision'"))
        assertTrue("Missing review module entry for $revision", html.contains("src=\"$reviewUrl\""))
        assertTrue("Missing revision-qualified review import", html.contains("\"./recitation-review-ui.mjs\":\"$reviewUrl\""))
        assertTrue("Missing active Tilawa preparation module", html.contains("from './recitation-v251-prep.mjs';"))
        assertTrue("Missing active Tilawa SDK entry", html.contains("import('./vendor/tilawa/v251/tilawa.mjs')"))
        val runtime = listOf(
            "tilawa.mjs",
            "runtime/ort-wasm-simd-threaded.jsep.mjs",
            "runtime/ort-wasm-simd-threaded.jsep.wasm",
            "assets/models/tilawa-v3-lite-c16-l256-int8/1/model.onnx",
            "assets/models/tilawa-v5-word-microscope-int8/1/model.onnx",
            "assets/reference/ref-v3.json"
        )
        runtime.forEach { path ->
            assets.open("web/vendor/tilawa/v251/$path").use { stream ->
                assertTrue("Empty active Tilawa resource: $path", stream.read() >= 0)
            }
        }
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
