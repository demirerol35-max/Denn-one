import {LANGS,NEWS,localDay,safeSourceUrl} from './discover-content.mjs';
export const NEWS_CACHE_KEY='deen-public-news-catalogue-v1';
export const NEWS_URL=new URL('./data/discover-news.json',import.meta.url).href;
export const MAX_BYTES=256000;
const dayValid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00Z'))&&new Date(s+'T00:00Z').toISOString().slice(0,10)===s;
const seed=()=>({version:1,revision:0,updated:'2026-12-09',items:NEWS});
function translated(o,max){if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==LANGS.length||!LANGS.every(l=>typeof o[l]==='string'&&o[l].trim()&&o[l].length<=max&&!/[<>\u0000-\u001f]/.test(o[l])))throw Error('Invalid translations');return Object.fromEntries(LANGS.map(l=>[l,o[l].trim()]))}
export function validateCatalogue(value,today=localDay()){
 if(!dayValid(today)||value?.version!==1||!Number.isSafeInteger(value.revision)||value.revision<1||!dayValid(value.updated)||value.updated>today||!Array.isArray(value.items)||value.items.length>80)throw Error('Invalid catalogue');
 const ids=new Set(),urls=new Set();
 const items=value.items.map(x=>{
  if(!x||typeof x.id!=='string'||!/^[a-z0-9-]{1,100}$/.test(x.id)||ids.has(x.id)||!['spa','diyanet','unesco','unesconews'].includes(x.source)||typeof x.url!=='string'||x.url.length>600)throw Error('Invalid article');
  const url=safeSourceUrl(x.source,x.url);
  if(!url||urls.has(url)||!dayValid(x.published)||!dayValid(x.checked)||x.published>x.checked||x.checked>value.updated||typeof x.eventPeriod!=='string'||!(dayValid(x.eventPeriod)||/^\d{4}-Q[1-4]$/.test(x.eventPeriod)))throw Error('Invalid source or dates');
  ids.add(x.id);urls.add(url);
  return {id:x.id,source:x.source,url,published:x.published,checked:x.checked,eventPeriod:x.eventPeriod,title:translated(x.title,180),summary:translated(x.summary,900)};
 });
 return {version:1,revision:value.revision,updated:value.updated,items};
}
export function readCatalogue(storage,today=localDay()){
 try{const raw=storage?.getItem(NEWS_CACHE_KEY);if(raw&&raw.length<=MAX_BYTES)return validateCatalogue(JSON.parse(raw),today)}catch{}
 return seed();
}
export async function refreshCatalogue({storage,current=readCatalogue(storage),fetcher=globalThis.fetch,today=localDay()}={}){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),8000);
 try{
  const response=await fetcher(NEWS_URL,{credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:abort.signal,headers:{Accept:'application/json'}});
  if(!response.ok||!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||'')||Number(response.headers.get('content-length'))>MAX_BYTES)throw Error('Invalid response');
  // Bound memory use even when the server omits Content-Length.
  if(!response.body?.getReader)throw Error('Streaming response unavailable');
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let bytes=0,raw='';
  try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_BYTES){await reader.cancel();throw Error('Catalogue too large')}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode()}finally{reader.releaseLock()}
  const next=validateCatalogue(JSON.parse(raw),today);
  // A stale deployment cannot roll back a correction or withdrawal.
  if(next.revision<current.revision||next.updated<current.updated&&current.revision>0)throw Error('Stale catalogue');
  if(next.revision===current.revision){if(JSON.stringify(next)!==JSON.stringify(current))throw Error('Conflicting revision');return {catalogue:current,status:'current'}}
  try{storage?.setItem(NEWS_CACHE_KEY,JSON.stringify(next))}catch{}
  return {catalogue:next,status:'updated'};
 }catch{return {catalogue:current,status:'fallback'}}finally{clearTimeout(timer)}
}
