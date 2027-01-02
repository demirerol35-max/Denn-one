// Private workstation only. Reads a user-selected manifest outside this
// repository and outputs aggregates to stdout. Never uploads or saves traces.
import {readFile,realpath,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {sep} from 'node:path';
import {summarizeDeviceTiming} from './recitation-device-timing.mjs';
let bytes;
try{
 if(process.argv.length!==3)throw Error('expected one manifest');
 const repo=await realpath(fileURLToPath(new URL('../',import.meta.url)));
 const file=await realpath(process.argv[2]);
 if(file===repo||file.startsWith(repo+sep))throw Error('private input must be outside repository');
 const info=await stat(file);
 if(!info.isFile()||info.size>2000000)throw Error('invalid manifest size or type');
 bytes=await readFile(file);
 if(bytes.length>2000000)throw Error('manifest too large');
 const study=JSON.parse(bytes.toString('utf8'));
 // No sound is kept here, but someone did recite: the operator, or a person who agreed in writing.
 if(!['own_voice','written_permission'].includes(study?.voicePermission))throw Error('voice permission required');
 const report=summarizeDeviceTiming(study);
 console.log(JSON.stringify(report,null,2));
}catch{
 console.error('Device timing summary failed. Use the documented private manifest outside the checkout; no report produced.');
 process.exitCode=1;
}finally{bytes?.fill(0);}
