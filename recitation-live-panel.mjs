// In-app, opt-in free recitation view. Microphone and session ownership belong
// exclusively to the existing vision.html Tilawa controller.
import {HafsPageIndex,LiveMushaf} from './recitation-live-mushaf.mjs';
import {MODEL_RESOURCES} from './recitation-v251-prep.mjs';
import {mushafSwipeDirection} from './mushaf.mjs';
const INDEX_HASH='6fb95dd3f1efac75cb188a95ceb8cc41629a2e91c60d6ff6791e49dd4c7c0b65';
const MODEL=MODEL_RESOURCES.find(r=>r.path==='reference/ref-v3.json');
async function verify(bytes,hash,size){
 if(!(bytes instanceof ArrayBuffer)||bytes.byteLength!==size)throw Error('integrity');
 const value=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(value!==hash)throw Error('integrity');
 return JSON.parse(new TextDecoder().decode(bytes));
}
// Prefer already verified prepared local model data, then same-origin source;
// always recheck bytes, including any data returned by CacheStorage.
export async function loadLiveHafsIndex({baseURL=globalThis.document?.baseURI,fetcher=globalThis.fetch,cacheStorage=globalThis.caches,signal}={}){
 const base=new URL('./',baseURL);if(!['http:','https:'].includes(base.protocol))throw Error('origin');
 const read=async path=>{const r=await fetcher(new URL(path,base),{signal,credentials:'omit',redirect:'error'});if(!r.ok||r.redirected)throw Error('unavailable');return r.arrayBuffer();};
 const assertActive=()=>{if(signal?.aborted)throw new DOMException('Aborted','AbortError');};
 assertActive();
 const meta=await verify(await read('data/recitation-live-page-index.json'),INDEX_HASH,9078);assertActive();
 let reference;
 try{const saved=await cacheStorage?.match('https://tilawa.models/'+MODEL.key,{cacheName:'noor-tilawa-v251-models'});if(saved)reference=await verify(await saved.arrayBuffer(),MODEL.sha256,MODEL.bytes);}catch{}
 assertActive();
 if(!reference)reference=await verify(await read('vendor/tilawa/v251/assets/'+MODEL.path),MODEL.sha256,MODEL.bytes);
 assertActive();return new HafsPageIndex(meta,reference);
}
const copy={
 fr:['Mushaf libre · Hafs','Pagination de référence, pas une reproduction graphique du Mushaf. Les alertes sont indicatives.','Sourate, verset, mot arabe, page ou Juz','Page','Précédente','Suivante','Suivre ma récitation','Chargement du texte…','Prêt à réciter','Recherche du passage…','Écoute en direct','Récitation arrêtée','Texte indisponible. Réessaie.','Aucun résultat','Points à relire','Navigation manuelle','Réessayer','Écoute interrompue'],
 en:['Free Mushaf · Hafs','Reference pagination, not a graphical facsimile. Warnings are suggestions.','Surah, verse, Arabic word, page or Juz','Page','Previous','Next','Follow my recitation','Loading text…','Ready to recite','Finding passage…','Listening','Recitation stopped','Text unavailable. Try again.','No results','Review prompts','Manual navigation','Try again','Listening interrupted'],
 tr:['Serbest mushaf · Hafs','Referans sayfaları, mushafın tıpkıbasımı değildir. Uyarılar öneri niteliğindedir.','Sure, ayet, Arapça kelime, sayfa veya cüz','Sayfa','Önceki','Sonraki','Tilavetimi takip et','Metin yükleniyor…','Tilavete hazır','Bölüm aranıyor…','Dinleniyor','Tilavet durdu','Metin kullanılamıyor. Tekrar deneyin.','Sonuç yok','Tekrar kontrol edilecekler','Elle gezinme','Tekrar dene','Dinleme kesildi'],
 de:['Freier Mushaf · Hafs','Referenzseiten, kein Mushaf-Faksimile. Hinweise sind Empfehlungen.','Sure, Vers, arabisches Wort, Seite oder Dschuz','Seite','Zurück','Weiter','Rezitation folgen','Text wird geladen…','Bereit zur Rezitation','Abschnitt wird gesucht…','Hört zu','Rezitation gestoppt','Text nicht verfügbar. Erneut versuchen.','Keine Ergebnisse','Prüfhinweise','Manuelle Navigation','Erneut versuchen','Hören unterbrochen'],
 ar:['المصحف الحر · حفص','ترقيم الصفحات المرجعي وليس نسخة مصورة من المصحف. التنبيهات إرشادية.','سورة أو آية أو كلمة أو صفحة أو جزء','صفحة','السابق','التالي','تتبع تلاوتي','جارٍ تحميل النص…','جاهز للتلاوة','جارٍ تحديد الموضع…','استماع مباشر','توقفت التلاوة','النص غير متاح. حاول مجددًا.','لا نتائج','مواضع للمراجعة','تنقل يدوي','حاول مجددًا','توقف الاستماع']
};
export function mountLiveMushafPanel({anchor,loadIndex=loadLiveHafsIndex}={}){
 if(!anchor)throw Error('missing anchor');
 const el=(tag,id,parent)=>{const n=document.createElement(tag);if(id)n.id=id;parent?.append(n);return n;};
 const root=el('section','noor-live-mushaf');root.hidden=true;anchor.after(root);
 const title=el('h3',null,root),description=el('p',null,root);description.className='noor-live-note';
 const label=el('label',null,root);label.htmlFor='noor-live-search';const search=el('input','noor-live-search',root);search.type='search';search.maxLength=160;search.autocomplete='off';search.disabled=true;
 const results=el('div','noor-live-results',root);results.hidden=true;
 const announcement=el('p','noor-live-state',root);announcement.setAttribute('role','status');
 const retry=el('button','noor-live-retry',root);retry.type='button';retry.hidden=true;
 const nav=el('div','noor-live-nav',root);nav.dir='ltr';const previous=el('button','noor-live-prev',nav);previous.type='button';previous.textContent='→';const pageLabel=el('strong','noor-live-page-number',nav);const next=el('button','noor-live-next',nav);next.type='button';next.textContent='←';
 const page=el('div','noor-live-page',root);page.dir='rtl';page.lang='ar';
 const follow=el('button','noor-live-follow',root);follow.type='button';const issues=el('div','noor-live-issues',root);issues.setAttribute('aria-live','polite');
 let live,index,loading,active=false,status=7,rendered=0,nodes=[],animation,touch,visible=false;
 const words=()=>copy[document.documentElement.lang.split('-')[0]]||copy.fr;
 function say(i){status=i;const text=words()[i];if(announcement.textContent!==text)announcement.textContent=text;}
 function render(){if(!live)return;const w=words(),n=live.page;pageLabel.textContent=`${w[3]} ${n} / 604`;previous.disabled=n===1;next.disabled=n===604;follow.disabled=live.follow;
  if(n!==rendered){const old=rendered;rendered=n;const fragment=document.createDocumentFragment();nodes=[];let chapter=0;
   for(const verse of index.page(n)){if(verse.surah!==chapter){chapter=verse.surah;const h=el('h4',null,fragment);h.textContent=index.surahs[chapter-1].arabic;}
    for(const [i,text] of verse.words.entries()){const span=el('span',null,fragment);span.className='noor-live-word';span.textContent=text;span.dataset.location=`${verse.surah}:${verse.ayah}:${i+1}`;nodes.push({span,s:verse.surah,a:verse.ayah,w:i+1});fragment.append(' ');}
    const marker=el('small',null,fragment);marker.className='noor-live-marker';marker.textContent=`﴿${verse.ayah.toLocaleString('ar-EG')}﴾ `;}
   animation?.cancel();page.replaceChildren(fragment);
   if(old&&visible&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof page.animate==='function')animation=page.animate([{transform:`perspective(900px) rotateY(${n>old?-23:23}deg)`,opacity:.55},{transform:'perspective(900px) rotateY(0deg)',opacity:1}],{duration:190,easing:'ease-out'});
  }
  const reviewByWord=new Set(live.issues().filter(e=>['wrong_word','omitted_word'].includes(e.errorClass)).map(e=>`${e.location.surah}:${e.location.ayah}:${e.location.word}`));
  for(const node of nodes){const {span,s,a,w}=node;const p=live.position;const state=reviewByWord.has(span.dataset.location)?'review':p?.surah===s&&p.ayah===a&&p.word===w?'current':live.attempts.get(s)?.recognized.has(`${a}:${w}`)?'tracked':'unseen';if(span.dataset.state!==state)span.dataset.state=state;}
  const prompts=live.issues(),text=prompts.length?`${w[14]} : ${prompts.slice(0,12).map(e=>`${e.location.surah}:${e.location.ayah} (${e.location.word})`).join(' · ')}${prompts.length>12?' …':''}`:'';
  if(issues.textContent!==text)issues.textContent=text;
 }
 function updateSearch(){results.replaceChildren();results.hidden=!index||!search.value.trim();if(results.hidden)return;const hits=index.search(search.value);if(!hits.length){results.textContent=words()[13];return;}
  for(const r of hits){const b=el('button',null,results);b.type='button';b.textContent=`${r.label} · ${words()[3]} ${r.page}`;b.onclick=()=>{live.browse(r.page);search.value='';results.hidden=true;say(15);render();};}}
 function translate(){const w=words();title.textContent=w[0];description.textContent=w[1];label.textContent=w[2];search.placeholder='2:255, Al-Fatiha';previous.setAttribute('aria-label',w[4]);next.setAttribute('aria-label',w[5]);follow.textContent=w[6];retry.textContent=w[16];say(status);render();updateSearch();}
 function ensure(){if(index)return Promise.resolve(index);if(loading)return loading;say(7);retry.hidden=true;
  loading=Promise.resolve().then(()=>loadIndex()).then(value=>{index=value;live=new LiveMushaf(index);search.disabled=false;say(8);render();return value;}).catch(error=>{say(12);retry.hidden=false;throw error;}).finally(()=>{loading=null;});return loading;}
 function setVisible(value){visible=Boolean(value);root.hidden=!visible;if(visible)void ensure().catch(()=>{});}
 async function begin(signal){await ensure();if(signal?.aborted)return false;const selected=live.page;live.reset();live.page=selected;active=true;say(9);render();return true;}
 function accept(event){if(!active||!live)return false;if(!live.accept(event))return false;say(live.follow?(live.state==='locked'?10:9):15);render();return true;}
 function finish(interrupted=false){if(!live||!active)return;active=false;live.position=null;live.state='idle';say(interrupted?17:11);render();}
 search.oninput=updateSearch;retry.onclick=()=>void ensure().catch(()=>{});previous.disabled=next.disabled=follow.disabled=true;
 previous.onclick=()=>{if(live?.turn('previous')){say(15);render();}};next.onclick=()=>{if(live?.turn('next')){say(15);render();}};
 follow.onclick=()=>{if(!live)return;live.resumeFollow();say(active?(live.state==='locked'?10:9):8);render();};
 page.addEventListener('touchstart',e=>{touch=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null;},{passive:true});page.addEventListener('touchcancel',()=>touch=null);page.addEventListener('touchend',e=>{const t=touch;touch=null;if(!t||e.touches.length||!e.changedTouches.length)return;const dir=mushafSwipeDirection(e.changedTouches[0].clientX-t[0],e.changedTouches[0].clientY-t[1]);if(dir==='next')next.click();else if(dir==='previous')previous.click();},{passive:true});
 new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});translate();
 return {setVisible,begin,accept,finish};
}
