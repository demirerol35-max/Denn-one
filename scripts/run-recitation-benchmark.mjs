// Run locally with a private annotations JSON outside Git, and its rights.json in
// the same folder: results are not scored without the permission of each speaker.
import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {requireRecordingRights} from './verify-recitation-rights.mjs';
import {evaluatePairedStudy} from './recitation-benchmark.mjs';
try{
 if(process.argv.length!==3)throw new Error('Usage: npm run benchmark:recitation -- /path/to/private-study.json');
 const bytes=await readFile(process.argv[2]);
 if(bytes.length>20000000)throw new Error('Study file too large');
 const study=JSON.parse(bytes.toString('utf8'));
 let rights=null;try{rights=JSON.parse(await readFile(resolve(dirname(process.argv[2]),'rights.json'),'utf8'))}catch{}
 requireRecordingRights(study,rights);
 const report=evaluatePairedStudy(study);
 console.log(JSON.stringify(report,null,2));
}catch(error){
 console.error('Benchmark failed: '+(error instanceof SyntaxError?'invalid JSON':(error?.code?'private file unavailable':error.message)));
 process.exitCode=1;
}
