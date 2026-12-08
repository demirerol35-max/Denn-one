package com.deenone.prayers

import android.app.Activity
import android.content.Intent
import android.webkit.WebView
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject

/** Separate origin- and path-restricted channel; prayer bridge stays intact. */
class QuranMediaBridge(private val activity: Activity, private val view: WebView, private val trusted: () -> Boolean) {
    private var reply: JavaScriptReplyProxy? = null
    private val listener: (JSONObject) -> Unit = { state ->
        if (trusted()) runCatching { reply?.postMessage(JSONObject().put("event", "state").put("state", state).toString()) }
    }
    fun attach() {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
        QuranPlaybackService.listener = listener
        WebViewCompat.addWebMessageListener(view, "DeenOneMedia", setOf("https://demirerol35-max.github.io")) { _, message, origin, mainFrame, proxy ->
            if (!mainFrame || origin.scheme != "https" || origin.host != "demirerol35-max.github.io" || origin.port != -1 || !trusted()) return@addWebMessageListener
            val raw = message.data ?: return@addWebMessageListener
            if (raw.length > 185000) return@addWebMessageListener
            val request = runCatching { JSONObject(raw) }.getOrNull() ?: return@addWebMessageListener
            reply = proxy
            val ok = runCatching {
                when (request.optString("type")) {
                    "status" -> Unit
                    "mediaDiagnostics" -> Unit
                    "bluetoothCompatibility" -> {
                        val enabled = request.getJSONObject("payload").getBoolean("enabled")
                        activity.getSharedPreferences(QuranPlaybackService.PREFS, Activity.MODE_PRIVATE).edit().putBoolean("bluetoothPauseToggle", enabled).apply()
                    }
                    "clearMediaDiagnostics" -> QuranPlaybackService.clearMediaDiagnostics()
                    "download" -> check(QuranAudioStore.download(activity, request.getJSONObject("payload")))
                    "cancelDownload" -> QuranAudioStore.cancel()
                    "clearDownloads" -> check(QuranAudioStore.clear(activity))
                    "load", "play", "pause", "stop", "next", "previous", "seek", "settings", "sleep" -> {
                        val type = request.getString("type")
                        if (type == "load") QuranMediaPolicy.validate(request.getJSONObject("payload"))
                        if (type in listOf("load", "play") || QuranPlaybackService.instance != null) {
                            activity.startService(Intent(activity, QuranPlaybackService::class.java).setAction(QuranPlaybackService.ACTION).putExtra("request", request.toString()))
                        }
                    }
                    else -> error("Unknown media command")
                }
            }.isSuccess
            proxy.postMessage(JSONObject().put("id", request.optInt("id")).put("ok", ok)
                .put("bluetoothCompatibility", activity.getSharedPreferences(QuranPlaybackService.PREFS, Activity.MODE_PRIVATE).getBoolean("bluetoothPauseToggle", false))
                .put("version", 1).put("state", QuranPlaybackService.snapshot(activity))
                .apply { if (request.optString("type") == "mediaDiagnostics") put("mediaDiagnostics", QuranPlaybackService.mediaDiagnostics()) }
                .put("download", QuranAudioStore.progress).put("downloading", QuranAudioStore.busy).toString())
        }
    }
    fun close() {
        if (QuranPlaybackService.listener === listener) QuranPlaybackService.listener = null
        reply = null
    }
}
