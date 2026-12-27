// Dev-only offline candidate planner. It cannot issue API requests and never
// accepts a prompt, repository content, audio, user data or API credentials.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const HOUR=3600000;
const CANDIDATES=Object.freeze({
 groq:Object.freeze({model:'openai/gpt-oss-120b',docs:'https://console.groq.com/docs/rate-limits',status:'free-account-quota-must-be-verified'}),
 openrouter:Object.freeze({model:'google/gemma-4-26b-a4b-it:free',docs:'https://openrouter.ai/docs/api_reference/limits',status:'free-variant-quota-must-be-verified'}),
 gemini:Object.freeze({model:'gemini-3.5-flash-lite',docs:'https://ai.google.dev/gemini-api/docs/pricing',status:'free-tier-quota-and-region-must-be-verified'})
});
const ORDERS=Object.freeze({
 'synthetic-unit-test':Object.freeze(['groq','openrouter','gemini']),
 'synthetic-translation':Object.freeze(['gemini','openrouter','groq']),
 'synthetic-summary':Object.freeze(['gemini','groq','openrouter'])
});
const local=reason=>({route:'local',reason,network:false,execution:'disabled',costCeilingUSD:0});
function positiveInt(value,max){return Number.isSafeInteger(value)&&value>=1&&value<=max;}

export function candidateCatalog(){
 return Object.entries(CANDIDATES).map(([provider,item])=>({provider,...item,activationAllowed:false}));
}

// A route is only a recommendation for a later explicitly authorized test.
// Attestations are operator-supplied, not proof of actual provider pricing.
export function planModelPilot({task,classification,inputTokens,outputTokens,approvals=[],nowMs=Date.now()}={}){
 if(classification!=='synthetic-public')return local('non-synthetic-or-unclassified');
 if(!Object.hasOwn(ORDERS,task))return local('task-not-approved-for-pilot');
 if(!positiveInt(inputTokens,2000)||!positiveInt(outputTokens,1000))return local('token-budget-outside-pilot');
 if(!Array.isArray(approvals)||approvals.length>3||!Number.isFinite(nowMs))return local('invalid-attestations');
 const seen=new Set();
 for(const a of approvals){
  if(!a||typeof a!=='object'||!Object.hasOwn(CANDIDATES,a.provider)||seen.has(a.provider))return local('invalid-attestations');
  seen.add(a.provider);
 }
 for(const provider of ORDERS[task]){
  const candidate=CANDIDATES[provider];
  const a=approvals.find(item=>item.provider===provider);
  if(!a||a.model!==candidate.model||a.approved!==true||a.freeOnlyVerified!==true||a.dataPolicyReviewed!==true||a.paidFallbackDisabled!==true)continue;
  const checked=typeof a.checkedAt==='string'?Date.parse(a.checkedAt):NaN;
  if(!Number.isFinite(checked)||checked>nowMs||nowMs-checked>24*HOUR)continue;
  if(!positiveInt(a.freeRequestsRemaining,1000000)||!Number.isSafeInteger(a.freeTokensRemaining)||a.freeTokensRemaining<inputTokens+outputTokens)continue;
  return {route:'candidate',provider,model:candidate.model,reason:'operator-attested-eligible-for-manual-pilot',network:false,execution:'disabled',costCeilingUSD:0,maxRequests:1,maxInputTokens:inputTokens,maxOutputTokens:outputTokens};
 }
 return local('no-currently-attested-free-candidate');
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 console.log(JSON.stringify({mode:'offline-planning-only',catalog:candidateCatalog(),defaultRoute:planModelPilot()},null,2));
}
