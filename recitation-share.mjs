import { t, language } from './recitation-i18n.mjs';

export function reportText(result, lang = language()) {
  const tr = (key, params = {}) => t(key, params, lang);
  const lines = ['Deen One · ' + tr('summary'), tr(result.mode), new Date(result.startedAt).toLocaleString(lang),
    tr('challenge', result), tr('progress', { n: result.recognized, total: result.total }),
    result.score === null ? tr('unassessed') : tr('score', result), tr(result.complete ? 'complete' : 'incomplete'),
    tr('counts', {errors:result.activeErrors, corrections:result.corrections, hints:result.hints})];
  for (const error of result.errors) lines.push(`${tr(error.errorClass)} · ${tr('position', error.location)} · ${tr(error.state)}`);
  if (result.teacher) lines.push(tr('teacherTitle'), tr(result.teacher.outcome), result.teacher.note);
  return lines.join('\n');
}

// Text is always recoverable, including in WebViews without downloads or Web Share.
function showCopy(text) {
  document.getElementById('recitation-copy-dialog')?.remove();
  const dialog = document.createElement('dialog'); dialog.id = 'recitation-copy-dialog';
  const label = document.createElement('label'); label.htmlFor = 'recitation-copy-text'; label.textContent = t('copyText');
  const area = document.createElement('textarea'); area.id = 'recitation-copy-text'; area.readOnly = true; area.value = text;
  const copy = document.createElement('button'); copy.textContent = t('copy'); copy.type = 'button';
  copy.onclick = async () => { area.select(); try { await navigator.clipboard.writeText(text); copy.textContent = t('copied'); } catch { area.focus(); area.select(); } };
  const close = document.createElement('button'); close.textContent = t('close'); close.type = 'button'; close.onclick = () => dialog.close();
  dialog.append(label, area, copy, close); document.body.append(dialog); dialog.showModal(); area.select();
  dialog.addEventListener('close', () => dialog.remove(), {once:true});
}
export async function shareReport(text) {
  if (typeof text !== 'string' || text.length > 200000) return;
  if (navigator.share) {
    try { await navigator.share({ title: 'Deen One', text }); return; }
    catch (error) { if (error.name === 'AbortError') return; }
  }
  if (/DeenOneAndroid\/2/.test(navigator.userAgent) && window.DeenOneAndroid?.postMessage) {
    window.DeenOneAndroid.postMessage(JSON.stringify({ type: 'shareRecitation', text })); return;
  }
  showCopy(text);
}
export function downloadReport(text, filename) {
  if (/DeenOneAndroid/.test(navigator.userAgent)) { showCopy(text); return; }
  const url = URL.createObjectURL(new Blob([text], {type:'text/plain;charset=utf-8'}));
  const link = document.createElement('a'); link.href = url; link.download = filename;
  document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
