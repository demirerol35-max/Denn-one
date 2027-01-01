const {test,expect}=require('@playwright/test');
const {readFileSync}=require('node:fs'),path=require('node:path');
const tilawa=require('./fixtures/tilawa.cjs');
// Simulated engine events and native capture: no real voice, no real phone.
async function open(page,{lang='fr',gate=false,fail=null}={}){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({lang,gate,fail})=>{
  sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language',lang);
  window.tilawaFixture={created:0,disposed:0,stopped:0,ended:0,finalEvents:[],nativeStarts:0};let stopped=false,frames=0;
  window.DeenOneNativeMic={onmessage:null,postMessage(raw){
   const q=JSON.parse(raw),state=window.tilawaFixture,result={id:q.id,session:q.session,ok:true};
   if(q.type==='start'){state.nativeStarts++;stopped=false;frames=0;result.rate=16000;if(fail){result.ok=false;result.error=fail;}}
   if(q.type==='read'){result.done=stopped;result.pcm=!result.done&&frames++===0?'AACAAA==':'';}
   if(q.type==='stop'||q.type==='cancel')stopped=true;
   const send=()=>this.onmessage?.({data:JSON.stringify(result)});
   if(q.type==='start'&&gate)state.allow=send;else queueMicrotask(send);
  }};
 },{lang,gate,fail});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());if(url.hostname!=='127.0.0.1')return route.abort();
  if(url.pathname.endsWith('/vendor/tilawa/v251/tilawa.mjs'))return route.fulfill({body:tilawa,contentType:'application/javascript'});
  return route.continue();
 });
 await page.goto('/vision.html');await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());
 await expect(page.locator('#noor-quick-start')).toBeEnabled();
 const emit=(surah,ayah,word,timeMs,extra={})=>page.evaluate(e=>window.tilawaFixture.emit(e),{type:'position',v:1,referenceVersion:'ref-v3',timeMs,state:'locked',observed:[{word:{surah,ayah,word},confidence:.9}],...extra});
 return {errors,emit,dialog:page.locator('#noor-live-immersive'),root:page.locator('#noor-live-mushaf'),state:page.locator('#noor-live-state'),book:page.locator('#noor-live-book-opening')};
}
const clean=text=>text.replace(/\s+/g,' ').trim();
test('every one of the 604 leafed pages is exactly the pinned reference, complete and in order',async({page})=>{
 test.setTimeout(90000);await open(page);
 const reference=JSON.parse(readFileSync(path.join(__dirname,'../vendor/tilawa/v251/assets/reference/ref-v3.json'),'utf8'));
 const result=await page.evaluate(async()=>{
  const {writePage}=await import('./recitation-live-book.mjs'),{loadLiveHafsIndex}=await import('./recitation-live-panel.mjs');
  const index=await loadLiveHafsIndex(),pages=[];
  for(let n=1;n<=604;n++){
   const box=document.createElement('div');box.append(writePage(document,index,index.page(n)));
   const live=document.createElement('div');live.append(writePage(document,index,index.page(n),(v,i,text)=>{const s=document.createElement('span');s.textContent=text;return s;}));
   if(live.textContent.replace(/\s+/g,' ')!==box.textContent.replace(/\s+/g,' '))throw Error('page '+n);
   for(const title of box.querySelectorAll('h4'))title.remove();
   for(const mark of box.querySelectorAll('small'))mark.replaceWith('|');
   pages.push(box.textContent);
  }
  return pages;
 });
 expect(result).toHaveLength(604);
 const verses=result.join(' ').split('|').map(clean).filter(Boolean);
 expect(verses).toHaveLength(6236);
 expect(verses).toEqual(reference.ayahs.map(v=>v.w.join(' ')));
});
test('the book opens at the tap, turns real and complete pages, then settles on the detected one',async({page})=>{
 const {errors,emit,dialog,root,state,book}=await open(page,{gate:true});
 await page.locator('#noor-quick-start').click();
 await expect(dialog).toHaveAttribute('open','');await expect(root).toHaveAttribute('data-opening','');
 await expect(state).not.toContainText('Récitez maintenant');
 await expect.poll(()=>page.evaluate(()=>Boolean(window.tilawaFixture.allow))).toBe(true);
 await expect(state).not.toContainText('Récitez maintenant');
 await page.evaluate(()=>window.tilawaFixture.allow());await expect(state).toContainText('Récitez maintenant');
 await expect(root).not.toHaveAttribute('data-opening','');
 const area=await book.evaluate(el=>{const r=el.getBoundingClientRect();return r.width*r.height/(innerWidth*innerHeight);});
 expect(area).toBeGreaterThan(.78);
 await expect(book.locator('.noor-book-leaf-turn')).toHaveCount(1);
 const shown=await book.evaluate(el=>[...el.querySelectorAll('.noor-book-sheet')].map(s=>{
  const text=s.firstChild,foot=s.lastChild;return {page:+s.dataset.page,words:text.textContent.trim().length,whole:text.offsetHeight<=s.clientHeight-foot.offsetHeight&&text.scrollWidth<=text.clientWidth+1};}));
 expect(shown.length).toBeGreaterThan(1);expect(shown.length).toBeLessThanOrEqual(3);
 for(const s of shown){expect(s.words).toBeGreaterThan(80);expect(s.whole).toBe(true);}
 await expect(page.locator('.noor-live-word[data-state="tracked"],.noor-live-word[data-state="retro"]')).toHaveCount(0);
 await emit(2,255,1,100);
 await expect(root).toHaveAttribute('data-immersive-stage','reading');await expect(book).toBeHidden();
 await expect(page.locator('#noor-live-page-number')).toContainText('42 / 604');
 await expect(page.locator('[data-location="2:255:1"]')).toHaveCount(1);
 await expect(page.locator('.noor-live-turn')).toHaveCount(0);await expect(book.locator('*')).toHaveCount(0);
 expect(errors).toEqual([]);
});
test('reduced motion shows one still, complete page at the best size, in both orientations',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});const {book}=await open(page);
 await page.locator('#noor-quick-start').click();await expect(page.locator('#noor-live-state')).toContainText('Récitez maintenant');
 for(const [size,count] of [[{width:412,height:891},1],[{width:891,height:412},2]]){
  await page.setViewportSize(size);await expect(book.locator('.noor-book-sheet')).toHaveCount(count);
  await expect.poll(()=>book.evaluate(el=>[...el.querySelectorAll('.noor-book-sheet')].every(s=>{
   const text=s.firstChild,css=getComputedStyle(s),room=s.clientHeight-s.lastChild.offsetHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);return text.scrollHeight<=room+1&&parseFloat(getComputedStyle(text).fontSize)>=9&&text.scrollWidth<=text.clientWidth+1&&text.scrollHeight>room*.6;}))).toBe(true);
 }
 await page.waitForTimeout(1600);await expect(book.locator('.noor-book-leaf-turn')).toHaveCount(0);
});
test('automatic page turns never delay the word being followed; gold is not green',async({page})=>{
 const {emit}=await open(page);
 await page.locator('#noor-quick-start').click();await expect(page.locator('#noor-live-state')).toContainText('Récitez maintenant');
 const word=(a,w)=>page.locator(`#noor-live-page [data-location="2:${a}:${w}"]`),cursor=page.locator('.noor-live-cursor');
 await emit(2,256,1,100);await expect(page.locator('.noor-live-turn')).toHaveCount(0);await emit(2,256,2,110);
 await expect(word(256,1)).toHaveAttribute('data-state','tracked');await expect(word(256,2)).toHaveAttribute('data-state','current');
 const near=async target=>expect.poll(async()=>{const a=await cursor.boundingBox(),b=await target.boundingBox();return Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y),Math.abs(a.width-b.width));}).toBeLessThan(1.5);
 await near(word(256,2));
 const colours=()=>page.evaluate(()=>['tracked','current'].map(s=>getComputedStyle(document.querySelector(`#noor-live-page [data-state="${s}"]`)).color));
 await expect.poll(colours).toEqual(['rgb(20, 116, 67)','rgb(59, 45, 8)']);
 // In the same frame: the real page is there, the copy above it is inert.
 const now=await page.evaluate(async()=>{
  window.tilawaFixture.emit({type:'position',v:1,referenceVersion:'ref-v3',timeMs:120,state:'locked',observed:[{word:{surah:2,ayah:257,word:1},confidence:.9}]});
  for(let i=0;i<30&&!document.querySelector('.noor-live-turn');i++)await new Promise(requestAnimationFrame);
  const turn=document.querySelector('.noor-live-turn'),live=document.querySelector('#noor-live-page [aria-current]');
  return {live:live?.dataset.location,hidden:turn?.getAttribute('aria-hidden'),events:turn&&getComputedStyle(turn).pointerEvents,ids:turn?.querySelectorAll('[id],[data-location],[data-state],[aria-current]').length};
 });
 expect(now).toEqual({live:'2:257:1',hidden:'true',events:'none',ids:0});
 await expect(page.locator('.noor-live-turn')).toHaveCount(0);await near(word(257,1));
 // A manual page still pauses following; a new word does not steal the page.
 await page.locator('#noor-live-prev').click();await emit(2,257,2,130);await expect(page.locator('#noor-live-page-number')).toContainText('42 / 604');
 await page.setViewportSize({width:844,height:390});await page.locator('#noor-live-follow').click();await near(word(257,2));
});
test('a refused microphone closes the early book, shows the error and allows a new start',async({page})=>{
 const {dialog,root}=await open(page,{fail:'permission'});
 await page.locator('#noor-quick-start').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeStarts)).toBeGreaterThan(0);
 await expect(dialog).not.toHaveAttribute('open','');await expect(root).not.toHaveAttribute('data-opening','');
 await expect(page.locator('#recite-mic-message')).not.toBeEmpty();await expect(page.locator('#noor-quick-start')).toBeEnabled();
});
// Android with the model on the phone: the microphone opens on the tap while
// the book (the 8.5 MB reference) is still loading, here for as long as wanted.
async function slowBook(page,fail=null){
 const ctx=await open(page,{gate:true,fail});let release;const held=new Promise(ok=>{release=ok;});let asked=false;
 await page.route('**/assets/reference/ref-v3.json*',async route=>{asked=true;await held;await route.continue().catch(()=>{});});
 await page.evaluate(async()=>{
  const {MODEL_CACHE,MODEL_RESOURCES}=await import('./recitation-v251-prep.mjs'),cache=await caches.open(MODEL_CACHE);
  for(const r of MODEL_RESOURCES)await cache.put('https://tilawa.models/'+r.key,new Response('x'));
  const mic=window.DeenOneNativeMic,post=mic.postMessage.bind(mic);window.micOps=[];
  mic.postMessage=raw=>{window.micOps.push(JSON.parse(raw).type);post(raw);};
 });
 await page.locator('#noor-quick-start').click();
 await expect.poll(()=>page.evaluate(()=>window.micOps.includes('start'))).toBe(true);
 await expect.poll(()=>asked).toBe(true);
 const ended=async()=>{
  await expect(page.locator('#noor-quick-start')).toBeEnabled({timeout:3000});
  expect(await page.evaluate(()=>window.DeenOneNativeMic.onmessage)).toBe(null);
  await expect(ctx.dialog).not.toHaveAttribute('open','');
  const reads=()=>page.evaluate(()=>window.micOps.filter(op=>op==='read').length),before=await reads();
  release();await page.waitForTimeout(600);
  expect(await reads()).toBe(before);expect(await page.evaluate(()=>window.micOps.filter(op=>op==='start').length)).toBe(1);
  await expect(ctx.dialog).not.toHaveAttribute('open','');
  expect(await page.evaluate(()=>window.tilawaFixture.created)).toBe(0);expect(ctx.errors).toEqual([]);
 };
 return {...ctx,ended};
}
test('a microphone refused while the book is still loading stops at once',async({page})=>{
 const {ended}=await slowBook(page,'permission');
 await page.evaluate(()=>window.tilawaFixture.allow());
 await expect(page.locator('#recite-mic-message')).not.toBeEmpty({timeout:3000});await ended();
});
for(const [name,leave] of [
 ['the learner cancels',()=>document.querySelector('#tilawa-stop').click()],
 ['the application goes to the background',()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));}],
 ['the page is closed',()=>window.dispatchEvent(new PageTransitionEvent('pagehide'))]
])for(const granted of [true,false])test(`${name} while the book is still loading, microphone ${granted?'open':'not answered yet'}: released at once`,async({page})=>{
 const {ended}=await slowBook(page);
 if(granted){await page.evaluate(()=>window.tilawaFixture.allow());await expect.poll(()=>page.evaluate(()=>window.micOps.includes('read'))).toBe(true);}
 // Read in the same task: nothing later can be relied on when the app closes.
 const sent=await page.evaluate(`(()=>{const n=window.micOps.length;(${leave})();return window.micOps.slice(n);})()`);
 expect(sent).toContain(granted?'stop':'cancel');await ended();
});
test('a chosen chapter opens its own page, is followed from its first word and restarts alike',async({page})=>{
 const {emit,state,book}=await open(page);
 await page.locator('#recite-pick-surah').click();
 const list=page.locator('#recite-surah-list');await expect(list.locator('option')).toHaveCount(114);await expect(list.locator('option').nth(35)).toHaveText('36 — Yaseen');
 await list.selectOption('113');await page.locator('#recite-surah-begin').click();
 await expect(state).toContainText('Récitez maintenant · Al-Falaq');await expect(book).toBeHidden();
 expect(await page.evaluate(()=>window.tilawaFixture.passage)).toMatchObject({surah:113,fromAyah:1,toAyah:5});
 await expect(page.locator('#noor-live-page [data-location="113:1:1"]')).toBeInViewport();
 await expect(page.locator('.noor-live-word:not([data-state="unseen"])')).toHaveCount(0);
 const at=w=>({observed:[{word:{surah:113,ayah:1,word:w},confidence:1,cost:0,per:0,span:{start:{surah:113,ayah:1,word:1},end:{surah:113,ayah:1,word:w}}}]});
 await emit(113,1,1,100,{...at(1),spanHold:true});
 await expect(page.locator('[data-location="113:1:1"]')).toHaveAttribute('data-state','current');
 await emit(113,1,2,110,{...at(2),spanHold:true});await expect(page.locator('[data-location="113:1:1"]')).toHaveAttribute('data-state','unseen');
 await emit(113,1,3,120,at(3));await emit(113,1,4,130);
 await expect(page.locator('[data-location="113:1:1"]')).toHaveAttribute('data-state','retro');await expect(page.locator('[data-location="113:1:3"]')).toHaveAttribute('data-state','tracked');
 await page.locator('#noor-live-immersive-stop').click();
 await expect(page.locator('[data-evidence="direct"]')).toHaveText('1');await expect(page.locator('[data-evidence="retro"]')).toHaveText('2');await expect(page.locator('[data-evidence="verses"]')).toHaveText('113:1');
 await page.evaluate(()=>{window.tilawaFixture.passage=null;});await page.locator('#recite-again').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.passage?.surah)).toBe(113);
});
for(const lang of ['fr','ar','tr','en','de'])test('choice, search and report are translated and fit a small phone ('+lang+')',async({page})=>{
 await page.setViewportSize({width:360,height:640});const {emit,errors}=await open(page,{lang});
 const {RECITE_COPY}=await import('../recitation-shell-copy.mjs');
 await page.locator('#recite-pick-surah').click();await expect(page.locator('#recite-surah')).toContainText(RECITE_COPY[lang].surahIntro);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.goBack();await page.locator('#noor-quick-start').click();await expect(page.locator('#noor-live-immersive')).toHaveAttribute('open','');
 await expect.poll(()=>page.evaluate(()=>typeof window.tilawaFixture.emit)).toBe('function');await expect(page.locator('#noor-live-mushaf')).not.toHaveAttribute('data-opening','');
 await emit(1,1,1,100);await emit(1,1,2,110);
 const fit=()=>page.evaluate(()=>{const d=document.querySelector('#noor-live-immersive').getBoundingClientRect();
  return ['prev','next','minimize','immersive-stop','locate'].every(id=>{const r=document.querySelector('#noor-live-'+id).getBoundingClientRect();return r.height>=43&&r.left>=d.left-1&&r.right<=d.right+1&&r.bottom<=d.bottom+1;});});
 await expect.poll(fit).toBe(true);
 // The longest names and numbers must not move the text being recited.
 const heights=await page.evaluate(async()=>{const out=new Set();let t=200;
  for(let i=1;i<=114;i++){window.tilawaFixture.emit({type:'position',v:1,referenceVersion:'ref-v3',timeMs:t+=10,state:'locked',observed:[{word:{surah:i,ayah:3,word:1},confidence:.9}]});
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));out.add(document.querySelector('#noor-live-nav').offsetHeight);}
  return [...out];});
 expect(heights).toHaveLength(1);
 await page.locator('#noor-live-immersive-stop').click();await expect(page.locator('#noor-live-evidence')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});
