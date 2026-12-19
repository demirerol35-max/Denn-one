// Keep the detailed manifest and audio outside Git. Only aggregate output.
import {validateRecitationCorpus} from './recitation-corpus.mjs';
const args=process.argv.slice(2);
try{
 const freeze=args[0]==='--freeze';
 const directory=freeze?args[1]:args[0];
 if(args.length!==(freeze?2:1)||!directory||directory.startsWith('-'))throw Error('Usage: npm run validate:recitation-corpus -- [--freeze] /private/corpus');
 const report=await validateRecitationCorpus(directory);
 console.log(JSON.stringify(report,null,2));
 if(freeze&&!report.freezeChecksPassed){console.error('Corpus is not ready to freeze.');process.exitCode=1;}
}catch(error){
 console.error('Corpus validation failed: '+(error?.code?'private directory unavailable':error.message));
 process.exitCode=1;
}
