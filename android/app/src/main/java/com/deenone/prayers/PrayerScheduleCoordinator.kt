package com.deenone.prayers

import android.content.Context

/**
 * Native schedule coordinator. Call only from a trusted app-owned WebView
 * integration after checking the message origin.
 *
 * The WebView bridge requests explicit user consent before enabling reminders.
 */
object PrayerScheduleCoordinator {
    private const val PREFS = "deen_native_prayers"
    private const val SCHEDULE = "schedule"
    private const val ENABLED = "enabled"
    private const val WEEK = "week"

    /**
     * Accepts a validated daily schedule and replaces the previous day's alarms.
     * Returns false for malformed payloads; never stores invalid data.
     */
    @Synchronized
    fun update(context: Context, payload: String): Boolean {
        val parsed = PrayerSchedulePayload.parse(payload) ?: return false
        // Never replace a valid future schedule with an expired one.
        val todayAtPrayerLocation = java.time.LocalDate.now(java.time.ZoneId.of(parsed.timezone))
        if (parsed.date != todayAtPrayerLocation) return false
        val preferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val enabled = preferences.getBoolean(ENABLED, false)
        // Keep a valid weekly schedule if this daily refresh agrees with it.
        // Also read expired batches for cleanup of their alarm identities.
        val previousWeek = storedWeek(context)
        val oldWeekForCleanup = storedWeek(context, allowExpired = true)
        val matchesWeek = PrayerWeekPayload.matchesDay(previousWeek, parsed)
        // A normal refresh of today's unchanged API times must not erase the
        // future alarms already saved for the coming days.
        if (matchesWeek) { PrayerWidget.refresh(context); return true }
        if (!preferences.edit().putString(SCHEDULE, payload).remove(WEEK).commit()) return false
        oldWeekForCleanup?.let { PrayerAlarms.cancelWeek(context, it.days.map { day -> day.date }) }
        PrayerAlarms.scheduleDay(
            context, parsed.date, parsed.timezone, parsed.timings, enabled
        )
        PrayerWidget.refresh(context)
        EventReminders.reschedule(context)
        return true
    }

    private fun storedWeek(context: Context, allowExpired: Boolean = false): PrayerWeekPayload.Week? =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(WEEK, null)?.let {
                PrayerWeekPayload.parse(it, requireToday = false, allowExpired = allowExpired)
            }

    @Synchronized
    fun updateWeek(context: Context, payload: String): Boolean {
        val week = PrayerWeekPayload.parse(payload) ?: return false
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        // Expired batches still contain PendingIntent identities to cancel.
        val old = storedWeek(context, allowExpired = true)
        // The week supersedes the single-day schedule. Remove its saved
        // identity too, so a delayed daily broadcast cannot notify twice.
        if (!prefs.edit().putString(WEEK, payload).remove(SCHEDULE).commit()) return false
        old?.let { PrayerAlarms.cancelWeek(context, it.days.map { day -> day.date }) }
        PrayerAlarms.cancelAll(context)
        PrayerAlarms.scheduleWeek(context, week.days, isEnabled(context))
        PrayerRefreshJob.reconcile(context)
        PrayerWidget.refresh(context)
        EventReminders.reschedule(context)
        return true
    }

    // The refresh worker uses only a validated, previously selected source.
    // Expired timings are never reused, but their source remains available.
    fun refreshSource(context: Context): PrayerWeekPayload.RefreshSource? =
        storedWeek(context, allowExpired = true)?.refreshSource

    /** Fetch a complete replacement batch off the UI thread. Keep old alarms on failure. */
    fun refreshFromNetwork(context: Context): Boolean {
        if (!isEnabled(context)) return false
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val original = prefs.getString(WEEK, null) ?: return false
        val week = PrayerWeekPayload.parse(original, requireToday = false, allowExpired = true) ?: return false
        val source = week.refreshSource ?: return false
        val today = java.time.LocalDate.now(java.time.ZoneId.of(week.timezone))
        val days = org.json.JSONArray()
        val location = week.days.last()
        for (offset in 0L..6L) {
            val day = PrayerRefreshClient.fetchDay(source, today.plusDays(offset), week.timezone) ?: return false
            location.city?.let { day.put("city", it) }
            location.qibla?.let { day.put("qibla", it) }
            days.put(day)
        }
        val payload = org.json.JSONObject().put("timezone", week.timezone).put("days", days)
            .put("refreshSource", org.json.JSONObject().put("endpoint", source.endpoint)
                .put("params", org.json.JSONObject(source.params))).toString()
        // Do not overwrite a location or schedule changed while downloading.
        return synchronized(this) {
            if (Thread.currentThread().isInterrupted || !isEnabled(context) || prefs.getString(WEEK, null) != original) false
            else updateWeek(context, payload)
        }
    }

    fun widgetDays(context: Context): List<PrayerSchedulePayload.Schedule> =
        storedWeek(context)?.days ?: listOfNotNull(widgetDay(context))

    // Location metadata remains useful after the prayer times expire.
    // Never use this fallback for prayer times or alarms.
    fun widgetLocation(context: Context): PrayerSchedulePayload.Schedule? =
        widgetDay(context) ?: storedWeek(context, allowExpired = true)?.days?.lastOrNull()
        ?: context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(SCHEDULE, null)?.let { PrayerSchedulePayload.parse(it) }

    fun widgetDay(context: Context): PrayerSchedulePayload.Schedule? {
        fun today(day: PrayerSchedulePayload.Schedule) =
            day.date == java.time.LocalDate.now(java.time.ZoneId.of(day.timezone))
        return storedWeek(context)?.days?.firstOrNull { today(it) }
            ?: context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getString(SCHEDULE, null)?.let { PrayerSchedulePayload.parse(it) }?.takeIf { today(it) }
    }

    fun isEnabled(context: Context): Boolean =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(ENABLED, false)

    fun hasSchedule(context: Context): Boolean {
        val now = System.currentTimeMillis()
        if (storedWeek(context)?.days?.any {
                PrayerScheduleAvailability.hasFuturePrayer(it, now)
            } == true) return true
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(SCHEDULE, null)?.let { stored ->
                PrayerSchedulePayload.parse(stored)?.let { parsed ->
                    parsed.date == java.time.LocalDate.now(java.time.ZoneId.of(parsed.timezone)) &&
                        PrayerScheduleAvailability.hasFuturePrayer(parsed, now)
                }
            } == true
    }

    fun expectedAlarmTime(context: Context, prayer: String): Long? {
        if (prayer !in setOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")) return null
        val stored = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(SCHEDULE, null) ?: return null
        val schedule = PrayerSchedulePayload.parse(stored) ?: return null
        val zone = java.time.ZoneId.of(schedule.timezone)
        if (schedule.date != java.time.LocalDate.now(zone)) return null
        val time = schedule.timings[prayer] ?: return null
        return PrayerInstant.epochMillis(schedule.date, time, schedule.timezone)
    }

    fun expectedWeekAlarmTime(context: Context, date: String, prayer: String): Long? {
        val day = storedWeek(context)?.days?.firstOrNull { it.date.toString() == date } ?: return null
        if (day.date.isBefore(java.time.LocalDate.now(java.time.ZoneId.of(day.timezone)))) return null
        val time = day.timings[prayer] ?: return null
        return PrayerInstant.epochMillis(day.date, time, day.timezone)
    }

    /**
     * Mark a validated alarm as delivered before posting its notification.
     * Replayed broadcasts for the same prayer and scheduled instant are ignored.
     */
    @Synchronized
    fun claimDelivery(context: Context, prayer: String, expectedAt: Long): Boolean {
        if (prayer !in setOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha") ||
            expectedAt <= 0L) return false
        val preferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val key = "delivered_$prayer"
        if (preferences.getLong(key, 0L) == expectedAt) return false
        return preferences.edit().putLong(key, expectedAt).commit()
    }

    @Synchronized
    fun setEnabled(context: Context, enabled: Boolean) {
        val preferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (!preferences.edit().putBoolean(ENABLED, enabled).commit()) return
        PrayerRefreshJob.reconcile(context)
        if (!enabled) {
            PrayerAlarms.cancelAll(context)
            storedWeek(context, allowExpired = true)?.let { PrayerAlarms.cancelWeek(context, it.days.map { day -> day.date }) }
            return
        }
        restore(context)
    }

    /**
     * Restores only the stored date. Future dates still require fresh prayer data;
     * never reuse expired times after reboot.
     */
    fun restore(context: Context): Boolean {
        PrayerRefreshJob.reconcile(context)
        val preferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (!preferences.getBoolean(ENABLED, false)) {
            PrayerAlarms.cancelAll(context)
            storedWeek(context, allowExpired = true)?.let { week ->
                PrayerAlarms.cancelWeek(context, week.days.map { it.date })
            }
            return false
        }
        val week = storedWeek(context)
        val now = System.currentTimeMillis()
        if (week != null && week.days.any { day ->
                PrayerScheduleAvailability.hasFuturePrayer(day, now)
            }) {
            PrayerAlarms.cancelAll(context)
            PrayerAlarms.scheduleWeek(context, week.days, true)
            return true
        }
        // An expired weekly batch must not leave alarms pending from earlier
        // dates, even if the device clock or timezone was changed.
        storedWeek(context, allowExpired = true)?.let { expired ->
            PrayerAlarms.cancelWeek(context, expired.days.map { day -> day.date })
        }
        val payload = preferences.getString(SCHEDULE, null)
        if (payload == null) {
            // A previously registered daily PendingIntent can outlive its
            // saved schedule after a partial state change.
            PrayerAlarms.cancelAll(context)
            return false
        }
        val parsed = PrayerSchedulePayload.parse(payload)
        if (parsed == null) {
            PrayerAlarms.cancelAll(context)
            return false
        }
        val today = java.time.LocalDate.now(java.time.ZoneId.of(parsed.timezone))
        if (parsed.date != today) {
            PrayerAlarms.cancelAll(context)
            return false
        }
        if (!PrayerScheduleAvailability.hasFuturePrayer(parsed, now)) {
            PrayerAlarms.cancelAll(context)
            return false
        }
        PrayerAlarms.scheduleDay(
            context, parsed.date, parsed.timezone, parsed.timings, true
        )
        return true
    }

    @Synchronized
    fun clear(context: Context) {
        PrayerAlarms.cancelAll(context)
        storedWeek(context, allowExpired = true)?.let { PrayerAlarms.cancelWeek(context, it.days.map { day -> day.date }) }
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().remove(SCHEDULE).remove(WEEK).apply()
        PrayerRefreshJob.reconcile(context)
        PrayerWidget.refresh(context)
    }
}
