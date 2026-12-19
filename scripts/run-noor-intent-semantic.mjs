// Offline research CLI. Export synthetic questions, then import vectors from
// a separately reviewed local encoder. Never download a model in this script.
import {readFile,open} from 'node:fs/promises';
import {noorSemanticInputs,evaluateNoorSemantic} from './noor-intent-semantic.mjs';
const LIMIT=32*1024*1024;
async function readBundle(path){
 const handle=await open(path,'r');
 try{
  const stat=await handle.stat();
  if(!stat.isFile()||stat.size>LIMIT)throw Error('Invalid embedding file size');
  // Bound allocation and reads even if the file grows after stat.
  const bytes=Buffer.alloc(stat.size+1);
  let length=0;
  while(length<bytes.length){
   const result=await handle.read(bytes,length,bytes.length-length,null);
   if(!result.bytesRead)break;
   length+=result.bytesRead;
  }
  if(length!==stat.size)throw Error('Embedding file changed during read');
  return JSON.parse(bytes.subarray(0,length).toString('utf8'));
 }finally{await handle.close();}
}
try{
 const load=async path=>JSON.parse(await readFile(new URL('../tests/fixtures/'+path,import.meta.url),'utf8'));
 const [training,calibration,evaluation]=await Promise.all(['noor-intent-train.json','noor-intent-calibration.json','noor-intent-eval.json'].map(load));
 const args=process.argv.slice(2);
 if(args.length===1&&args[0]==='--inputs'){
  console.log(JSON.stringify(noorSemanticInputs(training,calibration,evaluation),null,2));
 }else if(args.length===2&&args[0]==='--vectors'){
  const bundle=await readBundle(args[1]);
  console.log(JSON.stringify(evaluateNoorSemantic(training,calibration,evaluation,bundle),null,2));
 }else throw Error('Usage: npm run benchmark:noor:semantic -- [--inputs | --vectors /path/to/embeddings.json]');
}catch(error){
 console.error('Noor semantic evaluation failed: '+(error instanceof SyntaxError?'invalid JSON':error.message));
 process.exitCode=1;
}
