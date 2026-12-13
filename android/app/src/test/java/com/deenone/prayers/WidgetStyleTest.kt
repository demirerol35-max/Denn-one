package com.deenone.prayers

import org.junit.Assert.*
import org.junit.Test

class WidgetStyleTest {
    @Test fun existingDefaultsArePreserved() {
        assertEquals(WidgetStyle(0,100,0,1), WidgetStyle().normalized())
        assertEquals(255, WidgetStyle().alpha())
        assertEquals(0, WidgetStyle(opacity=0).alpha())
        assertEquals(127, WidgetStyle(opacity=50).alpha())
    }
    @Test fun invalidSettingsAndTextSizesAreBounded() {
        assertEquals(WidgetStyle(3,0,5,0),WidgetStyle(99,-1,88,-2).normalized())
        assertEquals(10f,WidgetStyle().font(10f),0.001f)
        assertEquals(9f,WidgetStyle(textScale=0).font(10f),0.001f)
        assertEquals(11f,WidgetStyle(textScale=2).font(10f),0.001f)
    }
    @Test fun galleryPresetsAreDistinctAndUseStableKeys() {
        assertEquals(9,WidgetGallery.presets.size)
        assertEquals(9,WidgetGallery.presets.toSet().size)
        assertEquals((0..5).toSet(),WidgetGallery.presets.map{it.pattern}.toSet())
        for(p in WidgetGallery.presets){
            val s=WidgetStyle(p.theme,63,p.pattern,2)
            assertEquals(s,s.normalized())
            assertEquals(63,s.opacity)
            assertEquals(2,s.textScale)
        }
        assertEquals(WidgetStyle(3,0,5,0),WidgetStyle(99,-1,88,-2).normalized())
    }
    @Test fun artworkBudgetIsBoundedForAllWidgetSizes() {
        for(w in listOf(-1,110,140,250,640,9999)) for(h in listOf(-1,85,110,210,640,9999)){
            val (x,y)=WidgetArtwork.dimensions(w,h)
            assertTrue(x in 48..320)
            assertTrue(y in 48..320)
            assertTrue(x*y*4<=409600)
        }
    }
    @Test fun fourPalettesKeepDifferentBackgroundsAndReadableForeground() {
        val palettes=(0..3).map(WidgetPalette::forTheme)
        assertEquals(4,palettes.map{it.top}.toSet().size)
        for(p in palettes){assertNotEquals(p.top,p.foreground);assertNotEquals(p.bottom,p.foreground);assertNotEquals(p.top,p.accent)}
    }
}
