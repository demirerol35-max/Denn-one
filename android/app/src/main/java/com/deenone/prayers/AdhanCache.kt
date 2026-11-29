package com.deenone.prayers

import android.content.Context
import java.io.File
import java.net.URL
import javax.net.ssl.HttpsURLConnection

object AdhanCache {
    const val CUSTOM = 100
    private fun custom(context: Context) = File(context.filesDir, "adhan-personal.audio")
    fun isOfflineReady(context: Context, index: Int): Boolean =
        if (index == CUSTOM) hasCustom(context) else index in 0 until AdhanVoices.COUNT && valid(file(context, index))
    fun hasCustom(context: Context) = custom(context).isFile && custom(context).length() > 0
    @Synchronized fun importCustom(context: Context, uri: android.net.Uri): Boolean {
        val target = custom(context)
        val temp = File(context.filesDir, "adhan-personal.part")
        return try {
            context.contentResolver.openInputStream(uri)!!.use { input ->
                temp.outputStream().use { output ->
                    val buffer = ByteArray(8192)
                    var total = 0L
                    while (true) {
                        val n = input.read(buffer)
                        if (n < 0) break
                        total += n
                        require(total <= 20L * 1024 * 1024)
                        output.write(buffer, 0, n)
                    }
                }
            }
            val media = android.media.MediaMetadataRetriever()
            try {
                media.setDataSource(temp.absolutePath)
                require(media.extractMetadata(android.media.MediaMetadataRetriever.METADATA_KEY_HAS_AUDIO) == "yes")
                require((media.extractMetadata(android.media.MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0) in 1000L..600000L)
            } finally { media.release() }
            temp.renameTo(target)
        } catch (_: Exception) { false } finally { temp.delete() }
    }
    private fun file(context: Context, index: Int) = File(context.filesDir, "adhan-${index.coerceIn(0, AdhanVoices.COUNT - 1)}.ogg")
    private fun valid(file: File): Boolean = runCatching {
        file.isFile && file.length() in 5L..(20L * 1024 * 1024) && file.inputStream().use { it.read() == 79 && it.read() == 103 && it.read() == 103 && it.read() == 83 }
    }.getOrDefault(false)
    fun source(context: Context, index: Int): String =
        if (index == CUSTOM && hasCustom(context)) custom(context).absolutePath else
        file(context, index).takeIf { valid(it) }?.absolutePath ?: AdhanVoices.url(index)

    @Synchronized fun download(context: Context, index: Int): Boolean {
        if (index == CUSTOM) return hasCustom(context)
        if (index !in 0 until AdhanVoices.COUNT) return false
        val target = file(context, index)
        if (valid(target)) return true
        if (target.exists()) target.delete()
        val temp = File(target.parentFile, target.name + ".part")
        return try {
            val connection = URL(AdhanVoices.url(index)).openConnection() as HttpsURLConnection
            connection.connectTimeout = 15000
            connection.readTimeout = 15000
            connection.setRequestProperty("User-Agent", "DeenOne/1.0 (Adhan audio)")
            try {
                require(connection.responseCode == 200)
                connection.inputStream.use { input ->
                    temp.outputStream().use { output ->
                        val buffer = ByteArray(8192)
                        var total = 0L
                        while (true) {
                            val count = input.read(buffer)
                            if (count < 0) break
                            total += count
                            require(total <= 20L * 1024 * 1024)
                            output.write(buffer, 0, count)
                        }
                    }
                }
                require(valid(temp))
                val media = android.media.MediaMetadataRetriever()
                try {
                    media.setDataSource(temp.absolutePath)
                    require(media.extractMetadata(android.media.MediaMetadataRetriever.METADATA_KEY_HAS_AUDIO) == "yes")
                    require((media.extractMetadata(android.media.MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0) in 1000L..600000L)
                } finally { media.release() }
                temp.renameTo(target)
            } finally { connection.disconnect() }
        } catch (_: Exception) { false }
        finally { temp.delete() }
    }
}
