// Developer-only structural audit. Compare the exact reference used by the
// pinned SDK to an operator-supplied snapshot of the app's Hafs text edition.
// No downloads, text changes, pronunciation judgement or application imports.
import {createHash} from 'node:crypto';
import {HAFIZ_VERSE_TOTALS,practiceVerse} from '../recitation-core.mjs';
import {MODEL_RESOURCES} from '../recitation-model-prep.mjs';

const PIN=MODEL_RESOURCES.find(r=>r.path==='reference/ref-v2.json');
const VERSION='ref-v2', EDITION='ar.alafasy', WORDS=77433;
const MAX_EDITION_BYTES=32_000_000, MAX_EXAMPLES=50;
const sha=b=>createHash('sha256').update(b).digest('hex');
const ok=(condition,message)=>{if(!condition)throw Error(message)};
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const verseTotal=HAFIZ_VERSE_TOTALS.reduce((a,b)=>a+b,0);
// This deliberately conservative diagnostic ignores marks and formatting only.
// It is not a Quranic equivalence algorithm, and never authorizes editing text.
const comparable=s=>s.normalize('NFC').replace(/[\p{M}\s\u0640\u06d6-\u06ed\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu,'');
const immutableCounts=counts=>Object.freeze(counts.map(row=>Object.freeze(row)));
const verified=new WeakMap();

// The SDK loadReferenceIndex creates one position per ayah.w element, using
// ayah.s and ayah.a. Do not substitute the legacy zipformer_quran.json asset.
function referenceRows(asset){
 ok(object(asset)&&asset.version===VERSION&&Array.isArray(asset.ayahs)&&asset.ayahs.length===verseTotal,
  'invalid reference structure');
 const counts=[],rows=[];
 let i=0;
 for(const [si,total] of HAFIZ_VERSE_TOTALS.entries()){
  const row=[];
  for(let ai=0;ai<total;ai++){
   const a=asset.ayahs[i++];
   ok(object(a)&&a.s===si+1&&a.a===ai+1&&Array.isArray(a.w)&&a.w.length>=1&&a.w.length<=1000&&
    a.w.every(w=>typeof w==='string'&&w.trim().length>0&&w.length<=20000),
    'invalid reference verse ordering or words');
   row.push(a.w.length);rows.push(a.w);
  }
  counts.push(row);
 }
 return {counts,rows};
}

// Support either a complete /quran/ar.alafasy response or the exact 114
// /surah/N/ar.alafasy responses used by the app, in Quran order.
// The edition identifier is only a declaration; a digest binds the snapshot
// but does not independently authenticate its origin.
function practiceRows(snapshot){
 let surahs;
 if(Array.isArray(snapshot)){
  ok(snapshot.length===114&&snapshot.every(r=>object(r)&&r.code===200&&r.data?.edition?.identifier===EDITION),
   'invalid practice edition snapshot');
  surahs=snapshot.map(r=>r.data);
 }else{
  ok(object(snapshot)&&snapshot.code===200&&snapshot.data?.edition?.identifier===EDITION,
   'invalid practice edition snapshot');
  surahs=snapshot.data.surahs;
 }
 ok(Array.isArray(surahs)&&surahs.length===114,'practice edition must contain 114 surahs');
 const rows=[];
 let globalAyah=0;
 for(const [si,total] of HAFIZ_VERSE_TOTALS.entries()){
  const surah=surahs[si];
  ok(object(surah)&&surah.number===si+1&&Array.isArray(surah.ayahs)&&surah.ayahs.length===total,
   'invalid practice surah or verse count');
  for(let ai=0;ai<total;ai++){
   const a=surah.ayahs[ai];
   ok(object(a)&&a.number===++globalAyah&&a.numberInSurah===ai+1&&
    typeof a.text==='string'&&a.text.trim().length>0&&a.text.length<=20000,
    'invalid practice verse ordering or text');
   rows.push(a.text);
  }
 }
 return rows;
}

function analyze(reference,snapshot){
 const {counts,rows}=referenceRows(reference), edition=practiceRows(snapshot);
 let offset=0,referenceWords=0,practiceWords=0,countMismatchVerses=0,
  reconstructionMismatchVerses=0,diagnosticComparedWords=0,diagnosticDifferentWords=0;
 const mismatches=[];
 for(const [si,verseCounts] of counts.entries())for(const [ai,referenceCount] of verseCounts.entries()){
  const text=edition[offset],words=rows[offset++],{prefix,words:practice}=practiceVerse(si+1,ai+1,text);
  referenceWords+=referenceCount;practiceWords+=practice.length;
  const countMismatch=referenceCount!==practice.length;
  const reconstructionMismatch=(prefix+practice.join('')).trim()!==text.trim();
  if(countMismatch)countMismatchVerses++;
  if(reconstructionMismatch)reconstructionMismatchVerses++;
  if((countMismatch||reconstructionMismatch)&&mismatches.length<MAX_EXAMPLES)mismatches.push(Object.freeze({
   surah:si+1,ayah:ai+1,referenceCount,practiceCount:practice.length,reconstructionMismatch
  }));
  // Compare only position-aligned verses. The diagnostic can differ due
  // to writing conventions; it never replaces teacher/source validation.
  if(!countMismatch)for(let wi=0;wi<referenceCount;wi++){
   diagnosticComparedWords++;
   if(comparable(words[wi])!==comparable(practice[wi]))diagnosticDifferentWords++;
  }
 }
 const coordinateCountsMatch=countMismatchVerses===0&&reconstructionMismatchVerses===0;
 return {counts:immutableCounts(counts),report:Object.freeze({
  version:1,referenceVersion:VERSION,edition:EDITION,surahs:114,verses:verseTotal,
  referenceWords,practiceWords,countMismatchVerses,reconstructionMismatchVerses,
  mismatches:Object.freeze(mismatches),mismatchExamplesLimit:MAX_EXAMPLES,
  coordinateCountsMatch,diagnosticComparedWords,diagnosticDifferentWords,
  textAuthenticityVerified:false,acousticAccuracyVerified:false
 })};
}

// Pure fixture/testing API: never qualifies a real replay study.
export function inspectReferenceCoordinates(reference,snapshot){
 return Object.freeze({...analyze(reference,snapshot).report,pinnedReferenceVerified:false,
  wordCoordinateParityVerified:false});
}

function parseBytes(bytes,kind){
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}
 catch{throw Error('invalid '+kind+' JSON')}
}

// Only the production pin may create a trusted in-memory structural audit.
// Reject arbitrary lookalike files even when their word counts are identical.
export function verifyPinnedReferenceCoordinates(referenceBytes,editionBytes){
 ok(referenceBytes instanceof Uint8Array&&referenceBytes.byteLength===PIN?.bytes&&
  sha(referenceBytes)===PIN.sha256,'pinned reference integrity mismatch');
 ok(editionBytes instanceof Uint8Array&&editionBytes.byteLength>0&&editionBytes.byteLength<=MAX_EDITION_BYTES,
  'invalid practice edition size');
 const {counts,report}=analyze(parseBytes(referenceBytes,'reference'),parseBytes(editionBytes,'practice edition'));
 const wordCoordinateParityVerified=report.coordinateCountsMatch&&report.referenceWords===WORDS;
 const audit=Object.freeze({...report,pinnedReferenceVerified:true,referenceSha256:PIN.sha256,
  editionSha256:sha(editionBytes),wordCoordinateParityVerified});
 if(wordCoordinateParityVerified)verified.set(audit,counts);
 return audit;
}

// Identity, not caller-declared booleans. A serialized or fabricated audit
// cannot be used to approve real study coordinates.
export function referenceCountsFor(audit,surah){
 const counts=verified.get(audit);
 return Number.isInteger(surah)&&surah>=1&&surah<=114?counts?.[surah-1]??null:null;
}
