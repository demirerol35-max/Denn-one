package com.deenone.prayers

import org.junit.Assert.*
import org.junit.Test
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate

class DailyWidgetContentTest {
    private fun sample(): String {
        val langs=DailyWidgetContent.languages
        val rows=JSONArray()
        repeat(365){i->rows.put(JSONArray(langs.map{"$it-$i"}))}
        val verse=JSONObject().put("ref","21:89").put("arabic","رَبِّ لَا تَذَرْنِي فَرْدًا").put("title",JSONObject(langs.associateWith{"title-$it"}))
        return JSONObject().put("version",1).put("languages",JSONArray(langs)).put("reflections",rows).put("verses",JSONArray().put(verse)).toString()
    }
    @Test fun epochDayIndexMatchesWebModuloAndWraps(){
        assertEquals(0,DailyWidgetContent.index(LocalDate.of(1970,1,1),365))
        assertEquals(364,DailyWidgetContent.index(LocalDate.of(1969,12,31),365))
        assertEquals(0,DailyWidgetContent.index(LocalDate.of(1971,1,1),365))
        assertEquals(0,DailyWidgetContent.index(LocalDate.of(2028,2,29),1))
    }
    @Test fun cataloguePreservesLanguageAndReferences(){
        val data=DailyWidgetContent.parse(sample())
        val day=LocalDate.of(1970,1,2)
        assertEquals("tr-1",data.reflection(day,"tr"))
        assertEquals("fr-1",data.reflection(day,"unknown"))
        assertEquals("21:89",data.verse(day).ref)
        assertEquals("title-ar",data.verse(day).title["ar"])
    }
    @Test(expected=IllegalArgumentException::class) fun rejectIncompleteCatalogue(){
        DailyWidgetContent.parse(JSONObject(sample()).put("reflections",JSONArray()).toString())
    }
}
