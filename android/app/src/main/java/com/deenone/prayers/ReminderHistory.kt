package com.deenone.prayers

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

object ReminderHistory {
    private fun prefs(context: Context) = context.getSharedPreferences("deen_reminder_history", Context.MODE_PRIVATE)
    @Synchronized fun add(context: Context, event: String, detail: String = "") {
        val old = runCatching { JSONArray(prefs(context).getString("events", "[]")) }.getOrElse { JSONArray() }
        val next = JSONArray().put(JSONObject().put("at", System.currentTimeMillis()).put("event", event).put("detail", detail))
        for (i in 0 until minOf(old.length(), 49)) next.put(old.getJSONObject(i))
        prefs(context).edit().putString("events", next.toString()).apply()
    }
    @Synchronized fun read(context: Context): JSONArray =
        runCatching { JSONArray(prefs(context).getString("events", "[]")) }.getOrElse { JSONArray() }
    @Synchronized fun clear(context: Context) { prefs(context).edit().clear().apply() }
}
