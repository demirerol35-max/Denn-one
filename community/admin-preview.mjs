import {adminLanguages,adminCopy} from './admin-preview-copy.mjs';
const root=document.querySelector('#admin-preview');
const scopes=['posts','comments','reports','discipline'];
const team=[{name:'mod1',scopes:['posts']},{name:'mod2',scopes:['comments','reports','discipline']}];
const log=[];
let lang=adminLanguages.includes(navigator.language?.split('-')[0])?navigator.language.split('-')[0]:'fr';
let founder='founderA',tab='team',sanction=null,appeal=null;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const btn=(text,action,primary=false)=>{const b=el('button',text,primary?'primary':undefined);b.type='button';b.addEventListener('click',action);return b;};
function select(label,values,current,change){
 const wrap=el('label',label,'field'),s=el('select');s.setAttribute('aria-label',label);
 for(const [key,name] of values){const o=el('option',name);o.value=key;s.append(o);}s.value=current;s.addEventListener('change',()=>change(s.value));wrap.append(s);return wrap;
}
function reasonField(t,card){
 const label=el('label',t.reason,'field'),reason=el('textarea');reason.maxLength=1000;reason.required=true;label.append(reason);card.append(label);return reason;
}
function render(message){
 const t=adminCopy(lang);document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';document.title='Noor Al-Imene — '+t.title;
 root.replaceChildren();
 const header=el('header',undefined,'header');header.append(el('p','Noor Al-Imene','eyebrow'),el('h1',t.title));
 const names={fr:'Français',en:'English',tr:'Türkçe',de:'Deutsch',ar:'العربية'};
 header.append(select(t.language,adminLanguages.map(l=>[l,names[l]]),lang,v=>{lang=v;render();}));
 root.append(header,el('p',t.notice,'notice'),select(t.founder,['founderA','founderB'].map(k=>[k,t[k]]),founder,v=>{founder=v;render();}));
 const nav=el('nav',undefined,'nav');
 for(const k of ['team','sanctions','appeals','history']){const b=btn(t[k],()=>{tab=k;render();});b.setAttribute('aria-pressed',String(tab===k));nav.append(b);}
 root.append(nav);
 const panel=el('section',undefined,'panel'),status=el('p',message?t[message]:'','status');status.setAttribute('role','status');panel.append(el('h2',t[tab]),status);root.append(panel);
 if(tab==='team'){
   for(const member of team){
     const card=el('article',undefined,'post');card.dataset.member=member.name;card.append(el('h3',t[member.name]));
     const inputs=new Map();
     for(const scope of scopes){const label=el('label',undefined,'scope-option'),input=el('input');input.type='checkbox';input.checked=member.scopes.includes(scope);label.append(input,document.createTextNode(t[scope]));card.append(label);inputs.set(scope,input);}
     const reason=reasonField(t,card);
     card.append(btn(t.save,()=>{
       const next=scopes.filter(k=>inputs.get(k).checked),why=reason.value.trim();
       if(next.includes('discipline')&&!next.includes('reports')){status.textContent=t.dependency;return;}
       if(!why){status.textContent=t.invalid;reason.focus();return;}
       member.scopes=next;log.push({type:member.name,founder,reason:why,scopes:[...next]});render('saved');
     },true));panel.append(card);
   }
 }else if(tab==='history'){
   if(!log.length)panel.append(el('p',t.empty,'empty'));
   for(const item of log){const card=el('article',undefined,'post');card.append(el('strong',t[item.type]),el('p',t[item.founder]),el('p',item.reason));if(item.scopes)card.append(el('p',item.scopes.map(k=>t[k]).join(' · ')));if(item.outcome)card.append(el('p',t[item.outcome]));panel.append(card);}
 }else{
   const isAppeal=tab==='appeals';
   if(isAppeal?appeal:sanction){panel.append(el('p',t.empty,'empty'));return;}
   const card=el('article',undefined,'post');card.append(el('h3',t[isAppeal?'appealExample':'sanctionExample']));panel.append(card);
   if(isAppeal&&founder==='founderA'){card.append(el('p',t.independent));return;}
   const reason=reasonField(t,card),actions=el('div',undefined,'actions');
   for(const outcome of isAppeal?['uphold','overturn']:['approve','reject'])actions.append(btn(t[outcome],()=>{
     const why=reason.value.trim();if(!why){status.textContent=t.invalid;reason.focus();return;}
     if(isAppeal){if(founder==='founderA'||appeal)return;appeal=outcome;}else{if(sanction)return;sanction=outcome;}
     log.push({type:tab,founder,outcome,reason:why});render('decisionSaved');
   },true));card.append(actions);
 }
}
render();
