// UI bookkeeping around Tilawa's public events. No microphone or model code.
export const MODES = ['reading', 'memorization', 'exam', 'teacher'];
export const ERROR_CLASSES = ['wrong_word', 'omitted_word', 'skipped_passage', 'added_word'];
export const HISTORY_KEY = 'deen-recitation-history-v1';
const keyOf = ref => `${ref.ayah}:${ref.word}`;
const unwrap = ref => ref && typeof ref.word === 'object' ? ref.word : ref;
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
  constructor({ surah, counts, from = 1, to = counts.length, mode = 'reading', cueAyah = null, now = Date.now(), id = globalThis.crypto?.randomUUID?.() || String(now) }) {
    selectPassage({ surah, counts, from, to, mode });
    Object.assign(this, { surah, counts: [...counts], from, to, mode, cueAyah, id, startedAt: now });
    this.recognized = new Set(); this.hints = new Set(); this.errors = new Map(); this.lastPosition = null; this.finished = null;
    this.total = counts.slice(from - 1, to).reduce((a, b) => a + b, 0);
  }
  locate(ref) { return validRef(ref, this.surah, this.counts, this.from, this.to); }
  position(event) {
    if (this.finished || event?.type !== 'position' || event.state !== 'locked' || event.hold || event.spanHold) return null;
    const observed = this.locate(event.observed?.[0]?.word);
    if (!observed) return null;
    if (this.mode !== 'reading') {
      const expected = this.locate(event.expected);
      if (!expected || keyOf(expected) !== keyOf(observed)) return null;
    }
    this.recognized.add(keyOf(observed)); this.lastPosition = observed;
    return observed;
  }
  checker(event) {
    if (this.finished || event?.type !== 'checker' || !ERROR_CLASSES.includes(event.errorClass) ||
        typeof event.id !== 'string' || !event.id || event.id.length > 160 ||
        !['confirmed', 'resolved', 'uncertain'].includes(event.state)) return false;
    const location = this.locate(event.location);
    if (!location) return false;
    const previous = this.errors.get(event.id);
    const timeMs = Number.isFinite(event.timeMs) && event.timeMs >= 0 ? event.timeMs : previous?.timeMs || 0;
    if (previous && timeMs < previous.timeMs) return false;
    if (!previous && event.state !== 'confirmed') return false;
    this.errors.set(event.id, { id: event.id, errorClass: event.errorClass, state: event.state, location, timeMs,
      selfCorrected: event.state === 'resolved' || !!previous?.selfCorrected });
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
    const covered = new Set([...this.recognized, ...active.map(e => keyOf(e.location))]).size;
    const evidence = this.recognized.size > 0 || active.length > 0;
    return { total: this.total, recognized: this.recognized.size, coverage: Math.round(100 * this.recognized.size / this.total),
      score: evidence ? Math.round(100 * correct / this.total) : null, complete: covered === this.total,
      hints: this.hints.size, errors, activeErrors: active.length,
      corrections: errors.filter(e => e.selfCorrected && e.state !== 'uncertain').length };
  }
  finish(reason = 'stopped', now = Date.now()) {
    if (!this.finished) this.finished = { id: this.id, surah: this.surah, from: this.from, to: this.to,
      mode: this.mode, cueAyah: this.cueAyah, startedAt: this.startedAt, endedAt: now,
      durationMs: Math.max(0, now - this.startedAt), reason, ...this.summary(), teacher: null };
    return this.finished;
  }
}
export function isResult(r) {
  return r && typeof r.id === 'string' && r.id.length > 0 && r.id.length <= 160 && MODES.includes(r.mode) &&
    Number.isInteger(r.surah) && r.surah >= 1 && r.surah <= 114 && Number.isInteger(r.from) && r.from >= 1 &&
    Number.isInteger(r.to) && r.to >= r.from && r.to <= 286 && Number.isFinite(r.startedAt) &&
    Number.isFinite(r.endedAt) && r.endedAt >= r.startedAt && Number.isFinite(r.durationMs) && r.durationMs >= 0 &&
    Number.isInteger(r.total) && r.total > 0 && r.total <= 100000 && Number.isInteger(r.recognized) && r.recognized >= 0 && r.recognized <= r.total &&
    typeof r.complete === 'boolean' && r.coverage === Math.round(100 * r.recognized / r.total) &&
    (r.score === null || Number.isFinite(r.score) && r.score >= 0 && r.score <= 100) &&
    Number.isInteger(r.hints) && r.hints >= 0 && r.hints <= r.total && Array.isArray(r.errors) && r.errors.length <= 2000 &&
    r.activeErrors === r.errors.filter(e => e?.state === 'confirmed').length &&
    Number.isInteger(r.corrections) && r.corrections >= 0 && r.corrections <= r.errors.length &&
    (!r.teacher || (r.mode === 'teacher' && ['validated','review'].includes(r.teacher.outcome) &&
      typeof r.teacher.note === 'string' && r.teacher.note.length <= 2000 && Number.isFinite(r.teacher.reviewedAt))) &&
    r.errors.every(e => e && typeof e.id === 'string' && ERROR_CLASSES.includes(e.errorClass) &&
      ['confirmed','resolved','uncertain'].includes(e.state) && e.location?.surah === r.surah &&
      Number.isInteger(e.location.ayah) && e.location.ayah >= r.from && e.location.ayah <= r.to &&
      Number.isInteger(e.location.word) && e.location.word >= 1 && e.location.word <= 1000);
}
export function readHistory(storage) {
  try { const data = JSON.parse(storage.getItem(HISTORY_KEY) || 'null'); return data?.version === 1 && Array.isArray(data.sessions) ? data.sessions.filter(isResult).slice(-200) : []; }
  catch { return []; }
}
export function saveResult(storage, result) {
  if (!isResult(result)) return false;
  try {
    const sessions = readHistory(storage).filter(r => r.id !== result.id); sessions.push(result);
    storage.setItem(HISTORY_KEY, JSON.stringify({ version: 1, sessions: sessions.slice(-200) })); return true;
  } catch { return false; }
}
export function teacherReview(result, outcome, note, now = Date.now()) {
  if (!isResult(result) || result.mode !== 'teacher' || !['validated','review'].includes(outcome) || result.recognized === 0) throw new Error('invalidReview');
  return { ...result, teacher: { outcome, note: String(note).slice(0, 2000), reviewedAt: now } };
}
const dayKey = time => { const d = new Date(time); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
export function progression(sessions, now = Date.now()) {
  const valid = sessions.filter(isResult);
  const today = dayKey(now), todaySessions = valid.filter(r => dayKey(r.startedAt) === today);
  const scored = valid.filter(r => r.score !== null);
  const days = new Set(scored.map(r => dayKey(r.startedAt))); let streak = 0; const d = new Date(now);
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate()-1);
  while (days.has(dayKey(d.getTime()))) { streak++; d.setDate(d.getDate()-1); }
  const review = new Map();
  for (const r of valid) for (const e of r.errors) if (e.state === 'confirmed') {
    const key = `${r.surah}:${e.location.ayah}:${e.location.word}:${e.errorClass}`;
    const old = review.get(key); review.set(key, { ...e, count: (old?.count || 0)+1, lastAt: r.endedAt });
  }
  return { sessions: valid.length, minutes: Math.round(valid.reduce((n,r)=>n+r.durationMs,0)/60000),
    average: scored.length ? Math.round(scored.reduce((n,r)=>n+r.score,0)/scored.length) : null,
    todayWords: todaySessions.reduce((n,r)=>n+r.recognized,0), streak,
    review: [...review.values()].sort((a,b)=>b.count-a.count || b.lastAt-a.lastAt),
    recent: valid.slice(-7).map(r => ({ id:r.id, score:r.score, endedAt:r.endedAt })) };
}

// AlQuran Cloud prepends the unnumbered basmala to ayah 1 except in surahs 1 and 9.
// Tilawa coordinates refer to numbered ayah words. Keep the basmala in the page header.
const normalizeArabic = value => value.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ـ/g,'').replace(/[^\u0621-\u064A]/g,'');
export function normalizeVerseText(text, surah, ayah) {
  const parts = String(text).trim().split(/\s+/);
  if (surah !== 1 && surah !== 9 && ayah === 1 && parts.length > 4 && parts.slice(0,4).map(normalizeArabic).join(' ') === 'بسم الله الرحمن الرحيم') return parts.slice(4).join(' ');
  return parts.join(' ');
}
export function verseWords(text) {
  const tokens = [];
  for (const part of String(text).trim().split(/\s+/).filter(Boolean)) {
    if (normalizeArabic(part)) tokens.push(part);
    else if (tokens.length) tokens[tokens.length-1] += ' ' + part;
  }
  return tokens;
}
