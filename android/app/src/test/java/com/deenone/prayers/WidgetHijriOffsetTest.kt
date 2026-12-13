package com.deenone.prayers

import org.junit.Assert.*
import org.junit.Test
import java.time.LocalDate

class WidgetHijriOffsetTest {
    @Test fun onlySupportedIntegerValuesAreAccepted(){
        for(n in -2..2) assertEquals(n,WidgetHijri.validOffset(n))
        for(n in listOf(null,-3,3,99,"2",2.0,2L,true)) assertNull(WidgetHijri.validOffset(n))
    }
    @Test fun offsetCrossesGregorianMonthAndYearBoundaries(){
        assertEquals(LocalDate.of(2026,12,31),WidgetHijri.adjustedDate(LocalDate.of(2027,1,1),-1))
        assertEquals(LocalDate.of(2028,2,29),WidgetHijri.adjustedDate(LocalDate.of(2028,2,27),2))
    }
    @Test fun formatUsesTheSameAdjustedDayAcrossFiveLanguages(){
        val d=LocalDate.of(2026,12,13)
        for(lang in listOf("fr","en","tr","de","ar"))for(offset in -2..2){
            assertEquals(WidgetHijri.format(d.plusDays(offset.toLong()),lang),WidgetHijri.format(d,lang,offset))
        }
        assertEquals(WidgetHijri.format(d,"fr"),WidgetHijri.format(d,"fr",0))
    }
    @Test(expected=IllegalArgumentException::class) fun invalidOffsetsCannotChangeDate(){
        WidgetHijri.adjustedDate(LocalDate.of(2026,12,13),3)
    }
}
