// Isolated Hafs reading experiment. No changes to the production engine, exams or history.
import {normalizeQuranSearch} from './quran-search.mjs';
import {RecitationAttempt} from './recitation-core.mjs';
const key=(s,a)=>`${s}:${a}`;
const posKey=p=>`${p.surah}:${p.ayah}:${p.word}`;
const searchText=s=>normalizeQuranSearch(s).replace(/ٱ/g,'ا').replace(/[\u06d6-\u06ed]/gu,'').replace(/\s+/gu,' ').trim();
const nameKey=s=>searchText(s).replace(/[^\p{L}\p{N}]/gu,'').replace(/(.)\1+/gu,'$1').replace(/^al(?=.)/,'');
const exactInt=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
export const MAX_SESSION_RUNS=40;

export class HafsPageIndex {
  constructor(metadata,reference) {
    if(metadata?.sourceBlob!=='ef53c5df61d52b565e5a952316209971e67bb191'||reference?.version!=='ref-v3'||reference.profile?.rewaya!=='hafs'||metadata.surahs?.length!==114||metadata.pages?.length!==604||metadata.juz?.length!==30||reference.ayahs?.length!==6236)throw Error('Invalid Hafs sources');
    this.surahs=metadata.surahs.map((s,i)=>{
      if(!Array.isArray(s)||s[0]!==i+1||!exactInt(s[1],1,286)||typeof s[2]!=='string'||typeof s[3]!=='string')throw Error('Invalid surah');
      return {id:s[0],count:s[1],arabic:s[2],name:s[3]};
    });
    this.ayahs=[];this.byAyah=new Map();this.byPage=Array.from({length:604},()=>[]);
    let n=0;
    for(const s of this.surahs)for(let a=1;a<=s.count;a++){
      const r=reference.ayahs[n];
      if(r?.s!==s.id||r.a!==a||!Array.isArray(r.w)||!r.w.length||r.w.some(w=>typeof w!=='string'||!w.trim()))throw Error('Invalid reference order');
      const item={surah:s.id,ayah:a,words:Object.freeze([...r.w]),ordinal:n++,text:searchText(r.w.join(' '))};
      this.ayahs.push(item);this.byAyah.set(key(s.id,a),item);
    }
    if(n!==6236)throw Error('Invalid verse count');
    const starts=(entries,label)=>entries.map((coords,i)=>{
      const item=Array.isArray(coords)&&this.byAyah.get(key(...coords));
      if(!item||(!i&&item.ordinal!==0)||(i&&item.ordinal<=this.byAyah.get(key(...entries[i-1])).ordinal))throw Error(`Invalid ${label} starts`);
      return item.ordinal;
    });
    const pages=starts(metadata.pages,'page');this.juzStarts=starts(metadata.juz,'juz');
    let page=0;
    for(const item of this.ayahs){while(page+1<pages.length&&item.ordinal>=pages[page+1])page++;item.page=page+1;Object.freeze(item);this.byPage[page].push(item);}
    this.byPage.forEach(Object.freeze);Object.freeze(this.byPage);
    this.counts=this.surahs.map(s=>Array.from({length:s.count},(_,i)=>this.verse(s.id,i+1).words.length));
  }
  verse(s,a){return this.byAyah.get(key(s,a));}
  page(n){return exactInt(n,1,604)?this.byPage[n-1]:null;}
  location(raw){const p=raw&&typeof raw.word==='object'?raw.word:raw;if(!p||!exactInt(p.surah,1,114)||!exactInt(p.ayah,1,286))return null;const item=this.verse(p.surah,p.ayah);return item&&exactInt(p.word,1,item.words.length)?{surah:p.surah,ayah:p.ayah,word:p.word}:null;}
  search(raw,limit=20){
    const query=searchText(raw);if(!query||query.length>160)return [];
    const max=exactInt(limit,1,50)?limit:20;
    const result=(v,label)=>v?{surah:v.surah,ayah:v.ayah,page:v.page,label:label||`${this.surahs[v.surah-1].name} · ${v.surah}:${v.ayah}`,words:v.words}:null;
    const direct=query.match(/^(\d{1,3})\s*[:.]\s*(\d{1,3})$/u);if(direct){const v=result(this.verse(+direct[1],+direct[2]));return v?[v]:[];}
    const page=query.match(/^(?:p|page|seite|sayfa|صفحة)\s*(\d{1,3})$/u);if(page){const v=result(this.page(+page[1])?.[0]);return v?[v]:[];}
    const juz=query.match(/^(?:juz|juz'|cuz|cüz|dschuz|جزء)\s*(\d{1,2})$/u);if(juz){const v=result(this.ayahs[this.juzStarts[+juz[1]-1]]);return v?[v]:[];}
    if(/^\d{1,3}$/.test(query)){const v=result(this.verse(+query,1));return v?[v]:[];}
    if(['ayatal kursi','ayatul kursi','ayat al kursi','ayatul kursiy','ayetel kursi','آية الكرسي','اية الكرسي'].map(nameKey).includes(nameKey(query)))return [result(this.verse(2,255))];
    const nk=nameKey(query),names=this.surahs.filter(s=>nk&&[s.arabic,s.name].some(n=>nameKey(n)===nk||nameKey(n).startsWith(nk)));
    if(names.length)return names.slice(0,max).map(s=>result(this.verse(s.id,1),`${s.name} · ${s.arabic} · ${s.id}`));
    const out=[];for(const v of this.ayahs){if(v.text.includes(query)){out.push(result(v));if(out.length>=max)break;}}return out;
  }
}

// One subscription, no restart on navigation. Scoring stays in the existing
// passage mode; free reading never invents a whole-Quran accuracy percentage.
export class LiveMushaf {
  constructor(index){this.index=index;this.reset();}
  reset(){this.page=1;this.follow=true;this.position=null;this.state='idle';this.lastTime=-Infinity;this.attempts=new Map();this.errorOwners=new Map();this.detectedRuns=[];this.reportOmitted=false;this.lastRunSurah=null;}
  browse(page){if(!this.index.page(page))return false;this.follow=false;this.page=page;return true;}
  turn(direction){if(!['next','previous'].includes(direction))return false;const page=Math.max(1,Math.min(604,this.page+(direction==='next'?1:-1)));return page!==this.page&&this.browse(page);}
  resumeFollow(){this.follow=true;if(this.position)this.page=this.index.verse(this.position.surah,this.position.ayah).page;}
  attempt(s){if(!this.attempts.has(s))this.attempts.set(s,new RecitationAttempt({surah:s,counts:this.index.counts[s-1],mode:'reading',traceEnabled:false}));return this.attempts.get(s);}
  accept(e){
    if(!e||!Number.isFinite(e.timeMs)||e.timeMs<0)return false;
    if(e.referenceVersion!==undefined&&e.referenceVersion!=='ref-v3')return false;
    if(e.type==='position'){
      if(!['locked','lost','ambiguous','acquiring'].includes(e.state)||e.timeMs<this.lastTime)return false;
      this.lastTime=e.timeMs;
      if(e.state!=='locked'||e.hold||e.spanHold){this.state='searching';this.position=null;return true;}
      if(e.observed?.length!==1)return false;
      const p=this.index.location(e.observed[0].word),confidence=e.observed[0].confidence;
      if(!p||!Number.isFinite(confidence)||confidence<=0||confidence>1)return false;
      // A withdrawal may refer to a different surah during reacquisition.
      if(Array.isArray(e.withdrawn))for(const raw of e.withdrawn.slice(0,1000)){
        const loc=this.index.location(raw),attempt=loc&&this.attempts.get(loc.surah);
        if(attempt)attempt.position({...e,observed:[],withdrawn:[raw]});
      }
      if(!this.attempt(p.surah).position({...e,withdrawn:[]}))return false;
      this.position=p;this.state='locked';if(this.follow)this.page=this.index.verse(p.surah,p.ayah).page;
      // Record only accepted chapter transitions, not audio, raw SDK events,
      // confidence, timestamps, searches, or guesses during acquisition.
      if(p.surah!==this.lastRunSurah){
        this.lastRunSurah=p.surah;
        if(this.detectedRuns.length<MAX_SESSION_RUNS)this.detectedRuns.push({surah:p.surah,first:p.ayah,last:p.ayah});
        else this.reportOmitted=true;
      }else if(!this.reportOmitted)this.detectedRuns.at(-1).last=p.ayah;
      return true;
    }
    if(e.type!=='checker')return false;
    const loc=this.index.location(e.location);if(!loc||!this.attempts.has(loc.surah)||typeof e.id!=='string'||!e.id||e.id.length>160)return false;
    const owner=posKey(loc)+':'+e.errorClass,previous=this.errorOwners.get(e.id);
    if(previous&&previous!==owner)return false;
    if(!previous&&this.errorOwners.size>=10000)return false;
    this.errorOwners.set(e.id,owner);
    return this.attempts.get(loc.surah).checker(e);
  }
  wordState(s,a,w){
    const attempt=this.attempts.get(s),loc={surah:s,ayah:a,word:w};
    if(attempt&&[...attempt.errors.values()].some(e=>e.state==='confirmed'&&posKey(e.location)===posKey(loc)&&['wrong_word','omitted_word'].includes(e.errorClass)))return 'review';
    if(this.position&&posKey(this.position)===posKey(loc))return 'current';
    return attempt?.recognized.has(`${a}:${w}`)?'tracked':'unseen';
  }
  issues(){return [...this.attempts.values()].flatMap(a=>[...a.errors.values()].filter(e=>e.state==='confirmed'));}
  // Snapshot of the engine's accepted detections, not independent evidence
  // of what was recited. An initial detection can subsequently be withdrawn.
  // Never save this report to account, device history, analytics or a trace.
  sessionSummary(interrupted=false){
    return {runs:this.detectedRuns.map(run=>({...run})),omitted:this.reportOmitted,reviewCount:this.issues().length,interrupted:interrupted===true};
  }

  subscribe(session,onChange){if(typeof session?.subscribe!=='function')throw Error('Invalid Tilawa session');return session.subscribe(e=>{if(this.accept(e))onChange?.(this);});}
}
