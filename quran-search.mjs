import {RecitationCapture,pageRecitationEngineKeeper} from './recitation-capture.mjs';
// Search normalization only; never modify the displayed Quran text.
export function normalizeQuranSearch(value){
 return String(value??'').normalize('NFKD').toLowerCase().replace(/ı/g,'i').replace(/\p{M}/gu,'').replace(/[ـ]/g,'').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x6f0)).replace(/\s+/g,' ').trim();
}
export function matchesQuranSearch(query,fields){
 const tokens=normalizeQuranSearch(query).split(' ').filter(Boolean);
 const normalized=fields.map(normalizeQuranSearch);
 return tokens.every(token=>normalized.some(field=>field.includes(token)));
}
export function parseQuranReference(query){
 const match=normalizeQuranSearch(query).match(/^(\d{1,3})\s*[:.]\s*(\d{1,3})$/);
 if(!match)return null;
 const surah=Number(match[1]),verse=Number(match[2]);
 return surah>=1&&surah<=114&&verse>=1&&verse<=286?{surah,verse}:null;
}

// Search only validated records supplied by the existing Quran data layer.
export function searchQuranRecords(query,records,{limit=100}={}){
 if(!normalizeQuranSearch(query)||!Array.isArray(records))return [];
 const results=[],seen=new Set(),max=Math.min(200,Math.max(1,Number.isInteger(limit)?limit:100));
 for(const record of records){
  if(!Number.isInteger(record?.surah)||record.surah<1||record.surah>114||!Array.isArray(record.arabic?.ayahs))continue;
  for(const [i,ayah] of record.arabic.ayahs.entries()){
   const verse=ayah.numberInSurah;if(!Number.isInteger(verse)||verse!==i+1)continue;
   const arabic=ayah.text,transliteration=record.transliteration?.ayahs?.[i]?.text,translation=record.translation?.ayahs?.[i]?.text;
   const key=record.surah+':'+verse;if(seen.has(key)||!matchesQuranSearch(query,[arabic,transliteration,translation]))continue;
   seen.add(key);results.push({surah:record.surah,verse,arabic,transliteration,translation});if(results.length>=max)return results;
  }
 }
 return results;
}

export async function searchSavedQuran(query,language,{cacheStorage=globalThis.caches,limit=100}={}){
 const {listSavedSurahs,readSurahOffline}=await import('./quran-offline.mjs');
 const selected=language==='ar'?'fr':language;
 const entries=await listSavedSurahs({cacheStorage});
 const records=[];
 for(const entry of entries){if(!entry.valid||entry.language!==selected)continue;const copy=await readSurahOffline(entry.surah,entry.language,{cacheStorage});if(copy)records.push(language==='ar'?{surah:copy.record.surah,arabic:copy.record.arabic}:copy.record)}
 return {results:searchQuranRecords(query,records,{limit}),searchedSurahs:records.length,totalSurahs:114};
}

// Fetch whole editions once per explicit search, not one request per verse.
export async function searchCompleteQuran(query,language,{fetcher=globalThis.fetch,signal,limit=100}={}){
 const {QURAN_API,TRANSLATIONS,validateQuranEdition}=await import('./quran-offline.mjs');
 const indexResponse=await fetcher('./data/quran-divisions.json',{signal});if(!indexResponse.ok)throw Error('Index unavailable');
 const {verseCounts}=await indexResponse.json();if(!Array.isArray(verseCounts)||verseCounts.length!==114||verseCounts.reduce((a,b)=>a+b,0)!==6236)throw Error('Invalid index');
 const ids=['ar.alafasy',...(language==='ar'?[]:['en.transliteration',TRANSLATIONS[language]])];if(ids.some(id=>!id))throw Error('Invalid language');
 const editions=await Promise.all(ids.map(async id=>{const response=await fetcher(QURAN_API+'/quran/'+id,{signal});if(!response.ok)throw Error('Edition unavailable');const json=await response.json();if(json.code!==200||json.data?.edition?.identifier!==id||json.data?.surahs?.length!==114)throw Error('Invalid edition');return json.data.surahs.map((s,i)=>validateQuranEdition({...s,edition:json.data.edition,numberOfAyahs:s.ayahs?.length},i+1,id,verseCounts[i]))}));
 const records=editions[0].map((arabic,i)=>({surah:i+1,arabic,transliteration:editions[1]?.[i],translation:editions[2]?.[i]}));
 return {results:searchQuranRecords(query,records,{limit}),searchedSurahs:114,totalSurahs:114};
}

// Only locked Tilawa positions are candidates; never infer a verse from uncertain events.
export function recitationSearchPosition(event,verseCounts){
 if(event?.type!=='position'||event.state!=='locked'||!Array.isArray(verseCounts)||verseCounts.length!==114)return null;
 const loc=event.observed?.[0]?.word;if(!loc)return null;
 const surah=Number(loc.surah),verse=Number(loc.ayah),word=Number(loc.word);
 if(!Number.isInteger(surah)||surah<1||surah>114||!Number.isInteger(verse)||verse<1||verse>verseCounts[surah-1]||!Number.isInteger(word)||word<1)return null;
 return {surah,verse,word};
}

// Search uses the page's allocation lease, but never takes or returns an
// idle Smart Recitation engine: the two SDK model versions are distinct.
// Same capture owner as Smart Recitation: bounded audio backlog, tracks
// released at once on abort, bounded cleanup and late results discarded.
// The Android app keeps using its WebView microphone here (nativeBridge null).
export async function startRecitationSearch({signal,onPosition,onProgress,onError,load=()=>import('./vendor/tilawa/tilawa.mjs'),fetcher=globalThis.fetch,baseURI=globalThis.document?.baseURI||import.meta.url,
 devices=globalThis.navigator?.mediaDevices,Context=globalThis.AudioContext,cleanupTimeoutMs,engineKeeper=pageRecitationEngineKeeper}={}){
 const capture=new RecitationCapture({engineKeeper,reuseEngine:false,nativeBridge:null,cleanupTimeoutMs});
 const stop=()=>{signal?.removeEventListener('abort',abort);return capture.close()};
 const abort=()=>{void stop()};
 const check=()=>{if(capture.signal.aborted||signal?.aborted)throw new DOMException('Aborted','AbortError')};
 const initialize=async()=>{
  const response=await fetcher('./data/quran-divisions.json',{signal:capture.signal});check();if(!response.ok)throw Error('Index unavailable');const {verseCounts}=await response.json();check();if(!Array.isArray(verseCounts)||verseCounts.length!==114||verseCounts.some(n=>!Number.isInteger(n)||n<1||n>286)||verseCounts.reduce((a,b)=>a+b,0)!==6236)throw Error('Invalid index');
  const lib=await load();check();
  await capture.load(engineSignal=>lib.createTilawa({tier:'lite',providers:['wasm'],threads:1,wasmPaths:new URL('./vendor/tilawa/runtime/',baseURI).href,signal:engineSignal,onProgress:progress=>{if(!engineSignal.aborted)onProgress?.(progress)}}));check();
  const session=capture.session=capture.engine.startFreeRecitation();let last='';
  capture.unsubscribe=session.subscribe(event=>{if(capture.signal.aborted)return;const p=recitationSearchPosition(event,verseCounts);if(!p)return;const key=p.surah+':'+p.verse;if(key!==last){last=key;onPosition?.(p)}});
  await capture.listen(()=>onError?.(),devices,Context);check();
 };
 try{
  check();signal?.addEventListener('abort',abort,{once:true});capture.primeAudio(Context);check();
  // Index fetch, import, SDK factory, permission or audio start-up may stall.
  // Cancel the UI wait at every stage; the capture/keeper still tracks and
  // releases any late engine or input. Never treat a timeout as disposal.
  let cancelled;const aborted=new Promise(resolve=>{cancelled=resolve;capture.signal.addEventListener('abort',resolve,{once:true})});
  try{await Promise.race([initialize(),aborted])}finally{capture.signal.removeEventListener('abort',cancelled)}
  check();return {stop};
 }catch(error){await stop();throw error}
}

export async function recitationResultDetails(surah,verse,language,{signal,fetcher=globalThis.fetch,cacheStorage=globalThis.caches}={}){
 const {readSurahOffline,fetchQuranJSON,validateQuranEdition,TRANSLATIONS}=await import('./quran-offline.mjs');
 if(!Number.isInteger(surah)||surah<1||surah>114||!Number.isInteger(verse)||verse<1||verse>286)throw Error('Invalid reference');
 const lang=language==='ar'?'fr':language;if(!TRANSLATIONS[lang])throw Error('Invalid language');
 const saved=await readSurahOffline(surah,lang,{cacheStorage});
 let arabic=saved?.record.arabic,translation=saved?.record.translation;
 if(!arabic){arabic=validateQuranEdition(await fetchQuranJSON('/surah/'+surah+'/ar.alafasy',{signal,fetcher}),surah,'ar.alafasy');if(language!=='ar'){try{translation=validateQuranEdition(await fetchQuranJSON('/surah/'+surah+'/'+TRANSLATIONS[lang],{signal,fetcher}),surah,TRANSLATIONS[lang],arabic.numberOfAyahs)}catch{}}}
 if(signal?.aborted)throw new DOMException('Aborted','AbortError');
 if(!arabic.ayahs[verse-1])throw Error('Invalid verse');
 return {surah,verse,name:arabic.englishName,arabic:arabic.ayahs[verse-1].text,translation:language==='ar'?null:translation?.ayahs[verse-1]?.text||null};
}
