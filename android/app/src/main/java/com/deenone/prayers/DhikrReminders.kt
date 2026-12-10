package com.deenone.prayers

import android.Manifest
import android.app.*
import android.content.*
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import org.json.JSONObject
import java.time.Instant
import java.time.ZoneId

/** Private recurring reminders, independent of prayer, event and media alarms. */
internal object DhikrReminders {
    private const val CHANNEL = "deen_dhikr_reminders"
    private fun prefs(c: Context) = c.getSharedPreferences("deen_dhikr_reminders",Context.MODE_PRIVATE)
    private fun code(period: String) = if (period=="morning") 6911 else 6912
    private fun pending(c: Context, period: String, at: Long=0) = PendingIntent.getBroadcast(c,code(period),
        Intent(c,DhikrReminderReceiver::class.java).putExtra("period",period).putExtra("at",at),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    fun plan(c: Context) = runCatching { DhikrReminderPolicy.parse(JSONObject(prefs(c).getString("plan","")!!)) }.getOrElse { DhikrReminderPolicy.defaults() }
    fun allowed(c: Context): Boolean {
        if (Build.VERSION.SDK_INT>=33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) return false
        val nm=c.getSystemService(NotificationManager::class.java)
        return nm.areNotificationsEnabled() && nm.getNotificationChannel(CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE
    }
    fun exact(c: Context): Boolean = Build.VERSION.SDK_INT<31 || c.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()
    private fun words(language: String) = when(language) {
        "en" -> arrayOf("Dhikr reminders","Morning dhikr","Evening dhikr","Your optional personal routine is available.")
        "tr" -> arrayOf("Zikir hatırlatmaları","Sabah zikri","Akşam zikri","İsteğe bağlı kişisel rutinin hazır.")
        "de" -> arrayOf("Dhikr-Erinnerungen","Morgen-Dhikr","Abend-Dhikr","Deine freiwillige persönliche Routine ist verfügbar.")
        "ar" -> arrayOf("تذكيرات الأذكار","أذكار الصباح","أذكار المساء","وردك الشخصي الاختياري متاح.")
        else -> arrayOf("Rappels de dhikr","Dhikr du matin","Dhikr du soir","Ta routine personnelle facultative est disponible.")
    }
    private fun ensureChannel(c: Context,language: String) {
        c.getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel(CHANNEL,words(language)[0],NotificationManager.IMPORTANCE_DEFAULT))
    }
    @Synchronized fun update(c: Context, raw: JSONObject): Boolean = runCatching {
        val p=DhikrReminderPolicy.parse(raw)
        check(prefs(c).edit().putString("plan",DhikrReminderPolicy.encode(p).toString()).commit())
        reschedule(c);true
    }.getOrDefault(false)
    @Synchronized fun reschedule(c: Context): Boolean {
        val p=plan(c);val alarm=c.getSystemService(AlarmManager::class.java);val zone=ZoneId.systemDefault();val now=Instant.now()
        if(p.settings.values.any { it.enabled })ensureChannel(c,p.language)
        var scheduled=true
        for(period in DhikrReminderPolicy.periods){
            alarm.cancel(pending(c,period))
            if(!allowed(c))continue
            val at=DhikrReminderPolicy.next(p.settings.getValue(period),now,zone,prefs(c).getString("sent_"+period,null))?.toEpochMilli() ?: continue
            val pi=pending(c,period,at)
            val ok=runCatching { if(exact(c))alarm.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi) else alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi) }
                .recoverCatching { alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi) }.isSuccess
            scheduled=scheduled&&ok
        }
        return scheduled
    }
    @Synchronized fun receive(c: Context,period: String,at: Long){
        if(period !in DhikrReminderPolicy.periods||at<=0)return
        val p=plan(c);val zone=ZoneId.systemDefault();val now=Instant.now()
        if(allowed(c)&&DhikrReminderPolicy.validDelivery(p.settings.getValue(period),Instant.ofEpochMilli(at),now,zone,prefs(c).getString("sent_"+period,null))){
            ensureChannel(c,p.language);val w=words(p.language)
            val tap=PendingIntent.getActivity(c,6913,Intent(c,MainActivity::class.java).putExtra("openDhikr",true)
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val notification=NotificationCompat.Builder(c,CHANNEL).setSmallIcon(R.drawable.deen_one_notification)
                .setContentTitle(w[if(period=="morning")1 else 2]).setContentText(w[3]).setContentIntent(tap)
                .setAutoCancel(true).setOnlyAlertOnce(true).setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PRIVATE).build()
            runCatching { c.getSystemService(NotificationManager::class.java).notify(code(period),notification) }
                .onSuccess { prefs(c).edit().putString("sent_"+period,now.atZone(zone).toLocalDate().toString()).commit() }
        }
        reschedule(c)
    }
}
class DhikrReminderReceiver: BroadcastReceiver(){
    override fun onReceive(context: Context,intent: Intent){DhikrReminders.receive(context,intent.getStringExtra("period") ?: return,intent.getLongExtra("at",0))}
}
class DhikrReminderRestoreReceiver: BroadcastReceiver(){
    override fun onReceive(context: Context,intent: Intent){
        if(intent.action in listOf(Intent.ACTION_BOOT_COMPLETED,Intent.ACTION_MY_PACKAGE_REPLACED,Intent.ACTION_TIME_CHANGED,Intent.ACTION_TIMEZONE_CHANGED,"android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED"))DhikrReminders.reschedule(context)
    }
}
