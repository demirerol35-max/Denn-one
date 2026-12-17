// Run locally with a private annotations JSON outside Git.
import {readFile} from 'node:fs/promises';
import {evaluatePairedStudy} from './recitation-benchmark.mjs';
try{
 if(process.argv.length!==3)throw new Error('Usage: npm run benchmark:recitation -- /path/to/private-study.json');
 const bytes=await readFile(process.argv[2]);
 if(bytes.length>20000000)throw new Error('Study file too large');
 const report=evaluatePairedStudy(JSON.parse(bytes.toString('utf8')));
 console.log(JSON.stringify(report,null,2));
}catch(error){
 console.error('Benchmark failed: '+(error instanceof SyntaxError?'invalid JSON':error.message));
 process.exitCode=1;
}
