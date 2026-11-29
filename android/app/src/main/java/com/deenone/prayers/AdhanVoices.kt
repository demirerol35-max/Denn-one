package com.deenone.prayers

object AdhanVoices {
    fun url(index: Int): String = when (index) {
        1 -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/Azan.ogg"
        else -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/Beautiful%20adhan.ogg"
    }
}
