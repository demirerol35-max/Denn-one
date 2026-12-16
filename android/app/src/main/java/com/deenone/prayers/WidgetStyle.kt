package com.deenone.prayers

/** Stable on-device style keys. Existing theme/opacity values remain compatible. */
data class WidgetStyle(val theme: Int = 0, val opacity: Int = 100, val pattern: Int = 0, val textScale: Int = 1) {
    fun normalized() = copy(theme = theme.coerceIn(0, 3), opacity = opacity.coerceIn(0, 100),
        pattern = pattern.coerceIn(0, 5), textScale = textScale.coerceIn(0, 2))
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
            1 -> WidgetPalette(0xFF102D22.toInt(),0xFF071C15.toInt(),0xFFF7F8FB.toInt(),0xFFFFDC88.toInt(),0xFFBFD2C5.toInt())
            2 -> WidgetPalette(0xFFFFFCF1.toInt(),0xFFE7E0CE.toInt(),0xFF173B32.toInt(),0xFF785111.toInt(),0xFF405A52.toInt())
            3 -> WidgetPalette(0xFF792A40.toInt(),0xFF381321.toInt(),0xFFFFF0D8.toInt(),0xFFFFD886.toInt(),0xFFEBD0C7.toInt())
            else -> WidgetPalette(0xFF104B32.toInt(),0xFF052F1C.toInt(),0xFFFFF7DF.toInt(),0xFFF8D265.toInt(),0xFFD7EBD9.toInt())
        }
    }
}

/** Curated combinations, using the same stable theme/pattern keys as manual settings. */
data class WidgetPreset(val theme:Int,val pattern:Int)
object WidgetGallery {
    val presets=listOf(WidgetPreset(0,0),WidgetPreset(0,1),WidgetPreset(0,3),
        WidgetPreset(1,2),WidgetPreset(1,4),WidgetPreset(2,3),
        WidgetPreset(2,5),WidgetPreset(3,1),WidgetPreset(3,5))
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
        if (s.pattern == 0) {
            // Petals stay at the edges, clear of the main text. Draw at the
            // actual aspect ratio using the same fixed-size bitmap as before.
            val radius = minOf(w, h) * .44f
            val petal = android.graphics.Path().apply {
                moveTo(0f, -radius)
                cubicTo(-radius*.24f,-radius*.78f,-radius*.5f,-radius*.63f,0f,-radius*.12f)
                cubicTo(radius*.5f,-radius*.63f,radius*.24f,-radius*.78f,0f,-radius)
                close()
            }
            paint.strokeWidth = .85f
            paint.color = alpha(p.accent,s.alpha()*20/100)
            for (corner in 0..1) {
                c.save()
                if (corner == 0) c.translate(w*.99f, h*.02f) else c.translate(w*.01f, h*.98f)
                repeat(8) {
                    c.drawPath(petal,paint)
                    c.rotate(45f)
                }
                c.restore()
            }
        } else if (s.pattern == 1) {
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
        } else if (s.pattern == 3) {
            // Interlocking diagonal lattice, drawn beneath text.
            val step=minOf(w,h)*.22f
            var x=-h.toFloat()
            while(x<w+h){
                c.drawLine(x,0f,x+h,h.toFloat(),paint)
                c.drawLine(x,h.toFloat(),x+h,0f,paint)
                x+=step
            }
        } else if (s.pattern == 4) {
            // Crescent and faint orbital rings; no religious text in the artwork.
            val cx=w*.79f;val cy=h*.28f;val radius=minOf(w,h)*.20f
            val moon=android.graphics.Path().apply {
                addCircle(cx,cy,radius,android.graphics.Path.Direction.CW)
                op(android.graphics.Path().apply { addCircle(cx+radius*.42f,cy-radius*.24f,radius*.92f,android.graphics.Path.Direction.CW) },android.graphics.Path.Op.DIFFERENCE)
            }
            paint.style=android.graphics.Paint.Style.FILL
            c.drawPath(moon,paint)
            paint.style=android.graphics.Paint.Style.STROKE
            c.drawCircle(cx,cy,radius*1.35f,paint)
            c.drawCircle(cx,cy,radius*1.65f,paint)
        } else if (s.pattern == 5) {
            // Quiet layered horizon lines.
            for(i in 0..3){
                val y=h*(.62f+i*.095f)
                val wave=android.graphics.Path().apply {
                    moveTo(0f,y)
                    cubicTo(w*.25f,y-h*.20f,w*.72f,y+h*.12f,w.toFloat(),y-h*.10f)
                }
                c.drawPath(wave,paint)
            }
        }
        c.restore()
        paint.color = alpha(p.accent,s.alpha()*65/100); paint.strokeWidth = 1.5f
        c.drawRoundRect(rect,r,r,paint)
        return bitmap
    }
}
