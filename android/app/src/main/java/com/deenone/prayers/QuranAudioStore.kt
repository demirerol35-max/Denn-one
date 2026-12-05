package com.deenone.prayers

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.net.URL
import java.net.HttpURLConnection
import java.security.MessageDigest
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

/** Explicit downloads only; never silently fills storage during streaming. */
object QuranAudioStore {
    private val worker = Executors.newSingleThreadExecutor()
    private val cancelled = AtomicBoolean(false)
    @Volatile var busy = false; private set
    @Volatile var progress = JSONObject(); private set
    private fun directory(context: Context) = File(context.filesDir, "quran-audio").apply { mkdirs() }
    private fun name(url: String) = MessageDigest.getInstance("SHA-256").digest(url.toByteArray()).joinToString("") { "%02x".format(it) } + ".mp3"
    fun source(context: Context, url: String): String {
        require(QuranMediaPolicy.validAudioUrl(url))
        val file = File(directory(context), name(url))
        return if (file.isFile && file.length() > 0) file.toURI().toString() else url
    }
    fun cancel() { cancelled.set(true) }
    fun clear(context: Context): Boolean {
        if (busy) return false
        directory(context).listFiles()?.forEach { it.delete() }
        progress = JSONObject().put("status", "deleted")
        return true
    }
    fun download(context: Context, raw: JSONObject): Boolean {
        if (busy) return false
        val playlist = QuranMediaPolicy.validate(raw)
        val app = context.applicationContext
        busy = true; cancelled.set(false)
        progress = JSONObject().put("status", "saving").put("done", 0).put("total", playlist.getJSONArray("tracks").length())
        worker.execute {
            val directory = directory(app)
            directory.listFiles()?.filter { it.name.endsWith(".part") }?.forEach { it.delete() }
            var bytes = directory.listFiles()?.sumOf { it.length() } ?: 0
            val tracks = playlist.getJSONArray("tracks")
            try {
                for (i in 0 until tracks.length()) {
                    check(!cancelled.get())
                    val url = tracks.getJSONObject(i).getString("url")
                    val target = File(directory, name(url))
                    if (!target.exists()) {
                        val connection = URL(url).openConnection() as HttpURLConnection
                        connection.instanceFollowRedirects = false
                        connection.connectTimeout = 15000; connection.readTimeout = 15000
                        val part = File(directory, target.name + ".part")
                        try {
                            require(connection.responseCode == 200)
                            require(connection.contentType?.substringBefore(';') in listOf("audio/mpeg", "audio/mp3", "application/octet-stream"))
                            var trackBytes = 0L
                            connection.inputStream.use { input -> part.outputStream().use { output ->
                                val buffer = ByteArray(16384)
                                while (true) {
                                    check(!cancelled.get())
                                    val read = input.read(buffer); if (read < 0) break
                                    trackBytes += read; bytes += read
                                    require(trackBytes <= 16L * 1024 * 1024 && bytes <= QuranMediaPolicy.MAX_DOWNLOAD_BYTES)
                                    output.write(buffer, 0, read)
                                }
                            } }
                            require(trackBytes > 0)
                            check(part.renameTo(target))
                        } finally { connection.disconnect(); part.delete() }
                    }
                    progress = JSONObject().put("status", "saving").put("done", i + 1).put("total", tracks.length())
                }
                progress = JSONObject().put("status", "saved").put("done", tracks.length()).put("total", tracks.length())
            } catch (_: Exception) {
                progress = JSONObject().put("status", if (cancelled.get()) "cancelled" else "error")
            } finally { busy = false }
        }
        return true
    }
}
