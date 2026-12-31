package com.deenone.prayers

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.SystemClock
import android.util.Base64
import android.view.WindowManager
import android.webkit.WebView
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject
import java.util.concurrent.ArrayBlockingQueue
import java.util.concurrent.atomic.AtomicBoolean

/** Frames of 100 ms waiting for the page, in memory only. Four seconds in normal
 * use. While the engine loads, the page may be unable to read for longer: thirty
 * seconds then, until it reports being live. A full queue refuses, never drops. */
internal class NativeFrameQueue(early: Boolean) {
    companion object { const val LIVE = 40; const val EARLY = 300 }
    private val frames = ArrayBlockingQueue<ByteArray>(EARLY)
    @Volatile private var limit = if (early) EARLY else LIVE
    fun offer(frame: ByteArray) = frames.size < limit && frames.offer(frame)
    fun poll(): ByteArray? = frames.poll()
    fun isEmpty() = frames.isEmpty()
    fun clear() = frames.clear()
    fun live() { limit = LIVE }
}

/** Foreground-only capture; PCM is sent only to the reviewed local Quran engine.
 * Nothing is written to storage, uploaded, or logged. A slow consumer fails
 * explicitly instead of dropping samples or growing an unbounded queue. */
class NativeRecitationBridge(private val activity: Activity, private val view: WebView,
                             private val trusted: () -> Boolean, private val canPrompt: () -> Boolean) {
    companion object { const val REQUEST = 1497; const val RATE = 16000; const val FRAME = 1600 }
    private var foreground = false
    private var current: Capture? = null
    private var releasing: Capture? = null
    private var screenHeld = false
    private fun keepScreen(keep: Boolean) {
        if (screenHeld == keep) return
        screenHeld = keep
        if (keep) activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }
    val recording: Boolean get() = current?.finished == false || releasing?.finished == false
    var permissionInFlight = false
        private set
    // Permission prompts do not automatically start a recording. The learner
    // explicitly presses Start again after granting the permission.
    fun permissionResult() { permissionInFlight = false }
    fun resume() { foreground = true }
    fun pause() { foreground = false; cancel() }
    fun cancel() {
        keepScreen(false)
        current?.let { it.cancel(); if (!it.finished) releasing = it }; current = null
    }
    fun close() { pause() }
    private fun permitted() = activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
    private fun reply(proxy: JavaScriptReplyProxy, request: JSONObject, ok: Boolean, extra: JSONObject.() -> Unit = {}) {
        if (trusted() && !activity.isDestroyed) runCatching {
            proxy.postMessage(JSONObject().put("id", request.optInt("id")).put("session", request.optString("session"))
                .put("ok", ok).apply(extra).toString())
        }
    }
    fun attach() {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
        WebViewCompat.addWebMessageListener(view, "DeenOneNativeMic", setOf("https://demirerol35-max.github.io")) { _, message, origin, mainFrame, proxy ->
            if (!mainFrame || origin.scheme != "https" || origin.host != "demirerol35-max.github.io" || origin.port != -1 || !trusted()) return@addWebMessageListener
            val raw = message.data ?: return@addWebMessageListener
            if (raw.length > 512) return@addWebMessageListener
            val req = runCatching { JSONObject(raw) }.getOrNull() ?: return@addWebMessageListener
            val token = req.optString("session")
            if (!token.matches(Regex("[a-f0-9]{32}")) || req.optInt("id", -1) < 1) return@addWebMessageListener
            val type = req.optString("type")
            if (type == "start") {
                if (!foreground || activity.isFinishing || !canPrompt() || permissionInFlight) {
                    reply(proxy, req, false) { put("error", "inactive") }; return@addWebMessageListener
                }
                // A recorder that is closing must still exclude every new
                // AudioRecord, but the explicit Start action can wait briefly
                // for this known transition. Active input remains "busy".
                val block = nativeRecitationStartBlock(
                    current?.finished == false, current?.isActive == true, releasing?.finished == false
                )
                if (block != null) { reply(proxy, req, false) { put("error", block) }; return@addWebMessageListener }
                cancel()
                releasing = null
                if (!permitted()) {
                    permissionInFlight = true
                    if (runCatching { activity.requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), REQUEST) }.isFailure) {
                        permissionInFlight = false
                        reply(proxy, req, false) { put("error", "denied") }
                    } else reply(proxy, req, false) { put("error", "permission") }
                    return@addWebMessageListener
                }
                QuranPlaybackService.interrupt()
                // The page asks for more room only while its engine loads.
                val capture = Capture(token, req.optBoolean("early"))
                current = capture
                Thread({
                    try {
                        capture.run { error -> activity.runOnUiThread {
                            if (current === capture && foreground && trusted()) {
                                if (error == null) {
                                    if (capture.isActive) keepScreen(true)
                                    reply(proxy, req, true) { put("rate", RATE); put("early", capture.early) }
                                } else reply(proxy, req, false) { put("error", error) }
                            }
                        } }
                    } finally {
                        // A late completion from an old recorder must not
                        // clear the screen flag of the next capture.
                        activity.runOnUiThread { if (current === capture) keepScreen(false) }
                    }
                }, "Noor-recitation-input").start()
                return@addWebMessageListener
            }
            val capture = current?.takeIf { it.token == token }
            when (type) {
                "read" -> {
                    if (!foreground || !permitted() || capture == null) {
                        if (capture != null) cancel(); reply(proxy, req, false) { put("error", "inactive") }; return@addWebMessageListener
                    }
                    val error = capture.failure
                    if (error != null) { cancel(); reply(proxy, req, false) { put("error", error) }; return@addWebMessageListener }
                    val data = capture.queue.poll()
                    reply(proxy, req, true) {
                        put("pcm", if (data == null) "" else Base64.encodeToString(data, Base64.NO_WRAP))
                        put("done", capture.finished && capture.queue.isEmpty() && data == null)
                    }
                }
                "live" -> { capture?.queue?.live(); reply(proxy, req, true) }
                "stop" -> { if (capture != null) { capture.stop(); keepScreen(false) }; reply(proxy, req, true) }
                "cancel" -> { if (capture != null) cancel(); reply(proxy, req, true) }
            }
        }
    }
    private class Capture(val token: String, val early: Boolean) {
        private val active = AtomicBoolean(true)
        private val discard = AtomicBoolean(false)
        val isActive: Boolean get() = active.get()
        val queue = NativeFrameQueue(early)
        @Volatile var finished = false; private set
        @Volatile var failure: String? = null; private set
        fun stop() { active.set(false) }
        fun cancel() { discard.set(true); stop(); queue.clear() }
        @Suppress("MissingPermission")
        private fun open(source: Int): AudioRecord? {
            var record: AudioRecord? = null
            return try {
                val minimum = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
                if (minimum <= 0) return null
                record = AudioRecord.Builder().setAudioSource(source)
                    .setAudioFormat(AudioFormat.Builder().setSampleRate(RATE).setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setChannelMask(AudioFormat.CHANNEL_IN_MONO).build())
                    .setBufferSizeInBytes(maxOf(minimum * 2, FRAME * 8)).build()
                check(record.state == AudioRecord.STATE_INITIALIZED)
                record.startRecording()
                check(record.recordingState == AudioRecord.RECORDSTATE_RECORDING)
                record
            } catch (e: Exception) {
                runCatching { record?.release() }; null
            }
        }
        fun run(onStart: (String?) -> Unit) {
            var record: AudioRecord? = null
            var started = false
            try {
                if (!active.get()) return
                record = open(MediaRecorder.AudioSource.VOICE_RECOGNITION)
                if (record == null && active.get()) record = open(MediaRecorder.AudioSource.MIC)
                if (record == null) { failure = "busy"; onStart(failure); return }
                if (!active.get()) return
                started = true; onStart(null)
                val buffer = ShortArray(FRAME)
                var used = 0
                var lastRead = SystemClock.elapsedRealtime()
                val input = record
                while (active.get()) {
                    val n = input.read(buffer, used, FRAME - used, AudioRecord.READ_NON_BLOCKING)
                    if (n < 0) { failure = "read"; break }
                    if (n == 0) {
                        if (SystemClock.elapsedRealtime() - lastRead > 3000) { failure = "read"; break }
                        Thread.sleep(8); continue
                    }
                    lastRead = SystemClock.elapsedRealtime()
                    used += n
                    if (used == FRAME) {
                        if (!queue.offer(pcmBytes(buffer, used))) { failure = "overrun"; break }
                        used = 0
                    }
                }
                if (!discard.get() && failure == null && used > 0 && !queue.offer(pcmBytes(buffer, used))) failure = "overrun"
            } catch (e: Exception) {
                failure = if (started) "read" else "busy"
                if (!started) onStart(failure)
            } finally {
                active.set(false)
                runCatching { record?.stop() }; runCatching { record?.release() }
                if (discard.get() || failure != null) queue.clear()
                finished = true
            }
        }
    }
}

/** Do not open a second recorder until the previous AudioRecord is released.
 * Only the known release transition is eligible for a bounded JavaScript retry. */
internal fun nativeRecitationStartBlock(currentPending: Boolean, currentActive: Boolean, previousPending: Boolean): String? =
    when {
        currentPending && currentActive -> "busy"
        currentPending || previousPending -> "releasing"
        else -> null
    }

/** Explicit little-endian PCM16 encoding, independent of CPU byte order. */
internal fun pcmBytes(samples: ShortArray, length: Int): ByteArray {
    require(length in 0..samples.size)
    return ByteArray(length * 2).also { bytes ->
        for (i in 0 until length) {
            val v = samples[i].toInt()
            bytes[i * 2] = v.toByte(); bytes[i * 2 + 1] = (v shr 8).toByte()
        }
    }
}
