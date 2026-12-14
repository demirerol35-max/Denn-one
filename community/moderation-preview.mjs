import {languages,moderationCopy} from './moderation-preview-copy.mjs';
const root=document.querySelector('#moderation-preview');
const scopes=Object.freeze({postRole:['posts','videos'],communityRole:['comments','reports'],founder:['posts','videos','comments','reports']});
const cases=Object.freeze([
 {id:'p1',type:'posts',queue:'priority'},{id:'p2',type:'posts',queue:'manual'},{id:'p3',type:'posts',queue:'standard'},
 {id:'c1',type:'comments',queue:'priority'},{id:'c2',type:'comments',queue:'manual'},{id:'c3',type:'comments',queue:'standard'},
 {id:'r1',type:'reports',queue:'priority'},{id:'r2',type:'reports',queue:'standard'},
 {id:'v1',type:'videos',queue:'priority',provider:'TikTok',revision:1},{id:'v2',type:'videos',queue:'manual',provider:'YouTube',revision:1},
 {id:'v3',type:'videos',queue:'manual',provider:'Facebook',revision:1},{id:'v4',type:'videos',queue:'manual',provider:'Instagram',revision:1}
].map(Object.freeze));
let lang=languages.includes(navigator.language?.split('-')[0])?navigator.language.split('-')[0]:'fr';
let role='postRole',tab='posts',filter='all',history=false;
const decisions=new Map();
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const btn=(text,action,pressed)=>{const b=el('button',text);b.type='button';if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));b.addEventListener('click',action);return b;};
function select(label,values,current,change){
 const wrap=el('label',label,'field');const s=el('select');s.setAttribute('aria-label',label);
 for(const [key,name] of values){const o=el('option',name);o.value=key;s.append(o);}s.value=current;
 s.addEventListener('change',()=>change(s.value));wrap.append(s);return wrap;
}
function render(){
 const t=moderationCopy(lang);document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';document.title='Noor Al-Imene — '+t.title;
 root.replaceChildren();
 const header=el('header',undefined,'header');header.append(el('p','Noor Al-Imene','eyebrow'),el('h1',t.title));
 const names={fr:'Français',en:'English',tr:'Türkçe',de:'Deutsch',ar:'العربية'};
 header.append(select(t.language,languages.map(l=>[l,names[l]]),lang,v=>{lang=v;render();}));
 root.append(header,el('p',t.notice,'notice'));
 root.append(select(t.role,Object.keys(scopes).map(k=>[k,t[k]]),role,v=>{role=v;tab=scopes[role][0];filter='all';history=false;render();}));
 const nav=el('nav',undefined,'nav');
 for(const k of scopes[role])nav.append(btn(t[k],()=>{tab=k;history=false;filter='all';render();},tab===k&&!history));
 nav.append(btn(t.history,()=>{history=true;render();},history));root.append(nav);
 const panel=el('section',undefined,'panel');root.append(panel);
 if(!scopes[role].includes(tab)){panel.append(el('p',t.denied));return;}
 const headline=el('h2',history?t.history:t[tab]);panel.append(headline,el('p',t.ai,'muted'));
 const status=el('p','','status');status.setAttribute('role','status');
 if(history){
   const list=[...decisions.values()].filter(d=>scopes[role].includes(d.type));
   if(!list.length)panel.append(el('p',t.empty,'empty'));
   for(const d of list){const card=el('article',undefined,'post');card.append(el('strong',t[d.type]),el('p',t[d.outcome]),el('p',d.reason));if(d.videoReviewed)card.append(el('p',t.videoConfirmed,'muted'));panel.append(card);}
   return;
 }
 const filters=el('div',undefined,'filters');
 for(const q of ['all','priority','manual','standard']){
   const count=cases.filter(c=>c.type===tab&&!decisions.has(c.id)&&(q==='all'||c.queue===q)).length;
   filters.append(btn(t[q]+' · '+count,()=>{filter=q;render();},filter===q));
 }
 panel.append(filters,status);
 const list=cases.filter(c=>c.type===tab&&!decisions.has(c.id)&&(filter==='all'||c.queue===filter));
 if(!list.length)panel.append(el('p',t.empty,'empty'));
 for(const item of list){
   const card=el('article',undefined,'post');card.dataset.case=item.id;
   card.append(el('span',t[item.queue],'tag'),el('p',t[item.type==='videos'?'sampleVideo':item.type==='posts'?'samplePost':item.type==='comments'?'sampleComment':'sampleReport']));
   const label=el('label',t.reason,'field'),reason=el('textarea');reason.maxLength=1000;reason.required=true;label.append(reason);card.append(label);
   let confirmation=null;
   if(item.type==='videos'){
     const preview=el('div',undefined,'video-preview');
     preview.append(el('strong',item.provider),el('p',t.videoDemo,'muted'));
     const checkLabel=el('label',undefined,'scope-option');
     confirmation=el('input');confirmation.type='checkbox';
     checkLabel.append(confirmation,document.createTextNode(t.confirmVideo));
     preview.append(checkLabel);card.append(preview);
   }
   const actions=el('div',undefined,'actions');
   for(const outcome of item.type==='reports'?['dismiss','resolved']:['approve','reject']){
     const b=btn(t[outcome],()=>{
       if(!scopes[role].includes(item.type)||decisions.has(item.id))return;
       const text=reason.value.trim();if(!text||[...text].length>1000){status.textContent=t.invalid;reason.focus();return;}
       if(item.type==='videos'&&outcome==='approve'&&!confirmation?.checked){status.textContent=t.videoRequired;confirmation?.focus();return;}
       decisions.set(item.id,{type:item.type,outcome,reason:text,videoReviewed:item.type==='videos'&&confirmation?.checked===true});render();
       const updated=root.querySelector('[role=status]');if(updated)updated.textContent=t.saved;
     });if(outcome==='approve'||outcome==='resolved')b.className='primary';actions.append(b);
   }
   card.append(actions);panel.append(card);
 }
}
render();
