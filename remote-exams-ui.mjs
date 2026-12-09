import {createRemoteAssignment,exportRemoteAssignment,importRemoteAssignment,exportRemoteResult,importRemoteResult} from './recitation-core.mjs';
import {generateRemoteKey,encryptRemoteExchange,decryptRemoteExchange,isEncryptedRemoteExchange} from './remote-exams-crypto.mjs';
import {t,language} from './recitation-i18n.mjs';

// Explicit, local exchange. Never send or copy automatically. The caller supplies
// the currently loaded Quran text and the existing recitation start action.
export function mountRemoteExams({anchor,getContext,onStart,isBusy=()=>false}) {
 const panel=document.createElement('details');panel.id='deen-remote-exams';panel.className='practice-details';
 panel.style.cssText='border:1px solid #b89a56;border-radius:12px;padding:12px;margin:12px 0;min-width:0';
 const make=(tag,parent,key)=>{const el=document.createElement(tag);if(key)el.dataset.remoteKey=key;parent.append(el);return el};
 make('summary',panel,'remoteTitle');
 make('p',panel,'remotePrivacy').className='note';
 const fields=make('div',panel);fields.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,125px),1fr));gap:8px;margin:8px 0';
 const field=(id,key,type)=>{const wrapper=make('div',fields);const label=make('label',wrapper,key);label.htmlFor=id;const el=make(type==='select'?'select':'input',wrapper);el.id=id;el.style.width='100%';if(type!=='select'){el.type=type;el.min='1';el.max='286';el.step='1'}return el};
 const first=field('deen-remote-first','first','number'),last=field('deen-remote-last','last','number'),prompt=field('deen-remote-prompt','prompt','select');first.value='1';last.value='5';for(const value of ['start','continue','random']){const opt=make('option',prompt,value+'Prompt');opt.value=value}
 const controls=make('div',panel);controls.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:8px';
 const button=(parent,id,key,action)=>{const el=make('button',parent,key);el.id=id;el.type='button';el.className='outline';el.addEventListener('click',action);return el};
 const keyLabel=make('label',panel,'remoteKey');keyLabel.htmlFor='deen-remote-key';const secret=make('input',panel);secret.id='deen-remote-key';secret.type='password';secret.maxLength=64;secret.autocomplete='off';secret.spellcheck=false;secret.style.width='100%';
 make('p',panel,'remoteKeyHelp');
 const generate=button(panel,'deen-remote-generate-key','remoteGenerateKey',()=>attempt(()=>{secret.value=generateRemoteKey()}));
 const toggle=button(panel,'deen-remote-toggle-key','remoteShowKey',()=>{secret.type=secret.type==='password'?'text':'password';toggle.dataset.remoteKey=secret.type==='password'?'remoteShowKey':'remoteHideKey';render()});
 const label=make('label',panel,'remoteCode');label.htmlFor='deen-remote-code';
 const code=make('textarea',panel);code.id='deen-remote-code';code.rows=5;code.maxLength=46000;code.spellcheck=false;code.autocapitalize='off';code.dir='ltr';code.style.cssText='width:100%;box-sizing:border-box;overflow-wrap:anywhere';
 const info=make('div',panel);info.setAttribute('role','status');info.style.cssText='overflow-wrap:anywhere';
 let assignment=null,received=null,errorKey=null,pending=false,selectAfter=false;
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
  info.replaceChildren();
  const line=text=>{const p=make('p',info);p.textContent=text};
  if(errorKey)line(t(errorKey));
  if(assignment){line(t('challenge',assignment));line(t(promptKeys[assignment.prompt]));if(assignment.encrypted)line(t('remoteProtectionRequired'));}
  if(received){line(t('remoteUnverified'));line(t('challenge',received));line(t('progress',{n:received.recognized,total:received.total}));line(t('score',{score:received.score}));for(const e of received.errors)line(e.ayah+':'+e.word+' · '+t(e.errorClass));}
  for(const b of controls.querySelectorAll('button'))b.disabled=pending;share.disabled=pending||!assignment;begin.disabled=pending||!assignment;read.disabled=pending||!assignment;leave.disabled=pending||!assignment;generate.disabled=pending;secret.disabled=pending;code.disabled=pending;
 }
 async function attempt(fn){if(isBusy()||pending)return;pending=true;errorKey=null;render();try{await fn()}catch(e){errorKey=['invalidAssignment','invalidExchange','invalidRemoteResult','randomUnavailable','invalidRange','continueRange','invalidRemoteKey','remoteDecryptFailed','remoteProtectionRequired'].includes(e?.message)?e.message:'invalidExchange'}finally{pending=false;render();if(selectAfter){selectAfter=false;code.focus();code.select()}}}
 async function outgoing(raw,required=false){if(required&&!secret.value)throw Error('remoteProtectionRequired');return secret.value?encryptRemoteExchange(raw,secret.value):raw}
 async function incoming(raw,required=false){const encrypted=isEncryptedRemoteExchange(raw);if(required&&!encrypted)throw Error('remoteProtectionRequired');return encrypted?decryptRemoteExchange(raw,secret.value):raw}
 function expose(raw){panel.open=true;code.value=raw;selectAfter=true}
 async function shareText(raw){expose(raw);if(typeof navigator.share==='function'){try{await navigator.share({title:t('remoteTitle'),text:raw})}catch(e){/* text remains available for manual sharing */}}}
 button(controls,'deen-remote-create','remoteTeacher',()=>attempt(async()=>{const a=createRemoteAssignment({...context(),from:Number(first.value),to:Number(last.value),prompt:prompt.value,encrypted:!!secret.value});const raw=await outgoing(exportRemoteAssignment(a),a.encrypted);assignment=a;received=null;expose(raw)}));
 button(controls,'deen-remote-import','remoteImport',()=>attempt(async()=>{const c=context(),encrypted=isEncryptedRemoteExchange(code.value);const raw=await incoming(code.value);const a=importRemoteAssignment(raw,c.counts);if(a.surah!==c.surah)throw Error('invalidAssignment');if(a.encrypted&&!encrypted)throw Error('remoteProtectionRequired');assignment=encrypted?{...a,encrypted:true}:a;first.value=String(a.from);last.value=String(a.to);prompt.value=a.prompt;received=null}));
 const share=button(controls,'deen-remote-share','remoteExport',()=>attempt(async()=>{const a=secret.value?{...assignment,encrypted:true}:assignment;const raw=await outgoing(exportRemoteAssignment(a),a.encrypted);assignment=a;await shareText(raw)}));
 const begin=button(controls,'deen-remote-start','remoteStart',()=>attempt(()=>{countsFor(assignment);onStart({...assignment})}));
 const read=button(controls,'deen-remote-read','remoteReadResult',()=>attempt(async()=>{received=importRemoteResult(await incoming(code.value,assignment.encrypted),assignment,countsFor(assignment))}));
 const leave=button(controls,'deen-remote-leave','remoteCancel',()=>attempt(()=>{assignment=null;received=null;code.value='';secret.value='';secret.type='password';toggle.dataset.remoteKey='remoteShowKey'}));
 anchor.before(panel);
 const observer=new MutationObserver(render);observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 render();
 return {shareResult(result){if(isBusy()||pending)return;panel.open=true;code.value='';attempt(async()=>{await shareText(await outgoing(exportRemoteResult(result.remoteAssignment,result),result.remoteAssignment.encrypted))})},panel};
}
