import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
export const LOCALES=Object.freeze(['fr-FR','en-US','tr-TR','de-DE','ar']);
export const LIMITS=Object.freeze({name:30,short:80,full:4000});
export function validateListing(value){
 if(!value||value.status!=='draft'||value.defaultLocale!=='fr-FR'||!value.locales||Object.keys(value.locales).length!==LOCALES.length)throw Error('Invalid draft listing structure');
 const counts={};
 for(const locale of LOCALES){
  const item=value.locales[locale];
  if(!item||Object.keys(item).length!==3||item.name!=='Noor Al-Imene')throw Error('Missing or inconsistent brand: '+locale);
  counts[locale]={};
  for(const [field,limit] of Object.entries(LIMITS)){
   const content=item[field];
   if(typeof content!=='string'||!content.trim()||content!==content.trim()||content.length>limit)throw Error('Invalid length: '+locale+' '+field);
   if(/<[^>]+>|https?:\/\/|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(content))throw Error('Unexpected markup or contact in listing: '+locale+' '+field);
   counts[locale][field]=content.length;
  }
 }
 if(!/\p{Script=Arabic}/u.test(value.locales.ar.full))throw Error('Arabic text missing');
 return counts;
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 try{
  const draft=JSON.parse(fs.readFileSync(new URL('../release/play-listing.json',import.meta.url),'utf8'));
  console.log(JSON.stringify({status:'draft',lengths:validateListing(draft)},null,2));
 }catch(e){console.error(e.message);process.exitCode=1}
}
