import {readFileSync,writeFileSync} from 'node:fs';
import {inlineScriptHashes} from './csp-inline-hashes.mjs';
const file=new URL('../vision.html',import.meta.url);
const html=readFileSync(file,'utf8');
const pattern=/(<meta http-equiv="Content-Security-Policy" content="[^"]*?\bscript-src )([^;"]+)(;)/i;
const match=html.match(pattern);
if(!match) throw new Error('Missing script-src policy');
const hashes=inlineScriptHashes(html);
if(hashes.length<40) throw new Error('Unexpected inline script inventory');
const policy=["'self'","'wasm-unsafe-eval'","blob:",...hashes].join(' ');
const updated=html.replace(pattern,(_,prefix,old,suffix)=>prefix+policy+suffix);
if(process.argv.includes('--check')){
 if(updated!==html) throw new Error('CSP script hashes are not synchronized');
}else if(process.argv.includes('--write')){
 writeFileSync(file,updated);
 console.log('Updated CSP with '+hashes.length+' inline hashes');
}else{
 console.log(policy);
}
