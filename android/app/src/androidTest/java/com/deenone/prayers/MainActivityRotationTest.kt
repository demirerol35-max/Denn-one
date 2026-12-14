package com.deenone.prayers

import android.content.pm.ActivityInfo
import android.content.res.Configuration
import android.os.SystemClock
import android.view.ViewGroup
import android.webkit.WebView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

@RunWith(AndroidJUnit4::class)
class MainActivityRotationTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private fun web(activity: MainActivity): WebView =
        (activity.findViewById<ViewGroup>(android.R.id.content).getChildAt(0) as ViewGroup).getChildAt(0) as WebView

    private fun js(scenario: ActivityScenario<MainActivity>, script: String): String? {
        val latch = CountDownLatch(1)
        var value: String? = null
        scenario.onActivity { web(it).evaluateJavascript(script) { result -> value = result; latch.countDown() } }
        assertTrue("WebView callback timed out", latch.await(10, TimeUnit.SECONDS))
        return value
    }

    private fun eventually(message: String, timeout: Long = 30000, check: () -> Boolean) {
        val deadline = SystemClock.elapsedRealtime() + timeout
        do {
            if (check()) return
            SystemClock.sleep(150)
        } while (SystemClock.elapsedRealtime() < deadline)
        fail(message)
    }

    @Test fun rotationKeepsActivityWebViewRouteAndLiveDocument() {
        val context = instrumentation.targetContext
        instrumentation.uiAutomation.executeShellCommand("pm grant ${context.packageName} android.permission.POST_NOTIFICATIONS").use {
            android.os.ParcelFileDescriptor.AutoCloseInputStream(it).readBytes()
        }
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            fun rotate(request: Int, expected: Int) {
                scenario.onActivity { it.requestedOrientation = request }
                eventually("Requested orientation was not delivered") {
                    var ok = false
                    scenario.onActivity { ok = it.resources.configuration.orientation == expected }
                    ok
                }
            }
            rotate(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT, Configuration.ORIENTATION_PORTRAIT)
            eventually("Bundled application not ready") {
                js(scenario, "typeof window.show === 'function' && typeof window.deenNavigateBack === 'function'") == "true"
            }
            assertEquals("true", js(scenario, "(function(){window.show('prayer',true);window.__rotationProbe='same-document';return !document.getElementById('prayer').hidden})()"))
            lateinit var originalActivity: MainActivity
            lateinit var originalWeb: WebView
            scenario.onActivity { originalActivity = it; originalWeb = web(it) }
            for ((request, expected) in listOf(
                ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE to Configuration.ORIENTATION_LANDSCAPE,
                ActivityInfo.SCREEN_ORIENTATION_PORTRAIT to Configuration.ORIENTATION_PORTRAIT
            )) {
                rotate(request, expected)
                scenario.onActivity { assertSame(originalActivity, it); assertSame(originalWeb, web(it)) }
                assertEquals("true", js(scenario, "window.__rotationProbe==='same-document' && location.hash==='#prayer' && !document.getElementById('prayer').hidden"))
            }
        }
    }
}
