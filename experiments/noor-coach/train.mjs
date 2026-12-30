// Reproducible training, no dependency, no network: node experiments/noor-coach/train.mjs [--write]
import {readFile,writeFile} from 'node:fs/promises';
import {COACH_TOPICS,questionFeatures,understand,normalizeQuestion,wordKeys} from './understand.mjs';
const T=COACH_TOPICS.length,TOPIC=new Map(COACH_TOPICS.map((t,i)=>[t,i]));
export const BUCKETS=16384;
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
function random(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export function parseLines(text){
 let topic,lang;const rows=[];
 for(const line of text.split('\n')){
  const head=line.match(/^## (\w+) (\w+)$/);
  if(head){[,topic,lang]=head;if(!TOPIC.has(topic))throw Error('Unknown topic '+topic);continue;}
  if(!line.trim()||line.startsWith('#'))continue;
  rows.push({topic,lang,text:line.trim()});
 }
 return rows;
}
export function expand(template,limit,rnd){
 const parts=template.split(/\[([^\]]*)\]/).map((s,i)=>i%2?s.split('|'):[s]);
 const total=parts.reduce((n,p)=>n*p.length,1),out=new Set();
 const at=n=>parts.map(p=>{const s=p[n%p.length];n=Math.floor(n/p.length);return s;}).join('').replace(/\s+/g,' ').trim();
 if(total<=limit)for(let i=0;i<total;i++)out.add(at(i));
 else for(let i=0;out.size<limit&&i<limit*20;i++)out.add(at(Math.floor(rnd()*total)));
 return [...out].filter(Boolean);
}
const POLITE={fr:['s’il te plaît','stp','dis-moi,','Noor,','peux-tu me dire'],en:['please','tell me,','Noor,','could you tell me'],
 tr:['lütfen','söyle','Noor,','söyler misin'],de:['bitte','sag mir,','Noor,','kannst du mir sagen'],ar:['من فضلك','أخبرني','يا نور،','هل يمكن أن تخبرني']};
const AND={fr:' et ',en:' and ',tr:' ve ',de:' und ',ar:' و'};
export async function loadTemplates(){
 const own=parseLines(await read('data/train.txt'));
 const lang=t=>/\p{Script=Arabic}/u.test(t)?'ar':'fr';
 const project=JSON.parse(await read('../../tests/fixtures/noor-intent-train.json')).map(r=>({topic:r.topic??'oos',lang:lang(r.text),text:r.text}));
 return [...own,...project];
}
const FOREIGN=Object.fromEntries((await read('data/foreign.txt')).split('\n').filter(l=>/^\w\w\|/.test(l)).map(l=>{const [k,...v]=l.split('|');return [k,v];}));
const COMMON=(await read('data/common.txt')).split('\n').filter(l=>!l.startsWith('#')).join(' ').split(/\s+/).filter(Boolean);
export function knownWords(templates){
 const known=new Set();
 for(const word of COMMON)known.add(normalizeQuestion(word).slice(0,6));
 for(const row of templates)if(!['oos','limitRuling'].includes(row.topic))
  for(const word of normalizeQuestion(row.text.replace(/[[\]|]/g,' ')).split(' '))for(const key of wordKeys(word))known.add(key);
 return known;
}
/** fold/folds keep some foreign endings unseen while thresholds are chosen. */
export function withForeign(core,rnd,count,keep){
 const out=[];
 for(let i=0;i<count;i++){const a=core[Math.floor(rnd()*core.length)],list=FOREIGN[a.lang].filter((_,j)=>keep(j));
  out.push({topic:'oos',lang:a.lang,text:a.text.replace(/[?؟.!]+$/,'')+' '+list[Math.floor(rnd()*list.length)],weight:.1});}
 return out;
}
export function buildExamples(templates,seed=7,keep=()=>true){
 const rnd=random(seed),rows=[],pick=a=>a[Math.floor(rnd()*a.length)];
 for(const row of templates){
  const texts=expand(row.text,30,rnd),weight=Math.sqrt(texts.length)/texts.length;
  for(const text of texts){
   rows.push({...row,text,weight});
   if(rnd()<.25){const m=pick(POLITE[row.lang]);rows.push({...row,text:rnd()<.5?m+' '+text:text+' '+m,weight:weight*.5});}
   if(rnd()<.35&&text.length>8){const i=1+Math.floor(rnd()*(text.length-2));rows.push({...row,text:text.slice(0,i)+text.slice(i+1),weight:weight*.5});}
  }
 }
 const core=rows.filter(r=>!['oos','limitRuling','limitTajwid','smalltalk','start','askAbout','askPrivacy','askMotivation'].includes(r.topic)),off=rows.filter(r=>r.topic==='oos');
 for(let i=0;i<1200;i++){const a=pick(core),b=pick(off.filter(r=>r.lang===a.lang));
  rows.push({topic:'oos',lang:a.lang,text:rnd()<.5?a.text+(rnd()<.5?',':'')+AND[a.lang]+b.text:b.text+AND[a.lang]+a.text,weight:.08});}
 rows.push(...withForeign(core,rnd,3000,keep));
 return rows;
}
export function fit(rows,{buckets=BUCKETS,epochs=14,rate=6,decay=2e-6,seed=3}={}){
 const rnd=random(seed),W=new Float32Array(buckets*T),G=new Float32Array(buckets*T).fill(1e-2),bias=new Float64Array(T);
 const count=new Float64Array(T);for(const r of rows)count[TOPIC.get(r.topic)]+=r.weight;
 const mean=count.reduce((a,b)=>a+b,0)/T;
 const data=rows.map(r=>({f:questionFeatures(r.text,buckets),y:TOPIC.get(r.topic),w:r.weight*Math.sqrt(mean/count[TOPIC.get(r.topic)])}));
 const p=new Float64Array(T);
 for(let e=0;e<epochs;e++){
  for(let i=data.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[data[i],data[j]]=[data[j],data[i]];}
  for(const {f,y,w} of data){
   p.set(bias);f.index.forEach((b,i)=>{for(let t=0;t<T;t++)p[t]+=f.value[i]*W[b*T+t];});
   const top=Math.max(...p);let s=0;for(let t=0;t<T;t++){p[t]=Math.exp(p[t]-top);s+=p[t];}
   for(let t=0;t<T;t++){
    const g=(p[t]/s-(t===y?.96:.04/(T-1)))*w;bias[t]-=.02*g;
    f.index.forEach((b,i)=>{const k=b*T+t,d=g*f.value[i]+decay*W[k];G[k]+=d*d;W[k]-=rate*.08*d/Math.sqrt(G[k]);});
   }
  }
 }
 let max=0;for(const v of W)max=Math.max(max,Math.abs(v));
 const scale=max/127,weights=new Int8Array(W.length);W.forEach((v,i)=>{weights[i]=Math.round(v/scale);});
 return {version:1,topics:[...COACH_TOPICS],buckets,scale,bias:[...bias].map(v=>+v.toFixed(5)),weights,thresholds:null};
}
// Thresholds come from held-out templates and the project's calibration file only.
const LIMIT=new Set(['limitTajwid','limitRuling','oos']);
export function chooseThresholds(folds){
 let best=null;
 for(const answer of [.35,.45,.55,.65,.75,.85])for(const margin of [.05,.2])for(const part of [.5,.65,.8]){
  const thresholds={answer,margin,part,choose:.15,reject:.35};let good=0,wrong=0,accept=0,ins=0,outs=0;
  for(const {model,rows} of folds){const m={...model,thresholds};for(const r of rows){
   const u=understand(m,r.text),got=u.kind==='topic'?u.topic:null,off=LIMIT.has(r.topic);
   if(off){outs++;if(got&&!LIMIT.has(got)&&got!=='smalltalk')accept++;}else{ins++;if(got===r.topic)good++;else if(got)wrong++;}
  }}
  const score=good/ins-4*wrong/ins-4*accept/outs;
  if(!best||score>best.score)best={score,thresholds,recall:good/ins,wrong:wrong/ins,accept:accept/outs};
 }
 return best;
}
export async function train(log=()=>{}){
 const templates=await loadTemplates(),rnd=random(11);
 const fold=templates.map(()=>Math.floor(rnd()*4)),folds=[];
 for(let k=0;k<4;k++){
  const seen=templates.filter((_,i)=>fold[i]!==k),model=fit(buildExamples(seen,k+1,j=>j%4!==k),{epochs:8});
  model.known=knownWords(seen);
  const rows=templates.filter((_,i)=>fold[i]===k).flatMap(r=>expand(r.text,3,rnd).map(text=>({...r,text})));
  folds.push({model,rows:[...rows,...withForeign(rows.filter(r=>/^ask(Plan|Method|Sound|Tajwid|Progress|Difficulty|Week|Global)$/.test(r.topic)),rnd,150,j=>j%4===k)]});
 }
 const model=fit(buildExamples(templates));model.known=knownWords(templates);
 const calibration=JSON.parse(await read('../../tests/fixtures/noor-intent-calibration.json')).map(r=>({topic:r.expected??'oos',text:r.question}));
 folds.push({model,rows:[...calibration,...calibration]});
 const chosen=chooseThresholds(folds);log(chosen);
 model.thresholds=chosen.thresholds;
 return {model,chosen,examples:buildExamples(templates).length};
}
export const encodeModel=m=>JSON.stringify({...m,known:[...m.known].sort().join(' '),weights:Buffer.from(m.weights.buffer).toString('base64')});
if(process.argv[1]?.endsWith('noor-coach/train.mjs')){
 const {model,chosen,examples}=await train(),json=encodeModel(model);
 console.log(JSON.stringify({examples,bytes:json.length,chosen}));
 if(process.argv.includes('--write'))await writeFile(new URL('model.json',import.meta.url),json+'\n');
}
