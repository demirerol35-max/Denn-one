package com.deenone.prayers

import android.content.Context
import android.content.pm.ActivityInfo
import android.content.res.Configuration
import android.media.AudioManager
import android.os.SystemClock
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * Android kills the shared WebView renderer first when memory is short. These
 * tests end the real renderer process; without recovery the whole application
 * (and therefore this instrumentation process) dies with it.
 */
@RunWith(AndroidJUnit4::class)
class RendererRecoveryTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val context: Context get() = instrumentation.targetContext

    private fun shell(command: String) = instrumentation.uiAutomation.executeShellCommand(command).use {
        android.os.ParcelFileDescriptor.AutoCloseInputStream(it).readBytes()
    }

    private fun find(view: View): WebView? = when (view) {
        is WebView -> view
        is ViewGroup -> (0 until view.childCount).firstNotNullOfOrNull { find(view.getChildAt(it)) }
        else -> null
    }
    private fun web(activity: MainActivity): WebView? = find(activity.findViewById(android.R.id.content))

    private fun js(scenario: ActivityScenario<MainActivity>, script: String): String? {
        val latch = CountDownLatch(1)
        var value: String? = null
        scenario.onActivity { activity ->
            val view = web(activity)
            if (view == null) latch.countDown()
            else view.evaluateJavascript(script) { result -> value = result; latch.countDown() }
        }
        latch.await(10, TimeUnit.SECONDS) // null while a document is being replaced
        return value
    }

    private fun eventually(message: String, timeout: Long = 240000, check: () -> Boolean) {
        val deadline = SystemClock.elapsedRealtime() + timeout
        do {
            if (check()) return
            SystemClock.sleep(150)
        } while (SystemClock.elapsedRealtime() < deadline)
        fail(message)
    }

    private fun ready(scenario: ActivityScenario<MainActivity>) = eventually("Bundled application not ready") {
        js(scenario, "typeof window.show==='function' && typeof window.deenNavigateBack==='function' && document.readyState==='complete'") == "true"
    }

    private fun current(scenario: ActivityScenario<MainActivity>): WebView? {
        var view: WebView? = null
        scenario.onActivity { view = web(it) }
        return view
    }

    private fun endRenderer(scenario: ActivityScenario<MainActivity>, crash: Boolean = false): WebView {
        val old = current(scenario)!!
        scenario.onActivity {
            if (crash) old.loadUrl("chrome://crash")
            else assertTrue(WebViewCompat.getWebViewRenderProcess(old)!!.terminate())
        }
        return old
    }

    private fun recovered(scenario: ActivityScenario<MainActivity>, old: WebView) {
        eventually("No replacement WebView") { current(scenario).let { it != null && it !== old } }
        ready(scenario)
    }

    private val microphones: Int
        get() = context.getSystemService(AudioManager::class.java).activeRecordingConfigurations.size

    @Before fun prepare() {
        MainActivity.rendererRecovery.reset()
        assumeTrue(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_VIEW_RENDERER_TERMINATE))
        shell("pm grant ${context.packageName} android.permission.POST_NOTIFICATIONS")
        shell("pm grant ${context.packageName} android.permission.RECORD_AUDIO")
    }

    @Test fun lostRendererKeepsTheApplicationRouteAndSavedProgress() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            ready(scenario)
            // Representative keys of each protected family; restored afterwards.
            val saved = mapOf(
                "deen-app-language" to "tr", "deen-app-theme" to "dark",
                "deen-quran-khatm-history" to "[{\"r3\":1}]", "deen-quran-last" to "r3-last",
                "deen-practice-selected-surah" to "112", "deen-vision-correct" to "7",
                "noor-r3-probe" to "الفاتحة"
            )
            val keys = org.json.JSONArray(saved.keys.toList())
            val before = js(scenario, "JSON.stringify($keys.map(k=>localStorage.getItem(k)))")!!
            try {
                js(scenario, "(function(){const v=${org.json.JSONObject(saved)};for(const k in v)localStorage.setItem(k,v[k]);window.show('prayer',true)})()")
                // Immediately after the write: nothing is given time to be flushed.
                recovered(scenario, endRenderer(scenario))
                assertEquals("true", js(scenario, "(function(){const v=${org.json.JSONObject(saved)};return Object.keys(v).every(k=>localStorage.getItem(k)===v[k])})()"))
                assertEquals("\"tr\"", js(scenario, "document.documentElement.lang.split('-')[0]"))
                assertEquals("true", js(scenario, "location.hash==='#prayer' && !document.getElementById('prayer').hidden"))
            } finally {
                js(scenario, "(function(){const o=JSON.parse($before);$keys.forEach((k,i)=>o[i]===null?localStorage.removeItem(k):localStorage.setItem(k,o[i]))})()")
            }
        }
    }

    @Test fun rendererCrashDuringRecitationReleasesTheMicrophoneAndNeverRestartsIt() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            ready(scenario)
            js(scenario, "window.show('self-training',true)")
            js(scenario, "DeenOneNativeMic.postMessage(JSON.stringify({type:'start',id:1,session:'0123456789abcdef0123456789abcdef'}))")
            eventually("Test recording did not start", 20000) { microphones == 1 }
            val old = endRenderer(scenario, crash = true)
            eventually("Microphone still open after the renderer crash", 10000) { microphones == 0 }
            recovered(scenario, old)
            val until = SystemClock.elapsedRealtime() + 6000
            while (SystemClock.elapsedRealtime() < until) {
                assertEquals("Recording restarted without the user", 0, microphones)
                SystemClock.sleep(100)
            }
            assertEquals("true", js(scenario, "document.getElementById('tilawa-stop').disabled && !document.getElementById('tilawa-try').disabled"))
            scenario.onActivity { assertEquals(0, it.window.attributes.flags and android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) }
        }
    }

    @Test fun lossInTheBackgroundWaitsForTheUserAndSurvivesRotation() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            ready(scenario)
            js(scenario, "window.show('prayer',true)")
            var first: MainActivity? = null
            scenario.onActivity { first = it }
            val old = current(scenario)!!
            shell("input keyevent KEYCODE_HOME")
            eventually("Application still visible", 30000) { first!!.window.decorView.windowVisibility != View.VISIBLE }
            instrumentation.runOnMainSync { WebViewCompat.getWebViewRenderProcess(old)!!.terminate() }
            SystemClock.sleep(4000)
            instrumentation.runOnMainSync {
                assertNull("No page may be rebuilt in the background", web(first!!))
                assertFalse(first!!.isDestroyed)
            }
            context.startActivity(android.content.Intent(android.content.Intent.ACTION_MAIN).addCategory(android.content.Intent.CATEGORY_LAUNCHER)
                .setClass(context, MainActivity::class.java).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK or android.content.Intent.FLAG_ACTIVITY_SINGLE_TOP))
            recovered(scenario, old)
            assertEquals("true", js(scenario, "location.hash==='#prayer' && !document.getElementById('prayer').hidden"))
            val rebuilt = current(scenario)
            scenario.onActivity { it.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE }
            eventually("Rotation not delivered after recovery") {
                var landscape = false
                scenario.onActivity { landscape = it.resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE }
                landscape
            }
            assertSame("Rotation must keep the recovered page", rebuilt, current(scenario))
            scenario.onActivity { it.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED }
        }
    }

    @Test fun repeatedLossesStopReloadingAndOfferAManualRetry() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            ready(scenario)
            // Each rebuilt page is lost again at once, as on a phone short of memory.
            repeat(3) {
                val old = endRenderer(scenario)
                eventually("No replacement WebView") { current(scenario).let { it != null && it !== old } }
                eventually("Replacement renderer not started") { js(scenario, "1") == "1" }
            }
            endRenderer(scenario)
            eventually("Lost page still displayed", 20000) { current(scenario) == null }
            SystemClock.sleep(3000)
            assertNull("A fourth automatic reload is a loop", current(scenario))
            lateinit var retry: android.widget.Button
            fun button(view: View): android.widget.Button? = when (view) {
                is android.widget.Button -> view.takeIf { it.isShown }
                is ViewGroup -> (0 until view.childCount).firstNotNullOfOrNull { button(view.getChildAt(it)) }
                else -> null
            }
            scenario.onActivity { retry = button(it.findViewById(android.R.id.content))!!; retry.performClick() }
            eventually("Manual retry did not rebuild the page") { current(scenario) != null }
            ready(scenario)
        }
    }

    @Test fun signInReturningWhileThePageIsLostIsDeliveredOnce() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            ready(scenario)
            var first: MainActivity? = null
            scenario.onActivity { first = it }
            val old = current(scenario)!!
            // The external sign-in page covers the application: a likely moment
            // for Android to reclaim the renderer.
            shell("input keyevent KEYCODE_HOME")
            eventually("Application still visible", 30000) { first!!.window.decorView.windowVisibility != View.VISIBLE }
            instrumentation.runOnMainSync { WebViewCompat.getWebViewRenderProcess(old)!!.terminate() }
            eventually("Loss not handled", 20000) {
                var lost = false
                instrumentation.runOnMainSync { lost = web(first!!) == null }
                lost
            }
            // Synthetic refusal: no account, code or token.
            val callback = android.content.Intent(android.content.Intent.ACTION_VIEW,
                android.net.Uri.parse("deenone://auth/callback?error=access_denied")).setClass(context, MainActivity::class.java)
            instrumentation.runOnMainSync { instrumentation.callActivityOnNewIntent(first, callback) }
            context.startActivity(android.content.Intent(android.content.Intent.ACTION_MAIN).addCategory(android.content.Intent.CATEGORY_LAUNCHER)
                .setClass(context, MainActivity::class.java).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK or android.content.Intent.FLAG_ACTIVITY_SINGLE_TOP))
            recovered(scenario, old)
            val address = "performance.getEntriesByType('navigation')[0].name"
            assertEquals("true", js(scenario, "$address.endsWith('/Denn-one/vision.html?error=access_denied')"))
        }
    }
}
