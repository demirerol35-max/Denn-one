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


// Paired study: every engine must evaluate exactly the same frozen recordings.
// Developer-only, no audio, transcript, identity, network or app telemetry.
export function evaluatePairedStudy(study,{earlyMs=300,lateMs=2000}={}){
 const fail=()=>{throw new TypeError('invalid paired benchmark study');};
 const safeId=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(s);
 const conditions=['quiet','background_noise','other'];
 // One declared post-audio window for every recording and engine. This
 // permits delayed delivery/drain without inflating recorded speech hours.
 const postAudioMs=study?.postAudioMs===undefined?0:study.postAudioMs;
 if(!Number.isInteger(postAudioMs)||postAudioMs<0||postAudioMs>5000)fail();
 if(study?.version!==1||!['synthetic','annotated_audio'].includes(study.source)||
    !Array.isArray(study.recordings)||!study.recordings.length||study.recordings.length>1000||
    !Array.isArray(study.engines)||!study.engines.length||study.engines.length>10||
    !safeId(study.corpusId))fail();
 const recordings=new Map(),engineIds=new Set();
 const bounded=(events,durationMs)=>Array.isArray(events)&&events.length<=1000&&events.every(e=>e&&Number.isFinite(e.timeMs)&&e.timeMs>=0&&e.timeMs<=durationMs);
 for(const r of study.recordings){
  if(!r||!safeId(r.id)||recordings.has(r.id)||!['hafs','warsh'].includes(r.edition)||
     !conditions.includes(r.condition)||!Number.isFinite(r.durationMs)||r.durationMs<=0||r.durationMs>3600000||
     !bounded(r.expected,r.durationMs))fail();
  // Reuse the original coordinate/class validation even before pairing.
  evaluateRecitation([{id:r.id,edition:r.edition,expected:r.expected,detected:[]}],{earlyMs,lateMs});
  recordings.set(r.id,r);
 }
 const ratio=(n,d)=>d?n/d:null;
 function aggregate(rows){
  const cases=rows.map(({r,detected})=>({id:r.id,edition:r.edition,expected:r.expected,detected}));
  const scores=evaluateRecitation(cases,{earlyMs,lateMs});
  const durationMs=rows.reduce((n,x)=>n+x.r.durationMs,0);
  let sessionsWithFalseAlerts=0,cleanSessions=0,cleanWithFalseAlerts=0,cleanDurationMs=0,cleanFalseAlerts=0;
  for(const [i,c] of cases.entries()){
   const result=evaluateRecitation([c],{earlyMs,lateMs});
   if(result.fp>0)sessionsWithFalseAlerts++;
   if(!c.expected.length){
    cleanSessions++;cleanDurationMs+=rows[i].r.durationMs;cleanFalseAlerts+=result.fp;
    if(result.fp>0)cleanWithFalseAlerts++;
   }
  }
  return {...scores,durationMs,sessionsWithFalseAlerts,
   falseAlertSessionRate:ratio(sessionsWithFalseAlerts,rows.length),
   falseAlertsPerHour:ratio(scores.fp*3600000,durationMs),
   cleanSessions,cleanDurationMs,cleanWithFalseAlerts,cleanFalseAlerts,
   cleanFalseAlertSessionRate:ratio(cleanWithFalseAlerts,cleanSessions),
   cleanFalseAlertsPerHour:ratio(cleanFalseAlerts*3600000,cleanDurationMs)};
 }
 const reports=[];
 for(const engine of study.engines){
  if(!engine||!safeId(engine.id)||engineIds.has(engine.id)||!Array.isArray(engine.results)||engine.results.length!==recordings.size)fail();
  engineIds.add(engine.id);
  const seen=new Set(),rows=[];
  for(const result of engine.results){
   const r=recordings.get(result?.recordingId);
   if(!r||seen.has(r.id)||!bounded(result.detected,r.durationMs+postAudioMs))fail();
   seen.add(r.id);rows.push({r,detected:result.detected});
  }
  const byCondition={},byEdition={};
  for(const condition of conditions){
   const subset=rows.filter(x=>x.r.condition===condition);
   if(subset.length)byCondition[condition]=aggregate(subset);
  }
  for(const edition of ['hafs','warsh']){
   const subset=rows.filter(x=>x.r.edition===edition);
   if(subset.length)byEdition[edition]=aggregate(subset);
  }
  reports.push({id:engine.id,overall:aggregate(rows),byCondition,byEdition});
 }
 return {version:1,corpusId:study.corpusId,source:study.source,
  acousticAccuracyVerified:false,recordings:recordings.size,postAudioMs,matchingWindowMs:{early:earlyMs,late:lateMs},
  reports};
}
