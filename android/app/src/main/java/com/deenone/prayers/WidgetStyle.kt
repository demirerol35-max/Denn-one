package com.deenone.prayers

/** Stable on-device style keys. Existing theme/opacity values remain compatible. */
data class WidgetStyle(val theme: Int = 0, val opacity: Int = 100, val pattern: Int = 0, val textScale: Int = 1) {
    fun normalized() = copy(theme = theme.coerceIn(0, 3), opacity = opacity.coerceIn(0, 100),
        pattern = pattern.coerceIn(0, 2), textScale = textScale.coerceIn(0, 2))
    fun alpha() = normalized().opacity * 255 / 100
    fun font(base: Float): Float = base * when (normalized().textScale) { 0 -> 0.90f; 2 -> 1.10f; else -> 1f }
    companion object {
        fun read(context: android.content.Context, id: Int): WidgetStyle {
            val p = context.getSharedPreferences("widget_style", android.content.Context.MODE_PRIVATE)
            return WidgetStyle(p.getInt("theme_$id", 0), p.getInt("opacity_$id", 100),
                p.getInt("pattern_$id", 0), p.getInt("scale_$id", 1)).normalized()
        }
        fun write(context: android.content.Context, id: Int, style: WidgetStyle) {
            val s = style.normalized()
            context.getSharedPreferences("widget_style", android.content.Context.MODE_PRIVATE).edit()
                .putInt("theme_$id", s.theme).putInt("opacity_$id", s.opacity)
                .putInt("pattern_$id", s.pattern).putInt("scale_$id", s.textScale).apply()
        }
    }
}

data class WidgetPalette(val top: Int, val bottom: Int, val foreground: Int, val accent: Int, val muted: Int) {
    companion object {
        fun forTheme(theme: Int): WidgetPalette = when (theme) {
            1 -> WidgetPalette(0xFF29313E.toInt(),0xFF141922.toInt(),0xFFF7F8FB.toInt(),0xFFA8E7D2.toInt(),0xFFD4DCE9.toInt())
            2 -> WidgetPalette(0xFFFFFCF1.toInt(),0xFFE7E0CE.toInt(),0xFF173B32.toInt(),0xFF105E48.toInt(),0xFF405A52.toInt())
            3 -> WidgetPalette(0xFF792A40.toInt(),0xFF381321.toInt(),0xFFFFF0D8.toInt(),0xFFFFD886.toInt(),0xFFEBD0C7.toInt())
            else -> WidgetPalette(0xFF175849.toInt(),0xFF082D29.toInt(),0xFFFFF1D2.toInt(),0xFFF6D488.toInt(),0xFFD0E4D9.toInt())
        }
    }
}

/** Fixed bounded memory; no downloaded pictures or per-second rendering. */
object WidgetArtwork {
    fun dimensions(width: Int, height: Int): Pair<Int, Int> {
        val w = width.coerceIn(110, 640)
        val h = height.coerceIn(85, 640)
        val factor = 320.0 / maxOf(w, h)
        return maxOf(48, kotlin.math.round(w * factor).toInt()) to maxOf(48, kotlin.math.round(h * factor).toInt())
    }
    fun background(width: Int, height: Int, style: WidgetStyle): android.graphics.Bitmap {
        val s = style.normalized()
        val p = WidgetPalette.forTheme(s.theme)
        val (w, h) = dimensions(width, height)
        val bitmap = android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888)
        val c = android.graphics.Canvas(bitmap)
        val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG)
        val rect = android.graphics.RectF(1f, 1f, w - 1f, h - 1f)
        val r = minOf(w, h) * .12f
        val clip = android.graphics.Path().apply { addRoundRect(rect, r, r, android.graphics.Path.Direction.CW) }
        fun alpha(color: Int, a: Int) = (color and 0x00FFFFFF) or (a.coerceIn(0,255) shl 24)
        c.save(); c.clipPath(clip)
        paint.shader = android.graphics.LinearGradient(0f,0f,w.toFloat(),h.toFloat(),
            alpha(p.top,s.alpha()),alpha(p.bottom,s.alpha()),android.graphics.Shader.TileMode.CLAMP)
        c.drawRect(rect,paint); paint.shader = null
        paint.color = alpha(p.accent,s.alpha()*12/100)
        paint.style = android.graphics.Paint.Style.STROKE
        paint.strokeWidth = 1.2f
        if (s.pattern == 1) {
            val spacing = minOf(w,h)*.40f
            var x = -spacing
            while (x < w + spacing) {
                val arch = android.graphics.Path().apply {
                    moveTo(x,h.toFloat()); lineTo(x,h*.48f)
                    quadTo(x,h*.28f,x+spacing*.5f,h*.12f)
                    quadTo(x+spacing,h*.28f,x+spacing,h*.48f)
                    lineTo(x+spacing,h.toFloat())
                }
                c.drawPath(arch,paint); x += spacing
            }
        } else if (s.pattern == 2) {
            val spacing = minOf(w,h)*.30f
            var y = spacing*.5f
            while (y < h) {
                var x = spacing*.5f
                while (x < w) {
                    val d = spacing*.23f
                    val star = android.graphics.Path().apply {
                        moveTo(x,y-d); lineTo(x+d*.30f,y-d*.30f); lineTo(x+d,y)
                        lineTo(x+d*.30f,y+d*.30f); lineTo(x,y+d); lineTo(x-d*.30f,y+d*.30f)
                        lineTo(x-d,y); lineTo(x-d*.30f,y-d*.30f); close()
                    }
                    c.drawPath(star,paint); x += spacing
                }
                y += spacing
            }
        }
        c.restore()
        paint.color = alpha(p.accent,s.alpha()*65/100); paint.strokeWidth = 1.5f
        c.drawRoundRect(rect,r,r,paint)
        return bitmap
    }
}
