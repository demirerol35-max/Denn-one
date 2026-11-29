package com.deenone.prayers

import android.app.*
import android.content.Intent
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.IBinder
import androidx.core.app.NotificationCompat

/** Native playback for explicitly enabled full Adhan reminders. */
class AdhanPlaybackService : Service() {
    private var player: MediaPlayer? = null
    private var focus: android.media.AudioFocusRequest? = null
    private fun releaseFocus() {
        focus?.let { getSystemService(android.media.AudioManager::class.java).abandonAudioFocusRequest(it) }
        focus = null
    }
    private val handler = android.os.Handler(android.os.Looper.getMainLooper())
    private val timeout = Runnable { stopSelf() }
    override fun onBind(intent: Intent?): IBinder? = null
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action != "play") { stopSelf(); return START_NOT_STICKY }
        if (PrayerReminderMode.mode(this, intent.getStringExtra("prayer")) != 2) { stopSelf(); return START_NOT_STICKY }
        val audio = getSystemService(android.media.AudioManager::class.java)
        if (audio.ringerMode != android.media.AudioManager.RINGER_MODE_NORMAL) { stopSelf(); return START_NOT_STICKY }
        val manager = getSystemService(NotificationManager::class.java)
        if (manager.currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL) { stopSelf(); return START_NOT_STICKY }
        manager.createNotificationChannel(NotificationChannel("deen_adhan_playback", "Adhan", NotificationManager.IMPORTANCE_LOW))
        val stop = PendingIntent.getService(this, 810, Intent(this, AdhanPlaybackService::class.java).setAction("stop"), PendingIntent.FLAG_IMMUTABLE)
        val notification = NotificationCompat.Builder(this, "deen_adhan_playback")
            .setSmallIcon(R.drawable.deen_one_notification).setContentTitle("Adhan")
            .setOngoing(true).addAction(0, "■", stop).build()
        startForeground(810, notification)
        handler.removeCallbacks(timeout)
        handler.postDelayed(timeout, 10 * 60 * 1000L)
        player?.release()
        player = null
        releaseFocus()
        if (audio.mode != android.media.AudioManager.MODE_NORMAL) {
            ReminderHistory.add(this, "audio_error", "Audio busy")
            stopSelf()
            return START_NOT_STICKY
        }
        val attributes = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build()
        val request = android.media.AudioFocusRequest.Builder(android.media.AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
            .setAudioAttributes(attributes)
            .setOnAudioFocusChangeListener({ change ->
                if (change < 0) {
                    ReminderHistory.add(this, "audio_error", "Audio interrupted")
                    stopSelf()
                }
            }, handler).build()
        focus = request
        if (audio.requestAudioFocus(request) != android.media.AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
            ReminderHistory.add(this, "audio_error", "Audio focus denied")
            stopSelf()
            return START_NOT_STICKY
        }
        try {
            val p = MediaPlayer()
            player = p
            p.setWakeMode(this, android.os.PowerManager.PARTIAL_WAKE_LOCK)
            p.setAudioAttributes(attributes)
            val gain = getSharedPreferences("deen_native_prayers", MODE_PRIVATE).getInt("adhan_volume", 100).coerceIn(0, 100) / 100f
            p.setVolume(gain, gain)
            val prefs = getSharedPreferences("deen_native_prayers", MODE_PRIVATE)
            val generalVoice = prefs.getInt("adhan_voice", 0)
            val fajrVoice = prefs.getInt("adhan_fajr_voice", -1)
            val voice = if (intent.getStringExtra("prayer") == "Fajr" &&
                (fajrVoice in 0 until AdhanVoices.COUNT || (fajrVoice == AdhanCache.CUSTOM && AdhanCache.hasCustom(this)))) fajrVoice else generalVoice
            p.setDataSource(AdhanCache.source(this, voice))
            p.setOnPreparedListener { if (player === it) { it.start(); ReminderHistory.add(this, "audio_start") } }
            p.setOnCompletionListener { ReminderHistory.add(this, "audio_end"); stopSelf() }
            p.setOnErrorListener { _, _, _ -> ReminderHistory.add(this, "audio_error"); stopSelf(); true }
            p.prepareAsync()
        } catch (_: Exception) { ReminderHistory.add(this, "audio_error"); stopSelf() }
        return START_NOT_STICKY
    }
    override fun onDestroy() {
        handler.removeCallbacks(timeout)
        player?.release()
        player = null
        releaseFocus()
        stopForeground(STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }
}
