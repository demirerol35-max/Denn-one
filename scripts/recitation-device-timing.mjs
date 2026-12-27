// Developer-only interpretation of the existing voluntary V2 diagnostic.
// No recorder, storage, network, identifiers, event export or score changes.
export const DEVICE_TIMING_PAIRS=3;
const LIMIT=600000;
const LIMIT_EVENTS=500;
const OUTCOMES=new Set(['trace','interrupted','permission_denied','model_unavailable','missing_trace']);
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const host=v=>integer(v,0,LIMIT)&&v%50===0;
const audio=v=>integer(v,0,LIMIT);
const has=(o,key)=>Object.hasOwn(o,key);
const elapsedFields=['modelReadyMs','inputReadyMs','inputSetupAfterModelMs','firstAcceptedEndpointDelayMs','firstTargetEndpointDelayMs'];
const empty=(status,eligible=false)=>({status,eligible,modelReadyMs:null,inputReadyMs:null,inputSetupAfterModelMs:null,
 firstLock:'unknown',firstAcceptedEndpointDelayMs:null,firstTargetEndpointDelayMs:null,targetEndpointObserved:null});
function validExpected(e){
 return object(e)&&typeof e.build==='string'&&/^V[0-9]{1,6}$/.test(e.build)&&integer(e.surah,1,114)&&
  integer(e.from,1,286)&&integer(e.to,e.from,286)&&['reading','memorization'].includes(e.mode);
}
function samePassage(p,e){
 return object(p)&&p.surah===e.surah&&p.from===e.from&&p.to===e.to&&p.mode===e.mode;
}
function validEvent(e,expected,input,lastHost){
 if(!object(e)||!['position','checker'].includes(e.type)||!audio(e.audioMs)||typeof e.state!=='string')return false;
 if(e.type==='position'){
  if(!['locked','hold','lost','ambiguous','acquiring'].includes(e.state))return false;
  if(e.state==='locked'&&(!integer(e.ayah,expected.from,expected.to)||!integer(e.word,1,1000)))return false;
 }else if(!['confirmed','resolved','uncertain'].includes(e.state)||
  !['wrong_word','omitted_word','skipped_passage','added_word'].includes(e.errorClass)||
  !integer(e.ayah,expected.from,expected.to)||!integer(e.word,1,1000))return false;
 if(has(e,'hostElapsedMs')&&(!host(e.hostElapsedMs)||input===null||e.hostElapsedMs<input||e.hostElapsedMs<lastHost))return false;
 return true;
}
export function inspectDeviceTrace(trace,expected){
 if(!validExpected(expected))throw Error('invalid expected passage/build');
 if(!object(trace)||trace.version!==2||trace.kind!=='recitation-beta-trace'||trace.build!==expected.build||
   !samePassage(trace.passage,expected)||!['stopped','completed'].includes(trace.reason)||
   !integer(trace.omitted,0,100000)||!integer(trace.untimed,0,100000)||!object(trace.transport)||
   !Array.isArray(trace.events)||trace.events.length>LIMIT_EVENTS)return empty('invalid_trace');
 const t=trace.transport;
 if((has(t,'modelReadyMs')&&!host(t.modelReadyMs))||(has(t,'inputReadyMs')&&!host(t.inputReadyMs))||
  (has(t,'sampleRateHz')&&(!integer(t.sampleRateHz,8000,192000)||!has(t,'inputReadyMs'))))
  return empty('invalid_trace');
 const model=t.modelReadyMs??null,input=t.inputReadyMs??null;
 if(input!==null&&(model===null||input<model))return empty('invalid_trace');
 let lastHost=-1,first=null,target=null;
 const targetEndpoint=e=>e.ayah===expected.from&&e.word===1;
 for(const e of trace.events){
  if(!validEvent(e,expected,input,lastHost))return empty('invalid_trace');
  if(has(e,'hostElapsedMs'))lastHost=e.hostElapsedMs;
  if(e.type==='position'&&e.state==='locked'){
   first??=e;
   if(targetEndpoint(e))target??=e;
  }
 }
 const partial=trace.omitted!==0||trace.untimed!==0;
 const r={...empty(partial?'incomplete_trace':'trace'),modelReadyMs:model,inputReadyMs:input,
  inputSetupAfterModelMs:input===null?null:input-model};
 if(partial)return r; // Earlier events may be unobservable.
 const delay=e=>e&&input!==null&&host(e.hostElapsedMs)?e.hostElapsedMs-input:null;
 return {...r,firstLock:first?(targetEndpoint(first)?'target_endpoint':'other_endpoint'):'no_endpoint',
  firstAcceptedEndpointDelayMs:delay(first),firstTargetEndpointDelayMs:delay(target),
  targetEndpointObserved:Boolean(target)};
}
const summarize=values=>{
 if(!values.length)return null;
 const s=[...values].sort((a,b)=>a-b),mid=Math.floor(s.length/2);
 return {samples:s.length,minMs:s[0],medianMs:s.length%2?s[mid]:(s[mid-1]+s[mid])/2,maxMs:s.at(-1)};
};
function inspectAttempt(a,expected){
 if(!object(a)||typeof a.eligible!=='boolean'||!OUTCOMES.has(a.outcome))throw Error('invalid attempt declaration');
 if(a.outcome!=='trace'){
  if(has(a,'trace'))throw Error('unexpected trace for failed attempt');
  return empty(a.outcome,a.eligible);
 }
 return {...inspectDeviceTrace(a.trace,expected),eligible:a.eligible};
}
export function summarizeDeviceTiming(study){
 if(!object(study)||study.version!==1||study.source!=='operator_declared_device_trace'||
   !validExpected(study.expected)||!Array.isArray(study.pairs)||study.pairs.length!==DEVICE_TIMING_PAIRS)
  throw Error('invalid paired study');
 const pairs=study.pairs.map(p=>{
  if(!object(p))throw Error('invalid pair');
  const fresh=inspectAttempt(p.fresh,study.expected),retainedCandidate=inspectAttempt(p.retainedCandidate,study.expected);
  const rate=(result,attempt)=>['trace','incomplete_trace'].includes(result.status)?attempt.trace.transport.sampleRateHz??null:null;
  const freshRate=rate(fresh,p.fresh),retainedRate=rate(retainedCandidate,p.retainedCandidate);
  return {fresh,retainedCandidate,sampleRateMatch:freshRate===null||retainedRate===null?null:freshRate===retainedRate};
 });
 const summary={};
 for(const field of elapsedFields){
  const comparable=pairs.filter(p=>p.fresh.eligible&&p.retainedCandidate.eligible&&p.sampleRateMatch!==false&&
   p.fresh[field]!==null&&p.retainedCandidate[field]!==null);
  summary[field]={pairedSamples:comparable.length,missingOrIneligiblePairs:pairs.length-comparable.length,
   fresh:summarize(comparable.map(p=>p.fresh[field])),retainedCandidate:summarize(comparable.map(p=>p.retainedCandidate[field])),
   pairedSaving:summarize(comparable.map(p=>p.fresh[field]-p.retainedCandidate[field]))};
 }
 return {version:1,source:study.source,pairs,summary,engineIdentityVerified:false,physicalDeviceExternallyVerified:false,
  acousticLatencyMeasured:false,acousticAccuracyVerified:false,openingWordCoverageMeasured:false};
}
