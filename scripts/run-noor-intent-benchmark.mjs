// Offline CLI: compare the rule baseline or load predictions from a local model.
// The model is not run here. Never send expected labels with --questions.
import {readFile,stat} from 'node:fs/promises';
import {evaluateNoorIntents,noorRulePredictions,noorBenchmarkQuestions} from './noor-intent-benchmark.mjs';
try{
 const cases=JSON.parse(await readFile(new URL('../tests/fixtures/noor-intent-eval.json',import.meta.url),'utf8'));
 const args=process.argv.slice(2);
 if(args.length===1&&args[0]==='--questions'){
  console.log(JSON.stringify(noorBenchmarkQuestions(cases),null,2));
 }else{
  let classifier='rule-baseline',predictions;
  if(!args.length)predictions=noorRulePredictions(cases);
  else if(args.length===2&&args[0]==='--predictions'){
   if((await stat(args[1])).size>262144)throw Error('Prediction file too large');
   const bytes=await readFile(args[1]);if(bytes.length>262144)throw Error('Prediction file too large');
   predictions=JSON.parse(bytes.toString('utf8'));classifier='external-predictions';
  }else throw Error('Usage: npm run benchmark:noor -- [--questions | --predictions /path/to/answers.json]');
  console.log(JSON.stringify({classifier,...evaluateNoorIntents(cases,predictions)},null,2));
 }
}catch(error){
 console.error('Noor benchmark failed: '+(error instanceof SyntaxError?'invalid JSON':error.message));
 process.exitCode=1;
}
