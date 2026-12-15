import {readHistory,reviewPlan,chooseReviewExam,examProgress} from './recitation-core.mjs';
import {t,language} from './recitation-i18n.mjs';
export function mountRecitationReview(doc=globalThis.document){
 const anchor=doc?.getElementById('practice-status');
 if(!anchor||doc.getElementById('deen-review-plan'))return;
 const win=doc.defaultView;
 const panel=doc.createElement('details');panel.id='deen-review-plan';panel.className='practice-details';
 panel.style.cssText='border:1px solid #b89a56;border-radius:12px;padding:12px;margin:12px 0';
 const heading=doc.createElement('summary'),body=doc.createElement('div'),status=doc.createElement('p');
 status.setAttribute('role','status');panel.append(heading,body,status);anchor.before(panel);
 const tr=(key,params={})=>t(key,params,language());
 let feedback=null;
 function say(key,params={}){feedback=[key,params];status.textContent=tr(key,params);}
 function prepare(row,exam=false){
  const get=id=>doc.getElementById(id);
  const selector=get('practice-surah'),start=get('tilawa-try'),mode=get('tilawa-mode'),first=get('practice-jump-verse'),last=get('tilawa-last-verse');
  const prompt=get('deen-exam-prompt'),classicStop=get('practice-stop');
  if(!selector||!start||!mode||!first||!last||start.disabled||selector.disabled||mode.disabled||first.disabled||last.disabled||doc.hidden||
    (classicStop&&!classicStop.disabled)||(exam&&(!prompt||prompt.disabled))){say('reviewPlanBusy');return;}
  if(Number(selector.value)!==row.surah||!Number.isInteger(Number(first.max))||row.ayah>Number(first.max)||!win.deenTilawaWordCount?.(row.surah,row.ayah)){say('reviewPlanSelect',{surah:row.surah});return;}
  if(!win.deenTilawaGoToVerse?.(row.surah,row.ayah)){say('reviewPlanSelect',{surah:row.surah});return;}
  mode.value=exam?'exam':'memorization';mode.dispatchEvent(new win.Event('change',{bubbles:true}));
  if(exam)prompt.value='start';
  first.value=String(row.ayah);last.value=String(row.ayah);
  say(exam?'reviewExamReady':'reviewPlanReady');
 }
 function render(){
  heading.textContent=tr('reviewPlanTitle');panel.dir=language()==='ar'?'rtl':'ltr';
  body.replaceChildren();
  const add=(tag,value,parent=body)=>{const el=doc.createElement(tag);el.textContent=value;parent.append(el);return el;};
  add('p',tr('reviewPlanHelp'));
  let sessions=[];try{sessions=readHistory(win.localStorage);}catch{}
  const rows=reviewPlan(sessions),exams=examProgress(sessions);
  const summary=add('div','');summary.id='deen-exam-progress';
  summary.style.cssText='border-block:1px solid #b89a56;padding:8px 0;margin:8px 0';
  add('h3',tr('examProgressTitle'),summary);
  add('p',tr('examProgressCounts',exams),summary);
  if(exams.average!==null)add('p',tr('examProgressScores',exams),summary);
  else add('p',tr('examProgressEmpty'),summary);
  add('p',tr('examProgressNote'),summary);
  if(!rows.length)add('p',tr('reviewPlanEmpty'));
  if(rows.length){
   const randomButton=add('button',tr('reviewExamRandom'));randomButton.type='button';randomButton.className='outline';
   randomButton.addEventListener('click',()=>{
    const selector=doc.getElementById('practice-surah'),first=doc.getElementById('practice-jump-verse');
    const surah=Number(selector?.value),n=Number(first?.max);
    const counts=Number.isInteger(n)&&n>=1&&n<=286?Array.from({length:n},(_,i)=>win.deenTilawaWordCount?.(surah,i+1)||0):[];
    let current=[];try{current=reviewPlan(readHistory(win.localStorage));}catch{}
    const row=chooseReviewExam(current,{surah,counts});
    if(!row){say('reviewExamNoVerse');return;}
    prepare(row,true);
   });
  }
  for(const row of rows){
   const item=add('div','');item.style.cssText='border-top:1px solid #b89a56;padding:8px 0';
   add('p',tr('reviewPlanRow',row),item);
   const button=add('button',tr('reviewPlanPrepare'),item);button.type='button';button.className='outline';
   button.addEventListener('click',()=>prepare(row));
  }
  if(feedback)status.textContent=tr(...feedback);
 }
 panel.addEventListener('toggle',()=>{if(panel.open)render();});
 win.addEventListener('storage',e=>{if(panel.open&&e.key==='deen-recitation-history-v1')render();});
 // The existing history is rendered after saving a session on this device.
 const history=Array.from(doc.querySelectorAll('details.practice-details')).find(el=>el!==panel&&el.querySelector('summary')?.textContent===tr('history'));
 if(history)new win.MutationObserver(()=>{if(panel.open)render();}).observe(history,{childList:true,subtree:true});
 new win.MutationObserver(render).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 render();
}
if(typeof document!=='undefined')mountRecitationReview(document);
