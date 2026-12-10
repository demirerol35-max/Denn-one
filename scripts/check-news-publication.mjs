// Editorial publication gate. No network, credentials or automatic publishing.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {LANGS} from '../discover-content.mjs';
import {MAX_BYTES,validateCatalogue} from '../discover-news.mjs';
const FILE='data/discover-news.json';
const exact=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join('|')===[...keys].sort().join('|');
export function publicationDay(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const get=type=>parts.find(p=>p.type===type)?.value;
 return [get('year'),get('month'),get('day')].join('-');
}
function parse(raw,today){
 if(typeof raw!=='string'||Buffer.byteLength(raw,'utf8')>MAX_BYTES)throw Error('Catalogue exceeds byte limit');
 const value=JSON.parse(raw);
 if(!exact(value,['version','revision','updated','items'])||!Array.isArray(value.items))throw Error('Unexpected catalogue fields');
 for(const item of value.items){
  if(!exact(item,['id','source','url','published','checked','eventPeriod','title','summary']))throw Error('Unexpected article fields');
  for(const field of ['title','summary']){
   if(!exact(item[field],LANGS))throw Error('Incomplete translations');
   for(const text of Object.values(item[field]))if(typeof text!=='string'||text!==text.trim()||/[\u202a-\u202e\u2066-\u2069\u007f]/u.test(text))throw Error('Invalid editorial text');
  }
  const url=new URL(item.url);
  if(url.hash||url.search)throw Error('Use a canonical source URL without tracking parameters');
 }
 return validateCatalogue(value,today);
}
export function checkPublication(raw,previousRaw=null,today=publicationDay()){
 const next=parse(raw,today);
 if(previousRaw!==null){
  // Validate historical data against the current day as well; do not allow
  // a corrupted or missing revision to silently disable rollback protection.
  const prev=parse(previousRaw,today);
  if(next.revision<prev.revision||next.updated<prev.updated)throw Error('Editorial rollback');
  if(next.revision===prev.revision&&JSON.stringify(next)!==JSON.stringify(prev))throw Error('Content changed without a new revision');
 }
 return {revision:next.revision,updated:next.updated,articles:next.items.length};
}
export function previousCatalogue(base){
 if(!base||/^0{40}$/.test(base))return null;
 if(!/^[a-f0-9]{40}$/i.test(base))throw Error('Expected a full Git commit SHA');
 execFileSync('git',['cat-file','-e',base+'^{commit}'],{stdio:'pipe'});
 const found=execFileSync('git',['ls-tree','--name-only',base,'--',FILE],{encoding:'utf8'}).trim();
 if(found!==FILE)return null;
 return execFileSync('git',['show',base+':'+FILE],{encoding:'utf8',maxBuffer:MAX_BYTES+1024});
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{
  const result=checkPublication(readFileSync(FILE,'utf8'),previousCatalogue(process.env.DEEN_NEWS_BASE_SHA));
  console.log('Editorial catalogue structurally valid:',JSON.stringify(result));
  console.log('Human source review still required; no content has been published.');
 }catch(error){console.error('Editorial publication rejected:',error.message);process.exitCode=1}
}
