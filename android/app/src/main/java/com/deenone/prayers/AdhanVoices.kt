package com.deenone.prayers

object AdhanVoices {
    private val credits = listOf(
        "Adam-synagda (CC0)",
        "Andrewler (CC BY-SA 4.0)",
        "Aishatu98 (CC0)",
        "ejaz215 (CC BY 3.0)",
        "Saeed Hatamzadeh-Varmazyar (CC BY-SA 4.0)",
        "Isaacayodele32 (CC BY-SA 4.0)"
    )
    val COUNT: Int get() = credits.size
    fun labels(prefix: String): Array<String> = credits.mapIndexed { index, credit ->
        "$prefix ${index + 1}" + if (credit.isBlank()) "" else " · $credit"
    }.toTypedArray()
    fun resolve(prayer: String?, general: Int, fajr: Int, hasCustom: Boolean): Int {
        fun valid(index: Int) = index in 0 until COUNT || (index == AdhanCache.CUSTOM && hasCustom)
        return if (prayer == "Fajr" && valid(fajr)) fajr else if (valid(general)) general else 0
    }
    fun url(index: Int): String = when (index) {
        1 -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/Azan.ogg"
        2 -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/Muslim%20calling%20to%20prayer.ogg"
        3 -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/33937%20ejaz215%20call-to-prayer-from-the-prophet-s-mo.ogg"
        4 -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/AzaanMaahur.ogg"
        5 -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/Call%20to%20prayer.ogg"
        else -> "https://commons.wikimedia.org/wiki/Special:Redirect/file/Beautiful%20adhan.ogg"
    }
}
