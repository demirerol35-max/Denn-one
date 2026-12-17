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

/** Optional generic daily reminder. No access to WebView practice history. */
internal object TrainingReminders {
    private const val CHANNEL="deen_training_reminders"
    private const val ALARM=6921
    private const val TAP=6922
    private fun prefs(c:Context)=c.getSharedPreferences(CHANNEL,Context.MODE_PRIVATE)
    fun plan(c:Context)=runCatching{TrainingReminderPolicy.parse(JSONObject(prefs(c).getString("plan","")!!))}.getOrElse{TrainingReminderPolicy.Plan()}
    private fun pending(c:Context,at:Long=0)=PendingIntent.getBroadcast(c,ALARM,
        Intent(c,TrainingReminderReceiver::class.java).putExtra("at",at),PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    private fun words(lang:String)=when(lang){
        "en"->arrayOf("Memorization reminders","Your Quran practice","Open your plan when you are ready.")
        "tr"->arrayOf("Ezber hatırlatmaları","Kur’an çalışman","Hazır olduğunda programını aç.")
        "de"->arrayOf("Lernerinnerungen","Deine Koran-Übung","Öffne dein Programm, wenn du bereit bist.")
        "ar"->arrayOf("تذكيرات الحفظ","تدريب القرآن","افتح برنامجك عندما تكون مستعدًا.")
        else->arrayOf("Rappels de mémorisation","Ton entraînement du Coran","Ouvre ton programme quand tu es disponible.")
    }
    fun allowed(c:Context):Boolean {
        if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return false
        val nm=c.getSystemService(NotificationManager::class.java)
        return nm.areNotificationsEnabled()&&nm.getNotificationChannel(CHANNEL)?.importance!=NotificationManager.IMPORTANCE_NONE
    }
    private fun ensureChannel(c:Context,p:TrainingReminderPolicy.Plan){
        c.getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel(CHANNEL,words(p.language)[0],NotificationManager.IMPORTANCE_DEFAULT))
    }
    @Synchronized fun update(c:Context,raw:JSONObject):Boolean=runCatching{
        val p=TrainingReminderPolicy.parse(raw)
        check(prefs(c).edit().putString("plan",TrainingReminderPolicy.encode(p).toString()).commit())
        if(!p.enabled)c.getSystemService(NotificationManager::class.java).cancel(ALARM)
        reschedule(c);true
    }.getOrDefault(false)
    @Synchronized fun reschedule(c:Context):Boolean=runCatching{
        val p=plan(c);val alarm=c.getSystemService(AlarmManager::class.java)
        alarm.cancel(pending(c))
        if(!p.enabled||!allowed(c))return false
        ensureChannel(c,p)
        val at=TrainingReminderPolicy.next(p,Instant.now(),ZoneId.systemDefault(),prefs(c).getString("sent",null))?.toEpochMilli()?:return false
        // Intentionally inexact: no additional exact-alarm permission.
        alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pending(c,at));true
    }.getOrDefault(false)
    @Synchronized fun receive(c:Context,at:Long){
        if(at<=0)return
        val p=plan(c);val now=Instant.now();val zone=ZoneId.systemDefault()
        if(allowed(c)&&TrainingReminderPolicy.validDelivery(p,Instant.ofEpochMilli(at),now,zone,prefs(c).getString("sent",null))){
            ensureChannel(c,p)
            val w=words(p.language)
            val tap=PendingIntent.getActivity(c,TAP,Intent(c,MainActivity::class.java).putExtra("openTraining",true)
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val notification=NotificationCompat.Builder(c,CHANNEL).setSmallIcon(R.drawable.deen_one_notification)
                .setContentTitle(w[1]).setContentText(w[2]).setContentIntent(tap)
                .setAutoCancel(true).setOnlyAlertOnce(true).setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PRIVATE).build()
            runCatching{c.getSystemService(NotificationManager::class.java).notify(ALARM,notification)}
                .onSuccess{prefs(c).edit().putString("sent",now.atZone(zone).toLocalDate().toString()).commit()}
        }
        reschedule(c)
    }
}
class TrainingReminderReceiver:BroadcastReceiver(){
    override fun onReceive(context:Context,intent:Intent){TrainingReminders.receive(context,intent.getLongExtra("at",0))}
}
class TrainingReminderRestoreReceiver:BroadcastReceiver(){
    override fun onReceive(context:Context,intent:Intent){
        if(intent.action in listOf(Intent.ACTION_BOOT_COMPLETED,Intent.ACTION_MY_PACKAGE_REPLACED,Intent.ACTION_TIME_CHANGED,Intent.ACTION_TIMEZONE_CHANGED))TrainingReminders.reschedule(context)
    }
}
