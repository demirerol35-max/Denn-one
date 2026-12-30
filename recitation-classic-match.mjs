// Text-only comparison for the browser's classical speech recognizer.
// The displayed Quran text is never changed. This does not certify
// pronunciation, memorization, tajwid or the absence of an omission.
export const normalizeClassicArabic=s=>(s||'').normalize('NFKD')
 .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,'')
 .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
 .replace(/ـ/g,'').replace(/[^\u0621-\u064A\s]/g,'').trim().replace(/\s+/g,' ');
export const classicWords=s=>normalizeClassicArabic(s).split(' ').filter(Boolean);

// Uthmani spelling may use an explicit superscript alif (e.g. مَٰلِكِ).
// Preserve the established normalized form and additionally accept the
// ordinary transcription only when this specific source mark is present.
// Never insert/delete an arbitrary alif in the recognized transcript.
export function classicReferenceForms(raw){
 const base=normalizeClassicArabic(raw);
 const expanded=normalizeClassicArabic(raw.replace(/\u0670/g,'ا'));
 return [...new Set([base,expanded].filter(Boolean))];
}
export function classicReferenceMatches(forms,heard){
 if(!heard||!forms)return false;
 return forms.some(form=>form===heard||form.replace(/[ةه]$/,'ه')===heard.replace(/[ةه]$/,'ه'));
}

// Introductory formulas are not verse coordinates. Match only a single exact
// normalized initial isti'adha, then (where applicable) one optional basmala.
// The two additional basmala spellings are accepted here, not in verse words.
// A still incomplete exact prefix is held back; a divergent prefix is compared
// as-is. The recognized transcript itself is never changed.
const classicRefuge=[['اعوذ'],['بالله'],['من'],['الشيطان'],['الرجيم']];
const classicOpening=[['بسم','باسم'],['الله'],['الرحمن','الرحمان'],['الرحيم']];
function introductoryLength(heard,offset,forms){
 const length=Math.min(heard.length-offset,forms.length);
 return length>0&&forms.slice(0,length).every((variants,i)=>variants.includes(heard[offset+i]))?length:0;
}
export function classicPassageTranscript(heard,confirmedCount,{surah,from}={}){
 if(!Number.isInteger(surah)||surah<1||surah>114||!Number.isInteger(from)||from<1||!heard.length)
  return {heard,confirmedCount};
 let length=introductoryLength(heard,0,classicRefuge);
 if((length===0||length===classicRefuge.length)&&surah!==1&&surah!==9&&from===1)
  length+=introductoryLength(heard,length,classicOpening);
 if(!length)return {heard,confirmedCount};
 return {heard:heard.slice(length),confirmedCount:Math.max(0,confirmedCount-length)};
}

export function alignClassicTranscript(ref,heard,confirmedCount,start=0,passage){
 if(passage)({heard,confirmedCount}=classicPassageTranscript(heard,confirmedCount,passage));
 const state=new Array(ref.length).fill('pending');
 let pos=start,matched=0,uncertain=0;
 for(let h=0;h<heard.length;h++){
  const word=heard[h];
  // A match at the expected word must win over a repeated phrase later
  // in the passage; a later two-word anchor is only a recovery path.
  let found=classicReferenceMatches(ref[pos],word)?pos:-1;
  if(found<0){
   for(let j=pos+1;j<Math.min(ref.length,pos+12);j++){
    if(!classicReferenceMatches(ref[j],word))continue;
    if(found<0)found=j;
    if(classicReferenceMatches(ref[j+1],heard[h+1])){found=j;break;}
   }
  }
  if(found<0)continue;
  if(found>pos&&h+1<confirmedCount&&classicReferenceMatches(ref[found+1],heard[h+1])){
   for(let j=pos;j<found;j++){state[j]='uncertain';uncertain++;}
  }
  state[found]=h<confirmedCount?'recognized':'interim';
  if(h<confirmedCount)matched++;
  pos=found+1;
 }
 return {state,pos,matched,uncertain};
}
