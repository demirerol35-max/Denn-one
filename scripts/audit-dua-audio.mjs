// Maintenance-only candidate audit. Never changes the app's approved audio registry.
import {DAILY_DUAS} from '../duas-daily.mjs';
import {EXTRA_DUAS} from '../duas-view.mjs';
import {DUA_RECORDINGS,normalizeRecordingText,MAX_DUA_AUDIO_BYTES} from '../duas-audio.mjs';
import {createHash} from 'node:crypto';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
export const CATALOGUE='https://opendua.org/v0.0.5/catalogue.json';
export const LICENSE='https://opendua.org/licence/audio';
// Contextually selected exact matches from V111 run 48839847927; still require MP3 verification.
export const REVIEWED_AUDIO_CHOICES=Object.freeze({
  // V124 audit 48998747073: worry/grief context matches OD-121; OD-137 is debt-specific.
  "bukhari:6363-worry": "https://audio.opendua.org/hisn/v0.0.3/OD-121.mp3",
  "abudawud:1427-refuge": "https://audio.opendua.org/hisn/v0.0.3/OD-117.mp3",
  "abudawud:873-majesty": "https://audio.opendua.org/hisn/v0.0.3/OD-037.mp3",
  "bukhari:5376-meal": "https://audio.opendua.org/hisn/v0.0.3/OD-178-1.mp3",
  "muslim:2734a-meal": "https://audio.opendua.org/hisn/v0.0.3/OD-264-1.mp3",
  "bukhari:6224-sneeze": "https://audio.opendua.org/hisn/v0.0.3/OD-188-1.mp3",
  "bukhari:6224-reply": "https://audio.opendua.org/hisn/v0.0.3/OD-188-3.mp3",
  "abudawud:4859-gathering": "https://audio.opendua.org/hisn/v0.0.3/OD-196.mp3",
  "muslim:2695-fourwords": "https://audio.opendua.org/hisn/v0.0.3/OD-257.mp3"
});
const ORIGIN='https://deen-one.example';
const validAudioUrl=s=>typeof s==='string'&&/^https:\/\/audio\.opendua\.org\/hisn\/v0\.0\.3\/OD-\d{3}(?:-\d+)?\.mp3$/.test(s);
export function findCandidates(catalogue,cards,approved={},choices={}){
 if(catalogue?.dataVersion!=='0.0.5'||catalogue.defaultReciterId!=='reciter-0001'||!Array.isArray(catalogue.entries))throw Error('Unexpected OpenDua release');
 const map=new Map();
 for(const entry of catalogue.entries){
  if(typeof entry.slug!=='string'||!/^[a-z0-9-]+$/.test(entry.slug))continue;
  for(const variation of entry.variations??[])for(const step of variation.steps??[]){
   if(step.type!=='recitation'||step.items?.length!==1)continue;
   const item=step.items[0],arabic=item.dua?.arabic;
   if(typeof arabic!=='string'||item.dua.placeholders?.length||item.times>1||/\.{3}|…/.test(arabic))continue;
   const normalized=normalizeRecordingText(arabic);if(!normalized)continue;
   for(const recording of step.recordings??[]){
    if(recording.reciterId!=='reciter-0001'||!validAudioUrl(recording.url)||!Number.isFinite(recording.durationSeconds)||recording.durationSeconds<=0)continue;
    const candidate={entryId:entry.id,slug:entry.slug,arabic,url:recording.url,expectedSeconds:recording.durationSeconds};
    const values=map.get(normalized)??new Map();values.set(recording.url,candidate);map.set(normalized,values);
   }
  }
 }
 const candidates=[],ambiguous=[],unmatched=[];
 for(const card of cards){
  if(Object.hasOwn(approved,card.ref))continue;
  const matches=[...(map.get(normalizeRecordingText(card.arabic))?.values()??[])];
  if(matches.length===1)candidates.push({ref:card.ref,...matches[0]});
  else if(matches.length>1){
   const choice=Object.hasOwn(choices,card.ref)?matches.find(x=>x.url===choices[card.ref]):null;
   if(choice)candidates.push({ref:card.ref,...choice,selection:'context-reviewed'});
   else ambiguous.push({ref:card.ref,urls:matches.map(x=>x.url),options:matches});
  }
  else unmatched.push(card.ref);
 }
 return {candidates,ambiguous,unmatched};
}

// Editorial shortlist only. A complete recorded text is not proof of hadith authenticity.
// Strictly distinct from current cards; no automatic catalogue or audio registration.
export function findEditorialCandidates(catalogue,cards,approved={}){
 if(catalogue?.dataVersion!=='0.0.5'||catalogue.defaultReciterId!=='reciter-0001'||!Array.isArray(catalogue.entries))throw Error('Unexpected OpenDua release');
 const loose=s=>normalizeRecordingText(s).replace(/[أإآ]/g,'ا').replace(/ى/g,'ي');
 const existing=cards.map(x=>({ref:x.ref,text:loose(x.arabic)})).filter(x=>x.text);
 const knownUrls=new Set(Object.values(approved).map(x=>x.url));
 const seen=new Set(),results=[];
 for(const entry of catalogue.entries){
  if(entry.type!=='invocation'||entry.collectionId!=='hisn-al-muslim'||typeof entry.id!=='string'||!/^entry-\d{6}$/.test(entry.id)||typeof entry.slug!=='string'||!/^[a-z0-9-]+$/.test(entry.slug)||typeof entry.sourceReference!=='string'||!entry.sourceReference.trim())continue;
  // Do not turn one step of a larger ritual into an independent card without review.
  for(const variation of entry.variations??[]){
   if(variation.steps?.length!==1)continue;
   const step=variation.steps[0];
   if(step.type!=='recitation'||step.items?.length!==1)continue;
   const item=step.items[0],dua=item.dua,arabic=dua?.arabic;
   if(typeof arabic!=='string'||!arabic.trim()||dua.placeholders?.length||item.times>1||/\.{3}|…|\[|\]/.test(arabic))continue;
   const text=loose(arabic);
   if(!text||seen.has(text)||existing.some(x=>x.text===text))continue;
   const recordings=(step.recordings??[]).filter(r=>r.reciterId==='reciter-0001'&&validAudioUrl(r.url)&&Number.isFinite(r.durationSeconds)&&r.durationSeconds>0&&!knownUrls.has(r.url));
   if(recordings.length!==1)continue;
   const recording=recordings[0];
   const overlaps=existing.filter(x=>Math.min(x.text.length,text.length)>=25&&(x.text.includes(text)||text.includes(x.text))).map(x=>x.ref);
   seen.add(text);knownUrls.add(recording.url);
   results.push({entryId:entry.id,slug:entry.slug,title:entry.title??'',sourceReference:entry.sourceReference,arabic,transliteration:dua.transliteration??'',translation:dua.translation??'',references:entry.references??[],duaReferences:dua.references??[],url:recording.url,expectedSeconds:recording.durationSeconds,overlaps,status:'editorial-review-required'});
  }
 }
 return results.sort((a,b)=>a.overlaps.length-b.overlaps.length||a.entryId.localeCompare(b.entryId));
}

async function fetchBounded(url,max,{origin=false,fetcher=fetch}={}){
 const response=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(20000),headers:origin?{Origin:ORIGIN}:{}});
 if(!response.ok||!response.body)throw Error('HTTP '+response.status);
 const length=Number(response.headers.get('content-length')??0);
 if(!Number.isFinite(length)||length<0||length>max)throw Error('Invalid content length');
 const reader=response.body.getReader(),chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>max)throw Error('File too large');chunks.push(value)}}
 catch(error){await reader.cancel().catch(()=>{});throw error}
 return {bytes:Buffer.concat(chunks,total),headers:response.headers};
}
export async function verifyCandidate(candidate){
 if(!validAudioUrl(candidate.url))throw Error('Unapproved audio host or version');
 const {bytes,headers}=await fetchBounded(candidate.url,MAX_DUA_AUDIO_BYTES,{origin:true});
 const cors=headers.get('access-control-allow-origin');
 if(cors!=='*')throw Error('Public CORS wildcard required');
 const mime=(headers.get('content-type')??'').split(';')[0].trim().toLowerCase();
 if(!['audio/mpeg','audio/mp3','application/octet-stream'].includes(mime))throw Error('Invalid MIME '+mime);
 if(bytes.length<3||!(bytes.subarray(0,3).toString()==='ID3'||(bytes[0]===255&&(bytes[1]&224)===224)))throw Error('Invalid MP3 header');
 const dir=await mkdtemp(join(tmpdir(),'deen-dua-'));
 try{
  const path=join(dir,'audio.mp3');await writeFile(path,bytes);
  const decoded=spawnSync('ffmpeg',['-nostdin','-v','error','-xerror','-i',path,'-map','0:a:0','-f','null','-'],{timeout:20000,encoding:'utf8'});
  if(decoded.status!==0)throw Error('Full decode failed: '+(decoded.error?.message??decoded.stderr??'').slice(0,200));
  const probe=spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',path],{timeout:10000,encoding:'utf8'});
  const seconds=Number(probe.stdout?.trim());
  if(probe.status!==0||!Number.isFinite(seconds)||seconds<=0||Math.abs(seconds-candidate.expectedSeconds)>Math.max(2,candidate.expectedSeconds*.1))throw Error('Duration differs from catalogue');
  return {...candidate,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),seconds,cors,decode:'ffmpeg full decode passed',listeningReview:'pending',status:'candidate-only'};
 }finally{await rm(dir,{recursive:true,force:true})}
}
// Bulk technical preflight of editorial candidates; never grants religious or playback approval.
export async function preflightEditorial(candidates,{limit=64,budgetMs=300000,verify=verifyCandidate,now=Date.now}={}){
 if(!Number.isInteger(limit)||limit<0||limit>80||!Number.isFinite(budgetMs)||budgetMs<0)throw Error('Invalid editorial preflight limits');
 const selected=candidates.slice(0,limit),verified=[],rejected=[];
 const deadline=now()+budgetMs;let processed=0;
 for(let i=0;i<selected.length;i+=4){
  if(now()>=deadline)break;
  const batch=selected.slice(i,i+4);
  const results=await Promise.all(batch.map(async c=>{try{
   const proof=await verify(c);
   return {ok:true,value:{...proof,status:'editorial-technical-only',religiousReview:'pending',listeningReview:'pending'}};
  }catch(e){return {ok:false,value:{entryId:c.entryId,url:c.url,error:String(e.message??e),status:'editorial-technical-rejected'}}}}));
  for(const item of results)(item.ok?verified:rejected).push(item.value);
  processed+=batch.length;
 }
 return {verified,rejected,remaining:candidates.slice(processed).map(x=>({entryId:x.entryId,url:x.url})),processed};
}

async function main(){
 const limit=Number(process.argv[2]??20);if(!Number.isInteger(limit)||limit<1||limit>20)throw Error('Limit must be 1..20');
 const editorialLimit=Number(process.argv[3]??0);if(!Number.isInteger(editorialLimit)||editorialLimit<0||editorialLimit>80)throw Error('Editorial limit must be 0..80');
 const {bytes}=await fetchBounded(CATALOGUE,8*1024*1024);
 const catalogue=JSON.parse(bytes.toString('utf8'));
 const cards=[...DAILY_DUAS,...EXTRA_DUAS];
 const {candidates,ambiguous,unmatched}=findCandidates(catalogue,cards,DUA_RECORDINGS,REVIEWED_AUDIO_CHOICES);
 const editorial=findEditorialCandidates(catalogue,cards,DUA_RECORDINGS);
 const selected=candidates.slice(0,limit),verified=[],rejected=[];
 // Bounded parallelism, fixed host, no redirects and no registry mutation.
 for(let i=0;i<selected.length;i+=4){
  const batch=await Promise.all(selected.slice(i,i+4).map(async c=>{try{return {ok:true,value:await verifyCandidate(c)}}catch(e){return {ok:false,value:{ref:c.ref,url:c.url,error:String(e.message??e)}}}}));
  for(const item of batch)(item.ok?verified:rejected).push(item.value);
 }
 const editorialPreflight=await preflightEditorial(editorial,{limit:editorialLimit});
 const report={editorialPreflight,catalogue:CATALOGUE,license:LICENSE,credit:'Recitation by Muhammad Jumah for OpenDua.',status:'technical-candidates-only',cardsCompared:cards.length,candidateCount:candidates.length,ambiguous,unmatched,verified,rejected,editorial,remainingCandidates:candidates.slice(limit).map(x=>x.ref)};
 await writeFile('dua-audio-candidates.json',JSON.stringify(report,null,2)+'\n');
 console.log('DUA_AUDIO_AUDIT_SUMMARY '+JSON.stringify({cardsCompared:cards.length,candidates:candidates.length,ambiguous:ambiguous.length,unmatched:unmatched.length,verified:verified.length,rejected:rejected.length,editorial:editorial.length}));
 for(const row of ambiguous)console.log('DUA_AUDIO_AMBIGUOUS '+JSON.stringify(row));
 for(const row of editorial.slice(0,100))console.log('DUA_EDITORIAL_CANDIDATE '+JSON.stringify(row));
 console.log('DUA_EDITORIAL_PREFLIGHT_SUMMARY '+JSON.stringify({processed:editorialPreflight.processed,verified:editorialPreflight.verified.length,rejected:editorialPreflight.rejected.length,remaining:editorialPreflight.remaining.length}));
 for(const row of editorialPreflight.verified)console.log('DUA_EDITORIAL_TECHNICAL_ONLY '+JSON.stringify(row));
 for(const row of editorialPreflight.rejected)console.log('DUA_EDITORIAL_TECHNICAL_REJECTED '+JSON.stringify(row));
 for(const row of verified)console.log('DUA_AUDIO_CANDIDATE '+JSON.stringify(row));
 for(const row of rejected)console.log('DUA_AUDIO_REJECTED '+JSON.stringify(row));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await main();
