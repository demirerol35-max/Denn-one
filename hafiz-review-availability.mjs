// Treat unavailable history as unknown, not as an empty schedule.
// Keep the frozen Noor evaluation modules and their algorithms unchanged.
import {HISTORY_KEY,readHistory,sanitizeRecitationBackup,readSpacedVerseReview as verse,readSpacedOverview as overview,readHafizWeek as week,readNoorHafizWeek as coach} from './recitation-core.mjs';

function readSchedule(reader,storage,options){
 try{
  const raw=storage.getItem(HISTORY_KEY);
  const snapshot={getItem:()=>raw};
  if(raw==null)return reader(snapshot,options);
  const data=JSON.parse(raw);
  if(data?.version!==1||!Array.isArray(data.sessions)||data.sessions.length>200||
     readHistory(snapshot).length!==data.sessions.length)return null;
  // Reuse the canonical checkpoint validator on only the relevant fields.
  // Never apply backup normalization to live sessions or write any data.
  sanitizeRecitationBackup(HISTORY_KEY,JSON.stringify({version:1,sessions:[],spaced:data.spaced}));
  return reader(snapshot,options);
 }catch{return null;}
}
export const readSpacedVerseReview=(storage,options)=>readSchedule(verse,storage,options);
export const readSpacedOverview=(storage,options)=>readSchedule(overview,storage,options);
export const readHafizWeek=(storage,options)=>readSchedule(week,storage,options);
export const readNoorHafizWeek=(storage,options)=>readSchedule(coach,storage,options);

const unavailable={
 fr:'Les données de révision sont indisponibles sur cet appareil. Le nombre de révisions reste inconnu.',
 en:'Review data is unavailable on this device. The number of reviews is unknown.',
 tr:'Tekrar verileri bu cihazda kullanılamıyor. Tekrar sayısı bilinmiyor.',
 de:'Die Wiederholungsdaten sind auf diesem Gerät nicht verfügbar. Die Anzahl der Wiederholungen ist unbekannt.',
 ar:'بيانات المراجعة غير متاحة على هذا الجهاز. عدد المراجعات غير معروف.'
};
export const spacedUnavailable=lang=>unavailable[lang]??unavailable.fr;
