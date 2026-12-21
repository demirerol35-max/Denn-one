// Laboratory only; no external data, calls, or production activation.
import {readFile} from 'node:fs/promises';
import {evaluateNoorComposition} from './noor-intent-compose.mjs';
try{
 if(process.argv.length!==2)throw Error('Usage: node scripts/run-noor-intent-compose.mjs');
 const load=async file=>JSON.parse(await readFile(new URL('../tests/fixtures/'+file,import.meta.url),'utf8'));
 console.log(JSON.stringify(evaluateNoorComposition(await load('noor-intent-challenge.json'),await load('noor-intent-compose-holdout.json'),await load('noor-intent-compose-adversarial.json'),await load('noor-intent-compose-safety-holdout.json'),await load('noor-intent-compose-purpose-holdout.json'),await load('noor-intent-compose-progress-holdout.json')),null,2));
}catch(error){
 console.error('Noor composition benchmark failed: '+(error instanceof SyntaxError?'invalid JSON':error.message));
 process.exitCode=1;
}
