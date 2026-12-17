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

class TrainingReminderBridge(private val activity:Activity,private val view:WebView,private val trusted:()->Boolean){
    private var pending:Pair<Int,JavaScriptReplyProxy>?=null
    fun attach(){
        if(!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))return
        WebViewCompat.addWebMessageListener(view,"DeenOneTraining",setOf("https://demirerol35-max.github.io")){_,message,origin,main,proxy->
            if(!main||origin.scheme!="https"||origin.host!="demirerol35-max.github.io"||origin.port!=-1||!trusted())return@addWebMessageListener
            val raw=message.data?:return@addWebMessageListener
            if(raw.length>1024)return@addWebMessageListener
            val req=runCatching{JSONObject(raw)}.getOrNull()?:return@addWebMessageListener
            val id=req.optInt("id")
            when(req.optString("type")){
                "get"->reply(id,proxy,true)
                "save"->{
                    if(pending!=null){reply(id,proxy,false);return@addWebMessageListener}
                    val payload=req.optJSONObject("payload")
                    val ok=payload!=null&&TrainingReminders.update(activity,payload)
                    if(ok&&TrainingReminders.plan(activity).enabled&&Build.VERSION.SDK_INT>=33&&activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
                        pending=id to proxy
                        activity.requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS),REQUEST)
                    }else reply(id,proxy,ok)
                }
                else->reply(id,proxy,false)
            }
        }
    }
    private fun reply(id:Int,proxy:JavaScriptReplyProxy,ok:Boolean){
        if(trusted())runCatching{proxy.postMessage(JSONObject().put("id",id).put("ok",ok)
            .put("allowed",TrainingReminders.allowed(activity)).put("scheduled",TrainingReminders.reschedule(activity))
            .put("plan",TrainingReminderPolicy.encode(TrainingReminders.plan(activity))).toString())}
    }
    fun permissionResult(){val request=pending;pending=null;request?.let{reply(it.first,it.second,true)}}
    fun close(){pending=null}
    companion object{const val REQUEST=1494}
}
