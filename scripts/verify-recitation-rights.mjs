// Rights check before any new measurement of the recitation engine. The measuring
// tools call it themselves (recitation-corpus.mjs, run-recitation-benchmark.mjs): there
// is no option to skip it, for any declared source. By hand:
//   node scripts/verify-recitation-rights.mjs <private corpus folder>
// Reads manifest.json (see recitation-corpus.mjs) and rights.json beside it. Every
// recording needs a written permission that names AI evaluation; a computer-generated
// sound needs a document of kind "generated" that says how it was made. This checks what
// was declared: a person must still read each document. No name, path or identifier
// is printed, and no audio is opened here.
import {readFile,realpath} from 'node:fs/promises';
import {resolve,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
const DATE=/^\d{4}-\d\d-\d\d$/,SHA=/^[0-9a-f]{64}$/;
// Their terms forbid, or do not clearly allow, the evaluation of an AI system.
export const EXCLUDED_SOURCES=/every-?ayah|quran\.?com|quran ?foundation|qurancdn|quranicaudio|islamic\.?network|mp3quran|youtube/i;
export function rightsProblems(manifest,rights,today=new Date().toISOString().slice(0,10)){
 const problems=new Set(),recordings=Array.isArray(manifest?.recordings)?manifest.recordings:[],documents=new Map();
 if(!recordings.length)problems.add('no-recordings');
 if(rights?.version!==1||!Array.isArray(rights.documents)||rights.corpusId!==manifest?.corpusId)return ['invalid-rights-file'];
 for(const d of rights.documents){
  if(!d||typeof d.id!=='string'||documents.has(d.id)||!SHA.test(d.sha256??'')||!DATE.test(d.signed??'')||d.signed>today||!Array.isArray(d.speakers)||!Array.isArray(d.uses)){problems.add('invalid-document');continue}
  documents.set(d.id,d);
  if(!['volunteer','licence','generated'].includes(d.kind))problems.add('unknown-permission-kind');
  // A real voice cannot be declared synthetic, nor a generated sound real.
  if((d.kind==='generated')!==(manifest.source==='synthetic'))problems.add('source-and-permission-disagree');
  if(!d.uses.includes('ai_evaluation'))problems.add('evaluation-not-permitted');
  if(d.adult!==true)problems.add('adult-not-confirmed');
  if(d.readBy!=='owner')problems.add('document-not-read-by-owner');
  if(d.withdrawn!==undefined&&d.withdrawn!==false)problems.add('permission-withdrawn');
  if(d.expires!==null&&(!DATE.test(d.expires??'')||d.expires<today))problems.add('permission-expired');
  if(typeof d.origin!=='string'||!d.origin.trim()||EXCLUDED_SOURCES.test(d.origin))problems.add('excluded-or-unknown-source');
 }
 for(const r of recordings){const d=documents.get(rights.recordings?.[r?.id]);if(!d)problems.add('recording-without-permission');else if(!d.speakers.includes(r.speaker))problems.add('permission-of-another-speaker')}
 return [...problems].sort();
}
// Throws unless every recording is covered. The message names reasons only.
export function requireRecordingRights(manifest,rights,today){
 const problems=rightsProblems(manifest,rights,today);
 if(problems.length)throw Error('recording permissions incomplete: '+problems.join(', '));
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 try{
  const folder=await realpath(resolve(process.argv[2]??'')),inside=relative(ROOT,folder);
  if(!process.argv[2]||!inside||(!inside.startsWith('..')&&!isAbsolute(inside)))throw Error('private folder outside the repository expected');
  const read=async name=>JSON.parse(await readFile(resolve(folder,name),'utf8')),problems=rightsProblems(await read('manifest.json'),await read('rights.json'));
  for(const p of problems)console.error(p);
  console.log(problems.length?'Evaluation blocked.':'Declared permissions complete. Read each document before measuring.');
  process.exitCode=problems.length?1:0;
 }catch(error){console.error(error?.code||error instanceof SyntaxError?'private file unavailable or unreadable':error.message);process.exitCode=1}
}
