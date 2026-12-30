// Laboratory prototype, not loaded by the app. Local question understanding:
// a small linear classifier over hashed words and letter groups. It only picks
// a topic from a closed list, or abstains. It never writes an answer.
export const COACH_TOPICS=Object.freeze(['askPlan','askMethod','askSound','askTajwid','askProgress','askDifficulty','askWeek','askGlobal',
 'askMotivation','askScore','askPrivacy','askAbout','start','smalltalk','limitTajwid','limitRuling','oos']);
export const QUESTION_MAX=160;
const LIMITS=new Set(['limitTajwid','limitRuling','oos']);
const CORE=new Set(COACH_TOPICS.slice(0,8));

export function normalizeQuestion(value){
 return value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/ـ/g,'')
  .replace(/ı/g,'i').replace(/ß/g,'ss').replace(/œ/g,'oe').replace(/ة/g,'ه').replace(/ى/g,'ي')
  .replace(/[’‘'`-]/gu,' ').replace(/[^\p{L}\p{N}%]+/gu,' ').trim();
}
/** Short forms used to recognise known words despite inflection. */
export function wordKeys(word){
 const keys=[word.slice(0,6)];
 if(/\p{Script=Arabic}/u.test(word)){
  let w=word;const add=v=>{if(v.length>=3)keys.push(v.slice(0,6));};
  w=w.replace(/^[وف](?=.{3})/u,'');add(w);w=w.replace(/^(?:ال|لل|بال|كال|[بلكس](?=.{3}))/u,'');add(w);
  w=w.replace(/^ال/u,'');add(w);add(w.replace(/(?:تي|ها|هم|نا|ات|ين|ون|ي|ه|ك)$/u,''));
 }
 return keys;
}
/** Words that never occur in questions about recitation: another subject may be hiding there. */
export function unknownWords(known,value){
 return normalizeQuestion(value).split(' ').filter(w=>w.length>=3&&!/^\p{N}/u.test(w)&&!wordKeys(w).some(k=>known.has(k)));
}
// FNV-1a over UTF-16 code units; stable across engines.
function hash(text){
 let h=0x811c9dc5;
 for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,0x01000193);}
 return h>>>0;
}
/** Sorted unique bucket indexes and L2-normalised values. */
export function questionFeatures(value,buckets){
 const words=normalizeQuestion(value).split(' ').filter(Boolean).slice(0,60),found=new Map();
 const add=(key,weight)=>{const b=hash(key)%buckets;found.set(b,Math.max(found.get(b)||0,weight));};
 words.forEach((word,i)=>{
  add('w'+word,1);
  if(i)add('b'+words[i-1]+' '+word,.8);
  const padded=`<${word.slice(0,24)}>`;
  for(let n=3;n<=5;n++)for(let j=0;j+n<=padded.length;j++)add('c'+padded.slice(j,j+n),.45);
 });
 let norm=0;for(const v of found.values())norm+=v*v;
 norm=Math.sqrt(norm)||1;
 return {index:[...found.keys()],value:[...found.values()].map(v=>v/norm),words:words.length};
}
export function scoreFeatures(model,features){
 const T=model.topics.length,logits=Float64Array.from(model.bias);
 features.index.forEach((b,i)=>{const v=features.value[i]*model.scale;
  for(let t=0;t<T;t++)logits[t]+=v*model.weights[b*T+t];});
 const top=Math.max(...logits);let sum=0;
 for(let t=0;t<T;t++){logits[t]=Math.exp(logits[t]-top);sum+=logits[t];}
 return logits.map(v=>v/sum);
}
export function decodeModel(json){
 if(json?.version!==1||!Array.isArray(json.topics)||json.topics.join()!==COACH_TOPICS.join())throw Error('Invalid coach model');
 const raw=atob(json.weights),weights=new Int8Array(raw.length);
 for(let i=0;i<raw.length;i++)weights[i]=raw.charCodeAt(i);
 if(weights.length!==json.buckets*json.topics.length)throw Error('Invalid coach model size');
 return {...json,weights,known:new Set(json.known.split(' '))};
}
const rank=(model,text)=>{
 const features=questionFeatures(text,model.buckets),p=scoreFeatures(model,features);
 return {words:features.words,ranked:model.topics.map((topic,t)=>({topic,p:p[t]})).sort((a,b)=>b.p-a.p)};
};
/**
 * {kind:'topic',topic}      confident enough to answer
 * {kind:'choose',topics}    two or three plausible topics, the learner chooses
 * {kind:'unknown'}          abstain
 */
export function understand(model,value){
 if(typeof value!=='string'||value.length>QUESTION_MAX||!/\p{L}/u.test(value))return {kind:'unknown'};
 const {ranked}=rank(model,value),[first,second]=ranked,t=model.thresholds;
 // A compound request with one part clearly outside the coach is not half answered.
 const parts=value.split(/[.?!;:,،؛؟]+|\s(?:et|and|ve|und)\s|\sو(?=\p{L}{3})/u).filter(p=>normalizeQuestion(p).split(' ').length>=3);
 if(parts.length>1&&!LIMITS.has(first.topic))for(const part of parts){
  const [head]=rank(model,part).ranked;
  if(head.topic==='limitRuling'&&head.p>=t.part)return {kind:'topic',topic:'limitRuling',p:head.p};
  if(head.topic==='oos'&&head.p>=t.part)return {kind:'unknown'};
 }
 if(first.topic==='oos')return {kind:'unknown'};
 if(first.p>=t.answer&&first.p-second.p>=t.margin){
  // An unfamiliar word may change the subject ("my credit scores"): ask first.
  if(CORE.has(first.topic)&&unknownWords(model.known,value).length)return {kind:'choose',topics:[first.topic]};
  return {kind:'topic',topic:first.topic,p:first.p};
 }
 // Doubt that involves a limit is settled in favour of the limit, never advice.
 if(LIMITS.has(first.topic))return {kind:'topic',topic:first.topic,p:first.p};
 const oos=ranked.find(r=>r.topic==='oos').p;
 const plausible=ranked.filter(r=>r.p>=t.choose&&!LIMITS.has(r.topic)&&r.topic!=='smalltalk').slice(0,3);
 if(plausible.length&&oos<t.reject)return {kind:'choose',topics:plausible.map(r=>r.topic)};
 return {kind:'unknown'};
}
