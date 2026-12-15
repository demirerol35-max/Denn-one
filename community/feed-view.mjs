import {COMMUNITY_PILOT_ENABLED,createCommunityFeedClient} from './feed-client.mjs';
import {COMMUNITY_RULES_VERSION} from './contract.mjs';
// No request, DOM change or preview data in ordinary builds.
const COPY={
 fr:['Actualiser le fil','Publications des membres','Connecte-toi au compte pour accéder au pilote.','Accès réservé aux membres autorisés ayant accepté les règles.','Aucune publication approuvée.','Impossible de charger le fil. Réessaie.','Voir plus','J’aime','Commentaires','Aucun commentaire approuvé.','Vidéo externe : lecture non encore activée.','Rappels','Questions','Entraide','Demandes de duas','Chargement…'],
 en:['Refresh feed','Member posts','Sign in to access the pilot.','Access is limited to authorized members who accepted the rules.','No approved posts.','Could not load the feed. Try again.','Load more','Like','Comments','No approved comments.','External video: playback not enabled yet.','Reminders','Questions','Mutual aid','Dua requests','Loading…'],
 tr:['Akışı yenile','Üye gönderileri','Pilot için hesabına giriş yap.','Yalnızca kuralları kabul eden yetkili üyeler erişebilir.','Onaylı gönderi yok.','Akış yüklenemedi. Tekrar dene.','Daha fazla','Beğen','Yorumlar','Onaylı yorum yok.','Harici video: oynatma henüz etkin değil.','Hatırlatmalar','Sorular','Yardımlaşma','Dua istekleri','Yükleniyor…'],
 de:['Feed aktualisieren','Beiträge der Mitglieder','Für den Pilotversuch anmelden.','Zugang nur für berechtigte Mitglieder mit akzeptierten Regeln.','Keine freigegebenen Beiträge.','Feed konnte nicht geladen werden. Erneut versuchen.','Mehr laden','Gefällt mir','Kommentare','Keine freigegebenen Kommentare.','Externes Video: Wiedergabe noch nicht aktiviert.','Erinnerungen','Fragen','Gegenseitige Hilfe','Bittgebete','Wird geladen…'],
 ar:['تحديث المنشورات','منشورات الأعضاء','سجّل الدخول للوصول إلى النسخة التجريبية.','الوصول للأعضاء المصرح لهم الذين قبلوا القواعد فقط.','لا توجد منشورات معتمدة.','تعذر تحميل المنشورات. حاول مجدداً.','المزيد','إعجاب','التعليقات','لا توجد تعليقات معتمدة.','فيديو خارجي: التشغيل غير مفعّل بعد.','تذكير','أسئلة','تعاون','طلبات الدعاء','جارٍ التحميل…']
};
const categories=['reminder','question','mutual-aid','dua-request'];
export function mountCommunityFeed({doc=globalThis.document,rpc,sessionKey,enabled=COMMUNITY_PILOT_ENABLED}={}){
 if(enabled!==true||!doc||typeof rpc!=='function'||typeof sessionKey!=='function')return null;
 const section=doc.getElementById('community'),pilot=doc.getElementById('deen-community-pilot');
 if(!section||!pilot||doc.getElementById('deen-community-feed'))return null;
 const win=doc.defaultView;
 const api=createCommunityFeedClient({enabled:true,rpc,sessionKey,online:()=>win.navigator.onLine!==false});
 const make=(tag,value,cls)=>{const n=doc.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n;};
 const root=make('div',undefined,'card');root.id='deen-community-feed';
 const heading=make('h3'),status=make('p'),list=make('div'),refresh=make('button'),more=make('button');
 status.setAttribute('role','status');refresh.type=more.type='button';refresh.className=more.className='outline';
 root.append(heading,refresh,status,list,more);section.append(root);pilot.hidden=true;
 let rows=[],next=null,controller=null,canWrite=false,busy=false,message=null,comments=new Map();
 const lang=()=>doc.documentElement.lang.split('-')[0];
 const t=i=>(COPY[lang()]||COPY.fr)[i];
 function clear(){controller?.abort();controller=null;rows=[];next=null;canWrite=false;busy=false;comments.clear();message=null;render();}
 function button(label,action){const b=make('button',label,'outline');b.type='button';b.onclick=action;return b;}
 function render(){
  heading.textContent=t(1);refresh.textContent=t(0);refresh.disabled=busy;status.textContent=message===null?'':t(message);more.textContent=t(6);more.hidden=!next;more.disabled=busy;
  list.replaceChildren();
  for(const post of rows){
   const card=make('article',undefined,'card');const title=make('strong',post.pseudonym);
   const meta=make('p',t(11+categories.indexOf(post.category))+' · '+new Intl.DateTimeFormat(lang(),{dateStyle:'medium',timeStyle:'short'}).format(new Date(post.createdAt)),'note');
   const body=make('p',post.body);body.style.whiteSpace='pre-wrap';body.style.overflowWrap='anywhere';body.dir='auto';
   card.append(title,meta,body);
   if(post.videoProvider)card.append(make('p',t(10),'note'));
   const like=button(t(7)+' · '+post.likeCount,()=>void likePost(post));
   like.disabled=busy||!canWrite;like.setAttribute('aria-pressed',String(post.liked));
   const comment=button(t(8)+' · '+post.commentCount,()=>void showComments(post.id));
   comment.disabled=busy;card.append(like,comment);
   const page=comments.get(post.id);
   if(page){
    if(!page.items.length)card.append(make('p',t(9),'note'));
    for(const entry of page.items){const p=make('p',entry.pseudonym+' : '+entry.body);p.dir='auto';p.style.whiteSpace='pre-wrap';p.style.overflowWrap='anywhere';card.append(p);}
    if(page.next){const b=button(t(6),()=>void showComments(post.id,page.next));b.disabled=busy;card.append(b);}
   }
   list.append(card);
  }
 }
 function begin(){if(busy||section.hidden||!sessionKey())return null;busy=true;message=15;controller=new AbortController();render();return controller;}
 const active=c=>controller===c&&!c.signal.aborted&&!section.hidden;
 function done(c){if(active(c)){controller=null;busy=false;render();}}
 async function load(append=false){
  if(busy||section.hidden)return;
  if(!sessionKey()){clear();message=2;render();return;}
  if(!append){rows=[];next=null;comments.clear();canWrite=false;}
  const c=begin();if(!c)return;
  try{
   const cap=await api.capabilities(c.signal);if(!active(c))return;
   if(!cap.ok){rows=[];next=null;comments.clear();canWrite=false;message=cap.code==='sign-in'?2:cap.code==='access-denied'?3:5;return;}
   if(!cap.value.eligible||cap.value.rulesVersion!==COMMUNITY_RULES_VERSION){rows=[];next=null;comments.clear();message=3;return;}
   canWrite=cap.value.canWrite;
   const page=await api.feed({cursor:append?next:null,signal:c.signal});if(!active(c))return;
   if(!page.ok){rows=[];next=null;comments.clear();message=page.code==='access-denied'?3:5;return;}
   const prior=new Set(rows.map(r=>r.id));rows.push(...page.value.items.filter(r=>!prior.has(r.id)));next=page.value.next;message=rows.length?null:4;
  }finally{done(c);}
 }
 async function likePost(post){
  if(!canWrite)return;const c=begin();if(!c)return;
  try{const result=await api.setLike({id:post.id,desired:!post.liked,signal:c.signal});if(!active(c))return;
   // Refresh authoritative counts after an idempotent reaction; never guess them.
   if(!result.ok){rows=[];next=null;comments.clear();message=result.code==='access-denied'?3:5;return;}
  }finally{done(c);}
  if(!section.hidden&&sessionKey())await load(false);
 }
 async function showComments(id,cursor=null){
  const c=begin();if(!c)return;
  try{const page=await api.comments({id,cursor,signal:c.signal});if(!active(c))return;
   if(!page.ok){rows=[];next=null;comments.clear();message=page.code==='access-denied'?3:5;return;}
   const prior=cursor?comments.get(id)?.items||[]:[];const seen=new Set(prior.map(x=>x.id));
   comments.set(id,{items:[...prior,...page.value.items.filter(x=>!seen.has(x.id))],next:page.value.next});message=null;
  }finally{done(c);}
 }
 refresh.onclick=()=>void load();more.onclick=()=>void load(true);
 win.addEventListener('deen-auth-state',clear);win.addEventListener('offline',clear);
 win.addEventListener('pagehide',clear);
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)clear();});
 new win.MutationObserver(()=>{if(section.hidden)clear();}).observe(section,{attributes:true,attributeFilter:['hidden']});
 new win.MutationObserver(render).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 render();return {clear};
}
