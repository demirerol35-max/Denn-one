// Synthetic timing preflight without a corpus or model. Trusted local
// offline machine only; no HTTP server, data upload or browser recording.
import {chromium} from 'playwright';
import {buildOperatorPageResources,installOperatorRoutes,calibrateOperatorContext} from './recitation-operator.mjs';
const controller=new AbortController(),cancel=()=>controller.abort();
process.once('SIGINT',cancel);process.once('SIGTERM',cancel);
let browser,context;
try{
 if(process.argv.length!==2)throw Error('no arguments expected');
 if(process.env.DEBUG||process.env.PWDEBUG||process.env.NODE_DEBUG)throw Error('debug logging forbidden');
 browser=await chromium.launch({headless:true});
 context=await browser.newContext({serviceWorkers:'block',permissions:[],acceptDownloads:false});
 await installOperatorRoutes(context,await buildOperatorPageResources());
 const result=await calibrateOperatorContext(context,{signal:controller.signal});
 console.log(JSON.stringify(result,null,2));
 if(!result.transportProbePassed||controller.signal.aborted)process.exitCode=1;
}catch{
 console.error('Synthetic transport calibration could not run; review local Chromium installation and offline setup.');
 process.exitCode=1;
}finally{
 await context?.close().catch(()=>{});await browser?.close().catch(()=>{});
 process.removeListener('SIGINT',cancel);process.removeListener('SIGTERM',cancel);
}
