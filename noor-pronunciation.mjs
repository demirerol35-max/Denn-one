// Pronunciation: where a sound may come from, and what must be true before it plays.
// Today only the verse recitation already used by the reader is active. Word audio
// has a place here but no address: no permission has been accepted or received.
export const pronunciationWords=text=>String(text??'').trim().split(/\s+/).filter(Boolean);
const provider=p=>Object.freeze({...p,requires:Object.freeze(p.requires)});
export const PRONUNCIATION_PROVIDERS=Object.freeze({
 // Verse by verse, online, same address as the existing reader.
 verse:provider({unit:'verse',active:true,requires:[]}),
 // Quran Foundation, developer terms of 28 December 2026, section 3.1.
 quranFoundation:provider({unit:'word',active:false,requires:['termsAcceptedByOwner','userAskedDownload','privateStorage','creditShown','deletionSupported']}),
 // Our own recordings by a qualified reciter, with a written assignment of rights.
 ownRecordings:provider({unit:'word',active:false,requires:['writtenRights','teacherReview']})
});
export function pronunciationState(name,granted=[]){
 const entry=Object.hasOwn(PRONUNCIATION_PROVIDERS,name)?PRONUNCIATION_PROVIDERS[name]:null;
 if(!entry)return {available:false,missing:['unknownProvider']};
 const missing=entry.requires.filter(r=>!granted.includes(r));
 return {available:entry.active&&!missing.length,missing};
}
// Al-Fatiha opens the Quran, so its verse number is also its number in the recitation.
export const fatihaVerseAudio=aya=>Number.isInteger(aya)&&aya>=1&&aya<=7?'https://cdn.islamic.network/quran/audio/128/ar.alafasy/'+aya+'.mp3':null;
