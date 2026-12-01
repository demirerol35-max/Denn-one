import { RecitationAttempt, selectPassage, readHistory, saveResult, progression, teacherReview, MODES } from './recitation-core.mjs';
import { t, language } from './recitation-i18n.mjs';
import { shareReport, reportText, downloadReport } from './recitation-share.mjs';
import { initRemoteStudy } from './recitation-remote-ui.mjs';

const $ = id => document.getElementById(id);
const root = $('self-training'), start = $('tilawa-try'), stop = $('tilawa-stop'), selector = $('practice-surah');
const mode = $('tilawa-mode'), range = $('tilawa-range'), last = $('tilawa-last-verse'), page = $('practice-page');
const classicStart = $('practice-start'), classicStop = $('practice-stop');
let engine = null, session = null, mic = null, attempt = null, result = null, prepared = null;
let phase = 'idle', epoch = 0, endPromise = null, statusKey = 'ready', statusParams = {}, saved = true;
let remoteStudy = null;
const storage = { getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value) };
const busy = () => phase !== 'idle';
const isExam = () => mode.value === 'exam' || mode.value === 'teacher';
const element = (tag, text, className) => { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; if (className) el.className = className; return el; };
const button = (text, action) => { const el = element('button', text, 'outline'); el.type = 'button'; el.addEventListener('click', action); return el; };
const say = (key, params = {}) => { statusKey = key; statusParams = params; $('tilawa-status').textContent = t(key, params); };
const label = (id, key) => { const node = $(id); node.removeAttribute('data-i18n'); node.textContent = t(key); };
const setOwnText = (node, text) => { if (!node) return; node.removeAttribute('data-i18n'); node.textContent = text; };

// Keep the established microphone buttons and Mushaf; add study tools alongside them.
for (const name of ['exam','teacher']) { const option = element('option'); option.value = name; mode.append(option); }
mode.value = 'memorization';
range.insertAdjacentHTML('afterbegin', '<label for="tilawa-first-verse" data-recitation-label="first"></label><input id="tilawa-first-verse" type="number" min="1" step="1" value="1" inputmode="numeric">');
range.querySelector('label[for="tilawa-last-verse"]').dataset.recitationLabel = 'last';
range.insertAdjacentHTML('afterend', `<div id="recitation-exam-setup" hidden>
 <label for="recitation-prompt" data-recitation-label="prompt"></label>
 <select id="recitation-prompt"><option value="start" data-recitation-label="startPrompt"></option><option value="continue" data-recitation-label="continuePrompt"></option><option value="random" data-recitation-label="randomPrompt"></option></select>
 <button type="button" class="outline" id="recitation-prepare" data-recitation-label="prepare"></button>
 <p id="recitation-challenge" role="status"></p><p id="recitation-cue" lang="ar" dir="rtl"></p>
</div>`);
stop.insertAdjacentHTML('afterend', '<button type="button" class="outline" id="recitation-hint" disabled data-recitation-label="hint"></button>');
$('deen-recite-engine').insertAdjacentHTML('afterend', `<section class="recitation-study" id="recitation-summary" hidden aria-labelledby="recitation-summary-title">
 <h3 id="recitation-summary-title" data-recitation-label="summary"></h3><p id="recitation-result"></p><p id="recitation-counts"></p>
 <div id="recitation-result-errors"></div><div class="row"><button type="button" class="outline" id="recitation-retry" data-recitation-label="retry"></button><button type="button" class="outline" id="recitation-export" data-recitation-label="export"></button></div>
 <fieldset id="recitation-teacher-review" hidden><legend data-recitation-label="teacherTitle"></legend>
 <label for="recitation-teacher-note" data-recitation-label="teacherNote"></label><textarea id="recitation-teacher-note" maxlength="2000" rows="3"></textarea>
 <select id="recitation-teacher-outcome" aria-label="Teacher assessment"><option value="review" data-recitation-label="review"></option><option value="validated" data-recitation-label="validated"></option></select>
 <button type="button" class="outline" id="recitation-save-review" data-recitation-label="saveReview"></button><p id="recitation-teacher-status" role="status"></p></fieldset>
 <p id="recitation-save-status" role="status"></p></section>
<section class="recitation-study" aria-labelledby="recitation-stats-title"><h3 id="recitation-stats-title" data-recitation-label="stats"></h3>
 <p id="recitation-stats"></p><p id="recitation-average"></p><label for="recitation-goal" data-recitation-label="goal"></label>
 <input id="recitation-goal" type="number" min="1" max="10000" step="1" value="50"><p id="recitation-goal-status"></p><progress id="recitation-goal-progress" max="50" value="0"></progress>
 <details><summary data-recitation-label="frequent"></summary><div id="recitation-frequent"></div></details>
 <details><summary data-recitation-label="history"></summary><div id="recitation-history"></div></details>
 <p class="note" data-recitation-label="localNote"></p></section>`);
root.querySelector('.practice-mushaf').after($('recitation-summary'), $('recitation-stats-title').closest('section'));
const first = $('tilawa-first-verse'), prompt = $('recitation-prompt');
try { const goal = Number(storage.getItem('deen-recitation-goal')); if (Number.isInteger(goal) && goal > 0 && goal <= 10000) $('recitation-goal').value = String(goal); } catch {}

function snapshot() { return window.deenTilawaPassage?.(); }
function parameters(requestedMode = mode.value) {
  const data = snapshot();
  if (!data || data.surah !== Number(selector.value)) throw Error('invalidRange');
  const counts = data.counts;
  const from = requestedMode === 'reading' ? 1 : Number(first.value);
  const to = requestedMode === 'reading' ? counts.length : last.value.trim() ? Number(last.value) : Math.min(counts.length, from + 4);
  const random = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; };
  return { counts, ...selectPassage({ surah: data.surah, counts, from, to, mode: requestedMode, prompt: prompt.value, random }) };
}
function setup() {
  range.hidden = mode.value === 'reading'; $('recitation-exam-setup').hidden = !isExam();
  const data = snapshot(); const max = data?.surah === Number(selector.value) ? data.counts.length : 0;
  first.max = last.max = String(max || 1); last.min = first.value;
  start.disabled = busy() || !max;
  $('recitation-prepare').disabled = busy() || !max;
  $('recitation-challenge').textContent = prepared ? t('challenge', prepared) : '';
  $('recitation-cue').textContent = prepared?.cueAyah ? data.verses[prepared.cueAyah-1] : '';
  updateHint();
  if (!busy() && !result && max) window.deenTilawaMemorize?.(1, max, mode.value !== 'reading');
}
function controls() {
  const locked = busy();
  for (const el of [selector, mode, first, last, prompt, $('practice-reset'), $('practice-jump-verse'), $('practice-jump-button'), $('recitation-prepare'), $('practice-transcript'), $('practice-compare')]) el.disabled = locked;
  if (remoteStudy?.active) for (const el of [selector,mode,first,last,prompt,$('recitation-prepare'),$('practice-reset'),$('practice-jump-verse'),$('practice-jump-button')]) el.disabled = true;
  if (locked) classicStart.disabled = true;
  else classicStart.disabled = !(window.SpeechRecognition || window.webkitSpeechRecognition) || !snapshot()?.counts.length;
  stop.disabled = !locked || phase === 'stopping'; setup();
  $('recitation-retry').disabled = locked;
}
function prepare() {
  if (busy()) return;
  try { prepared = parameters(); setup(); say('ready'); } catch (error) { say(error.message === 'continueRange' ? 'continueRange' : 'invalidRange'); }
}
function resetPreparation() { prepared = null; setup(); }
function clearMarks() {
  window.deenTilawaClear?.(); window.deenTilawaMarkMistakes?.([]);
  page.querySelectorAll('.is-tilawa-recognized').forEach(el => el.classList.remove('is-tilawa-recognized'));
}
function renderProgress() {
  if (!attempt) return;
  const summary = attempt.summary();
  setOwnText($('practice-progress'), t('progress', { n: summary.recognized, total: summary.total }));
  $('practice-meter').setAttribute('aria-valuenow', String(summary.coverage));
  $('practice-meter-fill').style.width = summary.coverage + '%';
  if (attempt.lastPosition) setOwnText($('practice-current-verse'), t('verse', { n: attempt.lastPosition.ayah, total: attempt.counts.length }));
}
function renderMistakes() {
  const issues = attempt ? [...attempt.errors.values()].filter(e => e.state === 'confirmed') : [];
  window.deenTilawaMarkMistakes?.(isExam() && busy() ? [] : issues);
  $('tilawa-mistake-list').replaceChildren();
  $('tilawa-mistake-panel').hidden = !issues.length || isExam() && busy();
  setOwnText($('tilawa-mistake-summary'), t('mistakes', { n: issues.length }));
  $('tilawa-review-first').hidden = !issues.length;
  for (const issue of issues) $('tilawa-mistake-list').append(button(errorText(issue), () => goTo(issue.location)));
}
function errorText(issue) { return `${t(issue.errorClass)} · ${t('position', issue.location)}`; }
function goTo(ref) {
  window.deenTilawaGoToVerse?.(ref.surah, ref.ayah);
  window.deenTilawaWordElement?.(ref.ayah, ref.word)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
$('tilawa-review-first').addEventListener('click', () => { const issue = [...(attempt?.errors.values() || [])].find(e => e.state === 'confirmed'); if (issue) goTo(issue.location); });
function accept(event, id) {
  if (id !== epoch || !attempt || !['running','stopping'].includes(phase)) return;
  if (event.type === 'position') {
    const ref = attempt.position(event); if (!ref) return;
    const exam = attempt.mode === 'exam' || attempt.mode === 'teacher';
    if (!exam) {
      if (attempt.mode === 'memorization') window.deenTilawaMemoryReveal?.(ref.ayah, ref.word);
      window.deenTilawaWordElement?.(ref.ayah, ref.word)?.classList.add('is-tilawa-recognized');
      window.deenTilawaPreview?.({ surah: ref.surah, ayah: ref.ayah, word_index: ref.word-1, total_words: attempt.counts[ref.ayah-1] });
    }
    if ($('practice-auto-follow').checked) window.deenTilawaGoToVerse?.(ref.surah, ref.ayah);
    setOwnText($('practice-live-feedback'), t('position', ref)); renderProgress(); updateHint();
  }
  if (event.type === 'checker' && attempt.checker(event)) { renderMistakes(); renderProgress(); }
}
function updateHint() {
  const disabled = phase !== 'running' || attempt?.mode === 'reading' || !window.deenTilawaNextHidden?.();
  $('recitation-hint').disabled = disabled;
  if ($('deen-focus-hint')) $('deen-focus-hint').disabled = disabled;
}
window.deenTilawaHint = () => {
  if (phase !== 'running' || attempt?.mode === 'reading') return;
  const ref = window.deenTilawaNextHidden?.(); if (!ref || !attempt.hint(ref)) return;
  window.deenTilawaMemoryReveal?.(ref.ayah, ref.word); updateHint();
};
$('recitation-hint').addEventListener('click', window.deenTilawaHint);
new MutationObserver(updateHint).observe(page, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });

async function finish(reason = 'stopped') {
  if (endPromise) return endPromise;
  if (phase === 'idle') return;
  // Loading cancellation invalidates callbacks; a running session must drain before invalidation.
  if (phase === 'loading') epoch++;
  const id = epoch, oldMic = mic, oldSession = session, oldEngine = engine;
  mic = null; session = null; engine = null; phase = 'stopping'; controls(); say('stopping');
  endPromise = (async () => {
    let drainFailed = false;
    try { await oldMic?.stop(); } catch { drainFailed = true; }
    try { await oldSession?.end?.(); } catch { drainFailed = true; }
    if (attempt && !attempt.finished) { result = attempt.finish(drainFailed ? 'interrupted' : reason); result = remoteStudy?.capture(result) || result; saved = saveResult(storage, result); }
    try { oldSession?.dispose?.(); } catch {}
    try { await oldEngine?.dispose?.(); } catch {}
    if (id !== epoch) return;
    ++epoch; phase = 'idle'; page.dataset.tilawaActive = 'false';
    window.deenTilawaMemorize?.(0, 0, false); window.deenTilawaClear?.();
    controls(); renderMistakes(); renderProgress(); renderResult(); renderHistory();
    say(reason === 'stopped' && !drainFailed ? 'stopped' : 'interrupted');
  })().finally(() => { endPromise = null; });
  return endPromise;
}
start.addEventListener('click', async () => {
  if (busy() || start.disabled) return;
  let config;
  try { config = isExam() && prepared ? prepared : parameters(); } catch (error) { say(error.message === 'continueRange' ? 'continueRange' : 'invalidRange'); return; }
  const id = ++epoch; phase = 'loading'; attempt = null; result = null; saved = true; clearMarks();
  $('recitation-summary').hidden = true; $('tilawa-mistake-panel').hidden = true;
  $('recitation-teacher-note').value = ''; $('recitation-teacher-status').textContent = '';
  classicStop.click(); controls();
  const visible = document.querySelector('input[name="practice-mode"][value="visible"]');
  if (visible && !visible.checked) { visible.checked = true; visible.dispatchEvent(new Event('change', { bubbles: true })); }
  try {
    // Preserve the working permission probe, model configuration and Tilawa listening path.
    say('checkMic');
    if (!navigator.mediaDevices?.getUserMedia) throw Error(t('micUnavailable'));
    let probe;
    try { probe = await navigator.mediaDevices.getUserMedia({ audio: true }); if (!probe.getAudioTracks().some(track => track.readyState === 'live')) throw Error(t('micUnavailable')); }
    finally { probe?.getTracks().forEach(track => track.stop()); }
    if (id !== epoch) return;
    await new Promise(resolve => setTimeout(resolve, 350)); if (id !== epoch) return;
    say('loading');
    const lib = await import('https://esm.sh/@tilawa/core@1.0.0-rc.1/web?bundle'); if (id !== epoch) return;
    const created = await lib.createTilawa({ tier: 'lite', providers: ['wasm'], threads: 1,
      wasmPaths: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/',
      onProgress: p => { if (id === epoch) say('download', { n: Math.round((p.fraction || 0) * 100) }); } });
    if (id !== epoch) { await created.dispose(); return; }
    engine = created;
    session = config.mode === 'reading' ? engine.startFreeRecitation() : engine.startMemorization({ surah: config.surah, fromAyah: config.from, toAyah: config.to });
    session.subscribe(e => accept(e, id));
    say('permission');
    const listening = await engine.listen(session);
    if (id !== epoch) { await listening.stop(); return; }
    mic = listening; attempt = new RecitationAttempt(config); phase = 'running'; page.dataset.tilawaActive = 'true';
    if (config.mode !== 'reading') window.deenTilawaMemorize?.(config.from, config.to, true);
    if (isExam()) { prepared = config; setup(); }
    session.onEnded?.(() => { if (id === epoch && phase === 'running') void finish('interrupted'); });
    controls(); renderProgress(); say('active');
  } catch (error) { if (id !== epoch) return; await finish('failed'); say('failed', { detail: error.message || String(error) }); }
});
stop.addEventListener('click', () => void finish());
selector.addEventListener('change', () => { first.value = '1'; last.value = ''; prepared = null; attempt = null; setup(); });
for (const el of [mode, first, last, prompt]) el.addEventListener('change', resetPreparation);
$('practice-jump-button').addEventListener('click', () => { if (!busy()) { first.value = $('practice-jump-verse').value; resetPreparation(); } });
$('recitation-prepare').addEventListener('click', prepare);
$('practice-reset').addEventListener('click', () => { clearMarks(); attempt = null; prepared = null; setup(); });
document.addEventListener('deen-practice-loading', () => { start.disabled = true; });
document.addEventListener('deen-practice-ready', () => { setup(); controls(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) void finish('background'); });
window.addEventListener('pagehide', () => {
  // Page teardown may not let async draining finish; persist a clearly interrupted checkpoint first.
  if (attempt && !attempt.finished) saveResult(storage, { ...attempt.summary(), id: attempt.id, surah: attempt.surah, from: attempt.from, to: attempt.to, mode: attempt.mode,
    cueAyah: attempt.cueAyah, startedAt: attempt.startedAt, endedAt: Date.now(), durationMs: Math.max(0, Date.now()-attempt.startedAt), reason: 'interrupted', teacher: null });
  void finish('interrupted');
});
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { if (b.dataset.tab !== 'self-training') void finish('navigation'); }));

function renderResult() {
  $('recitation-summary').hidden = !result; if (!result) return;
  $('recitation-result').textContent = `${result.score === null ? t('unassessed') : t('score', result)} · ${t(result.complete ? 'complete' : 'incomplete')}`;
  $('recitation-counts').textContent = t('counts', { errors: result.activeErrors, corrections: result.corrections, hints: result.hints });
  const list = $('recitation-result-errors'); list.replaceChildren();
  for (const issue of result.errors) list.append(element('p', `${errorText(issue)} · ${t(issue.state)}`));
  $('recitation-teacher-review').hidden = result.mode !== 'teacher' || !!result.assignmentId;
  $('recitation-save-review').disabled = result.score === null;
  if (result.teacher) {
    $('recitation-teacher-note').value = result.teacher.note; $('recitation-teacher-outcome').value = result.teacher.outcome;
    $('recitation-teacher-status').textContent = t(result.teacher.outcome);
  }
  $('recitation-save-status').textContent = saved ? '' : t('saveFailed');
}
function retry(record, verse = null) {
  if (busy() || remoteStudy?.active) return;
  mode.value = 'memorization'; prepared = null;
  const setRange = () => { first.value = String(verse || record.from); last.value = String(verse || record.to); setup(); goTo({ surah: record.surah, ayah: verse || record.from, word: 1 }); };
  if (Number(selector.value) !== record.surah) { document.addEventListener('deen-practice-ready', setRange, { once: true }); selector.value = String(record.surah); selector.dispatchEvent(new Event('change', { bubbles: true })); }
  else setRange();
  start.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
$('recitation-retry').addEventListener('click', () => { if (result) retry(result); });
$('recitation-save-review').addEventListener('click', () => {
  try { result = teacherReview(result, $('recitation-teacher-outcome').value, $('recitation-teacher-note').value); saved = saveResult(storage, result); renderResult(); renderHistory(); }
  catch { $('recitation-teacher-status').textContent = t('invalidReview'); }
});
$('recitation-export').addEventListener('click', () => {
  if (result) downloadReport(reportText(result), 'deen-one-recitation.txt');
});
const shareButton = button(t('share'), () => { if (result) void shareReport(reportText(result)); });
shareButton.id = 'recitation-share'; shareButton.dataset.recitationLabel = 'share';
$('recitation-export').after(shareButton);
function renderHistory() {
  const records = readHistory(storage); const stats = progression(records);
  $('recitation-stats').textContent = t('statsLine', stats);
  $('recitation-average').textContent = stats.average === null ? '' : t('average', { score: stats.average });
  const goal = Number($('recitation-goal').value) || 50;
  $('recitation-goal-status').textContent = t('goalProgress', { n: stats.todayWords, goal });
  $('recitation-goal-progress').max = goal; $('recitation-goal-progress').value = Math.min(goal, stats.todayWords);
  const frequent = $('recitation-frequent'); frequent.replaceChildren();
  for (const issue of stats.review.slice(0, 20)) frequent.append(button(`${issue.location.surah} · ${errorText(issue)} · ${t('occurrence', {n:issue.count})}`, () => retry({surah:issue.location.surah,from:issue.location.ayah,to:issue.location.ayah},issue.location.ayah)));
  if (!stats.review.length) frequent.append(element('p', t('mistakes', {n:0})));
  const history = $('recitation-history'); history.replaceChildren();
  for (const record of records.slice().reverse()) {
    const row = element('details', undefined, 'recitation-history-row');
    row.append(element('summary', `${new Date(record.startedAt).toLocaleString(language())} · ${t(record.mode)} · ${record.surah}:${record.from}–${record.to}`));
    row.append(element('p', `${record.score === null ? t('unassessed') : t('score', record)} · ${t(record.complete ? 'complete' : 'incomplete')}`));
    row.append(element('p', t('counts', {errors:record.activeErrors,corrections:record.corrections,hints:record.hints})));
    for (const issue of record.errors) row.append(element('p', `${errorText(issue)} · ${t(issue.state)}`));
    if (record.teacher) row.append(element('p', `${t(record.teacher.outcome)} · ${record.teacher.note}`));
    row.append(button(t('retry'), () => retry(record)));
    row.append(button(t('share'), () => void shareReport(reportText(record))));
    row.append(button(t('export'), () => downloadReport(reportText(record), 'deen-one-recitation.txt')));
    if (record.mode === 'teacher' && !record.assignmentId) row.append(button(t('teacherTitle'), () => { result = record; saved = true; renderResult(); $('recitation-summary').scrollIntoView({block:'center'}); }));
    history.append(row);
  }
  if (!records.length) history.append(element('p', t('empty')));
}
$('recitation-goal').addEventListener('change', () => {
  const n = Number($('recitation-goal').value); if (!Number.isInteger(n) || n < 1 || n > 10000) { $('recitation-goal').value = '50'; }
  try { storage.setItem('deen-recitation-goal', $('recitation-goal').value); } catch { saved = false; }
  renderHistory();
});
function translate() {
  root.querySelectorAll('[data-recitation-label]').forEach(el => el.textContent = t(el.dataset.recitationLabel));
  for (const name of MODES) setOwnText(mode.querySelector(`option[value="${name}"]`), t(name));
  // Some legacy labels contain inputs; replace only their leading text node.
  const modeLabel = mode.closest('label'); modeLabel.removeAttribute('data-i18n'); modeLabel.firstChild.textContent = t('mode') + ' ';
  for (const [id,key] of [['tilawa-memory-info','memoryInfo'],['tilawa-status',statusKey],['tilawa-try','start'],['tilawa-stop','stop']]) {
    if (id !== 'tilawa-status') label(id,key); else { $(id).removeAttribute('data-i18n'); say(statusKey,statusParams); }
  }
  const details = root.querySelectorAll('.practice-details > summary'); ['classical','transcript','compatibility'].forEach((key,i) => setOwnText(details[i],t(key)));
  const followLabel = $('practice-auto-follow').parentNode;
  if (followLabel.lastChild.nodeType === Node.TEXT_NODE) followLabel.lastChild.textContent = ' ' + t('follow');
  const demo = root.querySelector('a[href="https://tilawa.dev/"]'); if(demo) { demo.textContent=t('demo'); if(demo.nextSibling?.nodeType===Node.TEXT_NODE)demo.nextSibling.textContent=''; }
  setOwnText(root.querySelector('[data-i18n="reciteDetail3"]') || root.querySelector('.practice-legend'), t('legend'));
  for (const [id,key] of [['practice-meter','stats'],['practice-page','reading'],['practice-jump-verse','first'],['deen-mushaf-focus','focus'],['deen-focus-exit','exit'],['deen-focus-next','next'],['deen-focus-prev','previous'],['deen-focus-hint','hint'],['deen-focus-mic','start'],['deen-focus-stop','stop'],['recitation-teacher-outcome','teacherTitle']]) $(id)?.setAttribute('aria-label',t(key));
  renderResult(); renderHistory(); renderMistakes(); renderProgress(); setup(); remoteStudy?.render();
}
remoteStudy = initRemoteStudy({storage, host:root.querySelector('.deen-practice'), getConfig:()=>parameters('teacher'), busy,
  onChange:()=>{controls();renderHistory();},
  async applyChallenge(challenge) {
    if (busy()) throw Error('remoteBusy');
    prepared = null; result = null; attempt = null; $('recitation-summary').hidden = true;
    if (!challenge) { mode.value='memorization';controls();return; }
    try {
      phase='remote-loading'; controls();
      if (Number(selector.value)!==challenge.surah || snapshot()?.surah!==challenge.surah) {
        await new Promise((resolve,reject)=>{
          const ready=()=>{if(snapshot()?.surah!==challenge.surah)return;cleanup();resolve();};
          const timer=setTimeout(()=>{cleanup();reject(Error('invalidRange'));},15000);
          const cleanup=()=>{clearTimeout(timer);document.removeEventListener('deen-practice-ready',ready);};
          document.addEventListener('deen-practice-ready',ready);selector.value=String(challenge.surah);selector.dispatchEvent(new Event('change',{bubbles:true}));
        });
      }
      const data=snapshot();
      if(!data || data.surah!==challenge.surah)throw Error('invalidRange');
      prepared={counts:data.counts,...selectPassage({surah:data.surah,counts:data.counts,from:challenge.from,to:challenge.to,mode:'teacher'}),cueAyah:challenge.cueAyah};
      mode.value='teacher';first.value=String(challenge.from);last.value=String(challenge.to);prompt.value='start';
      start.scrollIntoView({block:'center',behavior:'smooth'});
    } finally { phase='idle';controls(); }
  }
});
new MutationObserver(() => { translate(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
window.addEventListener('deen-language-changed', translate);
$('app-language')?.addEventListener('change', () => queueMicrotask(translate));
controls(); translate();
