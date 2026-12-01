import { createChallenge, encodePacket, decodePacket, readRemote, saveRemote, receivePacket, sameAttempt } from './recitation-remote.mjs';
import { readHistory, saveResult, teacherReview } from './recitation-core.mjs';
import { t, language } from './recitation-i18n.mjs';
import { shareReport } from './recitation-share.mjs';

export function initRemoteStudy({storage, host, getConfig, applyChallenge, busy, onChange}) {
  let entries = readRemote(storage), active = null;
  const el = (tag,text) => {const node=document.createElement(tag); if(text!==undefined)node.textContent=text; return node;};
  const button = (text,action) => {const b=el('button',text);b.type='button';b.className='outline';b.onclick=action;return b;};
  const panel = el('section'); panel.className='recitation-study'; panel.id='recitation-remote';
  panel.innerHTML=`<h3 data-recitation-label="remoteTitle"></h3><p data-recitation-label="remoteInfo"></p>
    <label for="remote-title" data-recitation-label="remoteName"></label><input id="remote-title" maxlength="100">
    <button type="button" class="outline" id="remote-create" data-recitation-label="remoteCreate"></button>
    <label for="remote-input" data-recitation-label="remoteCode"></label><textarea id="remote-input" rows="3" maxlength="200000" spellcheck="false" dir="ltr"></textarea>
    <button type="button" class="outline" id="remote-import" data-recitation-label="remoteImport"></button>
    <p id="remote-status" role="status"></p><p id="remote-active" role="status"></p>
    <button type="button" class="outline" id="remote-leave" hidden data-recitation-label="remoteLeave"></button>
    <div id="remote-entries"></div>`;
  host.append(panel);
  const $ = id=>panel.querySelector('#'+id);
  let statusKey='', statusParams={};
  const say = (key,params={})=>{statusKey=key;statusParams=params;$('remote-status').textContent=t(key,params);};
  const failure = error=>say(['remoteInvalid','remoteMismatch','remoteUnknown','remoteTooLarge','invalidRange','continueRange','remoteBusy'].includes(error?.message)?error.message:'saveFailed');
  const persist = next=>{if(!saveRemote(storage,next))throw Error('saveFailed');entries=next;render();};
  const showCode = (kind,challenge,result)=>{try {void shareReport(encodePacket(kind,challenge,result));}catch(error){failure(error);}};
  $('remote-create').onclick=()=>{
    if(busy()){say('remoteBusy');return;}
    try {const challenge=createChallenge(getConfig(),$('remote-title').value||t('remoteAssignment'));persist([...entries,{role:'teacher',challenge,results:[]}]);say('remoteCreated');}catch(error){failure(error);}
  };
  $('remote-import').onclick=()=>{
    if(busy()){say('remoteBusy');return;}
    try {
      const packet=decodePacket($('remote-input').value);
      const next=receivePacket(entries,packet);
      // Validate against the learner's own saved attempt before attaching a returned review.
      if(packet.kind==='review') {
        const local=readHistory(storage).find(r=>r.id===packet.result.id);
        if(local && !sameAttempt(local,packet.result))throw Error('remoteMismatch');
        if(local && !saveResult(storage,{...local,teacher:packet.result.teacher}))throw Error('saveFailed');
      }
      persist(next);$('remote-input').value='';say('remoteImported');onChange();
    }catch(error){failure(error);}
  };
  $('remote-leave').onclick=()=>{if(busy()){say('remoteBusy');return;}active=null;applyChallenge(null);render();};
  function render() {
    panel.dir=language()==='ar'?'rtl':'ltr';
    panel.querySelectorAll('[data-recitation-label]').forEach(n=>n.textContent=t(n.dataset.recitationLabel));
    if(statusKey)$('remote-status').textContent=t(statusKey,statusParams);
    $('remote-active').textContent=active?t('remoteActive',{title:active.title}):'';$('remote-leave').hidden=!active;
    const list=$('remote-entries');list.replaceChildren();
    for(const entry of entries.slice().reverse()) {
      const row=el('details');row.className='recitation-history-row';row.dataset.remoteId=entry.challenge.id;
      row.append(el('summary',t(entry.role==='teacher'?'remoteTeacher':'remoteLearner')+' · '+entry.challenge.title));
      row.append(el('p',t('challenge',entry.challenge)));
      if(entry.role==='teacher')row.append(button(t('remoteShare'),()=>showCode('challenge',entry.challenge)));
      else row.append(button(t('remoteAttempt'),async()=>{
        if(busy()){say('remoteBusy');return;}
        try {await applyChallenge(entry.challenge);active=entry.challenge;render();onChange();say('remoteReady');}
        catch(error){active=null;failure(error);}
      }));
      if(!entry.results.length && entry.role==='teacher')row.append(el('p',t('remoteWaiting')));
      for(const result of entry.results.slice().reverse()) {
        const attempt=el('div');attempt.className='remote-result';
        attempt.append(el('p',new Date(result.startedAt).toLocaleString(language())));
        attempt.append(el('p',result.score===null?t('unassessed'):t('score',result)));
        attempt.append(el('p',t(result.complete?'complete':'incomplete')));
        attempt.append(el('p',t('counts',{errors:result.activeErrors,corrections:result.corrections,hints:result.hints})));
        for(const error of result.errors)attempt.append(el('p',t(error.errorClass)+' · '+t('position',error.location)+' · '+t(error.state)));
        if(result.teacher)attempt.append(el('p',t(result.teacher.outcome)+' · '+result.teacher.note));
        else attempt.append(el('p',t('remotePending')));
        if(entry.role==='learner')attempt.append(button(t('remoteReturn'),()=>showCode('submission',entry.challenge,result)));
        else {
          const note=el('textarea');note.maxLength=2000;note.value=result.teacher?.note||'';note.setAttribute('aria-label',t('teacherNote'));
          const outcome=el('select');outcome.setAttribute('aria-label',t('teacherTitle'));
          for(const key of ['review','validated']){const opt=el('option',t(key));opt.value=key;outcome.append(opt);}
          outcome.value=result.teacher?.outcome||'review';
          const save=button(t('saveReview'),()=>{
            try {
              const reviewed=teacherReview(result,outcome.value,note.value);
              const next=structuredClone(entries);next.find(e=>e.challenge.id===entry.challenge.id).results=entry.results.map(r=>r.id===result.id?reviewed:r);
              persist(next);say('remoteImported');
            }catch(error){failure(error);}
          });save.disabled=result.score===null;attempt.append(note,outcome,save);
          if(result.teacher)attempt.append(button(t('remoteReviewReturn'),()=>showCode('review',entry.challenge,result)));
        }
        row.append(attempt);
      }
      list.append(row);
    }
    if(!entries.length)list.append(el('p',t('remoteEmpty')));
  }
  render();
  return {
    get active(){return active;},render,
    capture(result) {
      if(!active)return result;
      const linked={...result,assignmentId:active.id};
      const next=structuredClone(entries),entry=next.find(e=>e.challenge.id===active.id&&e.role==='learner');
      if(entry){entry.results=[...entry.results.filter(r=>r.id!==linked.id),linked].slice(-50);try{persist(next);}catch(error){failure(error);}}
      return linked;
    }
  };
}
