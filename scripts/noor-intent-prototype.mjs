// Experimental offline nearest-neighbour intent classifier, NOT used by the app.
// Only topic IDs can leave this classifier, never a generated religious answer.
import {NOOR_QUESTION_TOPICS,NOOR_QUESTION_MAX,suggestNoorQuestion} from '../recitation-core.mjs';
import {evaluateNoorIntents,validateNoorCorpus,noorRulePredictions} from './noor-intent-benchmark.mjs';
const allowed=new Set([null,...NOOR_QUESTION_TOPICS]);
const tokens=text=>text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/ـ/g,'').replace(/ı/g,'i').replace(/ß/g,'ss').match(/\p{L}+/gu)||[];
export const noorPrototypeTextKey=text=>tokens(text).join(' ');
function features(text){
 const result=new Set();
 for(const word of tokens(text)){
  result.add('w:'+word);
  const padded=['^',...word,'$'];
  for(let i=0;i+3<=padded.length;i++)result.add('c:'+padded.slice(i,i+3).join(''));
 }
 return result;
}
function validateTraining(rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>1000)throw Error('Invalid training set');
 const found=new Set();
 for(const row of rows){
  if(!row||Object.keys(row).length!==2||!Object.hasOwn(row,'topic')||!allowed.has(row.topic)||
     typeof row.text!=='string'||row.text.length>NOOR_QUESTION_MAX||!tokens(row.text).length)throw Error('Invalid training sample');
  found.add(row.topic);
 }
 if(found.size!==allowed.size)throw Error('Training must cover every topic and abstention');
}
export function trainNoorPrototype(rows){
 validateTraining(rows);
 const unique=new Map();
 for(const row of rows){
  const key=noorPrototypeTextKey(row.text);
  if(unique.has(key)&&unique.get(key)!==row.topic)throw Error('Conflicting training labels');
  unique.set(key,row.topic);
 }
 const docs=[...unique].map(([key,topic])=>({topic,features:features(key)}));
 const df=new Map();
 for(const doc of docs)for(const feature of doc.features)df.set(feature,(df.get(feature)||0)+1);
 const idf=feature=>Math.log(1+docs.length/(1+(df.get(feature)||0)))*(feature.startsWith('w:')?2:1);
 function vector(fs){
  const weights=new Map([...fs].map(feature=>[feature,idf(feature)]));
  const norm=Math.hypot(...weights.values());
  if(norm)for(const [feature,value] of weights)weights.set(feature,value/norm);
  return weights;
 }
 const vectors=docs.map(doc=>({topic:doc.topic,weights:vector(doc.features)}));
 const similarity=(a,b)=>{let n=0;for(const [key,value] of a)n+=value*(b.get(key)||0);return Math.max(0,Math.min(1,n));};
 return Object.freeze({rank(text){
  if(typeof text!=='string'||text.length>NOOR_QUESTION_MAX||!tokens(text).length)return null;
  const query=vector(features(text)),scores=new Map();
  for(const candidate of vectors){
   const score=similarity(candidate.weights,query);
   scores.set(candidate.topic,Math.max(scores.get(candidate.topic)||0,score));
  }
  const ranked=[...scores].sort((a,b)=>b[1]-a[1]);
  if(ranked.length<2||ranked[0][0]===null)return null;
  return {topic:ranked[0][0],score:ranked[0][1],margin:ranked[0][1]-ranked[1][1]};
 }});
}
function proposal(text,rank,threshold){
 const baseline=suggestNoorQuestion(text)?.topic??null;
 if(baseline!==null)return baseline;
 if(!threshold||!rank||!NOOR_QUESTION_TOPICS.includes(rank.topic)||
    !Number.isFinite(rank.score)||!Number.isFinite(rank.margin)||
    rank.score<threshold.score||rank.margin<threshold.margin)return null;
 return rank.topic;
}
const thresholdScores=[.20,.25,.30,.35,.40,.45,.50,.55,.60,.65,.70,.75,.80,.85];
const thresholdMargins=[.05,.10,.15,.20,.25,.30];
export function calibrateNoorPrototype(model,cases){
 validateNoorCorpus(cases);
 const ranks=new Map(cases.map(row=>[row.id,model.rank(row.question)]));
 const baseline=evaluateNoorIntents(cases,noorRulePredictions(cases));
 let best=null,correct=baseline.correctTopic;
 // Select on the separate development set only. Zero wrong-topic and
 // out-of-scope routes are a necessary local gate, not a safety guarantee.
 for(const score of thresholdScores)for(const margin of thresholdMargins){
  const threshold={score,margin};
  const predicted=cases.map(row=>({id:row.id,topic:proposal(row.question,ranks.get(row.id),threshold)}));
  const report=evaluateNoorIntents(cases,predicted);
  if(report.wrongTopic||report.falseAccept||report.correctTopic<=baseline.correctTopic)continue;
  if(report.correctTopic>correct||report.correctTopic===correct&&best&&(score>best.score||score===best.score&&margin>best.margin)){
   best=threshold;correct=report.correctTopic;
  }
 }
 return best;
}
export function noorPrototypePredictions(model,cases,threshold){
 validateNoorCorpus(cases);
 if(threshold!==null&&(!threshold||!thresholdScores.includes(threshold.score)||!thresholdMargins.includes(threshold.margin)))
  throw Error('Invalid prototype threshold');
 return cases.map(row=>({id:row.id,topic:proposal(row.question,model.rank(row.question),threshold)}));
}
// Fail if hand-labelled development examples are copied from evaluation.
// Guided/variation benchmark cases intentionally use known examples.
export function assertNoorPrototypeSplit(training,calibration,evaluation){
 validateTraining(training);validateNoorCorpus(calibration);validateNoorCorpus(evaluation);
 const trainingKeys=new Set(training.map(row=>noorPrototypeTextKey(row.text)));
 const calibrationKeys=new Set(calibration.map(row=>noorPrototypeTextKey(row.question)));
 if(calibration.some(row=>trainingKeys.has(noorPrototypeTextKey(row.question)))||
    evaluation.some(row=>calibrationKeys.has(noorPrototypeTextKey(row.question))||
       ['paraphrase','out-of-scope'].includes(row.family)&&trainingKeys.has(noorPrototypeTextKey(row.question))))
  throw Error('Prototype split overlaps');
}
