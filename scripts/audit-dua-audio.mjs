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
const ORIGIN='https://deen-one.example';
const validAudioUrl=s=>typeof s==='string'&&/^https:\/\/audio\.opendua\.org\/hisn\/v0\.0\.3\/OD-\d{3}(?:-\d+)?\.mp3$/.test(s);
export function findCandidates(catalogue,cards,approved={}){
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
  else if(matches.length>1)ambiguous.push({ref:card.ref,urls:matches.map(x=>x.url)});
  else unmatched.push(card.ref);
 }
 return {candidates,ambiguous,unmatched};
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
async function main(){
 const limit=Number(process.argv[2]??20);if(!Number.isInteger(limit)||limit<1||limit>20)throw Error('Limit must be 1..20');
 const {bytes}=await fetchBounded(CATALOGUE,8*1024*1024);
 const catalogue=JSON.parse(bytes.toString('utf8'));
 const cards=[...DAILY_DUAS,...EXTRA_DUAS];
 const {candidates,ambiguous,unmatched}=findCandidates(catalogue,cards,DUA_RECORDINGS);
 const selected=candidates.slice(0,limit),verified=[],rejected=[];
 // Bounded parallelism, fixed host, no redirects and no registry mutation.
 for(let i=0;i<selected.length;i+=4){
  const batch=await Promise.all(selected.slice(i,i+4).map(async c=>{try{return {ok:true,value:await verifyCandidate(c)}}catch(e){return {ok:false,value:{ref:c.ref,url:c.url,error:String(e.message??e)}}}}));
  for(const item of batch)(item.ok?verified:rejected).push(item.value);
 }
 const report={catalogue:CATALOGUE,license:LICENSE,credit:'Recitation by Muhammad Jumah for OpenDua.',status:'technical-candidates-only',cardsCompared:cards.length,candidateCount:candidates.length,ambiguous,unmatched,verified,rejected,remainingCandidates:candidates.slice(limit).map(x=>x.ref)};
 await writeFile('dua-audio-candidates.json',JSON.stringify(report,null,2)+'\n');
 console.log('DUA_AUDIO_AUDIT_SUMMARY '+JSON.stringify({cardsCompared:cards.length,candidates:candidates.length,ambiguous:ambiguous.length,unmatched:unmatched.length,verified:verified.length,rejected:rejected.length}));
 for(const row of verified)console.log('DUA_AUDIO_CANDIDATE '+JSON.stringify(row));
 for(const row of rejected)console.log('DUA_AUDIO_REJECTED '+JSON.stringify(row));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await main();
