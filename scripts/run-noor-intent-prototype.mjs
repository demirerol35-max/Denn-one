// Offline research only. Never activate this model in the UI from this report.
import {readFile} from 'node:fs/promises';
import {evaluateNoorIntents,noorRulePredictions} from './noor-intent-benchmark.mjs';
import {trainNoorPrototype,calibrateNoorPrototype,noorPrototypePredictions,assertNoorPrototypeSplit} from './noor-intent-prototype.mjs';
try{
 if(process.argv.length!==2)throw Error('Usage: npm run benchmark:noor:prototype');
 const load=async path=>JSON.parse(await readFile(new URL('../tests/fixtures/'+path,import.meta.url),'utf8'));
 const [training,calibration,evaluation]=await Promise.all(['noor-intent-train.json','noor-intent-calibration.json','noor-intent-eval.json'].map(load));
 assertNoorPrototypeSplit(training,calibration,evaluation);
 const model=trainNoorPrototype(training),threshold=calibrateNoorPrototype(model,calibration);
 const baseline=evaluateNoorIntents(evaluation,noorRulePredictions(evaluation));
 const prototype=evaluateNoorIntents(evaluation,noorPrototypePredictions(model,evaluation,threshold));
 console.log(JSON.stringify({version:1,experimental:true,threshold,training:training.length,calibration:calibration.length,
  developmentBaseline:evaluateNoorIntents(calibration,noorRulePredictions(calibration)),
  developmentPrototype:evaluateNoorIntents(calibration,noorPrototypePredictions(model,calibration,threshold)),
  baseline,prototype,eligibleOnCorpus:!!threshold&&prototype.wrongTopic===0&&prototype.falseAccept===0&&prototype.correctTopic>baseline.correctTopic},null,2));
}catch(error){console.error('Noor prototype failed: '+(error instanceof SyntaxError?'invalid JSON':error.message));process.exitCode=1;}
