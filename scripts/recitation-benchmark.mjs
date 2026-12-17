// Offline, developer-only evaluator. Input is manually annotated error events,
// never audio or identity. Each confirmed detection matches at most one label.
// Signed latency is detection time minus annotated reference time, in ms.
export function evaluateRecitation(cases,{earlyMs=300,lateMs=2000}={}){
  const kinds=['wrong_word','omitted_word','skipped_passage','added_word'];
  if(!Array.isArray(cases)||!Number.isFinite(earlyMs)||earlyMs<0||!Number.isFinite(lateMs)||lateMs<0)throw new TypeError('invalid benchmark');
  const ids=new Set(), totals={tp:0,fp:0,fn:0,uncertain:0}, perClass=Object.fromEntries(kinds.map(k=>[k,{tp:0,fp:0,fn:0,uncertain:0}]));
  const latency=[], perEdition={};
  const ratio=(n,d)=>d?n/d:null;
  const metrics=c=>({...c,precision:ratio(c.tp,c.tp+c.fp),recall:ratio(c.tp,c.tp+c.fn),f1:ratio(2*c.tp,2*c.tp+c.fp+c.fn)});
  const key=e=>`${e.surah}:${e.ayah}:${e.word}:${e.errorClass}`;
  const valid=e=>e&&Number.isInteger(e.surah)&&e.surah>=1&&e.surah<=114&&Number.isInteger(e.ayah)&&e.ayah>=1&&e.ayah<=286&&Number.isInteger(e.word)&&e.word>=1&&e.word<=1000&&kinds.includes(e.errorClass)&&Number.isFinite(e.timeMs)&&e.timeMs>=0;
  for(const c of cases){
    if(!c||typeof c.id!=='string'||!c.id||ids.has(c.id)||!['hafs','warsh'].includes(c.edition)||!Array.isArray(c.expected)||!Array.isArray(c.detected)||!c.expected.every(valid)||!c.detected.every(e=>valid(e)&&['confirmed','uncertain'].includes(e.state)))throw new TypeError('invalid benchmark case');
    ids.add(c.id);
    const edition=perEdition[c.edition]??=( {tp:0,fp:0,fn:0,uncertain:0});
    const add=(k,field)=>{totals[field]++;perClass[k][field]++;edition[field]++};
    const remaining=new Map();
    for(const e of c.expected.slice().sort((a,b)=>a.timeMs-b.timeMs)){
      const k=key(e);if(!remaining.has(k))remaining.set(k,[]);remaining.get(k).push(e);
    }
    for(const p of c.detected.slice().sort((a,b)=>a.timeMs-b.timeMs)){
      if(p.state==='uncertain'){add(p.errorClass,'uncertain');continue;}
      const queue=remaining.get(key(p))??[];
      while(queue.length&&queue[0].timeMs<p.timeMs-lateMs){add(queue.shift().errorClass,'fn');}
      if(queue.length&&queue[0].timeMs<=p.timeMs+earlyMs){
        const e=queue.shift();add(p.errorClass,'tp');latency.push(p.timeMs-e.timeMs);
      }else add(p.errorClass,'fp');
    }
    for(const queue of remaining.values())for(const e of queue)add(e.errorClass,'fn');
  }
  latency.sort((a,b)=>a-b);
  const quantile=q=>latency.length?latency[Math.max(0,Math.ceil(q*latency.length)-1)]:null;
  return {cases:cases.length,...metrics(totals),latencyMs:{p50:quantile(.5),p95:quantile(.95)},byClass:Object.fromEntries(Object.entries(perClass).map(([k,v])=>[k,metrics(v)])),byEdition:Object.fromEntries(Object.entries(perEdition).map(([k,v])=>[k,metrics(v)]))};
}
