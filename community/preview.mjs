import {copyFor,createPreviewState,examples,languages} from './preview-copy.mjs';
import {COMMUNITY_CATEGORIES,COMMUNITY_LIMITS,validatePostDraft} from './contract.mjs';
const root=document.querySelector('#community-preview');
const state=createPreviewState(navigator.language?.split('-')[0]);
let view='feed';
let draftText='',draftCategory='reminder';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,action,{pressed,primary=false,disabled=false}={})=>{
 const b=el('button',text,primary?'primary':undefined);b.type='button';b.disabled=disabled;
 if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));
 b.addEventListener('click',action);return b;
};
const go=(next)=>{view=next;render();root.querySelector('h2')?.focus();};
const heading=(text)=>{const h=el('h2',text);h.tabIndex=-1;return h;};
function render(){
 const t=copyFor(state.language);
 document.documentElement.lang=state.language;
 document.documentElement.dir=state.language==='ar'?'rtl':'ltr';
 document.title='Noor Al-Imene — '+t.title;
 root.replaceChildren();
 const header=el('header',undefined,'header');
 header.append(el('p','Noor Al-Imene','eyebrow'),el('h1',t.title),el('p',t.preview));
 const select=el('select');select.setAttribute('aria-label',t.language);
 const names={fr:'Français',en:'English',tr:'Türkçe',de:'Deutsch',ar:'العربية'};
 for(const lang of languages){const o=el('option',names[lang]);o.value=lang;select.append(o);}
 select.value=state.language;select.addEventListener('change',()=>{state.language=select.value;render();root.querySelector('select')?.focus();});header.append(select);
 const notice=el('p',t.notice,'notice');notice.setAttribute('role','note');
 const nav=el('nav',undefined,'nav');nav.setAttribute('aria-label',t.title);
 for(const [key,name] of [['feed','feed'],['write','newPost'],['mine','mine'],['rules','rules']])nav.append(button(t[name],()=>go(key),{pressed:view===key}));
 root.append(header,notice,nav);
 const panel=el('section',undefined,'panel');root.append(panel);
 if(view==='feed'){
   panel.append(heading(t.feed));
   const filters=el('div',undefined,'filters');
   for(const category of ['all',...COMMUNITY_CATEGORIES])filters.append(button(t[category],()=>{
     state.filter=category;render();root.querySelector('.filters button[aria-pressed="true"]')?.focus();
   },{pressed:state.filter===category}));
   panel.append(filters);
   const posts=examples.filter(p=>state.filter==='all'||p.category===state.filter);
   if(!posts.length)panel.append(el('p',t.empty,'empty'));
   for(const post of posts){
     const card=el('article',undefined,'post');card.dataset.demo='true';
     const meta=el('div',undefined,'meta');const avatar=el('span','N','avatar');avatar.setAttribute('aria-hidden','true');
     meta.append(avatar,el('strong',t.exampleName),el('span',t[post.category],'tag'));card.append(meta,el('p',t[post.bodyKey]));
     const actions=el('div',undefined,'actions');const liked=state.likes.has(post.id);
     actions.append(button(t.like+' · '+(liked?'1':'0'),()=>{liked?state.likes.delete(post.id):state.likes.add(post.id);render();root.querySelector('[data-post="'+post.id+'"]')?.focus();},{pressed:liked}));
     actions.firstChild.dataset.post=post.id;
     for(const key of ['comments','report','block'])actions.append(button(t[key],()=>{},{disabled:true}));
     card.append(actions);panel.append(card);
   }
 }else if(view==='rules'){
   panel.append(heading(t.rules),el('p',t.rulesBody),el('p',t.localOnly,'muted'));
   panel.append(button(state.accepted?t.accepted:t.accept,()=>{state.accepted=true;render();},{primary:true,disabled:state.accepted}));
 }else if(view==='write'){
   panel.append(heading(t.newPost));
   if(!state.accepted){panel.append(el('p',t.rulesBody),button(t.rules,()=>go('rules'),{primary:true}));return;}
   const form=el('form');const catLabel=el('label',t.category,'field');const cat=el('select');cat.name='category';
   for(const category of COMMUNITY_CATEGORIES){const o=el('option',t[category]);o.value=category;cat.append(o);}
   cat.value=draftCategory;cat.addEventListener('change',()=>{draftCategory=cat.value;});catLabel.append(cat);
   const bodyLabel=el('label',t.body,'field');const body=el('textarea');body.name='body';body.maxLength=COMMUNITY_LIMITS.post*2;body.value=draftText;body.required=true;bodyLabel.append(body);
   const counter=el('p',[...body.value].length+' / '+COMMUNITY_LIMITS.post+' '+t.count,'muted count');
   const status=el('p','','status error');status.setAttribute('role','status');
   body.addEventListener('input',()=>{draftText=body.value;counter.textContent=[...body.value].length+' / '+COMMUNITY_LIMITS.post+' '+t.count;status.textContent='';});
   const submit=el('button',t.submit,'primary');submit.type='submit';
   form.append(catLabel,bodyLabel,counter,status,submit,button(t.cancel,()=>go('feed')));
   form.addEventListener('submit',event=>{
     event.preventDefault();const checked=validatePostDraft({category:cat.value,body:body.value});
     if(!checked.ok){status.textContent=t.invalid;return;}
     state.drafts.unshift(checked.value);draftText='';draftCategory='reminder';go('mine');
   });
   panel.append(form,el('p',t.localOnly,'muted'));
 }else{
   panel.append(heading(t.mine),el('p',t.localOnly,'muted'));
   if(!state.drafts.length)panel.append(el('p',t.empty,'empty'));
   for(const draft of state.drafts){const card=el('article',undefined,'post');card.append(el('span',t[draft.category],'tag'),el('p',draft.body),el('p',t.pending,'muted'));panel.append(card);}
 }
}
render();
