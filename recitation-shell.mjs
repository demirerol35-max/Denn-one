// « Récite toi-même » as short, separate screens. Presentation and navigation
// only: every existing control, handler, stored key, model, threshold and
// comparison rule stays where it is. This file decides which existing blocks
// are shown, and forwards explicit taps to the original buttons.
import {readHistory} from './recitation-core.mjs';
import {readHafizWeeklyProgram} from './hafiz-session-planner.mjs';
import {MODEL_CACHE,MODEL_RESOURCES} from './recitation-v251-prep.mjs';
import {RECITE_COPY,RECITE_LANGUAGES} from './recitation-shell-copy.mjs';

export const RECITE_MIC_KEY='noor-recite-mic-v1';
// view -> title key. Every view except the transient ones is a history entry.
export const RECITE_VIEWS=Object.freeze({
 home:'home',surah:'pickSurah',memorize:'memorize',similar:'similar',today:'review',calendar:'review',path:'review',
 reports:'reports',sessions:'sessions',words:'words',exams:'exams',links:'links',hafiz:'hafiz',quality:'quality',
 transcript:'transcript',remote:'remote',noor:'noor',settings:'settings',offline:'offline',device:'device',
 mushaf:'mushaf',goal:'goal',reminder:'reminder',diagnostic:'diagnostic',about:'about',help:'help',
 result:'result',all:'all'
});
// Views that need the review panel rendered; it stays closed elsewhere.
const REVIEW_VIEWS=new Set(['similar','today','calendar','path','reports','words','exams','links','hafiz','quality','noor','goal','reminder','diagnostic','result']);
export const EXERCISES=Object.freeze(['reading','memorization','exam','teacher']);
const ICONS={
 play:'<path d="M8 5v14l11-7z"/>',book:'<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',
 mem:'<path d="M4 5h16M4 10h16M4 15h7"/><path d="M15 15h5M15 19h5M4 19h7" stroke-dasharray="2 2"/>',
 rev:'<path d="M20 12a8 8 0 1 1-3-6l3 2M20 3v5h-5"/>',chart:'<path d="M4 20V4M4 20h16M8 16v-4M13 16V8M18 16v-6"/>',
 mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
 gear:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
 spark:'<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
 stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',check:'<path d="m5 13 4 4L19 7"/>',
 full:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',go:'<path d="m9 5 7 7-7 7"/>'
};
// A finished exercise is shown only when it was really saved by this attempt.
export function savedSessionSince(sessions,startedAt){
 let latest=null;
 for(const s of Array.isArray(sessions)?sessions:[])
  if(s.startedAt>=startedAt&&(!latest||s.endedAt>latest.endedAt))latest=s;
 return latest;
}
export function latestSession(sessions){
 let latest=null;
 for(const s of Array.isArray(sessions)?sessions:[])if(!latest||s.endedAt>latest.endedAt)latest=s;
 return latest;
}
export function passageError(from,to,max,exercise){
 if(!Number.isInteger(max)||max<1)return 'textLoading';
 if(!Number.isInteger(from)||from<1||from>max)return 'badRange';
 if(exercise==='reading')return null;
 return !Number.isInteger(to)||to<from||to>max?'badRange':null;
}

export function mountRecitationShell(doc=globalThis.document){
 const $=id=>doc.getElementById(id);
 const win=doc.defaultView,root=$('self-training'),body=root?.querySelector('.deen-practice');
 const start=$('tilawa-try'),stop=$('tilawa-stop'),classicStart=$('practice-start'),classicStop=$('practice-stop');
 const quick=$('noor-quick-recite'),quickStart=$('noor-quick-start'),selector=$('practice-surah'),panel=$('deen-review-plan');
 if(!body||!start||!classicStart||!quickStart||!panel||$('recite-home'))return null;
 const lang=()=>{const l=doc.documentElement.lang.slice(0,2);return RECITE_LANGUAGES.includes(l)?l:'fr';};
 const num=n=>new Intl.NumberFormat(lang(),{useGrouping:false}).format(n);
 const t=(key,params={})=>(RECITE_COPY[lang()][key]??RECITE_COPY.fr[key]??key).replace(/\{(\w+)\}/g,(_,k)=>typeof params[k]==='number'?num(params[k]):params[k]??'');
 const el=(tag,parent,cls,key)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(key)n.dataset.reciteText=key;parent?.append(n);return n;};
 const icon=name=>{const s=el('span',null,'recite-icon');s.setAttribute('aria-hidden','true');s.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+ICONS[name]+'</svg>';return s;};
 const button=(parent,cls,key,act,glyph)=>{const b=el('button',parent,cls);b.type='button';if(glyph)b.append(icon(glyph));if(key)el('span',b,'recite-label',key);b.addEventListener('click',act);return b;};
 const change=node=>node.dispatchEvent(new win.Event('change',{bubbles:true}));
 const freeToggle=()=>$('noor-live-toggle');
 const setFree=on=>{const f=freeToggle();if(f&&f.checked!==on&&!f.disabled){f.checked=on;change(f);}};
 const setMode=value=>{const m=$('tilawa-mode');if(m.value!==value){m.value=value;change(m);}};
 // Names come from the verified local index, so the choice of a chapter does
 // not depend on the network. Until it is read, the practice list is used.
 let names=null;
 async function loadNames(){
  if(names)return;
  try{names=await (await import('./recitation-live-panel.mjs')).loadChapterNames();render();}catch{}
 }
 const chapterName=n=>names?.[n-1]?n+' — '+names[n-1][lang()==='ar'?'arabic':'latin']:[...selector.options].find(o=>Number(o.value)===n)?.textContent.trim()||String(n);
 const history_=()=>{try{return readHistory(win.localStorage);}catch{return [];}};
 const loadedReference=()=>{
  const surah=Number(selector.value),n=Number($('practice-jump-verse').max);
  const ok=Number.isInteger(n)&&n>0&&n<=286&&win.deenTilawaWordCount?.(surah,1);
  return {surah,counts:ok?Array.from({length:n},(_,i)=>win.deenTilawaWordCount(surah,i+1)||0):[]};
 };
 let mic='noor';try{if(win.localStorage.getItem(RECITE_MIC_KEY)==='classic')mic='classic';}catch{}
 let view='home',attempt=null,preparing=0;

 // --- Existing blocks: where each one now appears -------------------------
 const show=(node,...views)=>{if(node)node.dataset.reciteIn=views.join(' ');};
 const engine=$('deen-recite-engine'),mushaf=root.querySelector('.practice-mushaf');
 const classicBox=classicStart.closest('details'),transcriptBox=$('practice-transcript').closest('details'),deviceBox=$('practice-check').closest('details');
 show(quick,'home','listen-free');
 show(body.querySelector('.noor-jumps'),'home');
 show($('deen-training-reminder-banner'),'home');
 show(selector.closest('.practice-controls'),'memorize');
 show(engine,'listen','listen-free','result','result-free','offline','mushaf','about');
 for(const [id,...views] of [['tilawa-prepare-model','offline'],['tilawa-check-cache','offline'],['tilawa-stop','offline'],
  ['tilawa-status','offline','result'],['deen-tracking-recovery','listen'],['deen-input-advice','listen','listen-free'],
  ['deen-pronunciation-notes','listen','result'],['tilawa-mistake-panel','listen','result'],['noor-recitation-build','about']])show($(id),...views);
 show(engine.querySelector(':scope>strong'),'about');
 show(engine.querySelector(':scope>p:not([id])'),'about');
 show(root.querySelector('a[href="https://tilawa.dev/"]')?.closest('p'),'about');
 show(classicBox,'transcript');show(transcriptBox,'transcript','result-classic');show(deviceBox,'device');
 show($('practice-status'),'memorize','home-classic','listen-classic','transcript');
 show($('practice-retry-reference'),'memorize','home-classic');
 show(mushaf,'listen','listen-classic','result','result-classic');
 show($('deen-remote-exams'),'remote');show($('deen-study-history'),'sessions');
 show(panel,...REVIEW_VIEWS);
 show(root.querySelector(':scope>p.note:not([id])'),'transcript','result-classic','device');

 // --- Page toolbar ---------------------------------------------------------
 const toolbar=$('deen-page-toolbar'),pageName=$('deen-page-name');
 const gear=button(null,'recite-gear',null,()=>go('settings'),'gear');gear.id='recite-open-settings';toolbar?.append(gear);

 // --- Home -----------------------------------------------------------------
 quickStart.prepend(icon('mic'));
 const hint=el('p',null,'recite-hint');quickStart.after(hint);
 const segment=el('div',null,'recite-mics');segment.setAttribute('role','radiogroup');
 const micLabel=el('p',null,'recite-mic-label','micLabel');micLabel.id='recite-mic-label';segment.setAttribute('aria-labelledby',micLabel.id);
 const micButtons=['noor','classic'].map(value=>{
  const b=button(segment,'recite-mic',value==='noor'?'micNoor':'micClassic',()=>chooseMic(value),'check');
  b.dataset.mic=value;b.id='recite-mic-'+value;b.setAttribute('role','radio');return b;
 });
 segment.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();chooseMic(mic==='noor'?'classic':'noor');micButtons.find(b=>b.dataset.mic===mic).focus();
 });
 const pick=el('label',null,'recite-pick'),pickName=el('span',pick,null,'surah'),mirror=el('select',pick);mirror.id='recite-home-surah';pickName.id='recite-pick-label';
 mirror.addEventListener('change',()=>{if(selector.disabled)return syncSurah();selector.value=mirror.value;change(selector);});
 const foot=el('div',null,'recite-foot'),ready=el('span',foot,'recite-ready');ready.id='recite-ready';
 button(foot,'recite-link','pickSurah',()=>{go('surah');void loadNames();}).id='recite-pick-surah';
 const micMessage=el('p',null,'recite-mic-message');micMessage.id='recite-mic-message';micMessage.setAttribute('role','status');
 $('noor-quick-privacy').after(micLabel,segment,pick,foot,micMessage);
 const own=(id,...views)=>{const n=el('section',null,'recite-screen');n.id=id;n.dataset.reciteIn=views.join(' ');n.dataset.reciteOwn='';return n;};
 const home=own('recite-home','home');quick.after(home);
 const row=(parent,glyph,key,sub,act)=>{const b=button(parent,'recite-row',null,act,glyph),box=el('span',b,'recite-row-text');el('strong',box,null,key);const s=el('span',box,null,sub);b.append(icon('go'));b.sub=s;return b;};
 const resume=row(home,'play','resume',null,()=>{const s=latestSession(history_());if(s)void preparePassage({surah:s.surah,from:s.from,to:s.to,mode:s.mode==='teacher'?'exam':s.mode});});resume.id='recite-resume';
 const how=row(home,'book','help','helpSub',()=>go('help'));how.id='recite-help';
 const tiles=el('nav',home,'recite-tiles');tiles.dataset.reciteLabel='tools';
 for(const [id,glyph,key] of [['memorize','mem','memorize'],['today','rev','review'],['reports','chart','reports']]){
  const b=button(tiles,'recite-tile',key,()=>go(id),glyph);b.id='recite-go-'+id;
 }
 const badge=el('span',$('recite-go-today'),'recite-badge');badge.id='recite-due';badge.hidden=true;
 const coach=$('noor-coach-open');
 if(coach){coach.prepend(icon('spark'));el('small',coach,null,'noorSub');coach.append(icon('go'));
  // The original handler opens the panel and moves the focus to Noor AI.
  coach.addEventListener('click',()=>{if(view!=='all')go('noor');},true);}

 // --- One chosen chapter, followed from its first word --------------------
 const chosen=own('recite-surah','surah');chosen.classList.add('recite-card');home.after(chosen);
 el('p',chosen,null,'surahIntro');
 const surahLabel=el('label',chosen,'recite-pick'),surahName=el('span',surahLabel,null,'surah'),surahList=el('select',surahLabel);
 surahList.id='recite-surah-list';surahName.id='recite-surah-label';surahLabel.htmlFor=surahList.id;
 const surahBegin=button(chosen,'recite-gold','begin',()=>quickNoor(Number(surahList.value)),'mic');surahBegin.id='recite-surah-begin';
 const surahMessage=el('p',chosen,'recite-form-message');surahMessage.id='recite-surah-message';surahMessage.setAttribute('role','status');
 el('p',chosen,'recite-small','surahNote');
 button(chosen,'recite-line','surahVerses',()=>{selector.value=surahList.value;change(selector);setExercise('reading');go('memorize');}).id='recite-surah-verses';

 // --- Memorise -------------------------------------------------------------
 const passageTitle=own('recite-passage','memorize');selector.closest('.practice-controls').before(passageTitle);
 const notice=el('p',passageTitle,'recite-notice');notice.id='recite-notice';notice.setAttribute('role','status');notice.hidden=true;
 el('h3',passageTitle,null,'step1');
 const form=own('recite-memorize','memorize');$('practice-retry-reference').after(form);
 const range=el('div',form,'recite-range');
 const bound=(id,key)=>{const l=el('label',range),s=el('span',l,null,key),i=el('input',l);i.type='number';i.inputMode='numeric';i.min='1';i.id=id;l.htmlFor=id;s.id=id+'-label';i.addEventListener('input',()=>{notice.hidden=true;setFormMessage(null);});return i;};
 const from=bound('recite-from','from'),to=bound('recite-to','to');
 el('h3',form,null,'step2');
 const choices=el('div',form,'recite-choices');choices.setAttribute('role','radiogroup');choices.dataset.reciteLabel='step2';
 for(const value of EXERCISES){
  const l=el('label',choices,'recite-choice'),i=el('input',l);i.type='radio';i.name='recite-exercise';i.value=value;i.id='recite-exercise-'+value;
  const box=el('span',l);el('strong',box,null,'ex_'+value);el('small',box,null,'ex_'+value+'_sub');
  i.addEventListener('change',()=>setExercise(value));
 }
 const promptLabel=el('label',form,'recite-prompt'),promptName=el('span',promptLabel,null,'prompt'),prompt=el('select',promptLabel);prompt.id='recite-prompt';promptLabel.htmlFor=prompt.id;promptName.id='recite-prompt-label';
 prompt.addEventListener('change',()=>{const p=$('deen-exam-prompt');p.value=prompt.value;change(p);});
 const teacherRow=button(form,'recite-line','remoteOpen',()=>go('remote'));teacherRow.id='recite-open-remote';
 const adaptiveRow=button(form,'recite-line','adaptive',()=>go('exams'));adaptiveRow.id='recite-open-adaptive';
 const formMessage=el('p',form,'recite-form-message');formMessage.id='recite-form-message';formMessage.setAttribute('role','status');
 const begin=button(form,'recite-gold','begin',()=>void beginExercise(),'mic');begin.id='recite-begin';
 button(form,'recite-line','similar',()=>go('similar')).id='recite-open-similar';

 // --- Listening ------------------------------------------------------------
 const bar=own('recite-live','listen','listen-classic');body.prepend(bar);
 const liveText=el('p',bar,'recite-live-status');liveText.id='recite-live-status';liveText.setAttribute('role','status');
 const liveMic=el('span',bar,'recite-live-mic');
 const actions=own('recite-actions','listen','listen-classic');mushaf.after(actions);
 const tray=el('div',actions,'recite-tray');tray.id='recite-tray';tray.hidden=true;
 const fontRow=parent=>{const box=el('div',parent,'recite-font');el('span',box,null,'textSize');
  const step=(sign,key)=>{const b=el('button',box);b.type='button';b.textContent=sign<0?'A−':'A+';b.dataset.reciteLabel=key;b.addEventListener('click',()=>{const f=$('practice-font-size');f.value=String(Number(f.value)+sign*4);f.dispatchEvent(new win.Event('input',{bubbles:true}));change(f);syncSettings();});};
  step(-1,'smaller');el('output',box,'recite-font-value');step(1,'larger');return box;};
 const followRow=parent=>{const l=el('label',parent,'recite-switch');el('span',l,null,'follow');const i=el('input',l);i.type='checkbox';i.setAttribute('role','switch');i.addEventListener('change',()=>{const f=$('practice-auto-follow');f.checked=i.checked;change(f);syncSettings();});return i;};
 fontRow(tray);const trayFollow=followRow(tray);
 const barRow=el('div',actions,'recite-bar');
 const size=el('button',barRow,'recite-square');size.type='button';size.textContent='Aa';size.id='recite-text-options';size.dataset.reciteLabel='textOptions';size.setAttribute('aria-controls',tray.id);
 size.addEventListener('click',()=>{tray.hidden=!tray.hidden;root.toggleAttribute('data-recite-tray',!tray.hidden);size.setAttribute('aria-expanded',String(!tray.hidden));});
 const finish=button(barRow,'recite-gold','finish',()=>stopAll(),'stop');finish.id='recite-finish';
 const full=button(barRow,'recite-square',null,()=>$('deen-mushaf-focus').click(),'full');full.id='recite-full';full.dataset.reciteLabel='fullScreen';

 // --- Result ---------------------------------------------------------------
 const result=own('recite-result','result','result-classic','result-free');body.prepend(result);
 const resultCard=el('div',result,'recite-panel');resultCard.append(icon('check'));el('strong',resultCard,null,'done');
 const resultPassage=el('p',resultCard),resultDetail=el('p',resultCard);resultPassage.id='recite-result-passage';resultDetail.id='recite-result-detail';
 const retry=button(result,'recite-gold',null,()=>{const v=retry.verse;if(v)void preparePassage({surah:v.surah,from:v.ayah,to:v.ayah,mode:'memorization'},true);},'mic');retry.id='recite-retry';const retryLabel=el('span',retry,'recite-label');
 const resultLinks=own('recite-result-links','result','result-classic','result-free');
 const again=button(resultLinks,'recite-line','again',()=>void restart());again.id='recite-again';
 button(resultLinks,'recite-line','goHome',()=>goHome()).id='recite-result-home';
 el('p',resultLinks,'recite-small','limits');

 // --- Review tabs, lists and settings --------------------------------------
 const tabs=own('recite-review-tabs','today','calendar','path');tabs.setAttribute('role','navigation');tabs.dataset.reciteLabel='review';panel.before(tabs);
 const tabButtons=[['today','today'],['calendar','calendar'],['path','path']].map(([id,key])=>{const b=button(tabs,'recite-tab',key,()=>go(id,{replace:true}));b.id='recite-tab-'+id;b.dataset.tabView=id;return b;});
 const time=own('recite-time','today');panel.before(time);el('p',time,'recite-small','timeFor');
 const timeRow=el('div',time,'recite-chips');
 const chips=[5,10,15,30].map(minutes=>{const b=el('button',timeRow);b.type='button';b.dataset.minutes=String(minutes);b.addEventListener('click',()=>{const s=$('deen-hafiz-duration');if(s){s.value=String(minutes);change(s);}syncChips();});return b;});
 const list=(id,view_,title,items)=>{const card=el('div',null,'recite-card');card.id=id;card.dataset.reciteIn=view_;card.dataset.reciteOwn='';if(title)el('h3',card,null,title);for(const [target,key,sub] of items){const b=button(card,'recite-line',key,()=>go(target));b.id='recite-open-'+target;if(sub)el('small',b,null,sub);}return card;};
 root.append(list('recite-reports-list','reports',null,[['sessions','sessions'],['words','words'],['exams','exams'],['links','links'],['hafiz','hafiz'],['quality','quality'],['transcript','transcript'],['remote-results','remoteResults']]));
 $('recite-open-remote-results').addEventListener('click',()=>go('remote'));
 const settingsMic=list('recite-settings-mic','settings','micTitle',[['offline','offline'],['device','device']]);
 const settingsText=list('recite-settings-text','settings','textTitle',[]);
 fontRow(settingsText);const settingsFollow=followRow(settingsText);settingsFollow.id='recite-follow';
 {const b=button(settingsText,'recite-line','mushaf',()=>go('mushaf'));b.id='recite-open-mushaf';}
 root.append(settingsMic,settingsText,
  list('recite-settings-goal','settings','goalTitle',[['goal','goal'],['reminder','reminder']]),
  list('recite-settings-more','settings','moreTitle',[['help','help'],['diagnostic','diagnostic'],['about','about'],['all','all']]));
 const helpCard=own('recite-help-card','help');helpCard.classList.add('recite-card');root.append(helpCard);
 const steps=el('ol',helpCard);for(const key of ['help1','help2','help3'])el('li',steps,null,key);el('p',helpCard,'recite-small','limits');
 const mushafStart=own('recite-mushaf-start','mushaf');root.append(mushafStart);button(mushafStart,'recite-gold','begin',()=>quickNoor(),'mic').id='recite-mushaf-begin';
 root.append(resultLinks);

 const explain=own('recite-explain',...[...REVIEW_VIEWS].filter(v=>!['result','similar','reminder','diagnostic'].includes(v)));panel.after(explain);
 el('p',explain,'recite-small','indicative');
 const explainToggle=button(explain,'recite-explain-toggle','explain',()=>{const on=root.toggleAttribute('data-recite-help');explainToggle.setAttribute('aria-expanded',String(on));});explainToggle.setAttribute('aria-expanded','false');

 // --- Behaviour ------------------------------------------------------------
 function stopAll(){for(const b of [stop,classicStop])if(b&&!b.disabled)b.click();}
 const busy=()=>start.disabled||!classicStop.disabled;
 function chooseMic(value){
  if(busy())return;
  mic=value;try{win.localStorage.setItem(RECITE_MIC_KEY,value);}catch{}
  micMessage.textContent='';if(value==='classic')setFree(false);
  render();
 }
 function classicProblem(){
  if(!(win.SpeechRecognition||win.webkitSpeechRecognition))return 'classicMissing';
  return classicStart.disabled||!loadedReference().counts.length?'textLoading':null;
 }
 function startClassic(message){
  const problem=classicProblem();
  if(problem){message(t(problem));return;}
  // Same rule as the Noor microphone: the reference text is visible on start.
  const visible=doc.querySelector('input[name="practice-mode"][value="visible"]');
  if(visible&&!visible.checked){visible.checked=true;change(visible);}
  setFree(false);classicStart.click();
 }
 function quickNoor(surah=null){
  if(surah)quickStart.dataset.surah=String(surah);
  const reading=doc.querySelector('#noor-quick-modes [data-mode="reading"]');
  if(reading?.getAttribute('aria-pressed')!=='true')reading?.click();
  quickStart.dataset.reciteNoor='1';try{quickStart.click();}finally{delete quickStart.dataset.reciteNoor;delete quickStart.dataset.surah;}
 }
 // The big microphone keeps its original handler for Noor. For the classic
 // microphone the same single tap reaches the original classic start button.
 quick.addEventListener('click',e=>{
  if(!e.target.closest('#noor-quick-start')||view!=='home'||mic!=='classic'||quickStart.dataset.reciteNoor)return;
  e.preventDefault();e.stopPropagation();startClassic(text=>{micMessage.textContent=text;});
 },true);
 function setFormMessage(text){formMessage.textContent=text||'';}
 const exercise=()=>choices.querySelector('input:checked')?.value||'memorization';
 function setExercise(value){
  choices.querySelector('input[value="'+value+'"]').checked=true;
  const reading=value==='reading',exam=value==='exam'||value==='teacher';
  to.closest('label').hidden=reading;promptLabel.hidden=!exam;teacherRow.hidden=value!=='teacher';adaptiveRow.hidden=value!=='exam';
  if(!busy()&&view==='memorize'){setFree(false);setMode(value);}
  if(exam)syncPrompt();
  setFormMessage(null);
 }
 function syncPrompt(){
  const source=$('deen-exam-prompt');if(!source)return;
  prompt.replaceChildren(...[...source.options].map(o=>{const n=doc.createElement('option');n.value=o.value;n.textContent=o.textContent;return n;}));prompt.value=source.value;
 }
 function syncForm(){
  const max=Number($('practice-jump-verse').max)||0,first=Number($('practice-jump-verse').value)||1,last=Number($('tilawa-last-verse').value);
  from.max=to.max=String(max||286);from.value=String(first);
  to.value=String(last>=first&&last<=max?last:Math.min(first+4,max||first+4));
 }
 async function beginExercise(){
  if(busy())return;
  const value=exercise(),first=Number(from.value),last=Number(to.value),reference=loadedReference();
  const problem=passageError(first,last,reference.counts.length,value);
  if(problem){setFormMessage(t(problem,{max:reference.counts.length}));return;}
  setFormMessage(null);notice.hidden=true;setFree(false);setMode(value);
  $('practice-jump-verse').value=String(first);
  if(value==='reading'){
   if(mic==='classic'){$('practice-jump-button').click();startClassic(setFormMessage);return;}
   win.deenTilawaGoToVerse?.(reference.surah,first);
  }else{
   $('tilawa-last-verse').value=String(last);
   if(value!=='memorization')$('deen-exam-prompt').value=prompt.value;
  }
  start.click();
 }
 // Load the passage in the original controls, then show it. The microphone is
 // opened only when the tapped button itself carries the microphone (startNow).
 async function preparePassage({surah,from:first,to:last,mode},startNow=false){
  if(busy())return;
  const token=++preparing;
  if(Number(selector.value)!==surah){selector.value=String(surah);change(selector);}
  for(let i=0;i<150&&!(win.deenTilawaWordCount?.(surah,last)>0);i++){
   await new Promise(done=>win.setTimeout(done,100));
   if(token!==preparing||root.hidden)return;
  }
  const ok=win.deenTilawaWordCount?.(surah,last)>0;
  setFree(false);if(!busy())setMode(mode);
  if(ok){win.deenTilawaGoToVerse?.(surah,first);$('practice-jump-verse').value=String(first);$('tilawa-last-verse').value=String(last);}
  go('memorize');setExercise(mode);
  if(!ok){setFormMessage(t('textLoading'));return;}
  if(startNow)void beginExercise();else announceReady();
 }
 function announceReady(){
  syncForm();setExercise($('tilawa-mode').value);
  const a=Number(from.value),b=Number(to.value),reading=exercise()==='reading';
  notice.textContent=t('exerciseReady',{passage:passage(Number(selector.value),a,reading?a:b)});notice.hidden=false;
  begin.focus({preventScroll:true});
 }
 const passage=(surah,a,b)=>t(a===b?'verseOne':'verseRange',{surah:chapterName(surah),from:a,to:b});
 // Recommended exercises prepared by the existing review panel.
 doc.addEventListener('noor-exercise-prepared',()=>{if(view==='all'||root.hidden)return;go('memorize');announceReady();});
 doc.addEventListener('noor-recite-open',e=>{if(e.detail?.view in RECITE_VIEWS)go(e.detail.view);});
 async function restart(){
  const last=result.attempt;if(!last)return goHome();
  if(last.classic){$('practice-reset').click();startClassic(text=>{resultDetail.textContent=text;});return;}
  if(last.free){quickNoor(last.surah);return;}
  const s=last.session;if(s)void preparePassage({surah:s.surah,from:s.from,to:s.to,mode:s.mode==='teacher'?'exam':s.mode},true);else goHome();
 }

 // --- Views and history ----------------------------------------------------
 // The browser and Android Back buttons both follow the same history entries.
 function go(next,{replace=false}={}){
  if(next==='remote-results')return;
  if(next===view&&!root.dataset.reciteLive)return;
  const same=['result','remote'].includes(view)&&next===view;
  const depth=Number.isSafeInteger(win.history.state?.deenNavigationDepth)?win.history.state.deenNavigationDepth:0;
  if(!root.hidden)win.history[replace||same?'replaceState':'pushState']({...win.history.state,deenNavigationDepth:replace||same?depth:depth+1,reciteView:next},'',win.location.hash);
  setView(next);
  pageName.tabIndex=-1;pageName.focus({preventScroll:true});
 }
 function goHome(){go('home',{replace:view==='result'});}
 function setView(next){
  view=next in RECITE_VIEWS?next:'home';preparing++;
  if(view==='result'&&!result.attempt)view='home';
  if(!REVIEW_VIEWS.has(view))panel.open=false;
  $('deen-remote-exams')&&($('deen-remote-exams').open=view==='remote');
  $('deen-study-history')&&($('deen-study-history').open=view==='sessions');
  classicBox.open=transcriptBox.open=view==='transcript'||view==='result';deviceBox.open=view==='device';
  if(!busy()){
   if(view==='mushaf'){setMode('reading');setFree(true);}
   if(view==='memorize'){notice.hidden=true;setFree(false);syncForm();setExercise(EXERCISES.includes($('tilawa-mode').value)&&$('tilawa-mode').value!=='reading'?$('tilawa-mode').value:exercise());}
   if(view==='home'&&mic==='classic')setFree(false);
  }
  render();
  if(REVIEW_VIEWS.has(view))panel.open=true;
  win.scrollTo({top:0,behavior:'instant'});
 }
 function key(){
  if(view==='all')return 'all';
  if(attempt?.active)return attempt.classic?'listen-classic':attempt.free?'listen-free':'listen';
  if(view==='result')return result.attempt.classic?'result-classic':result.attempt.free?'result-free':'result';
  return view;
 }
 function render(){
  const current=key(),live=current.startsWith('listen');
  root.dataset.reciteView=current;root.dataset.reciteMic=mic;
  if(live)root.dataset.reciteLive='';else{delete root.dataset.reciteLive;tray.hidden=true;root.removeAttribute('data-recite-tray');}
  doc.body.classList.toggle('noor-recite-listening',live&&!root.hidden);
  const accepts=node=>{if(node.localName==='dialog')return true;const views=node.dataset.reciteIn?.split(' ')||[];return views.includes(current)||(current==='home'&&mic==='classic'&&views.includes('home-classic'));};
  for(const node of [...body.children,...engine.children,...root.children])if(node!==body)
   node.toggleAttribute('data-recite-off',current==='all'?'reciteOwn' in node.dataset:!accepts(node));
  for(const b of micButtons){const on=b.dataset.mic===mic;b.setAttribute('aria-checked',String(on));b.tabIndex=on?0:-1;b.disabled=busy();}
  hint.textContent=t(mic==='classic'?'hintClassic':'hintNoor');pick.hidden=mic!=='classic';foot.hidden=mic==='classic';
  for(const b of tabButtons)b.setAttribute('aria-current',b.dataset.tabView===view?'page':'false');
  gear.hidden=root.hidden||live||view==='settings';
  translate();syncSurah();syncSettings();syncLive();
  if(view==='home'&&!live)syncHome();
  if(view==='today')win.setTimeout(syncChips);
 }
 function translate(){
  for(const scope of [root,gear])for(const n of [scope,...scope.querySelectorAll('[data-recite-text],[data-recite-label]')]){
   if(n.dataset.reciteText)n.textContent=t(n.dataset.reciteText);
   if(n.dataset.reciteLabel)n.setAttribute('aria-label',t(n.dataset.reciteLabel));
  }
  gear.setAttribute('aria-label',t('settings'));gear.title=t('settings');
  for(const b of chips)b.textContent=t('minutes',{n:Number(b.dataset.minutes)});
  if(!root.hidden)pageName.textContent=root.dataset.reciteLive!==undefined&&!attempt?.free?chapterName(Number(selector.value)):t(RECITE_VIEWS[view]);
 }
 function syncSurah(){
  if(mirror.options.length!==selector.options.length||mirror.options[0]?.textContent!==selector.options[0]?.textContent)
   mirror.replaceChildren(...[...selector.options].map(o=>{const n=doc.createElement('option');n.value=o.value;n.textContent=o.textContent;return n;}));
  mirror.value=selector.value;mirror.disabled=selector.disabled;
  const nameKey=(names?lang():'list')+selector.options.length+selector.options[0]?.textContent;
  if(surahList.dataset.names!==nameKey){
   surahList.dataset.names=nameKey;
   const kept=surahList.value||selector.value;
   surahList.replaceChildren(...[...selector.options].map(o=>{const n=doc.createElement('option');n.value=o.value;n.textContent=chapterName(Number(o.value));return n;}));surahList.value=kept;
  }
 }
 function syncSettings(){
  for(const o of root.querySelectorAll('.recite-font-value'))o.textContent=num(Number($('practice-font-size').value));
  trayFollow.checked=settingsFollow.checked=$('practice-auto-follow').checked;
 }
 function syncChips(){const v=$('deen-hafiz-duration')?.value;for(const b of chips)b.setAttribute('aria-pressed',String(b.dataset.minutes===v));}
 function syncLive(){
  if(!attempt)return;
  const text=(attempt.classic?$('practice-status'):$('tilawa-status')).textContent;
  if(liveText.textContent!==text)liveText.textContent=text;
  liveMic.textContent=t(attempt.classic?'micClassic':'micNoor');
  // An open book, or the reference text, must be on screen while listening.
  root.toggleAttribute('data-recite-loading',Boolean(attempt.free&&!$('noor-live-mushaf')));
 }
 function syncHome(){
  const s=latestSession(history_());
  resume.hidden=!s;how.hidden=Boolean(s);
  if(s)resume.sub.textContent=passage(s.surah,s.from,s.to);
  let due=0;try{due=readHafizWeeklyProgram(win.localStorage,{current:loadedReference()})?.due||0;}catch{}
  badge.hidden=!due;badge.textContent=due?num(due):'';badge.setAttribute('aria-label',due?t('dueCount',{n:due}):'');
 }
 // Presence only; the verified SHA-256 check stays in the offline screen.
 async function syncReady(){
  let stored=Boolean(win.DeenOneNativeMic);
  try{if(!stored&&win.caches&&await win.caches.has(MODEL_CACHE)){
   const cache=await win.caches.open(MODEL_CACHE);
   stored=(await Promise.all(MODEL_RESOURCES.map(r=>cache.match('https://tilawa.models/'+r.key)))).every(Boolean);
  }}catch{}
  root.toggleAttribute('data-recite-stored',stored);
  ready.dataset.reciteText=stored?'ready':'firstUse';ready.textContent=t(ready.dataset.reciteText);
 }
 // --- Attempts -------------------------------------------------------------
 // Only a real start button opens the listening screen; preparing the offline
 // voice also uses the stop button and must stay on its own screen.
 function track(classic){
  if(root.hidden||busy())return;
  attempt={classic,free:!classic&&Boolean(freeToggle()?.checked)&&$('tilawa-mode').value==='reading',surah:Number(quickStart.dataset.surah)||null,origin:view,at:Date.now(),active:false};
  const mine=attempt;win.setTimeout(()=>{sync();if(attempt===mine&&!mine.active)attempt=null;});
 }
 start.addEventListener('click',()=>track(false),true);
 classicStart.addEventListener('click',()=>track(true),true);
 function sync(){
  if(!attempt){for(const b of micButtons)b.disabled=busy();return;}
  const running=attempt.classic?!classicStop.disabled:start.disabled;
  if(running&&!attempt.active){attempt.active=true;result.attempt=null;render();win.scrollTo({top:0,behavior:'instant'});if(view==='all'&&!attempt.free)mushaf.scrollIntoView({block:'start',behavior:'instant'});}
  else if(!running&&attempt.active){
   const done=attempt;attempt=null;
   if(root.hidden||done.left||view==='all'){render();return;}
   done.session=done.classic||done.free?null:savedSessionSince(history_(),done.at);
   const heard=done.classic?$('practice-transcript').value.trim():done.free?!($('noor-live-summary')?.hidden??true):done.session;
   if(!heard){render();const text=(done.classic?$('practice-status'):$('tilawa-status')).textContent;if(view==='memorize')setFormMessage(text);else if(view==='home')micMessage.textContent=text;else if(view==='surah')surahMessage.textContent=text;return;}
   result.attempt=done;showResult(done);go('result',{replace:view==='result'});
  }
 }
 function showResult(done){
  const s=done.session;
  resultPassage.textContent=s?passage(s.surah,s.from,s.to):done.classic?chapterName(Number(selector.value)):done.surah?chapterName(done.surah):t('freePassage');
  const seconds=s?Math.round(s.durationMs/1000):0;
  resultDetail.textContent=s?t('followed',{n:s.recognized,total:s.total,time:t('duration',{m:Math.floor(seconds/60),s:seconds%60})}):done.classic?$('practice-progress').textContent:t('freeDetail');
  const issue=s?.errors.find(e=>e.state==='confirmed'&&e.disputed!==true);
  retry.hidden=!issue;retry.verse=issue?.location;
  if(issue)retryLabel.textContent=t('retryVerse',{n:issue.location.ayah});
 }
 // Keep the word being recited on screen without touching the tracker.
 let frame=0;
 new win.MutationObserver(()=>{
  if(!attempt?.active||attempt.classic||view==='all'||!$('practice-auto-follow').checked||frame)return;
  frame=win.requestAnimationFrame(()=>{
   frame=0;const page=$('practice-page'),words=page.querySelectorAll('.is-tilawa-preview,.is-tilawa-tracked');
   const word=[...words].reverse().find(w=>w.getClientRects().length);if(!word)return;
   const a=word.getBoundingClientRect(),b=page.getBoundingClientRect();
   if(a.top<b.top+8||a.bottom>b.bottom-b.height*.25)page.scrollBy({top:a.top-b.top-b.height*.35,behavior:'instant'});
  });
 }).observe($('practice-page'),{subtree:true,attributes:true,attributeFilter:['class']});
 const states=new win.MutationObserver(sync);
 for(const b of [start,stop,classicStart,classicStop])states.observe(b,{attributes:true,attributeFilter:['disabled']});
 for(const s of [$('tilawa-status'),$('practice-status')])new win.MutationObserver(syncLive).observe(s,{childList:true,characterData:true,subtree:true});
 // The open book is created on first use by the live reading module.
 new win.MutationObserver(()=>{const book=$('noor-live-mushaf');if(book&&!book.dataset.reciteIn){show(book,'listen-free','result-free','mushaf');render();}else if(attempt)syncLive();}).observe(engine,{childList:true});
 // The verse limit arrives with the asynchronously loaded chapter text.
 new win.MutationObserver(()=>{if(view==='memorize'&&!busy()){syncForm();setFormMessage(null);}if(view==='home')syncHome();}).observe($('practice-jump-verse'),{attributes:true,attributeFilter:['max']});
 selector.addEventListener('change',()=>{syncSurah();$('practice-jump-verse').value='1';micMessage.textContent='';if(view==='memorize'){notice.hidden=true;syncForm();}});
 // Notifications, reminders and other pages open these panels directly.
 panel.addEventListener('toggle',()=>{if(panel.open&&!REVIEW_VIEWS.has(view)&&view!=='all'&&!root.hidden)go('today');else if(panel.open)syncChips();});
 $('deen-remote-exams')?.addEventListener('toggle',()=>{if($('deen-remote-exams').open&&!['remote','all'].includes(view)&&!root.hidden)go('remote');});
 win.addEventListener('popstate',()=>{
  if(root.hidden)return;
  // Leaving a screen by Back never leaves a hidden microphone running.
  if(attempt?.active){attempt.left=true;if(!classicStop.disabled)classicStop.click();doc.dispatchEvent(new win.Event('noor-recite-interrupt'));}
  setView(win.history.state?.reciteView||'home');
  // After the browser's own scroll restoration.
  win.requestAnimationFrame(()=>win.scrollTo({top:0,behavior:'instant'}));
 });
 new win.MutationObserver(()=>{
  if(root.hidden){gear.hidden=true;doc.body.classList.remove('noor-recite-listening');if(attempt)attempt.left=true;return;}
  result.attempt=null;const saved=win.history.state?.reciteView;setView(saved&&saved!=='result'?saved:'home');void syncReady();
 }).observe(root,{attributes:true,attributeFilter:['hidden']});
 // The section's own menu entry always returns to its first screen.
 doc.addEventListener('click',e=>{if(!root.hidden&&view!=='home'&&!busy()&&e.target.closest?.('[data-tab="self-training"],[data-go="self-training"]'))go('home');},true);
 new win.MutationObserver(()=>win.queueMicrotask(()=>{render();win.setTimeout(render);})).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 setExercise('memorization');setView('home');void syncReady();
 return {go,get view(){return view;}};
}
if(typeof document!=='undefined')mountRecitationShell(document);
