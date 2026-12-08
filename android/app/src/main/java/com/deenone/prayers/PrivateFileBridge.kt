package com.deenone.prayers

import android.app.Activity
import android.content.Intent
import android.webkit.WebView
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject

/** User-selected document export only. Never receives passwords or clear progress. */
class PrivateFileBridge(private val activity: Activity, private val view: WebView, private val trusted: () -> Boolean) {
    private var pending: Triple<Int, ByteArray, JavaScriptReplyProxy>? = null
    fun attach() {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
        WebViewCompat.addWebMessageListener(view, "DeenOneFiles", setOf("https://demirerol35-max.github.io")) { _, message, origin, main, proxy ->
            if (!main || origin.scheme != "https" || origin.host != "demirerol35-max.github.io" || origin.port != -1 || !trusted()) return@addWebMessageListener
            val raw = message.data ?: return@addWebMessageListener
            if (raw.length > 3000000) return@addWebMessageListener
            val r = runCatching { JSONObject(raw) }.getOrNull() ?: return@addWebMessageListener
            val id = r.optInt("id")
            val ok = runCatching {
                check(pending == null)
                val png = r.getString("type") in listOf("saveCard", "shareCard")
                val bytes: ByteArray
                val name: String
                val mime: String
                if (png) {
                    bytes = android.util.Base64.decode(r.getString("data"), android.util.Base64.DEFAULT)
                    check(bytes.size in 8..2000000 && bytes.take(8) == listOf(137.toByte(),80,78,71,13,10,26,10).map { it.toByte() })
                    name = "deen-one-event.png"; mime = "image/png"
                } else {
                    check(r.getString("type") == "saveBackup")
                    val data = r.getString("data")
                    check(data.length <= 1000000)
                    val envelope = JSONObject(data)
                    check(envelope.optString("format") == "deen-one-progress" && envelope.optString("cipher") == "AES-256-GCM")
                    bytes = data.toByteArray(Charsets.UTF_8)
                    name = "deen-one-quran-backup.json"; mime = "application/json"
                }
                if (r.getString("type") == "shareCard") {
                    val directory = java.io.File(activity.cacheDir,"event-cards").apply { mkdirs() }
                    directory.listFiles()?.filter { System.currentTimeMillis()-it.lastModified()>86400000 }?.forEach { it.delete() }
                    val file = java.io.File(directory,"event-${System.currentTimeMillis()}.png").apply { writeBytes(bytes) }
                    val uri = androidx.core.content.FileProvider.getUriForFile(activity, activity.packageName+".eventcards",file)
                    val share = Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM,uri)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    activity.startActivity(Intent.createChooser(share,null))
                    proxy.postMessage(JSONObject().put("id",id).put("ok",true).toString())
                    return@addWebMessageListener
                }
                pending = Triple(id, bytes, proxy)
                activity.startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(mime).putExtra(Intent.EXTRA_TITLE, name), REQUEST)
            }.isSuccess
            if (!ok) {
                if (pending?.first == id) pending = null
                proxy.postMessage(JSONObject().put("id", id).put("ok", false).toString())
            }
        }
    }
    fun result(code: Int, result: Int, intent: Intent?): Boolean {
        if (code != REQUEST) return false
        val item = pending ?: return true
        pending = null
        if (result != Activity.RESULT_OK || intent?.data == null) {
            if (trusted()) item.third.postMessage(JSONObject().put("id", item.first).put("ok", false).put("cancelled", true).toString())
            return true
        }
        val uri = intent.data!!
        Thread {
            val ok = runCatching { activity.contentResolver.openOutputStream(uri, "wt")!!.use { it.write(item.second) } }.isSuccess
            activity.runOnUiThread { if (trusted()) runCatching { item.third.postMessage(JSONObject().put("id", item.first).put("ok", ok).toString()) } }
        }.start()
        return true
    }
    fun close() { pending = null }
    companion object { const val REQUEST = 1490 }
}
