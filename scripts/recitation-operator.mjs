// Local operator runner. The browser has no public server or private-file
// route. Only exact, preloaded assets are fulfilled by Playwright.
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {MODEL_RESOURCES,RUNTIME_RESOURCES} from '../recitation-model-prep.mjs';
import {REPLAY_MEASUREMENT_POLICY} from './recitation-measured-replay.mjs';
import {TRANSPORT_PROBE_POLICY,summarizeTransportProbes} from './recitation-transport-calibration.mjs';
import {BASELINE_PROFILE,CHECKER_PROFILES,CHECKER_COMPARISON_VERSION,checkerProfile,comparisonOrder} from './recitation-checker-candidates.mjs';
export const OPERATOR_ORIGIN='https://noor-replay.invalid';
const ROOT=new URL('../',import.meta.url);
const MAX_CHUNK=262144,MODEL_LOAD_TIMEOUT=120000;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const sourcePaths=['recitation-core.mjs','recitation-capture.mjs','native-recitation.mjs','recitation-model-prep.mjs',
 'scripts/recitation-replay.mjs','scripts/recitation-measured-replay.mjs','scripts/recitation-operator-page.mjs',
 'scripts/recitation-transport-calibration.mjs','scripts/recitation-calibration-page.mjs','scripts/recitation-checker-candidates.mjs'];
const html='<!doctype html><meta charset="utf-8"><title>Noor local replay</title><button disabled>Replay</button><script type="module" src="/scripts/recitation-operator-page.mjs"></script>';
const calibrationHTML='<!doctype html><meta charset="utf-8"><title>Noor local transport calibration</title><button disabled>Probe</button><script type="module" src="/scripts/recitation-calibration-page.mjs"></script>';
const securityHeaders={
 'cache-control':'no-store','x-content-type-options':'nosniff',
 'referrer-policy':'no-referrer','permissions-policy':'microphone=(), camera=(), geolocation=()',
 'content-security-policy':"default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};
function checked(body,pin){
 if(!(body instanceof Uint8Array)||body.byteLength!==pin.bytes||sha(body)!==pin.sha256)throw Error('operator asset integrity mismatch');
 return Buffer.from(body);
}
const item=(body,contentType)=>({body,contentType});
// The only browser-visible files are these finite, known source paths and
// verified public model/runtime assets. No root directory is ever served.
export async function buildOperatorPageResources(root=ROOT){
 const resources=new Map([['/',item(html,'text/html')],['/calibration',item(calibrationHTML,'text/html')]]);
 for(const path of sourcePaths)resources.set('/'+path,item(await readFile(new URL(path,root)),'text/javascript'));
 return resources;
}
export async function buildOperatorResources({modelBytes,referenceBytes,root=ROOT}={}){
 const resources=await buildOperatorPageResources(root);
 for(const pin of RUNTIME_RESOURCES)resources.set('/'+pin.path,item(checked(await readFile(new URL(pin.path,root)),pin),pin.type));
 for(const pin of MODEL_RESOURCES){
  const body=pin.path.endsWith('.onnx')?modelBytes:referenceBytes;
  resources.set('/model-assets/'+pin.path,item(checked(body,pin),pin.path.endsWith('.onnx')?'application/octet-stream':'application/json'));
 }
 return resources;
}
// Exposed separately for synthetic browser tests; production always builds
// the resource map above. Unknown origins, methods, query strings and paths
// are denied. Route errors are not sent back as source/file-system messages.
export async function installOperatorRoutes(context,resources){
 await context.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  const resource=url.origin===OPERATOR_ORIGIN&&!url.search&&!url.hash&&request.method()==='GET'?resources.get(url.pathname):null;
  if(!resource)return route.abort('blockedbyclient');
  return route.fulfill({status:200,body:resource.body,contentType:resource.contentType,
   headers:securityHeaders});
 });
 // WebSockets are separate from HTTP routing. Never connect them.
 await context.routeWebSocket('**/*',socket=>socket.close());
}
const timeout=(promise,ms)=>{
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('operator replay timeout')),ms)})]).finally(()=>clearTimeout(timer));
};
async function waitStatus(page,states,ms){
 await page.waitForFunction(states=>states.includes(window.noorOperator?.status()),states,{timeout:ms});
 return page.evaluate(()=>window.noorOperator.status());
}
// Run three independent synthetic probes in fresh pages before any private
// WAV enters the browser. Always preserve failed and unvisited trials.
export async function calibrateOperatorContext(context,{signal}={}){
 const trials=[];
 for(let i=0;i<TRANSPORT_PROBE_POLICY.trials;i++){
  if(signal?.aborted)break;
  let page;
  const cancel=()=>{void page?.close().catch(()=>{})};
  try{
   page=await context.newPage();
   signal?.addEventListener('abort',cancel,{once:true});
   if(signal?.aborted)throw Error('operator cancelled');
   const operation=(async()=>{
    await page.goto(OPERATOR_ORIGIN+'/calibration',{waitUntil:'domcontentloaded',timeout:15000});
    await page.waitForFunction(()=>window.noorCalibration?.status()==='ready',null,{timeout:15000});
    await page.locator('button').click();
    await page.waitForFunction(()=>['complete','failed'].includes(window.noorCalibration?.status()),null,{timeout:15000});
    return page.evaluate(()=>window.noorCalibration.result());
   })();
   const trial=await timeout(operation,30000);
   trials.push(signal?.aborted?null:trial);
  }catch{trials.push(null)}
  finally{signal?.removeEventListener('abort',cancel);await page?.close().catch(()=>{})}
 }
 return summarizeTransportProbes(trials);
}
// Each recording uses a fresh page and a fresh loaded capture. No trace,
// video, screenshot, browser console forwarding or request logging.
export async function replayInOperatorContext(context,input,bytes,{signal,profileId=BASELINE_PROFILE}={}){
 checkerProfile(profileId);
 if(signal?.aborted)throw Error('operator cancelled');
 if(!(bytes instanceof Uint8Array)||sha(bytes)!==input.audioSha256)throw Error('operator WAV commitment mismatch');
 const page=await context.newPage();
 const cancel=()=>{void page.close().catch(()=>{})};
 signal?.addEventListener('abort',cancel,{once:true});
 try{
  if(signal?.aborted)throw Error('operator cancelled');
  const operation=(async()=>{
   await page.goto(OPERATOR_ORIGIN+'/',{waitUntil:'domcontentloaded',timeout:MODEL_LOAD_TIMEOUT});
   if(await waitStatus(page,['ready','failed'],MODEL_LOAD_TIMEOUT)!=='ready')throw Error('operator model unavailable');
   await page.evaluate(meta=>window.noorOperator.begin(meta),{passage:input.passage,byteLength:bytes.length,
    audioSha256:input.audioSha256,durationMs:input.durationMs,profileId});
   for(let start=0;start<bytes.length;start+=MAX_CHUNK){
    if(signal?.aborted)throw Error('operator cancelled');
    const chunk=Buffer.from(bytes.subarray(start,start+MAX_CHUNK)).toString('base64');
    await page.evaluate(value=>window.noorOperator.append(value),chunk);
   }
   if(!await page.evaluate(()=>window.noorOperator.seal()))throw Error('operator staged WAV verification failed');
   await page.locator('button').click();
   if(await waitStatus(page,['complete','failed'],Math.ceil(input.durationMs)+30000)!=='complete')throw Error('operator replay failed');
   return page.evaluate(()=>window.noorOperator.result());
  })();
  return await timeout(operation,MODEL_LOAD_TIMEOUT+Math.ceil(input.durationMs)+60000);
 }finally{signal?.removeEventListener('abort',cancel);await page.close().catch(()=>{})}
}

// A failed setup/measurement is not an empty successful list. Verify
// the declared profile, duration and alert bounds, then strip metadata.
function requireAuditedStudy(study,replay){
 if(study?.plan?.permissionsChecked!==true)throw Error('recording permissions must be checked first');
 if(!study.plan.wordCoordinateParityVerified||!study.plan.referenceCommitment||
  typeof replay!=='function'||typeof study.readAudio!=='function'||typeof study.evaluate!=='function')throw Error('audited replay study required');
}
async function collectOutcome({study,input,replay,profileId,signal}){
 const plan=study.plan,outcome={recordingId:input.recordingId,audioSha256:input.audioSha256};
 let bytes;
 try{
  bytes=await study.readAudio(input.recordingId);
  if(signal?.aborted)throw Error('operator cancelled');
  const run=await replay(input,bytes,{signal,profileId});
  if(signal?.aborted)throw Error('operator cancelled');
  const passage=input.passage;
  if(run?.profileId!==profileId||run.audioDurationMs!==input.durationMs||run.timing?.audioDurationMs!==input.durationMs||
   !Array.isArray(run.detected)||run.detected.length>REPLAY_MEASUREMENT_POLICY.maxDetections||
   !run.detected.every(e=>e&&e.state==='confirmed'&&e.surah===passage.surah&&
     Number.isInteger(e.ayah)&&e.ayah>=passage.from&&e.ayah<=passage.to&&Number.isInteger(e.word)&&
     e.word>=1&&e.word<=passage.counts[e.ayah-1]&&
     ['wrong_word','omitted_word','skipped_passage','added_word'].includes(e.errorClass)&&
     Number.isFinite(e.timeMs)&&e.timeMs>=0&&e.timeMs<=input.durationMs+plan.postAudioMs))throw Error('invalid measured result');
  return {...outcome,status:'complete',detected:run.detected.map(e=>({
   surah:e.surah,ayah:e.ayah,word:e.word,errorClass:e.errorClass,state:e.state,timeMs:e.timeMs
  }))};
 }catch{return {...outcome,status:'failed'}}
 finally{bytes?.fill(0)}
}
function envelope(plan,id,results){
 return {id,manifestSha256:plan.manifestSha256,split:plan.split,referenceCommitment:plan.referenceCommitment,results};
}
function operatorReport(report){
 return {...report,operatorSource:'local_file_replay',sampleOnsetCalibrated:false,modelClockCalibrated:false,acousticAccuracyVerified:false};
}
// Single candidate: unchanged production policy, for dev or held-out test.
export async function executeOperatorStudy({study,replay,engineId='tilawa-lite',signal}={}){
 requireAuditedStudy(study,replay);
 const plan=study.plan,results=[];
 for(const input of plan.inputs){
  if(signal?.aborted)break;
  results.push(await collectOutcome({study,input,replay,profileId:BASELINE_PROFILE,signal}));
 }
 return {...operatorReport(study.evaluate([envelope(plan,engineId,results)])),
  checkerProfile:checkerProfile(BASELINE_PROFILE)};
}
// Three fixed profiles on the exact same DEV recordings. The held-out
// set is not used to select policies. No retry or model fallback. A new
// verified WAV read and fresh capture/page for each (recording, profile).
export async function executePolicyComparison({study,replay,signal}={}){
 requireAuditedStudy(study,replay);
 const plan=study.plan;
 if(plan.split!=='dev')throw Error('checker policy comparison requires development split');
 const results=new Map(CHECKER_PROFILES.map(p=>[p.id,[]]));
 for(const [index,input] of plan.inputs.entries()){
  if(signal?.aborted)break;
  for(const profile of comparisonOrder(index)){
   if(signal?.aborted)break;
   results.get(profile.id).push(await collectOutcome({study,input,replay,profileId:profile.id,signal}));
  }
 }
 const engines=CHECKER_PROFILES.map(p=>envelope(plan,p.engineId,results.get(p.id)));
 const report=operatorReport(study.evaluate(engines));
 return {...report,checkerComparison:{version:CHECKER_COMPARISON_VERSION,scope:'development_only',
  modelSha256:MODEL_RESOURCES.find(r=>r.path.endsWith('/model.onnx')).sha256,
  order:'rotating_three_profiles_per_recording',profiles:CHECKER_PROFILES,
  productionPolicyChanged:false,automaticWinnerSelected:false}};
}
