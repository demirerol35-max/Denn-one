const {test,expect}=require('@playwright/test');
const openAllTools=require('./fixtures/recite-tools.cjs');
const {createHash}=require('node:crypto');
const {writeFileSync}=require('node:fs');
// Test-only tiny coloured image; no Quran artwork or editorial claim.
const pixels=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEklEQVQImWN49/Tsu6dnGVAoAKY7D8HbkeaDAAAAAElFTkSuQmCC','base64');
const digest=createHash('sha256').update(pixels).digest('hex');
const attestation='6fb95dd3f1efac75cb188a95ceb8cc41629a2e91c60d6ff6791e49dd4c7c0b65';
function graphicRoute(route,url,{compatible=true,corrupt=false}={}){
 if(url.pathname.endsWith('/mushaf-assets/hafs/manifest.json'))return route.fulfill({json:{version:1,edition:'hafs',source:'Synthetic UI fixture',license:'Test only',reviewed:true,...(compatible?{recitationPageIndexSha256:attestation}:{}),pages:Array.from({length:604},(_,i)=>({number:i+1,image:'mushaf-assets/hafs/'+String(i+1).padStart(3,'0')+'.png',sha256:digest}))}});
 if(/\/mushaf-assets\/hafs\/\d{3}\.png$/.test(url.pathname))return route.fulfill({body:corrupt?Buffer.from('corrupt fixture'):pixels,contentType:'image/png'});
 return null;
}

test('isolated Mushaf uses actual pinned Hafs data, manual pages and five languages',async({page})=>{
 const errors=[],foreign=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:8766/')&&!r.url().startsWith('blob:'))foreign.push(r.url());});
 await page.goto('/experiments/noor-live-mushaf/');await expect(page.locator('#start')).toBeEnabled({timeout:20000});
 await expect(page.locator('#pageLabel')).toContainText('1 / 604');await expect(page.locator('#page .word').first()).toBeVisible();
 for(const [query,n] of [['Ayat al-Kursi',42],['Al-Falaq',604],['Al-Fatiha',1],['قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ',604]]){
  await page.locator('#search').fill(query);await page.locator('#results button').first().click();await expect(page.locator('#pageLabel')).toContainText(`${n} / 604`);
 }
 await expect(page.locator('#next')).toBeDisabled();await page.locator('#prev').click();await expect(page.locator('#pageLabel')).toContainText('603 / 604');await page.locator('#next').click();await expect(page.locator('#pageLabel')).toContainText('604 / 604');
 for(const lang of ['ar','tr','en','de','fr']){await page.locator('#language').selectOption(lang);await expect(page.locator('html')).toHaveAttribute('lang',lang);}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(foreign).toEqual([]);
});

const tilawa=require('./fixtures/tilawa.cjs');
test('in-app opt-in free Mushaf reuses one native PCM capture and tracks four different surahs',async({page},testInfo)=>{
 // Two listening sessions share this page to verify cleanup between them.
 // Keep individual assertion deadlines unchanged.
 test.setTimeout(90000);
 await page.addInitScript(()=>{
  sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language','fr');
  window.tilawaFixture={created:0,disposed:0,stopped:0,ended:0,listening:false,finalEvents:[],requested:0,nativeStarts:0};
  Object.defineProperty(navigator,'mediaDevices',{value:navigator.mediaDevices});Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{window.tilawaFixture.requested++;throw Error('unexpected browser microphone');}});
  let stopped=false,frames=0;
  window.DeenOneNativeMic={onmessage:null,postMessage(raw){const q=JSON.parse(raw),state=window.tilawaFixture;const result={id:q.id,session:q.session,ok:true};if(q.type==='start'){state.nativeStarts++;stopped=false;frames=0;result.rate=16000;}if(q.type==='read'){result.done=stopped||state.forceNativeDone===true;result.pcm=!result.done&&frames++===0?'AACAAA==':'';}if(q.type==='stop'||q.type==='cancel'){stopped=true;state.nativeStopped=true;}queueMicrotask(()=>this.onmessage?.({data:JSON.stringify(result)}));}};
 });
 await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.hostname!=='127.0.0.1')return route.abort();if(url.pathname.endsWith('/vendor/tilawa/v251/tilawa.mjs'))return route.fulfill({body:tilawa,contentType:'application/javascript'});return graphicRoute(route,url)||route.continue();});
 await page.goto('/vision.html');await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());await openAllTools(page);
 const toggle=page.locator('#noor-live-toggle');await expect(toggle).not.toBeChecked();await toggle.check();await expect(page.locator('#noor-live-search')).toBeEnabled({timeout:20000});
 await page.locator('#noor-live-search').fill('Al-Baqara 255');
 await expect(page.locator('#noor-live-results button')).toHaveCount(1);await expect(page.locator('#noor-live-results button')).toHaveAttribute('data-reference','2:255');await expect(page.locator('#noor-live-results .noor-search-preview')).not.toBeEmpty();
 await page.locator('#noor-live-search').press('Enter');await expect(page.locator('#noor-live-page-number')).toContainText('42 / 604');await expect(page.locator('[data-location="2:255:1"]')).toHaveAttribute('data-search-target','');await expect(page.locator('[data-location="2:255:1"]')).toHaveAttribute('data-state','unseen');
 const graphic=page.locator('#noor-live-graphic'),graphicToggle=page.locator('#noor-live-graphic-toggle');
 await expect(graphic).toBeHidden();await graphicToggle.check();
 await expect(graphic.locator('img')).toHaveAttribute('data-page','42');await expect(graphic).toBeVisible();
 const history=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeFrames)).toBe(1);await expect(toggle).toBeDisabled();await expect(page.locator('[data-search-target]')).toHaveCount(0);
 const position=(surah,ayah,word,timeMs)=>({type:'position',v:1,referenceVersion:'ref-v3',timeMs,state:'locked',observed:[{word:{surah,ayah,word},confidence:.9}]});
 const emit=event=>page.evaluate(e=>window.tilawaFixture.emit(e),event);
 await emit(position(2,255,1,100));await expect(page.locator('#noor-live-page-number')).toContainText('42 / 604');
 const flag={type:'checker',v:1,referenceVersion:'ref-v3',timeMs:101,id:'free-mistake',state:'confirmed',errorClass:'wrong_word',location:{surah:2,ayah:255,word:1},confidence:.9};
 // A tentative withdrawal is not an owner of a future confirmed ID.
 await emit({...flag,state:'uncertain',timeMs:100,location:{surah:2,ayah:255,word:2}});
 await expect(page.locator('#noor-live-issues')).toBeHidden();
 await emit(flag);await expect(page.locator('[data-location="2:255:1"]')).toHaveAttribute('data-state','review');
 const locate=page.locator('#noor-live-locate'),cursor=page.locator('#noor-live-page [aria-current="location"]');
 await expect(cursor).toHaveAttribute('data-state','review');
 await expect(locate).toContainText('2:255');
 await emit({...position(2,255,2,101),hold:true});
 await expect(cursor).toHaveCount(0);
 await expect(locate).toContainText('dernier verset détecté');
 await expect(locate).not.toContainText('mot');
 await emit(position(2,255,2,102));await expect(cursor).toHaveAttribute('data-location','2:255:2');
 await emit(position(2,255,1,103));await expect(cursor).toHaveAttribute('data-state','review');
 // Manual Locate deliberately uses smooth scroll unless motion is reduced.
 // Focus can settle before that animation, so do not measure auto-follow
 // against a baseline with a pending explicit navigation animation.
 await page.emulateMedia({reducedMotion:'reduce'});
 await locate.click();await expect(cursor).toBeFocused();
 await test.step('Track visible words without moving focus',async()=>{
 // Opt-in tracking scrolls the text viewport, not the outer app or focus.
 const autoScroll=page.locator('#noor-live-auto-scroll'),textViewport=page.locator('#noor-live-page');
 await expect(autoScroll).not.toBeChecked();await autoScroll.check();
 await expect(textViewport).toHaveClass(/noor-live-scroll-viewport/);
 await textViewport.evaluate(el=>{el.style.maxHeight='96px';el.scrollTop=0;});
 const lastWord=await textViewport.locator('.noor-live-word').last().getAttribute('data-location');
 const [endSurah,endAyah,endWord]=lastWord.split(':').map(Number);
 // Exercise automatic following with ordinary motion restored; settle font
 // loading and the deliberately resized test viewport before measuring.
 await page.emulateMedia({reducedMotion:'no-preference'});
 const readingPosition=()=>page.evaluate(async()=>{
  await document.fonts.ready;
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  return {focus:document.activeElement?.id,outer:window.scrollY};
 });
 const beforeScroll=await readingPosition();
 await emit(position(endSurah,endAyah,endWord,104));
 await expect.poll(()=>textViewport.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
 await expect(cursor).toHaveAttribute('data-location',lastWord);
 expect(await readingPosition()).toEqual(beforeScroll);
 await textViewport.evaluate(el=>{el.scrollTop=0;});
 // Simulate the 18-pixel shift reported in the independent review. This
 // explicit outer movement is allowed; a repeated lock must not reset the
 // reader's inner scroll or move the outer page/focus again.
 const manualOuter=await page.evaluate(()=>{
  const before=window.scrollY;
  window.scrollTo({top:before-18,behavior:'instant'});
  return {before,after:window.scrollY};
 });
 expect(manualOuter.before-manualOuter.after).toBe(18);
 const shiftedBaseline=await readingPosition();
 await emit(position(endSurah,endAyah,endWord,105));
 expect(await readingPosition()).toEqual(shiftedBaseline);
 expect(await textViewport.evaluate(el=>el.scrollTop)).toBe(0);
 await emit({...position(endSurah,endAyah,endWord,106),hold:true});
 await expect(cursor).toHaveCount(0);
 expect(await textViewport.evaluate(el=>el.scrollTop)).toBe(0);
 await emit(position(2,255,1,107));await expect(cursor).toHaveAttribute('data-location','2:255:1');
 await autoScroll.uncheck();await textViewport.evaluate(el=>el.style.removeProperty('max-height'));
 await expect(textViewport).not.toHaveClass(/noor-live-scroll-viewport/);
 });
 const review=page.locator('#noor-live-issue-list button');
 await expect(review).toHaveCount(1);await expect(review).toContainText('Mot à vérifier');await expect(review.locator('.noor-search-preview')).not.toBeEmpty();
 await page.locator('#noor-live-next').click();await expect(page.locator('#noor-live-page-number')).toContainText('43 / 604');
 await review.click();await expect(page.locator('#noor-live-page-number')).toContainText('42 / 604');
 await expect(page.locator('[data-location="2:255:1"]')).toBeFocused();
 await expect(page.locator('#noor-live-state')).toContainText('Navigation manuelle');
 await page.locator('#noor-live-follow').click();
 await emit({...flag,state:'resolved',timeMs:102});await expect(page.locator('[data-location="2:255:1"]')).toHaveAttribute('data-state','current');await expect(page.locator('#noor-live-issues')).toBeHidden();
 await emit(position(2,256,1,150));
 await test.step('Switch chapters without replaying the opening span',async()=>{
 // Reproduce Erol's spontaneous route: Ayat al-Kursi, Al-Ikhlas,
 // Al-Falaq, then Al-Fatiha. This accepted word remains when a later
 // unrelated coordinate on Al-Ikhlas is withdrawn.
 // A chapter change can carry an old opening span without a relocation flag.
 const switchLock=position(112,1,2,180);
 switchLock.expected=switchLock.observed[0].word;
 Object.assign(switchLock.observed[0],{cost:.1,per:.1,span:{start:{surah:112,ayah:1,word:1},end:switchLock.expected}});
 await emit(switchLock);
 await expect(page.locator('[data-location="112:1:2"]')).toHaveAttribute('data-state','current');
 await expect(page.locator('[data-location="112:1:1"]')).toHaveAttribute('data-state','unseen');
 await emit(position(113,1,1,200));await expect(page.locator('#noor-live-page-number')).toContainText('604 / 604');await expect(graphic.locator('img')).toHaveAttribute('data-page','604');
 });
 await test.step('Review paginated alerts and return to the last detected verse',async()=>{
 // More than twelve distinct flags remain reachable without a second capture.
 for(let i=1;i<=13;i++)await emit({...flag,id:'review-page-'+i,location:{surah:2,ayah:i,word:1},timeMs:201+i});
 await expect(page.locator('#noor-live-issue-list button')).toHaveCount(12);
 await expect(page.locator('#noor-live-issue-range')).toContainText('1–12 / 13');
 await page.locator('#noor-live-issue-next').click();
 await expect(page.locator('#noor-live-issue-range')).toContainText('13–13 / 13');
 await expect(page.locator('#noor-live-issue-list button')).toHaveCount(1);
 await expect(page.locator('#noor-live-issue-list button')).toHaveAttribute('data-reference','2:13 (1)');
 await page.locator('#noor-live-issue-list button').click();
 await expect(page.locator('[data-location="2:13:1"]')).toBeFocused();
 await expect(locate).toContainText('113:1');
 await locate.click();await expect(page.locator('#noor-live-page-number')).toContainText('604 / 604');
 await expect(page.locator('[data-location="113:1:1"]')).toBeFocused();
 await expect(cursor).toHaveAttribute("data-location","113:1:1");
 await emit({...flag,id:'review-page-13',state:'resolved',location:{surah:2,ayah:13,word:1},timeMs:230});
 await expect(page.locator('#noor-live-issue-range')).toContainText('1–12 / 12');
 await expect(page.locator('#noor-live-issue-nav')).toBeHidden();
 for(let i=1;i<=12;i++)await emit({...flag,id:'review-page-'+i,state:'resolved',location:{surah:2,ayah:i,word:1},timeMs:231+i});
 await expect(page.locator('#noor-live-issues')).toBeHidden();
 await page.locator('#noor-live-prev').click();await expect(page.locator('#noor-live-page-number')).toContainText('603 / 604');
 await emit({...position(113,1,1,250),state:'lost',observed:[]});
 await expect(page.locator('#noor-live-follow')).toContainText('dernière page détectée');
 await page.locator('#noor-live-locate').click();await expect(page.locator('#noor-live-page-number')).toContainText('604 / 604');
 await expect(cursor).toHaveCount(0);await expect(page.locator('[data-location="113:1:1"]')).toBeFocused();
 await expect(page.locator('#noor-live-state')).toContainText('Recherche du passage');
 await expect(page.locator('[data-location="113:1:1"]')).not.toHaveAttribute('data-state','current');
 await page.locator('#noor-live-prev').click();await expect(page.locator('#noor-live-page-number')).toContainText('603 / 604');
 });
 await test.step('Withdraw the transient detection and finish the mixed route',async()=>{
 // A transitory chapter detection is explicitly withdrawn on reacquisition.
 // It must not be offered as a stopped-session review endpoint.
 await emit(position(112,1,1,260));await expect(page.locator('#noor-live-page-number')).toContainText('603 / 604');
 const transientFlag={...flag,id:'transient-ikhlas',location:{surah:112,ayah:1,word:1},timeMs:261};
 await emit(transientFlag);
 await expect(page.locator('#noor-live-issue-list button')).toHaveAttribute('data-reference','112:1 (1)');
 await emit({...position(1,1,1,300),relocated:true,withdrawn:[{surah:112,ayah:1,word:1}]});await expect(page.locator('#noor-live-page-number')).toContainText('603 / 604');
 await emit({...transientFlag,id:'late-ikhlas',timeMs:299});
 // A delayed resolution from before the withdrawal must leave the
 // transient point uncertain in the stopped-session report.
 await emit({...transientFlag,state:'resolved',timeMs:299});
 await expect(page.locator('#noor-live-issues')).toBeHidden();
 await page.locator('#noor-live-follow').click();await expect(page.locator('#noor-live-page-number')).toContainText('1 / 604');await expect(graphic.locator('img')).toHaveAttribute('data-page','1');await expect(page.locator('[data-location="1:1:1"]')).toHaveAttribute('data-state','current');
 expect(await page.evaluate(()=>({created:window.tilawaFixture.created,requested:window.tilawaFixture.requested,starts:window.tilawaFixture.nativeStarts}))).toEqual({created:1,requested:0,starts:1});
 for(const [i,surah] of [2,2,113].entries())await emit({...flag,id:'guide-'+i,timeMs:310+i,errorClass:i===2?'omitted_word':'wrong_word',location:{surah,ayah:surah===2?255:1,word:2}});
 // One of two duplicate confirmations is cleared; its point still needs review.
 await emit({...flag,id:'guide-0',timeMs:313,state:'resolved',location:{surah:2,ayah:255,word:2}});
 // A previously confirmed flag can become uncertain without being an open error.
 await emit({...flag,id:'guide-uncertain',timeMs:314,location:{surah:1,ayah:1,word:2}});
 await emit({...flag,id:'guide-uncertain',timeMs:315,state:'uncertain',location:{surah:1,ayah:1,word:2}});
 await expect(page.locator('#noor-live-summary')).toBeHidden();await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();await expect(toggle).toBeEnabled();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeStopped)).toBe(true);
 await expect(page.locator('#noor-live-summary')).toBeVisible();
 await expect(locate).toBeHidden();await expect(locate).toHaveText('');await expect(cursor).toHaveCount(0);
 await expect(page.locator('#noor-live-summary-runs bdi')).toHaveText(['2:255 → 2:256','112:1','113:1','1:1']);
 await expect(page.locator('#noor-live-summary-review')).toContainText('2');
 });
 const bookmark=page.locator('#noor-live-bookmark');
 await expect(bookmark).toBeHidden();
 const outcome=page.locator('#noor-live-review-outcome');
 await expect(outcome).toBeVisible();
 await expect(outcome.locator('[data-outcome="resolved"]')).toHaveText('14');
 await expect(outcome.locator('[data-outcome="uncertain"]')).toHaveText('2');
 await expect(outcome).toContainText('ne certifient pas la récitation');
 for(const [language,label] of [['en','Prompts cleared by the engine'],['tr','Motorun kaldırdığı uyarı noktaları'],['de','Vom System aufgehobene Prüfhinweise'],['ar','مواضع أزال النظام تنبيهاتها'],['fr','Points dont les alertes ont été levées']]){
  await page.evaluate(lang=>{document.documentElement.lang=lang;},language);
  await expect(outcome).toContainText(label);
 }
 await expect(outcome.locator('[data-outcome="resolved"]')).toHaveText('14');
 await expect(page.locator('#noor-live-coach')).toHaveAttribute('data-kind','review');
 await page.locator('#noor-live-coach').evaluate(el=>el.scrollIntoView({block:'center',behavior:'auto'}));
 await page.screenshot({path:testInfo.outputPath('noor-visual-05-bilan-coach-simule.png'),animations:'disabled'});
 const diagnostic=page.locator('#noor-live-technical');
 await expect(diagnostic).toBeVisible();await expect(diagnostic).toHaveJSProperty('open',false);
 await diagnostic.locator('summary').click();
 await expect(diagnostic.locator('[data-metric="chapterChanges"]')).toHaveText('4');
 await expect(diagnostic.locator('[data-metric="withdrawnPositions"]')).toHaveText('1');
 await expect(diagnostic.locator('[data-metric="initialAcquisitionMs"]')).toHaveText('—');
 await expect(diagnostic).toContainText('pas des mots validés');
 await diagnostic.locator('summary').click();

 await page.locator('#noor-live-next').click();await expect(page.locator('#noor-live-page-number')).toContainText('2 / 604');
 await page.locator('#noor-live-follow').click();await expect(page.locator('#noor-live-page-number')).toContainText('1 / 604');
 await expect(page.locator('#noor-live-state')).toContainText('Récitation arrêtée');
 await expect(page.locator('[data-location="1:1:1"]')).not.toHaveAttribute('data-state','current');

 await test.step('Revisit detections and synchronize direct review selections',async()=>{
 // The report itself offers exact, explicitly selected endpoints.
 await page.locator('#noor-live-summary-runs button[data-run="0"][data-edge="first"]').click();
 await expect(page.locator('[data-location="2:255:1"]')).toBeFocused();
 await expect(page.locator('#noor-live-page-number')).toContainText('42 / 604');
 await page.locator('#noor-live-summary-runs button[data-run="0"][data-edge="last"]').click();
 await expect(page.locator('[data-location="2:256:1"]')).toBeFocused();
 await page.locator('#noor-live-summary-runs button[data-run="1"]').click();
 await expect(page.locator('#noor-live-page-number')).toContainText('604 / 604');
 await expect(page.locator('[data-location="112:1:1"]')).toBeFocused();
 await expect(page.locator('[data-location="112:1:1"]')).toHaveAttribute('data-state','unseen');
 // Located once, then left for another chapter: reported, never coloured.
 await expect(page.locator('[data-location="112:1:2"]')).toHaveAttribute('data-state','unseen');
 await page.locator('#noor-live-summary-runs button[data-run="2"]').click();
 await expect(page.locator('[data-location="113:1:1"]')).toBeFocused();
 await expect(page.locator('[data-location="113:1:1"]')).not.toHaveAttribute('data-state','current');
 await expect(page.locator('#noor-live-summary-runs bdi')).toHaveText(['2:255 → 2:256','112:1','113:1','1:1']);
 expect(await page.evaluate(()=>window.tilawaFixture.nativeStarts)).toBe(1);
 const advance=page.locator('#noor-live-guide-next');
 await page.locator('#noor-live-coach-action').click();
 await expect(page.locator('[data-location="2:255:2"]')).toBeFocused();
 await expect(page.locator('#noor-live-summary-review')).toContainText('1 / 2');
 const method=page.locator('#noor-live-coach-method');await expect(method).toContainText('Relis le mot');
 await advance.click();
 await expect(page.locator('[data-location="113:1:2"]')).toBeFocused();
 await expect(advance).toBeDisabled();await expect(method).toContainText('Suis chaque mot');
 await page.locator('#noor-live-guide-back').click();
 await expect(page.locator('[data-location="2:255:2"]')).toBeFocused();await expect(method).toContainText('Relis le mot');
 expect(await page.evaluate(()=>window.tilawaFixture.nativeStarts)).toBe(1);
 // Selecting a prompt directly updates the guided cursor and advice.
 await review.nth(1).click();
 await expect(page.locator('[data-location="113:1:2"]')).toBeFocused();
 await expect(page.locator('#noor-live-summary-review')).toContainText('2 / 2');
 await expect(page.locator('#noor-live-guide-current')).toContainText('113:1 (2)');
 await expect(method).toContainText('Suis chaque mot');
 await expect(advance).toBeDisabled();
 await review.first().click();
 await expect(page.locator('[data-location="2:255:2"]')).toBeFocused();
 await expect(page.locator('#noor-live-summary-review')).toContainText('1 / 2');
 await expect(method).toContainText('Relis le mot');
 await expect(advance).toBeEnabled();
 expect(await page.evaluate(()=>window.tilawaFixture.nativeStarts)).toBe(1);
 await page.locator('#noor-live-summary-hide').click();await expect(page.locator('#noor-live-summary')).toBeHidden();await expect(outcome).toBeHidden();await expect(outcome).toBeEmpty();
 await review.first().click();
 await expect(page.locator('#noor-live-summary')).toBeHidden();
 });
 const discard=page.locator('#noor-live-discard');await expect(discard).toBeVisible();
 await expect(page.locator('[data-location="2:255:2"]')).toHaveAttribute('data-state','review');
 // Leaving the free mode intentionally drops the old ephemeral listening.
 await toggle.uncheck();await expect(page.locator('#noor-live-mushaf')).toBeHidden();
 await toggle.check();await expect(page.locator('#noor-live-page-number')).toContainText('42 / 604');
 await expect(page.locator('[data-location="2:255:2"]')).toHaveAttribute('data-state','unseen');
 await expect(page.locator('#noor-live-issues')).toBeHidden();await expect(discard).toBeHidden();
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toEqual(history);
 await test.step('Recover after a native interruption and clear the session',async()=>{
 // A fresh user-initiated session is interrupted by an unsolicited native EOF.
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeFrames)).toBe(2);
 await expect(discard).toBeHidden();
 const recoveryHint=page.locator('#noor-live-recovery');
 await expect(recoveryHint).toBeHidden();
 await emit({...position(112,1,1,10),state:'acquiring',observed:[]});
 await emit({...position(112,1,1,4009),state:'ambiguous',observed:[]});
 await expect(recoveryHint).toBeHidden();
 await emit({...position(112,1,1,4010),state:'acquiring',observed:[]});
 await expect(recoveryHint).toHaveAttribute('data-kind','acquiring');
 await expect(recoveryHint).toContainText('pas encore identifié');await expect(cursor).toHaveCount(0);
 await emit(position(112,1,1,4011));await expect(page.locator('[data-location="112:1:1"]')).toHaveAttribute('data-state','current');
 await expect(recoveryHint).toBeHidden();
 await emit({...flag,id:'noor-coach-review',location:{surah:112,ayah:1,word:2},timeMs:4012});
 await emit(position(112,1,3,4013));
 await emit({...position(112,1,1,4020),state:'lost',observed:[]});
 await expect(recoveryHint).toBeHidden();
 await emit({...position(112,1,1,5520),state:'ambiguous',observed:[]});
 await expect(recoveryHint).toHaveAttribute('data-kind','recovering');
 await expect(recoveryHint).toContainText('dernier verset détecté');await expect(cursor).toHaveCount(0);
 await page.locator('#noor-live-prev').click();await expect(recoveryHint).toBeHidden();
 await page.locator('#noor-live-follow').click();await expect(recoveryHint).toHaveAttribute('data-kind','recovering');
 await page.evaluate(()=>{window.tilawaFixture.forceNativeDone=true;});
 await expect(page.locator('#tilawa-try')).toBeEnabled();await expect(toggle).toBeEnabled();
 await expect(page.locator('#noor-live-summary-status')).toContainText('Écoute interrompue');await expect(outcome).toBeHidden();
 await expect(diagnostic).toHaveJSProperty('open',false);await diagnostic.locator('summary').click();
 // The guidance threshold was reached at t=4010, but the first
 // accepted lock is t=4011. The measured duration is 4011-10=4001 ms.
 await expect(diagnostic.locator('[data-metric="initialAcquisitionMs"]')).toHaveText(new Intl.NumberFormat('fr').format(4001));
 await expect(diagnostic.locator('[data-metric="recoveries"]')).toHaveText('0');
 await expect(diagnostic.locator('[data-metric="longestRecoveryMs"]')).toHaveText('—');
 for(const key of ['micAfterMs','soundAfterMs','rereadsDone','rereadsMissed'])await expect(diagnostic.locator(`[data-metric="${key}"]`)).toHaveText(/^(—|[\d\s\u202f\u00a0]+)$/);
 await diagnostic.locator('summary').click();
 await expect(recoveryHint).toBeHidden();
 await expect(page.locator('#noor-live-summary-runs bdi')).toHaveText(['112:1']);
 await expect(page.locator('#noor-live-coach')).toHaveAttribute('data-kind','interrupted');
 await expect(bookmark).toContainText('dernier mot détecté');
 await expect(bookmark).toContainText('112:1');
 await page.locator('#noor-live-prev').click();
 await bookmark.click();
 await expect(page.locator('[data-location="112:1:3"]')).toBeFocused();
 await expect(cursor).toHaveCount(0);
 await expect(page.locator('#noor-live-summary-status')).toContainText('Écoute interrompue');
 await expect(page.locator('#noor-live-coach-action')).toContainText('112:1');
 await page.locator('#noor-live-coach-action').click();
 await expect(page.locator('[data-location="112:1:2"]')).toBeFocused();
 await expect(page.locator('[data-location="112:1:2"]')).toHaveAttribute('data-state','review');

 await expect(page.locator('[data-location="112:1:1"]')).not.toHaveAttribute('data-state','current');
 await expect(discard).toBeVisible();
 await discard.click();await expect(discard).toBeHidden();
 await expect(bookmark).toBeHidden();await expect(bookmark).toBeEmpty();
 await expect(diagnostic).toBeHidden();await expect(diagnostic.locator('[data-metric]')).toHaveCount(0);
 await expect(page.locator('#noor-live-summary')).toBeHidden();
 await expect(page.locator('#noor-live-issues')).toBeHidden();
 await expect(page.locator('#noor-live-page-number')).toContainText('604 / 604');
 await expect(page.locator('[data-location="112:1:1"]')).toHaveAttribute('data-state','unseen');
 await expect(page.locator('[data-location="112:1:2"]')).toHaveAttribute('data-state','unseen');
 await expect(page.locator('#noor-live-search')).toBeFocused();
 await expect(page.locator('#noor-live-state')).toContainText('Prêt à réciter');
 expect(await page.evaluate(()=>({starts:window.tilawaFixture.nativeStarts,requested:window.tilawaFixture.requested,bridgeReleased:window.DeenOneNativeMic.onmessage===null}))).toEqual({starts:2,requested:0,bridgeReleased:true});
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toEqual(history);
 await page.locator('#tilawa-mode').selectOption('memorization');await expect(page.locator('#noor-live-mushaf')).toBeHidden();await expect(toggle).toBeHidden();await expect(page.locator('.practice-mushaf')).toBeVisible();
 });
});

test('graphical page rejects unreviewed compatibility and corrupt bytes, while text/search remain available',async({page})=>{
 let compatible=false,corrupt=false;
 await page.addInitScript(()=>{sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language','fr');});
 await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.hostname!=='127.0.0.1')return route.abort();return graphicRoute(route,url,{compatible,corrupt})||route.continue();});
 await page.goto('/vision.html');await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());await openAllTools(page);await page.locator('#noor-live-toggle').check();
 const toggle=page.locator('#noor-live-graphic-toggle'),graphic=page.locator('#noor-live-graphic'),status=page.locator('#noor-live-graphic-status');
 await expect(toggle).toBeEnabled({timeout:20000});await toggle.check();
 await expect(status).toContainText('non validée');await expect(toggle).not.toBeChecked();await expect(graphic).toBeHidden();
 await expect(page.locator('[data-location="1:1:1"]')).toBeVisible();
 compatible=true;await toggle.check();await expect(graphic.locator('img')).toHaveAttribute('data-page','1');await expect(graphic).toBeVisible();
 corrupt=true;await page.locator('#noor-live-next').click();await expect(page.locator('#noor-live-page-number')).toContainText('2 / 604');
 await expect(status).toContainText('non validée');await expect(graphic).toBeHidden();await expect(graphic.locator('img')).toHaveCount(0);await expect(page.locator('[data-location="2:1:1"]')).toBeVisible();
 await page.locator('#noor-live-search').fill('Al-Falaq');await page.locator('#noor-live-results button').first().click();await expect(page.locator('#noor-live-page-number')).toContainText('604 / 604');
 await expect(page.locator('[data-location="113:1:1"]')).toBeVisible();
 corrupt=false;await toggle.check();await expect(graphic.locator('img')).toHaveAttribute('data-page','604');await toggle.uncheck();await expect(graphic).toBeHidden();
 for(const [lang,label] of [['fr','Page graphique'],['en','Graphical page'],['tr','Görsel sayfa'],['de','Grafische Seite'],['ar','صفحة مصورة']]){
  await page.evaluate(lang=>{document.documentElement.lang=lang;},lang);
  await expect(page.locator('#noor-live-graphic-label')).toContainText(label);
  const scrollLabels={fr:'Défilement automatique du texte',en:'Auto-scroll tracking text',tr:'Takip metnini otomatik kaydır',de:'Begleittext automatisch scrollen',ar:'تمرير نص المتابعة تلقائيًا'};
  await expect(page.locator('#noor-live-scroll-label')).toContainText(scrollLabels[lang]);
 }
});

test('multilingual named verse search and keyboard navigation select exact words without changing recognition',async({page})=>{
 await page.addInitScript(()=>{sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language','fr');});
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.goto('/vision.html');await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());await openAllTools(page);await page.locator('#noor-live-toggle').check();
 const search=page.locator('#noor-live-search');await expect(search).toBeEnabled({timeout:20000});
 await search.fill('Felak 3');await expect(page.locator('#noor-live-results button')).toHaveAttribute('data-reference','113:3');
 await search.press('ArrowDown');await expect(page.locator('#noor-live-results button')).toBeFocused();await page.locator('#noor-live-results button').press('Enter');
 await expect(page.locator('#noor-live-page-number')).toContainText('604 / 604');await expect(page.locator('[data-location="113:3:1"]')).toHaveAttribute('data-search-target','');
 await search.fill('سورة الفلق آية ٤');await search.press('Enter');
 await expect(page.locator('[data-location="113:4:1"]')).toHaveAttribute('data-search-target','');await expect(page.locator('[data-location="113:3:1"]')).not.toHaveAttribute('data-search-target','');
 const hits=page.locator('#noor-live-results button');
 // Real Arabic text search must not become an unrelated chapter prefix.
 await search.fill('الله');await expect(hits.first()).toHaveAttribute('data-reference','1:1');
 expect(await hits.count()).toBeGreaterThan(1);
 await search.press('Enter');await expect(hits.first()).toBeFocused();
 await expect(page.locator('#noor-live-page-number')).toContainText('604 / 604');
 await hits.first().press('Escape');await expect(page.locator('#noor-live-results')).toBeHidden();await expect(search).toBeFocused();
 // Partial Latin names likewise require a deliberate selection.
 await search.fill('Al-Fa');expect(await hits.count()).toBeGreaterThan(1);
 await search.press('Enter');await expect(hits.first()).toBeFocused();
 await expect(page.locator('#noor-live-page-number')).toContainText('604 / 604');
 await hits.first().press('ArrowDown');await expect(hits.nth(1)).toBeFocused();
 await expect(hits.nth(1)).toHaveAttribute('data-page','434');await hits.nth(1).press('Enter');
 await expect(page.locator('#noor-live-page-number')).toContainText('434 / 604');
 await page.locator('#noor-live-prev').click();await expect(page.locator('[data-search-target]')).toHaveCount(0);
 await search.fill('page:42');await search.press('Enter');await expect(page.locator('#noor-live-page-number')).toContainText('42 / 604');await expect(page.locator('[data-search-target]')).toHaveCount(0);
});

test('hiding the panel cancels stale loading and a canceled start cannot activate a new session',async({page})=>{
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.goto('/experiments/noor-live-mushaf/');
 await page.evaluate(async()=>{
  const module=await import('/recitation-live-panel.mjs'),anchor=document.createElement('div');
  document.body.append(anchor);
  const requests=[];
  const panel=module.mountLiveMushafPanel({anchor,loadIndex:({signal})=>new Promise(resolve=>requests.push({signal,resolve}))});
  window.noorLoadingFixture={panel,requests,loadReal:()=>module.loadLiveHafsIndex({baseURL:new URL('/vision.html',location.href).href})};
  panel.setVisible(true);
 });
 await expect.poll(()=>page.evaluate(()=>window.noorLoadingFixture.requests.length)).toBe(1);
 const canceled=await page.evaluate(async()=>{
  const {panel}=window.noorLoadingFixture,controller=new AbortController();
  const started=panel.begin(controller.signal);controller.abort();
  return await started;
 });
 expect(canceled).toBe(false);
 await page.evaluate(()=>{const {panel}=window.noorLoadingFixture;panel.setVisible(false);panel.setVisible(true);});
 await expect.poll(()=>page.evaluate(()=>window.noorLoadingFixture.requests.length)).toBe(2);
 expect(await page.evaluate(()=>window.noorLoadingFixture.requests[0].signal.aborted)).toBe(true);
 await page.evaluate(async()=>{const f=window.noorLoadingFixture;f.requests[1].resolve(await f.loadReal());});
 await expect(page.locator('#noor-live-search')).toBeEnabled({timeout:20000});
 await expect(page.locator('#noor-live-page-number')).toContainText('1 / 604');
 // Even a non-cooperative old loader completing after the new load may not
 // overwrite the verified index or surface its obsolete failure.
 await page.evaluate(()=>window.noorLoadingFixture.requests[0].resolve(null));
 await expect(page.locator('#noor-live-retry')).toBeHidden();
 await expect(page.locator('#noor-live-search')).toBeEnabled();
 expect(await page.evaluate(()=>window.noorLoadingFixture.panel.accept({type:'position',state:'locked',timeMs:1,observed:[{word:{surah:2,ayah:255,word:1},confidence:.9}]}))).toBe(false);
});

test('immersive book opens while searching, reveals the real detected page and delegates stop to the single capture',async({page},testInfo)=>{
 test.setTimeout(90000);
 await page.addInitScript(()=>{
  sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language','fr');
  window.tilawaFixture={created:0,disposed:0,stopped:0,ended:0,listening:false,finalEvents:[],requested:0,nativeStarts:0,holdNativeStart:true};
  Object.defineProperty(navigator,'mediaDevices',{value:navigator.mediaDevices});Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{window.tilawaFixture.requested++;throw Error('unexpected browser microphone');}});
  let stopped=false,frames=0;
  window.DeenOneNativeMic={onmessage:null,postMessage(raw){const q=JSON.parse(raw),state=window.tilawaFixture;const result={id:q.id,session:q.session,ok:true};if(q.type==='start'){state.nativeStarts++;stopped=false;frames=0;result.rate=16000;if(state.holdNativeStart){state.allowNativeStart=()=>{state.holdNativeStart=false;queueMicrotask(()=>this.onmessage?.({data:JSON.stringify(result)}));};return;}}if(q.type==='read'){result.done=stopped;result.pcm=!result.done&&frames++===0?'AACAAA==':'';}if(q.type==='stop'||q.type==='cancel'){stopped=true;state.nativeStopped=true;}queueMicrotask(()=>this.onmessage?.({data:JSON.stringify(result)}));}};
 });
 let unblockModel,modelRequested=false;
 const modelGate=new Promise(resolve=>{unblockModel=resolve;});
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());if(url.hostname!=='127.0.0.1')return route.abort();
  if(url.pathname.endsWith('/vendor/tilawa/v251/tilawa.mjs')){modelRequested=true;await modelGate;return route.fulfill({body:tilawa,contentType:'application/javascript'});}
  return route.continue();
 });
 await page.goto('/vision.html');await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());await openAllTools(page);
 await page.locator('#noor-live-toggle').check();const immersive=page.locator('#noor-live-immersive-toggle');
 await expect(immersive).toBeEnabled({timeout:20000});await expect(immersive).not.toBeChecked();await immersive.check();
 // Idle presentation: no inactive stop, search comes before display
 // preferences in DOM and visual order, resource actions remain accessible.
 const startControl=page.locator('#tilawa-try'),stopControl=page.locator('#tilawa-stop');
 await expect(stopControl).toBeDisabled();await expect(stopControl).toBeHidden();
 const idleGeometry=()=>page.locator('#noor-live-mushaf').evaluate(el=>{
  const search=el.querySelector('#noor-live-search'),preference=el.querySelector('#noor-live-immersive-label');
  const box=el.getBoundingClientRect(),field=search.getBoundingClientRect(),option=preference.getBoundingClientRect();
  const prepare=document.getElementById('tilawa-prepare-model').getBoundingClientRect(),check=document.getElementById('tilawa-check-cache').getBoundingClientRect();
  return {ordered:!!(search.compareDocumentPosition(preference)&Node.DOCUMENT_POSITION_FOLLOWING)&&field.bottom<=option.top+2,
   field:field.height>=49&&field.left>=box.left-2&&field.right<=box.right+2,
   resources:prepare.height>=43&&check.height>=43&&prepare.left>=0&&check.left>=0&&prepare.right<=innerWidth+2&&check.right<=innerWidth+2};
 });
 for(const lang of ['en','tr','de','ar','fr']){
  await page.evaluate(lang=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';},lang);
  await expect.poll(idleGeometry).toEqual({ordered:true,field:true,resources:true});
 }
 // Export the actual UI from the existing deterministic browser scenario.
 // Place the main action below the sticky toolbar instead of cropping it.
 await startControl.evaluate(el=>el.scrollIntoView({block:'start',behavior:'auto'}));
 await page.screenshot({path:testInfo.outputPath('noor-visual-01-rubrique-portrait.png'),animations:'disabled'});
 writeFileSync(testInfo.outputPath('noor-visual-LISEZ-MOI.txt'),[
  'Noor Al-Imene — captures du vrai design Récite intelligente',
  'Chromium, dimensions 390 × 844 et 844 × 390 (pas un Samsung physique).',
  'Les versets proviennent de la référence Hafs épinglée. Les événements vocaux sont simulés.',
  'Les captures 02 à 04 illustrent des états visuels, pas une reconnaissance vocale réelle.',
  'La capture 05 montre uniquement le bilan et le coach après une séance simulée.',
  'Aucun compte réel, microphone réel, enregistrement audio ou trafic externe.',
  '01 : rubrique; 02 : recherche du passage; 03 : lecture détectée; 04 : paysage; 05 : bilan/coach; 06 : mode léger; 07 : nouvel accueil.'
 ].join('\n')+'\n');
 const dialog=page.locator('#noor-live-immersive'),root=page.locator('#noor-live-mushaf'),book=page.locator('#noor-live-book-opening'),textPage=page.locator('#noor-live-page');
 const emit=event=>page.evaluate(e=>window.tilawaFixture.emit(e),event);
 const position=(surah,ayah,word,timeMs,state='locked')=>({type:'position',v:1,referenceVersion:'ref-v3',timeMs,state,observed:[{word:{surah,ayah,word},confidence:.9}]});
 await page.locator('#tilawa-try').click();
 try{
  await expect.poll(()=>modelRequested).toBe(true);
  await expect(dialog).not.toHaveAttribute('open','');
  await expect(page.locator('#tilawa-status')).toBeVisible();
  await expect(page.locator('#tilawa-stop')).toBeEnabled();await expect(stopControl).toBeVisible();
 }finally{unblockModel();}
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeStarts)).toBe(1);
 await expect(dialog).not.toHaveAttribute('open','');
 await expect(page.locator('#tilawa-status')).toBeVisible();
 await expect(page.locator('#tilawa-stop')).toBeEnabled();await expect(stopControl).toBeVisible();
 await page.evaluate(()=>window.tilawaFixture.allowNativeStart());
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeFrames)).toBe(1);
 await expect(dialog).toHaveAttribute('open','');await expect(root).toHaveAttribute('data-immersive-stage','searching');
 await expect(page.locator('#noor-live-state')).toContainText('Récitez maintenant');
 await expect(book).toBeVisible();await expect(textPage).toBeHidden();await expect(page.locator('#noor-live-page-number')).toBeHidden();
 await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:390,height:843});await page.setViewportSize({width:390,height:844});
 // Reduced motion: one still page of the real text, no turning leaf.
 await expect(book.locator('.noor-book-leaf-turn')).toHaveCount(0);await expect(book.locator('.noor-book-text')).not.toBeEmpty();
 const searchGeometry=()=>dialog.evaluate(el=>{
  const frame=el.getBoundingClientRect(),book=el.querySelector('#noor-live-book-opening').getBoundingClientRect();
  const state=el.querySelector('#noor-live-state').getBoundingClientRect(),stop=el.querySelector('#noor-live-immersive-stop').getBoundingClientRect();
  return {visible:book.top>=state.bottom-2&&book.bottom<=frame.bottom+2&&book.width>100,
   controls:stop.top>=frame.top-2&&stop.bottom<=frame.bottom+2&&stop.height>=43};
 });
 await expect.poll(searchGeometry).toEqual({visible:true,controls:true});
 await page.setViewportSize({width:844,height:390});await expect.poll(searchGeometry).toEqual({visible:true,controls:true});
 await page.setViewportSize({width:390,height:844});await expect.poll(searchGeometry).toEqual({visible:true,controls:true});
 await dialog.screenshot({path:testInfo.outputPath('noor-visual-02-recherche-simulee-portrait.png'),animations:'disabled'});
 await emit(position(1,1,1,10,'lost'));await expect(book).toBeVisible();await expect(textPage).toBeHidden();
 await emit(position(2,255,1,20));await expect(root).toHaveAttribute('data-immersive-stage','reading');await expect(book).toBeHidden();await expect(textPage).toBeVisible();
 await expect(page.locator('#noor-live-page-number')).toContainText('42 / 604');await expect(textPage.locator('[data-location="2:255:1"]')).toHaveAttribute('aria-current','location');
 // Test real geometry (not merely display/visibility): the tracked word
 // must fit inside the visible text region, with touch controls reachable.
 const readingGeometry=()=>dialog.evaluate(el=>{
  const frame=el.getBoundingClientRect(),text=el.querySelector('#noor-live-page');
  const box=text.getBoundingClientRect(),word=text.querySelector('[aria-current="location"]')?.getBoundingClientRect();
  const top=Math.max(frame.top,box.top+text.clientTop),bottom=Math.min(frame.bottom,box.top+text.clientTop+text.clientHeight);
  const controls=['#noor-live-immersive-stop','#noor-live-minimize','#noor-live-prev','#noor-live-next'].map(id=>el.querySelector(id).getBoundingClientRect());
  return {fit:box.bottom<=frame.bottom+2,tracked:!!word&&word.top>=top-2&&word.bottom<=bottom+2,
   touch:controls.every(r=>r.height>=43&&r.width>=43&&r.left>=frame.left-2&&r.right<=frame.right+2&&r.top>=frame.top-2&&r.bottom<=frame.bottom+2),
   visibleHeight:Math.max(0,bottom-top),viewportHeight:frame.height};
 });
 const assertReadingArea=async minimum=>{
  await expect.poll(async()=>{const r=await readingGeometry();return r.fit&&r.tracked&&r.touch&&r.visibleHeight>=r.viewportHeight*minimum;},{timeout:10000}).toBe(true);
 };
 await assertReadingArea(.60);
 expect(await dialog.evaluate(el=>el.querySelector('#noor-live-immersive-stop').getBoundingClientRect().top>=el.querySelector('#noor-live-page').getBoundingClientRect().bottom-2)).toBe(true);
 await expect(page.locator('#noor-live-locate')).toHaveCSS('background-color','rgb(239, 229, 207)');
 await expect(page.locator('#noor-live-locate bdi')).toHaveCSS('color','rgb(81, 59, 22)');
 await dialog.screenshot({path:testInfo.outputPath('noor-visual-03-lecture-simulee-portrait.png'),animations:'disabled'});
 await page.setViewportSize({width:844,height:390});
 // Still the SAME detected word: no fabricated recognition callback to refit it.
 await assertReadingArea(.50);
 await dialog.screenshot({path:testInfo.outputPath('noor-visual-04-lecture-simulee-paysage.png'),animations:'disabled'});
 for(const lang of ['en','tr','de','ar','fr']){
  await page.evaluate(lang=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';},lang);
  await assertReadingArea(.45);
 }
 await page.setViewportSize({width:390,height:844});
 await assertReadingArea(.60);
 // A27: reproduce a compact Android screen across the *whole* long verse.
 // A DOM element may be 'visible' while clipped by its dialog or display.
 await page.setViewportSize({width:360,height:780});
 await assertReadingArea(.55);
 const smallScreenGeometry=()=>dialog.evaluate(el=>{
  const frame=el.getBoundingClientRect(),text=el.querySelector('#noor-live-page');
  const box=text.getBoundingClientRect(),word=text.querySelector('[aria-current="location"]')?.getBoundingClientRect();
  const view=window.visualViewport;
  const screenTop=view?.offsetTop??0,screenBottom=screenTop+(view?.height??innerHeight);
  const left=Math.max(frame.left,box.left+text.clientLeft,0),right=Math.min(frame.right,box.left+text.clientLeft+text.clientWidth,innerWidth);
  const top=Math.max(frame.top,box.top+text.clientTop,screenTop),bottom=Math.min(frame.bottom,box.top+text.clientTop+text.clientHeight,screenBottom);
  return {fit:box.bottom<=screenBottom+1&&box.bottom<=frame.bottom+1,
   fullyVisible:!!word&&word.top>=top-.5&&word.bottom<=bottom+.5&&word.left>=left-.5&&word.right<=right+.5,
   outerStable:el.scrollTop===0,
   scroll:text.scrollTop, band:!!word&&(word.bottom<=top+(bottom-top)*.65+1||text.scrollTop>=text.scrollHeight-text.clientHeight-1)};
 });
 const words=await textPage.locator('[data-location^="2:255:"]').evaluateAll(nodes=>nodes.map(node=>Number(node.dataset.location.split(':')[2])));
 expect(words.length).toBeGreaterThan(40);
 const samples=[10,16,23,34,39,words.at(-1)];
 let time=21;
 for(const word of samples){
  await emit(position(2,255,word,time++));
  await expect(textPage.locator('[aria-current="location"]')).toHaveAttribute('data-location','2:255:'+word);
  await expect.poll(async()=>{const r=await smallScreenGeometry();return r.fit&&r.fullyVisible&&r.outerStable&&r.band;}).toBe(true);
 }
 expect((await smallScreenGeometry()).scroll).toBeGreaterThan(0);
 // The actual theme colors, not just a hardcoded palette assumption, must
 // maintain WCAG AA contrast even for the pale-reference regression.
 const measuredContrast=()=>page.locator('#noor-live-locate bdi').evaluate(ref=>{
  const channels=color=>(color.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
  const lum=color=>channels(color).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
  const a=lum(getComputedStyle(ref).color),b=lum(getComputedStyle(ref.closest('button')).backgroundColor);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
 });
 expect(await measuredContrast()).toBeGreaterThanOrEqual(4.5);
 await page.setViewportSize({width:390,height:844});
 await assertReadingArea(.60);
 await emit(position(112,1,1,30,'ambiguous'));await expect(book).toBeHidden();await expect(page.locator('#noor-live-page-number')).toContainText('42 / 604');
 await emit(position(112,1,1,40));await expect(page.locator('#noor-live-page-number')).toContainText('604 / 604');
 await page.setViewportSize({width:844,height:390});await expect(page.locator('#noor-live-immersive-stop')).toBeVisible();
 expect(await dialog.evaluate(el=>({width:el.getBoundingClientRect().width,viewport:innerWidth}))).toEqual({width:844,viewport:844});
 await assertReadingArea(.50);
 await page.locator('#noor-live-minimize').click();await expect(dialog).not.toHaveAttribute('open','');await expect(root).toBeVisible();
 const expand=page.locator('#noor-live-expand');await expect(expand).toBeVisible();
 // Reopen from a manual page, not from stale navigation: return to the
 // last actually detected verse without requesting a second microphone.
 const search=page.locator('#noor-live-search');await search.fill('2:255');await search.press('Enter');
 await expect(page.locator('#noor-live-page-number')).toContainText('42 / 604');
 await expand.click();await expect(dialog).toHaveAttribute('open','');await expect(expand).toBeHidden();
 await expect(page.locator('#noor-live-page-number')).toContainText('604 / 604');
 await expect(textPage.locator('[data-location="112:1:1"]')).toHaveAttribute('aria-current','location');
 await page.locator('#noor-live-minimize').click();await expect(dialog).not.toHaveAttribute('open','');
 expect(await page.evaluate(()=>window.tilawaFixture.nativeStarts)).toBe(1);
 await emit(position(1,1,1,50));await expect(page.locator('#noor-live-page-number')).toContainText('1 / 604');
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();await expect(page.locator('#noor-live-summary')).toBeVisible();
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeStarts)).toBe(2);await expect(dialog).toHaveAttribute('open','');
 await page.locator('#noor-live-immersive-stop').click();await expect(dialog).not.toHaveAttribute('open','');await expect(page.locator('#tilawa-try')).toBeEnabled();
 expect(await page.evaluate(()=>({nativeStarts:window.tilawaFixture.nativeStarts,webMic:window.tilawaFixture.requested,stopped:window.tilawaFixture.nativeStopped}))).toEqual({nativeStarts:2,webMic:0,stopped:true});
});

test('lightweight mode shows only real followed verses, cancels graphic work and never restarts capture',async({page})=>{
 test.setTimeout(60000);
 await page.addInitScript(()=>{
  sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language','fr');
  window.tilawaFixture={created:0,disposed:0,stopped:0,ended:0,listening:false,finalEvents:[],requested:0,nativeStarts:0};
  Object.defineProperty(navigator,'mediaDevices',{value:navigator.mediaDevices});Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{window.tilawaFixture.requested++;throw Error('unexpected browser microphone');}});
  let stopped=false,frames=0;
  window.DeenOneNativeMic={onmessage:null,postMessage(raw){const q=JSON.parse(raw),state=window.tilawaFixture;const result={id:q.id,session:q.session,ok:true};if(q.type==='start'){state.nativeStarts++;stopped=false;frames=0;result.rate=16000;}if(q.type==='read'){result.done=stopped;result.pcm=!result.done&&frames++===0?'AACAAA==':'';}if(q.type==='stop'||q.type==='cancel'){stopped=true;state.nativeStopped=true;}queueMicrotask(()=>this.onmessage?.({data:JSON.stringify(result)}));}};
 });
 let graphicRequests=0;
 await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.hostname!=='127.0.0.1')return route.abort();if(url.pathname.endsWith('/vendor/tilawa/v251/tilawa.mjs'))return route.fulfill({body:tilawa,contentType:'application/javascript'});if(url.pathname.includes('/mushaf-assets/hafs/'))graphicRequests++;return graphicRoute(route,url)||route.continue();});
 await page.goto('/vision.html');await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());await openAllTools(page);
 await page.locator('#noor-live-toggle').check();const light=page.locator('#noor-live-lightweight-toggle'),immersive=page.locator('#noor-live-immersive-toggle'),graphic=page.locator('#noor-live-graphic-toggle');
 await expect(light).toBeEnabled({timeout:20000});await expect(light).not.toBeChecked();
 const search=page.locator('#noor-live-search'),textPage=page.locator('#noor-live-page'),words=textPage.locator('.noor-live-word');
 await search.fill('2:255');await search.press('Enter');await expect(textPage).toHaveAttribute('data-text-scope','page');
 const fullCount=await words.count();
 await immersive.check();await graphic.check();await expect(page.locator('#noor-live-graphic img')).toHaveAttribute('data-page','42');
 await light.check();await expect(graphic).toBeDisabled();await expect(graphic).not.toBeChecked();await expect(immersive).toBeDisabled();await expect(immersive).not.toBeChecked();await expect(page.locator('#noor-live-graphic img')).toHaveCount(0);
 const requestsBefore=graphicRequests;
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeFrames)).toBe(1);
 await expect(page.locator('#noor-live-immersive')).not.toHaveAttribute('open','');await expect(textPage).toHaveAttribute('data-text-scope','waiting');await expect(textPage).toBeHidden();await expect(words).toHaveCount(0);
 const emit=event=>page.evaluate(e=>window.tilawaFixture.emit(e),event);
 const position=(surah,ayah,word,timeMs,state='locked')=>({type:'position',v:1,referenceVersion:'ref-v3',timeMs,state,observed:[{word:{surah,ayah,word},confidence:.9}]});
 await emit(position(2,255,1,100));await expect(textPage).toHaveAttribute('data-text-scope','verse');await expect(textPage).toBeVisible();
 await expect(words.first()).toHaveAttribute('data-location','2:255:1');await expect(words.first()).toHaveAttribute('aria-current','location');
 expect(await words.count()).toBeLessThan(fullCount);expect(await words.evaluateAll(nodes=>nodes.every(n=>n.dataset.location.startsWith('2:255:')))).toBe(true);
 expect(await textPage.evaluate(el=>el.getAnimations().length)).toBe(0);
 await emit(position(112,1,1,200));await expect(words.first()).toHaveAttribute('data-location','112:1:1');await emit(position(113,1,1,300));await expect(words.first()).toHaveAttribute('data-location','113:1:1');
 await emit(position(1,1,1,301,'lost'));await expect(words.first()).toHaveAttribute('data-location','113:1:1');await expect(textPage.locator('[aria-current="location"]')).toHaveCount(0);
 await search.fill('2:255');await search.press('Enter');await expect(textPage).toHaveAttribute('data-text-scope','page');await expect(words).toHaveCount(fullCount);
 await page.locator('#noor-live-follow').click();await expect(textPage).toHaveAttribute('data-text-scope','verse');await expect(words.first()).toHaveAttribute('data-location','113:1:1');
 await light.uncheck();await expect(textPage).toHaveAttribute('data-text-scope','page');await expect(graphic).toBeEnabled();await expect(graphic).not.toBeChecked();await expect(immersive).not.toBeChecked();
 // Switching directly to immersive during the same session opens the real
 // detected page, even after uncertainty; the user need not stop or restart.
 await immersive.check();await expect(page.locator('#noor-live-immersive')).toHaveAttribute('open','');
 await expect(page.locator('#noor-live-page-number')).toContainText('604 / 604');await expect(textPage.locator('[aria-current="location"]')).toHaveCount(0);
 await page.locator('#noor-live-minimize').click();await expect(page.locator('#noor-live-immersive')).not.toHaveAttribute('open','');await expect(page.locator('#noor-live-expand')).toBeVisible();
 await light.check();await expect(page.locator('#noor-live-expand')).toBeHidden();await expect(textPage).toHaveAttribute('data-text-scope','verse');await emit(position(1,1,1,400));await expect(words.first()).toHaveAttribute('data-location','1:1:1');
 expect(graphicRequests).toBe(requestsBefore);expect(await page.evaluate(()=>({nativeStarts:window.tilawaFixture.nativeStarts,webMic:window.tilawaFixture.requested}))).toEqual({nativeStarts:1,webMic:0});
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();await expect(page.locator('#noor-live-summary')).toBeVisible();await expect(textPage).toHaveAttribute('data-text-scope','page');
});


test('lightweight presentation preference survives reload in both directions without requesting an image',async({page},testInfo)=>{
 test.setTimeout(90000);
 await page.addInitScript(()=>{sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language','fr');});
 let graphicRequests=0;
 await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.hostname!=='127.0.0.1')return route.abort();if(url.pathname.includes('/mushaf-assets/hafs/'))graphicRequests++;return graphicRoute(route,url)||route.continue();});
 const light=page.locator('#noor-live-lightweight-toggle'),graphic=page.locator('#noor-live-graphic-toggle'),immersive=page.locator('#noor-live-immersive-toggle');
 const openPanel=async()=>{
  await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());await openAllTools(page);
  await page.locator('#noor-live-toggle').check();await expect(light).toBeEnabled({timeout:20000});
 };
 await page.goto('/vision.html');await openPanel();await expect(light).not.toBeChecked();
 await expect(light).toHaveAttribute('aria-describedby','noor-live-lightweight-hint');
 await expect(page.locator('#noor-live-lightweight-hint')).toContainText('Même moteur de reconnaissance vocale');
 await light.check();await page.reload();await openPanel();await expect(light).toBeChecked();
 await expect(page.locator('#noor-live-mushaf')).toHaveAttribute('data-lightweight','');
 await expect(graphic).toBeDisabled();await expect(graphic).not.toBeChecked();await expect(immersive).toBeDisabled();
 await expect(page.locator('#noor-live-page')).toHaveAttribute('data-text-scope','page');
 await light.evaluate(el=>el.scrollIntoView({block:'center',behavior:'auto'}));
 await page.screenshot({path:testInfo.outputPath('noor-visual-06-mode-leger.png'),animations:'disabled'});
 await light.uncheck();await page.reload();await openPanel();await expect(light).not.toBeChecked();
 await expect(graphic).toBeEnabled();await expect(graphic).not.toBeChecked();await expect(immersive).not.toBeChecked();
 expect(graphicRequests).toBe(0);
});

test('direct recitation entry requires one explicit start and opens free Mushaf after native input',async({page},testInfo)=>{
 test.setTimeout(90000);
 await page.addInitScript(()=>{
  sessionStorage.setItem('deen-opening-shown','1');
  localStorage.setItem('deen-app-language','fr');
  window.tilawaFixture={created:0,disposed:0,stopped:0,ended:0,listening:false,finalEvents:[],requested:0,nativeStarts:0};
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{window.tilawaFixture.requested++;throw Error('unexpected web microphone');}});
  let stopped=false,frames=0;
  window.DeenOneNativeMic={onmessage:null,postMessage(raw){
   const q=JSON.parse(raw),state=window.tilawaFixture,result={id:q.id,session:q.session,ok:true};
   if(q.type==='start'){state.nativeStarts++;stopped=false;frames=0;result.rate=16000;}
   if(q.type==='read'){result.done=stopped;result.pcm=!result.done&&frames++===0?'AACAAA==':'';}
   if(q.type==='stop'||q.type==='cancel'){stopped=true;state.nativeStopped=true;}
   queueMicrotask(()=>this.onmessage?.({data:JSON.stringify(result)}));
  }};
 });
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());if(url.hostname!=='127.0.0.1')return route.abort();
  if(url.pathname.endsWith('/vendor/tilawa/v251/tilawa.mjs'))return route.fulfill({body:tilawa,contentType:'application/javascript'});
  return graphicRoute(route,url)||route.continue();
 });
 await page.goto('/vision.html');
 await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());
 const quick=page.locator('#noor-quick-start'),dialog=page.locator('#noor-live-immersive');
 await expect(quick).toBeEnabled();
 await expect(quick).toBeInViewport();
 await expect(quick).toContainText('Commencer à réciter');
 // The first viewport must contain the microphone, both microphone choices and
 // the three destinations, without the legacy header ahead of them.
 const landingGeometry=()=>page.evaluate(()=>{
  const toolbar=document.querySelector('#deen-page-toolbar').getBoundingClientRect(),nav=document.querySelector('#deen-bottom-nav').getBoundingClientRect();
  const visible=id=>{const r=document.getElementById(id).getBoundingClientRect();return r.height>=44&&r.top>=Math.max(0,toolbar.bottom)-1&&r.bottom<=Math.min(nav.top,innerHeight)+1&&r.left>=0&&r.right<=innerWidth+1;};
  return {legacy:document.querySelector('#self-training .practice-head').getBoundingClientRect().height,start:visible('noor-quick-start'),microphones:visible('recite-mic-noor')&&visible('recite-mic-classic'),tiles:visible('recite-go-memorize')&&visible('recite-go-today')&&visible('recite-go-reports')};
 });
 await expect.poll(landingGeometry).toEqual({legacy:0,start:true,microphones:true,tiles:true});
 await page.screenshot({path:testInfo.outputPath('noor-visual-07-nouvel-accueil.png'),animations:'disabled'});
 await page.setViewportSize({width:360,height:780});
 await expect.poll(landingGeometry).toEqual({legacy:0,start:true,microphones:true,tiles:true});
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>window.tilawaFixture.nativeStarts)).toBe(0);
 await expect(page.locator('#noor-quick-stop')).toBeHidden();
 // The three former modes are now direct destinations; none opens the microphone.
 await page.locator('#recite-go-memorize').click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-surah')).toBeVisible();
 await page.locator('#deen-page-back').click();
 await page.locator('#recite-go-today').click();
 await expect(page.locator('#deen-review-plan')).toHaveAttribute('open','');
 await page.locator('#deen-page-back').click();
 await expect(quick).toBeInViewport();
 expect(await page.evaluate(()=>window.tilawaFixture.nativeStarts)).toBe(0);
 await expect(quick).toContainText('Commencer à réciter');
 await quick.click();
 await expect(page.locator('#noor-live-toggle')).toBeChecked();
 await expect(page.locator('#tilawa-mode')).toHaveValue('reading');
 await expect(dialog).toHaveAttribute('open','',{timeout:30000});
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeFrames)).toBe(1);
 await page.evaluate(()=>window.tilawaFixture.emit({type:'position',v:1,referenceVersion:'ref-v3',timeMs:100,state:'locked',observed:[{word:{surah:2,ayah:255,word:10},confidence:.9}]}));
 await expect(page.locator('#noor-live-page-number')).toContainText('42 / 604');
 await page.locator('#noor-live-immersive-stop').click();
 await expect(quick).toBeEnabled();
 await expect(dialog).not.toHaveAttribute('open','');
 await expect(page.locator('#noor-quick-stop')).toBeHidden();
 await expect(page.locator('#recite-result')).toBeVisible();
 await expect(page.locator('#noor-live-summary')).toBeVisible();
 await expect(page.locator('#noor-live-immersive-toggle')).not.toBeChecked();
 expect(await page.evaluate(()=>({nativeStarts:window.tilawaFixture.nativeStarts,webMic:window.tilawaFixture.requested}))).toEqual({nativeStarts:1,webMic:0});
 await page.locator('#recite-result-home').click();
 await expect(quick).toBeInViewport();
 await openAllTools(page);
 await expect(page.locator('#tilawa-mode')).toBeVisible();
 await expect(page.locator('#tilawa-mode option[value="memorization"]')).toHaveCount(1);
});

test('cancel an unacknowledged Android start, then retry only the previous-recorder release condition',async({page})=>{
 test.setTimeout(90000);
 await page.addInitScript(()=>{
  sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language','fr');
  window.tilawaFixture={created:0,disposed:0,stopped:0,ended:0,listening:false,finalEvents:[],requested:0,nativeStarts:0,nativeCancels:0,nativeOpened:0,retriedSameToken:false};
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{window.tilawaFixture.requested++;throw Error('unexpected web microphone');}});
  let stopped=false,frames=0,staleStart,releasingToken;
  window.DeenOneNativeMic={onmessage:null,postMessage(raw){
   const q=JSON.parse(raw),state=window.tilawaFixture,result={id:q.id,session:q.session,ok:true};
   const send=value=>queueMicrotask(()=>this.onmessage?.({data:JSON.stringify(value)}));
   if(q.type==='start'){
    state.nativeStarts++;stopped=false;frames=0;result.rate=16000;
    if(state.nativeStarts===1){staleStart=result;return;} // Cancelled Android start never replies.
    if(staleStart){send(staleStart);staleStart=null;} // Old token arrives during the new start.
    if(state.nativeStarts===2){releasingToken=q.session;send({...result,ok:false,error:'releasing'});return;}
    state.retriedSameToken=q.session===releasingToken;state.nativeOpened++;
   }
   if(q.type==='read'){result.done=stopped;result.pcm=!result.done&&frames++===0?'AACAAA==':'';}
   if(q.type==='stop'||q.type==='cancel'){stopped=true;if(q.type==='cancel')state.nativeCancels++;}
   send(result);
  }};
 });
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());if(url.hostname!=='127.0.0.1')return route.abort();
  if(url.pathname.endsWith('/vendor/tilawa/v251/tilawa.mjs'))return route.fulfill({body:tilawa,contentType:'application/javascript'});
  return graphicRoute(route,url)||route.continue();
 });
 await page.goto('/vision.html');
 await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());
 const start=page.locator('#noor-quick-start'),stop=page.locator('#noor-quick-stop'),dialog=page.locator('#noor-live-immersive');
 await expect(start).toBeEnabled();
 await start.click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeStarts)).toBe(1);
 // The book is already open, but never invites to recite before the microphone.
 await expect(dialog).toHaveAttribute('open','');await expect(page.locator('#noor-live-mushaf')).toHaveAttribute('data-opening','');
 await expect(page.locator('#noor-live-state')).not.toContainText('Récitez maintenant');
 await page.locator('#noor-live-immersive-stop').click();
 await expect(dialog).not.toHaveAttribute('open','');
 await expect(start).toBeEnabled();
 await expect.poll(()=>page.evaluate(()=>window.DeenOneNativeMic.onmessage===null),{timeout:1500}).toBe(true);
 expect(await page.evaluate(()=>window.tilawaFixture.nativeCancels)).toBe(1);
 await start.click();
 await expect(dialog).toHaveAttribute('open','',{timeout:30000});
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeFrames)).toBe(1);
 await page.evaluate(()=>window.tilawaFixture.emit({type:'position',v:1,referenceVersion:'ref-v3',timeMs:100,state:'locked',observed:[{word:{surah:112,ayah:1,word:1},confidence:.9}]}));
 await expect(page.locator('#noor-live-page-number')).toContainText('604 / 604');
 await page.locator('#noor-live-immersive-stop').click();
 await expect(start).toBeEnabled();
 expect(await page.evaluate(()=>({starts:window.tilawaFixture.nativeStarts,opened:window.tilawaFixture.nativeOpened,sameToken:window.tilawaFixture.retriedSameToken,webMic:window.tilawaFixture.requested,bridgeReleased:window.DeenOneNativeMic.onmessage===null}))).toEqual({starts:3,opened:1,sameToken:true,webMic:0,bridgeReleased:true});
});

test('hung native inference stops quick recitation without another microphone or a completed result',async({page})=>{
 test.setTimeout(90000);
 // Simulate an SDK promise that never resolves, without changing production SDK.
 const hungTilawa=tilawa.replace('state.nativeFirst=samples[0];','state.nativeFirst=samples[0]; await new Promise(()=>{});');
 expect(hungTilawa).not.toBe(tilawa);
 await page.addInitScript(()=>{
  sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language','fr');
  window.tilawaFixture={created:0,disposed:0,stopped:0,ended:0,listening:false,finalEvents:[],requested:0,nativeStarts:0};
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{window.tilawaFixture.requested++;throw Error('unexpected web microphone');}});
  let stopped=false,frames=0;
  window.DeenOneNativeMic={onmessage:null,postMessage(raw){
   const q=JSON.parse(raw),state=window.tilawaFixture,result={id:q.id,session:q.session,ok:true};
   if(q.type==='start'){state.nativeStarts++;stopped=false;frames=0;result.rate=16000;}
   if(q.type==='read'){result.done=stopped;result.pcm=!result.done&&frames++===0?'AACAAA==':'';}
   if(q.type==='stop'||q.type==='cancel'){stopped=true;state.nativeStopped=true;}
   queueMicrotask(()=>this.onmessage?.({data:JSON.stringify(result)}));
  }};
 });
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());if(url.hostname!=='127.0.0.1')return route.abort();
  if(url.pathname.endsWith('/vendor/tilawa/v251/tilawa.mjs'))return route.fulfill({body:hungTilawa,contentType:'application/javascript'});
  return graphicRoute(route,url)||route.continue();
 });
 await page.goto('/vision.html');await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());
 const start=page.locator('#noor-quick-start'),dialog=page.locator('#noor-live-immersive');
 await start.click();
 await expect(dialog).toHaveAttribute('open','',{timeout:30000});
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeFrames)).toBe(1);
 await expect(start).toBeEnabled({timeout:20000});
 await expect(dialog).not.toHaveAttribute('open','');
 await expect(page.locator('#noor-quick-status')).toContainText('L’analyse audio ne suit plus le rythme');
 await expect(page.locator('#noor-quick-stop')).toBeHidden();
 await expect(page.locator('#noor-live-review-outcome')).toBeHidden();
 expect(await page.evaluate(()=>({nativeStarts:window.tilawaFixture.nativeStarts,webMic:window.tilawaFixture.requested,stopped:window.tilawaFixture.nativeStopped,bridgeReleased:window.DeenOneNativeMic.onmessage===null}))).toEqual({nativeStarts:1,webMic:0,stopped:true,bridgeReleased:true});
});
