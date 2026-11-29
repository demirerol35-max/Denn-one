package com.deenone.prayers

object AdhanVoices {
    const val COUNT = 6
    fun url(index: Int): String = when (index) {
        1 -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/Azan.ogg"
        2 -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/Muslim%20calling%20to%20prayer.ogg"
        3 -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/33937%20ejaz215%20call-to-prayer-from-the-prophet-s-mo.ogg"
        4 -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/AzaanMaahur.ogg"
        5 -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/Call%20to%20prayer.ogg"
        else -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/Beautiful%20adhan.ogg"
    }
}
