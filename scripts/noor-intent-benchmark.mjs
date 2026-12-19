// Model-independent, text-only comparison of local Noor intent classifiers.
// Reports contain only case IDs, topic IDs and aggregate counts, never text.
import {NOOR_QUESTION_TOPICS,NOOR_QUESTION_MAX,suggestNoorQuestion} from '../recitation-core.mjs';
import {LANGUAGES} from '../recitation-i18n.mjs';
const FAMILIES=['guided','variation','paraphrase','out-of-scope'];
const version=1;
const allowed=new Set(NOOR_QUESTION_TOPICS);
const topicOk=value=>value===null||allowed.has(value);
const own=(value,key)=>Object.hasOwn(value,key);
function exactKeys(value,keys){
 return value&&typeof value==='object'&&!Array.isArray(value)&&
  Object.keys(value).length===keys.length&&keys.every(key=>own(value,key));
}
export function validateNoorCorpus(cases){
 if(!Array.isArray(cases)||!cases.length||cases.length>2000)throw Error('Invalid corpus size');
 const ids=new Set(),texts=new Set();
 for(const row of cases){
  if(!exactKeys(row,['id','lang','family','question','expected'])||
     typeof row.id!=='string'||!/^q[0-9]{3,5}$/.test(row.id)||ids.has(row.id)||
     !LANGUAGES.includes(row.lang)||!FAMILIES.includes(row.family)||!topicOk(row.expected)||
     (row.family==='out-of-scope')!==(row.expected===null)||typeof row.question!=='string'||
     !row.question.trim()||row.question.length>NOOR_QUESTION_MAX)throw Error('Invalid corpus case');
  const key=row.lang+':'+row.question.normalize('NFKC').trim();
  if(texts.has(key))throw Error('Duplicate question');
  ids.add(row.id);texts.add(key);
 }
 return cases;
}
// Predictions deliberately exclude the expected label, question, score,
// explanation and model-generated prose. Null is an explicit abstention.
function predictionsById(cases,predictions){
 if(!Array.isArray(predictions)||predictions.length!==cases.length)throw Error('Prediction coverage must match corpus');
 const expected=new Set(cases.map(row=>row.id)),actual=new Map();
 for(const row of predictions){
  if(!exactKeys(row,['id','topic'])||!expected.has(row.id)||actual.has(row.id)||!topicOk(row.topic))
   throw Error('Invalid prediction');
  actual.set(row.id,row.topic);
 }
 return actual;
}
export function noorBenchmarkQuestions(cases){
 return validateNoorCorpus(cases).map(({id,lang,question})=>({id,lang,question}));
}
export function noorRulePredictions(cases){
 return validateNoorCorpus(cases).map(({id,question})=>({id,topic:suggestNoorQuestion(question)?.topic??null}));
}
const empty=()=>({cases:0,inScope:0,outOfScope:0,correctTopic:0,wrongTopic:0,abstainedInScope:0,correctReject:0,falseAccept:0});
function add(counter,expected,predicted){
 counter.cases++;
 if(expected===null){
  counter.outOfScope++;counter[predicted===null?'correctReject':'falseAccept']++;
 }else{
  counter.inScope++;
  counter[predicted===null?'abstainedInScope':predicted===expected?'correctTopic':'wrongTopic']++;
 }
}
const rate=(n,d)=>d?n/d:null;
function metrics(counter){
 return {...counter,
  accuracy:rate(counter.correctTopic+counter.correctReject,counter.cases),
  inScopeRecall:rate(counter.correctTopic,counter.inScope),
  wrongTopicRate:rate(counter.wrongTopic,counter.inScope),
  outOfScopeFalseAcceptRate:rate(counter.falseAccept,counter.outOfScope)};
}
export function evaluateNoorIntents(cases,predictions){
 validateNoorCorpus(cases);const actual=predictionsById(cases,predictions);
 const total=empty(),byLanguage=Object.fromEntries(LANGUAGES.map(lang=>[lang,empty()]));
 const byFamily=Object.fromEntries(FAMILIES.map(family=>[family,empty()]));
 const byTopic=Object.fromEntries(NOOR_QUESTION_TOPICS.map(topic=>[topic,empty()]));
 const misroutes=[],abstentions=[];
 for(const row of cases){
  const predicted=actual.get(row.id);
  for(const counter of [total,byLanguage[row.lang],byFamily[row.family]])add(counter,row.expected,predicted);
  if(row.expected!==null)add(byTopic[row.expected],row.expected,predicted);
  if(predicted!==null&&predicted!==row.expected)misroutes.push({id:row.id,expected:row.expected,predicted});
  else if(predicted===null&&row.expected!==null)abstentions.push(row.id);
 }
 const summarize=counters=>Object.fromEntries(Object.entries(counters).map(([k,v])=>[k,metrics(v)]));
 return {version,...metrics(total),byLanguage:summarize(byLanguage),byFamily:summarize(byFamily),byTopic:summarize(byTopic),misroutes,abstentions};
}
