// Review candidate only: the production meta CSP is intentionally unchanged.
// This fixed inventory contains connect-src destinations, not external links,
// media-only hosts, synthetic Cache API keys or credential-bearing URLs.
const CANDIDATE_CONNECT_SOURCES=Object.freeze([
 "'self'",'blob:','data:',
 'https://api.aladhan.com','https://api.alquran.cloud','https://api.bigdatacloud.net',
 'https://cdn.islamic.network','https://audio.opendua.org', // Explicit offline audio fetches, not just media playback.
 'https://geocoding-api.open-meteo.com','https://geodb-free-service.wirefreethought.com',
 'https://nominatim.openstreetmap.org','https://overpass-api.de','https://overpass.kumi.systems','https://overpass.private.coffee',
 'https://kyvgbbmngslofnkzkzru.supabase.co','wss://kyvgbbmngslofnkzkzru.supabase.co',
 'https://tilawa.dev', // Legacy pinned model preparation; current V251 is local.
]);
const remote=new Set(CANDIDATE_CONNECT_SOURCES.filter(s=>s.startsWith('https://')||s.startsWith('wss://')));
const networkSchemes=new Set(['http:','https:','ws:','wss:']);
const connectTypes=new Set(['fetch','xhr','eventsource','websocket','ping','beacon']);
const resourceTypes=new Set([...connectTypes,'document','stylesheet','image','media','font','script','texttrack','manifest','other']);
const phases=new Set(['startup','prayer','quran','mosques','self-training','account','community','duas']);
const directives=new Set(['connect-src','default-src','script-src','script-src-elem','script-src-attr','worker-src','child-src','frame-src','font-src','img-src','media-src','style-src','style-src-elem','style-src-attr','object-src','manifest-src','base-uri','form-action']);
const parse=value=>{try{return new URL(value);}catch{return null;}};
function networkOrigin(value){const url=parse(value);return url&&networkSchemes.has(url.protocol)?url.origin:null;}
function candidateAllows(value,appOrigin){
 const url=parse(value);if(!url)return false;
 if(url.protocol==='blob:'||url.protocol==='data:')return true;
 const origin=networkOrigin(value),self=networkOrigin(appOrigin);
 return Boolean(origin&&((self&&origin===self)||remote.has(origin)));
}
function candidateHeader(){return 'connect-src '+CANDIDATE_CONNECT_SOURCES.join(' ');}
// All serialization is constructed from origins, predefined categories and
// integer counters. Never retain URLs, headers, request bodies, response bodies,
// WebSocket frames, exception messages, user input, or CSP source locations.
function createInventory(appOrigin){
 const rows=new Map(),violations=new Map();
 const safePhase=phase=>phases.has(phase)?phase:'other';
 function record(phase,type,value,event='request'){
  const origin=networkOrigin(value);if(!origin)return;
  phase=safePhase(phase);type=resourceTypes.has(type)?type:'other';
  const key=JSON.stringify([phase,origin,type]);
  if(!rows.has(key))rows.set(key,{phase,origin,type,connect:connectTypes.has(type),candidateAllowed:connectTypes.has(type)?candidateAllows(origin,appOrigin):null,requests:0,failed:0,redirects:0});
  const row=rows.get(key);
  if(event==='failed')row.failed++;else if(event==='redirect')row.redirects++;else row.requests++;
 }
 function violation(phase,directive,value){
  phase=safePhase(phase);directive=directives.has(directive)?directive:'other';
  const blocked=networkOrigin(value)||(['inline','eval','wasm-eval','self'].includes(value)?value:'non-network');
  const key=JSON.stringify([phase,directive,blocked]);
  if(!violations.has(key))violations.set(key,{phase,directive,blocked,count:0});
  violations.get(key).count++;
 }
 function report(){
  const requests=[...rows.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,row])=>({...row}));
  return {requests,candidateMisses:requests.filter(row=>row.connect&&!row.candidateAllowed),violations:[...violations.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,row])=>({...row}))};
 }
 return {record,violation,report};
}
module.exports={CANDIDATE_CONNECT_SOURCES,candidateHeader,networkOrigin,candidateAllows,createInventory};
