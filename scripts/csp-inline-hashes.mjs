import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

export function inlineScriptHashes(html) {
 const normalized=html.replace(/\r\n?/g,'\n');
 const hashes=[];
 for(const match of normalized.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
  if(/\bsrc\s*=/i.test(match[1])) continue;
  hashes.push("'sha256-"+createHash('sha256').update(match[2],'utf8').digest('base64')+"'");
 }
 return [...new Set(hashes)];
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 const html=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
 console.log(inlineScriptHashes(html).join(' '));
}
