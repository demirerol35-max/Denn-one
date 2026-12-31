// Isolated Hafs reading experiment. No changes to the production engine, exams or history.
import {normalizeQuranSearch} from './quran-search.mjs';
import {ERROR_CLASSES,RecitationAttempt} from './recitation-core.mjs';
const key=(s,a)=>`${s}:${a}`;
const posKey=p=>`${p.surah}:${p.ayah}:${p.word}`;
// Review identity is a word only for word/omission flags. Additions and
// skipped passages are anchored to a verse, not an asserted exact word.
const reviewTarget=(loc,errorClass)=>{
 const word=['wrong_word','omitted_word'].includes(errorClass)?loc.word:null;
 return {id:`${loc.surah}:${loc.ayah}:${word??'verse'}:${errorClass}`,surah:loc.surah,ayah:loc.ayah,word,errorClass};
};
const searchText=s=>normalizeQuranSearch(s).replace(/ٱ/g,'ا').replace(/[\u06d6-\u06ed]/gu,'').replace(/\s+/gu,' ').trim();
// Only Latin transliterations permit doubled-letter spelling variants.
// Collapsing Arabic letters can turn a Quran word into a different name
// prefix after the article is removed (e.g. الله → Al-Humaza).
const compactName=s=>searchText(s).replace(/[^\p{L}\p{N}]/gu,'').replace(/(\p{Script=Latin})\1+/gu,'$1');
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
const CHAPTER_PREFIX=/^(?:sourate|surah|sura|sure|sureh|süre|سورة|سوره)(?:\s*[:.]\s*|\s+)/u;
// An explicit verse label may be separated by a Latin or Arabic comma.
// Keep unlabeled comma-separated numbers ambiguous; direct ':' and '.' and
// the established space-separated reference remain supported.
const VERSE_SEPARATOR=/(?:\s*[:.]\s*|(?:\s*[,،]\s*|\s+)(?:verset|verse|vers|ayah|ayat|ayet|aya|آية|اية|ايه)(?:\s*[:.]\s*|\s+)|\s+)(\d{1,3})$/u;
const exactInt=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
export const MAX_SESSION_RUNS=40;
// Bound distinct direct observations retained for withdrawal-aware reporting.
export const MAX_SESSION_OBSERVATIONS=8192;
// Match the existing passage-mode guidance thresholds, but rely only on
// explicit global free-reading position callbacks, never a wall-clock timer.
const ACQUISITION_GUIDANCE_MS=4000,RECOVERY_GUIDANCE_MS=1500,MAX_AUDIO_MS=86400000;
const MAX_TECHNICAL_COUNT=100000;
// Display evidence, stricter than the engine and never fed back to it. A word
// is painted as recognised only once the recitation continues from it.
// 0.08 and 0.25 are the pinned tracker's own lock and basmala limits.
const PROOF_CONFIDENCE=.08,PROOF_ERROR=.25,PROOF_STEP=3,PROOF_OPENING=.35,PROOF_INNER=.45,NO_SUPPORT=.6,HELD_ERROR=.06,HELD_MARGIN=4,OPENING_WORDS=12,HEARD_MEMORY_MS=30000,MAX_HEARD=256,MAX_CATCH_UP=90;
const LETTER_OPENINGS=new Set([2,3,7,10,11,12,13,14,15,19,20,26,27,28,29,30,31,32,36,38,40,41,42,43,44,45,46,50,68]);
const MAX_READINGS=6,MAX_WAITING=200,SKIP_VERSES=3,SILENT_MS=1500,REWIND_SHIFT_MS=700;
const emptyTechnical=()=>({lockedEvents:0,uncertainEvents:0,chapterChanges:0,withdrawnPositions:0,recoveries:0,longestRecoveryMs:null,initialAcquisitionMs:null,capped:false});

function soundDistance(a,b){
  let row=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const next=[i];
    for(let j=1;j<=b.length;j++)next.push(Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]===b[j-1]?0:1)));
    row=next;
  }
  return row[b.length];
}

export class HafsPageIndex {
  #costs=new Map();
  constructor(metadata,reference) {
    if(metadata?.sourceBlob!=='ef53c5df61d52b565e5a952316209971e67bb191'||reference?.version!=='ref-v3'||reference.profile?.rewaya!=='hafs'||metadata.surahs?.length!==114||metadata.pages?.length!==604||metadata.juz?.length!==30||reference.ayahs?.length!==6236)throw Error('Invalid Hafs sources');
    this.surahs=metadata.surahs.map((s,i)=>{
      if(!Array.isArray(s)||s[0]!==i+1||!exactInt(s[1],1,286)||typeof s[2]!=='string'||typeof s[3]!=='string')throw Error('Invalid surah');
      return {id:s[0],count:s[1],arabic:s[2],name:s[3],searchNames:[...new Set([s[2],s[3],...(NAME_ALIASES[s[0]]||[])].flatMap(nameVariants))]};
    });
    this.ayahs=[];this.byAyah=new Map();this.byPage=Array.from({length:604},()=>[]);
    this.voiced=false; // whether the reference carries sounds to compare
    let n=0,words=0;const sounds=[0],forms=[],known=new Map();
    for(const s of this.surahs)for(let a=1;a<=s.count;a++){
      const r=reference.ayahs[n];
      if(r?.s!==s.id||r.a!==a||!Array.isArray(r.w)||!r.w.length||r.w.some(w=>typeof w!=='string'||!w.trim()))throw Error('Invalid reference order');
      const item={surah:s.id,ayah:a,start:words,words:Object.freeze([...r.w]),ordinal:n++,text:searchText(r.w.join(' '))};
      // Length in sounds of each word: how much a missing word must cost.
      const spoken=typeof r.p==='string'?r.p.split('|'):[];
      for(let i=0;i<item.words.length;i++){
        const said=spoken.length===item.words.length?spoken[i]:null,form=said??item.words[i];
        if(said!==null)this.voiced=true;
        sounds.push(sounds.at(-1)+(said?.length??3));
        if(!known.has(form))known.set(form,known.size);
        forms.push(known.get(form));
      }
      words+=item.words.length;this.ayahs.push(item);this.byAyah.set(key(s.id,a),item);
    }
    if(n!==6236)throw Error('Invalid verse count');
    this.sounds=Uint32Array.from(sounds);this.forms=Uint16Array.from(forms);this.spoken=[...known.keys()];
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
  // One running number per word of the whole text, and back.
  ordinal(p){return this.verse(p.surah,p.ayah).start+p.word-1;}
  coordinate(n){
    let low=0,high=this.ayahs.length-1;
    while(low<high){const mid=low+high+1>>1;if(this.ayahs[mid].start<=n)low=mid;else high=mid-1;}
    const v=this.ayahs[low];return {surah:v.surah,ayah:v.ayah,word:n-v.start+1};
  }
  soundsBetween(from,to){return this.sounds[to+1]-this.sounds[from];}
  // How different is the closest other place of the text, word for word?
  // Counted in sounds. Stops at the first one closer than the margin needed.
  nearestRival(from,to,limit){
    const size=to-from+1,last=this.forms.length-size,forms=this.forms,spoken=this.spoken;
    if(limit<=1){
      for(let at=0;at<=last;at++){let k=0;while(k<size&&forms[at+k]===forms[from+k])k++;if(k===size&&at!==from)return 0;}
      return limit;
    }
    // Cost + 1 of each spoken form against the word k, computed when met.
    if(this.#costs.size>64)this.#costs.clear(); // about 19 KB each
    const costs=[];
    for(let k=0;k<size;k++){
      let known=this.#costs.get(forms[from+k]);
      if(!known)this.#costs.set(forms[from+k],known=new Uint8Array(spoken.length));
      costs.push(known);
    }
    // Compare the longest words first: most places are ruled out at once.
    const order=[...costs.keys()].sort((a,b)=>spoken[forms[from+b]].length-spoken[forms[from+a]].length);
    for(let at=0;at<=last;at++){
      if(at===from)continue;
      let cost=0;
      for(let i=0;i<size&&cost<limit;i++){
        const k=order[i],form=forms[at+k];let c=costs[k][form];
        if(c===0){
          const own=spoken[forms[from+k]],other=spoken[form],gap=Math.abs(own.length-other.length);
          // A gap alone may reach today's limit but not a later, larger one.
          if(gap>=limit){cost+=gap;continue;}
          c=costs[k][form]=Math.min(254,soundDistance(own,other))+1;
        }
        cost+=c-1;
      }
      if(cost<limit)return cost;
    }
    return limit;
  }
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
    if(['ayatal kursi','ayatul kursi','ayat al kursi','ayatul kursiy','ayat al kursiy','ayetel kursi','ayetul kursi','آية الكرسي','اية الكرسي'].map(nameKey).includes(nameKey(query)))return one(result(this.verse(2,255)));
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
  #heard=new Map();
  #passageSince=0;
  #held=null;
  #waiting=[];
  #opened=null;
  #rewind=null;
  #reviewIndex=null;
  #uncertainSince=null;
  #lastDirect=null;
  #withdrawalTimes=new Map();
  #technical=emptyTechnical();
  #reviewLimited=false;
  #proof=new Map();
  #pending=null;
  #recent=[];
  #weak=new Set();
  constructor(index){this.index=index;this.reset();}
  reset(){this.#withdrawalTimes.clear();this.#lastDirect=null;this.page=1;this.follow=true;this.position=null;this.lastDetectedPage=null;this.browseTarget=null;this.state='idle';this.lastTime=-Infinity;this.attempts=new Map();this.errorOwners=new Map();this.pendingCorrections=new Map();this.openFlags=new Map();this.#reviewIndex=null;this.#uncertainSince=null;this.#technical=emptyTechnical();this.#reviewLimited=false;this.latestVerse=null;this.detectedRuns=[];this.reportOmitted=false;this.currentRun=null;this.reportPointCount=0;this.reportOrder=0;this.declared=this.provisional=this.probable=null;this.#proof.clear();this.#recent=[];this.#weak.clear();this.#pending=null;this.#heard.clear();this.#held=null;this.#passageSince=0;this.#waiting=[];this.#opened=this.#rewind=null;}
  // Erase ephemeral recognition/review evidence without losing the open page.
  // The panel owns capture and permits this only outside an active listening.
  discardSession(){const selected=this.page;this.reset();this.page=selected;}
  browse(page){if(!this.index.page(page))return false;this.follow=false;this.page=page;this.browseTarget=null;return true;}
  browseVerse(surah,ayah){if(!exactInt(surah,1,114)||!exactInt(ayah,1,286))return false;const verse=this.index.verse(surah,ayah);if(!verse||!this.browse(verse.page))return false;this.browseTarget={surah,ayah};return true;}
  turn(direction){if(!['next','previous'].includes(direction))return false;const page=Math.max(1,Math.min(604,this.page+(direction==='next'?1:-1)));return page!==this.page&&this.browse(page);}
  resumeFollow(){
    this.follow=true;this.browseTarget=null;
    // A previous page is only a navigation anchor, never a current lock.
    if(this.lastDetectedPage!==null)this.page=this.lastDetectedPage;
  }
  // The learner chose this chapter: show its first page at once. It is an
  // announcement, not a detection: no position, no word state, no report run.
  declare(surah){
    const verse=exactInt(surah,1,114)?this.index.verse(surah,1):null;
    if(!verse||this.latestVerse)return false;
    this.declared=surah;this.follow=true;this.browseTarget=null;this.page=verse.page;return true;
  }
  // What the engine had aligned before it could name the passage: each start
  // it proposed, how far, and with how many mismatched sounds. Coordinates
  // only, for the last seconds; nothing is credited from here on its own.
  #remember(e){
    if(!Array.isArray(e.observed)||e.relocated)return;
    for(const c of e.observed.slice(0,64)){
      const w=this.index.location(c?.word),start=this.index.location(c?.span?.start);
      if(!w||!start||start.surah!==w.surah||!(c.confidence>0)||!(c.per<=PROOF_ERROR))continue;
      const from=this.index.ordinal(start),to=this.index.ordinal(w);if(to<from)continue;
      const edits=c.per*this.index.soundsBetween(from,to),entry=this.#heard.get(from)??{since:e.timeMs,ends:new Map()};
      const known=entry.ends.get(to);
      entry.ends.set(to,{edits:known?Math.min(known.edits,edits):edits,since:known?.since??e.timeMs,timeMs:e.timeMs});
      this.#heard.delete(from);this.#heard.set(from,entry);
    }
    for(const [from,{ends}] of this.#heard){
      for(const [to,x] of ends)if(e.timeMs-x.timeMs>HEARD_MEMORY_MS)ends.delete(to);
      if(!ends.size||this.#heard.size>MAX_HEARD)this.#heard.delete(from);
    }
  }
  // The engine withholds a position as long as its last words also occur
  // elsewhere, even when the whole passage heard since the start does not:
  // Yusuf 12:1-2 stayed plain to its end that way. Accept such a position
  // only on a very clean match of a stretch found nowhere else in the text,
  // with a margin well above everything that did not match.
  #unmistakable(e){
    if(e.state!=='locked'||!e.spanHold||e.hold||e.relocated||e.observed?.length!==1)return false;
    const {word,span,confidence,per}=e.observed[0],p=this.index.location(word),start=this.index.location(span?.start);
    if(!p||!start||start.surah!==p.surah||!(confidence>=PROOF_CONFIDENCE&&confidence<=1)||!(per<=HELD_ERROR))return false;
    const from=this.index.ordinal(start),to=this.index.ordinal(p);
    // The word under way may still turn into another one.
    if(to-from<2||to-from>MAX_CATCH_UP)return false;
    const need=Math.ceil(2*per*this.index.soundsBetween(from,to))+HELD_MARGIN;
    if(this.#held?.from===from&&this.#held.to<=to&&this.#held.margin>=need)return true;
    if(this.index.nearestRival(from,to-1,need)<need)return false;
    this.#held={from,to,margin:need};return true;
  }
  // Before an accepted lock, show where the voice probably is, as a gold
  // position only: no word is recognised, coloured green or reported. Either
  // the engine follows one place and still withholds it, or a single one of
  // its few proposals opens a verse (people begin at a verse). A tie, as between
  // Ayat al-Kursi and 3:2, shows nothing. A chosen chapter admits no other.
  #locate(e){
    this.provisional=null;
    if(e.hold||!Array.isArray(e.observed)||e.state==='lost'||e.observed.length>MAX_READINGS)return;
    const fits=e.observed.filter(c=>c.confidence>=PROOF_CONFIDENCE&&c.confidence<=1&&c.per<=PROOF_ERROR&&this.index.location(c.word));
    let found=null;
    if(e.state==='locked')found=e.spanHold&&e.observed.length===1?fits[0]:null;
    else{
      const opening=fits.filter(c=>{const s=this.index.location(c.span?.start);return s?.word===1&&(!this.declared||s.surah===this.declared);});
      if(opening.length===1)found=opening[0];
    }
    const p=found&&this.index.location(found.word);
    if(!p||(this.declared&&p.surah!==this.declared))return;
    this.provisional=p;
    if(!this.latestVerse){this.probable={surah:p.surah,ayah:p.ayah};if(this.follow)this.page=this.index.verse(p.surah,p.ayah).page;}
  }
  #credit(p,kind){
    const k=posKey(p);this.#weak.delete(k);
    if(kind==='direct'||!this.#proof.has(k))this.#proof.set(k,kind);
  }
  #confirmPending(){
    const last=this.#pending;if(!last||last.done)return;
    for(const p of last.earlier)this.#credit(p,'retro');
    for(const p of last.between)this.#credit(p,'direct');
    this.#credit(last.word,'direct');last.done=true;
    if(last.arrival)this.#askRewind(last);
    if(this.declared&&last.word.surah!==this.declared&&!(last.word.surah===1&&last.word.ayah===1))this.#leaveDeclared();
  }
  // A passage has just been confirmed, but words said before the engine could
  // name it are still unproven: ask for a second reading of those seconds.
  #askRewind({word,arrival,timeMs}){
    const start=this.index.coordinate(arrival.from),to=this.index.ordinal(word);
    // A verse opened on its first word needs nothing before it, except that
    // al-Fatiha counts its basmala.
    const first=start.surah===1?{surah:1,ayah:1,word:1}:{...start,word:1},from=this.index.ordinal(first);
    if(this.#unproven(from,to))this.#rewind={surah:start.surah,fromAyah:first.ayah,toAyah:word.ayah,fromMs:arrival.since,toMs:timeMs,to};
  }
  #unproven(from,to){
    for(let n=from;n<to;n++)if(!this.#proof.has(posKey(this.index.coordinate(n))))return true;
    return false;
  }
  // The engine cuts sound into fixed windows, so where a reading starts may
  // decide whether a short word is separated. One second try, no more.
  retryRewind(request){
    if(!request||request.retried||!this.attempts.size||!this.#unproven(this.index.verse(request.surah,request.fromAyah).start,request.to))return null;
    return {...request,fromMs:request.fromMs+REWIND_SHIFT_MS,retried:true};
  }
  // Read once by the panel, which owns neither the audio nor the engine.
  takeRewind(){const request=this.#rewind;this.#rewind=null;return request;}
  // Result of that second reading: the engine's own events for the passage it
  // was pointed at. Being told where to look is not a proof, so each word must
  // still be matched on its own, and any doubt raised there leaves it plain.
  acceptRewind(request,events){
    if(!request||!Array.isArray(events))return 0;
    const {surah,fromAyah,to:end,toMs}=request,proven=new Set(),doubts=new Map();
    let last=null,reached=-1;
    for(const e of events){
      if(e?.type==='checker'){
        const loc=this.index.location(e.location);
        if(loc&&['wrong_word','omitted_word'].includes(e.errorClass)){if(e.state==='resolved')doubts.delete(e.id);else doubts.set(e.id,this.index.ordinal(loc));}
        continue;
      }
      if(e?.type!=='position'||e.state!=='locked'||e.hold||e.relocated||e.observed?.length!==1)continue;
      const {word,span,confidence,per}=e.observed[0],p=this.index.location(word),start=this.index.location(span?.start);
      if(!p||!start||p.surah!==surah||start.surah!==surah||!(confidence>=PROOF_CONFIDENCE)||!(per<=PROOF_ERROR))continue;
      const from=this.index.ordinal(start),to=this.index.ordinal(p),total=per*this.index.soundsBetween(from,to);
      if(to<from)continue;
      if(last?.from===from){
        if(to>last.to){
          if(to-last.to<=PROOF_STEP&&!(this.#echoed(last.to)&&total-last.total>.5))proven.add(last.to);
          this.#prove(last.to+1,to-1,Math.max(0,total-last.total),proven,false);
        }
      }else this.#prove(from,to-1,total,proven);
      last={from,to,total};reached=Math.max(reached,to);
    }
    // It must lead to the very place the live recitation was confirmed at.
    if(reached<end-PROOF_STEP)return 0;
    for(const n of doubts.values())proven.delete(n);
    const lowest=this.index.verse(surah,fromAyah).start;let added=0;
    for(const n of proven){
      if(n<lowest||n>=end)continue;
      const p=this.index.coordinate(n),k=posKey(p);
      if(this.#proof.has(k)||(this.#withdrawalTimes.get(k)??-1)>=toMs)continue;
      this.#credit(p,'retro');added++;
    }
    return added;
  }
  // Another chapter was confirmed. If only a few words of the chosen one had
  // matched and its end was never reached, the choice was simply wrong: the
  // shared words belong to the other text, so they lose their colour.
  #leaveDeclared(){
    const surah=this.declared,ayah=this.index.surahs[surah-1].count,end=posKey({surah,ayah,word:this.index.verse(surah,ayah).words.length});
    const words=[...this.#proof.keys()].filter(k=>k.startsWith(surah+':'));
    this.declared=null;
    if(words.length>OPENING_WORDS||words.includes(end))return;
    for(const k of words){this.#proof.delete(k);this.#weak.add(k);}
  }
  // Does the recitation go on from the pending word? Next words, or the next
  // chapter after the last word. A jump elsewhere is not a continuation, nor
  // is a step back: when a verse is repeated the engine often announces the
  // next verse first, and that word was never recited.
  #continues(p){
    const last=this.#pending.word,a=this.index.verse(last.surah,last.ayah),b=this.index.verse(p.surah,p.ayah);
    const step=b.start+p.word-(a.start+last.word);
    if(p.surah===last.surah)return step>0&&step<=PROOF_STEP;
    return last.ayah===this.index.surahs[last.surah-1].count&&last.word===a.words.length&&p.ayah===1;
  }
  // The same word again. The engine re-sends its position without any new
  // speech (also with a later time, on stop): the segment is then unchanged.
  // A word really recited twice opens a new segment on that very word.
  // Without a segment the two cannot be told apart, beyond a later time.
  #repeats(p,start){
    const last=this.#pending.start;
    return !start||!last||(start===posKey(p)&&start!==last);
  }
  // Stepping back, the engine opens a segment on words it had just taken for
  // later ones (verses that begin alike). The same speech cannot prove both:
  // later words first coloured by it go back to unconfirmed.
  #reassign(p,from){
    if(!from||from.surah!==p.surah)return;
    const at=w=>this.index.verse(w.surah,w.ayah).start+w.word,heard=at(p)-at(from)+1;
    if(heard<1)return;
    for(const {word,fresh} of this.#recent.splice(-heard)){
      if(!fresh||word.surah!==p.surah||at(word)<=at(p))continue;
      const k=posKey(word);if(this.#proof.delete(k))this.#weak.add(k);
    }
  }
  // The same word again within a few words (al-qari'a, 101:1-2): one saying
  // of it could pass for both.
  // The engine starts a passage at the opening letters (alif lam mim...) even
  // when they were left out. Only its own position on them is a proof.
  #optional(n){const p=this.index.coordinate(n);return p.word===1&&((p.ayah===1&&LETTER_OPENINGS.has(p.surah))||(p.surah===42&&p.ayah===2));}
  #echoes(a,b){return posKey(a)!==posKey(b)&&this.#stem(a)===this.#stem(b);}
  // Without its last vowel, which a stop drops.
  #stem(p){return this.index.spoken[this.index.forms[this.index.ordinal(p)]].replace(/[aiu]n?$/,'');}
  #echoed(n){
    const form=this.index.forms[n];
    for(let k=1;k<=6;k++)if(this.index.forms[n-k]===form||this.index.forms[n+k]===form)return true;
    return false;
  }
  // An alignment proves a word only if all its mismatched sounds together
  // could not hide that word's absence, with a margin. Short words need a cleaner match.
  // The word an alignment opens on is the least certain one: it may borrow
  // sounds said before it, or be only partly heard inside a verse.
  #prove(from,to,edits,into,opens=true){
    for(let n=from;n<=to;n++){
      const sounds=this.index.soundsBetween(n,n);
      if(opens&&n===from&&this.index.coordinate(n).word!==1)continue;
      if(this.#optional(n))continue;
      if(edits<=((opens&&n===from)||this.#echoed(n)?PROOF_OPENING:PROOF_INNER)*sounds)into.add(n);
    }
  }
  // Words aligned before a passage could be named, at each new passage and
  // not only the first one of the session. The engine gives the exact span;
  // earlier proposals that lead straight to it (the basmala, for example)
  // complete it. A span opening inside a verse may start on part of a word.
  #openingWords(p,candidate,e){
    const start=this.index.location(candidate.span?.start),end=this.index.location(candidate.span?.end);
    if(!start||!end||posKey(end)!==posKey(p)||start.surah!==p.surah||!(candidate.per<=PROOF_ERROR)||
       (Array.isArray(e.withdrawn)&&e.withdrawn.length))return [];
    const from=this.index.ordinal(start),to=this.index.ordinal(p),proven=new Set();
    if(to-from>MAX_CATCH_UP)return [];
    // A relocated position is announced without a measured match.
    if(!e.relocated)this.#prove(from,to-1,candidate.per*this.index.soundsBetween(from,to),proven);
    let opening=from,since=this.#heard.get(from)?.since??e.timeMs;
    for(let hop=0;hop<4;hop++){
      let next=null;
      for(const [origin,{ends}] of this.#heard){
        const at=this.index.coordinate(origin);
        if(at.surah!==p.surah||origin>opening||to-origin>MAX_CATCH_UP||(hop&&origin===opening))continue;
        for(const [until,{edits,since:reached,timeMs}] of ends){
          // Two readings of the same sounds cannot both be credited: what
          // came before must have been complete before the rest began.
          if(until>to||until<opening-1||timeMs<this.#passageSince||e.timeMs-timeMs>HEARD_MEMORY_MS||(until===opening-1&&reached>=since))continue;
          // The last word of a proposal may still be under way.
          this.#prove(origin,until<opening?until:until-1,edits,proven);
          if(next===null||origin<next)next=origin;
        }
      }
      if(next===null||(hop&&next>=opening))break;
      opening=next;since=this.#heard.get(next).since;
    }
    return [...proven].filter(n=>n<to).sort((a,b)=>a-b).map(n=>this.index.coordinate(n));
  }
  // Words passed over between two positions of the same segment, when the
  // mismatch added meanwhile is too small for any of them to be missing.
  #between(p,candidate,e){
    const last=this.#pending,a=this.index.ordinal(last.word),b=this.index.ordinal(p),from=this.index.location(candidate.span?.start);
    if(!from||e.relocated||last.edits===null||b-a<2||b-a>OPENING_WORDS)return [];
    const added=candidate.per*this.index.soundsBetween(this.index.ordinal(from),b)-last.edits,proven=new Set();
    this.#prove(a+1,b-1,Math.max(0,added),proven,false);
    return [...proven].map(n=>this.index.coordinate(n));
  }
  #weigh(p,candidate,e){
    if(candidate.confidence<PROOF_CONFIDENCE){if(!this.#proof.has(posKey(p)))this.#weak.add(posKey(p));return;}
    const from=this.index.location(candidate.span?.start),start=from?posKey(from):null,last=this.#pending;
    let between=[];
    if(last){
      const later=e.timeMs>last.timeMs,same=posKey(last.word)===posKey(p);
      if(same&&!(later&&this.#repeats(p,start)))return;
      if(later&&start&&start===last.start)between=this.#between(p,candidate,e);
      // Restarting right after a word that matched badly means the engine
      // itself gave up on that word: what follows does not support it, even
      // when the first position announced is already one word further.
      // So does an identical next word that did not match cleanly either.
      const measured=from&&!e.relocated&&last.total!==null&&start===last.start;
      const restarted=from&&start!==last.start&&(start===posKey(p)||this.index.ordinal(from)===this.index.ordinal(last.word)+1);
      const doubted=(restarted&&last.added>1)||
        (measured&&this.#echoes(last.word,p)&&candidate.per*this.index.soundsBetween(this.index.ordinal(from),this.index.ordinal(p))-last.total>.5)||
        (measured&&last.base!==null&&this.#mismatched(last,from,p,candidate.per))||
        this.#unsupported(last,from,p,start,candidate.per,measured);
      if(!last.settled)last.settled=this.#settledBy(last,from,p,start);
      if(later&&!doubted&&last.settled&&(same||this.#continues(p)))this.#confirmPending();
      else if(later&&start!==last.start)this.#reassign(p,from);
    }
    this.#recent=[...this.#recent.slice(1-OPENING_WORDS),{word:p,fresh:!this.#proof.has(posKey(p))}];
    const words=!last||start!==last.start?this.#openingWords(p,candidate,e):[];
    const measured=from&&!e.relocated,total=measured?candidate.per*this.index.soundsBetween(this.index.ordinal(from),this.index.ordinal(p)):null;
    const arrival=start&&(!last||(start!==last.start&&!(last.done&&this.index.ordinal(from)===this.index.ordinal(last.word)+1)))?{from:this.index.ordinal(from),since:last?.timeMs??0}:null;
    this.#pending={word:p,earlier:words,between,arrival:arrival||(last&&!last.done&&start===last.start?last.arrival:null),done:false,
      settled:Boolean(last?.settled&&(start===last.start||this.#near(last.word,from||p))),start,timeMs:e.timeMs,total,
      base:measured&&last&&start===last.start?(posKey(last.word)===posKey(p)?last.base:last.total):null,
      added:measured&&last&&start===last.start&&last.edits!==null?total-last.edits:0,
      edits:from&&!e.relocated?Math.max(0,candidate.per*(this.index.soundsBetween(this.index.ordinal(from),this.index.ordinal(p))-this.index.soundsBetween(this.index.ordinal(p),this.index.ordinal(p)))):null};
    if(!last||start!==last.start){this.#heard.clear();this.#passageSince=e.timeMs;}
    if(!this.#proof.has(posKey(p)))this.#weak.add(posKey(p));
  }
  // Arriving in a passage, a few words may exist word for word elsewhere
  // ("mubin, inna" closes and opens many verses). Nothing is credited until
  // what was heard since the start of the passage exists only there. A
  // chosen chapter, or reading on from a settled place, needs no such check.
  #settledBy(last,from,p,start){
    if(!from||this.declared===p.surah||!this.index.voiced)return true; // no sounds to compare
    if(start!==last.start&&!this.#near(last.word,from))return false;
    return this.index.nearestRival(this.index.ordinal(from),this.index.ordinal(p),1)>=1;
  }
  #near(a,b){return a.surah===b.surah&&Math.abs(b.ayah-a.ayah)<=1;}
  // The word and the start of the next one, together, fit too poorly: another
  // text that sounds alike, as a basmala after 56:4 taken for 56:5.
  #mismatched(last,from,p,per){
    const n=this.index.ordinal(last.word),to=this.index.ordinal(p);if(to!==n+1)return false;
    const added=per*this.index.soundsBetween(this.index.ordinal(from),to)-last.base;
    return added>(last.word.word===1?PROOF_OPENING:PROOF_INNER)*this.index.soundsBetween(n,to);
  }
  // The next word proves nothing when most of it does not fit, nor when the engine
  // started again on the pending word with enough mismatch to hide its absence.
  #unsupported(last,from,p,start,per,measured){
    if(!from)return false;
    const n=this.index.ordinal(last.word),to=this.index.ordinal(p),total=per*this.index.soundsBetween(this.index.ordinal(from),to);
    if(to!==n+1)return false;
    if(measured)return total-last.total>NO_SUPPORT*this.index.soundsBetween(to,to);
    return start!==last.start&&start===posKey(last.word)&&total>PROOF_INNER*this.index.soundsBetween(n,n);
  }
  // Session counts for the report. Not a score: 'unconfirmed' words were
  // located once, but nothing that followed supported them.
  evidenceSummary(){
    const count={direct:0,retro:0,unconfirmed:this.#weak.size},verses=new Map();
    for(const [k,kind] of this.#proof){
      count[kind]++;
      if(kind==='retro'){const [surah,ayah]=k.split(':').map(Number);verses.set(key(surah,ayah),{surah,ayah});}
    }
    const order=v=>this.index.verse(v.surah,v.ayah).ordinal;
    return {...count,verses:[...verses.values()].sort((a,b)=>order(a)-order(b))};
  }
  attempt(s){if(!this.attempts.has(s))this.attempts.set(s,new RecitationAttempt({surah:s,counts:this.index.counts[s-1],mode:'reading',traceEnabled:false}));return this.attempts.get(s);}
  // Keep only unique directly observed word coordinates and their first/last
  // arrival order per run. No timestamps, spans, SDK events or audio retained.
  // This is private session memory, not a scored history or transcript.
  recordDetection(p){
    this.#lastDirect={...p};
    this.latestVerse={surah:p.surah,ayah:p.ayah};
    if(this.reportOmitted)return;
    const k=posKey(p),same=this.currentRun?.surah===p.surah;
    const existing=same?this.currentRun.points.get(k):null;
    if((!same&&this.detectedRuns.length>=MAX_SESSION_RUNS)||(!existing&&this.reportPointCount>=MAX_SESSION_OBSERVATIONS)){
      this.reportOmitted=true;this.currentRun=null;return;
    }
    if(!same){
      this.currentRun={surah:p.surah,first:p.ayah,last:p.ayah,points:new Map()};
      this.detectedRuns.push(this.currentRun);
    }
    const order=++this.reportOrder;
    if(existing)existing.lastOrder=order;
    else{
      this.currentRun.points.set(k,{ayah:p.ayah,firstOrder:order,lastOrder:order});
      this.reportPointCount++;
    }
    this.currentRun.last=p.ayah;
  }
  // An explicit core-accepted withdrawal invalidates that coordinate in
  // every retained run: the SDK does not identify a particular occurrence.
  // Preserve any other directly observed endpoints; empty runs disappear.
  withdrawReportPoints(withdrawn){
    if(!withdrawn.length)return;
    const keys=new Set(withdrawn.map(posKey)),surviving=[];
    for(const run of this.detectedRuns){
      let changed=false;
      for(const k of keys)if(run.points.delete(k)){this.reportPointCount--;changed=true;}
      if(!run.points.size){if(this.currentRun===run)this.currentRun=null;continue;}
      if(changed){
        let first=null,last=null;
        for(const point of run.points.values()){
          if(!first||point.firstOrder<first.firstOrder)first=point;
          if(!last||point.lastOrder>last.lastOrder)last=point;
        }
        run.first=first.ayah;run.last=last.ayah;
      }
      surviving.push(run);
    }
    this.detectedRuns=surviving;
  }
  // Engine-event aggregates only: no verse coordinates, scores, raw events,
  // audio or wall-clock timestamps. They are private and reset with the session.
  #incrementTechnical(key,amount=1){
    const value=this.#technical[key]+amount;
    if(value>MAX_TECHNICAL_COUNT)this.#technical.capped=true;
    this.#technical[key]=Math.min(MAX_TECHNICAL_COUNT,value);
  }
  #recordTechnicalLock(p,timeMs,withdrawalCount){
    this.#incrementTechnical('lockedEvents');
    if(this.latestVerse&&this.latestVerse.surah!==p.surah)this.#incrementTechnical('chapterChanges');
    if(withdrawalCount)this.#incrementTechnical('withdrawnPositions',withdrawalCount);
    if(this.#uncertainSince===null||timeMs>MAX_AUDIO_MS)return;
    const duration=timeMs-this.#uncertainSince;
    if(!this.latestVerse)this.#technical.initialAcquisitionMs=Math.round(duration);
    else if(duration>=RECOVERY_GUIDANCE_MS){
      this.#incrementTechnical('recoveries');
      this.#technical.longestRecoveryMs=Math.max(this.#technical.longestRecoveryMs??0,Math.round(duration));
    }
  }
  technicalSummary(){return {...this.#technical};}
  // Read once before the panel ends listening. Browsing can hide live
  // guidance but never changes the last direct observation.
  recoveryBookmark(){
    if(!this.#lastDirect||this.state!=='searching'||this.#uncertainSince===null||
       this.lastTime-this.#uncertainSince<RECOVERY_GUIDANCE_MS)return null;
    return {...this.#lastDirect};
  }
  trackingAdvice(){
    if(!this.follow||this.state!=='searching'||this.#uncertainSince===null)return null;
    const acquired=this.latestVerse!==null;
    const threshold=acquired?RECOVERY_GUIDANCE_MS:ACQUISITION_GUIDANCE_MS;
    return this.lastTime-this.#uncertainSince>=threshold?{kind:acquired?'recovering':'acquiring'}:null;
  }
  // The key space is bounded by the pinned word index. A withdrawal
  // invalidates old wrong-word evidence for that coordinate only. Omission
  // and passage flags do not require a directly tracked word.
  #withdrawnEvidence(e,loc){
    return e.errorClass==='wrong_word'&&
      e.timeMs<=(this.#withdrawalTimes.get(posKey(loc))??-1);
  }
  #superseded(e,loc){
    return e.state==='confirmed'&&this.#withdrawnEvidence(e,loc);
  }
  #reconcileWithdrawals(withdrawn,timeMs){
    if(!withdrawn.length)return;
    for(const loc of withdrawn)this.#withdrawalTimes.set(posKey(loc),timeMs);
    for(const [id,flag] of this.openFlags){
      if(!this.#superseded(flag,flag.location))continue;
      this.openFlags.delete(id);
      this.#reviewIndex=null;
    }
  }
  accept(e){
    if(!e||!Number.isFinite(e.timeMs)||e.timeMs<0)return false;
    if(e.referenceVersion!==undefined&&e.referenceVersion!=='ref-v3')return false;
    if(e.type==='position'){
      if(!['locked','lost','ambiguous','acquiring'].includes(e.state)||e.timeMs<this.lastTime)return false;
      if(this.#unmistakable(e)){const {spanHold:_,...settled}=e;e=settled;}
      if(e.state!=='locked'||e.hold||e.spanHold){
        this.#remember(e);
        this.#locate(e);
        this.lastTime=e.timeMs;this.state='searching';this.position=null;
        this.#incrementTechnical('uncertainEvents');
        if(e.timeMs>MAX_AUDIO_MS)this.#uncertainSince=null;
        else if(this.#uncertainSince===null)this.#uncertainSince=e.timeMs;
        return true;
      }
      // Invalid lock payloads must not advance the ordering watermark or
      // block later genuine callbacks. A held/lost event still advances it.
      if(!Array.isArray(e.observed)||e.observed.length!==1)return false;
      const candidate=e.observed[0],p=this.index.location(candidate?.word),confidence=candidate?.confidence;
      if(!p||!Number.isFinite(confidence)||confidence<=0||confidence>1)return false;
      // Preserve the original withdrawal field for the current chapter:
      // the pinned core prohibits opening-span credit on a withdrawal.
      const current=this.attempt(p.surah);
      // Each chapter has its own attempt, but the tracker acquired the
      // session only once. A later span may still carry an old origin.
      // Keep direct observations and withdrawals, including on relocation.
      const event=this.latestVerse&&candidate.span
        ? {...e,observed:[{...candidate,span:undefined}]} : e;
      if(!current.position(event))return false;
      const withdrawn=[...current.positionWithdrawals];
      // A V3 withdrawal may refer to an earlier chapter. Group by owner,
      // update each existing attempt once, and use only deletions actually
      // acknowledged by the existing core, not raw coordinate guesses.
      if(e.v===1&&e.referenceVersion==='ref-v3'&&Array.isArray(e.withdrawn)){
        const groups=new Map();
        for(const raw of e.withdrawn.slice(0,1000)){
          const loc=this.index.location(raw);
          if(!loc||loc.surah===p.surah||!this.attempts.has(loc.surah))continue;
          if(!groups.has(loc.surah))groups.set(loc.surah,[]);
          groups.get(loc.surah).push(loc);
        }
        for(const [surah,locations] of groups){
          const attempt=this.attempts.get(surah);
          attempt.position({...e,observed:[],withdrawn:locations});
          withdrawn.push(...attempt.positionWithdrawals);
        }
      }
      this.withdrawReportPoints(withdrawn);
      this.#reconcileWithdrawals(withdrawn,e.timeMs);
      for(const loc of withdrawn){
        const k=posKey(loc);this.#proof.delete(k);this.#weak.delete(k);
        if(this.#pending){for(const list of ['earlier','between'])this.#pending[list]=this.#pending[list].filter(x=>posKey(x)!==k);if(posKey(this.#pending.word)===k)this.#pending=null;}
      }
      const previous=this.#pending;this.#weigh(p,candidate,e);
      if(this.#pending!==previous)this.#settle(previous,p);
      this.#recordTechnicalLock(p,e.timeMs,withdrawn.length);
      this.lastTime=e.timeMs;this.#uncertainSince=null;this.position=p;this.provisional=this.probable=null;this.state='locked';this.lastDetectedPage=this.index.verse(p.surah,p.ayah).page;if(this.follow)this.page=this.lastDetectedPage;
      this.recordDetection(p);
      return true;
    }
    if(e.type!=='checker'||!ERROR_CLASSES.includes(e.errorClass)||
       !['confirmed','resolved','uncertain'].includes(e.state)||
       typeof e.id!=='string'||!e.id||e.id.length>160)return false;
    const loc=this.index.location(e.location);if(!loc)return false;
    if(this.#unsettled(e,loc)){
      if(this.#waiting.length<MAX_WAITING)this.#waiting.push(e);
      return false;
    }
    return this.#review(e,loc);
  }
  // While the reader moves to another passage, the engine keeps comparing
  // with the old one and reports mistakes in words never reached. A flag
  // ahead of a voice it has lost waits until the recitation gets there.
  #unsettled(e,loc){
    const last=this.#pending;
    if(!last||this.errorOwners.has(e.id)||this.errorOwners.size>=10000||!this.attempts.has(loc.surah))return false;
    const at=this.index.ordinal(loc),silent=e.timeMs-last.timeMs>SILENT_MS;
    return this.#waiting.some(x=>x.id===e.id)||(silent&&(loc.surah!==last.word.surah||at>this.index.ordinal(last.word)))||
      (this.#opened&&e.errorClass==='omitted_word'&&at>=this.#opened.from&&at<this.#opened.to);
  }
  // After each position: keep what the recitation has passed, drop what
  // belongs to a passage it has left. A few verses ahead is a skip to report.
  #settle(previous,p){
    const last=this.#pending;if(!last)return;
    const to=this.index.ordinal(p),moved=previous&&previous.start!==last.start&&last.start;
    let from=-1;
    if(moved){
      const old=this.index.ordinal(previous.word),start=this.index.ordinal(this.#place(last.start));
      const ahead=start>old&&p.surah===previous.word.surah&&p.ayah-previous.word.ayah<=SKIP_VERSES;
      const follows=start===old+1||(start<=old&&to>=old-OPENING_WORDS);
      if(!ahead&&!follows){
        from=start;this.#opened={from:start,to};
        for(const [id,flag] of this.openFlags){
          const at=this.index.ordinal(flag.location);
          if(flag.location.surah===previous.word.surah&&(at<start||at>to)&&(at>old||flag.timeMs>=previous.timeMs-SILENT_MS)){this.openFlags.delete(id);this.#reviewIndex=null;}
        }
      }
    }
    const waiting=this.#waiting;this.#waiting=[];
    for(const e of waiting){
      const loc=this.index.location(e.location),at=this.index.ordinal(loc);
      if(this.#opened&&e.errorClass==='omitted_word'&&at>=this.#opened.from&&at<this.#opened.to)continue;
      if(loc.surah===p.surah&&at<=to&&at>=from)this.#review(e,loc);
      else if(from<0)this.#waiting.push(e);
    }
  }
  #place(k){const [surah,ayah,word]=k.split(':').map(Number);return {surah,ayah,word};}
  #review(e,loc){
    const owner=posKey(loc)+':'+e.errorClass,previous=this.errorOwners.get(e.id);
    if(previous&&previous!==owner)return false;
    const attempt=this.attempts.get(loc.surah);
    // A correction can precede its confirmation, with or without a lock.
    // Scope that tentative watermark to the exact target and ID, not the
    // whole session or chapter. Only an accepted confirmed flag owns an ID.
    // Otherwise an unrelated tentative callback can steal a future flag or
    // exhaust the confirmed-owner budget during an extended reading.
    const key=owner+':'+e.id;
    if(!previous&&e.state!=='confirmed'){
      if(e.timeMs>(this.pendingCorrections.get(key)??-1)){
        this.pendingCorrections.delete(key);
        this.pendingCorrections.set(key,e.timeMs);
        if(this.pendingCorrections.size>2000)this.pendingCorrections.delete(this.pendingCorrections.keys().next().value);
      }
      return false;
    }
    if(this.#superseded(e,loc))return false;
    if(!attempt||e.timeMs<=(this.pendingCorrections.get(key)??-1))return false;
    if(!previous&&this.errorOwners.size>=10000){this.#reviewLimited=true;return false;}
    if(!attempt.checker(e))return false;
    this.pendingCorrections.delete(key);
    if(!previous)this.errorOwners.set(e.id,owner);
    // Map preserves first confirmation order across chapter switches.
    // A resolved flag loses its place. A later repeat is a new review.
    const wasOpen=this.openFlags.has(e.id),isOpen=e.state==='confirmed';
    if(isOpen)this.openFlags.set(e.id,attempt.errors.get(e.id));
    else this.openFlags.delete(e.id);
    // The owner (location and class) is immutable for a checker ID.
    // Repeated confirmations only update its timestamp, not display order.
    if(wasOpen!==isOpen)this.#reviewIndex=null;
    return true;
  }
  wordState(s,a,w){
    const loc={surah:s,ayah:a,word:w};
    if(this.#reviewSnapshot().words.has(posKey(loc)))return 'review';
    const here=this.position||this.provisional;
    if(here&&posKey(here)===posKey(loc))return 'current';
    const proof=this.#proof.get(posKey(loc));
    return proof?(proof==='retro'?'retro':'tracked'):'unseen';
  }
  issues(){return [...this.openFlags.values()];}
  // Collapse duplicate engine flags only for display. Keep the underlying
  // report and checker state unchanged. Added/skipped events are verse anchors,
  // not evidence of an exact extra word or the full extent of a skipped span.
  // Derive both indexes once per change of active membership, rather than
  // rebuilding the full review list on each live position or visible word.
  // Removing the earliest duplicate may change the display order, so every
  // membership change invalidates this private snapshot.
  #reviewSnapshot(){
    if(this.#reviewIndex)return this.#reviewIndex;
    const unique=new Map(),words=new Set();
    for(const e of this.issues()){
      const loc=this.index.location(e.location);
      if(!loc)continue;
      const row=reviewTarget(loc,e.errorClass);
      if(row.word!==null)words.add(posKey(loc));
      if(!unique.has(row.id))unique.set(row.id,row);
    }
    return this.#reviewIndex={words,rows:[...unique.values()]};
  }
  reviewRows(requestedPage=1){
    const snapshot=this.#reviewSnapshot();
    const total=snapshot.rows.length,pages=Math.max(1,Math.ceil(total/12));
    const page=Number.isSafeInteger(requestedPage)?Math.max(1,Math.min(pages,requestedPage)):1;
    const rows=snapshot.rows.slice((page-1)*12,page*12).map(row=>{
      const verse=this.index.verse(row.surah,row.ayah);
      return {...row,page:verse.page,referenceWord:row.word===null?null:verse.words[row.word-1]};
    });
    return {rows,total,page,pages};
  }
  // Calculate only for the stopped-session report, never per word/callback.
  // The core stores only flags whose confirmation was accepted. Group their
  // latest accepted states by review identity: a still-confirmed duplicate
  // wins over uncertainty, which wins over resolution. This describes the
  // engine's flag lifecycle, not independently verified learner corrections.
  reviewOutcome(){
    const priority={resolved:1,uncertain:2,confirmed:3},targets=new Map();
    for(const attempt of this.attempts.values())for(const e of attempt.errors.values()){
      const loc=this.index.location(e.location);
      if(!loc)continue;
      // Preserve the original checker history. A resolution at or before
      // an acknowledged coordinate withdrawal is also stale evidence;
      // report uncertainty until a newer accepted lifecycle event.
      const rank=this.#withdrawnEvidence(e,loc)?priority.uncertain:priority[e.state];
      if(!rank)continue;
      const {id}=reviewTarget(loc,e.errorClass);
      targets.set(id,Math.max(targets.get(id)||0,rank));
    }
    const result={remaining:0,resolved:0,uncertain:0,limited:this.#reviewLimited};
    for(const rank of targets.values()){
      if(rank===3)result.remaining++;
      else if(rank===2)result.uncertain++;
      else result.resolved++;
    }
    return result;
  }
  // Reused list buttons can move after a correction. Resolve their ID
  // against the currently displayed page at click time.
  reviewOffset(id,page){
    if(typeof id!=='string'||!Number.isSafeInteger(page)||page<1)return null;
    const {rows,page:actual}=this.reviewRows(page);
    if(actual!==page)return null;
    const index=rows.findIndex(row=>row.id===id);
    return index<0?null:(page-1)*12+index;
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
  // Snapshot of retained, non-withdrawn engine detections, not independent
  // evidence of what was recited. Exclude private word/order bookkeeping.
  // Never save this report to account, device history, analytics or a trace.
  sessionSummary(interrupted=false){
    return {runs:this.detectedRuns.map(({surah,first,last})=>({surah,first,last})),omitted:this.reportOmitted,reviewCount:this.openFlags.size,interrupted:interrupted===true};
  }

  subscribe(session,onChange){if(typeof session?.subscribe!=='function')throw Error('Invalid Tilawa session');return session.subscribe(e=>{if(this.accept(e))onChange?.(this);});}
}
