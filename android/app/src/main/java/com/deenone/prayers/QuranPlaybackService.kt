package com.deenone.prayers

import android.app.PendingIntent
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.ForwardingPlayer
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import androidx.media3.session.CommandButton
import androidx.media3.session.SessionCommand
import androidx.media3.session.SessionError
import androidx.media3.session.SessionResult
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import android.os.Bundle
import android.os.PowerManager
import org.json.JSONObject

/** Owns the entire queue: no WebView callback is needed to advance a verse. */
@androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
class QuranPlaybackService : MediaSessionService() {
    private val mediaArtwork: ByteArray? by lazy {
        runCatching {
            val drawable = requireNotNull(getDrawable(R.drawable.deen_one_launcher))
            val bitmap = android.graphics.Bitmap.createBitmap(256, 256, android.graphics.Bitmap.Config.ARGB_8888)
            try {
                drawable.setBounds(0, 0, 256, 256)
                drawable.draw(android.graphics.Canvas(bitmap))
                java.io.ByteArrayOutputStream().use { output ->
                    bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, output)
                    output.toByteArray()
                }
            } finally { bitmap.recycle() }
        }.getOrNull()
    }
    private lateinit var player: ExoPlayer
    private var session: MediaSession? = null
    private var playlist: JSONObject? = null
    private val handler = Handler(Looper.getMainLooper())
    private var repeated = 0
    private var repeatCount = 1
    private var repeatSingle = false
    private var gapMs = 0L
    // Explicit transport intent is separate from ExoPlayer's automatic end-of-item pause.
    // Delayed player callbacks must not re-arm a gap after a user pause or interruption.
    private var playbackRequested = false
    private var waiting = false
    private var pendingAdvance = false
    private var sleepAt = 0L
    private var reason = "paused"
    private var lastSave = 0L
    private var lastBluetoothPause = -10000L
    private var bluetoothResumeArmed = false
    private var gapWakeLock: PowerManager.WakeLock? = null
    private val stopCommand = SessionCommand("deen.quran.stop", Bundle.EMPTY)
    private val next = Runnable { advanceAfterVerse() }
    private val sleeper = Runnable { sleepAt = 0; pausePlayback("sleep") }
    private val ticker = object : Runnable {
        override fun run() { publish(); handler.postDelayed(this, 1000) }
    }

    private fun trace(entry: String) {
        android.util.Log.d("DeenMediaKeys", entry)
        synchronized(mediaKeyTrace) {
            if (mediaKeyTrace.size >= 40) mediaKeyTrace.removeFirst()
            mediaKeyTrace.addLast("${SystemClock.elapsedRealtime()} $entry")
        }
    }

    override fun onCreate() {
        super.onCreate()
        instance = this
        player = ExoPlayer.Builder(this).build().apply {
            setAudioAttributes(AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_SPEECH).build(), true)
            setHandleAudioBecomingNoisy(true)
            setWakeMode(C.WAKE_MODE_NETWORK)
            pauseAtEndOfMediaItems = false
        }
        val transport = object : ForwardingPlayer(player) {
            override fun play() { trace("transport play"); resumePlayback() }
            override fun pause() { trace("transport pause"); pausePlayback("paused") }
            override fun setPlayWhenReady(playWhenReady: Boolean) { if (playWhenReady) resumePlayback() else pausePlayback("paused") }
            override fun seekTo(positionMs: Long) { seek(positionMs) }
            override fun stop() { trace("transport stop"); stopPlayback() }
            override fun seekToNext() { skip(1) }
            override fun seekToNextMediaItem() { skip(1) }
            override fun seekToPrevious() { skip(-1) }
            override fun seekToPreviousMediaItem() { skip(-1) }
        }
        val activity = PendingIntent.getActivity(this, 820, Intent(this, MainActivity::class.java)
            .putExtra("openQuran", true).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        session = MediaSession.Builder(this, transport).setSessionActivity(activity)
            .setCallback(object : MediaSession.Callback {
                override fun onMediaButtonEvent(session: MediaSession, controllerInfo: MediaSession.ControllerInfo, intent: Intent): Boolean {
                    @Suppress("DEPRECATION")
                    val key = intent.getParcelableExtra<android.view.KeyEvent>(Intent.EXTRA_KEY_EVENT)
                    if (key != null) {
                        val entry = "controller=${controllerInfo.packageName} key=${key.keyCode} action=${key.action} repeat=${key.repeatCount} ready=${player.playWhenReady} state=${player.playbackState} suppression=${player.playbackSuppressionReason}"
                        trace(entry)
                    }
                    if (key != null && controllerInfo.packageName == "com.android.bluetooth" &&
                        key.keyCode == android.view.KeyEvent.KEYCODE_MEDIA_PAUSE &&
                        getSharedPreferences(PREFS, MODE_PRIVATE).getBoolean("bluetoothPauseToggle", false)) {
                        if (key.action != android.view.KeyEvent.ACTION_DOWN || key.repeatCount != 0) return true
                        val now = SystemClock.elapsedRealtime()
                        if (now - lastBluetoothPause < 500) return true
                        lastBluetoothPause = now
                        if (player.playWhenReady || waiting) {
                            pausePlayback("paused")
                            bluetoothResumeArmed = true
                            trace("compat bluetooth pause")
                            return true
                        }
                        if (bluetoothResumeArmed && reason == "paused" && player.playbackState == Player.STATE_READY &&
                            player.playbackSuppressionReason == Player.PLAYBACK_SUPPRESSION_REASON_NONE) {
                            bluetoothResumeArmed = false
                            resumePlayback()
                            trace("compat bluetooth resume")
                            return true
                        }
                    }
                    return false // Preserve Media3's default media-button handling.
                }
                override fun onConnect(session: MediaSession, controller: MediaSession.ControllerInfo): MediaSession.ConnectionResult {
                    return MediaSession.ConnectionResult.AcceptedResultBuilder(session)
                        .setAvailableSessionCommands(MediaSession.ConnectionResult.DEFAULT_SESSION_COMMANDS.buildUpon().add(stopCommand).build())
                        .setAvailablePlayerCommands(MediaSession.ConnectionResult.DEFAULT_PLAYER_COMMANDS.buildUpon()
                            .remove(Player.COMMAND_SET_MEDIA_ITEM).remove(Player.COMMAND_CHANGE_MEDIA_ITEMS)
                            .remove(Player.COMMAND_SET_REPEAT_MODE).remove(Player.COMMAND_SET_SHUFFLE_MODE).build()).build()
                }
                override fun onCustomCommand(session: MediaSession, controller: MediaSession.ControllerInfo, customCommand: SessionCommand, args: Bundle): ListenableFuture<SessionResult> {
                    if (customCommand.customAction != stopCommand.customAction) return Futures.immediateFuture(SessionResult(SessionError.ERROR_NOT_SUPPORTED))
                    trace("custom stop"); stopPlayback()
                    return Futures.immediateFuture(SessionResult(SessionResult.RESULT_SUCCESS))
                }
            }).setCustomLayout(listOf(CommandButton.Builder().setDisplayName(getString(R.string.quran_media_stop))
                .setIconResId(android.R.drawable.ic_menu_close_clear_cancel).setSessionCommand(stopCommand).build())).build()
        // The WebView starts us with an explicit intent, not a bound MediaController.
        // onGetSession is therefore not called on first play. Register now so Media3
        // observes the player, publishes the notification and promotes the service.
        addSession(requireNotNull(session))
        player.addListener(object : Player.Listener {
            override fun onPlayWhenReadyChanged(playWhenReady: Boolean, changeReason: Int) {
                trace("pwr=$playWhenReady why=$changeReason supp=${player.playbackSuppressionReason}")
                if (!playWhenReady && changeReason == Player.PLAY_WHEN_READY_CHANGE_REASON_END_OF_MEDIA_ITEM) {
                    if (playbackRequested && !player.playWhenReady) {
                        waiting = true; pendingAdvance = true; reason = "gap"
                        scheduleNext()
                    } else {
                        trace("ignore end callback requested=$playbackRequested ready=${player.playWhenReady} reason=$reason")
                    }
                } else if (!playWhenReady && changeReason != Player.PLAY_WHEN_READY_CHANGE_REASON_USER_REQUEST) {
                    playbackRequested = false
                    cancelGap(); reason = "interrupted"
                }
                publish(true)
            }
            override fun onPlaybackStateChanged(playbackState: Int) {
                if (playbackState == Player.STATE_ENDED && !waiting && playbackRequested) {
                    if (repeatSingle || repeated + 1 < repeatCount) {
                        waiting = true; pendingAdvance = true; reason = "gap"; scheduleNext()
                    } else { playbackRequested = false; pendingAdvance = false; reason = "ended"; player.pause() }
                }
                publish()
            }
            override fun onPlaybackSuppressionReasonChanged(playbackSuppressionReason: Int) {
                trace("suppression=$playbackSuppressionReason")
                reason = if (playbackSuppressionReason != Player.PLAYBACK_SUPPRESSION_REASON_NONE) "interrupted" else if (player.playWhenReady) "playing" else reason
                publish(true)
            }
            override fun onMediaItemTransition(mediaItem: MediaItem?, transitionReason: Int) { publish(true) }
            override fun onPlayerError(error: PlaybackException) { playbackRequested = false; cancelGap(); reason = "error"; player.pause(); publish(true) }
        })
        runCatching {
            val prefs = getSharedPreferences(PREFS, MODE_PRIVATE)
            val raw = prefs.getString("queue", null)
            if (raw != null) load(JSONObject(raw).put("index", prefs.getInt("index", 0)).put("position", prefs.getLong("position", 0)), false)
        }
        handler.post(ticker)
    }
    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? = session

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        trace("service start action=${intent?.action}")
        if (intent?.action == ACTION) {
            runCatching {
                val request = JSONObject(intent.getStringExtra("request") ?: "{}")
                val type = request.getString("type")
                trace("app command=$type")
                when (type) {
                    "load" -> load(request.getJSONObject("payload"), true)
                    "play" -> resumePlayback()
                    "pause" -> pausePlayback("paused")
                    "stop" -> stopPlayback()
                    "next" -> skip(1)
                    "previous" -> skip(-1)
                    "seek" -> seek(request.getJSONObject("payload").optLong("position", 0))
                    "settings" -> settings(request.getJSONObject("payload"))
                    "sleep" -> {
                        val minutes = request.getJSONObject("payload").optInt("minutes").coerceIn(0, 120)
                        handler.removeCallbacks(sleeper)
                        sleepAt = if (minutes > 0) SystemClock.elapsedRealtime() + minutes * 60000L else 0
                        if (minutes > 0) handler.postDelayed(sleeper, minutes * 60000L)
                    }
                }
            }.onFailure { pausePlayback("error") }
            publish(true)
            return START_NOT_STICKY
        }
        return super.onStartCommand(intent, flags, startId)
    }
    private fun load(raw: JSONObject, play: Boolean) {
        bluetoothResumeArmed = false
        val queue = QuranMediaPolicy.validate(raw)
        playbackRequested = false
        cancelGap(); pendingAdvance = false; repeated = 0; playlist = queue
        settings(queue)
        val tracks = queue.getJSONArray("tracks")
        val items = (0 until tracks.length()).map { i ->
            val track = tracks.getJSONObject(i)
            MediaItem.Builder().setMediaId("${queue.getInt("surah")}:${i + 1}:${queue.getString("reciter")}")
                .setUri(QuranAudioStore.source(this, track.getString("url")))
                .setMediaMetadata(MediaMetadata.Builder()
                    .setTitle(queue.getString("title") + " · " + (i + 1) + "/" + tracks.length())
                    .setArtist(queue.optString("reciterName", queue.getString("reciter")))
                    .setAlbumTitle("Noor Al-Imene · Qur’an")
                    .apply { mediaArtwork?.let { setArtworkData(it, MediaMetadata.PICTURE_TYPE_FRONT_COVER) } }
                    .setTrackNumber(i + 1).setTotalTrackCount(tracks.length()).build()).build()
        }
        player.setMediaItems(items, queue.optInt("index", 0), queue.optLong("position", 0).coerceIn(0, 3600000))
        player.prepare()
        reason = if (play) "playing" else "paused"
        playbackRequested = play
        player.playWhenReady = play
        publish(true)
    }
    private fun settings(raw: JSONObject) {
        repeatCount = QuranMediaPolicy.repetitions(raw.optInt("repeatCount", repeatCount))
        gapMs = QuranMediaPolicy.gap(raw.optInt("gap", (gapMs / 1000).toInt()))
        repeatSingle = raw.optBoolean("repeat", repeatSingle)
        player.setPlaybackSpeed(QuranMediaPolicy.speed(raw.optDouble("speed", player.playbackParameters.speed.toDouble())))
        playlist?.apply {
            put("repeatCount", repeatCount)
            put("gap", (gapMs / 1000).toInt())
            put("repeat", repeatSingle)
            put("speed", player.playbackParameters.speed.toDouble())
        }
        // Let ExoPlayer advance its native timeline without a Handler round-trip
        // during ordinary listening, including while the screen is off.
        player.pauseAtEndOfMediaItems = repeatSingle || repeatCount > 1 || gapMs > 0
        repeated = 0
    }
    private fun seek(position: Long) {
        if (player.mediaItemCount == 0) return
        val resumeAfterSeek = waiting
        cancelGap(); pendingAdvance = false
        val duration = player.duration.takeIf { it > 0 && it != C.TIME_UNSET } ?: 3600000L
        player.seekTo(position.coerceIn(0, duration))
        if (resumeAfterSeek && playbackRequested) { reason = "playing"; player.play() }
        publish(true)
    }
    private fun releaseGapWakeLock() { gapWakeLock?.let { if (it.isHeld) it.release() }; gapWakeLock = null }
    private fun scheduleNext() {
        handler.removeCallbacks(next); releaseGapWakeLock()
        if (!playbackRequested) { waiting = false; return }
        if (gapMs > 0) {
            gapWakeLock = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "DeenOne:QuranGap").apply { acquire(gapMs + 30000) }
        }
        handler.postDelayed(next, gapMs)
    }
    private fun cancelGap() { handler.removeCallbacks(next); waiting = false; releaseGapWakeLock() }
    private fun advanceAfterVerse() {
        if (!waiting || !playbackRequested) { cancelGap(); return }
        waiting = false; pendingAdvance = false; releaseGapWakeLock(); repeated++
        if (repeatSingle || repeated < repeatCount) {
            if (repeated >= repeatCount) repeated = 0
            player.seekTo(player.currentMediaItemIndex, 0); player.play(); reason = "playing"
        } else if (player.hasNextMediaItem()) {
            repeated = 0; player.seekToNextMediaItem(); player.play(); reason = "playing"
        } else { playbackRequested = false; reason = "ended"; player.pause() }
        publish(true)
    }
    private fun resumePlayback() {
        bluetoothResumeArmed = false
        cancelGap()
        if (player.mediaItemCount == 0) return
        playbackRequested = true
        if (pendingAdvance) { waiting = true; advanceAfterVerse(); return }
        if (reason == "ended" || player.playbackState == Player.STATE_ENDED) { repeated = 0; player.seekTo(0, 0) }
        if (player.playbackState == Player.STATE_IDLE) player.prepare()
        reason = "playing"; player.play(); publish(true)
    }
    private fun pausePlayback(why: String) {
        bluetoothResumeArmed = false
        playbackRequested = false
        trace("pause reason=$why waiting=$waiting pending=$pendingAdvance index=${player.currentMediaItemIndex}")
        cancelGap(); player.pause(); reason = why; publish(true) }
    private fun stopPlayback() {
        playbackRequested = false
        if (player.mediaItemCount == 0) { stopSelf(); return }
        pendingAdvance = false
        pausePlayback("stopped"); handler.removeCallbacks(sleeper); sleepAt = 0
        player.seekTo(player.currentMediaItemIndex.coerceAtLeast(0), 0)
        player.stop(); publish(true)
        stopSelf()
    }
    private fun skip(delta: Int) {
        cancelGap(); pendingAdvance = false; repeated = 0
        if (player.mediaItemCount == 0) return
        player.seekTo((player.currentMediaItemIndex + delta).coerceIn(0, player.mediaItemCount - 1), 0)
        resumePlayback()
    }
    private fun publish(forceSave: Boolean = false) {
        val queue = playlist ?: return
        val index = player.currentMediaItemIndex.coerceAtLeast(0)
        val position = player.currentPosition.coerceAtLeast(0)
        state = JSONObject().put("surah", queue.getInt("surah")).put("title", queue.getString("title"))
            .put("reciter", queue.getString("reciter")).put("reciterName", queue.optString("reciterName"))
            .put("index", index).put("position", position).put("duration", player.duration.takeIf { it > 0 && it != C.TIME_UNSET } ?: 0).put("total", player.mediaItemCount)
            .put("playing", (player.playWhenReady && player.playbackSuppressionReason == Player.PLAYBACK_SUPPRESSION_REASON_NONE) || waiting).put("reason", reason)
            .put("speed", player.playbackParameters.speed.toDouble()).put("sleepRemaining", (sleepAt - SystemClock.elapsedRealtime()).coerceAtLeast(0))
        if (forceSave || SystemClock.elapsedRealtime() - lastSave > 5000) {
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString("queue", queue.toString())
                .putInt("index", index).putLong("position", position).apply()
            lastSave = SystemClock.elapsedRealtime()
        }
        listener?.invoke(state)
    }
    override fun onDestroy() {
        publish(true); handler.removeCallbacksAndMessages(null); releaseGapWakeLock()
        session?.release(); player.release(); session = null; instance = null
        state = JSONObject(state.toString()).put("playing", false)
        listener?.invoke(state)
        super.onDestroy()
    }
    companion object {
        private val mediaKeyTrace = java.util.ArrayDeque<String>()
        fun mediaDiagnostics(): String = synchronized(mediaKeyTrace) { mediaKeyTrace.joinToString("\n") }
        fun clearMediaDiagnostics() = synchronized(mediaKeyTrace) { mediaKeyTrace.clear() }
        const val ACTION = "com.deenone.prayers.QURAN_MEDIA"
        const val PREFS = "deen_quran_media"
        var instance: QuranPlaybackService? = null; private set
        var state = JSONObject(); private set
        var listener: ((JSONObject) -> Unit)? = null
        fun snapshot(context: android.content.Context): JSONObject {
            // A destroyed service may leave a process-local snapshot. Do not
            // restore a queue after its persisted record has been erased.
            if (instance != null && state.has("surah")) return state
            return runCatching {
                val prefs = context.getSharedPreferences(PREFS, MODE_PRIVATE)
                val queue = QuranMediaPolicy.validate(JSONObject(prefs.getString("queue", null) ?: return JSONObject()))
                // Preserve the last stopped/paused state only for the saved queue.
                if (state.has("surah") && state.optInt("surah") == queue.getInt("surah") &&
                    state.optString("reciter") == queue.getString("reciter") &&
                    state.optInt("index") == prefs.getInt("index", 0) &&
                    state.optLong("position") == prefs.getLong("position", 0)) {
                    return JSONObject(state.toString()).put("playing", false)
                }
                JSONObject().put("surah", queue.getInt("surah")).put("title", queue.getString("title"))
                    .put("reciter", queue.getString("reciter")).put("index", prefs.getInt("index", 0))
                    .put("position", prefs.getLong("position", 0)).put("total", queue.getJSONArray("tracks").length())
                    .put("playing", false).put("reason", "paused").put("speed", queue.optDouble("speed", 1.0))
            }.getOrDefault(JSONObject())
        }
        fun interrupt() { instance?.pausePlayback("interrupted") }
    }
}
