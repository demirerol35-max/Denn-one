import {readHistory,reviewPlan} from './recitation-core.mjs';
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
 function prepare(row){
  const get=id=>doc.getElementById(id);
  const selector=get('practice-surah'),start=get('tilawa-try'),mode=get('tilawa-mode'),first=get('practice-jump-verse'),last=get('tilawa-last-verse');
  if(!selector||!start||!mode||!first||!last||start.disabled||selector.disabled||mode.disabled||first.disabled||last.disabled||doc.hidden){say('reviewPlanBusy');return;}
  if(Number(selector.value)!==row.surah||!Number.isInteger(Number(first.max))||row.ayah>Number(first.max)||!win.deenTilawaWordCount?.(row.surah,row.ayah)){say('reviewPlanSelect',{surah:row.surah});return;}
  if(!win.deenTilawaGoToVerse?.(row.surah,row.ayah)){say('reviewPlanSelect',{surah:row.surah});return;}
  mode.value='memorization';mode.dispatchEvent(new win.Event('change',{bubbles:true}));
  first.value=String(row.ayah);last.value=String(row.ayah);
  say('reviewPlanReady');
 }
 function render(){
  heading.textContent=tr('reviewPlanTitle');panel.dir=language()==='ar'?'rtl':'ltr';
  body.replaceChildren();
  const add=(tag,value,parent=body)=>{const el=doc.createElement(tag);el.textContent=value;parent.append(el);return el;};
  add('p',tr('reviewPlanHelp'));
  let rows=[];try{rows=reviewPlan(readHistory(win.localStorage));}catch{}
  if(!rows.length)add('p',tr('reviewPlanEmpty'));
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
