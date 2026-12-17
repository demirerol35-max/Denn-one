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

    @Test fun bundledCompassOpensFromHomeAndFitsTheWebView() {
        val context = instrumentation.targetContext
        instrumentation.uiAutomation.executeShellCommand("pm grant ${context.packageName} android.permission.POST_NOTIFICATIONS").use {
            android.os.ParcelFileDescriptor.AutoCloseInputStream(it).readBytes()
        }
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            eventually("Home compass shortcut missing from bundled assets") {
                js(scenario, "!!document.getElementById('noor-home-qibla') && typeof window.deenNavigateBack==='function'") == "true"
            }
            js(scenario, """
                (function(){
                  document.getElementById('deen-opening-skip')?.click();
                  window.show('home',true);
                  document.getElementById('noor-home-qibla').click();
                })()
            """.trimIndent())
            eventually("Compass page should open without a second navigation") {
                js(scenario, "!document.getElementById('qibla').hidden && !document.getElementById('deen-opening')") == "true"
            }
            // Exercise the real WebView with a fixed test bearing. Never request location.
            val fixture = """
                (function(){
                  document.getElementById('qibla-stop').click();
                  window.dispatchEvent(new CustomEvent('deen-qibla-city',{detail:{angle:118.6,city:'Lyon'}}));
                  const dial=document.querySelector('.qibla-dial').getBoundingClientRect();
                  return document.querySelector('.qibla-card').dataset.qiblaMode==='north'
                    && dial.width>100 && dial.left>=-1 && dial.right<=innerWidth+1
                    && document.documentElement.scrollWidth<=innerWidth+1;
                })()
            """.trimIndent()
            eventually("Qibla dial clipped or unavailable in Android WebView") { js(scenario, fixture) == "true" }
            val directory = InstrumentationRegistry.getArguments().getString("additionalTestOutputDir")
            if (!directory.isNullOrBlank() && android.os.Build.HARDWARE in setOf("ranchu", "goldfish")) {
                // App window only, on a fresh CI emulator. Never capture other apps or system UI.
                SystemClock.sleep(500)
                js(scenario, fixture)
                SystemClock.sleep(350)
                val latch = CountDownLatch(1)
                var result = -1
                lateinit var bitmap: android.graphics.Bitmap
                scenario.onActivity { activity ->
                    val view = web(activity)
                    val at = IntArray(2)
                    view.getLocationInWindow(at)
                    val rect = android.graphics.Rect(at[0], at[1], at[0] + view.width, at[1] + view.height)
                    bitmap = android.graphics.Bitmap.createBitmap(view.width, view.height, android.graphics.Bitmap.Config.ARGB_8888)
                    android.view.PixelCopy.request(activity.window, rect, bitmap, { code ->
                        result = code
                        latch.countDown()
                    }, android.os.Handler(android.os.Looper.getMainLooper()))
                }
                assertTrue("No WebView frame", latch.await(10, TimeUnit.SECONDS))
                assertEquals(android.view.PixelCopy.SUCCESS, result)
                val output = java.io.File(directory, "screens").apply { mkdirs() }
                java.io.File(output, "qibla.png").outputStream().use {
                    assertTrue(bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it))
                }
                bitmap.recycle()
            }
            js(scenario, "window.deenNavigateBack()")
            eventually("One back action must return to Home") {
                js(scenario, "!document.getElementById('home').hidden") == "true"
            }
        }
    }
}
