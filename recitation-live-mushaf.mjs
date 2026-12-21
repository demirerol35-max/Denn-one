// Isolated Hafs reading experiment. No changes to the production engine, exams or history.
import {normalizeQuranSearch} from './quran-search.mjs';
import {ERROR_CLASSES,RecitationAttempt} from './recitation-core.mjs';
const key=(s,a)=>`${s}:${a}`;
const posKey=p=>`${p.surah}:${p.ayah}:${p.word}`;
const searchText=s=>normalizeQuranSearch(s).replace(/ٱ/g,'ا').replace(/[\u06d6-\u06ed]/gu,'').replace(/\s+/gu,' ').trim();
const compactName=s=>searchText(s).replace(/[^\p{L}\p{N}]/gu,'').replace(/(.)\1+/gu,'$1');
const nameKey=s=>compactName(s).replace(/^al(?=.)/,'');
// Search aliases only: never rewrite the Arabic text, verses or source metadata.
// Account for transliterated articles, Arabic alif-lam and common Turkish names.
const nameVariants=value=>{
 const normalized=searchText(value),withoutArticle=normalized.replace(/^(?:al|el|ar|er|as|es|ash|esh|at|et|ad|ed|az|ez|an|en|ath|eth|adh|edh)[\s-]+/u,'').replace(/^ال(?=.+)/u,'');
 return [...new Set([compactName(normalized),nameKey(normalized),compactName(withoutArticle)].filter(Boolean))];
};
const NAME_ALIASES=Object.freeze({
 1:['Fatiha'],2:['Bakara'],3:['Ali Imran','Âl-i İmran'],36:['Yasin','Ya Sin'],55:['Rahman'],67:['Mülk'],
 112:['Ihlas','İhlâs','Al-Ihlas','El-Ihlas'],113:['Felak','El-Felak'],114:['Nas','En-Nas']
});
const CHAPTER_PREFIX=/^(?:sourate|surah|sura|sure|sureh|süre|سورة|سوره)\s*[:.]?\s+/u;
const VERSE_SEPARATOR=/(?:\s*[:.]\s*|\s+(?:(?:verset|verse|vers|ayah|ayat|ayet|aya|آية|اية|ايه)\s*[:.]?\s+)?)(\d{1,3})$/u;
const exactInt=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
export const MAX_SESSION_RUNS=40;

export class HafsPageIndex {
  constructor(metadata,reference) {
    if(metadata?.sourceBlob!=='ef53c5df61d52b565e5a952316209971e67bb191'||reference?.version!=='ref-v3'||reference.profile?.rewaya!=='hafs'||metadata.surahs?.length!==114||metadata.pages?.length!==604||metadata.juz?.length!==30||reference.ayahs?.length!==6236)throw Error('Invalid Hafs sources');
    this.surahs=metadata.surahs.map((s,i)=>{
      if(!Array.isArray(s)||s[0]!==i+1||!exactInt(s[1],1,286)||typeof s[2]!=='string'||typeof s[3]!=='string')throw Error('Invalid surah');
      return {id:s[0],count:s[1],arabic:s[2],name:s[3],searchNames:[...new Set([s[2],s[3],...(NAME_ALIASES[s[0]]||[])].flatMap(nameVariants))]};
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
  findSurahs(name,{prefix=true}={}){
    const keys=nameVariants(name);
    if(!keys.length)return [];
    const exact=this.surahs.filter(s=>keys.some(k=>s.searchNames.includes(k)));
    if(exact.length||!prefix)return exact;
    // Keep exact-name matches ahead of partial names (e.g. Fath vs Fatiha).
    return this.surahs.filter(s=>keys.some(k=>s.searchNames.some(n=>n.startsWith(k))));
  }
  search(raw,limit=20){
    if(typeof raw!=='string'||raw.length>160)return [];
    const query=searchText(raw);if(!query||query.length>160)return [];
    const max=exactInt(limit,1,50)?limit:20;
    const result=(v,kind='verse',label)=>{
      if(!v)return null;
      let start=0;
      // Show a short, unmodified extract near an Arabic match rather than
      // always showing the beginning of a potentially very long verse.
      if(kind==='text'){
        const offset=v.text.indexOf(query);let cursor=0;
        for(const [i,word] of v.words.entries()){
          const normalized=searchText(word);if(!normalized)continue;
          if(cursor+normalized.length>offset){start=Math.max(0,i-1);break;}
          cursor+=normalized.length+1;
        }
      }
      return {surah:v.surah,ayah:v.ayah,page:v.page,kind,label:label||`${this.surahs[v.surah-1].name} · ${v.surah}:${v.ayah}`,words:v.words,
        preview:v.words.slice(start,start+8),previewLeading:start>0,previewTrailing:start+8<v.words.length};
    };
    const one=v=>v?[v]:[];
    const page=query.match(/^(?:p|page|seite|sayfa|صفحة|الصفحة)\s*[:.]?\s*(\d{1,3})$/u);
    if(page)return one(result(this.page(+page[1])?.[0],'page'));
    const juz=query.match(/^(?:juz|juz'|cuz|cüz|dschuz|جزء|الجزء)\s*[:.]?\s*(\d{1,2})$/u);
    if(juz)return one(result(this.ayahs[this.juzStarts[+juz[1]-1]],'juz'));
    if(['ayatal kursi','ayatul kursi','ayat al kursi','ayatul kursiy','ayetel kursi','آية الكرسي','اية الكرسي'].map(nameKey).includes(nameKey(query)))return one(result(this.verse(2,255)));
    const chapterQuery=query.replace(CHAPTER_PREFIX,'').trim();
    // Name + verse, numeric chapter + verse, or a traditional 2:255 reference.
    const verse=chapterQuery.match(VERSE_SEPARATOR);
    if(verse){
      const name=chapterQuery.slice(0,verse.index).trim(),a=Number(verse[1]);
      if(!name)return [];
      if(/^\d{1,3}$/.test(name))return one(result(this.verse(+name,a)));
      // An explicit verse never guesses a partial or misspelled chapter title.
      return this.findSurahs(name,{prefix:false}).map(s=>result(this.verse(s.id,a))).filter(Boolean).slice(0,max);
    }
    if(/^\d{1,3}$/.test(chapterQuery))return one(result(this.verse(+chapterQuery,1),'surah'));
    const names=this.findSurahs(chapterQuery);
    if(names.length)return names.slice(0,max).map(s=>result(this.verse(s.id,1),'surah',`${s.name} · ${s.arabic} · ${s.id}`));
    const out=[];for(const v of this.ayahs){if(v.text.includes(query)){out.push(result(v,'text'));if(out.length>=max)break;}}return out;
  }
}

// One subscription, no restart on navigation. Scoring stays in the existing
// passage mode; free reading never invents a whole-Quran accuracy percentage.
export class LiveMushaf {
  constructor(index){this.index=index;this.reset();}
  reset(){this.page=1;this.follow=true;this.position=null;this.lastDetectedPage=null;this.browseTarget=null;this.state='idle';this.lastTime=-Infinity;this.attempts=new Map();this.errorOwners=new Map();this.pendingCorrections=new Map();this.openFlags=new Map();this.latestVerse=null;this.detectedRuns=[];this.reportOmitted=false;this.lastRunSurah=null;}
  browse(page){if(!this.index.page(page))return false;this.follow=false;this.page=page;this.browseTarget=null;return true;}
  browseVerse(surah,ayah){if(!exactInt(surah,1,114)||!exactInt(ayah,1,286))return false;const verse=this.index.verse(surah,ayah);if(!verse||!this.browse(verse.page))return false;this.browseTarget={surah,ayah};return true;}
  turn(direction){if(!['next','previous'].includes(direction))return false;const page=Math.max(1,Math.min(604,this.page+(direction==='next'?1:-1)));return page!==this.page&&this.browse(page);}
  resumeFollow(){
    this.follow=true;this.browseTarget=null;
    // A previous page is only a navigation anchor, never a current lock.
    if(this.lastDetectedPage!==null)this.page=this.lastDetectedPage;
  }
  attempt(s){if(!this.attempts.has(s))this.attempts.set(s,new RecitationAttempt({surah:s,counts:this.index.counts[s-1],mode:'reading',traceEnabled:false}));return this.attempts.get(s);}
  accept(e){
    if(!e||!Number.isFinite(e.timeMs)||e.timeMs<0)return false;
    if(e.referenceVersion!==undefined&&e.referenceVersion!=='ref-v3')return false;
    if(e.type==='position'){
      if(!['locked','lost','ambiguous','acquiring'].includes(e.state)||e.timeMs<this.lastTime)return false;
      if(e.state!=='locked'||e.hold||e.spanHold){this.lastTime=e.timeMs;this.state='searching';this.position=null;return true;}
      // Invalid lock payloads must not advance the ordering watermark or
      // block later genuine callbacks. A held/lost event still advances it.
      if(!Array.isArray(e.observed)||e.observed.length!==1)return false;
      const candidate=e.observed[0],p=this.index.location(candidate?.word),confidence=candidate?.confidence;
      if(!p||!Number.isFinite(confidence)||confidence<=0||confidence>1)return false;
      // A withdrawal may refer to a different surah during reacquisition.
      if(Array.isArray(e.withdrawn))for(const raw of e.withdrawn.slice(0,1000)){
        const loc=this.index.location(raw),attempt=loc&&this.attempts.get(loc.surah);
        if(attempt)attempt.position({...e,observed:[],withdrawn:[raw]});
      }
      if(!this.attempt(p.surah).position({...e,withdrawn:[]}))return false;
      this.lastTime=e.timeMs;this.position=p;this.state='locked';this.lastDetectedPage=this.index.verse(p.surah,p.ayah).page;if(this.follow)this.page=this.lastDetectedPage;
      // Record only accepted chapter transitions, not audio, raw SDK events,
      // confidence, timestamps, searches, or guesses during acquisition.
      this.latestVerse={surah:p.surah,ayah:p.ayah};
      if(p.surah!==this.lastRunSurah){
        this.lastRunSurah=p.surah;
        if(this.detectedRuns.length<MAX_SESSION_RUNS)this.detectedRuns.push({surah:p.surah,first:p.ayah,last:p.ayah});
        else this.reportOmitted=true;
      }else if(!this.reportOmitted)this.detectedRuns.at(-1).last=p.ayah;
      return true;
    }
    if(e.type!=='checker'||!ERROR_CLASSES.includes(e.errorClass)||
       !['confirmed','resolved','uncertain'].includes(e.state)||
       typeof e.id!=='string'||!e.id||e.id.length>160)return false;
    const loc=this.index.location(e.location);if(!loc)return false;
    const owner=posKey(loc)+':'+e.errorClass,previous=this.errorOwners.get(e.id);
    if(previous&&previous!==owner)return false;
    const attempt=this.attempts.get(loc.surah);
    // A correction can arrive before the first lock for this chapter.
    // Keep only a bounded time watermark, never create an attempt or flag.
    const key=owner+':'+e.id;
    if(!attempt){
      if(e.state!=='confirmed'&&e.timeMs>(this.pendingCorrections.get(key)??-1)){
        this.pendingCorrections.delete(key);
        this.pendingCorrections.set(key,e.timeMs);
        if(this.pendingCorrections.size>2000)this.pendingCorrections.delete(this.pendingCorrections.keys().next().value);
      }
      return false;
    }
    if(e.timeMs<=(this.pendingCorrections.get(key)??-1))return false;
    if(!previous&&this.errorOwners.size>=10000)return false;
    this.pendingCorrections.delete(key);
    this.errorOwners.set(e.id,owner);
    if(!attempt.checker(e))return false;
    // Map preserves first confirmation order across chapter switches.
    // A resolved flag loses its place. A later repeat is a new review.
    if(e.state==='confirmed')this.openFlags.set(e.id,attempt.errors.get(e.id));
    else this.openFlags.delete(e.id);
    return true;
  }
  wordState(s,a,w){
    const attempt=this.attempts.get(s),loc={surah:s,ayah:a,word:w};
    if(attempt&&[...attempt.errors.values()].some(e=>e.state==='confirmed'&&posKey(e.location)===posKey(loc)&&['wrong_word','omitted_word'].includes(e.errorClass)))return 'review';
    if(this.position&&posKey(this.position)===posKey(loc))return 'current';
    return attempt?.recognized.has(`${a}:${w}`)?'tracked':'unseen';
  }
  issues(){return [...this.openFlags.values()];}
  // Collapse duplicate engine flags only for display. Keep the underlying
  // report and checker state unchanged. Added/skipped events are verse anchors,
  // not evidence of an exact extra word or the full extent of a skipped span.
  reviewRows(requestedPage=1){
    const unique=new Map();
    for(const e of this.issues()){
      const loc=this.index.location(e.location);
      if(!loc)continue;
      const word=['wrong_word','omitted_word'].includes(e.errorClass)?loc.word:null;
      const id=`${loc.surah}:${loc.ayah}:${word??'verse'}:${e.errorClass}`;
      if(!unique.has(id))unique.set(id,{id,surah:loc.surah,ayah:loc.ayah,word,errorClass:e.errorClass});
    }
    const total=unique.size,pages=Math.max(1,Math.ceil(total/12));
    const page=Number.isSafeInteger(requestedPage)?Math.max(1,Math.min(pages,requestedPage)):1;
    const rows=[...unique.values()].slice((page-1)*12,page*12).map(row=>{
      const verse=this.index.verse(row.surah,row.ayah);
      return {...row,page:verse.page,referenceWord:row.word===null?null:verse.words[row.word-1]};
    });
    return {rows,total,page,pages};
  }
  // Zero-based index in the same deduplicated order as the review list.
  browseReview(offset){
    if(!Number.isSafeInteger(offset)||offset<0)return null;
    const page=Math.floor(offset/12)+1;
    const result=this.reviewRows(page);
    if(result.page!==page||offset>=result.total)return null;
    const row=result.rows[offset%12];
    if(!this.browseVerse(row.surah,row.ayah))return null;
    return {row,page,total:result.total};
  }
  // The endpoints are observed positions in arrival order, not a claim that
  // every verse in between was recited. Navigation is independent of tracking.
  browseDetectedRun(runIndex,edge='first'){
    if(!Number.isSafeInteger(runIndex)||runIndex<0||runIndex>=this.detectedRuns.length||
       !['first','last'].includes(edge))return false;
    const run=this.detectedRuns[runIndex];
    return this.browseVerse(run.surah,run[edge]);
  }
  // Noor's local coaching uses only this session's accepted observations.
  // Never interpret absent flags as correctness, or invent an unobserved verse.
  sessionAdvice(interrupted=false,offset=0){
    const index=Number.isSafeInteger(offset)&&offset>=0?offset:0;
    const {rows,total}=this.reviewRows(Math.floor(index/12)+1);
    const selected=index<total?rows[index%12]:total?this.reviewRows(1).rows[0]:null;
    const last=this.latestVerse;
    const target=selected?{kind:'review',surah:selected.surah,ayah:selected.ayah,word:selected.word,errorClass:selected.errorClass}:
      last?{kind:'detected',surah:last.surah,ayah:last.ayah,word:null}:null;
    const kind=interrupted===true?'interrupted':selected?'review':last?'repeat':'find';
    return {kind,target,reviewCount:total};
  }
  // Snapshot of the engine's accepted detections, not independent evidence
  // of what was recited. An initial detection can subsequently be withdrawn.
  // Never save this report to account, device history, analytics or a trace.
  sessionSummary(interrupted=false){
    return {runs:this.detectedRuns.map(run=>({...run})),omitted:this.reportOmitted,reviewCount:this.issues().length,interrupted:interrupted===true};
  }

  subscribe(session,onChange){if(typeof session?.subscribe!=='function')throw Error('Invalid Tilawa session');return session.subscribe(e=>{if(this.accept(e))onChange?.(this);});}
}
