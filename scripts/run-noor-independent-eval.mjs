// Laboratory operator CLI. Keep independent questions/reviews outside Git.
import {open} from 'node:fs/promises';
import {loadNoorIndependentSnapshot,prepareNoorIndependentReview,evaluateNoorIndependent} from './noor-intent-independent.mjs';
const MAX_BYTES=2*1024*1024;
async function readPacket(path){
 let file;
 try{
  file=await open(path,'r');
  const stat=await file.stat();
  if(!stat.isFile()||stat.size>MAX_BYTES)throw Error('Invalid local packet size');
  const buffer=Buffer.alloc(MAX_BYTES+1);
  let length=0;
  while(length<buffer.length){
   const {bytesRead}=await file.read(buffer,length,buffer.length-length,length);
   if(!bytesRead)break;
   length+=bytesRead;
  }
  if(length>MAX_BYTES)throw Error('Invalid local packet size');
  return JSON.parse(buffer.subarray(0,length).toString('utf8'));
 }catch{
  // Do not echo the path or a JSON parse error containing input text.
  throw Error('Cannot read local JSON packet (maximum 2 MiB)');
 }finally{if(file)await file.close();}
}
try{
 const args=process.argv.slice(2);
 const successor=args[0]==='--successor';
 if(successor)args.shift();
 const [mode,...paths]=args;
 if(!((mode==='--verify'&&paths.length===0)||(mode==='--prepare'&&paths.length===1)||(mode==='--score'&&paths.length===3))){
  throw Error('Usage: [--successor] --verify | --prepare questions.json | --score questions.json review-a.json review-b.json');
 }
 const snapshot=successor?await (await import('./noor-intent-successor-independent.mjs')).loadNoorSuccessorSnapshot():await loadNoorIndependentSnapshot();
 let result;
 if(mode==='--verify')result={candidateCommit:snapshot.candidateCommit,manifestSha256:snapshot.manifestSha256,excludedKnownQuestions:snapshot.known.size,activationAllowed:false};
 else if(mode==='--prepare')result=prepareNoorIndependentReview(await readPacket(paths[0]),snapshot);
 else result=evaluateNoorIndependent(await readPacket(paths[0]),await readPacket(paths[1]),await readPacket(paths[2]),snapshot);
 console.log(JSON.stringify(result,null,2));
}catch(error){
 console.error('Noor independent evaluation blocked: '+(error instanceof SyntaxError?'invalid manifest JSON':error.code?'local snapshot read failed':error.message));
 process.exitCode=1;
}
