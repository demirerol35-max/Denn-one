package com.deenone.prayers

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
import android.os.Build
import android.webkit.WebView
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject

class EventReminderBridge(private val activity: Activity, private val view: WebView, private val trusted: () -> Boolean) {
    private var pending: Pair<Int,JavaScriptReplyProxy>? = null
    fun attach() {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
        WebViewCompat.addWebMessageListener(view,"DeenOneEvents",setOf("https://demirerol35-max.github.io")) { _,message,origin,main,proxy ->
            if (!main || origin.scheme!="https" || origin.host!="demirerol35-max.github.io" || origin.port != -1 || !trusted()) return@addWebMessageListener
            val raw=message.data ?: return@addWebMessageListener
            if (raw.length>220000) return@addWebMessageListener
            val r=runCatching { JSONObject(raw) }.getOrNull() ?: return@addWebMessageListener
            val id=r.optInt("id")
            val type=r.optString("type")
            val payload=r.optJSONObject("payload")
            val ok=type in listOf("enable","schedule") && payload!=null && EventReminders.update(activity,payload)
            if (ok && type=="enable" && pending==null && Build.VERSION.SDK_INT>=33 && activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) {
                pending=id to proxy
                activity.requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS),REQUEST)
            } else reply(id,proxy,ok)
        }
    }
    private fun reply(id: Int, proxy: JavaScriptReplyProxy, ok: Boolean) {
        if (trusted()) runCatching { proxy.postMessage(JSONObject().put("id",id).put("ok",ok).put("allowed",EventReminders.allowed(activity)).toString()) }
    }
    fun permissionResult() {
        EventReminders.reschedule(activity)
        pending?.let { reply(it.first,it.second,true) };pending=null
    }
    fun close() { pending=null }
    companion object { const val REQUEST=1492 }
}
