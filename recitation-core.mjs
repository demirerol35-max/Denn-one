// UI bookkeeping around Tilawa's public events. No microphone or model code.
export const RECITATION_BUILD='V335';
const TRACKING_RECOVERY_MS=1500;
// Conservative UX threshold; not a calibrated model parameter or a silence timer.
const TRACKING_ACQUISITION_MS=4000;
export const MODES = ['reading', 'memorization', 'exam', 'teacher'];
export const ERROR_CLASSES = ['wrong_word', 'omitted_word', 'skipped_passage', 'added_word'];
export const HISTORY_KEY = 'deen-recitation-history-v1';
// Word counts are linked to live results in memory only, never raw audio.
const hafizAttemptCounts=new WeakMap();
// Rounding an incomplete long passage must never imply a perfect result.
const percentage = (n, total) => n === total ? 100 : Math.min(99, Math.round(100 * n / total));
const keyOf = ref => `${ref.ayah}:${ref.word}`;
const unwrap = ref => ref && typeof ref.word === 'object' ? ref.word : ref;

// Keep the edition's display text intact. Only spoken words get coordinates
// in Tilawa ref-v2. Standalone pause/section marks stay with their neighbours.
const openingForms=['بسم','الله','الرحمن','الرحيم'];
const unvowelled=word=>word.replace(/[\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu,'').replace(/ٱ/g,'ا');
const joinedAfter=new Map([['2:181',3],['8:6',4],['13:37',8]]);
export function practiceVerse(surah,ayah,text){
 const pieces=text.trim().match(/\S+\s*/gu)||[];
 const words=[];
 let prefix='';
 if(surah>1&&surah<=114&&surah!==9&&ayah===1&&pieces.length>4&&
    openingForms.every((form,i)=>unvowelled(pieces[i].trim())===form)){
  prefix=pieces.splice(0,4).join('');
 }
 const joint=joinedAfter.get(surah+':'+ayah);
 for(const piece of pieces){
  if(/^[\u06d6-\u06ed]+$/u.test(piece.trim())){
   if(words.length)words[words.length-1]+=piece;
   else prefix+=piece;
   continue;
  }
  // In three ayat this edition prints ba'da and ma together. Keep the
  // original glyphs adjacent while giving both their reference position.
  if(joint===words.length+1&&unvowelled(piece.trim())==='بعدما'){
   const at=piece.indexOf('م');
   words.push(piece.slice(0,at),piece.slice(at));
  }else words.push(piece);
 }
 return {prefix,words};
}
export function validRef(value, surah, counts, from = 1, to = counts.length) {
  const ref = unwrap(value);
  if (!ref || typeof ref !== 'object') return null;
  const { ayah, word } = ref;
  if (ref.surah !== surah || !Number.isInteger(ayah) || ayah < from || ayah > to ||
      !Number.isInteger(word) || word < 1 || word > (counts[ayah - 1] || 0)) return null;
  return { surah, ayah, word };
}
export function selectPassage({ surah, counts, from, to, mode = 'memorization', prompt = 'start', random = Math.random }) {
  if (!Number.isInteger(surah) || surah < 1 || surah > 114 || !Array.isArray(counts) || !counts.length ||
      counts.some(n => !Number.isInteger(n) || n < 1 || n > 1000) || !MODES.includes(mode) ||
      !Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to > counts.length || from > to) throw new Error('invalidRange');
  let cueAyah = null;
  if (mode === 'exam' || mode === 'teacher') {
    if (prompt === 'random') from += Math.min(to - from, Math.floor(Math.max(0, Math.min(1, random())) * (to - from + 1)));
    if (prompt === 'continue') {
      if (from >= to) throw new Error('continueRange');
      cueAyah = from++;
    }
  }
  return { surah, from, to, mode, cueAyah };
}
export class RecitationAttempt {
  constructor({ surah, counts, from = 1, to = counts.length, mode = 'reading', cueAyah = null, assignment = null, now = Date.now(), id = globalThis.crypto?.randomUUID?.() || String(now), traceEnabled = true }) {
    selectPassage({ surah, counts, from, to, mode });
    const remoteAssignment = assignment === null ? null : assignmentFields(assignment);
    if (remoteAssignment) {
      selectPassage({...remoteAssignment,counts,mode:'teacher',random:()=>0});
      if(mode!=='teacher'||!matchingRange(remoteAssignment,{surah,from,to,cueAyah})) throw new Error('invalidAssignment');
    }
    Object.assign(this, { surah, counts: [...counts], from, to, mode, cueAyah, id, startedAt: now });
    this.remoteAssignment = remoteAssignment ? Object.freeze(remoteAssignment) : null;
    this.recognized = new Set(); this.hints = new Set(); this.errors = new Map(); this.lastPosition = null; this.finished = null;
    this.lastPositionTimeMs = -Infinity;
    this.startedLock=false; this.openingEnd=null; this.v3AcceptedLock=false;
    this.positionAdditions=[]; this.positionWithdrawals=[];
    this.trackingLocked=false; this.trackingGap=null; this.trackingObserved=false;
    this.trackingUncertainAt=null;
    this.acquisitionGap=null;this.acquisitionUncertainAt=null;
    this.trackingRecoveries=0; this.trackingLongestMs=0;
    this.unseenWithdrawals = new Map();
    this.total = counts.slice(from - 1, to).reduce((a, b) => a + b, 0);
    // Free Mushaf is unscored and must not consume a consented passage trace.
    if(traceEnabled)beginBetaTrace(this);
  }
  locate(ref) { return validRef(ref, this.surah, this.counts, this.from, this.to); }
  position(event) {
    this.positionAdditions=[]; this.positionWithdrawals=[];
    if (this.finished || event?.type !== 'position' ||
        !['locked','lost','ambiguous','acquiring'].includes(event.state)) return null;
    // The pinned Tilawa SDK timestamps events in audio milliseconds. A newer
    // loss/hold is still a position event: an older lock must not reveal or
    // count a word after it. Equal-frame events and real later repetitions
    // are allowed; never order by Quran coordinates. Legacy events without
    // a timestamp retain arrival-order compatibility.
    if (event.timeMs !== undefined) {
      if (!Number.isFinite(event.timeMs) || event.timeMs < 0 ||
          event.timeMs < this.lastPositionTimeMs) return null;
      this.lastPositionTimeMs = event.timeMs;
    }
    // V3 can explicitly withdraw a declared opening that was assigned to the wrong ayah.
    if(event.v===1&&event.referenceVersion==='ref-v3'&&Number.isFinite(event.timeMs)&&event.timeMs>=0&&event.state==='locked'&&!event.hold&&!event.spanHold&&Array.isArray(event.withdrawn)){
      for(const value of event.withdrawn.slice(0,1000)){
        const ref=this.locate(value);
        if(ref&&this.recognized.delete(keyOf(ref))){this.positionWithdrawals.push(ref);if(this.lastPosition&&keyOf(this.lastPosition)===keyOf(ref))this.lastPosition=null;}
      }
    }
    const initial=!this.startedLock;
    if(event.state==='locked')this.startedLock=true;
    if (event.state !== 'locked' || event.hold || event.spanHold) {
      // Only explicit, timestamped tracker uncertainty. Before the first
      // valid lock it can inform the learner, but never count as a recovery.
      // No inference from elapsed wall-clock time, silence or missing events.
      if(Number.isFinite(event.timeMs)&&event.timeMs<=86400000){
        if(this.trackingLocked){
          if(this.trackingGap===null)this.trackingGap=event.timeMs;
          this.trackingUncertainAt=event.timeMs;
        }else if(!this.lastPosition){
          if(this.acquisitionGap===null)this.acquisitionGap=event.timeMs;
          this.acquisitionUncertainAt=event.timeMs;
        }
      }
      recordBetaTrace(this,event,{type:'position',state:event.hold||event.spanHold?'hold':event.state});
      return null;
    }
    // The local aligner can emit a lock even when the candidate fit is zero.
    // Keep older coordinate-only callbacks, but never accept contradictory
    // candidates or explicit zero/invalid confidence as positive evidence.
    if(!Array.isArray(event.observed)||event.observed.length!==1)return null;
    const candidate=event.observed[0],confidence=candidate?.confidence;
    if(confidence!==undefined&&(!Number.isFinite(confidence)||confidence<=0||confidence>1))return null;
    const observed = this.locate(candidate?.word);
    if (!observed) return null;
    if (this.mode !== 'reading') {
      const expected = this.locate(event.expected);
      if (!expected || keyOf(expected) !== keyOf(observed)) return null;
    }
    const v3=event.v===1&&event.referenceVersion==='ref-v3';
    const firstV3=v3&&!this.v3AcceptedLock;
    if(v3)this.v3AcceptedLock=true;
    if(Number.isFinite(event.timeMs)&&event.timeMs<=86400000){
      this.trackingObserved=true;
      if(this.trackingGap!==null){
        const elapsed=event.timeMs-this.trackingGap;
        // Compare the actual audio duration; round only the saved diagnostic.
        if(elapsed>=TRACKING_RECOVERY_MS){
          this.trackingRecoveries=Math.min(100000,this.trackingRecoveries+1);
          this.trackingLongestMs=Math.max(this.trackingLongestMs,Math.round(elapsed));
        }
      }
      this.trackingLocked=true;
    }else this.trackingLocked=false;
    // Untimestamped valid locks still preserve legacy scoring, but cannot
    // establish a measured recovery or be used to time a subsequent gap.
    this.trackingGap=null;this.trackingUncertainAt=null;
    this.acquisitionGap=null;this.acquisitionUncertainAt=null;
    recordBetaTrace(this,event,{type:'position',state:'locked',ayah:observed.ayah,word:observed.word});
    // The pinned SDK waits for several phonemes before its first lock.
    // Only the initial acquisition describes a fresh alignment. Later spans
    // can start at an old origin even after skipped or relocated words.
    const include=ref=>{
      const key=keyOf(ref);
      if(!this.recognized.has(key)){
        this.recognized.add(key);
        this.positionAdditions.push(ref);
      }
    };
    this.openingEnd=null;
    const practice=this.mode==='reading'||this.mode==='memorization';
    const start=this.locate(candidate.span?.start),end=this.locate(candidate.span?.end);
    const expected=this.locate(event.expected);
    const anchored=Number.isFinite(event.timeMs)&&event.timeMs>0&&!event.relocated&&
      start?.word===1&&end&&keyOf(end)===keyOf(observed)&&
      expected&&keyOf(expected)===keyOf(observed);
    // SDK V3 reports the complete acquisition span, not just its end.
    // Accept only its first usable, locked, bounded onset in practice. The
    // limits mirror the pinned tracker (minimum lock confidence 0.08,
    // maximum cost and phoneme error rate 0.35); they are NOT tajwid grades.
    // No invented words outside the declared span; later spans can be stale.
    if(firstV3&&practice&&anchored&&(!event.withdrawn||event.withdrawn.length===0)&&
       (this.mode==='reading'||start.ayah===this.from)&&
       (end.ayah===start.ayah||end.ayah===start.ayah+1)&&
       confidence>=0.08&&Number.isFinite(candidate.cost)&&candidate.cost>=0&&candidate.cost<=0.35&&
       Number.isFinite(candidate.per)&&candidate.per>=0&&candidate.per<=0.35){
      const length=(end.ayah===start.ayah?end.word:this.counts[start.ayah-1]+end.word);
      // A short positive span may cross the immediate verse boundary,
      // as happens during the initial acquisition of Al-Fatiha.
      if(length>=2&&length<=8){
        if(end.ayah===start.ayah)this.openingEnd=end.word;
        for(let ayah=start.ayah;ayah<=end.ayah;ayah++){
          const last=ayah===end.ayah?end.word:this.counts[ayah-1];
          for(let word=1;word<=last;word++)include({surah:this.surah,ayah,word});
        }
      }
    // Preserve the exact legacy and exam policy: no relaxed span credit
    // in scored examinations, and no hints drawn from either path.
    }else if(initial&&event.v===1&&(event.referenceVersion==='ref-v2'||(v3&&!practice))&&
       anchored&&confidence===1&&candidate.cost===0&&candidate.per===0&&
       start.ayah===this.from&&observed.ayah===this.from&&observed.word>=2&&observed.word<=8){
      this.openingEnd=observed.word;
      for(let word=1;word<observed.word;word++)include({surah:this.surah,ayah:this.from,word});
    }
    include(observed); this.lastPosition = observed;
    return observed;
  }
  // No wall-clock inference and no location disclosure in exams.
  trackingGuidance(){
    if(this.finished)return null;
    if(!this.lastPosition&&this.acquisitionGap!==null&&this.acquisitionUncertainAt!==null&&
       this.acquisitionUncertainAt-this.acquisitionGap>=TRACKING_ACQUISITION_MS)return {kind:'acquiring'};
    if(this.trackingGap===null||this.trackingUncertainAt===null||
       this.trackingUncertainAt-this.trackingGap<TRACKING_RECOVERY_MS||!this.lastPosition)return null;
    if(this.mode==='exam'||this.mode==='teacher')return {kind:'exam'};
    return {kind:'practice',surah:this.lastPosition.surah,ayah:this.lastPosition.ayah};
  }
  checker(event) {
    if (this.finished || event?.type !== 'checker' || !ERROR_CLASSES.includes(event.errorClass) ||
        typeof event.id !== 'string' || !event.id || event.id.length > 160 ||
        !['confirmed', 'resolved', 'uncertain'].includes(event.state)) return false;
    const location = this.locate(event.location);
    if (!location) return false;
    // An explicitly invalid audio timestamp is not an untimestamped legacy
    // event. Reject it instead of allowing a malformed callback to change
    // an already confirmed or corrected result.
    if (event.timeMs !== undefined &&
        (!Number.isFinite(event.timeMs) || event.timeMs < 0)) return false;
    const previous = this.errors.get(event.id);
    // A checker ID identifies one flag, not a different Quran word or class.
    if(previous&&(keyOf(previous.location)!==keyOf(location)||previous.errorClass!==event.errorClass))return false;
    const timeMs = event.timeMs ?? previous?.timeMs ?? 0;
    if (previous && timeMs < previous.timeMs) return false;
    // The engine can withdraw a tentative flag before the application
    // ever displays it. Keep a bounded, session-local timestamp watermark
    // without recording it as a learner error or awarding a correction.
    const unseen = this.unseenWithdrawals.get(event.id);
    if (!previous && unseen !== undefined && event.timeMs !== undefined &&
        timeMs <= unseen) return false;
    if (!previous && event.state !== 'confirmed') {
      if (event.timeMs !== undefined) {
        this.unseenWithdrawals.delete(event.id);
        this.unseenWithdrawals.set(event.id,timeMs);
        if(this.unseenWithdrawals.size>2000)
          this.unseenWithdrawals.delete(this.unseenWithdrawals.keys().next().value);
      }
      return false;
    }
    // Same-frame confirmation cannot resurrect a withdrawn or corrected
    // flag. A resolved flag also takes precedence over same-frame uncertainty.
    // Later events may reopen it; untimestamped legacy events keep arrival order.
    if (previous && event.timeMs !== undefined && timeMs === previous.timeMs &&
        ((previous.state === 'resolved' && event.state !== 'resolved') ||
         (previous.state === 'uncertain' && event.state === 'confirmed'))) return false;
    this.unseenWithdrawals.delete(event.id);
    this.errors.set(event.id, { id: event.id, errorClass: event.errorClass, state: event.state, location, timeMs,
      selfCorrected: event.state === 'resolved' });
    recordBetaTrace(this,event,{type:'checker',state:event.state,errorClass:event.errorClass,ayah:location.ayah,word:location.word});
    return true;
  }
  hint(value) {
    const location = this.locate(value);
    if (this.finished || !location) return false;
    this.hints.add(keyOf(location)); return true;
  }
  summary() {
    const errors = [...this.errors.values()];
    const active = errors.filter(e => e.state === 'confirmed');
    const penalized = new Set([...this.hints, ...active.map(e => keyOf(e.location))]);
    const correct = [...this.recognized].filter(key => !penalized.has(key)).length;
    // Added words are anchored to a reference location, but that anchor
    // alone does not demonstrate that the expected word was attempted.
    // Keep the error and its existing scoring penalty, without inflating
    // passage completion. A genuine later position can cover the anchor.
    const covered = new Set([...this.recognized, ...active
      .filter(e => e.errorClass !== 'added_word').map(e => keyOf(e.location))]).size;
    const evidence = this.recognized.size > 0 || active.length > 0;
    return { total: this.total, recognized: this.recognized.size, coverage: percentage(this.recognized.size, this.total),
      score: evidence ? percentage(correct, this.total) : null, complete: covered === this.total,
      hints: this.hints.size, errors, activeErrors: active.length,
      corrections: errors.filter(e => e.selfCorrected && e.state === 'resolved').length };
  }
  finish(reason = 'stopped', now = Date.now()) {
    if (!this.finished) this.finished = { id: this.id, surah: this.surah, from: this.from, to: this.to,
      mode: this.mode, cueAyah: this.cueAyah, startedAt: this.startedAt, endedAt: now,
      durationMs: Math.max(0, now - this.startedAt), reason, ...this.summary(), teacher: null,
      ...(this.trackingObserved&&this.mode!=='teacher'?{tracking:{recoveries:this.trackingRecoveries,longestMs:this.trackingLongestMs}}:{}),
      ...(this.remoteAssignment ? {remoteAssignment:{...this.remoteAssignment}} : {}) };
    finishBetaTrace(this,this.finished.reason);
    hafizAttemptCounts.set(this.finished,this.counts.slice());
    return this.finished;
  }
}
function validTracking(value){
 return value&&Number.isInteger(value.recoveries)&&value.recoveries>=0&&value.recoveries<=100000&&
  Number.isInteger(value.longestMs)&&value.longestMs>=0&&value.longestMs<=86400000&&
  (value.recoveries===0?value.longestMs===0:value.longestMs>=TRACKING_RECOVERY_MS);
}
function isResult(r) {
  return r && typeof r.id === 'string' && r.id.length > 0 && r.id.length <= 160 && MODES.includes(r.mode) &&
    Number.isInteger(r.surah) && r.surah >= 1 && r.surah <= 114 && Number.isInteger(r.from) && r.from >= 1 &&
    Number.isInteger(r.to) && r.to >= r.from && r.to <= 286 && Number.isFinite(r.startedAt) &&
    Number.isFinite(r.endedAt) && r.endedAt >= r.startedAt && Number.isFinite(r.durationMs) && r.durationMs >= 0 &&
    Number.isInteger(r.total) && r.total > 0 && Number.isInteger(r.recognized) && r.recognized >= 0 && r.recognized <= r.total &&
    (r.score === null || Number.isInteger(r.score) && r.score >= 0 && r.score <= percentage(r.recognized,r.total)) &&
    (r.tracking===undefined||validTracking(r.tracking)) &&
    (r.selfAssessment===undefined||(selfAssessmentEligible(r)&&SELF_ASSESSMENTS.includes(r.selfAssessment))) &&
    (r.remoteAssignment == null || (r.mode==='teacher' && validAssignment(r.remoteAssignment) && matchingRange(r.remoteAssignment,r))) &&
    Number.isInteger(r.hints) && r.hints >= 0 && r.hints <= r.total && Array.isArray(r.errors) && r.errors.length <= 2000 &&
    r.errors.every(e => e && typeof e.id === 'string' && ERROR_CLASSES.includes(e.errorClass) &&
      ['confirmed','resolved','uncertain'].includes(e.state) &&
      (e.disputed===undefined||(e.disputed===true&&e.state==='confirmed'&&['memorization','exam'].includes(r.mode))) && e.location?.surah === r.surah &&
      Number.isInteger(e.location.ayah) && e.location.ayah >= r.from && e.location.ayah <= r.to &&
      Number.isInteger(e.location.word) && e.location.word >= 1 && e.location.word <= 1000);
}
// Preserve tracker evidence and the original score. An unobserved word is
// insufficient evidence, not proof of an error. This policy is provisional
// until real, annotated acoustic recordings are available.
const activeReviewFlag=e=>e.state==='confirmed'&&e.disputed!==true;
const cleanEvidence=r=>r?.complete===true&&r.recognized===r.total&&r.score===100&&r.hints===0&&Array.isArray(r.errors)&&r.errors.length===0;
// A dispute identifies a specific tracker position. Scheduling groups
// passage skips and additions at verse level because the anchor can move.
const flagPosition=e=>e.errorClass+':'+e.location.ayah+':'+e.location.word;
const reviewWord=e=>e.errorClass==='added_word'||e.errorClass==='skipped_passage'?null:e.location.word;
const reviewPoint=e=>e.errorClass+':'+e.location.ayah+':'+(reviewWord(e)??'verse');
export function classifyAttempt(r,{prior=[],maxUnobserved=0.10}={}){
 const answer=(grade,reason,targets=[])=>({grade,reason,targets});
 if(!isResult(r)||!['memorization','exam'].includes(r.mode)||r.score===null||
    !['stopped','completed'].includes(r.reason))return answer('unassessed','not-assessed');
 if(!Number.isFinite(maxUnobserved)||maxUnobserved<0||maxUnobserved>1)maxUnobserved=0.10;
 const unobserved=(r.total-r.recognized)/r.total;
 const active=[...new Map(r.errors.filter(activeReviewFlag).map(e=>[reviewPoint(e),e])).values()];
 if(r.hints>0)return answer('again','hint',Array.from({length:r.to-r.from+1},(_,i)=>r.from+i));
 if(unobserved>maxUnobserved)return answer('inconclusive','tracker-coverage');
 if(active.length>=2)return answer('again','multiple-points',[...new Set(active.map(e=>e.location.ayah))].sort((a,b)=>a-b));
 if(active.length===1){
  const [e]=active;
  const previous=distinctSessions(Array.isArray(prior)?prior:[]).filter(p=>p.id!==r.id&&p.surah===r.surah&&
   ['memorization','exam'].includes(p.mode)&&['stopped','completed'].includes(p.reason)&&p.endedAt<r.startedAt&&
   p.from<=e.location.ayah&&p.to>=e.location.ayah&&p.score!==null).sort(compareHafiz);
  // A clean later attempt resets earlier flags for that verse. Overlapping
  // attempts and duplicate checker IDs do not establish repetition.
  const cleanAt=previous.filter(cleanEvidence).at(-1)?.startedAt??-Infinity;
  const repeated=previous.some(p=>p.endedAt>=cleanAt&&
   (p.total-p.recognized)/p.total<=maxUnobserved&&p.errors.some(x=>activeReviewFlag(x)&&reviewPoint(x)===reviewPoint(e)));
  return repeated?answer('again','repeated-point',[e.location.ayah]):answer('hard','single-flag-to-verify');
 }
 if(cleanEvidence(r))return answer('good','clean');
 return answer('hard',r.errors.some(e=>e.disputed===true)?'disputed':'self-corrected-or-partial');
}
export function readHistory(storage) {
  try { const data = JSON.parse(storage.getItem(HISTORY_KEY) || 'null'); return data?.version === 1 && Array.isArray(data.sessions) ? data.sessions.filter(isResult).slice(-200) : []; }
  catch { return []; }
}
export function saveResult(storage, result) {
  if (!isResult(result)) return false;
  try {
    const raw=JSON.parse(storage.getItem(HISTORY_KEY)||'null');
    const hafiz=normalizeHafizCheckpoints(raw?.hafiz);
    const spaced=normalizeSpacedCheckpoints(raw?.spaced);
    const transitions=normalizeTransitionCheckpoints(raw?.transitions);
    const sessions = readHistory(storage).filter(r => r.id !== result.id); sessions.push(result);
    const counts=hafizAttemptCounts.get(result);
    if(counts&&['memorization','exam'].includes(result.mode)){
     const previous=hafiz.find(row=>row.surah===result.surah);
     const state=advanceHafiz(sessions,{surah:result.surah,counts},previous);
     if(state?.last){
      const index=hafiz.findIndex(row=>row.surah===result.surah);
      if(index<0)hafiz.push(state);else hafiz[index]=state;
     }
    }
    const references=hafiz.map(row=>({surah:row.surah,counts:row.counts}));
    if(counts&&result.mode==='memorization'){
     const index=references.findIndex(r=>r.surah===result.surah);
     const entry={surah:result.surah,counts};
     if(index<0)references.push(entry);else references[index]=entry;
    }
    const updatedSpaced=updateSpacedCheckpoints(spaced,sessions,references);
    const transitionRefs=references.slice();
    if(counts&&result.mode==='exam'&&result.cueAyah!=null){
     const index=transitionRefs.findIndex(r=>r.surah===result.surah);
     const entry={surah:result.surah,counts};
     if(index<0)transitionRefs.push(entry);else transitionRefs[index]=entry;
    }
    const updatedTransitions=updateTransitionCheckpoints(transitions,sessions,transitionRefs);
    storage.setItem(HISTORY_KEY, JSON.stringify({ version: 1, sessions: sessions.slice(-200),...(hafiz.length?{hafiz}:{}),...(updatedSpaced.length?{spaced:updatedSpaced}:{}),...(updatedTransitions.length?{transitions:updatedTransitions}:{}) })); return true;
  } catch { return false; }
}
export function teacherReview(result, outcome, note, now = Date.now()) {
  if (!isResult(result) || result.mode !== 'teacher' || !['validated','review'].includes(outcome) || result.score === null) throw new Error('invalidReview');
  return { ...result, teacher: { outcome, note: String(note).slice(0, 2000), reviewedAt: now } };
}
const dayKey = time => { const d = new Date(time); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
function distinctSessions(sessions) {
  // A repeated attempt ID is one session, even in a restored history.
  // Keep the last valid record, consistent with saveResult's replacement rule.
  const byId = new Map();
  for (const result of sessions.filter(isResult)) {
    byId.delete(result.id);
    byId.set(result.id,result);
  }
  return [...byId.values()];
}
export function progression(sessions, now = Date.now()) {
  const valid = distinctSessions(sessions).filter(r=>r.endedAt<=now&&['stopped','completed'].includes(r.reason));
  const today = dayKey(now), todaySessions = valid.filter(r => dayKey(r.startedAt) === today);
  const scored = valid.filter(r => r.score !== null);
  const days = new Set(scored.map(r => dayKey(r.startedAt))); let streak = 0; const d = new Date(now);
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate()-1);
  while (days.has(dayKey(d.getTime()))) { streak++; d.setDate(d.getDate()-1); }
  const review = new Map();
  for (const r of valid) {
    // Recurrence means the number of sessions with this review point,
    // not the number of checker IDs emitted during one session.
    const seen = new Set();
    for (const e of r.errors) if (activeReviewFlag(e)) {
      const key = r.surah+':'+reviewPoint(e);
      if (seen.has(key)) continue;
      seen.add(key);
      const old = review.get(key);
      const latest = !old || r.endedAt >= old.lastAt ? e : old;
      review.set(key, { ...latest, count: (old?.count || 0)+1, lastAt: Math.max(old?.lastAt ?? r.endedAt,r.endedAt) });
    }
  }
  return { sessions: valid.length, minutes: Math.round(valid.reduce((n,r)=>n+r.durationMs,0)/60000),
    average: scored.length ? Math.round(scored.reduce((n,r)=>n+r.score,0)/scored.length) : null,
    todayWords: todaySessions.reduce((n,r)=>n+r.recognized,0), streak,
    review: [...review.values()].sort((a,b)=>b.count-a.count || b.lastAt-a.lastAt),
    recent: valid.slice(-7).map(r => ({ id:r.id, score:r.score, endedAt:r.endedAt })) };
}


// A daily target measures distinct, fully recognized verses in local sessions.
export const DAILY_VERSE_GOAL_KEY='deen-recitation-daily-verse-goal-v1';
export function readDailyVerseGoal(storage){
  try{
    const raw=storage.getItem(DAILY_VERSE_GOAL_KEY);
    return /^(?:[1-9]|10)$/.test(raw??'')?Number(raw):3;
  }catch{return 3;}
}
export function saveDailyVerseGoal(storage,target){
  if(!Number.isInteger(target)||target<1||target>10)return false;
  try{storage.setItem(DAILY_VERSE_GOAL_KEY,String(target));return true;}catch{return false;}
}
function completedVerseDays(sessions,now){
  const days=new Map();
  for(const r of distinctSessions(sessions)){
    if(r.mode!=='memorization'||r.from!==r.to||classifyAttempt(r).grade!=='good'||r.endedAt>now)continue;
    const day=dayKey(r.endedAt),verses=days.get(day)||new Set();
    verses.add(r.surah+':'+r.from);
    days.set(day,verses);
  }
  return days;
}
const goalTarget=target=>Number.isInteger(target)&&target>=1&&target<=10?target:3;
export function dailyVerseProgress(sessions,{target=3,now=Date.now()}={}){
  target=goalTarget(target);
  const done=completedVerseDays(sessions,now).get(dayKey(now))?.size??0;
  return {target,done,remaining:Math.max(0,target-done),percent:Math.min(100,Math.floor(100*done/target)),reached:done>=target};
}
// Suggest the first verse not already counted today, within the loaded text.
// This is a practice suggestion, not a claim that earlier verses are memorized.
export function dailySurahProgress(sessions,{surah,counts,now=Date.now()}={}){
  if(!Number.isInteger(surah)||surah<1||surah>114||!Array.isArray(counts)||!counts.length||
     counts.length>286||counts.some(n=>!Number.isInteger(n)||n<1||n>1000))return null;
  const completed=completedVerseDays(sessions,now).get(dayKey(now))||new Set();
  const verses=counts.map((_,i)=>({ayah:i+1,done:completed.has(surah+':'+(i+1))}));
  const done=verses.filter(v=>v.done).length;
  return {surah,total:verses.length,done,remaining:verses.length-done,verses};
}
export function nextDailyVerse(sessions,{surah,counts,now=Date.now()}={}){
  const progress=dailySurahProgress(sessions,{surah,counts,now});
  const next=progress?.verses.find(v=>!v.done);
  return next?{surah,ayah:next.ayah}:null;
}
// Seven local calendar days, including today. Calendar arithmetic avoids
// incorrectly crossing dates during a daylight-saving transition.
export function weeklyVerseProgress(sessions,{target=3,now=Date.now()}={}){
  target=goalTarget(target);
  const completed=completedVerseDays(sessions,now),days=[];
  const date=new Date(now);date.setHours(12,0,0,0);date.setDate(date.getDate()-6);
  for(let i=0;i<7;i++){
    const day=dayKey(date.getTime()),done=completed.get(day)?.size??0;
    days.push({day,date:date.getTime(),done,reached:done>=target,today:i===6});
    date.setDate(date.getDate()+1);
  }
  return {target,days,total:days.reduce((n,d)=>n+d.done,0),activeDays:days.filter(d=>d.done>0).length,reachedDays:days.filter(d=>d.reached).length};
}

// Exam statistics stay separate from assisted training and teacher assessment.
export function examProgress(sessions,{surah=null}={}){
  const valid=distinctSessions(sessions).filter(r=>r.mode==='exam'&&(surah===null||r.surah===surah));
  const assessed=valid.filter(r=>r.score!==null&&['stopped','completed'].includes(r.reason));
  const recent=assessed.slice().sort((a,b)=>b.endedAt-a.endedAt||b.startedAt-a.startedAt||a.id.localeCompare(b.id));
  const clean=assessed.filter(r=>classifyAttempt(r).grade==='good');
  return {attempts:valid.length,assessed:assessed.length,unassessed:valid.length-assessed.length,
    clean:clean.length,average:assessed.length?Math.round(assessed.reduce((n,r)=>n+r.score,0)/assessed.length):null,
    latest:recent.length?recent[0].score:null};
}

// A review recommendation is based on historical confirmed events, not
// a diagnosis of a learner's current ability. Group distinct points by verse.
export function reviewPlan(sessions,{limit=10,surah=null}={}){
  if(surah!==null&&(!Number.isInteger(surah)||surah<1||surah>114))return [];
  const n=Number.isInteger(limit)?Math.max(0,Math.min(30,limit)):10;
  const valid=distinctSessions(sessions);
  const practiced=new Map();
  // Only a later, complete, single-verse memorization attempt with no
  // hints or checker events can defer a historical priority. This is
  // evidence from the local tracker, not certification of tajwid.
  for(const r of valid){
    if(r.mode!=='memorization'||r.from!==r.to||classifyAttempt(r).grade!=='good')continue;
    const key=r.surah+':'+r.from;
    practiced.set(key,Math.max(practiced.get(key)??-Infinity,r.startedAt));
  }
  const grouped=new Map();
  for(const item of progression(valid).review){
    const {surah,ayah}=item.location,key=surah+':'+ayah;
    const row=grouped.get(key)||{surah,ayah,points:0,recurrence:0,lastAt:0};
    row.points++;
    row.recurrence=Math.max(row.recurrence,item.count);
    row.lastAt=Math.max(row.lastAt,item.lastAt);
    grouped.set(key,row);
  }
  return [...grouped.values()].filter(row=>(surah===null||row.surah===surah)&&(practiced.get(row.surah+':'+row.ayah)??-Infinity)<=row.lastAt)
    .sort((a,b)=>b.recurrence-a.recurrence||b.points-a.points||b.lastAt-a.lastAt||a.surah-b.surah||a.ayah-b.ayah).slice(0,n);
}

// Draw only from visible review priorities in the loaded chapter.
export function chooseReviewExam(rows,{surah,counts,random=Math.random}={}){
  if(!Number.isInteger(surah)||surah<1||surah>114||!Array.isArray(counts)||!counts.length||
     counts.length>286||counts.some(n=>!Number.isInteger(n)||n<1||n>1000))return null;
  const candidates=[...new Set(rows.filter(r=>r?.surah===surah&&Number.isInteger(r.ayah)&&r.ayah>=1&&r.ayah<=counts.length).map(r=>r.ayah))];
  if(!candidates.length)return null;
  const draw=random();
  if(!Number.isFinite(draw)||draw<0||draw>1)return null;
  const ayah=candidates[Math.min(candidates.length-1,Math.floor(draw*candidates.length))];
  return {surah,ayah};
}

// Portable, user-initiated remote exam exchange. No identity, audio, transcript,
// device identifiers, server calls or claims of authenticated teacher identity.
// These JSON packets are not encrypted or signed.
const EXCHANGE_MAX = 32768;
const EXCHANGE_ID = /^[a-f0-9]{32}$/;
const PROMPTS = ['start','continue','random'];
function validAssignment(a) {
  return a && a.version === 1 && a.kind === 'deen-exam-assignment' &&
    typeof a.assignmentId === 'string' && EXCHANGE_ID.test(a.assignmentId) &&
    Number.isInteger(a.surah) && a.surah >= 1 && a.surah <= 114 &&
    Number.isInteger(a.from) && Number.isInteger(a.to) &&
    a.from >= 1 && a.to >= a.from && a.to <= 286 &&
    PROMPTS.includes(a.prompt) && (a.prompt !== 'continue' || a.from < a.to) &&
    (a.encrypted === undefined || typeof a.encrypted === 'boolean');
}
function assignmentFields(a) {
  if (!validAssignment(a)) throw new Error('invalidAssignment');
  return {version:1,kind:'deen-exam-assignment',assignmentId:a.assignmentId,
    surah:a.surah,from:a.from,to:a.to,prompt:a.prompt,...(a.encrypted===true?{encrypted:true}:{})};
}
export function createRemoteAssignment({surah,counts,from,to,prompt='start',encrypted=false}, cryptoSource=globalThis.crypto) {
  if (!PROMPTS.includes(prompt)) throw new Error('invalidAssignment');
  // Validate against the loaded Quran text without drawing the random starting verse yet.
  selectPassage({surah,counts,from,to,mode:'teacher',prompt,random:()=>0});
  if (!cryptoSource?.getRandomValues) throw new Error('randomUnavailable');
  const bytes=cryptoSource.getRandomValues(new Uint8Array(16));
  const assignmentId=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  return assignmentFields({version:1,kind:'deen-exam-assignment',assignmentId,surah,from,to,prompt,encrypted});
}
function parseExchange(raw) {
  if (typeof raw !== 'string' || raw.length > EXCHANGE_MAX) throw new Error('invalidExchange');
  try { return JSON.parse(raw); } catch { throw new Error('invalidExchange'); }
}
export function exportRemoteAssignment(assignment) { return JSON.stringify(assignmentFields(assignment)); }
export function importRemoteAssignment(raw, counts) {
  const a=assignmentFields(parseExchange(raw));
  selectPassage({...a,counts,mode:'teacher',random:()=>0});
  return a;
}
function matchingRange(a,r) {
  return r.surah===a.surah && r.to===a.to &&
    (a.prompt==='start' ? r.from===a.from && r.cueAyah==null :
      a.prompt==='continue' ? r.from===a.from+1 && r.cueAyah===a.from :
      r.from>=a.from && r.from<=a.to && r.cueAyah==null);
}
// Call this at actual exam start, not retroactively on a history entry.
export function startRemoteAttempt(assignment,counts,options={}) {
  const a=assignmentFields(assignment);
  const passage=selectPassage({...a,counts,mode:'teacher',random:options.random??Math.random});
  return new RecitationAttempt({...passage,counts,assignment:a,now:options.now,id:options.id});
}
function sameAssignment(a,b) {
  return validAssignment(b) && ['assignmentId','surah','from','to','prompt'].every(key=>a[key]===b[key]) && (a.encrypted===true)===(b.encrypted===true);
}
export function exportRemoteResult(assignment,result) {
  const a=assignmentFields(assignment);
  if (!isResult(result) || result.mode!=='teacher' || !sameAssignment(a,result.remoteAssignment) || !matchingRange(a,result) || result.score===null)
    throw new Error('invalidRemoteResult');
  const errors=result.errors.filter(e=>e.state==='confirmed').map(e=>({
    ayah:e.location.ayah,word:e.location.word,errorClass:e.errorClass}));
  const packet={version:1,kind:'deen-exam-result',assignmentId:a.assignmentId,
    surah:result.surah,from:result.from,to:result.to,cueAyah:result.cueAyah??null,
    total:result.total,recognized:result.recognized,score:result.score,hints:result.hints,errors};
  const raw=JSON.stringify(packet);
  if(raw.length>EXCHANGE_MAX) throw new Error('invalidExchange');
  return raw;
}
export function importRemoteResult(raw,assignment,counts) {
  const a=assignmentFields(assignment),r=parseExchange(raw);
  if (!r || r.version!==1 || r.kind!=='deen-exam-result' || r.assignmentId!==a.assignmentId ||
      !Number.isInteger(r.from) || !matchingRange(a,r) ||
      !Number.isInteger(r.total) || !Number.isInteger(r.recognized) ||
      r.recognized<0 || r.recognized>r.total || !Number.isInteger(r.score) || r.score<0 ||
      r.score>percentage(r.recognized,r.total) || !Number.isInteger(r.hints) || r.hints<0 || r.hints>r.total ||
      !Array.isArray(r.errors) || r.errors.length>2000) throw new Error('invalidRemoteResult');
  selectPassage({...a,counts,mode:'teacher',random:()=>0});
  const total=counts.slice(r.from-1,r.to).reduce((n,v)=>n+v,0);
  if(r.total!==total || total<1 || !r.errors.every(e=>e && ERROR_CLASSES.includes(e.errorClass) &&
    validRef({surah:r.surah,ayah:e.ayah,word:e.word},r.surah,counts,r.from,r.to)))
    throw new Error('invalidRemoteResult');
  // Deliberately reconstruct an allowlisted record; never import teacher notes,
  // user metadata or executable markup from the external file.
  return {version:1,kind:'deen-exam-result',assignmentId:a.assignmentId,surah:r.surah,
    from:r.from,to:r.to,cueAyah:r.cueAyah??null,total,recognized:r.recognized,score:r.score,
    hints:r.hints,errors:r.errors.map(e=>({ayah:e.ayah,word:e.word,errorClass:e.errorClass}))};
}


// An explicitly saved assignment only: no key, result, note or identity.
// Unencrypted local storage is distinct from encrypted exchange/backup.
export const REMOTE_DRAFT_KEY='deen-remote-assignment-v1';
export function saveRemoteDraft(storage,assignment){
 const raw=exportRemoteAssignment(assignment);
 storage.setItem(REMOTE_DRAFT_KEY,raw);
}
export function readRemoteDraft(storage){
 const raw=storage.getItem(REMOTE_DRAFT_KEY);
 return raw===null?null:assignmentFields(parseExchange(raw));
}
export function clearRemoteDraft(storage){storage.removeItem(REMOTE_DRAFT_KEY)}


// Canonical backup serialization. Reject invalid history instead of silently
// replacing it with an empty archive; never carry unknown fields or secret keys.
export function sanitizeRecitationBackup(key,raw){
 if(typeof raw!=='string'||raw.length>500000)throw Error('Invalid recitation backup');
 if(key===REMOTE_DRAFT_KEY)return exportRemoteAssignment(assignmentFields(parseExchange(raw)));
 if(key!==HISTORY_KEY)throw Error('Invalid recitation backup key');
 const data=JSON.parse(raw);
 if(data?.version!==1||!Array.isArray(data.sessions)||data.sessions.length>200||!data.sessions.every(isResult))throw Error('Invalid recitation history');
 const sessions=data.sessions.map(r=>{
  const result={id:r.id,surah:r.surah,from:r.from,to:r.to,mode:r.mode,cueAyah:Number.isInteger(r.cueAyah)?r.cueAyah:null,
   startedAt:r.startedAt,endedAt:r.endedAt,durationMs:r.durationMs,reason:['stopped','completed','interrupted'].includes(r.reason)?r.reason:'stopped',
   total:r.total,recognized:r.recognized,coverage:percentage(r.recognized,r.total),score:r.score,complete:r.complete===true,hints:r.hints,
   errors:r.errors.map(e=>({id:e.id.slice(0,160),errorClass:e.errorClass,state:e.state,location:{surah:e.location.surah,ayah:e.location.ayah,word:e.location.word},timeMs:Number.isFinite(e.timeMs)&&e.timeMs>=0?e.timeMs:0,selfCorrected:e.selfCorrected===true,...(e.disputed===true?{disputed:true}:{})})),
   activeErrors:r.errors.filter(e=>e.state==='confirmed').length,corrections:r.errors.filter(e=>e.selfCorrected===true&&e.state==='resolved').length,teacher:null};
  if(r.tracking&&r.mode!=='teacher')result.tracking={recoveries:r.tracking.recoveries,longestMs:r.tracking.longestMs};
  if(r.selfAssessment!==undefined)result.selfAssessment=r.selfAssessment;
  if(r.remoteAssignment)result.remoteAssignment=assignmentFields(r.remoteAssignment);
  if(r.mode==='teacher'&&r.score!==null&&['validated','review'].includes(r.teacher?.outcome)&&Number.isFinite(r.teacher.reviewedAt))
   result.teacher={outcome:r.teacher.outcome,note:typeof r.teacher.note==='string'?r.teacher.note.slice(0,2000):'',reviewedAt:r.teacher.reviewedAt};
  return result;
 });
 const hafiz=normalizeHafizCheckpoints(data.hafiz);
 const spaced=normalizeSpacedCheckpoints(data.spaced);
 const transitions=normalizeTransitionCheckpoints(data.transitions);
 return JSON.stringify({version:1,sessions,...(hafiz.length?{hafiz}:{}),...(spaced.length?{spaced}:{}),...(transitions.length?{transitions}:{})});
}


// Text-only practice suggestions from the already loaded chapter. Never
// change the Quran display, infer a speech error or evaluate tajwid.
export function similarVerseOpenings(verses,{limit=12,priorities=[]}={}){
 if(!Array.isArray(verses)||verses.length>286||
    !Number.isInteger(limit)||limit<1||limit>30)return [];
 const normalize=word=>word.normalize('NFKC').replace(/[\p{M}\u0640\u06D6-\u06ED]/gu,'').trim();
 const groups=new Map(),rows=[];
 for(let i=0;i<verses.length;i++){
  const raw=verses[i];
  if(!Array.isArray(raw)||!raw.length||raw.length>1000||
     raw.some(w=>typeof w!=='string'||w.length>200))return [];
  const words=raw.map(normalize);
  if(words.length<3||words.some(w=>!w||!/[\u0621-\u064A]/u.test(w)))continue;
  const key=words.slice(0,2).join(' ');
  const group=groups.get(key)||[];
  for(const other of group){
   let common=2;
   while(common<Math.min(words.length,other.words.length)&&words[common]===other.words[common])common++;
   // Both continuations must actually exist and differ. Identical verses
   // and a verse wholly contained in the other are not this exercise.
   if(common<words.length&&common<other.words.length)
    rows.push({first:other.ayah,second:i+1,common});
  }
  group.push({ayah:i+1,words});groups.set(key,group);
 }
 // Use unresolved review priorities from the existing local planner. Rank
 // before applying the display limit so difficult pairs are not hidden.
 const priority=new Map();
 if(Array.isArray(priorities))for(const row of priorities){
  if(Number.isInteger(row?.ayah)&&row.ayah>=1&&row.ayah<=verses.length&&
     Number.isInteger(row.recurrence)&&row.recurrence>0&&row.recurrence<=200)
   priority.set(row.ayah,Math.max(priority.get(row.ayah)||0,row.recurrence));
 }
 const recurrence=pair=>Math.max(priority.get(pair.first)||0,priority.get(pair.second)||0);
 return rows.sort((a,b)=>recurrence(b)-recurrence(a)||b.common-a.common||a.first-b.first||a.second-b.second).slice(0,limit);
}

// Local coaching: prioritize an unresolved review point and count each
// error class at most once per assessed exercise. This is a practice
// recommendation, not a diagnosis of pronunciation or Quranic mastery.
export function recitationCoach(sessions,{surah,counts}={}){
 if(!Array.isArray(sessions)||!Number.isInteger(surah)||surah<1||surah>114||
    !Array.isArray(counts)||!counts.length||counts.length>286||
    counts.some(n=>!Number.isInteger(n)||n<1||n>1000))return null;
 const valid=distinctSessions(sessions).filter(r=>r.surah===surah&&r.to<=counts.length&&
    r.mode!=='reading'&&r.score!==null&&['stopped','completed'].includes(r.reason)&&
    r.total===counts.slice(r.from-1,r.to).reduce((a,b)=>a+b,0)&&
    r.errors.every(e=>validRef(e.location,surah,counts,r.from,r.to)));
 const first=coachPriorities(valid.filter(r=>r.endedAt<=Date.now()),surah)[0];
 return first?first.difficulty:null;
}

// One priority per verse. A clean targeted memorization retry resets the
// verse's flags. A clean continuation tests the specific incoming transition:
// defer only prior skipped-passage flags on the first assessed verse. Neither
// result proves mastery; a new flag must start a new recurrence.
function coachPriorities(valid,surah){
 const reset=new Map(),transitionReset=new Map(),verses=new Map();
 for(const r of valid){
  if(!cleanContinuation(r))continue;
  if(r.mode==='memorization'&&r.from===r.to)
   reset.set(r.from,Math.max(reset.get(r.from)??-Infinity,r.startedAt));
  else if(r.mode==='exam'&&Number.isInteger(r.cueAyah)&&r.cueAyah>=1&&r.cueAyah===r.from-1)
   transitionReset.set(r.from,Math.max(transitionReset.get(r.from)??-Infinity,r.startedAt));
 }
 for(const r of valid){
  const seen=new Set(),seenKinds=new Set();
  for(const e of r.errors){
   const {ayah}=e.location,kind=e.errorClass;
   // An added word or skipped passage has only a verse anchor. Its
   // reported word may move between callbacks or separate attempts.
   const word=reviewWord(e);
   const cutoff=Math.max(reset.get(ayah)??-Infinity,
    kind==='skipped_passage'?(transitionReset.get(ayah)??-Infinity):-Infinity);
   // Overlapping or later attempts are not evidence from before the retry.
   if(!activeReviewFlag(e)||r.endedAt<cutoff)continue;
   const key=ayah+':'+kind,point=reviewPoint(e);
   if(!verses.has(ayah))verses.set(ayah,{ayah,kinds:new Map(),points:0,recurrence:0,lastAt:-Infinity});
   const verse=verses.get(ayah);
   if(!verse.kinds.has(kind))verse.kinds.set(kind,{sessions:0,recurrence:0,targets:new Map()});
   const group=verse.kinds.get(kind);
   if(!seenKinds.has(key)){seenKinds.add(key);group.sessions++;}
   if(!group.targets.has(word)){verse.points++;group.targets.set(word,{word:e.location.word,count:0,lastAt:-Infinity});}
   const hit=group.targets.get(word);
   // Retain a unanimous tracker anchor for compatibility, never pick
   // an arbitrary word when two reports point to different locations.
   if(hit.word!==e.location.word)hit.word=null;
   if(seen.has(point))continue;
   seen.add(point);
   hit.count++;hit.lastAt=Math.max(hit.lastAt,r.endedAt);
   group.recurrence=Math.max(group.recurrence,hit.count);
   verse.recurrence=Math.max(verse.recurrence,group.recurrence);
   verse.lastAt=Math.max(verse.lastAt,r.endedAt);
  }
 }
 return [...verses.values()].sort((a,b)=>b.recurrence-a.recurrence||b.points-a.points||b.lastAt-a.lastAt||a.ayah-b.ayah)
  .slice(0,3).map(({ayah,kinds})=>{
   // The preview and advice must explain the same recurring point that
   // ranked this verse. Separate one-off flags only break a recurrence tie.
   const errorClass=ERROR_CLASSES.filter(kind=>kinds.has(kind)).sort((a,b)=>
    kinds.get(b).recurrence-kinds.get(a).recurrence||kinds.get(b).sessions-kinds.get(a).sessions)[0];
   const {sessions,targets}=kinds.get(errorClass);
   const {word,count}=[...targets.values()].sort((a,b)=>b.count-a.count||b.lastAt-a.lastAt||a.word-b.word)[0];
   return {difficulty:{surah,ayah,errorClass,sessions},word,count};
  });
}

// Preview the exact already-loaded display segments around a tracker position.
// Keep the original spaces and joined glyphs; never reconstruct the Quran text
// from normalized tracker tokens or an error event.
export function noorWordContext(words,word,expectedCount){
 if(!Array.isArray(words)||!Number.isInteger(expectedCount)||expectedCount<1||expectedCount>1000||
    words.length!==expectedCount||!Number.isInteger(word)||word<1||word>words.length||
    Array.from(words).some(value=>typeof value!=='string'||!value.trim()||value.length>200))return null;
 let start=Math.max(0,word-3),end=Math.min(words.length,word+2);
 // Keep any adjacent pieces of the same printed word at the excerpt edges.
 while(start>0&&!/\s$/u.test(words[start-1]))start--;
 while(end<words.length&&!/\s$/u.test(words[end-1]))end++;
 if(end-start>9)return null;
 return {first:start+1,last:end,before:words.slice(start,word-1).join(''),
  focus:words[word-1],after:words.slice(word,end).join('')};
}

// Optional continuation practice after a skipped-passage flag. A cue is
// the preceding verse; the assessed interval starts with the flagged verse.
export function noorContinuationExercise(entry,counts){
 const row=entry?.difficulty;
 if(row?.errorClass!=='skipped_passage'||!Number.isInteger(row.surah)||row.surah<1||row.surah>114||
    !validHafizCounts(counts)||counts.length!==HAFIZ_VERSE_TOTALS[row.surah-1]||
    !Number.isInteger(row.ayah)||row.ayah<2||row.ayah>counts.length)return null;
 return {surah:row.surah,ayah:row.ayah,endAyah:row.ayah,mode:'exam',cueAyah:row.ayah-1};
}

// Rebuild a conservative review schedule from the retained local history.
// Calendar days, not 24-hour durations, preserve local dates across DST.
// A clean early repetition does not move the due date or advance the level.

const SPACED_INTERVALS=[1,3,7,14,30];
const validDateKey=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&
 Number.isFinite(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
function normalizeSpacedCheckpoints(value){
 if(value===undefined)return [];
 if(!Array.isArray(value)||value.length>114)throw Error('Invalid spaced checkpoints');
 const seen=new Set();
 return value.map(row=>{
  if(!row||!Number.isInteger(row.surah)||row.surah<1||row.surah>114||seen.has(row.surah)||
     !validHafizCounts(row.counts)||!Array.isArray(row.entries)||row.entries.length>row.counts.length||
     !row.last||!Number.isFinite(new Date(row.last.endedAt).getTime())||
     !Number.isFinite(row.last.startedAt)||row.last.endedAt<row.last.startedAt||
     typeof row.last.id!=='string'||!row.last.id.length||row.last.id.length>160)
   throw Error('Invalid spaced checkpoint');
  seen.add(row.surah);
  const entries=row.entries.map((entry,i)=>{
   if(!Array.isArray(entry)||entry.length!==3||!Number.isInteger(entry[0])||entry[0]<1||entry[0]>row.counts.length||
      i>0&&entry[0]<=row.entries[i-1][0]||!Number.isInteger(entry[1])||entry[1]<0||entry[1]>5||!validDateKey(entry[2]))
    throw Error('Invalid spaced entry');
   return [...entry];
  });
  return {surah:row.surah,counts:[...row.counts],entries,last:{endedAt:row.last.endedAt,startedAt:row.last.startedAt,id:row.last.id}};
 }).sort((a,b)=>a.surah-b.surah);
}
function advanceSpaced(sessions,{surah,counts,now=Date.now()}={},checkpoint){
 if(!Array.isArray(sessions)||!Number.isInteger(surah)||surah<1||surah>114||!validHafizCounts(counts)||
    !Number.isFinite(now)||!Number.isFinite(new Date(now).getTime()))return null;
 const previous=checkpoint?.surah===surah&&checkpoint.last.endedAt<=now&&
  checkpoint.counts.length===counts.length&&checkpoint.counts.every((v,i)=>v===counts[i])?checkpoint:null;
 const states=new Map((previous?.entries??[]).map(([ayah,level,dueDay])=>[ayah,{level,dueDay}]));
 let last=previous?.last??null;
 const valid=distinctSessions(sessions).filter(r=>r.surah===surah&&r.mode==='memorization'&&
    r.from===r.to&&r.to<=counts.length&&r.total===counts[r.from-1]&&
    r.endedAt<=now&&Number.isFinite(new Date(r.endedAt).getTime())&&
    r.score!==null&&['stopped','completed'].includes(r.reason)&&
    r.errors.every(e=>validRef(e.location,surah,counts,r.from,r.to))).sort(compareHafiz);
 for(const [index,r] of valid.entries()){
  if(last&&compareHafiz(r,last)<=0)continue;
  const ayah=r.from,day=dayKey(r.endedAt),prior=states.get(ayah);
  const {grade}=classifyAttempt(r,{prior:valid.slice(0,index)});
  if(grade!=='again'&&grade!=='good')continue;
  if(!validDateKey(day))continue;
  last={endedAt:r.endedAt,startedAt:r.startedAt,id:r.id};
  if(grade==='again'){states.set(ayah,{level:0,dueDay:day});continue;}
  if(prior&&day<prior.dueDay)continue;
  const level=Math.min(SPACED_INTERVALS.length,(prior?.level??0)+1);
  const next=new Date(r.endedAt);next.setHours(12,0,0,0);next.setDate(next.getDate()+SPACED_INTERVALS[level-1]);
  const dueDay=dayKey(next.getTime());if(validDateKey(dueDay))states.set(ayah,{level,dueDay});
 }
 return {surah,counts:[...counts],entries:[...states].sort((a,b)=>a[0]-b[0]).map(([a,r])=>[a,r.level,r.dueDay]),last};
}
function spacedRows(state,now=Date.now()){
 if(!state)return [];
 const today=dayKey(now);
 return state.entries.map(([ayah,level,dueDay])=>({surah:state.surah,ayah,level,dueDay,due:dueDay<=today}))
    .sort((a,b)=>a.dueDay.localeCompare(b.dueDay)||a.ayah-b.ayah);
}
function updateSpacedCheckpoints(old,sessions,references,now=Date.now()){
 const map=new Map(old.map(row=>[row.surah,row]));
 // Existing references are sufficient to preserve schedules before history eviction.
 const refs=new Map(old.map(row=>[row.surah,row.counts]));
 for(const row of references)if(validHafizCounts(row.counts))refs.set(row.surah,row.counts);
 for(const [surah,counts] of refs){
  if(!sessions.some(r=>r.surah===surah&&r.mode==='memorization'&&r.from===r.to))continue;
  const previous=map.get(surah);
  const state=advanceSpaced(sessions,{surah,counts,now},previous);
  if(state?.last&&state.entries.length)map.set(surah,state);
 }
 return [...map.values()].sort((a,b)=>a.surah-b.surah);
}
export function spacedVerseReview(sessions,options={}){
 return spacedRows(advanceSpaced(sessions,options),options.now);
}
export function readSpacedVerseReview(storage,options={}){
 let previous;
 try{previous=normalizeSpacedCheckpoints(JSON.parse(storage.getItem(HISTORY_KEY)||'null')?.spaced).find(r=>r.surah===options.surah);}catch{}
 return spacedRows(advanceSpaced(readHistory(storage),options,previous),options.now);
}
function scheduledAcrossChapters(storage,{now=Date.now(),current=null}={}){
 let old=[];
 try{old=normalizeSpacedCheckpoints(JSON.parse(storage.getItem(HISTORY_KEY)||'null')?.spaced);}catch{}
 const sessions=readHistory(storage),refs=new Map(old.filter(r=>r.last.endedAt<=now).map(r=>[r.surah,r.counts]));
 if(current&&validHafizCounts(current.counts)&&Number.isInteger(current.surah)&&current.surah>=1&&current.surah<=114)refs.set(current.surah,current.counts);
 const rows=[];
 for(const [surah,counts] of refs){
  if(counts.length!==HAFIZ_VERSE_TOTALS[surah-1])continue;
  rows.push(...spacedRows(advanceSpaced(sessions,{surah,counts,now},old.find(r=>r.surah===surah)),now));
 }
 return rows;
}
// Calendar days at local noon keep the same civil dates across DST changes.
// A scheduled verse appears once. Overdue work is grouped into today.
export function readHafizWeek(storage,{current=null,now=Date.now()}={}){
 if(!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime()))return null;
 const rows=scheduledAcrossChapters(storage,{current,now});
 const date=new Date(now);date.setHours(12,0,0,0);
 const days=Array.from({length:7},()=>{
  const entry={day:dayKey(date.getTime()),date:date.getTime(),count:0,first:null};
  date.setDate(date.getDate()+1);return entry;
 });
 const index=new Map(days.map(d=>[d.day,d]));
 for(const row of rows){
  const day=row.due?days[0]:index.get(row.dueDay);
  if(!day)continue;
  day.count++;
  const first=day.first;
  if(!first||row.dueDay<first.dueDay||row.dueDay===first.dueDay&&
     (row.surah<first.surah||row.surah===first.surah&&row.ayah<first.ayah))day.first=row;
 }
 return days;
}

// A compact, read-only snapshot for the coach. Overdue verses are already
// grouped into today by readHafizWeek; never recommend an early review as due.
export function readNoorHafizWeek(storage,options={}){
 const days=readHafizWeek(storage,options);
 if(!days)return null;
 const later=days.slice(1),next=later.find(day=>day.count>0);
 const ref=row=>row?{surah:row.surah,ayah:row.ayah}:null;
 return {day:days[0].day,due:days[0].count,upcoming:later.reduce((n,day)=>n+day.count,0),
  firstDue:days[0].first?.due?ref(days[0].first):null,
  next:next?{day:next.day,date:next.date,count:next.count,...ref(next.first)}:null};
}
export function readSpacedOverview(storage,options={}){
 const rows=scheduledAcrossChapters(storage,options);
 return {total:rows.length,due:rows.filter(r=>r.due).length,chapters:new Set(rows.filter(r=>r.due).map(r=>r.surah)).size};
}

// Hafiz: conservative chapter milestones reconstructed from retained attempts.
// This measures local exercise evidence, not certified memorization or tajwid.

const hafizGroups=n=>Array.from({length:Math.ceil(n/5)},(_,i)=>({from:i*5+1,to:Math.min(n,(i+1)*5)}));
const validHafizCounts=c=>Array.isArray(c)&&c.length>=1&&c.length<=286&&c.every(n=>Number.isInteger(n)&&n>=1&&n<=1000);
const sortedUnique=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every((n,i)=>Number.isInteger(n)&&n>=1&&n<=max&&(i===0||n>a[i-1]));
function normalizeHafizCheckpoints(value){
 if(value===undefined)return [];
 if(!Array.isArray(value)||value.length>114)throw Error('Invalid Hafiz checkpoints');
 const seen=new Set();
 return value.map(row=>{
  if(!row||!Number.isInteger(row.surah)||row.surah<1||row.surah>114||seen.has(row.surah)||
     !validHafizCounts(row.counts)||!sortedUnique(row.learned,row.counts.length)||
     !sortedUnique(row.passed,Math.ceil(row.counts.length/5))||typeof row.chapterPassed!=='boolean'||
     !row.last||!Number.isFinite(row.last.endedAt)||!Number.isFinite(row.last.startedAt)||
     row.last.endedAt<row.last.startedAt||typeof row.last.id!=='string'||!row.last.id.length||row.last.id.length>160)
    throw Error('Invalid Hafiz checkpoint');
  seen.add(row.surah);
  const groups=hafizGroups(row.counts.length),learned=new Set(row.learned);
  if(row.passed.some(i=>{const g=groups[i-1];return Array.from({length:g.to-g.from+1},(_,j)=>g.from+j).some(a=>!learned.has(a));})||
     row.chapterPassed&&(row.learned.length!==row.counts.length||row.passed.length!==groups.length))
   throw Error('Invalid Hafiz milestone');
  return {surah:row.surah,counts:[...row.counts],learned:[...row.learned],passed:[...row.passed],
   chapterPassed:row.chapterPassed,last:{endedAt:row.last.endedAt,startedAt:row.last.startedAt,id:row.last.id}};
 }).sort((a,b)=>a.surah-b.surah);
}
const compareHafiz=(a,b)=>a.endedAt-b.endedAt||a.startedAt-b.startedAt||a.id.localeCompare(b.id);
function advanceHafiz(sessions,{surah,counts,now=Date.now()}={},checkpoint){
 if(!Array.isArray(sessions)||!Number.isInteger(surah)||surah<1||surah>114||!validHafizCounts(counts)||!Number.isFinite(now))return null;
 const n=counts.length,groups=hafizGroups(n);
 // Never transfer evidence to a different word-count reference.
 const previous=checkpoint?.surah===surah&&checkpoint.last.endedAt<=now&&
  checkpoint.counts.length===n&&checkpoint.counts.every((v,i)=>v===counts[i])?checkpoint:null;
 const learned=new Set(previous?.learned??[]),passed=new Set(previous?.passed??[]);
 let chapterPassed=previous?.chapterPassed??false,last=previous?.last??null;
 const valid=distinctSessions(sessions).filter(r=>r.surah===surah&&r.to<=n&&
    ['memorization','exam'].includes(r.mode)&&r.score!==null&&r.endedAt<=now&&
    ['stopped','completed'].includes(r.reason)&&
    r.total===counts.slice(r.from-1,r.to).reduce((a,b)=>a+b,0)&&
    r.errors.every(e=>validRef(e.location,surah,counts,r.from,r.to)))
    .sort(compareHafiz);
 for(const [index,r] of valid.entries()){
  if(last&&compareHafiz(r,last)<=0)continue;
  const {grade,targets}=classifyAttempt(r,{prior:valid.slice(0,index)});
  if(grade!=='again'&&grade!=='good')continue;
  last={endedAt:r.endedAt,startedAt:r.startedAt,id:r.id};
  if(grade==='again'){
   for(const ayah of targets)learned.delete(ayah);
   groups.forEach((g,i)=>{if(targets.some(ayah=>g.from<=ayah&&g.to>=ayah))passed.delete(i+1);});
   chapterPassed=false;continue;
  }
  if(r.mode==='memorization'&&r.from===r.to){learned.add(r.from);continue;}
  if(r.mode!=='exam'||r.cueAyah!=null)continue;
  const i=groups.findIndex(g=>g.from===r.from&&g.to===r.to);
  if(i>=0&&Array.from({length:r.to-r.from+1},(_,j)=>r.from+j).every(a=>learned.has(a)))passed.add(i+1);
  if(r.from===1&&r.to===n&&learned.size===n&&passed.size===groups.length)chapterPassed=true;
 }
 return {surah,counts:[...counts],learned:[...learned].sort((a,b)=>a-b),passed:[...passed].sort((a,b)=>a-b),chapterPassed,last};
}
function summarizeHafiz(state){
 if(!state)return null;
 const {surah,counts,learned,passed,chapterPassed}=state,n=counts.length,groups=hafizGroups(n);
 const known=new Set(learned),done=new Set(passed);
 let next=null;
 for(let a=1;a<=n;a++)if(!known.has(a)){next={from:a,to:a,mode:'memorization'};break;}
 let stage='learn';
 if(!next){
  stage='blocks';
  const g=groups.find((_,i)=>!done.has(i+1));
  if(g)next={...g,mode:'exam'};
  else if(!chapterPassed){stage='chapter';next={from:1,to:n,mode:'exam'};}
  else stage='review';
 }
 return {surah,total:n,learned:learned.length,blocks:groups.length,passed:passed.length,stage,next};
}
export function hafizChapterPlan(sessions,options){return summarizeHafiz(advanceHafiz(sessions,options));}
export function readHafizChapterPlan(storage,options){
 let checkpoint;
 try{checkpoint=normalizeHafizCheckpoints(JSON.parse(storage.getItem(HISTORY_KEY)||'null')?.hafiz).find(r=>r.surah===options?.surah);}catch{}
 return summarizeHafiz(advanceHafiz(readHistory(storage),options,checkpoint));
}

// Verse totals from data/quran-divisions.json (Tanzil Quran Metadata, CC BY).
export const HAFIZ_VERSE_TOTALS=Object.freeze([7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]);

// Migrate only chapters with the full existing practice reference available.
// No guessed word counts, network requests or audio are used.
export function migrateHafizHistory(storage,{now=Date.now(),current=null}={}){
 try{
  const raw=storage.getItem(HISTORY_KEY);
  if(!raw)return false;
  const data=JSON.parse(raw);
  if(data?.version!==1||!Array.isArray(data.sessions)||!data.sessions.every(isResult))return false;
  const old=normalizeHafizCheckpoints(data.hafiz);
  const map=new Map(old.map(row=>[row.surah,row]));
  const sessions=readHistory(storage);
  const candidates=new Set(sessions.filter(r=>['memorization','exam'].includes(r.mode)).map(r=>r.surah));
  for(const surah of candidates){
   let counts;
   if(current?.surah===surah&&validHafizCounts(current.counts)&&current.counts.length===HAFIZ_VERSE_TOTALS[surah-1])counts=current.counts;
   else{
    try{
     const cached=JSON.parse(storage.getItem('deen-practice-surah-'+surah)||'null');
     if(Array.isArray(cached?.verses)&&cached.verses.length===HAFIZ_VERSE_TOTALS[surah-1]&&cached.verses.every(v=>typeof v==='string'&&v.length<=20000))
      counts=cached.verses.map((v,i)=>practiceVerse(surah,i+1,v).words.length);
    }catch{}
   }
   if(!validHafizCounts(counts))continue;
   const previous=map.get(surah);
   // A passive migration cannot overwrite a checkpoint for a different reference.
   if(previous&&(previous.counts.length!==counts.length||previous.counts.some((v,i)=>v!==counts[i])))continue;
   const state=advanceHafiz(sessions,{surah,counts,now},previous);
   if(state?.last)map.set(surah,state);
  }
  const hafiz=[...map.values()].sort((a,b)=>a.surah-b.surah);
  const oldSpaced=normalizeSpacedCheckpoints(data.spaced);
  // Passive migration must not replace a schedule with a different reference.
  const refs=hafiz.filter(row=>!oldSpaced.some(s=>s.surah===row.surah&&
    (s.counts.length!==row.counts.length||s.counts.some((v,i)=>v!==row.counts[i]))));
  const spaced=updateSpacedCheckpoints(oldSpaced,sessions,refs,now);
  const oldTransitions=normalizeTransitionCheckpoints(data.transitions);
  const transitionRefs=hafiz.filter(row=>!oldTransitions.some(t=>t.surah===row.surah&&
    (t.counts.length!==row.counts.length||t.counts.some((v,i)=>v!==row.counts[i]))));
  const transitions=updateTransitionCheckpoints(oldTransitions,sessions,transitionRefs,now);
  if(JSON.stringify(old)===JSON.stringify(hafiz)&&JSON.stringify(oldSpaced)===JSON.stringify(spaced)&&JSON.stringify(oldTransitions)===JSON.stringify(transitions))return false;
  storage.setItem(HISTORY_KEY,JSON.stringify({...data,...(hafiz.length?{hafiz}:{}),...(spaced.length?{spaced}:{}),...(transitions.length?{transitions}:{})}));
  return true;
 }catch{return false;}
}
export function readHafizOverview(storage,{now=Date.now(),current=null}={}){
 let checkpoints=[],unavailable=false;
 try{checkpoints=normalizeHafizCheckpoints(JSON.parse(storage.getItem(HISTORY_KEY)||'null')?.hafiz);}
 catch{unavailable=true;}
 const sessions=readHistory(storage),bySurah=new Map(checkpoints.map(r=>[r.surah,r]));
 const rows=HAFIZ_VERSE_TOTALS.map((total,i)=>{
  const surah=i+1,cp=bySurah.get(surah);
  const live=current?.surah===surah&&validHafizCounts(current.counts)&&current.counts.length===total?current.counts:null;
  const counts=live??(cp?.counts.length===total&&cp.last.endedAt<=now?cp.counts:null);
  const evidence=sessions.some(r=>r.surah===surah&&['memorization','exam'].includes(r.mode)&&r.score!==null&&r.endedAt<=now&&['stopped','completed'].includes(r.reason));
  const plan=counts?summarizeHafiz(advanceHafiz(sessions,{surah,counts,now},cp)):null;
  const state=plan?.stage==='review'?'complete':plan?.learned>0||plan?.passed>0?'active':evidence&&!counts?'pending':cp&&!counts?'pending':evidence?'active':'new';
  return {surah,total,learned:plan?.learned??0,state};
 });
 return {rows,total:6236,learned:rows.reduce((n,r)=>n+r.learned,0),
  complete:rows.filter(r=>r.state==='complete').length,active:rows.filter(r=>r.state==='active').length,
  pending:rows.filter(r=>r.state==='pending').length,remaining:rows.filter(r=>r.state!=='complete').length,unavailable};
}


// Adaptive self-exam: use only the loaded reference. The draw takes place
// on explicit preparation; the existing exam engine masks the passage
// when the user starts. This is practice, not certification or a secret test.
export function chooseAdaptiveExam(sessions,{surah,counts,learned=[],scheduled=[],continuation=false,transitionCheckpoint=null,now=Date.now(),random=Math.random}={}){
 if(!Array.isArray(sessions)||!Number.isInteger(surah)||surah<1||surah>114||
    !validHafizCounts(counts)||!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime())||
    !Array.isArray(learned)||!Array.isArray(scheduled)||typeof continuation!=='boolean'||typeof random!=='function')return null;
 const n=counts.length,min=continuation?2:1;
 if(n<min)return null;
 const inRange=a=>Number.isInteger(a)&&a>=min&&a<=n;
 const valid=distinctSessions(sessions).filter(r=>r.surah===surah&&r.to<=n&&r.endedAt<=now&&
    r.score!==null&&['stopped','completed'].includes(r.reason)&&
    r.total===counts.slice(r.from-1,r.to).reduce((a,b)=>a+b,0)&&
    r.errors.every(e=>validRef(e.location,surah,counts,r.from,r.to)));
 const weights=new Map(),add=(a,w)=>{if(inRange(a))weights.set(a,Math.min(20,(weights.get(a)||0)+w));};
 for(const a of new Set(learned))add(a,1);
 const seen=new Set();
 for(const row of scheduled){
  if(row?.surah!==surah||!inRange(row.ayah)||seen.has(row.ayah)||!validDateKey(row.dueDay)||
     !Number.isInteger(row.level)||row.level<0||row.level>5)continue;
  seen.add(row.ayah);
  if(row.dueDay<=dayKey(now))add(row.ayah,row.level===0?8:5);
  else add(row.ayah,1);
 }
 for(const row of reviewPlan(valid,{surah,limit:30}))add(row.ayah,4+Math.min(6,row.recurrence));
 if(continuation)for(const row of continuationProgress(valid,{surah,counts,now},transitionCheckpoint).priorities)add(row.ayah,Math.min(10,4+row.recurrence));
 const personalized=weights.size>0;
 if(!personalized)for(let a=min;a<=n;a++)add(a,1);
 const candidates=[...weights].sort((a,b)=>a[0]-b[0]);
 // Avoid an immediate repeat of a clean autonomous exam when another
 // candidate exists, without dropping an unresolved difficult start.
 const latest=valid.filter(r=>r.mode==='exam').sort(compareHafiz).at(-1);
 const clean=classifyAttempt(latest).grade==='good';
 const pool=clean&&candidates.length>1&&weights.has(latest.from)?candidates.filter(([a])=>a!==latest.from):candidates;
 const draw=random();
 if(!Number.isFinite(draw)||draw<0||draw>1)return null;
 let remaining=draw*pool.reduce((sum,[,weight])=>sum+weight,0),ayah=pool.at(-1)[0];
 for(const [a,weight] of pool){if(remaining<weight){ayah=a;break;}remaining-=weight;}
 let endAyah=ayah;
 while(endAyah<n&&endAyah<ayah+2&&weights.has(endAyah+1))endAyah++;
 // The preceding verse is an unscored cue, not part of the target range.
 return {surah,ayah,endAyah,personalized,...(continuation?{cueAyah:ayah-1}:{})};
}
export function readAdaptiveExam(storage,options={}){
 const sessions=readHistory(storage);
 let checkpoint,spaced,transitionCheckpoint;
 try{
  const data=JSON.parse(storage.getItem(HISTORY_KEY)||'null');
  checkpoint=normalizeHafizCheckpoints(data?.hafiz).find(r=>r.surah===options.surah);
  spaced=normalizeSpacedCheckpoints(data?.spaced).find(r=>r.surah===options.surah);
  transitionCheckpoint=normalizeTransitionCheckpoints(data?.transitions).find(r=>r.surah===options.surah);
 }catch{}
 const state=advanceHafiz(sessions,options,checkpoint);
 const scheduled=spacedRows(advanceSpaced(sessions,options,spaced),options.now);
 return chooseAdaptiveExam(sessions,{...options,learned:state?.learned??[],scheduled,transitionCheckpoint});
}


// A transition is a hypothesis from a prompted continuation exam, not a
// measured pause, a pronunciation diagnosis or an inferred acoustic event.
// Only confirmed omissions/skips/wrong words at the first two target words
// count; silence, added words, hints alone and uncertain events do not.

function normalizeTransitionCheckpoints(value){
 if(value===undefined)return [];
 if(!Array.isArray(value)||value.length>114)throw Error('Invalid transition checkpoints');
 const seen=new Set();
 return value.map(row=>{
  if(!row||!Number.isInteger(row.surah)||row.surah<1||row.surah>114||seen.has(row.surah)||
    !validHafizCounts(row.counts)||!Array.isArray(row.entries)||row.entries.length>row.counts.length-1||
    !row.last||!Number.isFinite(row.last.startedAt)||!Number.isFinite(row.last.endedAt)||row.last.endedAt<row.last.startedAt||
    typeof row.last.id!=='string'||!row.last.id.length||row.last.id.length>160)throw Error('Invalid transition checkpoint');
  seen.add(row.surah);
  const entries=row.entries.map((entry,i)=>{
   if(!Array.isArray(entry)||entry.length!==3||!Number.isInteger(entry[0])||entry[0]<2||entry[0]>row.counts.length||
      i>0&&entry[0]<=row.entries[i-1][0]||!Number.isSafeInteger(entry[1])||entry[1]<1||entry[1]>1000000||
      !Number.isFinite(entry[2])||entry[2]>row.last.endedAt)throw Error('Invalid transition entry');
   return [...entry];
  });
  return {surah:row.surah,counts:[...row.counts],entries,last:{endedAt:row.last.endedAt,startedAt:row.last.startedAt,id:row.last.id}};
 }).sort((a,b)=>a.surah-b.surah);
}
function continuationAttempts(sessions,{surah,counts,now=Date.now()}={}){
 if(!Array.isArray(sessions)||!Number.isInteger(surah)||surah<1||surah>114||
    !validHafizCounts(counts)||!Number.isFinite(now))return [];
 return distinctSessions(sessions).filter(r=>r.surah===surah&&r.mode==='exam'&&
    Number.isInteger(r.cueAyah)&&r.cueAyah>=1&&r.cueAyah===r.from-1&&r.to<=counts.length&&
    r.endedAt<=now&&r.total===counts.slice(r.from-1,r.to).reduce((a,b)=>a+b,0)&&
    r.errors.every(e=>validRef(e.location,surah,counts,r.from,r.to)));
}
const cleanContinuation=r=>classifyAttempt(r).grade==='good';
const difficultContinuation=r=>r.errors.some(e=>activeReviewFlag(e)&&e.errorClass!=='added_word'&&
 e.location.ayah===r.from&&e.location.word<=2);
function advanceTransitions(sessions,{surah,counts,now=Date.now()}={},checkpoint){
 if(!Array.isArray(sessions)||!Number.isInteger(surah)||surah<1||surah>114||!validHafizCounts(counts)||!Number.isFinite(now))return null;
 const previous=checkpoint?.surah===surah&&checkpoint.last.endedAt<=now&&
  checkpoint.counts.length===counts.length&&checkpoint.counts.every((v,i)=>v===counts[i])?checkpoint:null;
 const entries=new Map((previous?.entries??[]).map(([a,n,time])=>[a,[a,n,time]]));
 let last=previous?.last??null;
 const assessed=continuationAttempts(sessions,{surah,counts,now}).filter(r=>r.score!==null&&['stopped','completed'].includes(r.reason)).sort(compareHafiz);
 for(const r of assessed){
  if(last&&compareHafiz(r,last)<=0)continue;
  const clean=cleanContinuation(r),difficult=difficultContinuation(r);
  if(!clean&&!difficult)continue;
  last={endedAt:r.endedAt,startedAt:r.startedAt,id:r.id};
  if(clean){entries.delete(r.from);continue;}
  entries.set(r.from,[r.from,Math.min(1000000,(entries.get(r.from)?.[1]??0)+1),r.endedAt]);
 }
 return {surah,counts:[...counts],entries:[...entries.values()].sort((a,b)=>a[0]-b[0]),last};
}
function updateTransitionCheckpoints(old,sessions,references,now=Date.now()){
 const map=new Map(old.map(r=>[r.surah,r])),refs=new Map(old.map(r=>[r.surah,r.counts]));
 for(const r of references)if(validHafizCounts(r.counts))refs.set(r.surah,r.counts);
 for(const [surah,counts] of refs){
  if(!sessions.some(r=>r.surah===surah&&r.mode==='exam'&&r.cueAyah!=null))continue;
  const state=advanceTransitions(sessions,{surah,counts,now},map.get(surah));
  // Retain an empty checkpoint as a watermark after a successful retry.
  if(state?.last)map.set(surah,state);
 }
 return [...map.values()].sort((a,b)=>a.surah-b.surah);
}
export function continuationProgress(sessions,options={},checkpoint){
 const attempts=continuationAttempts(sessions,options);
 const assessed=attempts.filter(r=>r.score!==null&&['stopped','completed'].includes(r.reason)).sort(compareHafiz);
 const state=advanceTransitions(sessions,options,checkpoint);
 const priorities=(state?.entries??[]).map(([ayah,recurrence,lastAt])=>({surah:options.surah,ayah,cueAyah:ayah-1,recurrence,lastAt}));
 return {attempts:attempts.length,assessed:assessed.length,clean:assessed.filter(cleanContinuation).length,
  average:assessed.length?Math.round(assessed.reduce((n,r)=>n+r.score,0)/assessed.length):null,
  latest:assessed.at(-1)?.score??null,
  priorities:priorities.sort((a,b)=>b.recurrence-a.recurrence||b.lastAt-a.lastAt||a.ayah-b.ayah)};
}
export function readContinuationProgress(storage,options={}){
 let checkpoint;
 try{checkpoint=normalizeTransitionCheckpoints(JSON.parse(storage.getItem(HISTORY_KEY)||'null')?.transitions).find(r=>r.surah===options.surah);}catch{}
 return continuationProgress(readHistory(storage),options,checkpoint);
}


// A bounded, live daily suggestion for the loaded reference. No new history
// key and no artificial completion: existing exercise evidence drives it.
export function dailyTrainingPlan(sessions,{surah,counts,learned=[],scheduled=[],transitions=[],target=3,now=Date.now()}={}){
 if(!Array.isArray(sessions)||!Number.isInteger(surah)||surah<1||surah>114||!validHafizCounts(counts)||
    !Number.isFinite(now)||!Number.isFinite(new Date(now).getTime())||
    !Array.isArray(learned)||!Array.isArray(scheduled)||!Array.isArray(transitions))return null;
 const n=counts.length,validAyah=a=>Number.isInteger(a)&&a>=1&&a<=n;
 const valid=distinctSessions(sessions).filter(r=>r.surah===surah&&r.to<=n&&r.endedAt<=now&&
    r.total===counts.slice(r.from-1,r.to).reduce((a,b)=>a+b,0)&&
    r.errors.every(e=>validRef(e.location,surah,counts,r.from,r.to)));
 const today=dayKey(now),known=new Set(learned.filter(validAyah));
 const goal=dailyVerseProgress(sessions,{target,now});
 const done=completedVerseDays(valid,now).get(today)||new Set();
 const tasks=[],used=new Set();
 const add=(kind,ayah,exam=false,cueAyah=null,endAyah=ayah)=>{
  if(tasks.length>=4||!validAyah(ayah)||used.has(ayah))return;
  used.add(ayah);
  tasks.push({kind,surah,ayah,endAyah,mode:exam?'exam':'memorization',...(cueAyah===null?{}:{cueAyah})});
 };
 const due=scheduled.filter(r=>r?.surah===surah&&validAyah(r.ayah)&&validDateKey(r.dueDay)&&r.dueDay<=today)
   .sort((a,b)=>a.dueDay.localeCompare(b.dueDay)||a.ayah-b.ayah);
 for(const r of due.slice(0,2))add('review',r.ayah);
 const transition=transitions.filter(r=>r?.surah===surah&&validAyah(r.ayah)&&r.ayah>1&&r.cueAyah===r.ayah-1&&
   Number.isInteger(r.recurrence)&&r.recurrence>0&&Number.isFinite(r.lastAt)&&r.lastAt<=now)
   .sort((a,b)=>b.recurrence-a.recurrence||b.lastAt-a.lastAt||a.ayah-b.ayah).find(r=>!used.has(r.ayah));
 if(transition)add('transition',transition.ayah,true,transition.cueAyah);
 const priority=reviewPlan(valid.filter(r=>r.mode!=='reading'),{surah,limit:30}).find(r=>!used.has(r.ayah)&&!done.has(surah+':'+r.ayah));
 if(priority)add('repair',priority.ayah);
 const remaining=Math.max(0,goal.remaining-tasks.filter(r=>r.mode==='memorization').length);
 let added=0;
 for(let a=1;a<=n&&added<remaining&&tasks.length<4;a++){
  if(known.has(a)||used.has(a)||done.has(surah+':'+a))continue;
  add('learn',a);added++;
 }
 // A short autonomous exam only when there is prior memorization evidence.
 // Do not suggest a second clean exam on the same local day.
 const tested=valid.some(r=>r.mode==='exam'&&r.cueAyah==null&&r.score!==null&&
   ['stopped','completed'].includes(r.reason)&&cleanContinuation(r)&&dayKey(r.endedAt)===today);
 if(!tested&&tasks.length<4){
  const first=[...known].sort((a,b)=>a-b).find(a=>!used.has(a));
  if(first!=null){
   let end=first;while(end<n&&end<first+2&&known.has(end+1)&&!used.has(end+1))end++;
   add('exam',first,true,null,end);
  }
 }
 return {surah,day:today,target:goal.target,done:goal.done,remaining:goal.remaining,tasks};
}
export function readDailyTrainingPlan(storage,{surah,counts,now=Date.now(),target}={}){
 const sessions=readHistory(storage),options={surah,counts,now};
 let hafiz,spaced,transitions;
 try{
  const data=JSON.parse(storage.getItem(HISTORY_KEY)||'null');
  hafiz=normalizeHafizCheckpoints(data?.hafiz).find(r=>r.surah===surah);
  spaced=normalizeSpacedCheckpoints(data?.spaced).find(r=>r.surah===surah);
  transitions=normalizeTransitionCheckpoints(data?.transitions).find(r=>r.surah===surah);
 }catch{}
 const state=advanceHafiz(sessions,options,hafiz);
 return dailyTrainingPlan(sessions,{...options,target:target??readDailyVerseGoal(storage),learned:state?.learned??[],
  scheduled:spacedRows(advanceSpaced(sessions,options,spaced),now),
  transitions:continuationProgress(sessions,options,transitions).priorities});
}


// Global recommendations use only verified-length local references.
// Opening another chapter is a separate user action, not a microphone action.
export function readGlobalTrainingPlan(storage,{current=null,target,now=Date.now()}={}){
 if(!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime()))return null;
 const sessions=readHistory(storage),today=dayKey(now);
 const goal=dailyVerseProgress(sessions,{target:target??readDailyVerseGoal(storage),now});
 let hafiz=[],spaced=[],transitions=[],unavailable=false;
 try{
  const data=JSON.parse(storage.getItem(HISTORY_KEY)||'null');
  hafiz=normalizeHafizCheckpoints(data?.hafiz);
  spaced=normalizeSpacedCheckpoints(data?.spaced);
  transitions=normalizeTransitionCheckpoints(data?.transitions);
 }catch{unavailable=true;}
 const refs=new Map(),conflicts=new Set();
 const validRefCounts=(surah,counts)=>Number.isInteger(surah)&&surah>=1&&surah<=114&&validHafizCounts(counts)&&counts.length===HAFIZ_VERSE_TOTALS[surah-1];
 for(const row of [...hafiz,...spaced,...transitions]){
  if(row.last.endedAt>now||!validRefCounts(row.surah,row.counts))continue;
  const previous=refs.get(row.surah);
  if(previous&&previous.some((v,i)=>v!==row.counts[i]))conflicts.add(row.surah);
  else refs.set(row.surah,row.counts);
 }
 const currentValid=validRefCounts(current?.surah,current?.counts);
 if(currentValid){refs.set(current.surah,current.counts);conflicts.delete(current.surah);}
 for(const surah of conflicts)refs.delete(surah);
 const evidence=new Set(sessions.filter(r=>r.mode!=='reading'&&r.endedAt<=now&&r.score!==null&&
   ['stopped','completed'].includes(r.reason)).map(r=>r.surah));
 const pending=[...new Set([...evidence,...conflicts])].filter(surah=>!refs.has(surah)).sort((a,b)=>a-b);
 const candidates=[];
 for(const [surah,counts] of refs){
  const options={surah,counts,now};
  const known=advanceHafiz(sessions,options,hafiz.find(r=>r.surah===surah))?.learned??[];
  const schedule=spacedRows(advanceSpaced(sessions,options,spaced.find(r=>r.surah===surah)),now);
  const priorities=continuationProgress(sessions,options,transitions.find(r=>r.surah===surah)).priorities;
  const plan=dailyTrainingPlan(sessions,{...options,target:goal.target,learned:known,scheduled:schedule,transitions:priorities});
  for(const task of plan?.tasks??[]){
   const due=schedule.find(r=>r.ayah===task.ayah&&r.due);
   const transition=priorities.find(r=>r.ayah===task.ayah);
   candidates.push({task,dueDay:due?.dueDay??'',recurrence:transition?.recurrence??0,lastAt:transition?.lastAt??0});
  }
 }
 const tasks=[],used=new Set();
 const add=task=>{
  const keys=Array.from({length:task.endAyah-task.ayah+1},(_,i)=>task.surah+':'+(task.ayah+i));
  if(tasks.length>=4||keys.some(k=>used.has(k)))return false;
  keys.forEach(k=>used.add(k));tasks.push(task);return true;
 };
 const ordered=(kind,compare)=>candidates.filter(r=>r.task.kind===kind).sort((a,b)=>compare(a,b)||a.task.surah-b.task.surah||a.task.ayah-b.task.ayah);
 let reviewed=0;
 for(const row of ordered('review',(a,b)=>a.dueDay.localeCompare(b.dueDay)))if(reviewed<2&&add(row.task))reviewed++;
 for(const row of ordered('transition',(a,b)=>b.recurrence-a.recurrence||b.lastAt-a.lastAt))if(add(row.task))break;
 for(const row of ordered('repair',()=>0))if(add(row.task))break;
 const remaining=Math.max(0,goal.remaining-tasks.filter(r=>r.mode==='memorization').length);
 let learned=0;
 // Continue the selected chapter first; no guessed word counts for new chapters.
 for(const row of ordered('learn',(a,b)=>Number(b.task.surah===current?.surah)-Number(a.task.surah===current?.surah))){
  if(learned>=remaining||tasks.length>=4)break;
  if(add(row.task))learned++;
 }
 const tested=sessions.some(r=>r.mode==='exam'&&r.cueAyah==null&&r.endedAt<=now&&
  ['stopped','completed'].includes(r.reason)&&cleanContinuation(r)&&dayKey(r.endedAt)===today);
 if(!tested)for(const row of ordered('exam',(a,b)=>Number(b.task.surah===current?.surah)-Number(a.task.surah===current?.surah)))if(add(row.task))break;
 return {...goal,day:today,tasks,referenceChapters:refs.size,pending,unavailable};
}


// Device-local reminder preferences. No notification permission, background
// scheduler, network request, audio or new account data.
export const TRAINING_REMINDER_KEY='deen-recitation-reminder-v1';
const reminderTime=value=>typeof value==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
export function readTrainingReminder(storage){
 try{
  const raw=JSON.parse(storage.getItem(TRAINING_REMINDER_KEY)||'null');
  if(raw?.version===1&&typeof raw.enabled==='boolean'&&reminderTime(raw.time))
   return {enabled:raw.enabled,time:raw.time,dismissedDay:validDateKey(raw.dismissedDay)?raw.dismissedDay:null};
 }catch{}
 return {enabled:false,time:'19:00',dismissedDay:null};
}
export function saveTrainingReminder(storage,settings){
 if(!settings||typeof settings.enabled!=='boolean'||!reminderTime(settings.time)||
    (settings.dismissedDay!=null&&!validDateKey(settings.dismissedDay)))return false;
 try{
  storage.setItem(TRAINING_REMINDER_KEY,JSON.stringify({version:1,enabled:settings.enabled,time:settings.time,dismissedDay:settings.dismissedDay??null}));
  return true;
 }catch{return false;}
}
export function dismissTrainingReminder(storage,now=Date.now()){
 if(!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime()))return false;
 return saveTrainingReminder(storage,{...readTrainingReminder(storage),dismissedDay:dayKey(now)});
}
export function trainingReminderState(settings,plan,now=Date.now()){
 if(!settings?.enabled||!reminderTime(settings.time)||!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime()))return null;
 const date=new Date(now),today=dayKey(now);
 const [h,m]=settings.time.split(':').map(Number);
 if(settings.dismissedDay===today||date.getHours()*60+date.getMinutes()<h*60+m||
    plan?.day!==today||!Array.isArray(plan.tasks)||plan.unavailable)return null;
 const important=plan.tasks.filter(r=>['review','transition','repair'].includes(r.kind)).length;
 const practice=plan.remaining>0&&plan.tasks.some(r=>r.mode==='memorization');
 if(!important&&!practice)return null;
 return {day:today,important,remaining:Math.max(0,plan.remaining),kind:important?'priority':'goal'};
}
export function readTrainingReminderState(storage,{current=null,now=Date.now()}={}){
 const settings=readTrainingReminder(storage);
 if(!settings.enabled||!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime()))return null;
 const date=new Date(now),[h,m]=settings.time.split(':').map(Number);
 if(settings.dismissedDay===dayKey(now)||date.getHours()*60+date.getMinutes()<h*60+m)return null;
 return trainingReminderState(settings,readGlobalTrainingPlan(storage,{current,now}),now);
}


// Summarize tracker diagnostics, not the user's fluency or tajwid.
// Interrupted and teacher sessions are excluded; old untimed sessions
// are unknown, not zero. No per-word timing trace is stored.
export function trackingProgress(sessions,{surah=null,now=Date.now()}={}){
 if(!Array.isArray(sessions)||!Number.isFinite(now)||(surah!==null&&(!Number.isInteger(surah)||surah<1||surah>114)))return null;
 const valid=distinctSessions(sessions).filter(r=>r.mode!=='teacher'&&r.endedAt<=now&&
  (surah===null||r.surah===surah)&&['stopped','completed'].includes(r.reason)&&r.recognized>0).sort(compareHafiz);
 const measured=valid.filter(r=>validTracking(r.tracking));
 const latest=valid.at(-1);
 return {sessions:measured.length,unknown:valid.length-measured.length,
  recoveries:measured.reduce((n,r)=>n+r.tracking.recoveries,0),
  latest:latest&&validTracking(latest.tracking)?{...latest.tracking,surah:latest.surah}:null};
}


// Explicitly exported beta feedback, not a raw event stream or a human label.
// Construct an allowlisted snapshot; no stable session identifier, dates,
// teacher assignment, audio, transcript, account, device or free-text notes.
export const BETA_ISSUES=Object.freeze(['false_alert','missed_word','tracking_loss','other']);
export const BETA_CONDITIONS=Object.freeze(['quiet','background_noise','other','unspecified']);
export function latestBetaSession(sessions,{surah,now=Date.now()}={}){
 if(!Array.isArray(sessions)||!Number.isInteger(surah)||surah<1||surah>114||!Number.isFinite(now))return null;
 return distinctSessions(sessions).filter(r=>r.surah===surah&&['reading','memorization','exam'].includes(r.mode)&&
  r.endedAt<=now&&['stopped','completed','interrupted'].includes(r.reason)).sort(compareHafiz).at(-1)??null;
}
export function createBetaDiagnostic(result,{issue,condition='unspecified'}={}){
 if(!isResult(result)||!['reading','memorization','exam'].includes(result.mode)||
    !['stopped','completed','interrupted'].includes(result.reason)||!BETA_ISSUES.includes(issue)||
    !BETA_CONDITIONS.includes(condition)||result.durationMs>3600000)return null;
 const flags=result.errors.slice(0,100).map(e=>({ayah:e.location.ayah,word:e.location.word,
  errorClass:e.errorClass,state:e.state}));
 return {version:1,kind:'recitation-beta-feedback',build:RECITATION_BUILD,issue,condition,
  session:{surah:result.surah,from:result.from,to:result.to,mode:result.mode,reason:result.reason,
   durationSeconds:Math.round(result.durationMs/1000),total:result.total,recognized:result.recognized,
   score:result.score,hints:result.hints,confirmed:result.errors.filter(e=>e.state==='confirmed').length,
   resolved:result.errors.filter(e=>e.state==='resolved').length,
   uncertain:result.errors.filter(e=>e.state==='uncertain').length,
   tracking:validTracking(result.tracking)?{recoveries:result.tracking.recoveries,longestMs:result.tracking.longestMs}:null,
   flags,flagsOmitted:result.errors.length-flags.length}};
}


// Optional one-attempt diagnostic held only in module memory. No extra
// microphone access, persistent storage, user ID, raw audio or transmission.
// Not a benchmark detection stream: accepted callbacks are not UI alerts.
let betaTrace={state:'off'};
export function betaTraceStatus(){return betaTrace.state;}
export function clearBetaTrace(){betaTrace={state:'off'};}
export function armBetaTrace({clock=()=>globalThis.performance?.now()}={}){
 if(betaTrace.state==='active')return false;
 betaTrace={state:'armed',clock};return true;
}
// Use only an optional monotonic clock; never collect a wall-clock time.
// Round host measurements to 50 ms, reject missing, reversed or excessive times.
function traceClock(clock){
 try{const t=clock();return Number.isFinite(t)&&t>=0?t:null;}catch{return null;}
}
function traceElapsed(trace){
 const t=traceClock(trace.clock);
 if(t===null||trace.origin===null||t<trace.lastHost||t-trace.origin>600000)return null;
 trace.lastHost=t;
 return Math.round((t-trace.origin)/50)*50;
}
function beginBetaTrace(attempt){
 const {state,clock}=betaTrace;
 clearBetaTrace();
 if(state==='armed'&&['reading','memorization'].includes(attempt.mode)){
  const origin=traceClock(clock);
  betaTrace={state:'active',owner:attempt,passage:{surah:attempt.surah,from:attempt.from,to:attempt.to,mode:attempt.mode},
   events:[],lastSignature:null,omitted:0,untimed:0,clock,origin,lastHost:origin,transport:{}};
 }
}
// Called only after model load and after the existing listener is ready.
// The values describe host setup and callback delivery, not acoustic latency.
export function markBetaTraceTransport(attempt,stage,sampleRate){
 const trace=betaTrace;
 if(trace.state!=='active'||trace.owner!==attempt)return;
 const transport=trace.transport;
 if(stage==='modelReady'&&transport.modelReadyMs===undefined){
  const elapsed=traceElapsed(trace);
  if(elapsed!==null)transport.modelReadyMs=elapsed;
 }else if(stage==='inputReady'&&transport.inputReadyMs===undefined&&transport.modelReadyMs!==undefined){
  const elapsed=traceElapsed(trace);
  if(elapsed===null)return;
  transport.inputReadyMs=elapsed;
  if(Number.isInteger(sampleRate)&&sampleRate>=8000&&sampleRate<=192000)transport.sampleRateHz=sampleRate;
 }
}
function recordBetaTrace(attempt,event,fields){
 if(betaTrace.state!=='active'||betaTrace.owner!==attempt)return;
 const t=event.timeMs;
 if(!Number.isFinite(t)||t<0){betaTrace.untimed=Math.min(100000,betaTrace.untimed+1);return;}
 const signature=JSON.stringify(fields);
 if(signature===betaTrace.lastSignature)return;
 betaTrace.lastSignature=signature;
 if(t>600000||betaTrace.events.length>=500){betaTrace.omitted=Math.min(100000,betaTrace.omitted+1);return;}
 const hostElapsedMs=betaTrace.transport.inputReadyMs===undefined?null:traceElapsed(betaTrace);
 betaTrace.events.push({...fields,audioMs:Math.round(t),...(hostElapsedMs===null?{}:{hostElapsedMs})});
}
function finishBetaTrace(attempt,reason){
 if(betaTrace.state!=='active'||betaTrace.owner!==attempt)return;
 if(!['stopped','completed'].includes(reason)){clearBetaTrace();return;}
 const {passage,events,omitted,untimed,transport}=betaTrace;
 betaTrace={state:'ready',report:{version:2,kind:'recitation-beta-trace',build:RECITATION_BUILD,passage,reason,
  transport,events,omitted,untimed}};
}
export function readBetaTrace(){
 if(betaTrace.state!=='ready')return null;
 const r=betaTrace.report;
 return {...r,passage:{...r.passage},transport:{...r.transport},events:r.events.map(e=>({...e}))};
}


// A small, auditable set of question variants. Match whole normalized phrases,
// not isolated keywords: unrelated or compound questions must not be answered.
// Only a topic ID is returned; the UI still requires explicit confirmation.
const NOOR_QUESTION_ALIASES={
 "askPlan": [
  "Que travailler aujourd’hui",
  "Que dois-je réviser aujourd’hui",
  "Quel est mon programme",
  "Quel est mon exercice du jour",
  "Mon programme du jour",
  "What should I practise today",
  "What should I practice today",
  "What should I review today",
  "What is my plan today",
  "Today's plan",
  "Bugün ne çalışayım",
  "Bugün ne tekrar etmeliyim",
  "Bugünkü programım",
  "Bugünkü alıştırmam",
  "Was soll ich heute üben",
  "Was soll ich heute wiederholen",
  "Was ist mein Plan für heute",
  "Mein Tagesplan",
  "ماذا أتدرّب عليه اليوم",
  "ماذا أراجع اليوم",
  "ما برنامج اليوم",
  "ما تمريني اليوم"
 ],
 "askMethod": [
  "Comment m’entraîner",
  "Comment mémoriser",
  "Comment apprendre par cœur",
  "Comment réviser un verset",
  "Méthode de mémorisation",
  "How should I practise",
  "How should I practice",
  "How do I memorize",
  "How can I memorise",
  "How to memorize a verse",
  "Memorization method",
  "Nasıl çalışayım",
  "Nasıl ezberlerim",
  "Nasıl ezber yaparım",
  "Ezber yöntemi",
  "Wie soll ich üben",
  "Wie lerne ich auswendig",
  "Wie kann ich einen Vers auswendig lernen",
  "Lernmethode",
  "كيف أتدرّب",
  "كيف أحفظ",
  "كيف أحفظ آية",
  "طريقة الحفظ"
 ],
 "askSound": [
  "Pourquoi le suivi décroche",
  "Pourquoi le micro ne me suit pas",
  "Le micro ne me reconnaît pas",
  "Problème de microphone",
  "Perte de suivi",
  "Why does tracking stop",
  "Why does the microphone not recognize me",
  "Microphone problem",
  "Tracking loss",
  "Why is tracking lost",
  "Takip neden kesiliyor",
  "Mikrofon beni tanımıyor",
  "Mikrofon sorunu",
  "Takip kaybı",
  "Warum setzt die Erkennung aus",
  "Warum erkennt mich das Mikrofon nicht",
  "Mikrofonproblem",
  "Erkennung verloren",
  "لماذا تنقطع المتابعة",
  "لماذا لا يتعرف الميكروفون على صوتي",
  "مشكلة الميكروفون",
  "انقطاع التتبع"
 ],
 "askTajwid": [
  "Comment prononcer نّ et مّ",
  "Comment prononcer la ghounna",
  "Comment faire la ghounna",
  "Qu’est-ce que la ghounna",
  "Ghounna",
  "Ghunna",
  "How do I pronounce نّ and مّ",
  "How do I pronounce ghunnah",
  "What is ghunnah",
  "Ghunnah",
  "نّ ve مّ nasıl okunur",
  "Gunne nasıl okunur",
  "Gunne nedir",
  "Gunne",
  "Wie spreche ich نّ und مّ aus",
  "Wie spricht man Ghunnah aus",
  "Was ist Ghunnah",
  "كيف أنطق النون والميم المشدّدتين",
  "كيف أنطق الغنة",
  "ما هي الغنة",
  "ما الغنة",
  "الغنة"
 ],
 "askProgress": [
  "Est-ce que je progresse",
  "Est-ce que je m’améliore",
  "Quelle est ma progression",
  "Comment je progresse",
  "Mes progrès",
  "Am I improving",
  "Am I making progress",
  "How am I progressing",
  "My progress",
  "İlerliyor muyum",
  "Gelişiyor muyum",
  "İlerlemem nasıl",
  "Meine Fortschritte",
  "Mache ich Fortschritte",
  "Werde ich besser",
  "هل أتحسن",
  "هل أتقدم",
  "كيف هو تقدمي",
  "ما مدى تقدمي"
 ],
 "askDifficulty": [
  "Quelles sont mes difficultés",
  "Quels sont mes points faibles",
  "Quel verset dois-je retravailler",
  "Où sont mes erreurs",
  "Mes difficultés",
  "What are my difficulties",
  "What are my weak points",
  "Which verse should I work on again",
  "Where are my mistakes",
  "My difficulties",
  "Nerede zorlanıyorum",
  "Zayıf noktalarım neler",
  "Hangi ayeti tekrar çalışmalıyım",
  "Wo habe ich Schwierigkeiten",
  "Was sind meine Schwächen",
  "Welchen Vers soll ich erneut üben",
  "ما هي صعوباتي",
  "أين أخطئ",
  "ما الآية التي أحتاج إلى مراجعتها",
  "ما نقاط ضعفي"
 ],
 "askWeek": [
  "Quelles sont mes révisions Hafiz cette semaine",
  "Que dois-je réviser cette semaine",
  "Mon programme Hafiz de la semaine",
  "Mes révisions de la semaine",
  "What are my Hafiz reviews this week",
  "What should I review this week",
  "My weekly Hafiz schedule",
  "Bu haftaki hafızlık tekrarlarım neler",
  "Bu hafta ne tekrar etmeliyim",
  "Haftalık hafızlık programım",
  "Welche Hafiz-Wiederholungen habe ich diese Woche",
  "Was soll ich diese Woche wiederholen",
  "Mein Hafiz-Wochenplan",
  "ما مراجعات الحفظ هذا الأسبوع",
  "ماذا أراجع هذا الأسبوع",
  "برنامج الحفظ الأسبوعي"
 ],
 "askGlobal": [
  "Quel est mon prochain exercice toutes sourates confondues",
  "Quelle sourate dois-je travailler",
  "Quel est mon prochain exercice du Coran",
  "Mon programme du Coran",
  "What is my next exercise across surahs",
  "Which surah should I practise",
  "What is my next Quran exercise",
  "My Quran training plan",
  "Tüm surelerde sonraki alıştırmam ne",
  "Hangi sureyi çalışmalıyım",
  "Kur’an çalışma programım",
  "Was ist meine nächste Übung über alle Suren",
  "Welche Sure soll ich üben",
  "Mein Koran-Lernprogramm",
  "ما تمريني التالي في جميع السور",
  "أي سورة أتدرب عليها",
  "ما برنامجي للقرآن"
 ]
};
export const NOOR_QUESTION_TOPICS=Object.freeze(Object.keys(NOOR_QUESTION_ALIASES));
export const NOOR_QUESTION_MAX=160;
function normalizeNoorQuestion(value){
 return value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/ـ/g,'')
  .replace(/ı/g,'i').replace(/ß/g,'ss').replace(/[’'’-]/gu,' ')
  .trim().replace(/[?؟.!¡¿]+$/gu,'').trim().replace(/\s+/gu,' ');
}
const noorQuestions=new Map();
for(const [topic,variants] of Object.entries(NOOR_QUESTION_ALIASES)){
 for(const variant of variants){
  const key=normalizeNoorQuestion(variant);
  if(noorQuestions.has(key)&&noorQuestions.get(key)!==topic)noorQuestions.set(key,null);
  else noorQuestions.set(key,topic);
 }
}
export function classifyNoorQuestion(value){
 if(typeof value!=='string'||value.length>NOOR_QUESTION_MAX||!value.trim())return null;
 return noorQuestions.get(normalizeNoorQuestion(value))??null;
}

// Keep exact classification as a deterministic baseline. For typed input,
// accept a small list of politeness markers or a single typo in a long word.
// Compare the whole remaining phrase, never individual keywords or snippets.
const NOOR_POLITENESS=['s il te plait','s il vous plait','stp','svp','please','lutfen','bitte','من فضلك','لو سمحت','رجاء'];
function stripNoorPoliteness(value){
 let key=value;
 for(const marker of NOOR_POLITENESS){
  for(const end of [' ', ',', '،']){
   if(key.startsWith(marker+end)){key=key.slice(marker.length+1).trim();break;}
  }
  if(key!==value)break;
 }
 for(const marker of NOOR_POLITENESS){
  for(const separator of [' ', ',', '،']){
   if(key.endsWith(separator+marker)){
    return key.slice(0,-marker.length-1).trim().replace(/[,،]$/u,'').trim();
   }
  }
 }
 return key;
}
const noorPatterns=[...noorQuestions].map(([key,topic])=>({topic,words:key.split(' ')}));
function oneNoorTypo(a,b){
 // Compare only substantial words written in the same supported script.
 // Do not approximate short tokens such as negations or add/remove words.
 const latin=/^\p{Script=Latin}+$/u,arabic=/^\p{Script=Arabic}+$/u;
 if(Math.min(a.length,b.length)<5||
    !(latin.test(a)&&latin.test(b)||arabic.test(a)&&arabic.test(b)))return false;
 const x=Array.from(a),y=Array.from(b);
 if(Math.abs(x.length-y.length)>1)return false;
 if(x.length===y.length){
  const diff=[];
  for(let i=0;i<x.length;i++)if(x[i]!==y[i]){diff.push(i);if(diff.length>2)return false;}
  return diff.length===1||diff.length===2&&diff[1]===diff[0]+1&&x[diff[0]]===y[diff[1]]&&x[diff[1]]===y[diff[0]];
 }
 const shorter=x.length<y.length?x:y,longer=x.length<y.length?y:x;
 let i=0;while(i<shorter.length&&shorter[i]===longer[i])i++;
 return shorter.slice(i).every((letter,j)=>letter===longer[i+j+1]);
}
// Whole, normalized questions only. Keep these out of the typo index and
// the exact baseline. The UI still asks the learner to confirm the topic.
const noorConversationalForms={
 // Only questions about the existing explanatory ghunnah lesson.
 // A personal pronunciation assessment is not a supported intent.
 askTajwid:[
  /^comment (?:produire|obtenir|faire resonner) (?:le son nasal|la resonance nasale) (?:de|pendant) la (?:ghounna|ghunna|ghunnah)$/u,
  /^how (?:can|do|should) i (?:produce|make) the (?:nasal sound|nasal resonance) (?:in|during) (?:ghunnah|ghunna)$/u,
  /^gunne yaparken (?:genizden|burundan) gelen ses(?:i nasil cikarmaliyim| nasil (?:olmali|cikarilir))$/u,
  /^wie (?:erzeuge ich bei (?:ghunnah|ghunna) (?:den nasalklang|die nasale resonanz)|kann ich bei (?:ghunnah|ghunna) (?:den nasalklang|die nasale resonanz) erzeugen)$/u,
  /^كيف (?:اتعلم الرنين الانفي|اصدر الصوت الانفي) (?:في الغنة|عند اداء الغنة)$/u
 ],
 askWeek:[
  /^quels versets de mon parcours hafiz (?:dois je (?:revoir|reviser)|sont prevus) dans (?:les sept jours|les sept prochains jours)$/u,
  /^quelles revisions hafiz sont prevues (?:pour|dans) les sept jours a venir$/u,
  /^onumuzdeki yedi (?:gunde|gun icinde) hangi hafizlik ayetlerini (?:tekrar edecegim|tekrar etmeliyim|gozden gecirecegim|gozden gecirmeliyim)$/u,
  /^ما ايات الحفظ (?:التي اراجعها|المقرر (?:مراجعتها|تكرارها)) خلال الايام السبعة (?:القادمة|المقبلة)$/u,
  /^which hafiz (?:verses|ayahs) (?:should i review|are due for review|are scheduled) (?:in|over) the next seven days$/u,
  /^welche hafiz verse (?:muss ich in den nachsten sieben tagen wiederholen|stehen in den nachsten sieben tagen zur wiederholung an|sind fur die nachsten sieben tage zur wiederholung geplant)$/u,
  /^(?:(?:tu peux|peux tu) me dire )?(?:quoi|que dois je) (?:reviser|travailler) cette semaine$/u,
  /^(?:(?:can|could) you tell me )?what (?:to|should i) (?:review|practise|practice) this week$/u,
  /^bu hafta (?:ne|neyi) (?:calismam|tekrar etmem) gerektigini soyler misin$/u,
  /^(?:kannst du mir sagen,? )?(?:was ich diese woche (?:wiederholen|uben) soll|was soll ich diese woche uben)$/u,
  /^(?:هل يمكنك ان تخبرني )?ماذا (?:اراجع|احفظ) هذا الاسبوع$/u
 ],
 askMethod:[
  /^quelle (?:methode|technique) utiliser pour (?:memoriser|retenir|apprendre) (?:les|des) (?:versets|ayat)(?: du coran)?(?: par c(?:oe|œ)ur)?$/u,
  /^ayetleri (?:hafizamda|ezberimde) tutmak icin nasil bir (?:yontem|teknik) (?:izleyebilirim|kullanabilirim)$/u,
  /^(?:ما الاسلوب الذي يساعدني|ما الطريقة التي تساعدني|اي اسلوب يساعدني|اي طريقة تساعدني) على (?:تثبيت الايات في ذاكرتي|حفظ الايات عن ظهر قلب)$/u,
  /^what (?:method|routine|technique) could help me (?:learn (?:quran )?(?:verses|ayahs) by heart|memori[sz]e (?:quran )?(?:verses|ayahs))$/u,
  /^mit welcher (?:methode|technik) kann ich (?:koranverse|verse) (?:im gedachtnis behalten|auswendig lernen)$/u,
  /^comment (?:faire pour |puis je )?(?:retenir|memoriser|apprendre par c(?:oe|œ)ur) (?:un|ce) verset$/u,
  /^how (?:can|do) i (?:learn (?:a|this) (?:verse|ayah) by heart|memori[sz]e (?:a|this) (?:verse|ayah))$/u,
  /^(?:bir|bu) ayeti nasil (?:ezberleyebilirim|ezberlerim)$/u,
  /^wie kann ich (?:mir (?:einen|diesen) vers merken|(?:einen|diesen) vers auswendig lernen)$/u,
  /^كيف (?:يمكنني حفظ|احفظ) (?:ايه|اية|هذه الاية)$/u
 ],
 askGlobal:[
  /^quelle est ma (?:prochaine priorite|priorite de travail) parmi (?:toutes les sourates|les sourates du coran)$/u,
  /^quel exercice doit passer en premier a l echelle du coran$/u,
  /^(?:kur an|kuran) genelinde (?:siradaki|bir sonraki) calisma onceligim (?:hangisi|nedir)$/u,
  /^tum sureler arasinda (?:siradaki|bir sonraki) calisma onceligim (?:hangisi|nedir)$/u,
  /^ما اولويتي التالية في التدريب على مستوى القران (?:كله|باكمله)$/u,
  /^ما التمرين الذي له الاولوية بين جميع السور$/u,
  /^across (?:the quran|all surahs),? which exercise takes priority next$/u,
  /^what is my next training priority across (?:the quran|all surahs)$/u,
  /^welche (?:lernaufgabe|ubung) hat (?:koranweit|uber alle suren hinweg) als nachstes (?:vorrang|prioritat)$/u,
  /^quelle sourate (?:me conseilles tu de|devrais je) (?:travailler|reviser)$/u,
  /^(?:which|what) surah should i (?:work on|review|practice|practise) next$/u,
  /^sirada hangi sureyi (?:calisayim|tekrar edeyim)$/u,
  /^welche sure soll ich als nachstes (?:uben|wiederholen)$/u,
  /^ما السورة التي (?:اراجعها|اتدرب عليها) بعد ذلك$/u
 ],
 askProgress:[
  /^mes (?:scores|resultats)(?: de (?:recitation|memorisation))? (?:s ameliorent ils|sont ils meilleurs(?: qu avant| que la semaine derniere)?|montrent ils une amelioration)$/u,
  /^(?:tilavet|ezber) (?:puanlarim|sonuclarim) (?:eskisine|gecen haftaya|onceki calismalarima) gore daha iyi mi$/u,
  /^onceki calismalarimla karsilastirinca (?:sonucum|puanlarim) (?:iyilesiyor mu|daha iyi mi)$/u,
  /^هل تحسنت (?:درجات|نتايج) (?:تلاوتي|حفظي) مقارنة ب(?:الاسبوع الماضي|جلساتي السابقة)$/u,
  /^هل تظهر نتايجي السابقة ان مستواي يتحسن$/u,
  /^are my (?:practice|recitation|memori[sz]ation) (?:results|scores) (?:getting better(?: over time)?|better than (?:before|last week))$/u,
  /^have my (?:practice|recitation|memori[sz]ation) (?:results|scores) improved(?: over time| since (?:last week|earlier sessions))?$/u,
  /^sind meine (?:ubungsergebnisse|ubungsbezogenen ergebnisse|rezitationsergebnisse|lernergebnisse beim rezitieren) (?:besser als fruher|(?:im laufe der zeit|im vergleich zu fruher) besser geworden)$/u,
  /^ou en suis je dans (?:ma memorisation|ma recitation|mon apprentissage du coran)$/u,
  /^(?:kuran|kur an) ezberimde ne (?:durumdayim|kadar ilerledim)$/u,
  /^tilavetimde ne (?:durumdayim|kadar ilerledim)$/u,
  /^اين وصلت في (?:حفظ القران|حفظي للقران|تلاوتي)$/u,
  /^how far (?:have i come|along am i) (?:with|in) my (?:quran memori[sz]ation|recitation)$/u,
  /^wie weit bin ich(?: schon)? (?:beim koranlernen|mit meiner rezitation|mit dem auswendiglernen des korans)$/u,
  /^(?:est ce que )?je fais des progres(?: en recitation)?$/u,
  /^(?:ilerleme kaydediyor|ezberimde ilerliyor) muyum$/u,
  /^هل (?:هناك|يوجد) تحسن في (?:تلاوتي|حفظي)$/u,
  /^have i made (?:any |some )?progress(?: in my recitation)?$/u,
  /^habe ich mich (?:beim rezitieren )?verbessert$/u
 ],
 askSound:[
  /^pourquoi (?:le suivi (?:vocal|des mots)|le reperage) (?:perd (?:ma position|le fil)|s interrompt)(?: pendant (?:ma|la) recitation| (?:quand|lorsque) je recite)?$/u,
  /^(?:le suivi (?:vocal|des mots)|le reperage) (?:perd (?:ma position|le fil)|s interrompt) (?:pendant (?:ma|la) recitation|(?:quand|lorsque) je recite),? pourquoi$/u,
  /^(?:ses|kelime) takibi(?: tilavet sirasinda)? neden (?:kayboluyor|konumumu kaybediyor)$/u,
  /^tilavet sirasinda (?:ses|kelime) takibi neden (?:kayboluyor|konumumu kaybediyor)$/u,
  /^tilavet sirasinda kelime takibinin neden kayboldugunu merak ediyorum$/u,
  /^لماذا يفقد (?:تتبع الكلمات|التتبع الصوتي) (?:موضعي|مكاني)(?: اثناء (?:التلاوة|تلاوتي))?$/u,
  /^ما سبب فقدان (?:تتبع الكلمات|التتبع الصوتي) (?:لموضعها|لموضعي|للموضع) اثناء (?:التلاوة|تلاوتي)$/u,
  /^why does (?:the |my )?(?:voice|word) track(?:er|ing) lose (?:my position|its place|track of me)(?: when i recite| during (?:my )?recitation)?$/u,
  /^(?:warum|weshalb) verliert die (?:worterkennung|spracherkennung|wortverfolgung) (?:wahrend meiner rezitation )?(?:den anschluss|meine position)(?: beim rezitieren)?$/u,
  /^(?:le|mon) micro(?:phone)? ne (?:capte|detecte) plus ma voix(?: quand je recite)?$/u,
  /^mikrofon (?:tilavet sirasinda )?sesimi artik (?:almiyor|algilamiyor)$/u,
  /^الميكروفون لم يعد (?:يلتقط|يسمع) صوتي(?: اثناء التلاوة)?$/u,
  /^(?:the|my) (?:mic|microphone) (?:stops picking up|doesn t pick up) my voice(?: when i recite)?$/u,
  /^(?:das|mein) mikrofon (?:nimmt meine stimme(?: beim rezitieren)? nicht mehr auf|erfasst meine stimme(?: beim rezitieren)? nicht mehr)$/u,
  /^(?:le|mon) micro(?:phone)? (?:coupe|se coupe)(?: quand je recite)?$/u,
  /^(?:mikrofon )?sesimi neden (?:algilamiyor|duymuyor)$/u,
  /^لماذا لا (?:يسمعني|يلتقط صوتي) (?:الميكروفون|الميكروفون الداخلي)$/u,
  /^(?:the|my) (?:mic|microphone) keeps cutting out(?: when i recite)?$/u,
  /^(?:das|mein) mikrofon setzt (?:standig |immer wieder )?aus$/u
 ],
 askDifficulty:[
  /^sur quels (?:mots|versets|mots ou versets) ai je (?:le plus de mal|des difficultes)$/u,
  /^(?:en cok )?hangi (?:ayetleri|kelimeleri) (?:okurken|soylerken) (?:en cok )?(?:zorlaniyorum|zorlanmisim|takiliyorum)$/u,
  /^في اي (?:الايات|الكلمات) (?:واجهت|اواجه) اكثر (?:المشكلات|الصعوبات) اثناء (?:التدريب|التلاوة)$/u,
  /^which (?:verses|ayahs|words) (?:give me the most trouble|are (?:the )?hardest for me to recite|do i (?:struggle to recite most often|struggle with the most))$/u,
  /^welche (?:verse|worter) fallen mir (?:bei der rezitation |beim rezitieren )?(?:besonders schwer|am schwersten)$/u,
  /^bei welchen (?:versen|wortern) stocke ich beim rezitieren (?:am haufigsten|am meisten)$/u,
  /^quels (?:versets|mots) me (?:posent(?: encore)? probleme|donnent(?: encore)? du mal)$/u,
  /^hangi (?:ayetlerde|kelimelerde) (?:surekli|tekrar tekrar) (?:takiliyorum|hata yapiyorum)$/u,
  /^في اي (?:الايات|الكلمات) (?:اتعثر باستمرار|اكرر الاخطاء)$/u,
  /^which (?:verses|ayahs|words) (?:am i still getting wrong|do i keep getting wrong)$/u,
  /^bei welchen (?:versen|wortern) (?:komme ich immer wieder ins stocken|mache ich wiederholt fehler)$/u,
  /^(?:peux tu|tu peux) me dire ou je (?:fais des erreurs|me trompe)$/u,
  /^(?:can|could) you tell me where i (?:make mistakes|struggle)$/u,
  /^(?:en cok )?nerede hata yaptigimi soyler misin$/u,
  /^kannst du mir sagen,? wo ich (?:fehler mache|schwierigkeiten habe)$/u,
  /^(?:هل يمكنك ان تخبرني )?اين (?:اخطي|ارتكب الاخطاء)$/u,
  /^sur quels (?:mots|versets) (?:je bloque|est ce que je bloque)$/u,
  /^(?:en cok )?nerede hata yapiyorum$/u,
  /^ما (?:اكثر|ابرز) اخطايي(?: في التلاوة)?$/u,
  /^where am i struggling(?: the most| in my recitation)?$/u,
  /^wo mache ich (?:die meisten )?fehler$/u
 ],
 askPlan:[
  /^quels (?:passages|versets) (?:me conseilles tu (?:de (?:travailler|reviser)|d etudier)|devrais je (?:etudier|travailler|reviser)) aujourd hui$/u,
  /^bugun hangi (?:ayetlere odaklanmami|ayetleri (?:calismami|tekrar etmemi)) (?:onerirsin|tavsiye edersin)$/u,
  /^ما (?:الايات|المقاطع) التي تنصحني (?:بمراجعتها|بالتركيز عليها) (?:في تدريب )?اليوم$/u,
  /^which (?:passages|verses|ayahs) (?:would you advise me to|should i) (?:work on|review|focus on|practise|practice) today$/u,
  /^welche verse empfiehlst du mir (?:heute zum uben|fur das heutige lernen)$/u,
  /^welche verse sollte ich heute (?:wiederholen|uben)$/u,
  /^je (?:revise|travaille) quoi aujourd hui$/u,
  /^bugun (?:neyi|ne) tekrar edeyim$/u,
  /^ماذا علي ان (?:اراجع|احفظ) اليوم$/u,
  /^what (?:do|should|can) i (?:work on|review|practise|practice) today$/u,
  /^was (?:ube|wiederhole) ich heute$/u
 ]
};
export function suggestNoorQuestion(value){
 if(typeof value!=='string'||value.length>NOOR_QUESTION_MAX||!value.trim())return null;
 const normalized=normalizeNoorQuestion(value);
 if(noorQuestions.has(normalized)){
  const topic=noorQuestions.get(normalized);
  return topic?{topic,match:'exact'}:null;
 }
 // Only a leading name with an explicit separator is an address. Never
 // strip arbitrary clauses, or combine a new address with fuzzy matching.
 const addressed=normalized.replace(/^(?:noor(?: ai)?|(?:يا )?نور(?: ai)?)\s*[,،:]\s*/u,'');
 const phrase=stripNoorPoliteness(addressed);
 if(noorQuestions.has(phrase)){
  const topic=noorQuestions.get(phrase);
  return topic?{topic,match:'polite'}:null;
 }
 const matches=Object.entries(noorConversationalForms).filter(([,forms])=>forms.some(form=>form.test(phrase)));
 if(matches.length>1)return null;
 if(matches.length===1)return {topic:matches[0][0],match:'phrase'};
 if(addressed!==normalized)return null;
 const words=phrase.split(' ');
 if(words.length<2||phrase.length<12||!words.every(w=>/^\p{L}+$/u.test(w)))return null;
 const topics=new Set();
 for(const pattern of noorPatterns){
  if(pattern.words.length!==words.length)continue;
  const differences=[];
  for(let i=0;i<words.length;i++)if(words[i]!==pattern.words[i]){differences.push(i);if(differences.length>1)break;}
  if(differences.length!==1)continue;
  const index=differences[0];
  if(!oneNoorTypo(words[index],pattern.words[index]))continue;
  // Ambiguous exact phrases also block nearby approximations.
  if(!pattern.topic)return null;
  topics.add(pattern.topic);
  if(topics.size>1)return null;
 }
 return topics.size===1?{topic:topics.values().next().value,match:'typo'}:null;
}

// Noor AI: explainable local pedagogical recommendations, not a generative
// model or independent acoustic/tajwid assessment. No new storage or network.
export function readNoorCoach(storage,{surah,counts,now=Date.now()}={}){
 if(!Number.isInteger(surah)||surah<1||surah>114||!validHafizCounts(counts)||
    counts.length!==HAFIZ_VERSE_TOTALS[surah-1]||!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime()))return null;
 const sessions=readHistory(storage);
 const personal=distinctSessions(sessions).filter(r=>r.surah===surah&&['memorization','exam'].includes(r.mode)&&
  r.endedAt<=now&&r.to<=counts.length&&r.score!==null&&['stopped','completed'].includes(r.reason)&&
  (r.cueAyah==null||(r.mode==='exam'&&Number.isInteger(r.cueAyah)&&r.cueAyah>=1&&r.cueAyah===r.from-1))&&
  r.total===counts.slice(r.from-1,r.to).reduce((a,b)=>a+b,0)&&
  r.errors.every(e=>validRef(e.location,surah,counts,r.from,r.to))).sort(compareHafiz);
 // Compare only like-for-like personal attempts, never different passages,
 // modes or continuation prompts. A score trend is not proof of mastery.
 const latest=personal.at(-1);
 const earlier=latest&&personal.slice(0,-1).reverse().find(r=>r.mode===latest.mode&&r.from===latest.from&&
  r.to===latest.to&&(r.cueAyah??null)===(latest.cueAyah??null)&&r.hints===latest.hints&&r.endedAt<latest.startedAt);
 const trend=earlier?{previous:earlier.score,current:latest.score,delta:latest.score-earlier.score,from:latest.from,to:latest.to}:null;
 // Seven local calendar days (including today), scored compatible sessions only.
 // A partially recognized attempt is activity, not a successful verse.
 const completed=weeklyVerseProgress(personal,{now});
 const days=new Set(completed.days.map(row=>row.day));
 const recent=personal.filter(row=>days.has(dayKey(row.endedAt)));
 const week={assessed:recent.length,days:new Set(recent.map(row=>dayKey(row.endedAt))).size,
  successes:completed.total};
 // Repeat the last unassisted compatible assessment, preserving the scored
 // interval and continuation cue, never replaying an arbitrary/random prompt.
 const retake=latest&&latest.hints===0?{surah,ayah:latest.from,endAyah:latest.to,mode:latest.mode,
  cueAyah:latest.cueAyah??null,referenceId:latest.id,endedAt:latest.endedAt,score:latest.score}:null;
 // A clean later targeted attempt already defers a historical difficulty.
 const priorities=coachPriorities(personal,surah);
 const difficulty=priorities[0]?.difficulty??null;
 const targeted=personal.filter(selfAssessmentEligible);
 const assessment=targeted.at(-1);
 const byVerse=new Map(targeted.map(r=>[r.from,r]));
 const selfPriority=[...byVerse.values()].filter(r=>['hard','medium'].includes(r.selfAssessment))
  .sort((a,b)=>Number(b.selfAssessment==='hard')-Number(a.selfAssessment==='hard')||compareHafiz(b,a))[0];
 const due=readSpacedVerseReview(storage,{surah,counts,now})?.filter(r=>r.due)??[];
 const transitions=readContinuationProgress(storage,{surah,counts,now})?.priorities??[];
 let task=null;
 if(due.length){
  const row=due.slice().sort((a,b)=>a.dueDay.localeCompare(b.dueDay)||a.ayah-b.ayah)[0];
  task={kind:'due',surah,ayah:row.ayah,endAyah:row.ayah,mode:'memorization',dueCount:due.length};
 }else if(transitions.length){
  const row=transitions[0];
  task={kind:'transition',surah,ayah:row.ayah,endAyah:row.ayah,mode:'exam',cueAyah:row.cueAyah,recurrence:row.recurrence};
 }else if(difficulty){
  task={kind:'repair',surah,ayah:difficulty.ayah,endAyah:difficulty.ayah,mode:'memorization',errorClass:difficulty.errorClass,sessions:difficulty.sessions};
 }else if(selfPriority){
  task={kind:'self',surah,ayah:selfPriority.from,endAyah:selfPriority.to,mode:'memorization',rating:selfPriority.selfAssessment};
 }else{
  const plan=readDailyTrainingPlan(storage,{surah,counts,now});
  const next=plan?.tasks.find(r=>r.kind==='learn'||r.kind==='exam');
  if(next)task={...next};
 }
 return {surah,trend,week,retake,difficulty,priorities,task,assessed:personal.length,assessment:assessment?{id:assessment.id,endedAt:assessment.endedAt,ayah:assessment.from,value:assessment.selfAssessment??null}:null};
}


// Optional subjective confidence, only for a saved single-verse memorization
// attempt. Never changes machine score, checkpoints, or verified progress.
export const SELF_ASSESSMENTS=Object.freeze(['hard','medium','confident']);
function selfAssessmentEligible(r){
 return r.mode==='memorization'&&r.from===r.to&&r.score!==null&&
  ['stopped','completed'].includes(r.reason);
}
export function setSelfAssessment(storage,{id,endedAt,surah},value){
 if(value!==null&&!SELF_ASSESSMENTS.includes(value))return false;
 try{
  const raw=JSON.parse(storage.getItem(HISTORY_KEY)||'null');
  if(raw?.version!==1||!Array.isArray(raw.sessions)||raw.sessions.length>200)return false;
  const last=distinctSessions(readHistory(storage)).filter(r=>r.surah===surah&&selfAssessmentEligible(r)&&r.endedAt<=Date.now()).sort(compareHafiz).at(-1);
  if(!last||last.id!==id||last.endedAt!==endedAt)return false;
  const index=raw.sessions.findLastIndex(r=>isResult(r)&&r.id===id&&r.endedAt===endedAt&&r.surah===surah);
  if(index<0)return false;
  const next={...raw.sessions[index]};
  if(value===null)delete next.selfAssessment;else next.selfAssessment=value;
  raw.sessions[index]=next;
  // Do not call saveResult: rating a past session must never replay it.
  storage.setItem(HISTORY_KEY,JSON.stringify(raw));return true;
 }catch{return false;}
}


// Learner's local review annotation, not verified evidence. Keep the engine
// outcome, score and existing durable checkpoints unchanged. Changing a past
// result must not replay/overwrite older progress that may already be evicted.
export function setFlagDisputed(storage,{id,endedAt,surah,errorId},disputed){
 if(typeof disputed!=='boolean'||typeof errorId!=='string')return false;
 try{
  const raw=JSON.parse(storage.getItem(HISTORY_KEY)||'null');
  if(raw?.version!==1||!Array.isArray(raw.sessions)||raw.sessions.length>200)return false;
  const index=raw.sessions.findLastIndex(r=>isResult(r)&&r.id===id);
  if(index<0)return false;
  const r=raw.sessions[index];
  if(r.endedAt!==endedAt||r.surah!==surah||!['memorization','exam'].includes(r.mode)||
     !['stopped','completed'].includes(r.reason)||r.endedAt>Date.now())return false;
  const flag=r.errors.find(e=>e.id===errorId&&e.state==='confirmed');
  if(!flag)return false;
  const errors=r.errors.map(e=>{
   if(e.state!=='confirmed'||flagPosition(e)!==flagPosition(flag))return e;
   const next={...e};
   if(disputed)next.disputed=true;else delete next.disputed;
   return next;
  });
  raw.sessions[index]={...r,errors};
  storage.setItem(HISTORY_KEY,JSON.stringify(raw));return true;
 }catch{return false;}
}
