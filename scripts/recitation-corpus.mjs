// Developer-only validation of a private, versioned Hafs corpus.
// No collection, microphone, external dependencies, network or audio export.
import {rightsProblems,requireRecordingRights} from './verify-recitation-rights.mjs';
import {createHash} from 'node:crypto';
import {readFile,lstat,realpath} from 'node:fs/promises';
import {resolve,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {HAFIZ_VERSE_TOTALS} from '../recitation-core.mjs';
import {evaluateRecitation,evaluatePairedStudy} from './recitation-benchmark.mjs';
import {REPLAY_MEASUREMENT_POLICY} from './recitation-measured-replay.mjs';
import {referenceCountsFor} from './recitation-reference-audit.mjs';

const KINDS=['wrong_word','omitted_word','added_word','skipped_passage'];
const LEVELS=['beginner','intermediate','hafiz'];
const MODES=['clean','scripted','spontaneous'];
const SPLITS=['dev','test'];
const MAX_WAV=32_000*600+4096; // ten minutes, little-endian PCM16 mono
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const isSha=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const requireValid=(condition,reason)=>{if(!condition)throw Error(reason)};
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const inside=(root,path)=>{const rel=relative(root,path);return rel===''||(!rel.startsWith('..'+sep)&&rel!=='..'&&!isAbsolute(rel))};
const safeKey=(value,pattern)=>typeof value==='string'&&pattern.test(value);
const bounded=(value,min,max)=>Number.isFinite(value)&&value>=min&&value<=max;

// Strict PCM RIFF parser; no decoding or transcoding that could silently
// alter the original bytes. Duration and quality use actual PCM frames.
export function inspectCorpusWav(bytes){
 requireValid(Buffer.isBuffer(bytes)&&bytes.length>=44&&bytes.length<=MAX_WAV,'invalid WAV size');
 requireValid(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WAVE'&&
  bytes.readUInt32LE(4)===bytes.length-8,'invalid RIFF header');
 let format=null,audio=null;
 for(let pos=12;pos<bytes.length;){
  requireValid(pos+8<=bytes.length,'truncated WAV chunk header');
  const id=bytes.toString('ascii',pos,pos+4),size=bytes.readUInt32LE(pos+4),start=pos+8,end=start+size;
  requireValid(end+(size%2)<=bytes.length,'truncated WAV chunk');
  if(id==='fmt '){
   requireValid(format===null&&size>=16,'invalid WAV format chunk');
   format={type:bytes.readUInt16LE(start),channels:bytes.readUInt16LE(start+2),rate:bytes.readUInt32LE(start+4),
    byteRate:bytes.readUInt32LE(start+8),align:bytes.readUInt16LE(start+12),bits:bytes.readUInt16LE(start+14)};
  }
  if(id==='data'){requireValid(audio===null&&size>0&&size%2===0,'invalid WAV data chunk');audio={start,end};}
  pos=end+(size%2);
 }
 requireValid(format&&format.type===1&&format.channels===1&&format.rate===16000&&format.bits===16&&
  format.align===2&&format.byteRate===32000&&audio,'WAV must be PCM16 mono 16 kHz');
 const samples=(audio.end-audio.start)/2;
 requireValid(samples<=16000*600,'WAV exceeds ten minutes');
 let clipped=0,sum=0;
 for(let pos=audio.start;pos<audio.end;pos+=2){
  const v=bytes.readInt16LE(pos);if(v===32767||v===-32768)clipped++;
  sum+=(v/32768)**2;
 }
 const rmsDbfs=sum===0?null:10*Math.log10(sum/samples);
 return {durationMs:samples/16,clippedFraction:clipped/samples,rmsDbfs};
}
const passageKey=p=>p.surah+':'+p.from+':'+p.to;
function validPassage(p){
 return object(p)&&Number.isInteger(p.surah)&&p.surah>=1&&p.surah<=114&&Number.isInteger(p.from)&&
  Number.isInteger(p.to)&&p.from>=1&&p.from<=p.to&&p.to<=HAFIZ_VERSE_TOTALS[p.surah-1];
}
function labelValid(e,p,duration){
 return object(e)&&e.surah===p.surah&&Number.isInteger(e.ayah)&&e.ayah>=p.from&&e.ayah<=p.to&&
  Number.isInteger(e.word)&&e.word>=1&&e.word<=1000&&KINDS.includes(e.errorClass)&&bounded(e.timeMs,0,duration);
}
async function privateFile(root,path,max){
 const stat=await lstat(path);
 requireValid(stat.isFile()&&!stat.isSymbolicLink()&&stat.size<=max,'invalid private file');
 const actual=await realpath(path);
 requireValid(inside(root,actual),'private file escapes corpus folder');
 const bytes=await readFile(actual);
 requireValid(bytes.length===stat.size,'private file changed during validation');
 return bytes;
}
function summarize(rows){
 const byClass=Object.fromEntries(KINDS.map(k=>[k,0]));
 const scriptedByClass=Object.fromEntries(KINDS.map(k=>[k,0]));
 const byMode=Object.fromEntries(MODES.map(m=>[m,0]));
 const durationByModeMs=Object.fromEntries(MODES.map(m=>[m,0]));
 let durationMs=0,cleanDurationMs=0;
 for(const row of rows){
  byMode[row.mode]++;durationMs+=row.durationMs;durationByModeMs[row.mode]+=row.durationMs;
  if(row.mode==='clean')cleanDurationMs+=row.durationMs;
  for(const label of row.expected){byClass[label.errorClass]++;if(row.mode==='scripted')scriptedByClass[label.errorClass]++;}
 }
 return {recordings:rows.length,speakers:new Set(rows.map(r=>r.speaker)).size,durationMs,cleanDurationMs,byMode,durationByModeMs,byClass,scriptedByClass};
}

// Mandatory before any measurement, and read again before each playback so that a
// withdrawn permission stops the study. See verify-recitation-rights.mjs.
async function recordingRights(root){
 try{return JSON.parse((await privateFile(root,resolve(root,'rights.json'),5_000_000)).toString('utf8'))}catch{return null}
}

// The manifest itself and every WAV remain outside Git. Only aggregate
// statistics and a commitment to the exact manifest bytes leave this tool.
// Pseudonyms, paths, raw audio, labels and consent records are not output.
async function inspectPrivateCorpus(directory,{repositoryRoot=ROOT,measuring=false}={}){
 const root=await realpath(resolve(directory)),repo=await realpath(repositoryRoot);
 requireValid(!inside(repo,root)&&!inside(root,repo),'corpus must be outside the repository');
 const manifestBytes=await privateFile(root,resolve(root,'manifest.json'),10_000_000);
 let manifest;try{manifest=JSON.parse(manifestBytes.toString('utf8'))}catch{throw Error('invalid manifest JSON')}
 requireValid(object(manifest)&&manifest.version===1&&manifest.edition==='hafs'&&
  ['synthetic','annotated_audio'].includes(manifest.source)&&safeKey(manifest.corpusId,/^[A-Za-z0-9_-]{1,60}$/)&&
  Array.isArray(manifest.passages)&&manifest.passages.length>=1&&manifest.passages.length<=100&&
  manifest.passages.every(validPassage)&&Array.isArray(manifest.recordings)&&
  manifest.recordings.length>=1&&manifest.recordings.length<=1000,'invalid corpus manifest');
 // Before any recording is opened for a measurement.
 const permissionProblems=rightsProblems(manifest,await recordingRights(root));
 requireValid(!measuring||!permissionProblems.length,'recording permissions incomplete: '+permissionProblems.join(', '));
 const passages=new Set(manifest.passages.map(passageKey));
 requireValid(passages.size===manifest.passages.length,'duplicate approved passage');
 const ids=new Set(),hashes=new Set(),speakers=new Map(),rows=[];
 const quality={clipping:0,lowLevel:0,duration:0,rejectedRecordings:0};
 for(const [index,r] of manifest.recordings.entries()){
  try{
   requireValid(object(r)&&safeKey(r.id,/^R[0-9]{4,6}$/)&&!ids.has(r.id)&&isSha(r.sha256)&&!hashes.has(r.sha256)&&
    safeKey(r.speaker,/^S[0-9]{3,5}$/)&&SPLITS.includes(r.split)&&LEVELS.includes(r.level)&&MODES.includes(r.mode)&&
    r.edition==='hafs'&&['quiet','home','outdoor','vehicle','synthetic_noise'].includes(r.environment)&&
    ['s25u','android_entry','iphone','other'].includes(r.device)&&
    ['ar','tr','fr','de','en','other','withheld'].includes(r.motherLanguage)&&
    ['female','male','other','withheld'].includes(r.gender)&&
    ['read','memory'].includes(r.recitationMode)&&
    bounded(r.expectedDurationMs,1,600000)&&bounded(r.distanceCm,1,1000)&&
    (r.snrDb===null||bounded(r.snrDb,-100,100))&&
    safeKey(r.consentVersion,/^[A-Za-z0-9_-]{1,32}$/)&&r.adult===true&&r.consentConfirmed===true&&
    typeof r.labelsReviewed==='boolean'&&validPassage(r.passage)&&passages.has(passageKey(r.passage))&&
    Array.isArray(r.expected)&&r.expected.length<=1000&&
    Array.isArray(r.eventsOther)&&r.eventsOther.length<=1000,'invalid metadata');
   const prior=speakers.get(r.speaker);
   requireValid(!prior||prior.split===r.split,'speaker leakage between dev and test');
   requireValid(!prior||prior.level===r.level&&prior.motherLanguage===r.motherLanguage&&prior.gender===r.gender,'inconsistent speaker metadata');
   ids.add(r.id);hashes.add(r.sha256);
   speakers.set(r.speaker,{split:r.split,level:r.level,motherLanguage:r.motherLanguage,gender:r.gender});
   const wav=await privateFile(root,resolve(root,'recordings',r.id+'.wav'),MAX_WAV);
   requireValid(sha(wav)===r.sha256,'WAV SHA-256 mismatch');
   const audio=inspectCorpusWav(wav);
   requireValid(r.expected.every(e=>labelValid(e,r.passage,audio.durationMs))&&
    r.eventsOther.every(e=>object(e)&&['hesitation','repetition','restart','self_correction'].includes(e.type)&&
      Number.isInteger(e.ayah)&&e.ayah>=r.passage.from&&e.ayah<=r.passage.to&&
      Number.isInteger(e.word)&&e.word>=1&&e.word<=1000&&bounded(e.timeMs,0,audio.durationMs)), 'invalid annotation');
   requireValid(r.mode!=='clean'||r.expected.length===0,'clean recording has error labels');
   requireValid(new Set(r.expected.map(e=>[e.surah,e.ayah,e.word,e.errorClass,e.timeMs].join(':'))).size===r.expected.length,'duplicate error annotation');
   // Reuse class/coordinate format of the common evaluator.
   evaluateRecitation([{id:r.id,edition:'hafs',expected:r.expected,detected:[]}]);
   const clip=audio.clippedFraction>.005,low=audio.rmsDbfs===null||audio.rmsDbfs< -45;
   const duration=Math.abs(audio.durationMs-r.expectedDurationMs)>r.expectedDurationMs*.2;
   if(clip)quality.clipping++;if(low)quality.lowLevel++;if(duration)quality.duration++;
   if(clip||low||duration)quality.rejectedRecordings++;
   rows.push({...r,durationMs:audio.durationMs,qualityAccepted:!(clip||low||duration)});
  }catch(error){
   // Never include absolute paths, participant IDs, or file names in output.
   const message=error?.code?'private file unavailable':error?.message;
   throw Error('recording #'+(index+1)+': '+message);
  }
 }
 const all=summarize(rows),bySplit=Object.fromEntries(SPLITS.map(split=>[split,summarize(rows.filter(r=>r.split===split))]));
 const byLevel=Object.fromEntries(LEVELS.map(level=>[level,[...speakers.values()].filter(s=>s.level===level).length]));
 const blockers=[],need=(ok,key)=>{if(!ok)blockers.push(key)};
 need(manifest.source==='annotated_audio','real-annotated-audio-required');
 need(manifest.approvals?.passages===true,'teacher-passage-review-required');
 need(manifest.approvals?.consent===true,'consent-review-required');
 need(!permissionProblems.length,'recording-permissions-incomplete');
 need(manifest.approvals?.labels===true&&rows.every(r=>r.labelsReviewed),'annotation-review-required');
 need(bounded(manifest.approvals?.kappa,.8,1),'annotation-agreement-required');
 need(speakers.size>=30,'at-least-30-adults-required');
 need(Object.values(byLevel).every(n=>n>=10),'ten-speakers-per-level-required');
 need(bySplit.dev.speakers/speakers.size>=.25&&bySplit.dev.speakers/speakers.size<=.35,'speaker-split-outside-25-35-percent');
 need(SPLITS.every(split=>KINDS.every(k=>bySplit[split].byClass[k]>0)&&bySplit[split].byMode.clean>0),'both-splits-need-clean-and-four-error-classes');
 const completeSpeaker=[...speakers.keys()].every(id=>{
  const own=rows.filter(r=>r.speaker===id);
  return own.filter(r=>r.mode==='clean').length>=6&&own.filter(r=>r.mode==='scripted').length>=6&&own.some(r=>r.mode==='spontaneous');
 });
 need(completeSpeaker,'speaker-recording-plan-incomplete');
 need(quality.rejectedRecordings===0,'wav-quality-rejections');
 // Synthetic noisy copies require provenance to their original recording;
 // don't let them inflate the independent primary corpus or its freeze.
 need(!rows.some(r=>r.environment==='synthetic_noise'),'synthetic-noise-variants-require-separate-study');
 const report={version:1,corpusId:manifest.corpusId,source:manifest.source,edition:'hafs',
  manifestSha256:sha(manifestBytes),audioFilesHashVerified:rows.length,passages:passages.size,
  acousticAccuracyVerified:false,summary:all,bySplit,byLevel,quality,
  primarySummary:summarize(rows.filter(r=>r.environment!=='synthetic_noise')),
  syntheticNoiseSummary:summarize(rows.filter(r=>r.environment==='synthetic_noise')),
  targets:{speakers:40,cleanDurationMs:21600000,scriptedDurationMs:21600000,scriptedErrorsPerClass:240,spontaneousRecordings:40},
  freezeChecksPassed:blockers.length===0,blockers,permissionProblems,
  // This is a declared human-review gate, not evidence that consent or labels
  // are genuine, and it never certifies word-reference parity or accuracy.
  humanApprovalsIndependentlyVerified:false};
 return {root,rows,report,manifest};
}

export async function validateRecitationCorpus(directory,options){
 return (await inspectPrivateCorpus(directory,options)).report;
}


// Local operator handoff. Bind the study to exact manifest bytes and a
// single speaker-disjoint split. Labels never enter the engine-facing plan.
// No web server, automatic replay, persistence or network is introduced.
export async function prepareRecitationReplayStudy(directory,{repositoryRoot=ROOT,split,manifestSha256,coordinateAudit}={}){
 requireValid(SPLITS.includes(split)&&isSha(manifestSha256),'explicit split and manifest commitment required');
 const {root,rows,report,manifest}=await inspectPrivateCorpus(directory,{repositoryRoot,measuring:true});
 requireValid(report.manifestSha256===manifestSha256,'manifest commitment mismatch');
 requireValid(report.quality.rejectedRecordings===0,'replay requires accepted WAV quality');
 if(report.source==='annotated_audio')requireValid(report.freezeChecksPassed,'real corpus not ready to freeze');
 const wordCoordinateParityVerified=referenceCountsFor(coordinateAudit,1)!==null;
 requireValid((report.source==='synthetic'&&coordinateAudit===undefined)||wordCoordinateParityVerified,'verified pinned word-coordinate audit required');
 const referenceCommitment=wordCoordinateParityVerified?Object.freeze({
  referenceSha256:coordinateAudit.referenceSha256,editionSha256:coordinateAudit.editionSha256
 }):null;
 const wordInReference=(row,e)=>!wordCoordinateParityVerified||e.word<=referenceCountsFor(coordinateAudit,row.passage.surah)[e.ayah-1];
 requireValid(rows.every(row=>row.expected.every(e=>wordInReference(row,e))&&row.eventsOther.every(e=>wordInReference(row,e))),
  'annotation exceeds audited verse word count');
 const selected=rows.filter(r=>r.split===split);
 requireValid(selected.length>0,'selected split is empty');
 const byId=new Map(selected.map(r=>[r.id,r]));
 const policy=REPLAY_MEASUREMENT_POLICY;
 const condition=r=>r.environment==='quiet'?'quiet':r.environment==='synthetic_noise'?'background_noise':'other';
 const inputs=Object.freeze(selected.map(r=>Object.freeze({
  recordingId:r.id,audioSha256:r.sha256,durationMs:r.durationMs,passage:Object.freeze({
   surah:r.passage.surah,from:r.passage.from,to:r.passage.to,
   ...(wordCoordinateParityVerified?{counts:referenceCountsFor(coordinateAudit,r.passage.surah)}:{})
  })
 })));
 const plan=Object.freeze({version:1,source:report.source,corpusId:report.corpusId,edition:'hafs',
  split,manifestSha256,postAudioMs:policy.postAudioMs,wordCoordinateParityVerified,referenceCommitment,permissionsChecked:true,inputs});
 const invalid=()=>{throw Error('invalid replay study results')};
 return Object.freeze({
  plan,
  // Read once per replay. Do not serve the private corpus through HTTP.
  async readAudio(recordingId){
   const row=byId.get(recordingId);
   requireValid(row,'recording not in selected split');
   requireRecordingRights(manifest,await recordingRights(root));
   let bytes;
   try{bytes=await privateFile(root,resolve(root,'recordings',row.id+'.wav'),MAX_WAV)}
   catch{throw Error('private replay WAV unavailable')}
   requireValid(sha(bytes)===row.sha256,'replay WAV SHA-256 mismatch');
   return bytes;
  },
  // A result is a declaration by the local operator, not proof that the
  // engine ran. Never score a selectively incomplete comparison.
  evaluate(engineRuns){
   if(!Array.isArray(engineRuns)||engineRuns.length<1||engineRuns.length>10)invalid();
   const seenEngines=new Set(),engines=[],completion=[];
   for(const engine of engineRuns){
    if(!engine||!safeKey(engine.id,/^[A-Za-z0-9_-]{1,80}$/)||seenEngines.has(engine.id)||
       engine.manifestSha256!==manifestSha256||engine.split!==split||
       (wordCoordinateParityVerified&&(engine.referenceCommitment?.referenceSha256!==referenceCommitment.referenceSha256||
        engine.referenceCommitment?.editionSha256!==referenceCommitment.editionSha256))||
       !Array.isArray(engine.results)||engine.results.length>selected.length)invalid();
    seenEngines.add(engine.id);
    const seen=new Set(),results=[];
    let failed=0;
    for(const result of engine.results){
     const row=byId.get(result?.recordingId);
     if(!row||seen.has(row.id)||result.audioSha256!==row.sha256)invalid();
     seen.add(row.id);
     if(result.status==='failed'){
      // Failed/rejected work cannot masquerade as an empty successful list.
      if(result.detected!==undefined)invalid();
      failed++;continue;
     }
     if(result.status!=='complete'||!Array.isArray(result.detected)||result.detected.length>policy.maxDetections||
        !result.detected.every(e=>labelValid(e,row.passage,row.durationMs+policy.postAudioMs)&&e.state==='confirmed'&&wordInReference(row,e)))invalid();
     // Discard any additional callback metadata before evaluation.
     results.push({recordingId:row.id,detected:result.detected.map(e=>({
      surah:e.surah,ayah:e.ayah,word:e.word,errorClass:e.errorClass,state:e.state,timeMs:e.timeMs
     }))});
    }
    const missing=selected.length-seen.size;
    completion.push({id:engine.id,completed:results.length,failed,missing});
    engines.push({id:engine.id,results});
   }
   const complete=completion.every(e=>e.failed===0&&e.missing===0);
   const summary={version:1,source:report.source,corpusId:report.corpusId,manifestSha256,split,
    recordings:selected.length,complete,completion,acousticAccuracyVerified:false,
    referenceParityVerified:false,wordCoordinateParityVerified,referenceCommitment,humanApprovalsIndependentlyVerified:false};
   if(!complete)return {...summary,benchmark:null};
   const recordings=selected.map(r=>({id:r.id,edition:r.edition,condition:condition(r),
    durationMs:r.durationMs,expected:r.expected.map(e=>({surah:e.surah,ayah:e.ayah,word:e.word,errorClass:e.errorClass,timeMs:e.timeMs}))}));
   return {...summary,benchmark:evaluatePairedStudy({version:1,source:report.source,corpusId:report.corpusId,
    postAudioMs:policy.postAudioMs,recordings,engines})};
  }
 });
}
