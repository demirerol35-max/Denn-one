package com.deenone.prayers

import java.net.URI

/** Allow only the reviewed embedded video pages, never top-level navigation. */
internal object LiveVideoPolicy {
    private val paths = setOf("/embed/eC4LfEVxvKg", "/embed/Rs7St51oDDc")
    private const val query = "autoplay=0&playsinline=1&controls=1&rel=0"

    fun allows(url: String, mainFrame: Boolean, trustedPage: Boolean): Boolean {
        if (mainFrame || !trustedPage) return false
        val uri = runCatching { URI(url) }.getOrNull() ?: return false
        return uri.scheme == "https" &&
            uri.rawAuthority == "www.youtube-nocookie.com" &&
            uri.rawPath in paths && uri.rawQuery == query &&
            uri.rawFragment == null
    }
}
