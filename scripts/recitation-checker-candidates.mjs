// Frozen developer-only comparison protocol. Not a production setting, an
// automatic recommender or a claim that one policy is better before data.
const base=Object.freeze({confirmDelayMs:2500,minConfidence:.6,countSelfCorrections:false});
export const CHECKER_COMPARISON_VERSION=1;
export const CHECKER_PROFILES=Object.freeze([
 Object.freeze({id:'baseline',engineId:'tilawa-lite-baseline',settings:base}),
 Object.freeze({id:'faster',engineId:'tilawa-lite-faster',settings:Object.freeze({...base,confirmDelayMs:1250})}),
 Object.freeze({id:'conservative',engineId:'tilawa-lite-conservative',settings:Object.freeze({...base,minConfidence:.75})})
]);
export const BASELINE_PROFILE='baseline';
export function checkerProfile(id=BASELINE_PROFILE){
 const profile=CHECKER_PROFILES.find(p=>p.id===id);
 if(!profile)throw Error('unknown checker profile');
 return profile;
}
// Baseline invokes the SDK with its unchanged no-policy overload.
// Each experimental candidate alters exactly one documented control;
// leave all other SDK defaults untouched.
export function checkerPolicyFor(id=BASELINE_PROFILE){
 switch(checkerProfile(id).id){
  case BASELINE_PROFILE:return undefined;
  case 'faster':return {confirm:{after:'delay',ms:1250}};
  case 'conservative':return {minConfidence:.75};
 }
}
// Deterministic rotation distributes first/second/third positions
// approximately equally, without introducing random retries/reordering.
export function comparisonOrder(recordingIndex){
 if(!Number.isSafeInteger(recordingIndex)||recordingIndex<0)throw Error('invalid recording index');
 const n=CHECKER_PROFILES.length;
 return Array.from({length:n},(_,i)=>CHECKER_PROFILES[(recordingIndex%n+i)%n]);
}
