// Local audit only. No fetching, writes or display of verse text.
import {stat,readFile} from 'node:fs/promises';
import {verifyPinnedReferenceCoordinates} from './recitation-reference-audit.mjs';
async function boundedFile(path,max){
 const info=await stat(path);
 if(!info.isFile()||info.size<1||info.size>max)throw Error('invalid audit input size');
 return readFile(path);
}
try{
 if(process.argv.length!==4)throw Error('Usage: npm run audit:recitation-reference -- /local/ref-v2.json /local/ar.alafasy.json');
 const ref=await boundedFile(process.argv[2],5_000_000);
 const edition=await boundedFile(process.argv[3],32_000_000);
 const audit=verifyPinnedReferenceCoordinates(ref,edition);
 console.log(JSON.stringify(audit,null,2));
 if(!audit.wordCoordinateParityVerified)process.exitCode=1;
}catch(error){
 console.error('Reference audit failed: '+(error?.code?'local audit input unavailable':error.message));
 process.exitCode=1;
}
