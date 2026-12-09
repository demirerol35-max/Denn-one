import {createRemoteAssignment,exportRemoteAssignment,importRemoteAssignment,exportRemoteResult,importRemoteResult,saveRemoteDraft,readRemoteDraft,clearRemoteDraft} from './recitation-core.mjs';
import {generateRemoteKey,encryptRemoteExchange,decryptRemoteExchange,isEncryptedRemoteExchange} from './remote-exams-crypto.mjs';
import {t,language} from './recitation-i18n.mjs';

// Explicit, local exchange. Never send or copy automatically. The caller supplies
// the currently loaded Quran text and the existing recitation start action.
export function mountRemoteExams({anchor,getContext,onStart,isBusy=()=>false}) {
 const panel=document.createElement('details');panel.id='deen-remote-exams';panel.className='practice-details';
 panel.style.cssText='border:1px solid #b89a56;border-radius:12px;padding:12px;margin:12px 0;min-width:0';
 const make=(tag,parent,key)=>{const el=document.createElement(tag);if(key)el.dataset.remoteKey=key;parent.append(el);return el};
 const heading=make('summary',panel,'remoteTitle');heading.style.cssText='font-size:1.12rem;font-weight:700;cursor:pointer;padding:6px 0';
 const loaded=make('p',panel);loaded.style.cssText='font-weight:600;overflow-wrap:anywhere';
 function section(key){const el=make('div',panel);el.setAttribute('role','group');el.style.cssText='border:1px solid #b89a5666;border-radius:12px;padding:12px;margin:12px 0;min-width:0;box-sizing:border-box';const h=make('h3',el,key);h.id='deen-'+key;el.setAttribute('aria-labelledby',h.id);h.style.cssText='font-size:1rem;margin:0 0 8px;line-height:1.4;border-inline-start:3px solid #b89a56;padding-inline-start:8px';return el}
 const teacher=section('remoteTeacherSpace');make('p',teacher,'remoteTeacherHelp');
 const exchange=section('remoteExchangeSpace');
 const student=section('remoteStudentSpace');make('p',student,'remoteStudentHelp');
 const results=section('remoteResultSpace');
 make('p',exchange,'remotePrivacy').className='note';
 const fields=make('div',teacher);fields.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,125px),1fr));gap:8px;margin:8px 0';
 const field=(id,key,type)=>{const wrapper=make('div',fields);wrapper.style.minWidth='0';const label=make('label',wrapper,key);label.htmlFor=id;const el=make(type==='select'?'select':'input',wrapper);el.id=id;el.style.cssText='width:100%;min-width:0;box-sizing:border-box;min-height:44px';if(type!=='select'){el.type=type;el.min='1';el.max='286';el.step='1'}return el};
 const first=field('deen-remote-first','first','number'),last=field('deen-remote-last','last','number'),prompt=field('deen-remote-prompt','prompt','select');first.value='1';last.value='5';for(const value of ['start','continue','random']){const opt=make('option',prompt,value+'Prompt');opt.value=value}
 const groups=[teacher,exchange,student,results];const actions=parent=>{const el=make('div',parent);el.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px;margin:8px 0';return el};const teacherActions=actions(teacher),studentActions=actions(student),resultActions=actions(results),keyActions=actions(exchange);
 const button=(parent,id,key,action)=>{const el=make('button',parent,key);el.id=id;el.type='button';el.className='outline';el.style.cssText='min-height:44px;min-width:0;white-space:normal;overflow-wrap:anywhere;line-height:1.3;padding:10px 12px';el.addEventListener('click',action);return el};
 const keyLabel=make('label',exchange,'remoteKey');keyLabel.htmlFor='deen-remote-key';const secret=make('input',exchange);secret.id='deen-remote-key';secret.type='password';secret.maxLength=64;secret.autocomplete='off';secret.spellcheck=false;secret.dir='ltr';secret.style.cssText='width:100%;min-width:0;box-sizing:border-box;min-height:44px';
 make('p',exchange,'remoteKeyHelp');
 const generate=button(keyActions,'deen-remote-generate-key','remoteGenerateKey',()=>attempt(()=>{secret.value=generateRemoteKey()}));
 const toggle=button(keyActions,'deen-remote-toggle-key','remoteShowKey',()=>{secret.type=secret.type==='password'?'text':'password';toggle.dataset.remoteKey=secret.type==='password'?'remoteShowKey':'remoteHideKey';render()});
 const label=make('label',exchange,'remoteCode');label.htmlFor='deen-remote-code';
 const code=make('textarea',exchange);code.id='deen-remote-code';code.rows=5;code.maxLength=46000;code.spellcheck=false;code.autocapitalize='off';code.dir='ltr';code.style.cssText='width:100%;box-sizing:border-box;overflow-wrap:anywhere';
 const copy=button(exchange,'deen-remote-copy','remoteCopyText',()=>attempt(async()=>{if(!code.value)return;try{if(!navigator.clipboard?.writeText)throw Error('clipboard');await navigator.clipboard.writeText(code.value);noticeKey='remoteCopied'}catch{selectAfter=true;noticeKey='remoteSelectText'}}));
 make('p',results,'remoteDraftHelp');const draftActions=actions(results);const draftStatus=make('p',results);draftStatus.setAttribute('aria-live','polite');
 const info=make('div',results);info.setAttribute('role','status');info.setAttribute('aria-live','polite');info.style.cssText='overflow-wrap:anywhere';
 let assignment=null,received=null,errorKey=null,pending=false,selectAfter=false,noticeKey=null;
 const promptKeys={start:'startPrompt',continue:'continuePrompt',random:'randomPrompt'};
 function context() {
  const c=getContext();
  if(!c||!Number.isInteger(c.surah)||!Array.isArray(c.counts)||!c.counts.length||c.counts.some(n=>!Number.isInteger(n)||n<1))throw Error('invalidAssignment');
  return c;
 }
 function countsFor(a) {const c=context();if(c.surah!==a.surah)throw Error('invalidAssignment');return c.counts}
 function render(){
  const lang=language();panel.dir=lang==='ar'?'rtl':'ltr';
  for(const el of panel.querySelectorAll('[data-remote-key]'))el.textContent=t(el.dataset.remoteKey,{},lang);
  code.setAttribute('aria-label',t('remoteCode'));
  try{const c=context();loaded.textContent=t('remoteLoadedSurah',{n:c.surah});first.max=last.max=String(c.counts.length)}catch{loaded.textContent=t('remoteChooseSurah')}
  info.replaceChildren();
  const line=text=>{const p=make('p',info);p.textContent=text};
  if(errorKey)line(t(errorKey));if(noticeKey)line(t(noticeKey));if(!assignment)line(t('remoteNoAssignment'));
  if(assignment){line(t('challenge',assignment));line(t(promptKeys[assignment.prompt]));if(assignment.encrypted)line(t('remoteProtectionRequired'));}
  if(received){line(t('remoteUnverified'));line(t('challenge',received));line(t('progress',{n:received.recognized,total:received.total}));line(t('score',{score:received.score}));for(const e of received.errors)line(e.ayah+':'+e.word+' · '+t(e.errorClass));}
  let saved=null,draftError=false;try{saved=readRemoteDraft(localStorage)}catch{draftError=true}draftStatus.textContent=draftError?t('remoteDraftFailed'):saved?t('remoteDraftAvailable',{n:saved.surah}):'';
  for(const group of groups)for(const b of group.querySelectorAll('button'))b.disabled=pending;share.disabled=pending||!assignment;begin.disabled=pending||!assignment;read.disabled=pending||!assignment;leave.disabled=pending||!assignment;generate.disabled=pending;secret.disabled=pending;code.disabled=pending;copy.disabled=pending||!code.value;saveDraft.disabled=pending||!assignment;restoreDraft.disabled=pending||!saved;deleteDraft.disabled=pending||(!saved&&!draftError);
 }
 async function attempt(fn){if(isBusy()||pending)return;pending=true;errorKey=null;noticeKey=null;render();try{await fn()}catch(e){errorKey=['invalidAssignment','invalidExchange','invalidRemoteResult','randomUnavailable','invalidRange','continueRange','invalidRemoteKey','remoteDecryptFailed','remoteProtectionRequired','remoteDraftFailed'].includes(e?.message)?e.message:'invalidExchange'}finally{pending=false;render();if(selectAfter){selectAfter=false;code.focus();code.select()}}}
 async function outgoing(raw,required=false){if(required&&!secret.value)throw Error('remoteProtectionRequired');return secret.value?encryptRemoteExchange(raw,secret.value):raw}
 async function incoming(raw,required=false){const encrypted=isEncryptedRemoteExchange(raw);if(required&&!encrypted)throw Error('remoteProtectionRequired');return encrypted?decryptRemoteExchange(raw,secret.value):raw}
 function expose(raw){panel.open=true;code.value=raw;selectAfter=true}
 async function shareText(raw){expose(raw);if(typeof navigator.share==='function'){try{await navigator.share({title:t('remoteTitle'),text:raw})}catch(e){/* text remains available for manual sharing */}}}
 button(teacherActions,'deen-remote-create','remoteTeacher',()=>attempt(async()=>{const a=createRemoteAssignment({...context(),from:Number(first.value),to:Number(last.value),prompt:prompt.value,encrypted:!!secret.value});const raw=await outgoing(exportRemoteAssignment(a),a.encrypted);assignment=a;received=null;expose(raw)}));
 button(studentActions,'deen-remote-import','remoteImport',()=>attempt(async()=>{const c=context(),encrypted=isEncryptedRemoteExchange(code.value);const raw=await incoming(code.value);const a=importRemoteAssignment(raw,c.counts);if(a.surah!==c.surah)throw Error('invalidAssignment');if(a.encrypted&&!encrypted)throw Error('remoteProtectionRequired');assignment=encrypted?{...a,encrypted:true}:a;first.value=String(a.from);last.value=String(a.to);prompt.value=a.prompt;received=null}));
 const share=button(teacherActions,'deen-remote-share','remoteExport',()=>attempt(async()=>{const a=secret.value&&!assignment.encrypted?createRemoteAssignment({...assignment,counts:countsFor(assignment),encrypted:true}):assignment;const raw=await outgoing(exportRemoteAssignment(a),a.encrypted);if(a.assignmentId!==assignment.assignmentId){received=null;noticeKey='remoteNewProtectedAssignment'}assignment=a;await shareText(raw)}));
 const begin=button(studentActions,'deen-remote-start','remoteStart',()=>attempt(()=>{countsFor(assignment);onStart({...assignment})}));
 const read=button(resultActions,'deen-remote-read','remoteReadResult',()=>attempt(async()=>{received=importRemoteResult(await incoming(code.value,assignment.encrypted),assignment,countsFor(assignment))}));
 const leave=button(resultActions,'deen-remote-leave','remoteCancel',()=>attempt(()=>{assignment=null;received=null;code.value='';secret.value='';secret.type='password';toggle.dataset.remoteKey='remoteShowKey'}));
 const saveDraft=button(draftActions,'deen-remote-draft-save','remoteDraftSave',()=>attempt(()=>{try{saveRemoteDraft(localStorage,assignment);noticeKey='remoteDraftSaved'}catch{throw Error('remoteDraftFailed')}}));
 const restoreDraft=button(draftActions,'deen-remote-draft-restore','remoteDraftRestore',()=>attempt(()=>{let a;try{a=readRemoteDraft(localStorage)}catch{throw Error('remoteDraftFailed')}if(!a)throw Error('invalidAssignment');const validated=importRemoteAssignment(exportRemoteAssignment(a),countsFor(a));assignment=validated;received=null;code.value='';secret.value='';secret.type='password';toggle.dataset.remoteKey='remoteShowKey';first.value=String(a.from);last.value=String(a.to);prompt.value=a.prompt}));
 const deleteDraft=button(draftActions,'deen-remote-draft-delete','remoteDraftDelete',()=>attempt(()=>{try{clearRemoteDraft(localStorage);noticeKey='remoteDraftDeleted'}catch{throw Error('remoteDraftFailed')}}));
 code.addEventListener('input',()=>{copy.disabled=pending||!code.value});
 panel.addEventListener('toggle',()=>{if(panel.open){try{const c=context();if(!assignment&&Number(last.value)>c.counts.length)last.value=String(c.counts.length)}catch{}render()}});
 document.getElementById('practice-surah')?.addEventListener('change',()=>{loaded.textContent=t('remoteChooseSurah')});
 const practicePage=document.getElementById('practice-page');if(practicePage)new MutationObserver(()=>{if(panel.open)render()}).observe(practicePage,{childList:true,subtree:true});
 anchor.before(panel);
 const observer=new MutationObserver(render);observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 render();
 return {shareResult(result){if(isBusy()||pending)return;panel.open=true;code.value='';attempt(async()=>{await shareText(await outgoing(exportRemoteResult(result.remoteAssignment,result),result.remoteAssignment.encrypted))})},panel};
}
