import {LABELS,LIVE,SOURCES,localized,safeSourceUrl,localDay,newsForDay,dailyForDay,hadithForDay,knowledgeForDay,CULTURE} from './discover-content.mjs';
import {readCatalogue,refreshCatalogue} from './discover-news.mjs';
import {makeDiscoverArt,newsArtKey} from './discover-art.mjs';
import {makeNewsVisual} from './discover-photos.mjs';
import {mountLivePlayer,LIVE_LABELS} from './discover-live.mjs';
const home=document.getElementById('home'),anchor=home?.querySelector('.prayer-home');
if(anchor){
 const root=document.createElement('section');root.id='deen-discover';root.className='deen-discover';root.setAttribute('aria-labelledby','deen-discover-heading');
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
 const heading=el('h2','', '');heading.id='deen-discover-heading';
 const rail=el('div','discover-rail'),nav=el('div','discover-nav'),news=el('details','discover-news'),summary=el('summary'),body=el('div','discover-news-body');
 const refresh=el('button','outline discover-refresh'),feedInfo=el('p','discover-note');refresh.type='button';feedInfo.setAttribute('role','status');
 news.append(summary,refresh,feedInfo,body);root.append(heading,rail,nav,news);
 const reader=el('dialog','discover-reader');reader.setAttribute('aria-labelledby','discover-reader-title');root.append(reader);const livePlayer=mountLivePlayer(root,home);let returnFocus=null,readingId=null;
 reader.addEventListener('close',()=>{readingId=null;reader.replaceChildren();if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});else summary.focus({preventScroll:true});returnFocus=null});
 // Keep the existing prayer and event sections intact, insert before quick access.
 const quick=home.querySelector('h2.section-title');if(quick)quick.before(root);else anchor.after(root);
 let lastKey='',active=0,auto=false,rotation=null;let inView=false;let scope='all',query='';
 let storage;try{storage=localStorage}catch{}let catalogue=readCatalogue(storage),feedStatus='initial',pending=false,lastAttempt=-Infinity;
 function status(){const lang=document.documentElement.lang.split('-')[0],w=k=>localized(LABELS[k],lang);refresh.disabled=pending;refresh.textContent=w(pending?'refreshing':'refresh');const date=catalogue.updated<=localDay()?w('feedDate')+' '+catalogue.updated:'';feedInfo.textContent=[date,feedStatus==='fallback'?w('feedOffline'):''].filter(Boolean).join(' · ')}
 async function update(force=false){if(pending||document.hidden||(!force&&(home.hidden||Date.now()-lastAttempt<6*60*60*1000)))return;pending=true;lastAttempt=Date.now();status();try{const result=await refreshCatalogue({storage,current:catalogue});feedStatus=result.status;if(result.catalogue!==catalogue){catalogue=result.catalogue;render()}}finally{pending=false;status()}}
 refresh.onclick=()=>void update(true);
 if(typeof IntersectionObserver==='function')new IntersectionObserver(entries=>{inView=entries[0]?.isIntersecting===true},{threshold:.35}).observe(rail);
 function render(){
  const lang=document.documentElement.lang.split('-')[0],day=localDay(),key=lang+':'+day+':'+catalogue.revision;if(key===lastKey)return;lastKey=key;
  const w=k=>localized(LABELS[k],lang),text=v=>localized(v,lang),date=d=>new Intl.DateTimeFormat(lang||'fr',{calendar:'gregory',timeZone:'UTC',dateStyle:'medium'}).format(new Date(d+'T12:00Z'));
  if(rotation!==null){clearInterval(rotation);rotation=null}active=0;
  root.dir=lang==='ar'?'rtl':'ltr';heading.textContent=w('heading');summary.textContent=w('more');status();rail.replaceChildren();nav.replaceChildren();body.replaceChildren();
  const link=(entry,label)=>{const a=el('a','discover-link',label);const url=safeSourceUrl(entry.source,entry.url);if(url){a.href=url;a.target='_blank';a.rel='noopener noreferrer'}return a};
  const card=(kind,title,desc,art=kind)=>{const a=el('article','discover-card');a.dataset.kind=kind;a.append(makeDiscoverArt(document,art),el('small','discover-kicker',kind==='live'?w('live'):w(kind)),el('h3','',title));if(desc)a.append(el('p','',desc));rail.append(a);return a};
  for(const entry of LIVE){const c=card('live',text(entry.title),text(entry.channel),entry.id);const watch=el('button','outline discover-watch',localized(LIVE_LABELS.watch,lang));watch.type='button';watch.onclick=()=>livePlayer.show(entry.id,watch);c.append(el('small','',SOURCES[entry.source].name),watch,link(entry,w('watch')),el('small','discover-note',w('external')))}
  const daily=dailyForDay(day),d=card('daily',daily.ref,text(daily.summary));d.append(el('small','discover-note',w('reflection')),link(daily,w('open')));
  const hadith=hadithForDay(day),h=card('hadith',hadith.ref,text(hadith.summary));h.append(el('small','',w('authentic')),el('small','discover-note',w('hadithSummary')),link(hadith,w('open')));
  const fact=knowledgeForDay(day),k=card('knowledge',text(fact.title),text(fact.summary));k.append(el('small','',SOURCES[fact.source].name),link(fact,w('open')));
  if(day<=CULTURE.date){const culture=card('culture',text(CULTURE.title),text(CULTURE.summary));culture.append(el('small','',date(CULTURE.date)+' · '+SOURCES[CULTURE.source].name),link(CULTURE,w('open')))}
  const items=newsForDay(day,catalogue.items),recent=items.filter(x=>!x.archived);
  const period=value=>/^\d{4}-Q[1-4]$/.test(value)?new Intl.DateTimeFormat(lang||'fr',{calendar:'gregory',timeZone:'UTC',month:'short',year:'numeric'}).formatRange(new Date(Date.UTC(Number(value.slice(0,4)),(Number(value.slice(-1))-1)*3,1)),new Date(Date.UTC(Number(value.slice(0,4)),Number(value.slice(-1))*3-1,1))):date(value);
  const featured=recent[0];
  function readArticle(entry,trigger){
   if(!reader.open){returnFocus=trigger;readingId=entry.id}
   reader.dir=root.dir;reader.replaceChildren();const close=el('button','outline discover-reader-close',w('closeArticle'));close.type='button';close.onclick=()=>reader.close();const title=el('h2','',text(entry.title));title.id='discover-reader-title';
   reader.append(close,makeNewsVisual(document,entry,lang),title,el('small','',w('dated')+' '+date(entry.published)+' · '+SOURCES[entry.source].name));
   if(entry.archived)reader.append(el('p','note',w('archive')));
   reader.append(el('small','discover-provenance',w('period')+' : '+period(entry.eventPeriod)),el('small','discover-provenance',w('reviewed')+' '+date(entry.checked)),el('h3','',w('editorialSummary')));
   for(const paragraph of text(entry.summary).split(/\n+/).filter(Boolean))reader.append(el('p','discover-reader-text',paragraph));
   reader.append(link(entry,w('open')));if(!reader.open)reader.showModal();close.focus({preventScroll:true});reader.scrollTop=0;
  }
  const readButton=entry=>{const b=el('button','outline discover-read',w('readArticle'));b.type='button';b.onclick=()=>readArticle(entry,b);return b};
  const c=card('news',featured?text(featured.title):w('news'),featured?text(featured.summary):w('empty'),featured?newsArtKey(featured.id):'news');if(featured){c.dataset.featured='true';c.firstChild.replaceWith(makeNewsVisual(document,featured,lang));rail.prepend(c)}
  if(featured)c.append(el('small','discover-featured',w('featured')),el('small','',w('dated')+' '+date(featured.published)+' · '+SOURCES[featured.source].name),readButton(featured));
  const more=el('button','outline',w('more'));more.type='button';more.onclick=()=>{news.open=true;news.scrollIntoView({block:'nearest'})};c.append(more);
  const ev=card('events',w('events'),'');const eventBtn=el('button','outline',w('events'));eventBtn.type='button';eventBtn.onclick=()=>document.querySelector('[data-tab="events"]')?.click();ev.append(eventBtn);
  const filters=el('div','discover-filters'),searchLabel=el('label','',w('searchNews')),search=el('input'),filterLabel=el('label','',w('filterNews')),filter=el('select');search.type='search';search.id='deen-news-search';search.maxLength=120;search.value=query;searchLabel.htmlFor=search.id;filter.id='deen-news-filter';filterLabel.htmlFor=filter.id;for(const [value,key] of [['all','allNews'],['recent','recentNews'],['archive','archivedNews']]){const option=el('option','',w(key));option.value=value;filter.append(option)}filter.value=scope;searchLabel.append(search);filterLabel.append(filter);filters.append(searchLabel,filterLabel);body.append(filters);
  const empty=el('p','note');empty.setAttribute('aria-live','polite');body.append(empty);const articleRows=[];
  for(const entry of items){const a=el('article','discover-article');a.dataset.articleId=entry.id;if(entry.id===featured?.id)a.dataset.featured='true';a.append(makeNewsVisual(document,entry,lang));const copy=el('div','discover-article-copy');if(entry.id===featured?.id)copy.append(el('small','discover-featured',w('featured')));copy.append(el('h3','',text(entry.title)),el('small','',w('dated')+' '+date(entry.published)+' · '+SOURCES[entry.source].name));if(entry.archived)copy.append(el('p','note',w('archive')));copy.append(el('small','discover-provenance',w('period')+' : '+period(entry.eventPeriod)),el('small','discover-provenance',w('reviewed')+' '+date(entry.checked)),el('p','discover-teaser',text(entry.summary)),readButton(entry));a.append(copy);body.append(a);articleRows.push({entry,node:a})}
  const normalize=value=>value.toLocaleLowerCase(lang||'fr').normalize('NFKD').replace(/\p{M}/gu,'').trim();
  function applyFilters(){let shown=0;const needle=normalize(query);for(const {entry,node} of articleRows){const matchesScope=scope==='all'||(scope==='archive'?entry.archived:!entry.archived);const haystack=normalize(text(entry.title)+' '+text(entry.summary)+' '+SOURCES[entry.source].name);node.hidden=!(matchesScope&&(!needle||haystack.includes(needle)));if(!node.hidden)shown++}empty.textContent=shown?'':(!recent.length&&scope!=='archive'&&!query?w('empty'):w('noMatches'));empty.hidden=!!shown;}
  search.oninput=()=>{query=search.value;applyFilters()};filter.onchange=()=>{scope=filter.value;applyFilters()};applyFilters();
  if(reader.open){const updated=items.find(x=>x.id===readingId);if(updated)readArticle(updated,null);else reader.close()}
  const source=el('p','discover-note',w('sources')+' · ');const diyanet=link({source:'diyanet',url:'https://www.diyanet.gov.tr/haberler'},'Diyanet');source.append(diyanet);body.append(source);
  active=Math.min(active,rail.children.length-1);
  const prev=el('button','outline',w('previous')),next=el('button','outline',w('next'));prev.type=next.type='button';
  const position=el('span','discover-position');position.setAttribute('aria-live','polite');
  function controls(){prev.disabled=active===0;next.disabled=active===rail.children.length-1;position.textContent=(active+1)+' / '+rail.children.length}
  function move(delta){active=Math.max(0,Math.min(rail.children.length-1,active+delta));rail.children[active].scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest',inline:'start'});controls()}
  prev.onclick=()=>move(-1);next.onclick=()=>move(1);nav.append(prev,position,next);controls();
  const toggle=el('button','outline discover-auto',w(auto?'autoplayOff':'autoplayOn'));toggle.type='button';toggle.setAttribute('aria-pressed',String(auto));toggle.onclick=()=>{auto=!auto;toggle.setAttribute('aria-pressed',String(auto));toggle.textContent=w(auto?'autoplayOff':'autoplayOn')};nav.append(toggle);
  rotation=setInterval(()=>{if(!auto||!inView||document.hidden||home.hidden||news.open||reader.open||root.querySelector('.discover-live-dialog[open]')||root.matches(':hover')||root.contains(document.activeElement)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;move(active===rail.children.length-1?-active:1)},9000);
  rail.onscroll=()=>{const rect=rail.getBoundingClientRect(),edge=lang==='ar'?rect.right:rect.left;let best=Infinity,index=0;[...rail.children].forEach((child,i)=>{const box=child.getBoundingClientRect(),dist=Math.abs((lang==='ar'?box.right:box.left)-edge);if(dist<best){best=dist;index=i}});active=index;controls()};
 }
 render();new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});window.addEventListener('deen-local-day-changed',render);document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();void update()}});window.addEventListener('online',()=>{if(!document.hidden&&!home.hidden)void update(true)});new MutationObserver(()=>{if(!home.hidden&&!document.hidden){render();void update()}}).observe(home,{attributes:true,attributeFilter:['hidden']});setInterval(()=>{if(!document.hidden&&!home.hidden){render();void update()}},60000);void update();
}
