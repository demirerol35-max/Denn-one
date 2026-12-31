// The open book of the immersive live Mushaf. Presentation only: every sheet
// is one complete page of the verified reference already held by HafsPageIndex.
// Nothing here is typed, shortened or generated, and nothing here tells the
// reader where the recitation is: only the engine's accepted lock does.

// One reading flow for the live page and for the turning sheets, so both show
// exactly the same words, titles and verse marks.
export function writePage(doc,index,verses,onWord=null){
 const fragment=doc.createDocumentFragment();let chapter=0;
 for(const verse of verses){
  if(verse.surah!==chapter){
   chapter=verse.surah;const title=doc.createElement('h4');
   title.textContent=index.surahs[chapter-1].arabic;fragment.append(title);
  }
  if(onWord)for(const [i,text] of verse.words.entries())fragment.append(onWord(verse,i,text),' ');
  else fragment.append(verse.words.join(' ')+' ');
  const marker=doc.createElement('small');marker.className='noor-live-marker';
  marker.textContent=`﴿${verse.ayah.toLocaleString('ar-EG')}﴾ `;fragment.append(marker);
 }
 return fragment;
}
const PAGES=604,STEP=23,TURN_MS=950,REST_MS=420;
// Always an odd (right-hand) page, moving forward through the whole Mushaf.
export const leafedPage=turn=>((turn*STEP*2)%PAGES)+1;
// The two pages of a landscape spread are low: leaf only through those whose
// whole text stays legible there. Portrait can show every page.
const SPREAD_WORDS=125;
export function spreadTurn(index,turn){
 const words=n=>index.page(n).reduce((sum,verse)=>sum+verse.words.length,0);
 for(let i=0;i<PAGES;i++,turn++){const n=leafedPage(turn);if(words(n)<=SPREAD_WORDS&&words(n+1)<=SPREAD_WORDS)return turn;}
 return 0;
}
// Largest size at which the whole page fits: a verse is never cut.
export function fitText(text,room,{min=6,max=40}={}){
 let low=min,high=max;
 for(let i=0;i<7;i++){
  const size=(low+high)/2;text.style.fontSize=size+'px';
  if(text.scrollHeight<=room)low=size;else high=size;
 }
 text.style.fontSize=low+'px';return low;
}

export function createLeafingBook(host,{motionAllowed=()=>true}={}){
 const doc=host.ownerDocument,win=doc.defaultView;
 let index=null,running=false,turn=0,timer,animations=[],spread=false,right=null,left=null,frame=0;
 function sheet(number,side){
  const node=doc.createElement('div');node.className='noor-book-sheet';node.dataset.side=side;node.dataset.page=String(number);
  const text=doc.createElement('div');text.className='noor-book-text';text.lang='ar';text.dir='rtl';
  text.append(writePage(doc,index,index.page(number)));
  const foot=doc.createElement('span');foot.className='noor-book-number';foot.textContent=number.toLocaleString('ar-EG');
  node.append(text,foot);return node;
 }
 function fit(node){
  const style=win.getComputedStyle(node),foot=node.lastChild;
  const room=node.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-foot.offsetHeight;
  if(room>40)fitText(node.firstChild,room);
 }
 const place=(number,side)=>{const node=sheet(number,side);host.append(node);fit(node);return node;};
 function clear(){win.clearTimeout(timer);for(const a of animations)a.cancel();animations=[];host.replaceChildren();right=left=null;}
 // Portrait shows one page as large as the screen allows, landscape a spread.
 function lay(){
  clear();if(!index||host.clientWidth<40||host.clientHeight<40)return false;
  spread=host.clientWidth>host.clientHeight*1.15;host.dataset.spread=String(spread);host.dataset.leafing=String(motionAllowed());
  if(spread)turn=spreadTurn(index,turn);
  const n=leafedPage(turn);
  if(spread){right=place(n,'right');left=place(n+1,'left');}else left=place(n,'single');
  return true;
 }
 async function next(){
  if(!running||!left)return;
  if(!motionAllowed())return;
  turn=spread?spreadTurn(index,turn+1):turn+1;
  const n=leafedPage(turn),side=spread?'left':'single';
  // Prepare the arriving page underneath first; the leaf then turns on the
  // compositor only (transform and opacity), without any layout per frame.
  const under=place(spread?n+1:n,side);host.prepend(under);
  const leaf=doc.createElement('div');leaf.className='noor-book-leaf-turn';leaf.dataset.side=side;
  const old=left;leaf.append(old);old.dataset.face='front';
  let back=null;
  if(spread){back=place(n,'right');back.dataset.face='back';leaf.append(back);}
  const shade=doc.createElement('i');shade.className='noor-book-shade';leaf.append(shade);
  const cast=doc.createElement('i');cast.className='noor-book-cast';cast.dataset.side=side;under.after(cast);
  host.append(leaf);
  const timing={duration:TURN_MS,easing:'cubic-bezier(.42,.02,.3,1)',fill:'forwards'};
  const motion=leaf.animate([{transform:'rotateY(0deg)'},{transform:`rotateY(${spread?180:90}deg)`}],timing);
  animations=[motion,shade.animate([{opacity:0},{opacity:.85,offset:.45},{opacity:spread?0:.95}],timing),cast.animate([{opacity:.75},{opacity:0}],timing)];
  try{await motion.finished;}catch{return;}
  if(!running)return;
  if(spread){right?.remove();delete back.dataset.face;host.prepend(back);right=back;}
  leaf.remove();cast.remove();animations=[];left=under;
  timer=win.setTimeout(next,REST_MS);
 }
 function start(value){
  if(running)return;index=value;running=true;
  if(lay()&&motionAllowed())timer=win.setTimeout(next,REST_MS);
 }
 // Return the page that was visible, so that it can turn over the real one.
 function stop(){
  if(!running)return null;running=false;
  const shown=left&&{number:Number(left.dataset.page),node:left};
  if(shown)shown.node.remove();
  clear();return shown;
 }
 if(typeof win.ResizeObserver==='function'){
  let size='';
  new win.ResizeObserver(()=>{
   const now=host.clientWidth+'x'+host.clientHeight;if(now===size)return;size=now;
   if(!running||frame)return;
   frame=win.requestAnimationFrame(()=>{frame=0;if(running&&lay()&&motionAllowed())timer=win.setTimeout(next,REST_MS);});
  }).observe(host);
 }
 return {start,stop,get running(){return running;}};
}

// Turn from the former page to the live one. The live page is already in place
// and keeps following every word: the leaf is a silent copy laid over it.
export function turnLivePage(page,former,{forward=true,duration=620}={}){
 if(!former||typeof page.animate!=='function'||!page.offsetWidth)return null;
 const doc=page.ownerDocument,root=page.parentNode,stage=doc.createElement('div');
 stage.className='noor-live-turn';stage.setAttribute('aria-hidden','true');stage.dataset.forward=String(forward);
 Object.assign(stage.style,{left:page.offsetLeft+'px',top:page.offsetTop+'px',width:page.offsetWidth+'px',height:page.offsetHeight+'px'});
 // Forward, the former page turns away. Backward, a copy of the page comes
 // back over the former one. The live page itself is never moved.
 const turned=forward?former:copyLivePage(page),leaf=doc.createElement('div'),shade=doc.createElement('i');
 leaf.className='noor-live-turn-leaf';shade.className='noor-book-shade';
 if(!forward){former.classList.add('noor-live-turn-page');stage.append(former);}
 turned.classList.add('noor-live-turn-page');leaf.append(turned,shade);stage.append(leaf);
 root.append(stage);
 for(const node of new Set([former,turned]))if(node.dataset.scroll)node.scrollTop=Number(node.dataset.scroll);
 const timing={duration,easing:'cubic-bezier(.4,.02,.3,1)',fill:'forwards',direction:forward?'normal':'reverse'};
 shade.animate([{opacity:0},{opacity:.9}],timing);
 const motion=leaf.animate([{transform:'rotateY(0deg)'},{transform:'rotateY(90deg)'}],timing);
 const done=()=>stage.remove();
 motion.finished.then(done,done);
 return {cancel(){motion.cancel();done();}};
}
// A still copy without identifiers or live state: it can be neither read out
// nor mistaken for the page being followed.
export function copyLivePage(page){
 const copy=page.cloneNode(true);
 for(const node of [copy,...copy.querySelectorAll('*')])for(const name of ['id','tabindex','aria-current','data-location','data-state','data-search-target','data-text-scope'])node.removeAttribute(name);
 copy.querySelector('.noor-live-cursor')?.remove();
 copy.className='noor-live-page-copy';copy.dataset.scroll=String(page.scrollTop);
 return copy;
}
// The highlight slides from word to word. It is drawn behind the text, and
// only ever moves to the word the engine has just located.
export function createWordCursor(page){
 const node=page.ownerDocument.createElement('i');node.className='noor-live-cursor';node.setAttribute('aria-hidden','true');node.hidden=true;
 let top=null;
 return {node,move(word,smooth=true){
  if(node.parentNode!==page)page.prepend(node);
  if(!word){node.hidden=true;top=null;return;}
  // The first box only: a very long word may wrap.
  const x=word.offsetLeft,y=word.offsetTop,sameLine=top!==null&&Math.abs(top-y)<4;
  node.dataset.glide=String(Boolean(smooth&&sameLine&&!node.hidden));
  Object.assign(node.style,{transform:`translate(${x}px,${y}px)`,width:word.offsetWidth+'px',height:word.offsetHeight+'px'});
  node.hidden=false;top=y;
 }};
}
