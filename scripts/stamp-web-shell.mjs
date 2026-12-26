import {readFileSync,writeFileSync} from 'node:fs';

// Keep the HTML's entry scripts and their imported public module graph on
// the same revision even when an older Pages HTTP cache or worker is active.
// Pinned vendor/model URLs intentionally retain their independent cache keys.
export function shellStamp(worker){
 const revision=worker.match(/const CACHE = 'deen-one-shell-v(\d+)(?:-r\d+)?';/)?.[1];
 const list=worker.match(/const SHELL\s*=\s*\[([\s\S]*?)\];/)?.[1];
 if(!revision||!list)throw Error('Missing shell revision or asset list');
 const entries=[...list.matchAll(/['"](\.\/[^'"]*)['"]/g)].map(m=>m[1]);
 const assets=entries.filter(path=>/\.(?:mjs|js|css)(?:\?|$)/.test(path)&&!path.startsWith('./vendor/'));
 const stamp=path=>path+(path.includes('?')?'&':'?')+'shell=V'+revision;
 const imports=Object.fromEntries(assets.filter(p=>p.endsWith('.mjs')).map(path=>[path,stamp(path)]));
 return {revision:'V'+revision,assets,imports,stamp};
}

export function stampHtml(html,worker){
 const {assets,imports,stamp}=shellStamp(worker);
 const tag='<script type="importmap" id="noor-shell-importmap">'+JSON.stringify({imports})+'</script>';
 const old=/<script type="importmap" id="noor-shell-importmap">[\s\S]*?<\/script>/;
 if(old.test(html))html=html.replace(old,tag);
 else html=html.replace(/<script\b/i,tag+'<script');
 const local=new Set(assets);
 return html.replace(/<(?:script|link)\b[^>]*>/gi,element=>{
  if(element.startsWith('<link')&&!/\brel=["']stylesheet["']/.test(element))return element;
  return element.replace(/\b(src|href)=(["'])(\.\/[^"']+)\2/g,(whole,key,quote,value)=>{
   let original=value.replaceAll('&amp;','&').replace(/([?&])shell=V\d+(?=&|$)/,(_,sep)=>sep==='?'?'?':'').replace(/\?&/,'?').replace(/\?$/,'');
   if(!local.has(original))return whole;
   return key+'='+quote+stamp(original).replaceAll('&','&amp;')+quote;
  });
 });
}

if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
 const file=new URL('../vision.html',import.meta.url),worker=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
 const old=readFileSync(file,'utf8'),next=stampHtml(old,worker);
 if(process.argv.includes('--check')){
  if(old!==next)throw Error('Run node scripts/stamp-web-shell.mjs --write and then scripts/csp-apply-hashes.mjs --write');
 }else if(process.argv.includes('--write'))writeFileSync(file,next);
}
