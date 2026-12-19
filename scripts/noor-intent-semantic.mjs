// Laboratory only: evaluate externally computed multilingual embeddings.
// No model loading, network, generated answers, or production routing.
import {createHash} from 'node:crypto';
import {NOOR_QUESTION_TOPICS} from '../recitation-core.mjs';
import {assertNoorPrototypeSplit} from './noor-intent-prototype.mjs';
import {evaluateNoorIntents,noorRulePredictions} from './noor-intent-benchmark.mjs';

const TOPICS=[null,...NOOR_QUESTION_TOPICS];
const SCORE_GRID=[.30,.35,.40,.45,.50,.55,.60,.65,.70,.75,.80,.85,.90,.95];
const MARGIN_GRID=[.05,.10,.15,.20,.25,.30,.35];
const keys=(value,expected)=>value&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).length===expected.length&&expected.every(key=>Object.hasOwn(value,key));
const sha256=value=>createHash('sha256').update(value).digest('hex');
const digestOk=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const idOk=value=>typeof value==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,127}$/.test(value);

// The exported packet contains no topics, families, scores, or split names.
// The digest binds the vectors to the exact ordered input snapshot.
function prepare(training,calibration,evaluation){
 assertNoorPrototypeSplit(training,calibration,evaluation);
 const items=[],entries=[];
 const register=(text,topic,split,caseId)=>{
  const id='x'+String(items.length+1).padStart(5,'0');
  items.push({id,text});entries.push({id,topic,split,caseId});
 };
 for(const row of training)register(row.text,row.topic,'training',null);
 for(const row of calibration)register(row.question,row.expected,'calibration',row.id);
 for(const row of evaluation)register(row.question,row.expected,'evaluation',row.id);
 const payload={version:1,items};
 return {packet:{...payload,inputSha256:sha256(JSON.stringify(payload))},entries};
}
export function noorSemanticInputs(training,calibration,evaluation){
 return prepare(training,calibration,evaluation).packet;
}

// A manifest hash/revision here is a declaration by the external encoder,
// not evidence that the underlying artifact was independently audited.
function validateModel(model){
 if(!keys(model,['id','revision','artifactSha256','encoder','dimension'])||
    !idOk(model.id)||!idOk(model.encoder)||
    typeof model.revision!=='string'||!/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(model.revision)||
    !digestOk(model.artifactSha256)||!Number.isInteger(model.dimension)||
    model.dimension<2||model.dimension>2048)throw Error('Invalid embedding model manifest');
}
function unitVector(vector,dimension){
 if(!Array.isArray(vector)||vector.length!==dimension||
    !vector.every(value=>typeof value==='number'&&Number.isFinite(value)))
  throw Error('Invalid embedding vector');
 // Scale first: avoid overflow and underflow even for finite extremes.
 const scale=Math.max(...vector.map(Math.abs));
 if(!scale)throw Error('Zero embedding vector');
 const scaled=vector.map(value=>value/scale);
 const norm=Math.hypot(...scaled);
 return scaled.map(value=>value/norm);
}
function importVectors(packet,bundle){
 if(!keys(bundle,['version','inputSha256','model','vectors'])||bundle.version!==1||
    bundle.inputSha256!==packet.inputSha256||!Array.isArray(bundle.vectors)||
    bundle.vectors.length!==packet.items.length)throw Error('Embedding bundle does not match input snapshot');
 validateModel(bundle.model);
 const expected=new Set(packet.items.map(item=>item.id)),vectors=new Map();
 for(const row of bundle.vectors){
  if(!keys(row,['id','vector'])||!expected.has(row.id)||vectors.has(row.id))
   throw Error('Invalid embedding ID');
  vectors.set(row.id,unitVector(row.vector,bundle.model.dimension));
 }
 return vectors;
}
const cosine=(a,b)=>Math.max(-1,Math.min(1,a.reduce((sum,value,i)=>sum+value*b[i],0)));
function ranksFor(entries,vectors,split){
 const training=entries.filter(entry=>entry.split==='training');
 const ranks=new Map();
 for(const entry of entries.filter(entry=>entry.split===split)){
  const scores=new Map(TOPICS.map(topic=>[topic,-Infinity]));
  const query=vectors.get(entry.id);
  for(const sample of training){
   const score=cosine(query,vectors.get(sample.id));
   scores.set(sample.topic,Math.max(score,scores.get(sample.topic)));
  }
  const ranked=[...scores].sort((a,b)=>b[1]-a[1]);
  // Negative examples are a competing class, not a routable topic.
  const [winner,runnerUp]=ranked;
  ranks.set(entry.caseId,winner[0]===null||winner[1]-runnerUp[1]<=1e-12?null:
   {topic:winner[0],score:winner[1],margin:winner[1]-runnerUp[1]});
 }
 return ranks;
}
function predict(baseline,ranks,threshold){
 return baseline.map(row=>{
  if(row.topic!==null||!threshold)return {...row};
  const rank=ranks.get(row.id);
  return {id:row.id,topic:rank&&rank.score>=threshold.score&&rank.margin>=threshold.margin?rank.topic:null};
 });
}
const wins=(report,baseline)=>report.wrongTopic===0&&report.falseAccept===0&&report.correctTopic>baseline.correctTopic;
function calibrate(cases,baselinePred,ranks,baseline){
 let best=null,correct=baseline.correctTopic;
 for(const score of SCORE_GRID)for(const margin of MARGIN_GRID){
  const threshold={score,margin};
  const report=evaluateNoorIntents(cases,predict(baselinePred,ranks,threshold));
  if(!wins(report,baseline))continue;
  if(report.correctTopic>correct||report.correctTopic===correct&&best&&
     (score>best.score||score===best.score&&margin>best.margin)){
   best=threshold;correct=report.correctTopic;
  }
 }
 return best;
}
export function evaluateNoorSemantic(training,calibration,evaluation,bundle){
 const {packet,entries}=prepare(training,calibration,evaluation);
 const vectors=importVectors(packet,bundle);
 const devPred=noorRulePredictions(calibration),evalPred=noorRulePredictions(evaluation);
 const developmentBaseline=evaluateNoorIntents(calibration,devPred);
 const baseline=evaluateNoorIntents(evaluation,evalPred);
 const devRanks=ranksFor(entries,vectors,'calibration');
 // Holdout scores cannot affect threshold selection.
 const threshold=calibrate(calibration,devPred,devRanks,developmentBaseline);
 const developmentSemantic=evaluateNoorIntents(calibration,predict(devPred,devRanks,threshold));
 const semantic=evaluateNoorIntents(evaluation,predict(evalPred,ranksFor(entries,vectors,'evaluation'),threshold));
 return {version:1,experimental:true,model:{...bundle.model},inputSha256:packet.inputSha256,
  training:training.length,calibration:calibration.length,evaluation:evaluation.length,threshold,
  developmentBaseline,developmentSemantic,baseline,semantic,
  eligibleOnCorpus:!!threshold&&wins(developmentSemantic,developmentBaseline)&&wins(semantic,baseline),
  activationAllowed:false};
}
