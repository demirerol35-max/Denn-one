// Developer-only isolated browser page; never imported by the application.
import {createTilawa} from '../vendor/tilawa/tilawa.mjs';
import {RecitationCapture} from '../recitation-capture.mjs';
import {selectPassage} from '../recitation-core.mjs';
import {MODEL_RESOURCES} from '../recitation-model-prep.mjs';
import {runMeasuredReplay} from './recitation-measured-replay.mjs';
import {checkerProfile} from './recitation-checker-candidates.mjs';

const button=document.querySelector('button'),capture=new RecitationCapture();
const pin=MODEL_RESOURCES.find(r=>r.path.endsWith('/model.onnx'));
const MAX_BYTES=19_204_096,MAX_CHUNK=262144;
let status='loading',bytes=null,offset=0,input=null,outcome=null;
const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
const clear=()=>{bytes?.fill(0);bytes=null;input=null;offset=0};
async function fail(){button.disabled=true;clear();await capture.close();status='failed'}
function need(condition){if(!condition)throw Error('invalid operator input or state')}

// Keep only verified public model bytes in a private in-memory SDK cache.
// Neither recordings nor callbacks use Cache API, IndexedDB or web storage.
const modelCache=new Map();
const storage={
 get:async k=>modelCache.get(k)??null,
 put:async(k,v)=>{modelCache.set(k,v)},
 delete:async k=>{modelCache.delete(k)},
 keys:async()=>[...modelCache.keys()]
};
window.noorOperator=Object.freeze({
 status:()=>status,
 begin(meta){
  need(status==='ready'&&meta&&Number.isInteger(meta.byteLength)&&meta.byteLength>=44&&meta.byteLength<=MAX_BYTES&&
   typeof meta.audioSha256==='string'&&/^[a-f0-9]{64}$/.test(meta.audioSha256)&&
   Number.isFinite(meta.durationMs)&&meta.durationMs>0&&meta.durationMs<=600000);
  const passage=meta.passage;
  selectPassage({...passage,mode:'memorization'});
  input={audioSha256:meta.audioSha256,durationMs:meta.durationMs,profileId:checkerProfile(meta.profileId).id,
   passage:{surah:passage.surah,from:passage.from,to:passage.to,counts:[...passage.counts]}};
  bytes=new Uint8Array(meta.byteLength);offset=0;status='receiving';
 },
 append(chunk){
  need(status==='receiving'&&typeof chunk==='string'&&chunk.length<=Math.ceil(MAX_CHUNK/3)*4);
  const decoded=atob(chunk);
  need(decoded.length>0&&decoded.length<=MAX_CHUNK&&offset+decoded.length<=bytes.length);
  for(let i=0;i<decoded.length;i++)bytes[offset+i]=decoded.charCodeAt(i);
  offset+=decoded.length;
 },
 async seal(){
  need(status==='receiving'&&offset===bytes.length);
  status='checking';
  if(await digest(bytes)!==input.audioSha256){await fail();return false}
  status='staged';button.disabled=false;return true;
 },
 result:()=>outcome
});
button.addEventListener('click',async event=>{
 if(!event.isTrusted||status!=='staged')return;
 status='running';button.disabled=true;
 try{
  // runMeasuredReplay creates/resumes Web Audio in this trusted activation,
  // then plays the staged WAV through the existing prepared-stream contract.
  const completed=await runMeasuredReplay({capture,passage:input.passage,bytes,profileId:input.profileId});
  need(completed.profileId===input.profileId&&completed.transport.audioDurationMs===input.durationMs&&
   completed.measurement.timing.audioDurationMs===input.durationMs);
  outcome={profileId:completed.profileId,audioDurationMs:completed.transport.audioDurationMs,
   detected:completed.measurement.detected,timing:completed.measurement.timing};
  clear();status='complete';
 }catch{await fail()}
 finally{modelCache.clear()}
},false);

try{
 const loaded=await capture.load(signal=>createTilawa({
  tier:'lite',providers:['wasm'],threads:1,signal,storage,
  assetBase:new URL('/model-assets/',location.origin).href,
  wasmPaths:new URL('/vendor/tilawa/runtime/',location.origin).href
 }));
 need(loaded&&capture.engine.model?.tier==='lite'&&capture.engine.model?.sha256===pin.sha256);
 status='ready';
}catch{await fail();modelCache.clear()}
