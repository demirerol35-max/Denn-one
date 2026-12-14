import {createVideoResolutionController} from './video-resolution-controller.mjs';
import {videoPlaybackPlan,videoConsentKey,PLAYER_NAMES} from './video-player.mjs';
import {videoAttachment} from './video-link.mjs';
import {copyFor,createPreviewState,examples,languages} from './preview-copy.mjs';
import {COMMUNITY_CATEGORIES,COMMUNITY_LIMITS,validatePostDraft,validateCommentDraft,validateReportDraft,COMMUNITY_REPORT_REASONS} from './contract.mjs';
const root=document.querySelector('#community-preview');
const state=createPreviewState(navigator.language?.split('-')[0]);
let view='feed';
let selected=null;
const openAction=(action,post)=>{selected=post;go(action);};
let draftText='',draftCategory='reminder',draftVideo='';
const providerNames=Object.freeze({youtube:'YouTube',tiktok:'TikTok',facebook:'Facebook',instagram:'Instagram'});
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,action,{pressed,primary=false,disabled=false}={})=>{
 const b=el('button',text,primary?'primary':undefined);b.type='button';b.disabled=disabled;
 if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));
 b.addEventListener('click',action);return b;
};
const go=(next)=>{view=next;render();root.querySelector('h2')?.focus();};
const heading=(text)=>{const h=el('h2',text);h.tabIndex=-1;return h;};
function demoVideoCard(post,t){
 // Fictional fixture only: never substitute these fields for trusted server data.
 const record={id:post.id,revision:1,status:'approved',videoReviewedRevision:1,visible:true,videoUrl:post.videoUrl};
 const initial=videoPlaybackPlan(record,{enabled:true,online:true});
 if(initial.state!=='consent-required')return el('div',t.videoUnavailable,'video-preview');
 const box=el('section',undefined,'video-preview video-card');
 box.dataset.videoDemo=initial.provider;
 let consent=null;
 function paint(){
   box.replaceChildren();
   const plan=videoPlaybackPlan(record,{enabled:true,online:true,consentKey:consent});
   box.append(el('strong',PLAYER_NAMES[initial.provider]+' · '+t.videoDemo));
   if(plan.state==='consent-required'){
     box.append(el('p',t.videoConsent,'muted'),button(t.videoLoad,()=>{consent=videoConsentKey(record);paint();box.querySelector('button')?.focus();},{primary:true}));
   }else{
     // No iframe or network in this demonstration, even after consent.
     const stage=el('div',plan.state==='player'?t.videoSimulated:t.videoMetaPending,'video-stage');
     stage.dataset.playerState=plan.state;stage.setAttribute('role','status');
     box.append(stage,button(t.videoClose,()=>{consent=null;paint();box.querySelector('button')?.focus();}));
   }
 }
 paint();
 return box;
}

let activeResolution=null;
function render(){
 activeResolution?.cancel();activeResolution=null;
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
 for(const [key,name] of [['feed','feed'],['write','newPost'],['mine','mine'],['rules','rules'],['blocked','blocked']])nav.append(button(t[name],()=>go(key),{pressed:view===key}));
 root.append(header,notice,nav);
 const panel=el('section',undefined,'panel');root.append(panel);
 if(view==='feed'){
   panel.append(heading(t.feed));
   const filters=el('div',undefined,'filters');
   for(const category of ['all',...COMMUNITY_CATEGORIES])filters.append(button(t[category],()=>{
     state.filter=category;render();root.querySelector('.filters button[aria-pressed="true"]')?.focus();
   },{pressed:state.filter===category}));
   panel.append(filters);
   const posts=examples.filter(p=>!state.blocked.has(p.author)&&(state.filter==='all'||p.category===state.filter));
   if(!posts.length)panel.append(el('p',t.empty,'empty'));
   for(const post of posts){
     const card=el('article',undefined,'post');card.dataset.demo='true';
     const meta=el('div',undefined,'meta');const avatar=el('span','N','avatar');avatar.setAttribute('aria-hidden','true');
     meta.append(avatar,el('strong',t[post.author]),el('span',t[post.category],'tag'));card.append(meta,el('p',t[post.bodyKey]));
     if(post.videoUrl)card.append(demoVideoCard(post,t));
     const actions=el('div',undefined,'actions');const liked=state.likes.has(post.id);
     actions.append(button(t.like+' · '+(liked?'1':'0'),()=>{liked?state.likes.delete(post.id):state.likes.add(post.id);render();root.querySelector('[data-post="'+post.id+'"]')?.focus();},{pressed:liked}));
     actions.firstChild.dataset.post=post.id;
     for(const key of ['comments','report','block'])actions.append(button(t[key],()=>openAction(key,post)));
     card.append(actions);panel.append(card);
   }
 }else if(view==='blocked'){
   panel.append(heading(t.blocked),el('p',t.localOnly,'muted'));
   if(!state.blocked.size)panel.append(el('p',t.noBlocked,'empty'));
   for(const author of state.blocked){
     const card=el('article',undefined,'post');
     card.append(el('strong',t[author]),el('div',undefined,'actions'));
     card.lastChild.append(button(t.unblock,()=>{state.blocked.delete(author);render();panel.querySelector('h2')?.focus();}));
     panel.append(card);
   }
 }else if(['comments','report','block'].includes(view)){
   const post=selected;
   panel.append(heading(t[view]));
   if(!post||state.blocked.has(post.author)){panel.append(button(t.back,()=>go('feed')));return;}
   const excerpt=el('article',undefined,'post');excerpt.append(el('strong',t[post.author]),el('p',t[post.bodyKey]));panel.append(excerpt);
   if(view==='comments')panel.append(el('p',t.noComments,'muted'));
   if(!state.accepted){panel.append(el('p',t.rulesBody),button(t.rules,()=>go('rules'),{primary:true}),button(t.back,()=>go('feed')));return;}
   if(view==='block'){
     panel.append(el('p',t.blockExplanation),button(t.confirmBlock,()=>{state.blocked.add(post.author);go('blocked');},{primary:true}),button(t.cancel,()=>go('feed')));
     return;
   }
   if(view==='report'&&state.reports.has(post.id)){
     panel.append(el('p',t.alreadyReported),button(t.back,()=>go('feed')));return;
   }
   const form=el('form');let reason;
   if(view==='report'){
     const label=el('label',t.reason,'field');reason=el('select');reason.name='reason';
     for(const code of COMMUNITY_REPORT_REASONS){const o=el('option',t[code]);o.value=code;reason.append(o);}
     label.append(reason);form.append(label);
   }
   const label=el('label',view==='report'?t.details:t.writeComment,'field');
   const body=el('textarea');body.name='body';body.maxLength=COMMUNITY_LIMITS.comment*2;body.required=view==='comments';label.append(body);
   const counter=el('p','0 / '+COMMUNITY_LIMITS.comment+' '+t.count,'muted count');
   const status=el('p','','status error');status.setAttribute('role','status');
   body.addEventListener('input',()=>{counter.textContent=[...body.value].length+' / '+COMMUNITY_LIMITS.comment+' '+t.count;status.textContent='';});
   const submit=el('button',view==='report'?t.sendReport:t.submit,'primary');submit.type='submit';
   form.append(label,counter,status,submit,button(t.cancel,()=>go('feed')));
   form.addEventListener('submit',event=>{
     event.preventDefault();
     const checked=view==='report'?validateReportDraft({reason:reason.value,details:body.value}):validateCommentDraft({body:body.value});
     if(!checked.ok){status.textContent=t.invalid;return;}
     if(view==='report'){
       state.reports.add(post.id);form.replaceChildren(el('p',t.reported),button(t.back,()=>go('feed')));
       form.querySelector('button')?.focus();
     }else{
       state.comments.unshift({postId:post.id,body:checked.value.body});go('mine');
     }
   });
   panel.append(form,el('p',t.localOnly,'muted'));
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
   const videoLabel=el('label',t.videoLink,'field'),video=el('input');video.type='text';video.inputMode='url';video.name='videoUrl';video.dir='ltr';video.maxLength=2048;video.autocomplete='off';video.spellcheck=false;video.value=draftVideo;videoLabel.append(video);
   const videoHint=el('p',t.videoHelp,'muted');
   const videoPreview=el('div',undefined,'video-preview');videoPreview.setAttribute('role','status');videoPreview.setAttribute('aria-label',t.videoLink);
   // Only two exact fictional fixtures can resolve in this disconnected preview.
   const demoLinks=new Map([
     ['https://vm.tiktok.com/NoorDemo/','https://www.tiktok.com/@demo/video/123456789'],
     ['https://fb.watch/NoorDemo/','https://www.facebook.com/reel/123456789']
   ]);
   const controller=createVideoResolutionController({
     resolve:async(url,{signal})=>{
       await new Promise(resolve=>setTimeout(resolve,300));
       if(signal.aborted)return null;
       const resolved=demoLinks.get(url);
       return resolved?{ok:true,value:{url:resolved}}:{ok:false,code:'video-resolution-failed'};
     },
     onChange:next=>{
       videoPreview.replaceChildren();
       video.setAttribute('aria-invalid',String(['invalid','unavailable','rate-limited','consent-required'].includes(next.phase)));
       if(next.phase==='empty')return;
       if(next.phase==='consent-required'){
         videoPreview.append(el('p',t.videoShort,'error'),el('p',t.resolveConsent,'muted'),button(t.resolveStart,()=>controller.start(true),{primary:true}));
       }else if(next.phase==='loading'){
         videoPreview.append(el('p',t.resolveLoading),button(t.resolveCancel,()=>controller.cancel()));
       }else if(next.phase==='ready'){
         if(next.resolved){video.value=next.value.url;draftVideo=video.value;}
         videoPreview.append(el('strong',t.videoRecognized+' : '+providerNames[next.value.provider]),el('p',next.value.url,'video-url'),el('p',next.resolved?t.resolveDemo:t.videoUnavailable,'muted'));
         videoPreview.append(button(t.videoRemove,()=>{video.value='';draftVideo='';controller.setInput('');video.focus();}));
       }else{
         videoPreview.append(el('p',next.phase==='rate-limited'?t.resolveRate:next.phase==='unavailable'?t.resolveFailed:t.videoInvalid,'error'));
         if(next.phase!=='invalid')videoPreview.append(button(t.resolveRetry,()=>controller.retry()));
       }
     }
   });
   activeResolution=controller;
   const updateVideo=()=>controller.setInput(video.value);
   video.addEventListener('input',()=>{draftVideo=video.value;updateVideo();});
   updateVideo();
   const counter=el('p',[...body.value].length+' / '+COMMUNITY_LIMITS.post+' '+t.count,'muted count');
   const status=el('p','','status error');status.setAttribute('role','status');
   body.addEventListener('input',()=>{draftText=body.value;counter.textContent=[...body.value].length+' / '+COMMUNITY_LIMITS.post+' '+t.count;status.textContent='';});
   const submit=el('button',t.submit,'primary');submit.type='submit';
   form.append(catLabel,bodyLabel,counter,videoLabel,videoHint,videoPreview,status,submit,button(t.cancel,()=>go('feed')));
   form.addEventListener('submit',event=>{
     event.preventDefault();const checked=validatePostDraft({category:cat.value,body:body.value});
     if(!checked.ok){status.textContent=t.invalid;return;}
     const attachment=videoAttachment(video.value.trim());
     if(!attachment.ok){updateVideo();video.focus();return;}
     state.drafts.unshift({...checked.value,video:attachment.value});draftText='';draftCategory='reminder';draftVideo='';go('mine');
   });
   panel.append(form,el('p',t.localOnly,'muted'));
 }else{
   panel.append(heading(t.mine),el('p',t.localOnly,'muted'));
   if(!state.drafts.length&&!state.comments.length)panel.append(el('p',t.empty,'empty'));
   for(const draft of state.drafts){const card=el('article',undefined,'post');card.append(el('span',t[draft.category],'tag'),el('p',draft.body),el('p',t.pending,'muted'));if(draft.video){const preview=el('div',undefined,'video-preview');preview.append(el('strong',providerNames[draft.video.provider]),el('p',draft.video.url,'video-url'),el('p',t.videoPending,'muted'));card.append(preview);}panel.append(card);}
   if(state.comments.length){panel.append(el('h3',t.pendingComments));for(const comment of state.comments){const card=el('article',undefined,'post');card.append(el('p',comment.body),el('p',t.pending,'muted'));panel.append(card);}}
 }
}
render();
