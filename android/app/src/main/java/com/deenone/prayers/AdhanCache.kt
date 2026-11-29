package com.deenone.prayers

import android.content.Context
import java.io.File
import java.net.URL
import javax.net.ssl.HttpsURLConnection

object AdhanCache {
    private fun file(context: Context, index: Int) = File(context.filesDir, "adhan-${index.coerceIn(0, AdhanVoices.COUNT - 1)}.ogg")
    private fun valid(file: File): Boolean = runCatching {
        file.isFile && file.length() > 4 && file.inputStream().use { it.read() == 79 && it.read() == 103 && it.read() == 103 && it.read() == 83 }
    }.getOrDefault(false)
    fun source(context: Context, index: Int): String =
        file(context, index).takeIf { valid(it) }?.absolutePath ?: AdhanVoices.url(index)

    @Synchronized fun download(context: Context, index: Int): Boolean {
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
                require(temp.length() > 4)
                require(temp.inputStream().use { it.read() == 79 && it.read() == 103 && it.read() == 103 && it.read() == 83 })
                temp.renameTo(target)
            } finally { connection.disconnect() }
        } catch (_: Exception) { false }
        finally { temp.delete() }
    }
}
