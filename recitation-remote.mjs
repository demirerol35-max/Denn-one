import { isResult } from './recitation-core.mjs';

export const REMOTE_KEY = 'deen-recitation-remote-v1';
const MAX_CODE = 200000;
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const integer = (n,min,max) => Number.isInteger(n) && n >= min && n <= max;
export function validChallenge(c) {
  return !!c && typeof c.id === 'string' && /^[a-zA-Z0-9-]{8,80}$/.test(c.id) &&
    integer(c.surah,1,114) && integer(c.from,1,286) && integer(c.to,c.from,286) &&
    (c.cueAyah === null || integer(c.cueAyah,1,c.from-1) && c.cueAyah === c.from-1) &&
    typeof c.title === 'string' && c.title.length <= 100 && Number.isFinite(c.createdAt) && c.createdAt > 0;
}
function cleanChallenge(c) {
  if (!validChallenge(c)) throw Error('remoteInvalid');
  return {id:c.id,surah:c.surah,from:c.from,to:c.to,cueAyah:c.cueAyah,title:c.title,createdAt:c.createdAt};
}
export function createChallenge(config, title, now = Date.now(), id = crypto.randomUUID()) {
  return cleanChallenge({id,surah:config.surah,from:config.from,to:config.to,cueAyah:config.cueAyah ?? null,title:String(title).trim().slice(0,100),createdAt:now});
}
function cleanResult(result, challenge) {
  if (!isResult(result) || result.mode !== 'teacher' || result.surah !== challenge.surah ||
    result.from !== challenge.from || result.to !== challenge.to || (result.cueAyah ?? null) !== challenge.cueAyah) throw Error('remoteMismatch');
  return {assignmentId:challenge.id,...Object.fromEntries(['id','surah','from','to','mode','cueAyah','startedAt','endedAt','durationMs','reason',
    'total','recognized','coverage','score','complete','hints','errors','activeErrors','corrections','teacher'].map(k => [k,result[k]]))};
}
function cleanPacket(packet) {
  if (packet?.app !== 'Deen One' || packet.version !== 1 || !['challenge','submission','review'].includes(packet.kind)) throw Error('remoteInvalid');
  const challenge = cleanChallenge(packet.challenge);
  const clean = {app:'Deen One',version:1,kind:packet.kind,challenge};
  if (packet.kind !== 'challenge') {
    clean.result = cleanResult(packet.result,challenge);
    if (packet.kind === 'submission') clean.result.teacher = null;
    else if (!clean.result.teacher || clean.result.score === null) throw Error('remoteInvalid');
  }
  return clean;
}
export function encodePacket(kind, challenge, result) {
  const json = JSON.stringify(cleanPacket({app:'Deen One',version:1,kind,challenge,result}));
  const bytes = new TextEncoder().encode(json);
  let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte);
  const code = 'DEEN1.' + btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  if (code.length > MAX_CODE) throw Error('remoteTooLarge');
  return code;
}
export function decodePacket(code) {
  if (typeof code !== 'string' || code.length > MAX_CODE || !/^DEEN1\.[A-Za-z0-9_-]+$/.test(code.trim())) throw Error('remoteInvalid');
  try {
    const raw = atob(code.trim().slice(6).replace(/-/g,'+').replace(/_/g,'/'));
    const json = new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0)));
    return cleanPacket(JSON.parse(json));
  } catch (error) { throw Error(error.message === 'remoteMismatch' ? 'remoteMismatch' : 'remoteInvalid'); }
}
export function readRemote(storage) {
  try {
    const data = JSON.parse(storage.getItem(REMOTE_KEY) || 'null');
    if (data?.version !== 1 || !Array.isArray(data.entries)) return [];
    return data.entries.filter(e => ['teacher','learner'].includes(e?.role) && validChallenge(e.challenge)).slice(-100).map(e => ({
      role:e.role,challenge:cleanChallenge(e.challenge),
      results:(Array.isArray(e.results)?e.results:[]).slice(-50).filter(r=>{try{cleanResult(r,e.challenge);return true;}catch{return false;}})
    }));
  } catch { return []; }
}
export function saveRemote(storage, entries) {
  try { storage.setItem(REMOTE_KEY,JSON.stringify({version:1,entries:entries.slice(-100)})); return true; } catch { return false; }
}
export function sameAttempt(a,b) {
  const keys = ['id','surah','from','to','mode','cueAyah','startedAt','endedAt','durationMs','reason','total','recognized','coverage','score','complete','hints','errors','activeErrors','corrections'];
  return keys.every(k=>same(a[k],b[k]));
}
// Teacher imports stay in the remote inbox, never in the teacher's own practice statistics.
export function receivePacket(entries, packet) {
  const incoming = cleanPacket(packet), next = structuredClone(entries);
  const entry = next.find(e=>e.challenge.id === incoming.challenge.id);
  if (incoming.kind === 'challenge') {
    if (entry && !same(entry.challenge,incoming.challenge)) throw Error('remoteMismatch');
    if (!entry) next.push({role:'learner',challenge:incoming.challenge,results:[]});
    return next;
  }
  if (!entry || !same(entry.challenge,incoming.challenge)) throw Error('remoteUnknown');
  if (entry.role !== (incoming.kind === 'submission' ? 'teacher' : 'learner')) throw Error('remoteMismatch');
  const previous = entry.results.find(r=>r.id===incoming.result.id);
  if (incoming.kind === 'review' && (!previous || !sameAttempt(previous,incoming.result))) throw Error('remoteMismatch');
  if (previous && incoming.kind === 'submission') {
    if (!sameAttempt(previous,incoming.result)) throw Error('remoteMismatch');
    return next; // Reimport never clears an existing teacher review.
  }
  entry.results = [...entry.results.filter(r=>r.id!==incoming.result.id),incoming.result].slice(-50);
  return next;
}
