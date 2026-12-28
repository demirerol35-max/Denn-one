package com.deenone.prayers

/**
 * Bounds automatic WebView recovery. A page or a phone that keeps losing its
 * renderer must not reload for ever. The window also covers slow phones, where
 * one load and its failure can take more than a minute. Main thread only;
 * times are monotonic.
 */
internal class RendererRecoveryPolicy(private val limit: Int = 3, private val windowMs: Long = 300_000) {
    private val recoveries = ArrayDeque<Long>()

    fun allow(now: Long): Boolean {
        while (recoveries.isNotEmpty() && now - recoveries.first() >= windowMs) recoveries.removeFirst()
        if (recoveries.size >= limit) return false
        recoveries.addLast(now)
        return true
    }

    fun reset() = recoveries.clear()
}
