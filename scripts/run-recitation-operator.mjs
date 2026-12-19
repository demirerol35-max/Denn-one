// Run only on a trusted local offline development machine. No public server,
// recordings, logs, traces or screenshots are created by this command.
import {stat,readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {MODEL_RESOURCES} from '../recitation-model-prep.mjs';
import {verifyPinnedReferenceCoordinates} from './recitation-reference-audit.mjs';
import {prepareRecitationReplayStudy} from './recitation-corpus.mjs';
import {buildOperatorResources,installOperatorRoutes,calibrateOperatorContext,replayInOperatorContext,executeOperatorStudy,executePolicyComparison} from './recitation-operator.mjs';
const controller=new AbortController();
const cancel=()=>controller.abort();
process.once('SIGINT',cancel);process.once('SIGTERM',cancel);
let browser,context;
async function bounded(path,max){
 const info=await stat(path);
 if(!info.isFile()||info.size<1||info.size>max)throw Error('input size');
 const bytes=await readFile(path);
 if(bytes.length!==info.size)throw Error('input changed');
 return bytes;
}
try{
 const args=process.argv.slice(2),[directory,referencePath,editionPath,modelPath,manifestSha256,split,mode]=args;
 const compare=mode==='--compare';
 if((args.length!==6&&!(args.length===7&&compare))||!directory||!referencePath||!editionPath||!modelPath||!manifestSha256||!['dev','test'].includes(split)||(compare&&split!=='dev')){
  console.error('Usage: npm run benchmark:recitation:local -- /private/corpus /local/ref-v2.json /local/ar.alafasy.json /local/model.onnx <manifest-sha256> dev|test [--compare (dev only)]');
  process.exitCode=1;
 }else{
  // Reject debug instrumentation: protocol logs may include evaluation args.
  if(process.env.DEBUG||process.env.PWDEBUG||process.env.NODE_DEBUG)throw Error('debug logging forbidden');
  const modelPin=MODEL_RESOURCES.find(r=>r.path.endsWith('/model.onnx'));
  const refPin=MODEL_RESOURCES.find(r=>r.path==='reference/ref-v2.json');
  const referenceBytes=await bounded(referencePath,refPin.bytes);
  const editionBytes=await bounded(editionPath,32_000_000);
  const modelBytes=await bounded(modelPath,modelPin.bytes);
  const coordinateAudit=verifyPinnedReferenceCoordinates(referenceBytes,editionBytes);
  if(!coordinateAudit.wordCoordinateParityVerified)throw Error('reference audit failed');
  const resources=await buildOperatorResources({modelBytes,referenceBytes});
  if(controller.signal.aborted)throw Error('cancelled');
  browser=await chromium.launch({headless:true});
  // Ephemeral context, no permissions, no service workers, no recording.
  context=await browser.newContext({serviceWorkers:'block',permissions:[],acceptDownloads:false});
  await installOperatorRoutes(context,resources);
  const transportCalibration=await calibrateOperatorContext(context,{signal:controller.signal});
  if(!transportCalibration.transportProbePassed||controller.signal.aborted){
   console.log(JSON.stringify({version:1,complete:false,studyStarted:false,transportCalibration,acousticAccuracyVerified:false},null,2));
   process.exitCode=1;
  }else{
   const study=await prepareRecitationReplayStudy(directory,{split,manifestSha256,coordinateAudit});
   const execute=compare?executePolicyComparison:executeOperatorStudy;
   const report=await execute({study,signal:controller.signal,
    replay:(input,bytes,opt)=>replayInOperatorContext(context,input,bytes,opt)});
   console.log(JSON.stringify({...report,studyStarted:true,transportCalibration},null,2));
   if(!report.complete||controller.signal.aborted)process.exitCode=1;
  }
 }
}catch{
 // Never print file paths, recording IDs, browser errors or stack traces.
 console.error('Local replay study could not start or complete; review inputs, audit, browser installation and offline setup privately.');
 process.exitCode=1;
}finally{
 await context?.close().catch(()=>{});
 await browser?.close().catch(()=>{});
 process.removeListener('SIGINT',cancel);process.removeListener('SIGTERM',cancel);
}
