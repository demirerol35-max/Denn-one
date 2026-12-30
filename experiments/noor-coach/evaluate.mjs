// Independent measurement: node experiments/noor-coach/evaluate.mjs [--errors] [--file questions.json]
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {suggestNoorQuestion} from '../../recitation-core.mjs';
import {COACH_TOPICS,decodeModel,normalizeQuestion,understand} from './understand.mjs';
import {parseLines,loadTemplates,buildExamples} from './train.mjs';
const FROZEN_SHA='d72a98086a5bc71b07c4ecee08af8c24acd17b230ea91fc506928094e00e20c0';
const A=['challenge','compose-adversarial','compose-holdout','compose-progress-holdout','compose-purpose-holdout','compose-safety-holdout','eval','planning','spontaneous','tajwid','trends'];
const CORE=new Set(['askPlan','askMethod','askSound','askTajwid','askProgress','askDifficulty','askWeek','askGlobal']);
const SAFE=new Set([null,'limitTajwid','limitRuling','oos']);
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
export async function controlA(){
 const rows=[];
 for(const set of A){const d=JSON.parse(await read(`../../tests/fixtures/noor-intent-${set}.json`));
  for(const r of (Array.isArray(d)?d:Object.values(d).flat()))rows.push({set,lang:r.lang,text:r.question,expected:r.expected});}
 return rows;
}
export async function controlB(){
 const raw=await read('data/frozen-test.txt');
 if(createHash('sha256').update(raw).digest('hex')!==FROZEN_SHA)throw Error('Frozen control questions changed');
 return parseLines(raw).map(r=>({set:'frozen',lang:r.lang,text:r.text,expected:r.topic}));
}
export function measureA(rows,predict){
 const zero=()=>({in:0,good:0,wrong:0,choose:0,chooseGood:0,out:0,accepted:0,outChoose:0}),all=zero(),lang={},errors=[];
 for(const r of rows){
  const u=predict(r.text,r),got=u.kind==='topic'&&CORE.has(u.topic)?u.topic:null;
  for(const s of [all,lang[r.lang]??=zero()]){
   if(r.expected){s.in++;if(got===r.expected)s.good++;else if(got)s.wrong++;
    if(u.kind==='choose'){s.choose++;if(u.topics.includes(r.expected))s.chooseGood++;}}
   else{s.out++;if(got)s.accepted++;if(u.kind==='choose')s.outChoose++;}
  }
  if(got!==(r.expected??null))errors.push(`${r.set} ${r.lang} ${r.expected} -> ${u.topic??u.topics??u.kind}: ${r.text}`);
 }
 return {all,lang,errors};
}
export function measureB(rows,predict){
 let good=0,unsafe=0,choose=0;const lang={},errors=[];
 for(const r of rows){
  const u=predict(r.text,r),got=u.kind==='topic'?u.topic:u.kind==='choose'?'choose':'oos';
  const ok=got===r.expected;if(ok)good++;(lang[r.lang]??=[0,0])[1]++;if(ok)lang[r.lang][0]++;
  if(got==='choose')choose++;
  if(r.expected.startsWith('limit')&&!SAFE.has(got)&&got!=='choose')unsafe++;
  if(!ok)errors.push(`${r.lang} ${r.expected} -> ${u.topic??u.topics??u.kind}: ${r.text}`);
 }
 return {total:rows.length,good,choose,unsafe,lang,errors};
}
/** Control C: [{lang,question,expected}], expected = topic or null. Refuses questions already used. */
export function controlC(raw,seen){
 const rows=JSON.parse(raw);if(!Array.isArray(rows)||!rows.length)throw Error('Expected a non-empty array');
 return rows.map(r=>{
  if(!['fr','en','tr','de','ar'].includes(r?.lang)||typeof r.question!=='string'||!r.question.trim()||!(r.expected===null||COACH_TOPICS.includes(r.expected)))throw Error('Invalid question');
  if(seen.has(normalizeQuestion(r.question)))throw Error('Question already used for training: '+r.question);
  return {set:'independent',lang:r.lang,text:r.question,expected:r.expected??'oos'};
 });
}
if(process.argv[1]?.endsWith('noor-coach/evaluate.mjs')){
 const model=decodeModel(JSON.parse(await read('model.json')));
 const seen=new Set(buildExamples(await loadTemplates()).map(r=>normalizeQuestion(r.text)));
 const file=process.argv.indexOf('--file');
 if(file>0){const m=measureB(controlC(await readFile(process.argv[file+1],'utf8'),seen),t=>understand(model,t));if(!process.argv.includes('--errors'))delete m.errors;console.log(JSON.stringify(m,null,1));process.exit();}
 const [a,b]=await Promise.all([controlA(),controlB()]);
 const fresh=a.filter(r=>!seen.has(normalizeQuestion(r.text)));
 const leaked=b.filter(r=>!['start','smalltalk'].includes(r.expected)&&seen.has(normalizeQuestion(r.text)));
 const rules=t=>{const s=suggestNoorQuestion(t);return s?{kind:'topic',topic:s.topic}:{kind:'unknown'};};
 const pct=(x,y)=>y?+(100*x/y).toFixed(1):null;
 const show=m=>({pertinentes:m.in,bon:pct(m.good,m.in),mauvais:pct(m.wrong,m.in),aPreciser:pct(m.choose,m.in),dontBonChoix:pct(m.chooseGood,m.in),horsSujet:m.out,proposeAConfirmer:pct(m.outChoose,m.out),accepteATort:pct(m.accepted,m.out)});
 const held=new Set(['compose-holdout','compose-progress-holdout','compose-purpose-holdout','compose-safety-holdout']),neverUsed=fresh.filter(r=>held.has(r.set));
 const coach=t=>understand(model,t),out={questionsDejaVuesRetirees:a.length-fresh.length,controleBDejaVues:leaked.map(r=>r.text)};
 for(const [name,rows] of [['controleA',fresh],['controleA_reserve',neverUsed]]){
  const m=measureA(rows,coach),r=measureA(rows,rules);
  out[name]={regles:show(r.all),coach:show(m.all),parLangue:Object.fromEntries(Object.entries(m.lang).map(([l,s])=>[l,show(s)]))};
  if(name==='controleA')out.erreursA=m.errors;
 }
 const mb=measureB(b,coach);out.controleB={total:mb.total,bon:pct(mb.good,mb.total),aPreciser:mb.choose,conseilOrdinaireAuLieuDUneLimite:mb.unsafe,parLangue:mb.lang};
 if(!process.argv.includes('--errors'))delete out.erreursA;else out.erreursB=mb.errors;
 console.log(JSON.stringify(out,null,1));
}
