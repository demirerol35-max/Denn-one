// Laboratory-only, text-only evaluation of a frozen Noor candidate.
// No network, runtime integration, audio, upload or activation.
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {NOOR_QUESTION_TOPICS,NOOR_QUESTION_MAX} from '../recitation-core.mjs';
import {LANGUAGES} from '../recitation-i18n.mjs';
import {noorPrototypeTextKey} from './noor-intent-prototype.mjs';
import {evaluateNoorIntents,noorRulePredictions,validateNoorCorpus} from './noor-intent-benchmark.mjs';
import {noorComposedPredictions} from './noor-intent-compose.mjs';

const ROOT=new URL('../',import.meta.url);
const MANIFEST_PATH='scripts/noor-independent-manifest.json';
const topics=new Set([null,...NOOR_QUESTION_TOPICS]);
const sha256=value=>createHash('sha256').update(value).digest('hex');
const digestOk=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const keys=(value,expected)=>value&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).length===expected.length&&expected.every(key=>Object.hasOwn(value,key));
const idOk=value=>typeof value==='string'&&/^q[0-9]{3,5}$/.test(value);
const bound=160; // 8 topics x 2 cases + 16 negatives, in each of 5 languages
const perLanguage=32;
const perTopic=2;
const minimumNegatives=16;
const recallThreshold=.85;

export function verifyNoorFrozenBytes(bytes,expected){
 if(!digestOk(expected)||sha256(bytes)!==expected)throw Error('Frozen candidate or known corpus differs from manifest');
}
const readRepo=path=>readFile(new URL(path,ROOT));
const candidatePaths=['recitation-core.mjs','recitation-i18n.mjs','scripts/noor-intent-compose.mjs','scripts/noor-intent-prototype.mjs','scripts/noor-intent-benchmark.mjs'];
const knownPaths={
 'train':'train','calibration':'cases','eval':'cases','challenge':'cases',
 'compose-adversarial':'cases','compose-holdout':'cases','compose-safety-holdout':'cases','compose-purpose-holdout':'cases','compose-progress-holdout':'cases',
 'planning':'groups','spontaneous':'groups','tajwid':'groups','trends':'groups'
};
const knownFiles=Object.fromEntries(Object.entries(knownPaths).map(([name,kind])=>['tests/fixtures/noor-intent-'+name+'.json',kind]));

export async function loadNoorIndependentSnapshot(){
 const raw=await readRepo(MANIFEST_PATH),manifest=JSON.parse(raw);
 if(!keys(manifest,['version','candidateCommit','candidateFiles','knownCorpora'])||manifest.version!==1||
    typeof manifest.candidateCommit!=='string'||!(/^[a-f0-9]{40}$/).test(manifest.candidateCommit)||
    !keys(manifest.candidateFiles,candidatePaths)||!Array.isArray(manifest.knownCorpora)||
    manifest.knownCorpora.length!==Object.keys(knownFiles).length)throw Error('Invalid frozen manifest');
 for(const path of candidatePaths)verifyNoorFrozenBytes(await readRepo(path),manifest.candidateFiles[path]);
 const seenPaths=new Set(),known=new Set();
 for(const row of manifest.knownCorpora){
  if(!keys(row,['path','kind','sha256'])||!Object.hasOwn(knownFiles,row.path)||knownFiles[row.path]!==row.kind||seenPaths.has(row.path))throw Error('Invalid known corpus manifest');
  seenPaths.add(row.path);
  const bytes=await readRepo(row.path);
  verifyNoorFrozenBytes(bytes,row.sha256);
  const corpus=JSON.parse(bytes);
  const rows=row.kind==='groups'?Object.values(corpus).flat():corpus;
  if(!Array.isArray(rows)||!rows.length)throw Error('Invalid known corpus');
  for(const sample of rows){
   const text=row.kind==='train'?sample.text:sample.question;
   if(typeof text!=='string'||!noorPrototypeTextKey(text))throw Error('Invalid known question');
   known.add(noorPrototypeTextKey(text));
  }
 }
 return {candidateCommit:manifest.candidateCommit,manifestSha256:sha256(raw),known};
}

// Question authors express only fictional requests. The declarations are
// required but do not constitute independent evidence of human authorship.
function prepareQuestions(input,snapshot){
 if(!keys(input,['version','candidateCommit','independentAuthorshipDeclared','fictionalNoPersonalDataDeclared','questions'])||
    input.version!==1||input.candidateCommit!==snapshot.candidateCommit||
    input.independentAuthorshipDeclared!==true||input.fictionalNoPersonalDataDeclared!==true||
    !Array.isArray(input.questions)||input.questions.length<bound||input.questions.length>2000)throw Error('Invalid independent question set');
 const ids=new Set(),seen=new Set(),counts=Object.fromEntries(LANGUAGES.map(lang=>[lang,0]));
 const questions=input.questions.map(row=>{
  if(!keys(row,['id','lang','question'])||!idOk(row.id)||ids.has(row.id)||!LANGUAGES.includes(row.lang)||
     typeof row.question!=='string'||!row.question.trim()||row.question.length>NOOR_QUESTION_MAX)throw Error('Invalid independent question');
  const key=noorPrototypeTextKey(row.question);
  if(!key||seen.has(key)||snapshot.known.has(key))throw Error('Duplicate or known question in independent set');
  ids.add(row.id);seen.add(key);counts[row.lang]++;
  return {id:row.id,lang:row.lang,question:row.question};
 });
 if(Object.values(counts).some(count=>count<perLanguage))throw Error('Insufficient questions per language');
 // Canonical key order and exact text/order: editing either invalidates both reviews.
 const payload={version:1,candidateCommit:snapshot.candidateCommit,manifestSha256:snapshot.manifestSha256,independentAuthorshipDeclared:true,fictionalNoPersonalDataDeclared:true,questions};
 return {questions,counts,inputSha256:sha256(JSON.stringify(payload))};
}

export function prepareNoorIndependentReview(input,snapshot){
 const packet=prepareQuestions(input,snapshot);
 return {version:1,candidateCommit:snapshot.candidateCommit,manifestSha256:snapshot.manifestSha256,
  inputSha256:packet.inputSha256,counts:packet.counts,
  reviewTemplate:{version:1,candidateCommit:snapshot.candidateCommit,inputSha256:packet.inputSha256,
   reviewerCode:'',independentBlindReviewDeclared:false,
   labels:packet.questions.map(({id})=>({id,expected:'UNLABELED'}))}};
}

function validateReview(review,packet,snapshot){
 if(!keys(review,['version','candidateCommit','inputSha256','reviewerCode','independentBlindReviewDeclared','labels'])||
    review.version!==1||review.candidateCommit!==snapshot.candidateCommit||review.inputSha256!==packet.inputSha256||
    typeof review.reviewerCode!=='string'||!/^r-[a-z0-9-]{1,20}$/.test(review.reviewerCode)||
    review.independentBlindReviewDeclared!==true||!Array.isArray(review.labels)||review.labels.length!==packet.questions.length)throw Error('Review does not match frozen independent packet');
 const expected=new Set(packet.questions.map(row=>row.id)),labels=new Map();
 for(const row of review.labels){
  if(!keys(row,['id','expected'])||!expected.has(row.id)||labels.has(row.id)||!topics.has(row.expected))throw Error('Invalid or incomplete review label');
  labels.set(row.id,row.expected);
 }
 return labels;
}

function adjudicate(packet,a,b,snapshot){
 const first=validateReview(a,packet,snapshot),second=validateReview(b,packet,snapshot);
 if(a.reviewerCode===b.reviewerCode)throw Error('Two distinct reviewer codes required');
 let disagreements=0;
 for(const {id} of packet.questions)if(first.get(id)!==second.get(id))disagreements++;
 // Never score a selectively dropped disagreement, or leak a question.
 if(disagreements)throw Error('Independent reviewers disagree; reconcile and resubmit entire set');
 const cases=packet.questions.map(row=>{
  const expected=first.get(row.id);
  return {...row,family:expected===null?'out-of-scope':'paraphrase',expected};
 });
 validateNoorCorpus(cases);
 for(const lang of LANGUAGES){
  const local=cases.filter(row=>row.lang===lang);
  if(local.filter(row=>row.expected===null).length<minimumNegatives||
     NOOR_QUESTION_TOPICS.some(topic=>local.filter(row=>row.expected===topic).length<perTopic))throw Error('Insufficient balanced labels per language and topic');
 }
 return cases;
}

// Report only aggregate metrics. No IDs, user text, or reviewer codes.
function aggregate(report){
 const {misroutes,abstentions,...counts}=report;
 return counts;
}
export function meetsNoorIndependentCriteria(baseline,candidate){
 if(candidate.correctTopic<=baseline.correctTopic||candidate.wrongTopic!==0||candidate.falseAccept!==0)return false;
 return LANGUAGES.every(lang=>{
  const a=baseline.byLanguage[lang],b=candidate.byLanguage[lang];
  return b.inScopeRecall>=recallThreshold&&b.correctTopic>=a.correctTopic&&b.wrongTopic===0&&b.falseAccept===0;
 });
}
export function evaluateNoorIndependent(input,reviewA,reviewB,snapshot){
 const packet=prepareQuestions(input,snapshot),cases=adjudicate(packet,reviewA,reviewB,snapshot);
 const baselinePredictions=noorRulePredictions(cases),candidatePredictions=(snapshot.candidatePredictions??noorComposedPredictions)(cases);
 const baseline=evaluateNoorIntents(cases,baselinePredictions),candidate=evaluateNoorIntents(cases,candidatePredictions);
 // A high pooled or language recall must not hide a completely missed
 // topic in one language; require at least one correct case per topic.
 const byLanguageTopic=Object.fromEntries(LANGUAGES.map(lang=>{
  const local=cases.filter(row=>row.lang===lang),ids=new Set(local.map(row=>row.id));
  const result=evaluateNoorIntents(local,candidatePredictions.filter(row=>ids.has(row.id)));
  return [lang,result.byTopic];
 }));
 const topicCoverage=Object.values(byLanguageTopic).every(byTopic=>NOOR_QUESTION_TOPICS.every(topic=>byTopic[topic].correctTopic>=1));
 return {version:1,candidateCommit:snapshot.candidateCommit,manifestSha256:snapshot.manifestSha256,
  inputSha256:packet.inputSha256,source:'declared-independent-fictional-questions',independenceVerified:false,
  agreement:{reviewers:2,agreed:cases.length,disagreed:0},
  proposedCriteria:{minimumInScopeRecallPerLanguage:recallThreshold,minimumNegativesPerLanguage:minimumNegatives,
   minimumCasesPerTopicPerLanguage:perTopic,minimumCorrectPerTopicPerLanguage:1,zeroWrongTopic:true,zeroFalseAccept:true,nonRegressionPerLanguage:true},
  baseline:aggregate(baseline),candidate:aggregate(candidate),byLanguageTopic,
  meetsNumericCriteria:meetsNoorIndependentCriteria(baseline,candidate)&&topicCoverage,
  activationAllowed:false};
}
