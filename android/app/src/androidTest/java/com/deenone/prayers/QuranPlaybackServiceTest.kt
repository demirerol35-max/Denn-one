package com.deenone.prayers

import android.app.Notification
import android.app.NotificationManager
import android.content.Intent
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.PowerManager
import android.os.SystemClock
import android.webkit.WebView
import android.view.ViewGroup
import java.util.concurrent.atomic.AtomicBoolean
import androidx.lifecycle.Lifecycle
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.MessageDigest

/** Real ExoPlayer + Android notification/session, no network and no mocked player. */
@RunWith(AndroidJUnit4::class)
class QuranPlaybackServiceTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val context = instrumentation.targetContext
    private var scenario: ActivityScenario<MainActivity>? = null
    private fun main(block: () -> Unit) = instrumentation.runOnMainSync(block)
    private fun shell(command: String) { instrumentation.uiAutomation.executeShellCommand(command).use { android.os.ParcelFileDescriptor.AutoCloseInputStream(it).readBytes() } }
    private fun eventually(message: String, timeout: Long = 15000, check: () -> Boolean) {
        val end = SystemClock.elapsedRealtime() + timeout
        while (true) {
            // Evaluate once at the deadline, too: an emulator may resume a delayed poll
            // just after the deadline, with the expected state already established.
            if (check()) return
            val remaining = end - SystemClock.elapsedRealtime()
            if (remaining <= 0) break
            SystemClock.sleep(minOf(100L, remaining))
        }
        fail(message + ": " + snapshot() + "\nMedia diagnostics:\n" + QuranPlaybackService.mediaDiagnostics())
    }
    private fun snapshot(): JSONObject { var value = JSONObject(); main { value = JSONObject(QuranPlaybackService.snapshot(context).toString()) }; return value }
    private fun command(type: String, payload: JSONObject = JSONObject()) = main {
        context.startService(Intent(context, QuranPlaybackService::class.java).setAction(QuranPlaybackService.ACTION)
            .putExtra("request", JSONObject().put("type", type).put("payload", payload).toString()))
    }
    private fun mediaNotification(): Notification? = context.getSystemService(NotificationManager::class.java).activeNotifications
        .map { it.notification }.firstOrNull { it.extras.containsKey(Notification.EXTRA_MEDIA_SESSION) }
    private fun prepare(repeatCount: Int = 1, gap: Int = 0) {
        shell("input keyevent KEYCODE_WAKEUP")
        shell("wm dismiss-keyguard")
        shell("pm grant ${context.packageName} android.permission.POST_NOTIFICATIONS")
        main { context.stopService(Intent(context, QuranPlaybackService::class.java)) }
        eventually("Previous media service still active") {
            var destroyed = false
            main { destroyed = QuranPlaybackService.instance == null }
            destroyed && mediaNotification() == null
        }
        instrumentation.waitForIdleSync()
        context.getSharedPreferences(QuranPlaybackService.PREFS, 0).edit().clear().commit()
        assertFalse("Cleared queue must not be restored from a stale process snapshot", snapshot().has("surah"))
        QuranPlaybackService.clearMediaDiagnostics()
        scenario = ActivityScenario.launch(MainActivity::class.java)
        // Generated PCM fixture decoded by ExoPlayer; only test files use synthetic audio.
        val samples = 8000 * (if (repeatCount > 1) 4 else 6)
        val wave = ByteBuffer.allocate(44 + samples * 2).order(ByteOrder.LITTLE_ENDIAN)
        wave.put("RIFF".toByteArray()).putInt(36 + samples * 2).put("WAVEfmt ".toByteArray())
        wave.putInt(16).putShort(1.toShort()).putShort(1.toShort()).putInt(8000).putInt(16000)
        wave.putShort(2.toShort()).putShort(16.toShort()).put("data".toByteArray()).putInt(samples * 2)
        repeat(samples) { wave.putShort(if (it % 32 < 16) 1000.toShort() else (-1000).toShort()) }
        val tracks = JSONArray()
        for (verse in 1..4) {
            val url = "https://cdn.islamic.network/quran/audio/128/ar.alafasy/${6221 + verse}.mp3"
            val name = MessageDigest.getInstance("SHA-256").digest(url.toByteArray()).joinToString("") { "%02x".format(it) } + ".mp3"
            File(File(context.filesDir, "quran-audio").apply { mkdirs() }, name).writeBytes(wave.array())
            tracks.put(JSONObject().put("verse", verse).put("url", url))
        }
        val payload = JSONObject().put("surah", 112).put("title", "Al-Ikhlas").put("reciter", "ar.alafasy")
            .put("reciterName", "Mishary Rashid Alafasy").put("tracks", tracks)
            .put("repeatCount", repeatCount).put("gap", gap)
        val bridgeReady = AtomicBoolean(false)
        eventually("Packaged WebView media bridge unavailable") {
            scenario!!.onActivity { activity ->
                val root = activity.findViewById<ViewGroup>(android.R.id.content).getChildAt(0) as ViewGroup
                (root.getChildAt(0) as WebView).evaluateJavascript(
                    "typeof DeenOneMedia === 'object' && location.pathname === '/Denn-one/vision.html'"
                ) { value -> bridgeReady.set(value == "true") }
            }
            bridgeReady.get()
        }
        val request = JSONObject().put("id", 90001).put("type", "load").put("payload", payload).toString()
        scenario!!.onActivity { activity ->
            val root = activity.findViewById<ViewGroup>(android.R.id.content).getChildAt(0) as ViewGroup
            (root.getChildAt(0) as WebView).evaluateJavascript("DeenOneMedia.postMessage(" + JSONObject.quote(request) + ")", null)
        }
        // Cold WebView / decoder startup on a shared CI emulator can exceed 15 s.
        // Keep the actual playback assertion unchanged.
        eventually("WebView command did not start native playback", 30000) {
            val current = snapshot()
            current.optBoolean("playing") && current.optLong("duration") > 0 && (current.optLong("position") > 100 || (repeatCount > 1 && current.optString("reason") == "gap"))
        }

    }
    @After fun cleanUp() {
        shell("input keyevent KEYCODE_WAKEUP")
        shell("wm dismiss-keyguard")
        scenario?.close()
        scenario = null
        main { context.stopService(Intent(context, QuranPlaybackService::class.java)) }
        eventually("Media service survived cleanup") {
            var destroyed = false
            main { destroyed = QuranPlaybackService.instance == null }
            destroyed && mediaNotification() == null
        }
        instrumentation.waitForIdleSync()
        context.getSharedPreferences(QuranPlaybackService.PREFS, 0).edit().clear().commit()
        QuranAudioStore.clear(context)
    }
    @Test fun notificationAndScreenOffQueueWorkBeforeAnyControllerConnects() {
        prepare()
        // Crucially, no MediaController has connected: this failed without addSession.
        eventually("MediaStyle notification missing") { mediaNotification() != null }
        assertTrue(mediaNotification()!!.flags and Notification.FLAG_FOREGROUND_SERVICE != 0)
        eventually("Audio did not start") { snapshot().optLong("position") > 300 }
        scenario!!.moveToState(Lifecycle.State.CREATED)
        shell("input keyevent KEYCODE_SLEEP")
        eventually("Screen did not turn off") { !context.getSystemService(PowerManager::class.java).isInteractive }
        eventually("Queue stalled after the first verse", 22000) { snapshot().optInt("index") >= 2 && snapshot().optBoolean("playing") }
        assertNotNull(mediaNotification())
        @Suppress("DEPRECATION")
        val token = mediaNotification()!!.extras.getParcelable<MediaSession.Token>(Notification.EXTRA_MEDIA_SESSION)!!
        val controller = MediaController(context, token)
        assertTrue(requireNotNull(controller.metadata).getString(MediaMetadata.METADATA_KEY_TITLE).contains("Al-Ikhlas"))
        assertEquals("Mishary Rashid Alafasy", requireNotNull(controller.metadata).getString(MediaMetadata.METADATA_KEY_ARTIST))
        controller.transportControls.pause()
        eventually("External pause failed") { !snapshot().optBoolean("playing") }
        controller.transportControls.seekTo(500)
        eventually("External seek failed") { snapshot().optLong("position") in 400..700 }
        controller.transportControls.play()
        eventually("External resume failed") { snapshot().optBoolean("playing") }
        controller.transportControls.skipToPrevious()
        eventually("External previous failed") { snapshot().optInt("index") == 1 }
        controller.transportControls.skipToNext()
        eventually("External next failed") { snapshot().optInt("index") == 2 }
        assertTrue(requireNotNull(controller.playbackState).actions and PlaybackState.ACTION_PLAY_PAUSE != 0L)
        // Exercise the media-key route used by Bluetooth accessories, not only transportControls.
        fun mediaKey(code: Int) {
            val now = SystemClock.uptimeMillis()
            assertTrue(controller.dispatchMediaButtonEvent(android.view.KeyEvent(now, now, android.view.KeyEvent.ACTION_DOWN, code, 0)))
            controller.dispatchMediaButtonEvent(android.view.KeyEvent(now, now, android.view.KeyEvent.ACTION_UP, code, 0))
        }
        mediaKey(android.view.KeyEvent.KEYCODE_MEDIA_PAUSE)
        eventually("Bluetooth media-key pause failed") { !snapshot().optBoolean("playing") }
        mediaKey(android.view.KeyEvent.KEYCODE_MEDIA_PLAY)
        eventually("Bluetooth media-key play failed") { snapshot().optBoolean("playing") }
        mediaKey(android.view.KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE)
        eventually("Bluetooth toggle pause failed") { !snapshot().optBoolean("playing") }
        mediaKey(android.view.KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE)
        eventually("Bluetooth toggle resume failed") { snapshot().optBoolean("playing") }
        command("stop")
        eventually("Stop did not stop playback") { !snapshot().optBoolean("playing") }
    }
    private fun assertRemainsPaused(expectedReason: String, expectedIndex: Int, duration: Long) {
        val deadline = SystemClock.elapsedRealtime() + duration
        do {
            val current = snapshot()
            val diagnostic = "Expected stable $expectedReason at index $expectedIndex: $current\nMedia diagnostics:\n" + QuranPlaybackService.mediaDiagnostics()
            assertFalse(diagnostic, current.optBoolean("playing"))
            assertEquals(diagnostic, expectedReason, current.optString("reason"))
            assertEquals(diagnostic, expectedIndex, current.optInt("index"))
            SystemClock.sleep(100)
        } while (SystemClock.elapsedRealtime() < deadline)
    }
    @Test fun repeatGapCanBePausedAndAdhanInterruptionDoesNotRestartPlayback() {
        prepare(repeatCount = 3, gap = 3)
        eventually("Repeat gap not reached", 12000) { snapshot().optString("reason") == "gap" }
        command("pause")
        eventually("Gap pause was not acknowledged") { snapshot().optString("reason") == "paused" && !snapshot().optBoolean("playing") }
        assertRemainsPaused("paused", 0, 3500)
        command("play")
        eventually("Repeat resume failed") { snapshot().optString("reason") == "playing" && snapshot().optLong("position") > 200 }
        main { QuranPlaybackService.interrupt() }
        eventually("Adhan/microphone interruption failed") { snapshot().optString("reason") == "interrupted" && !snapshot().optBoolean("playing") }
        val interruptedIndex = snapshot().optInt("index")
        assertRemainsPaused("interrupted", interruptedIndex, 3500)
    }
}
