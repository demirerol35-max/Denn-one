const {test,expect}=require('@playwright/test');
const {prepareHomeBoundary}=require('./fixtures/home-test-clock.cjs');
// Node 22 loads these synchronous ES modules via require; Playwright's dynamic
// import transform can otherwise introduce CommonJS exports into ESM.

const times={Fajr:'06:00',Sunrise:'07:30',Dhuhr:'12:00',Asr:'15:00',Maghrib:'17:00',Isha:'19:00'};
async function openHome(page,{language='fr',now='2026-12-04T10:59:58Z',offset=0,staleCore=false}={}){
 await page.clock.install({time:new Date(now)});
 await page.addInitScript(({language,offset})=>{
  sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language',language);localStorage.setItem('deen-hijri-offset',String(offset));
  localStorage.setItem('deen-home-location-mode','manual');localStorage.setItem('deen-prayer-location',JSON.stringify({city:'Mulhouse',country:'FR',method:'12'}));
 },{language,offset});
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.hostname==='127.0.0.1'){
   if(staleCore&&u.pathname.endsWith('/recitation-core.mjs')&&!u.searchParams.has('shell'))
    return r.fulfill({contentType:'application/javascript',body:"export const RECITATION_BUILD='V1';"});
   return r.continue();
  }
  if(u.hostname==='api.aladhan.com'){
   if(u.pathname.includes('calendar'))return r.abort();
   let d=u.pathname.match(/\d{2}-\d{2}-\d{4}/)?.[0];
   if(!d)d=await page.evaluate(()=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris'}).format(new Date()).replaceAll('/','-'));
   return r.fulfill({json:{code:200,data:{timings:times,date:{gregorian:{date:d}},meta:{timezone:'Europe/Paris'}}}});
  }
  if(u.hostname==='api.alquran.cloud'){
   const n=Number(u.pathname.match(/\/surah\/(\d+)/)?.[1]||112);
   const ayahs=Array.from({length:7},(_,i)=>({number:i+1,numberInSurah:i+1,text:'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',page:1}));
   if(u.pathname.endsWith('/surah'))return r.fulfill({json:{code:200,data:Array.from({length:114},(_,i)=>({number:i+1,name:'سورة '+(i+1),englishName:'Surah '+(i+1),numberOfAyahs:7}))}});
   return r.fulfill({json:{code:200,data:{number:n,name:'سورة '+n,englishName:'Surah '+n,ayahs}}});
  }
  return r.abort();
 });
 await page.goto('/vision.html');
 await expect(page.locator('#deen-home-universes .deen-universe-card')).toHaveCount(6);
 await expect(page.locator('#home-prayer-times .prayer-item')).toHaveCount(5);
}
async function openHomeBeforeBoundary(page,{now,ready=async()=>{}}){
 await prepareHomeBoundary(page,now,async setupTime=>{
  await openHome(page,{now:setupTime});
  await ready();
 });
}
test('old HTTP-cached core cannot hide the direct recitation shortcuts after a web update',async({page})=>{
 const errors=[],cores=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{const u=new URL(r.url());if(u.pathname.endsWith('/recitation-core.mjs'))cores.push(u.searchParams.get('shell'));});
 await openHome(page,{staleCore:true});
 const shortcuts=page.locator('.noor-quick button');
 await expect(shortcuts).toHaveCount(4);
 await expect(shortcuts.first()).toHaveText('Récite toi-même');
 await shortcuts.first().click();
 await expect(page.locator('#self-training')).toBeVisible();
 await expect(page.locator('#noor-coach-open')).toBeVisible();
 expect(cores.length).toBeGreaterThan(0);
 expect(cores.every(v=>/^V\d+$/.test(v))).toBe(true);
 expect(new Set(cores).size).toBe(1);
 expect(errors).toEqual([]);
});
for(const language of ['fr','en','tr','de','ar'])test(`home, six universes and bottom navigation: ${language}`,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await openHome(page,{language});
 await expect(page.locator('html')).toHaveAttribute('dir',language==='ar'?'rtl':'ltr');
 await expect(page.locator('#deen-welcome')).toHaveAttribute('data-friday','true');
 const clock=await page.locator('#makkah-date').innerText();expect(clock).toMatch(/2026|٢٠٢٦/);
 await expect(page.locator('#deen-welcome-title')).not.toContainText('Selam');
 const groups=page.locator('#deen-home-universes .deen-universe-card');
 for(let i=0;i<6;i++){
  const trigger=groups.nth(i).locator('.deen-universe-trigger');
  await trigger.click();
  const dialog=page.locator('dialog.deen-universe-dialog[open]');
  await expect(dialog).toHaveCount(1);
  await expect(dialog.locator('h2')).not.toBeEmpty();
  const buttons=dialog.locator('.deen-universe-links > button');
  const count=await buttons.count();
  if(i===3){expect(count).toBe(0);await expect(dialog.locator('.deen-catalog-entry')).toHaveCount(9);}
  await dialog.locator(':scope > button').click();
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  for(let j=0;j<count;j++){
   await trigger.click();
   await buttons.nth(j).click();
   await expect(page.locator('#home')).toBeHidden();
   await expect(dialog).toHaveCount(0);
   await page.locator('#deen-bottom-nav button').nth(0).click();
   await expect(page.locator('#home')).toBeVisible();
  }
 }
 for(const [i,id] of ['home','prayer','quran','community'].entries()){
  await page.locator('#deen-bottom-nav button').nth(i).click();await expect(page.locator('#'+id)).toBeVisible();await expect(page.locator('#deen-bottom-nav button').nth(i)).toHaveAttribute('aria-current','page');
 }
 await page.locator('#deen-bottom-nav button').nth(4).click();await expect(page.locator('#deen-main-tabs')).toHaveClass(/deen-menu-open/);
 await page.locator('#deen-drawer-close').click();await expect(page.locator('#deen-bottom-nav')).toBeVisible();
 expect(errors).toEqual([]);
});
test('name, next prayer, highlight and countdown switch at the prayer instant',async({page})=>{
 // Deliberately consume longer than the old two-second setup window.
 await openHomeBeforeBoundary(page,{now:'2026-12-04T10:59:58Z',ready:()=>page.clock.runFor(3500)});await expect(page.locator('#home-next-prayer')).toContainText('Dhuhr');
 await page.clock.runFor(3000);await expect(page.locator('#home-next-prayer')).toContainText('Asr');
 await expect(page.locator('#home-prayer-times .next')).toContainText('Asr');await expect(page.locator('#home-prayer-countdown')).toContainText('02:59:');
});
test('after Isha uses tomorrow actual Fajr',async({page})=>{
 await openHomeBeforeBoundary(page,{now:'2026-12-04T17:59:58Z'});await expect(page.locator('#home-next-prayer')).toContainText('Icha');await page.clock.runFor(3000);
 await expect(page.locator('#home-next-prayer')).toContainText('Fajr demain');await expect(page.locator('#home-prayer-countdown')).toBeVisible();
});
for(const [now,occasion] of [['2027-02-08T12:00:00Z','ramadan'],['2027-03-09T12:00:00Z','eid-fitr'],['2027-05-16T12:00:00Z','eid-adha']])test(`configured calendar celebration: ${occasion}`,async({page})=>{
 await openHome(page,{now});await expect(page.locator('#deen-welcome')).toHaveAttribute('data-occasion',occasion);
 await page.evaluate(()=>{localStorage.setItem('deen-hijri-offset','-2');window.dispatchEvent(new Event('deen-hijri-offset-changed'))});
 await expect(page.locator('#deen-welcome')).not.toHaveAttribute('data-occasion',occasion);
});
test('Friday Al-Kahf opens surah 18',async({page})=>{
 await openHome(page);await page.locator('#deen-occasion button').filter({hasText:'Al-Kahf'}).click();await expect(page.locator('#quran')).toBeVisible();await expect(page.locator('#surah')).toHaveValue('18');
});
test('local midnight updates Friday and Hijri date without a reload',async({page})=>{
 await openHomeBeforeBoundary(page,{now:'2026-12-03T22:59:58Z',ready:()=>page.clock.runFor(3500)});await expect(page.locator('#deen-welcome')).toHaveAttribute('data-friday','false');
 const before=await page.locator('#hijri-today').innerText();await page.clock.runFor(4000);
 await expect(page.locator('#deen-welcome')).toHaveAttribute('data-friday','true');await expect(page.locator('#hijri-today')).not.toHaveText(before);
});

test('saved home layout survives reload',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>localStorage.setItem('deen-home-layout-v1',JSON.stringify([{id:'prayers',on:true},{id:'clock',on:false},{id:'universes',on:true}])));
 await page.reload();
 await expect(page.locator('.makkah-clock-card')).toBeHidden();
 await expect(page.locator('.prayer-home')).toBeVisible();
});
test('personal greeting requires authentication',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>{localStorage.setItem('deen-one-local-profile-v1',JSON.stringify({name:'Testeur'}));window.dispatchEvent(new Event('deen-profile-updated'))});
 await expect(page.locator('#deen-welcome-title')).not.toContainText('Testeur');
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('deen-auth-state',{detail:{user:{id:'test-user'}}})));
 await expect(page.locator('#deen-welcome-title')).toContainText('Testeur');
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('deen-auth-state',{detail:{user:null}})));
 await expect(page.locator('#deen-welcome-title')).not.toContainText('Testeur');
});
test('home resume opens saved Quran surah',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>{localStorage.setItem('deen-quran-view-position',JSON.stringify({s:18,a:3}));document.documentElement.lang='en';document.documentElement.lang='fr'});
 await expect(page.locator('#deen-home-resume')).toContainText('18');
 await page.locator('#deen-home-resume').click();
 await expect(page.locator('#quran')).toBeVisible();
 await expect(page.locator('#surah')).toHaveValue('18');
});

test('visible daily card follows the shared catalogue, language and local midnight',async({page})=>{
 await openHomeBeforeBoundary(page,{now:'2026-12-03T22:59:58Z',ready:()=>expect(page.locator('#deen-daily-reflection p')).not.toBeEmpty()});
 const before=await page.locator('#deen-daily-reflection p').innerText();
 await page.clock.runFor(4000);
 await expect(page.locator('#deen-daily-reflection p')).not.toHaveText(before);
 for(const language of ['fr','en','tr','de','ar']){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},language);
  const expected=await page.evaluate(async l=>(await import('./home-daily.mjs')).homeDaily({language:l}).message,language);
  await expect(page.locator('#deen-daily-reflection p')).toHaveText(expected);
  await expect(page.locator('#deen-daily-reflection')).toHaveAttribute('dir',language==='ar'?'rtl':'ltr');
  await expect(page.locator('#deen-welcome-wish')).toBeHidden();
 }
});

test('visible seasonal card honors calendar adjustments immediately',async({page})=>{
 await openHome(page,{now:'2027-03-09T12:00:00Z'});
 await expect(page.locator('#deen-occasion')).toHaveAttribute('data-kind','eid');
 await expect(page.locator('#deen-occasion>strong')).toContainText('Fitr');
 await page.evaluate(()=>{localStorage.setItem('deen-hijri-offset','-2');window.dispatchEvent(new Event('deen-hijri-offset-changed'))});
 await expect(page.locator('#deen-occasion')).toHaveAttribute('data-kind','ramadan');
 await expect(page.locator('#deen-occasion>strong')).toHaveText('Ramadan');
});

for(const theme of ['light','dark','royal','red'])test(`readable mobile home and keyboard dialogs: ${theme}`,async({page})=>{
 await page.addInitScript(t=>localStorage.setItem('deen-app-theme',t),theme);
 await openHome(page);
 for(const language of ['fr','en','tr','de','ar']){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},language);
  await page.setViewportSize({width:320,height:780});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const welcome=await page.locator('#deen-welcome').boundingBox();
  const header=await page.locator('body>header').boundingBox();
  expect(welcome.y).toBeGreaterThanOrEqual(header.y+header.height);
  const clockColors=await page.locator('#makkah-digital').evaluate(el=>({fg:getComputedStyle(el).color,bg:getComputedStyle(el.closest('.makkah-clock-card')).backgroundImage}));
  expect(clockColors.fg).toBe('rgb(255, 255, 255)');
  expect(clockColors.bg).toContain('gradient');
  const trigger=page.locator('.deen-universe-trigger').first();await trigger.click();
  const dialog=page.locator('dialog[open]');await expect(dialog).toBeVisible();
  expect((await dialog.boundingBox()).width).toBeLessThanOrEqual(320);
  await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(trigger).toBeFocused();
 }
});

test.describe('offline home',()=>{
 test.use({serviceWorkers:'allow'});
 test('daily text, styles and modules survive an offline reload',async({page,context})=>{
  await openHome(page);
  await page.evaluate(async()=>{
   const registration=await navigator.serviceWorker.register('./service-worker.js');await navigator.serviceWorker.ready;
   if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
  });
  await expect.poll(()=>page.evaluate(async()=>{
   const names=await caches.keys(),cache=await caches.open(names.find(n=>n.startsWith('deen-one-shell-v')));
   return (await Promise.all(['spiritual-progress.mjs','prayer-journal.mjs','recitation-core.mjs','recitation-capture.mjs','recitation-model-prep.mjs','home-reflections.mjs','home-daily.mjs','home-reflection-view.mjs','home-visual.css','discover-art.mjs','discover-view.mjs','discover-content.mjs','discover-news.mjs','discover-photos.mjs','discover-live.mjs','discover.css','duas-view.mjs','duas-preferences.mjs','duas-daily.mjs','duas-audio.mjs','duas.css'].map(p=>cache.match('./'+p)))).every(Boolean);
  })).toBe(true);
  const text=await page.locator('#deen-daily-reflection p').innerText();
  await expect(page.locator('#deen-discover .discover-rail .discover-art[data-art=makkah]')).toHaveCount(1);
  await context.setOffline(true);await page.reload();
  await expect(page.locator('#deen-daily-reflection p')).toHaveText(text);
  await expect(page.locator('#deen-discover .discover-rail .discover-art[data-art=makkah]')).toHaveCount(1);
  await expect(page.locator('#deen-home-universes .deen-universe-card')).toHaveCount(6);
  expect(await page.locator('#makkah-digital').evaluate(el=>getComputedStyle(el).color)).toBe('rgb(255, 255, 255)');
  // The Hafiz memory and its adaptive calendar work without any network.
  expect(await page.evaluate(async()=>{
   localStorage.setItem('deen-hafiz-schedule-v1','adaptive90');
   const core=await import('/recitation-core.mjs'),{saveResult}=await import('/hafiz-history-storage.mjs'),{readHafizMemoryPlan}=await import('/hafiz-memory-plan.mjs');
   await import('/hafiz-memory-ui.mjs');
   const end=Date.now()-3*86400000,counts=[4,2,4,5],a=new core.RecitationAttempt({id:'offline',now:end-1000,surah:112,counts,from:2,to:2,mode:'memorization'});
   for(const word of [1,2]){const w={surah:112,ayah:2,word};a.position({type:'position',state:'locked',expected:w,observed:[{word:w}]});}
   const saved=saveResult(localStorage,a.finish('stopped',end)),plan=readHafizMemoryPlan(localStorage,{current:{surah:112,counts}});
   for(const k of ['deen-hafiz-schedule-v1','deen-hafiz-memory-v1',core.HISTORY_KEY])localStorage.removeItem(k);
   return [saved,plan.schedule,plan.summary.tracked,plan.catchUp.due];
  })).toEqual([true,'adaptive90',1,1]);
  // So does the personal Khatm programme, page index included.
  expect(await page.evaluate(async()=>{
   const plan=await import('/khatm-plan.mjs'),{khatmTodayText}=await import('/khatm-plan-ui.mjs'),today='2027-01-04';
   plan.saveKhatmTarget(localStorage,{today,duration:30});plan.saveKhatmGoal(localStorage,{max:12});
   plan.confirmKhatmPages(localStorage,{from:1,to:4,today});
   const index=await (await fetch('data/recitation-live-page-index.json')).json(),near=plan.dueOnPages(index,[{surah:2,ayah:30,due:true}],[{from:5,to:12}]);
   const text=khatmTodayText('fr',plan.readKhatmProgram(localStorage,{today}));
   for(const k of [plan.KHATM_GOAL_KEY,plan.KHATM_LOG_KEY,plan.KHATM_DAY_KEY,'deen-quran-plan-pages','deen-quran-plan-start','deen-quran-reading-plan'])localStorage.removeItem(k);
   return [text,near[0].page];
  })).toEqual(['Lecture du jour (Khatm) : 4 / 12 pages.',6]);
  await page.locator('#noor-progress-open').click();
  await expect(page.locator('#noor-progress [data-metric=pages] dd')).toHaveText('0 / 604');
 });
});

test('discovery rail is compact, localized, date-aware and does not embed external streams',async({page})=>{
 await page.setViewportSize({width:320,height:780});
 await openHome(page,{now:'2026-12-09T12:00:00Z'});
 const panel=page.locator('#deen-discover');
 await expect(panel).toBeVisible();
 await expect(panel.locator('.discover-card')).toHaveCount(8);
 await expect(panel.locator('.discover-rail .discover-art')).toHaveCount(8);
 await expect(panel.locator('.discover-rail .discover-art[data-art=makkah]')).toHaveCount(1);
 await expect(panel.locator('.discover-rail .discover-art[data-art=madinah]')).toHaveCount(1);
 await expect(panel.locator('.discover-rail .discover-art[aria-hidden=true]')).toHaveCount(8);
 await expect(panel.locator('.discover-art image,.discover-art use,.discover-art foreignObject')).toHaveCount(0);
 await expect(panel.locator('iframe,video')).toHaveCount(0);
 await expect(panel.locator('.discover-card[data-kind=hadith]')).toHaveCount(1);
 await expect(panel.locator('.discover-card[data-kind=knowledge]')).toHaveCount(1);
 await expect(panel.locator('.discover-auto')).toHaveAttribute('aria-pressed','false');
 await panel.locator('.discover-auto').click();
 await expect(panel.locator('.discover-auto')).toHaveAttribute('aria-pressed','true');
 await panel.locator('.discover-auto').click();
 await expect(panel.locator('.discover-card[data-kind=news]')).toContainText('Quba');
 await panel.locator('.discover-news summary').click();
 await expect(panel.locator('.discover-refresh')).toBeEnabled();
 await expect(panel.locator('.discover-article')).toHaveCount(5);
 await expect(panel.locator('.discover-article').first()).toContainText('Période concernée');
 await expect(panel.locator('.discover-article').first()).toContainText('Source consultée le');
 for(const [lang,title] of [['fr','Découvrir et s’informer'],['en','Discover and stay informed'],['tr','Keşfet ve bilgilen'],['de','Entdecken und informieren'],['ar','اكتشف وتابع الأخبار']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(panel.locator('h2')).toHaveText(title);
  await expect(panel).toHaveAttribute('dir',lang==='ar'?'rtl':'ltr');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 }
 await page.evaluate(()=>{document.documentElement.lang='fr';document.documentElement.dir='ltr'});
 await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
 await page.evaluate(()=>window.dispatchEvent(new Event('deen-local-day-changed')));
 await expect(panel.locator('.discover-card[data-kind=news]')).toContainText('Aucune actualité récente vérifiée');
 await expect(panel.locator('.discover-article')).toHaveCount(5);
});

test('editorial news refresh updates and withdraws articles without reloading the app',async({page})=>{
 await openHome(page,{now:'2026-12-09T12:00:00Z'});
 const panel=page.locator('#deen-discover'),refresh=panel.locator('.discover-refresh');
 await panel.locator('.discover-news summary').click();
 await expect(refresh).toBeEnabled();
 const seed=await page.evaluate(async()=>({version:1,revision:1,updated:'2026-12-09',items:(await import('./discover-content.mjs')).NEWS}));
 let next={...seed,revision:100,items:[seed.items[1]]};
 let offline=false;
 await page.route('**/data/discover-news.json',route=>offline?route.abort():route.fulfill({json:next}));
 await refresh.click();
 await expect(panel.locator('.discover-article')).toHaveCount(1);
 await expect(panel.locator('.discover-card[data-kind=news]')).toContainText('Fréquentation');
 await expect(refresh).toBeEnabled();
 next={...seed,revision:101,items:[]};
 await refresh.click();
 await expect(panel.locator('.discover-article')).toHaveCount(0);
 await expect(panel.locator('.discover-card[data-kind=news]')).toContainText('Aucune actualité récente vérifiée');
 await expect(refresh).toBeEnabled();
 offline=true;
 await refresh.click();
 await expect(panel.locator('[role=status]')).toContainText('actualisation indisponible');
 await expect(panel.locator('.discover-article')).toHaveCount(0);
});

test('news search and archive filters work locally and survive language changes',async({page})=>{
 await openHome(page,{now:'2026-12-09T12:00:00Z'});
 const panel=page.locator('#deen-discover');
 await panel.locator('.discover-news summary').click();
 await expect(panel.locator('.discover-refresh')).toBeEnabled();
 const search=panel.locator('#deen-news-search'),filter=panel.locator('#deen-news-filter'),visible=panel.locator('.discover-article:visible');
 await search.fill('frequentation');
 await expect(visible).toHaveCount(1);
 await expect(visible.first()).toContainText('Fréquentation');
 await search.fill('xyz-aucun-article');
 await expect(visible).toHaveCount(0);
 await expect(panel).toContainText('Aucun article correspondant.');
 await search.fill('');
 await filter.selectOption('archive');
 await expect(visible).toHaveCount(0);
 await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
 await page.evaluate(()=>window.dispatchEvent(new Event('deen-local-day-changed')));
 await expect(filter).toHaveValue('archive');
 await expect(visible).toHaveCount(5);
 await filter.selectOption('recent');
 await expect(visible).toHaveCount(0);
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});
 await expect(filter).toHaveValue('recent');
 await expect(panel.locator('label[for=deen-news-search]')).toContainText('البحث في الأخبار');
 await filter.selectOption('all');
 await expect(visible).toHaveCount(5);
});

test('magazine presents illustrated articles and a local accessible reader',async({page})=>{
 await openHome(page,{now:'2026-12-09T12:00:00Z'});
 await page.setViewportSize({width:320,height:780});
 const panel=page.locator('#deen-discover'),feature=panel.locator('.discover-card[data-kind=news]'),reader=panel.locator('.discover-reader');
 await expect(feature).toHaveAttribute('data-featured','true');
 await feature.locator('.discover-read').click();
 await expect(reader).toBeVisible();
 await expect(reader.locator('h2')).toContainText('Quba');
 await expect(reader.locator('[data-art=quba]')).toHaveCount(1);
 await expect(reader).toContainText('Résumé rédactionnel');
 await expect(reader.locator('a.discover-link')).toHaveAttribute('href',/spa\.gov\.sa/);
 await page.keyboard.press('Escape');
 await expect(reader).not.toBeVisible();
 await expect(feature.locator('.discover-read')).toBeFocused();
 await panel.locator('.discover-news summary').click();
 await expect(panel.locator('.discover-refresh')).toBeEnabled();
 await expect(panel.locator('.discover-article .discover-art')).toHaveCount(5);
 const yemen=panel.locator('.discover-article[data-article-id=unesco-20261125-yemen]');
 await yemen.locator('.discover-read').click();
 await expect(reader.locator('[data-art=heritage]')).toHaveCount(1);
 await expect(reader.locator('h2')).toContainText('Yémen');
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});
 await expect(reader).toHaveAttribute('dir','rtl');
 await expect(reader.locator('h2')).toContainText('اليمن');
 expect(await reader.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await reader.locator('.discover-reader-close').click();
 await expect(reader).not.toBeVisible();
});

test('magazine keeps licensed photo credits and local art when third-party images fail',async({page})=>{
 await openHome(page,{now:'2026-12-09T12:00:00Z'});
 const panel=page.locator('#deen-discover'),feature=panel.locator('.discover-card[data-kind=news]');
 const photo=feature.locator('.discover-photo');
 await expect(photo).toHaveAttribute('data-photo','quba');
 // Simulate a successful load with a local fixture, then verify the error path.
 await photo.locator('img').evaluate(img=>{Object.defineProperty(img,'naturalWidth',{configurable:true,value:320});img.hidden=false;img.dispatchEvent(new Event('load'))});
 await expect(photo).toHaveAttribute('data-loaded','true');
 await expect(photo.locator('figcaption')).toBeVisible();
 await expect(photo.locator('img')).toHaveAttribute('referrerpolicy','no-referrer');
 await expect(photo.locator('figcaption')).toContainText('MrSalmon2');
 await expect(photo.locator('figcaption a').first()).toHaveAttribute('href','https://creativecommons.org/licenses/by-sa/4.0/');
 await photo.locator('img').evaluate(img=>img.dispatchEvent(new Event('error')));
 await expect(photo.locator('svg')).toBeVisible();
 await expect(photo.locator('img')).toBeHidden();
 await expect(photo.locator('figcaption')).toBeHidden();
});

test('official video player requires explicit activation, uses fixed host and unloads on close',async({page})=>{
 await openHome(page,{now:'2026-12-09T12:00:00Z'});
 let requests=0;
 await page.route('https://www.youtube-nocookie.com/**',route=>{requests++;return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Player fixture</title><p>Fixture only</p>'})});
 const panel=page.locator('#deen-discover'),dialog=panel.locator('.discover-live-dialog');
 await expect(panel.locator('iframe')).toHaveCount(0);
 const watches=panel.locator('.discover-watch');await expect(watches).toHaveCount(2);
 await watches.first().click();
 await expect(dialog).toBeVisible();await expect(dialog.locator('iframe')).toHaveCount(0);expect(requests).toBe(0);
 await expect(dialog).toContainText('publicités');
 await dialog.locator('.discover-live-activate').click();
 await expect(dialog.locator('iframe')).toHaveAttribute('src','https://www.youtube-nocookie.com/embed/eC4LfEVxvKg?autoplay=0&playsinline=1&controls=1&rel=0');
 await expect.poll(()=>requests).toBe(1);
 await page.keyboard.press('Escape');
 await expect(dialog.locator('iframe')).toHaveCount(0);
 await expect(dialog).not.toBeVisible();
 await watches.last().click();await dialog.locator('.discover-live-activate').click();
 await expect(dialog.locator('iframe')).toHaveAttribute('src',/Rs7St51oDDc/);
 await page.evaluate(()=>{document.documentElement.lang='tr'});
 await expect(dialog).not.toBeVisible();await expect(dialog.locator('iframe')).toHaveCount(0);
});


async function expectedDuaTopics(){
 const {DAILY_DUAS}=require('../duas-daily.mjs');
 const {EXTRA_DUAS}=require('../duas-view.mjs');
 const legacy=[['20:114','knowledge'],['2:201','wellbeing'],['7:23','forgiveness'],['2:250','patience'],['14:41','family']];
 return new Map([...legacy,...[...EXTRA_DUAS,...DAILY_DUAS].map(item=>[item.ref,item.topic])]);
}
async function expectDuaCategory(section,topic){
 const expected=[...await expectedDuaTopics()].filter(([,value])=>topic==='all'||value===topic).map(([ref])=>ref).sort();
 expect(expected.length).toBeGreaterThan(0);
 await expect(section.locator('.deen-dua-entry:visible')).toHaveCount(expected.length);
 await expect.poll(()=>section.locator('.deen-dua-entry:visible').evaluateAll(cards=>cards.map(card=>card.dataset.duaRef).sort())).toEqual(expected);
}
async function expectDuaAudioButtons(section){
 const {DUA_RECORDINGS}=require('../duas-audio.mjs');
 const refs=Object.keys(DUA_RECORDINGS).sort();
 await expect(section.locator('.deen-dua-listen')).toHaveCount(refs.length);
 await expect.poll(()=>section.locator('.deen-dua-listen').evaluateAll(buttons=>buttons.map(button=>button.closest('.deen-dua-entry').dataset.duaRef).sort())).toEqual(refs);
}

test('invocation library preserves existing cards and offers multilingual search and filters',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const section=page.locator('#duas'),rows=section.locator('.deen-dua-entry');
 await expect(section).toBeVisible();await expect(rows).toHaveCount((require('../duas-preferences.mjs')).DUA_REFS.length);
 const search=section.locator('#deen-duas-search'),category=section.locator('#deen-duas-category');
 await search.fill('parents');
 await expect(section.locator('[data-dua-ref="14:41"]')).toBeVisible();
 await category.selectOption('family');
 await expect(section.locator('[data-dua-ref="14:41"]')).toBeVisible();
 await expect(section.locator('.deen-dua-entry:visible:not([data-dua-topic="family"])')).toHaveCount(0);
 await search.fill('zzzzzz');
 await expect(section.locator('.deen-dua-entry:visible')).toHaveCount(0);
 await expect(section.locator('#deen-duas-tools [role=status]')).toContainText('Aucune invocation');
 await section.locator('#deen-duas-tools button').click();
 await expect(section.locator('.deen-dua-entry:visible')).toHaveCount((require('../duas-preferences.mjs')).DUA_REFS.length);
 await search.fill('زدني علما');
 await expect(section.locator('[data-dua-ref="20:114"]')).toBeVisible();
 await expect(section.locator('[data-dua-ref="20:114"] .deen-dua-copy')).toHaveCount(1);
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});
 await expect(section.locator('label[for=deen-duas-search]')).toContainText('ابحث عن دعاء');
 await expect(search).toHaveValue('زدني علما');
 await page.setViewportSize({width:320,height:780});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('invocation source excerpts and clipboard feedback are localized',async({page})=>{
 await openHome(page,{language:'tr'});
 await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const section=page.locator('#duas'),card=section.locator('[data-dua-ref="21:87"]');
 await expect(card).toBeVisible();
 await expect(card.locator('h3')).toHaveText('Yunus peygamberin duası');
 await expect(card.locator('.deen-dua-source')).toHaveCount(0);await expect(card.locator('.deen-dua-open-verse')).toHaveText('Noor Al-Imene’da oku');
 await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__duaCopied=text}}})});
 await card.locator('.deen-dua-copy').click();
 await expect(card.locator('.deen-dua-copy')).toHaveText('✓ Kopyalandı');
 expect(await page.evaluate(()=>window.__duaCopied)).toContain('21:87');
 await page.clock.runFor(1900);
 await expect(card.locator('.deen-dua-copy')).toHaveText('Duayı kopyala');
 await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied')}}})});
 await card.locator('.deen-dua-copy').click();
 await expect(card.locator('.deen-dua-copy')).toHaveText('Kopyalama kullanılamıyor');
});

test('invocation phonetics and favorites remain usable after reload',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const section=page.locator('#duas'),card=section.locator('[data-dua-ref="20:114"]');
 await expect(card).toBeVisible();
 await expect(card.locator('.deen-dua-phonetic')).toBeHidden();
 await section.locator('#deen-duas-latin').check();
 await expect(card.locator('.deen-dua-phonetic')).toHaveText('Rabbi zidnī ʿilmā');
 await card.locator('.deen-dua-favorite').click();
 await expect(card.locator('.deen-dua-favorite')).toHaveAttribute('aria-pressed','true');
 await section.locator('#deen-duas-favorites').check();
 await expect(section.locator('.deen-dua-entry:visible')).toHaveCount(1);
 await page.reload();
 await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 await expect(card.locator('.deen-dua-favorite')).toHaveAttribute('aria-pressed','true');
 await section.locator('#deen-duas-favorites').check();
 await card.locator('.deen-dua-favorite').click();
 await expect(section.locator('.deen-dua-entry:visible')).toHaveCount(0);
 await expect(section.locator('#deen-duas-tools [role=status]')).toContainText('Aucune invocation');
 await section.locator('#deen-duas-tools button').click();
 await expect(section.locator('.deen-dua-entry:visible')).toHaveCount((require('../duas-preferences.mjs')).DUA_REFS.length);
});

test('daily invocations show separate hadith provenance and filter by daily circumstances',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const section=page.locator('#duas'),filter=section.locator('#deen-duas-category');
 const {DAILY_DUAS}=require('../duas-daily.mjs');
 await expect(section.locator('[data-dua-type="hadith"]')).toHaveCount(DAILY_DUAS.filter(item=>!item.compilation).length);
 await expect(section.locator('[data-dua-type="compilation"]')).toHaveCount(DAILY_DUAS.filter(item=>item.compilation).length);
 await expect(section.locator('[data-dua-type="quran"]')).toHaveCount((require('../duas-preferences.mjs')).DUA_REFS.filter(ref=>/^\d+:\d+$/.test(ref)).length);
 await filter.selectOption('mosque');
 await expectDuaCategory(section,'mosque');
 for(const ref of ['muslim:713a-enter','muslim:713a-exit','bukhari:614-adhan'])await expect(section.locator('[data-dua-ref="'+ref+'"]')).toBeVisible();
 const card=section.locator('[data-dua-ref="muslim:713a-enter"]');
 await expect(card.locator('.note')).toContainText('Sahih Muslim 713a');
 await expect(card.locator('.deen-dua-source')).toHaveAttribute('href','https://sunnah.com/muslim:713a');
 await card.locator('.deen-dua-favorite').click();
 await section.locator('#deen-duas-favorites').check();
 await expect(section.locator('.deen-dua-entry:visible')).toHaveCount(1);
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});
 await expect(card.locator('.note')).toContainText('صحيح مسلم');
 await expect(card.locator('.deen-dua-favorite')).toHaveAttribute('aria-pressed','true');
});

test('Quranic duas navigate to the existing reference reader without starting audio',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const section=page.locator('#duas'),card=section.locator('[data-dua-ref="20:114"]');
 await expect(section.locator('.deen-dua-open-verse')).toHaveCount((require('../duas-preferences.mjs')).DUA_REFS.filter(ref=>/^\d+:\d+$/.test(ref)).length);
 await expect(section.locator('[data-dua-type="hadith"] .deen-dua-open-verse, [data-dua-type="compilation"] .deen-dua-open-verse')).toHaveCount(0);
 await expect(section.locator('[data-dua-type="quran"] a[href*="quran.com"]')).toHaveCount(0);
 await expect(section.locator('[data-dua-type="quran"] .deen-dua-source')).toHaveCount(0);
 await expect(card.locator('.deen-dua-open-verse')).toHaveText('Lire dans Noor Al-Imene');
 await page.evaluate(()=>{const form=document.getElementById('quran-reference-search');form.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();window.__duaReference=form.querySelector('input').value},{capture:true,once:true});});
 await card.locator('.deen-dua-open-verse').click();
 await expect(page.locator('#quran')).toBeVisible();
 expect(await page.evaluate(()=>window.__duaReference)).toBe('20:114');
});

test('licensed invocation audio is opt-in and removed when leaving the section',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const section=page.locator('#duas'),card=section.locator('[data-dua-ref="bukhari:6325-wake"]');
 await expectDuaAudioButtons(section);
 await expect(section.locator('audio')).toHaveCount(0);
 await card.locator('.deen-dua-listen').click();
 const audio=card.locator('audio');
 await expect(audio).toHaveAttribute('src','https://audio.opendua.org/hisn/v0.0.3/OD-001.mp3');
 await expect(audio).toHaveAttribute('preload','none');
 expect(await audio.evaluate(el=>el.autoplay)).toBe(false);
 await expect(card.locator('.deen-dua-audio-credit')).toContainText('Muhammad Jumah for OpenDua');
 await expect(card.locator('.deen-dua-audio-credit a').first()).toHaveAttribute('href','https://opendua.org/licence/audio');
 await card.locator('.deen-dua-listen').click();
 await expect(section.locator('audio')).toHaveCount(0);
 await card.locator('.deen-dua-listen').click();
 const protection=section.locator('[data-dua-ref="muslim:2708a-stay"]');
 await protection.locator('.deen-dua-listen').click();
 await expect(card.locator('audio')).toHaveCount(0);
 await expect(protection.locator('audio')).toHaveAttribute('src','https://audio.opendua.org/hisn/v0.0.3/OD-216.mp3');
 const quran=section.locator('[data-dua-ref="2:201"]');
 await quran.locator('.deen-dua-listen').click();
 await expect(protection.locator('audio')).toHaveCount(0);
 await expect(quran.locator('audio')).toHaveAttribute('src','https://audio.opendua.org/hisn/v0.0.3/OD-235.mp3');
 await page.evaluate(()=>document.querySelector('[data-tab="quran"]').click());
 await expect(section.locator('audio')).toHaveCount(0);
});

test('downloaded dua audio reopens locally without network and can be deleted',async({page,context})=>{
 await openHome(page);
 const url='https://audio.opendua.org/hisn/v0.0.3/OD-001.mp3';let requests=0;
 await page.route(url,route=>{requests++;return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'audio/mpeg'},body:Buffer.from([73,68,51,3,0,0,0,0,0,0])})});
 await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const card=page.locator('#duas [data-dua-ref="bukhari:6325-wake"]');
 await card.locator('.deen-dua-listen').click();
 await expect(card.locator('.deen-dua-download')).toHaveText('Télécharger pour écouter hors connexion');
 await card.locator('.deen-dua-download').click();
 await expect(card.locator('.deen-dua-download')).toHaveText('Supprimer le téléchargement');
 await expect(card.locator('audio')).toHaveAttribute('src',/^blob:/);
 await expect.poll(()=>page.evaluate(async u=>!!(await (await caches.open('deen-dua-audio-v1')).match(u)),url)).toBe(true);
 await card.locator('.deen-dua-listen').click();
 await page.reload();
 await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const before=requests;await context.setOffline(true);
 await card.locator('.deen-dua-listen').click();
 await expect(card.locator('audio')).toHaveAttribute('src',/^blob:/);
 await expect(card.locator('.deen-dua-download')).toHaveText('Supprimer le téléchargement');
 expect(requests).toBe(before);
 await card.locator('.deen-dua-download').click();
 await expect(card.locator('.deen-dua-download')).toHaveText('Télécharger pour écouter hors connexion');
 await expect.poll(()=>page.evaluate(async u=>!!(await (await caches.open('deen-dua-audio-v1')).match(u)),url)).toBe(false);
 await context.setOffline(false);
});

test('daily praise offers the matched single-phrase recording and reference',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const card=page.locator('#duas [data-dua-ref="muslim:2691-praise"]');
 await expect(card).toBeVisible();await expect(card.locator(':scope > p.note')).toHaveText(/Sahih Muslim 2691/);
 await expect(card.locator('p:not(.note)').first()).toContainText('cent fois');
 await card.locator('.deen-dua-listen').click();
 await expect(card.locator('audio')).toHaveAttribute('src','https://audio.opendua.org/hisn/v0.0.3/OD-254.mp3');
});


test('V76 anger and Yunus audio are opt-in and mutually exclusive',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const section=page.locator('#duas'),anger=section.locator('[data-dua-ref="bukhari:6115-anger"]'),yunus=section.locator('[data-dua-ref="21:87"]');
 await expect(section.locator('audio')).toHaveCount(0);
 await anger.locator('.deen-dua-listen').click();
 await expect(anger.locator('audio')).toHaveAttribute('src','https://audio.opendua.org/hisn/v0.0.3/OD-193.mp3');
 await yunus.locator('.deen-dua-listen').click();
 await expect(anger.locator('audio')).toHaveCount(0);
 await expect(yunus.locator('audio')).toHaveAttribute('src','https://audio.opendua.org/hisn/v0.0.3/OD-124.mp3');
 await expect(section.locator('audio')).toHaveCount(1);
});


test('health category shows every sourced invocation in the app',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const section=page.locator('#duas');await section.locator('#deen-duas-category').selectOption('health');
 await expectDuaCategory(section,'health');
 for(const ref of ['bukhari:5743-healing','muslim:2739-blessings','muslim:2202-pain'])await expect(section.locator('[data-dua-ref="'+ref+'"]')).toBeVisible();
 const card=section.locator('[data-dua-ref="bukhari:5743-healing"]');await expect(card).toBeVisible();await expect(card.locator('.deen-dua-source')).toHaveAttribute('href','https://sunnah.com/bukhari:5743');
 const {DUA_RECORDINGS}=require('../duas-audio.mjs');await expect(card.locator('.deen-dua-listen')).toHaveCount(Object.hasOwn(DUA_RECORDINGS,'bukhari:5743-healing')?1:0);
});


test('V78 morning remembrance displays three repetitions and opt-in audio',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const section=page.locator('#duas');await section.locator('#deen-duas-category').selectOption('morning');
 const card=section.locator('[data-dua-ref="muslim:2726a-morning"]');await expectDuaCategory(section,'morning');await expect(card).toContainText('trois répétitions');await expect(card.locator('audio')).toHaveCount(0);await card.locator('.deen-dua-listen').click();await expect(card.locator('audio')).toHaveAttribute('src','https://audio.opendua.org/hisn/v0.0.3/OD-094.mp3');
});


test('V79 evening and bedtime categories show distinct sourced entries',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const section=page.locator('#duas'),filter=section.locator('#deen-duas-category');
 await filter.selectOption('evening');await expectDuaCategory(section,'evening');
 const evening=section.locator('[data-dua-ref="muslim:2723a-evening"]');await expect(evening).toBeVisible();await expect(evening.locator('.deen-dua-source')).toHaveAttribute('href','https://sunnah.com/muslim:2723a');
 const night=section.locator('[data-dua-ref="muslim:2723c-night"]');await expect(night).toBeVisible();await expect(night.locator('.deen-dua-source')).toHaveAttribute('href','https://sunnah.com/muslim:2723c');
 await filter.selectOption('sleep');await expect(section.locator('[data-dua-ref="bukhari:6311-surrender"]')).toBeVisible();await expect(section.locator('[data-dua-ref="bukhari:6320-bed"]')).toBeVisible();await expect(evening).toBeHidden();await expect(night).toBeHidden();
});


test('V80 manual dhikr counter persists, caps, undoes and resets independently',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const section=page.locator('#duas'),morning=section.locator('[data-dua-ref="muslim:2726a-morning"] .deen-dhikr-panel'),praise=section.locator('[data-dua-ref="muslim:2691-praise"] .deen-dhikr-panel');
 await expect(section.locator('.deen-dhikr-panel')).toHaveCount(3);
 await expect(morning.locator('output')).toHaveText('0 / 3');
 for(let i=0;i<3;i++)await morning.locator('.deen-dhikr-add').click();
 await expect(morning.locator('output')).toHaveText('3 / 3');await expect(morning.locator('.deen-dhikr-add')).toBeDisabled();
 await praise.locator('.deen-dhikr-add').click();
 await page.reload();await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 await expect(morning.locator('output')).toHaveText('3 / 3');await expect(praise.locator('output')).toHaveText('1 / 100');
 await morning.locator('.deen-dhikr-undo').click();await expect(morning.locator('output')).toHaveText('2 / 3');
 page.once('dialog',dialog=>dialog.accept());await morning.locator('.deen-dhikr-reset').click();
 await expect(morning.locator('output')).toHaveText('0 / 3');await expect(praise.locator('output')).toHaveText('1 / 100');
 await page.clock.setSystemTime(new Date('2026-12-05T12:00:00Z'));await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect(praise.locator('output')).toHaveText('0 / 100');
});


test('V81 Tasbih series switch independently and persist after reload',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="tasbih"]').click());
 const panel=page.locator('#deen-tasbih'),count=panel.locator('output'),mode=panel.locator('select');
 await expect(panel).toHaveAttribute('open','');await expect(count).toHaveText('0 / 33');
 await panel.locator('.deen-tasbih-add').click();await expect(count).toHaveText('1 / 33');
 await mode.selectOption('prayer99');await expect(count).toHaveText('0 / 33');await expect(panel.locator('a')).toHaveAttribute('href','https://sunnah.com/muslim:597a');
 await mode.selectOption('free');await panel.locator('.deen-tasbih-add').click();await expect(count).toHaveText('1');await expect(panel.locator('progress')).toBeHidden();
 await page.reload();await page.evaluate(()=>document.querySelector('[data-tab="tasbih"]').click());await expect(panel).toHaveAttribute('open','');
 await expect(mode).toHaveValue('free');await expect(count).toHaveText('1');await mode.selectOption('prayer34');await expect(count).toHaveText('1 / 33');
 await panel.locator('.deen-tasbih-undo').click();await expect(count).toHaveText('0 / 33');await mode.selectOption('free');await expect(count).toHaveText('1');
});


test('V82 Tasbih immersive dialog shares the same counter, closes with Escape and keeps local optional haptics',async({page})=>{
 await page.addInitScript(()=>{window.__tasbihVibrations=[];Object.defineProperty(navigator,'vibrate',{configurable:true,value:pattern=>{window.__tasbihVibrations.push(pattern);return true}})});
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="tasbih"]').click());
 const panel=page.locator('#deen-tasbih'),dialog=page.locator('#deen-tasbih-dialog');
 await expect(panel).toHaveAttribute('open','');await panel.locator('.deen-tasbih-add').click();expect(await page.evaluate(()=>window.__tasbihVibrations)).toEqual([]);
 await panel.locator('.deen-tasbih-haptic input').check();await panel.locator('.deen-tasbih-expand').click();
 await expect(dialog).toBeVisible();await expect(dialog.locator('output')).toHaveText('1 / 33');await dialog.locator('.deen-tasbih-add').click();
 await expect(dialog.locator('output')).toHaveText('2 / 33');expect(await page.evaluate(()=>window.__tasbihVibrations)).toEqual([12]);
 await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();await expect(panel.locator('output')).toHaveText('2 / 33');await expect(panel.locator('.deen-tasbih-expand')).toBeFocused();
 await page.reload();await page.evaluate(()=>document.querySelector('[data-tab="tasbih"]').click());await expect(panel).toHaveAttribute('open','');await expect(panel.locator('.deen-tasbih-haptic input')).toBeChecked();
 await expect(panel.locator('output')).toHaveText('2 / 33');await panel.locator('.deen-tasbih-expand').click();await dialog.locator('.deen-tasbih-close').click();await expect(panel.locator('output')).toBeVisible();
});


test('V83 optional morning and evening lists persist choices and clear only daily checks',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="dhikr-routines"]').click());
 const panel=page.locator('#deen-dhikr-routines'),morning=panel.locator('[data-routine-period="morning"]'),evening=panel.locator('[data-routine-period="evening"]'),ref='muslim:2691-praise';
 await expect(panel).toHaveAttribute('open','');await expect(morning.locator('output')).toHaveText('Lu aujourd’hui : 0 / 2');await expect(evening.locator('output')).toHaveText('Lu aujourd’hui : 0 / 1');
 await morning.locator('.deen-routine-settings summary').click();await morning.locator('.deen-routine-choices input[data-routine-ref="'+ref+'"]').check();
 await morning.locator('.deen-routine-items input[data-routine-ref="'+ref+'"]').check();await expect(morning.locator('output')).toHaveText('Lu aujourd’hui : 1 / 3');await expect(evening.locator('output')).toHaveText('Lu aujourd’hui : 0 / 1');
 await page.reload();await page.evaluate(()=>document.querySelector('[data-tab="dhikr-routines"]').click());await expect(panel).toHaveAttribute('open','');await expect(morning.locator('output')).toHaveText('Lu aujourd’hui : 1 / 3');
 await page.clock.setSystemTime(new Date('2026-12-05T12:00:00Z'));await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect(morning.locator('output')).toHaveText('Lu aujourd’hui : 0 / 3');await expect(morning.locator('.deen-routine-items input[data-routine-ref="'+ref+'"]')).not.toBeChecked();
 await expect(page.locator('#duas .deen-dua-entry')).toHaveCount((require('../duas-preferences.mjs')).DUA_REFS.length);
});


test('V84 Dhikr reminders are explicitly unsupported in a normal browser',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="dhikr-reminders"]').click());const panel=page.locator('#deen-dhikr-reminders');
 await expect(panel).toHaveAttribute('open','');await expect(panel.locator('[role="status"]')).toContainText('application Android');await expect(panel.locator('.deen-dhikr-reminder-controls')).toBeHidden();
});
test('V84 native reminder controls save independent local times and show permission status',async({page})=>{
 await page.addInitScript(()=>{window.__dhikrRequests=[];const plan={language:'fr',morning:{enabled:false,time:'07:00'},evening:{enabled:false,time:'19:00'}};window.DeenOneDhikr={postMessage(raw){const r=JSON.parse(raw);window.__dhikrRequests.push(r);if(r.type==='save')Object.assign(plan,r.payload);queueMicrotask(()=>this.onmessage({data:JSON.stringify({id:r.id,ok:true,allowed:false,exact:true,scheduled:true,plan})}))}}});
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="dhikr-reminders"]').click());const panel=page.locator('#deen-dhikr-reminders');
 await expect(panel).toHaveAttribute('open','');await expect(panel.locator('[role="status"]')).toHaveText('Rappels désactivés');
 const row=panel.locator('.deen-dhikr-reminder-row').first();await row.locator('input[type=checkbox]').check();await row.locator('input[type=time]').fill('06:30');await panel.locator('button').click();
 await expect(panel.locator('[role="status"]')).toContainText('Notifications bloquées');
 expect(await page.evaluate(()=>window.__dhikrRequests.at(-1).payload)).toEqual({language:'fr',morning:{enabled:true,time:'06:30'},evening:{enabled:false,time:'19:00'}});
});


test('V86 forgiveness audio is opt-in and carries the correct source',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());const card=page.locator('#duas [data-dua-ref="bukhari:834-pardon"]');await expect(card.locator('audio')).toHaveCount(0);await card.locator('.deen-dua-listen').click();await expect(card.locator('audio')).toHaveAttribute('src','https://audio.opendua.org/hisn/v0.0.3/OD-057.mp3');await expect(card.locator('.deen-dua-audio-credit a').last()).toHaveAttribute('href','https://opendua.org/dua/after-the-final-tash-ahhud-and-before-ending-the-prayer-3');
});


test('V87 prayers during worship are distinct from after-prayer invocations',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());const section=page.locator('#duas'),filter=section.locator('#deen-duas-category');
 await filter.selectOption('inprayer');await expectDuaCategory(section,'inprayer');
 for(const ref of ['muslim:484a-bowing','muslim:487a-holiness','muslim:486-prostration','muslim:588a-refuge'])await expect(section.locator('[data-dua-ref="'+ref+'"]')).toBeVisible();
 await expect(section.locator('[data-dua-ref="muslim:591-peace"]')).toBeHidden();await filter.selectOption('prayer');await expect(section.locator('[data-dua-ref="muslim:591-peace"]')).toBeVisible();await expect(section.locator('[data-dua-ref="muslim:484a-bowing"]')).toBeHidden();
});


test('V88 daily life and nature filters retain their specific sourced cards',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());const section=page.locator('#duas'),filter=section.locator('#deen-duas-category');
 await filter.selectOption('everyday');await expectDuaCategory(section,'everyday');
 const home=section.locator('[data-dua-ref="muslim:2018a-home"]');await expect(home).toBeVisible();await expect(home.locator('.deen-dua-source')).toHaveAttribute('href','https://sunnah.com/muslim:2018a');
 await filter.selectOption('nature');await expectDuaCategory(section,'nature');await expect(home).toBeHidden();await expect(section.locator('[data-dua-ref="bukhari:1032-rain"]')).toBeVisible();await expect(section.locator('[data-dua-ref="muslim:899b-wind"]')).toBeVisible();
});


test('all invocation categories match the complete reference catalogue, including future additions',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());const section=page.locator('#duas'),filter=section.locator('#deen-duas-category');
 const topics=[...new Set((await expectedDuaTopics()).values())];await expect(filter.locator('option')).toHaveCount(topics.length+1);
 for(const topic of topics){await filter.selectOption(topic);await expectDuaCategory(section,topic)}
 await filter.selectOption('all');await expectDuaCategory(section,'all');
});


// Node 22 loads this synchronous ESM catalogue without evaluating any browser code.
// Give every reference its own test budget as the catalogue grows.
for(const ref of require('../duas-preferences.mjs').DUA_REFS.filter(ref=>/^\d+:\d+$/.test(ref))){
 test('Quranic invocation opens its exact internal verse: '+ref,async({page})=>{
  await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());const section=page.locator('#duas');
  await page.evaluate(()=>{window.__internalVerseRefs=[];const form=document.getElementById('quran-reference-search');form.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();window.__internalVerseRefs.push(form.querySelector('input').value)},{capture:true})});
  const card=section.locator('[data-dua-ref="'+ref+'"]');await expect(card.locator(':scope > .note')).toContainText(ref);await card.locator('.deen-dua-open-verse').click();await expect(page.locator('#quran')).toBeVisible();
  expect(await page.evaluate(()=>window.__internalVerseRefs)).toEqual([ref]);
  await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
  const {DAILY_DUAS}=require('../duas-daily.mjs');
  await expect(section.locator('[data-dua-type="hadith"] .deen-dua-source')).toHaveCount(DAILY_DUAS.filter(item=>!item.compilation).length);
  await expect(section.locator('[data-dua-type="compilation"] .deen-dua-source')).toHaveCount(DAILY_DUAS.filter(item=>item.compilation).length);
 });
}


test('V90 ablution, family and prayer entries retain internal cards and hadith references',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());const section=page.locator('#duas'),filter=section.locator('#deen-duas-category');
 for(const [topic,ref,source] of [['purification','muslim:234a-ablution','muslim:234a'],['family','bukhari:141-spouses','bukhari:141'],['inprayer','muslim:770-nightprayer','muslim:770'],['prayer','bukhari:6330-gifts','bukhari:6330']]){await filter.selectOption(topic);await expectDuaCategory(section,topic);const card=section.locator('[data-dua-ref="'+ref+'"]');await expect(card).toBeVisible();await expect(card.locator('.deen-dua-source')).toHaveAttribute('href','https://sunnah.com/'+source);await expect(card.locator('.arabic')).not.toBeEmpty()}
});


test('Hisn compilation cards retain explicit source type, exact references and all catalogued audio',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());const section=page.locator('#duas');
 const {DAILY_DUAS}=require('../duas-daily.mjs'),{DUA_RECORDINGS}=require('../duas-audio.mjs');
 const items=DAILY_DUAS.filter(item=>item.compilation);expect(items.length).toBeGreaterThanOrEqual(30);
 await expect(section.locator('[data-dua-type="compilation"]')).toHaveCount(items.length);
 const rendered=await section.locator('[data-dua-type="compilation"]').evaluateAll(cards=>cards.map(card=>({ref:card.dataset.duaRef,arabic:card.querySelector('.arabic')?.textContent,href:card.querySelector('.deen-dua-source')?.getAttribute('href'),note:card.querySelector('.note')?.textContent,internalVerse:!!card.querySelector('.deen-dua-open-verse')})));
 const byRef=new Map(rendered.map(item=>[item.ref,item]));expect(byRef.size).toBe(items.length);
 for(const item of items){const card=byRef.get(item.ref);expect(card).toBeDefined();expect(card.arabic).toBe(item.arabic);expect(card.href).toBe('https://sunnah.com/'+item.source);expect(card.note).toContain('Hisn al-Muslim');expect(card.internalVerse).toBe(false);expect(DUA_RECORDINGS[item.ref]).toBeDefined();}
 const first=section.locator('[data-dua-ref="'+items[0].ref+'"]');await first.locator('.deen-dua-favorite').click();await section.locator('#deen-duas-favorites').check();await expect(section.locator('.deen-dua-entry:visible')).toHaveCount(1);await expect(first).toBeVisible();
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});await expect(first.locator(':scope > .note')).toContainText('حصن المسلم');
});


test('divine names panel searches, translates and preserves Quran sources and existing invocation cards',async({page})=>{await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="allah-names"]').click());const section=page.locator('#duas'),panel=page.locator('#allah-names #deen-allah-names');await expect(panel).toHaveAttribute('open','');await expect(panel.locator('.deen-allah-name')).toHaveCount(99);await expect(panel.locator('[data-source-type="quran"]')).toHaveCount(81);await expect(panel.locator('[data-source-type="sunnah"]')).toHaveCount(16);await expect(panel.locator('[data-source-type="secondary"]')).toHaveCount(2);await expect(panel.locator('[data-name-id="shafi"] a')).toHaveAttribute('href','https://sunnah.com/bukhari:5675');await expect(panel.locator('[data-name-id="rahman"] a')).toHaveAttribute('href','https://quran.com/59/22');await panel.locator('input').fill('Ar-Raḥmān');await expect(panel.locator('.deen-allah-name')).toHaveCount(1);await expect(panel.locator('[data-name-id="rahman"]')).toBeVisible();await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});await expect(panel.locator('summary')).toContainText('أسماء الله الحسنى');await expect(panel.locator('[data-name-id="rahman"]')).toContainText('وسعت رحمته الخلق');await expect(section.locator('.deen-dua-entry')).toHaveCount(require('../duas-preferences.mjs').DUA_REFS.length);});


test('Qudsi study panel displays 40 distinct summaries, filters and full-source links',async({page})=>{await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="qudsi"]').click());const section=page.locator('#duas'),panel=page.locator('#qudsi #deen-qudsi-hadiths');await expect(panel).toHaveAttribute('open','');await expect(panel.locator('.deen-qudsi-card')).toHaveCount(40);await expect(panel.locator('[data-qudsi-id="1"] a')).toHaveAttribute('href','https://sunnah.com/qudsi40:1');await expect(panel.locator('[data-qudsi-id="40"] a')).toHaveAttribute('href','https://sunnah.com/qudsi40:40');await panel.locator('select').selectOption('justice');await expect(panel.locator('[data-qudsi-id="20"]')).toBeVisible();await expect(panel.locator('[data-qudsi-id="1"]')).toHaveCount(0);await panel.locator('select').selectOption('all');await panel.locator('input').fill('réconciliation');await expect(panel.locator('[data-qudsi-id="20"]')).toBeVisible();await panel.locator('input').fill('');await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});await expect(panel.locator('summary')).toContainText('الأحاديث القدسية الأربعون');await expect(panel.locator('[data-qudsi-id="1"] h3')).toContainText('الرحمة الإلهية');await expect(section.locator('.deen-dua-entry')).toHaveCount(require('../duas-preferences.mjs').DUA_REFS.length);});


test('offline prayer learning navigation renders ablutions, diagrams, prayer units and Arabic language',async({page})=>{await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="prayer-learning"]').click());const panel=page.locator('#deen-prayer-learning');await expect(panel).toHaveAttribute('open','');await expect(panel.locator('.deen-lesson-card')).toHaveAttribute('data-lesson-id','intention');await expect(panel.locator('svg[role="img"]')).toHaveCount(1);await panel.locator('#deen-lesson-next').click();await expect(panel.locator('.deen-lesson-card')).toHaveAttribute('data-lesson-id','hands');await panel.locator('#deen-lesson-mode').selectOption('prayer');await panel.locator('#deen-lesson-prayer').selectOption('Maghrib');const {prayerLessonPlan}=require('../duas-view.mjs');const plan=prayerLessonPlan('prayer','Maghrib');for(let i=0;i<plan.length;i++){await expect(panel.locator('.deen-lesson-card')).toHaveAttribute('data-lesson-id',plan[i].id);await expect(panel.locator('.deen-lesson-card')).toHaveAttribute('data-rakat',String(plan[i].rakat));if(i<plan.length-1)await panel.locator('#deen-lesson-next').click();}await expect(panel.locator('#deen-lesson-next')).toBeDisabled();await panel.locator('#deen-lesson-mode').selectOption('tips');await panel.locator('#deen-lesson-next').click();await expect(panel.locator('.deen-lesson-card a')).toHaveAttribute('href','https://sunnah.com/muslim:684a');await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});await expect(panel.locator('summary')).toContainText('تعلم الصلاة');await expect(panel.locator('.deen-lesson-card h3')).toContainText('الصلاة الفائتة');await expect(page.locator('#prayer-learning')).toBeVisible();await expect(page.locator('#arabic')).toBeHidden();await expect(page.locator('#prayer-learning #deen-prayer-learning')).toHaveCount(1);await expect(panel).toHaveAttribute('open','');});


test('prayer recitations show complete Fatiha and final tashahhud with matched audio controls',async({page})=>{await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="prayer-learning"]').click());const panel=page.locator('#deen-prayer-learning');await expect(panel).toHaveAttribute('open','');await panel.locator('#deen-lesson-mode').selectOption('prayer');await panel.locator('#deen-lesson-next').click();await expect(panel.locator('[data-formula-id="takbir"] .deen-prayer-audio')).toBeVisible();await panel.locator('#deen-lesson-next').click();await expect(panel.locator('[data-formula-id="fatiha"] .deen-lesson-formula')).toContainText('الضَّالِّينَ');await expect(panel.locator('[data-formula-id="ikhlas"]')).toBeVisible();const plan=require('../duas-view.mjs').prayerLessonPlan('prayer','Fajr');for(let i=2;i<plan.findIndex(x=>x.id==='tashahhud');i++)await panel.locator('#deen-lesson-next').click();await expect(panel.locator('[data-formula-id="tashahhud"] .deen-prayer-audio')).toBeVisible();await expect(panel.locator('[data-formula-id="salawat"] .deen-prayer-audio')).toBeVisible();await expect(panel.locator('[data-formula-id="refuge"]')).toBeVisible();await panel.locator('[data-formula-id="tashahhud"] .deen-prayer-audio').click();await expect(panel.locator('audio')).toHaveCount(1);await panel.locator('#deen-lesson-next').click();await expect(panel.locator('audio')).toHaveCount(0);await expect(panel.locator('[data-formula-id="salam"]')).toBeVisible();});


test('four school comparison and family quiz work in five-language learning area without storing answers',async({page})=>{await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="prayer-learning"]').click());const schools=page.locator('#deen-prayer-schools');await schools.locator('summary').click();await expect(schools.locator('.deen-school-card')).toHaveCount(4);await expect(schools.locator('.deen-school-row')).toHaveCount(16);await schools.locator('select').selectOption('maliki');await expect(schools.locator('.deen-school-row')).toHaveCount(4);await expect(schools.locator('[data-school="hanafi"]')).toHaveCount(0);const quiz=page.locator('#deen-prayer-kids-quiz');await quiz.locator('summary').click();const {PRAYER_KIDS_QUIZ}=require('../duas-view.mjs');for(const [i,q] of PRAYER_KIDS_QUIZ.entries()){await expect(quiz.locator('.deen-quiz-area')).toHaveAttribute('data-quiz-id',q.id);await quiz.locator('[data-answer="'+(i===0?1:q.correct)+'"]').click();await expect(quiz.locator('[data-correct="true"]')).toHaveCount(1);await expect(quiz.locator('[data-answer="0"]')).toBeDisabled();await quiz.locator('#deen-kids-next').click();}await expect(quiz.locator('.deen-quiz-area h3')).toContainText('19 / 20');await expect(quiz.locator('.deen-kids-review-item')).toHaveCount(1);await quiz.locator('#deen-kids-restart').click();await expect(quiz.locator('.deen-quiz-area')).toHaveAttribute('data-quiz-id','qibla');await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});await expect(quiz.locator('summary')).toContainText('صلواتي الأولى');await expect(schools.locator('summary')).toContainText('المذاهب السنية الأربعة');await expect(schools.locator('select')).toHaveValue('maliki');await expect(page.locator('#prayer-learning #deen-prayer-kids-quiz')).toHaveCount(1);await expect(page.locator('#arabic #deen-prayer-kids-quiz')).toHaveCount(0);await expect(quiz).toBeVisible();});


test('prayer diagrams replay on demand and existing audio downloads share the invocation cache',async({page})=>{await openHome(page);await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>document.querySelector('[data-tab="prayer-learning"]').click());const panel=page.locator('#deen-prayer-learning');await expect(panel).toHaveAttribute('open','');await panel.locator('#deen-lesson-mode').selectOption('prayer');await panel.locator('#deen-lesson-next').click();const pose=panel.locator('.deen-articulated-pose');await expect(pose).toHaveAttribute('data-pose','takbir');await expect(pose).toHaveAttribute('data-motion','idle');await panel.locator('.deen-lesson-motion').click();await expect(pose).toHaveAttribute('data-motion','idle');await page.emulateMedia({reducedMotion:'no-preference'});await panel.locator('.deen-lesson-motion').click();await expect(pose).toHaveAttribute('data-motion','playing');await page.clock.runFor(1200);await expect(pose).toHaveAttribute('data-motion','idle');const formula=panel.locator('[data-formula-id="takbir"]');const url='https://audio.opendua.org/hisn/v0.0.3/OD-241.mp3';await page.route(url,r=>r.fulfill({status:200,contentType:'audio/mpeg',headers:{'access-control-allow-origin':'*'},body:Buffer.from([73,68,51,3,0,0,0,0,0,0])}));await formula.locator('.deen-prayer-audio').click();const download=formula.locator('.deen-prayer-download');await expect(download).toBeEnabled();await download.click();await expect(download).toHaveText('Supprimer le téléchargement');await expect(formula.locator('audio')).toHaveAttribute('src',/^blob:/);await panel.locator('#deen-lesson-next').click();await expect(panel.locator('audio')).toHaveCount(0);await expect(panel.locator('[data-quran-ref="1:1"]')).toBeVisible();await expect(panel.locator('[data-quran-ref="112:1"]')).toBeVisible();await panel.locator('#deen-lesson-prev').click();await formula.locator('.deen-prayer-audio').click();await expect(download).toHaveText('Supprimer le téléchargement');await download.click();await expect(download).toHaveText('Télécharger pour écouter hors connexion');await expect(formula.locator('audio')).toHaveAttribute('src',url);});


test('visual theme and home background gallery preserves the approved layout and saves only committed backgrounds',async({page})=>{
 await openHome(page);
 const gallery=page.locator('#deen-background-gallery');
 await page.evaluate(()=>document.querySelector('[data-tab="settings"]').click());
 await expect(page.locator('#settings')).toBeVisible();await gallery.locator('summary').click();
 await expect(gallery.locator('[data-theme-choice]')).toHaveCount(5);
 await expect(gallery.locator('[data-background-choice]')).toHaveCount(10);
 const choose=async mode=>gallery.locator('[data-background-choice="'+mode+'"]').click();
 const home=page.locator('#home');
 await expect(home).toHaveAttribute('data-background-mode','theme');
 await choose('arches');await expect(gallery.locator('[data-background-choice="arches"]')).toHaveAttribute('aria-pressed','true');
 await expect(home).toHaveAttribute('data-background-mode','theme');
 await gallery.locator('#deen-background-save').click();await expect(home).toHaveAttribute('data-background-mode','arches');
 await choose('ruby');await gallery.locator('#deen-background-cancel').click();await expect(gallery.locator('[data-background-choice="arches"]')).toHaveAttribute('aria-pressed','true');
 await gallery.locator('[data-theme-choice="dark"]').click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await expect(home).toHaveAttribute('data-background-mode','arches');
 await page.reload();await expect(home).toHaveAttribute('data-background-mode','arches');
 await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await expect(page.locator('#home-prayer-times .prayer-item')).toHaveCount(5);
});


test('optional home background motion is previewed, saved, reduced and reset without changing the layout',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});await openHome(page);
 const home=page.locator('#home'),gallery=page.locator('#deen-background-gallery');
 await page.evaluate(()=>document.querySelector('[data-tab="settings"]').click());
 await expect(page.locator('#settings')).toBeVisible();await gallery.locator('summary').click();
 const motion=gallery.locator('#deen-background-motion'),preview=gallery.locator('.deen-background-preview');
 await expect(motion).toBeDisabled();await gallery.locator('[data-background-choice="stars"]').click();
 await expect(motion).not.toBeChecked();await motion.check();
 await expect(preview).toHaveAttribute('data-background-motion','true');await expect(home).toHaveAttribute('data-background-motion','false');
 await gallery.locator('#deen-background-cancel').click();await expect(motion).toBeDisabled();
 await gallery.locator('[data-background-choice="stars"]').click();await motion.check();await gallery.locator('#deen-background-save').click();
 await expect(home).toHaveAttribute('data-background-mode','stars');await expect(home).toHaveAttribute('data-background-motion','true');
 await page.locator('#deen-bottom-nav button').nth(0).click();await expect(home).toBeVisible();await expect(home).toHaveCSS('animation-name','deen-background-drift');
 await page.emulateMedia({reducedMotion:'reduce'});await expect(home).toHaveCSS('animation-name','none');
 await page.reload();await expect(home).toHaveAttribute('data-background-motion','true');await expect(home).toHaveCSS('animation-name','none');
 await page.evaluate(()=>document.querySelector('[data-tab="settings"]').click());await expect(page.locator('#settings')).toBeVisible();await gallery.locator('summary').click();
 await gallery.locator('#deen-background-reset').click();await gallery.locator('#deen-background-save').click();await expect(home).toHaveAttribute('data-background-mode','theme');await expect(home).toHaveAttribute('data-background-motion','false');
});


test('optional prayer journal stays local, supports previous days and clears only its own data',async({page})=>{
 await openHome(page,{now:'2026-12-13T10:00:00Z'});
 await page.locator('#deen-bottom-nav button').nth(1).click();
 const journal=page.locator('#deen-prayer-journal'),key='deen-prayer-journal-v1';
 await expect(journal.locator('summary')).toBeVisible();
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
 await journal.locator('summary').click();
 await expect(journal.locator('input[type="checkbox"]')).toHaveCount(5);
 const date=journal.locator('#deen-journal-date'),fajr=journal.locator('[data-prayer="fajr"]'),isha=journal.locator('[data-prayer="isha"]');
 await expect(date).toHaveValue('2026-12-13');
 await fajr.check();await date.fill('2026-12-12');await isha.check();
 await journal.locator('#deen-journal-today').click();await expect(fajr).toBeChecked();await expect(isha).not.toBeChecked();
 await page.reload();await page.locator('#deen-bottom-nav button').nth(1).click();await journal.locator('summary').click();
 await expect(fajr).toBeChecked();await date.fill('2026-12-12');await expect(isha).toBeChecked();
 await page.evaluate(()=>localStorage.setItem('deen-routine-2026-12-13','{"fajr":true}'));
 page.once('dialog',d=>d.accept());await journal.locator('#deen-journal-clear').click();
 await expect(isha).not.toBeChecked();expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
 expect(await page.evaluate(()=>localStorage.getItem('deen-routine-2026-12-13'))).toBe('{"fajr":true}');
});

test('open prayer journal advances the current day at local midnight without carrying checkmarks',async({page})=>{
 const journal=page.locator('#deen-prayer-journal');
 await openHomeBeforeBoundary(page,{now:'2026-12-13T22:59:50Z',ready:async()=>{
  await page.locator('#deen-bottom-nav button').nth(1).click();
  await journal.locator('summary').click();
  await journal.locator('[data-prayer="isha"]').check();
 }});
 await page.clock.runFor(35000);
 await expect(journal.locator('#deen-journal-date')).toHaveValue('2026-12-14');
 await expect(journal.locator('[data-prayer="isha"]')).not.toBeChecked();
 await journal.locator('#deen-journal-date').fill('2026-12-13');
 await expect(journal.locator('[data-prayer="isha"]')).toBeChecked();
});


test('fasting timetable uses the actual local prayer schedule and clears it on invalidation',async({page})=>{
 await openHome(page,{now:'2026-12-13T10:00:00Z'});
 // Freeze Date while keeping browser timers running: CI speed must not change the expected countdown.
 await page.clock.setFixedTime(new Date('2026-12-13T10:00:00Z'));
 await page.locator('#deen-bottom-nav button').nth(1).click();
 const card=page.locator('#deen-fasting-times');
 await expect(card).toBeVisible();await expect(card).toHaveAttribute('data-available','true');
 await expect(card.locator('#deen-fasting-fajr')).toHaveText('06:00');
 await expect(card.locator('#deen-fasting-maghrib')).toHaveText('17:00');
 await expect(card.locator('#deen-fasting-next')).toContainText('Iftar');
 await expect(card.locator('#deen-fasting-countdown')).toHaveText('06:00:00');
 await page.clock.setFixedTime(new Date('2026-12-13T10:00:02Z'));
 await expect(card.locator('#deen-fasting-countdown')).toHaveText('05:59:58');
 await page.evaluate(()=>window.dispatchEvent(new Event('deen-prayer-schedule-cleared')));
 await expect(card).toHaveAttribute('data-available','false');
 await expect(card.locator('#deen-fasting-fajr')).toHaveText('—');
 await expect(card.locator('#deen-fasting-countdown')).toBeEmpty();
});

test('fasting timetable respects local timezone and switches from Suhoor to Iftar at Fajr',async({page})=>{
 const card=page.locator('#deen-fasting-times');
 await openHomeBeforeBoundary(page,{now:'2026-12-13T04:59:58Z',ready:async()=>{
  await page.locator('#deen-bottom-nav button').nth(1).click();
  await expect(card).toHaveAttribute('data-available','true');
  await page.clock.runFor(3500);
 }});
 await expect(card.locator('#deen-fasting-next')).toContainText('Suhoor');
 await page.clock.runFor(3000);await expect(card.locator('#deen-fasting-next')).toContainText('Iftar');
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});
 await expect(card.locator('#deen-fasting-title')).toHaveText('مواقيت الصيام');
});


test('Qibla distinguishes geographic reference from fresh sensor readings and stops on leaving Prayer',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(window,'DeviceOrientationEvent',{value:class extends Event{},configurable:true});
  Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:(ok,fail)=>fail({code:1})},configurable:true});
 });
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="qibla"]').click());
 const card=page.locator('.qibla-card');
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('deen-qibla-city',{detail:{angle:120,city:'Test'}})));
 await expect(card).toHaveAttribute('data-qibla-mode','north');
 await page.locator('#qibla-orient').click();
 await page.evaluate(()=>window.dispatchEvent(Object.assign(new Event('deviceorientation'),{absolute:false,alpha:270})));
 await expect(card).toHaveAttribute('data-qibla-mode','north');
 const send=()=>page.evaluate(()=>window.dispatchEvent(Object.assign(new Event('deviceorientationabsolute'),{absolute:true,alpha:270})));
 await send();await expect(card).toHaveAttribute('data-qibla-mode','sensor');
 await expect(page.locator('#qibla-needle')).toHaveAttribute('style',/rotate\(30deg\)/);
 await page.clock.runFor(8500);await expect(card).toHaveAttribute('data-qibla-mode','north');
 await send();await expect(card).toHaveAttribute('data-qibla-mode','sensor');
 await page.locator('#deen-bottom-nav button').nth(0).click();await expect(card).toHaveAttribute('data-qibla-mode','north');
 await send();await expect(card).toHaveAttribute('data-qibla-mode','north');
});


test('Qudsi Arabic text opens locally, separate from summaries, with unverified entries labelled',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="qudsi"]').click());
 const panel=page.locator('#deen-qudsi-hadiths');await expect(panel).toHaveAttribute('open','');
 await expect(panel.locator('.deen-qudsi-card')).toHaveCount(40);
 await expect(panel.locator('.deen-qudsi-arabic-toggle')).toHaveCount(39);
 await expect(panel.locator('.deen-qudsi-pending')).toHaveCount(1);
 const first=panel.locator('[data-qudsi-id="1"]'),body=first.locator('.deen-qudsi-arabic'),toggle=first.locator('.deen-qudsi-arabic-toggle');
 await expect(body).toBeHidden();await toggle.click();await expect(body).toBeVisible();await expect(body).toHaveAttribute('lang','ar');await expect(body).toHaveAttribute('dir','rtl');
 await expect(body).toHaveText(require('../qudsi-arabic.mjs').qudsiArabic(1));await toggle.click();await expect(body).toBeHidden();
 const second=panel.locator('[data-qudsi-id="17"]');await second.locator('.deen-qudsi-arabic-toggle').click();
 await expect(second.locator('.deen-qudsi-arabic')).toBeVisible();await expect(second.locator('.deen-qudsi-arabic')).toHaveText(require('../qudsi-arabic.mjs').qudsiArabic(17));
 expect(await second.locator('.deen-qudsi-arabic').textContent()).toContain('\n');
 const long=panel.locator('[data-qudsi-id="36"]');await long.locator('.deen-qudsi-arabic-toggle').click();
 await expect(long.locator('.deen-qudsi-arabic')).toHaveText(require('../qudsi-arabic.mjs').qudsiArabic(36));
 await expect(long.locator('.deen-qudsi-arabic')).toBeVisible();
 await long.locator('.deen-qudsi-arabic-toggle').click();await expect(long.locator('.deen-qudsi-arabic')).toBeHidden();
 const corrected=panel.locator('[data-qudsi-id="23"]');await corrected.locator('.deen-qudsi-arabic-toggle').click();await expect(corrected.locator('.deen-qudsi-arabic')).toContainText('رواه مسلم (2566)');
 await expect(panel.locator('[data-qudsi-id="3"] .deen-qudsi-editorial')).toBeVisible();
 await expect(panel.locator('[data-qudsi-id="26"] .deen-qudsi-pending')).toContainText('2347');
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});
 await expect(first.locator('.deen-qudsi-arabic-toggle')).toHaveText('قراءة النص العربي');
});

test('optional audio practice settings and direct prayer step navigation remain temporary',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const card=page.locator('#duas [data-dua-ref="bukhari:6325-wake"]');
 await card.locator('.deen-dua-listen').click();await expect(card.locator('audio')).toHaveAttribute('src',/OD-001\.mp3$/);
 await expect(card.locator('.deen-audio-speed')).toHaveValue('1');await expect(card.locator('.deen-audio-repeat')).not.toBeChecked();
 await card.locator('.deen-audio-speed').selectOption('0.75');await card.locator('.deen-audio-repeat').check();
 expect(await card.locator('audio').evaluate(a=>[a.playbackRate,a.loop,a.autoplay])).toEqual([0.75,true,false]);
 await card.locator('.deen-dua-listen').click();await expect(card.locator('.deen-audio-practice')).toHaveCount(0);
 await card.locator('.deen-dua-listen').click();await expect(card.locator('.deen-audio-speed')).toHaveValue('1');await expect(card.locator('.deen-audio-repeat')).not.toBeChecked();
 await page.evaluate(()=>document.querySelector('[data-tab="prayer-learning"]').click());
 await expect(card.locator('audio')).toHaveCount(0);
 const panel=page.locator('#deen-prayer-learning');await expect(panel).toHaveAttribute('open','');await panel.locator('#deen-lesson-mode').selectOption('prayer');
 const plan=require('../duas-view.mjs').prayerLessonPlan('prayer','Fajr'),step=panel.locator('#deen-lesson-step');
 await expect(step.locator('option')).toHaveCount(plan.length);await step.selectOption('1');await expect(panel.locator('.deen-lesson-card')).toHaveAttribute('data-lesson-id',plan[1].id);
 const takbir=panel.locator('[data-formula-id="takbir"]');await takbir.locator('.deen-prayer-audio').click();await expect(takbir.locator('audio')).toHaveAttribute('src',/OD-241\.mp3$/);
 await takbir.locator('.deen-audio-speed').selectOption('1.25');await takbir.locator('.deen-audio-repeat').check();
 expect(await takbir.locator('audio').evaluate(a=>[a.playbackRate,a.loop])).toEqual([1.25,true]);
 await step.selectOption(String(plan.length-1));await expect(panel.locator('audio')).toHaveCount(0);await expect(panel.locator('.deen-audio-practice')).toHaveCount(0);
 await expect(panel.locator('#deen-lesson-next')).toBeDisabled();await panel.locator('#deen-lesson-prev').click();await expect(step).toHaveValue(String(plan.length-2));
 await panel.locator('#deen-lesson-prayer').selectOption('Maghrib');await expect(step).toHaveValue('0');await expect(step.locator('option')).toHaveCount(require('../duas-view.mjs').prayerLessonPlan('prayer','Maghrib').length);
});

test('invocation source and audio filters combine with favorites and local download state',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="duas"]').click());
 const section=page.locator('#duas'),source=section.locator('#deen-duas-source-filter'),media=section.locator('#deen-duas-audio-filter');
 await source.selectOption('quran');await expect(section.locator('.deen-dua-entry:visible:not([data-dua-type="quran"])')).toHaveCount(0);
 await media.selectOption('audio');await expect(section.locator('[data-dua-ref="2:201"]')).toBeVisible();
 await expect(section.locator('.deen-dua-entry:visible:not(:has(.deen-dua-listen))')).toHaveCount(0);
 await media.selectOption('text');await expect(section.locator('.deen-dua-entry:visible:has(.deen-dua-listen)')).toHaveCount(0);
 await source.selectOption('all');await media.selectOption('all');
 const card=section.locator('[data-dua-ref="bukhari:6325-wake"]'),url='https://audio.opendua.org/hisn/v0.0.3/OD-001.mp3';
 await page.route(url,r=>r.fulfill({status:200,contentType:'audio/mpeg',headers:{'access-control-allow-origin':'*'},body:Buffer.from([73,68,51,3,0,0,0,0,0,0])}));
 await media.selectOption('downloaded');await expect(section.locator('.deen-dua-entry:visible')).toHaveCount(0);
 await media.selectOption('audio');await card.locator('.deen-dua-listen').click();await card.locator('.deen-dua-download').click();await expect(card.locator('.deen-dua-download')).toHaveText('Supprimer le téléchargement');
 await media.selectOption('downloaded');await expect(card).toBeVisible();await expect(section.locator('.deen-dua-entry:visible')).toHaveCount(1);
 await card.locator('.deen-dua-favorite').click();await section.locator('#deen-duas-favorites').check();await expect(card).toBeVisible();
 await page.evaluate(()=>{document.documentElement.lang='tr';document.documentElement.dir='ltr'});await expect(media).toHaveValue('downloaded');await expect(source).toHaveValue('all');await expect(card).toBeVisible();
 await card.locator('.deen-dua-listen').click();await expect(card.locator('.deen-dua-download')).toHaveText('İndirmeyi sil');
 await card.locator('.deen-dua-download').click();await expect(section.locator('.deen-dua-entry:visible')).toHaveCount(0);
 await section.locator('#deen-duas-tools button').click();await expect(source).toHaveValue('all');await expect(media).toHaveValue('all');
 await expect(section.locator('.deen-dua-entry:visible')).toHaveCount(require('../duas-preferences.mjs').DUA_REFS.length);
});

test('optional prayer wordings reuse exact recordings without changing required lesson navigation',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="prayer-learning"]').click());
 const panel=page.locator('#deen-prayer-learning');await expect(panel).toHaveAttribute('open','');const step=panel.locator('#deen-lesson-step');
 const {prayerLessonPlan,prayerOptionalFormulas,prayerFormula}=require('../duas-view.mjs');const {matchedRecording}=require('../duas-audio.mjs');
 for(const id of ['rise','wuduTestimony','bowPardon','bowHoliness','risePraise','prostrationPardon','prostrationSubmission']){const f=prayerFormula(id);expect(matchedRecording(f.audioRef,f.arabic)).toBeTruthy()}
 await step.selectOption('7');const optional=panel.locator('.deen-prayer-optional');await expect(optional).toBeVisible();await expect(optional.locator('[data-formula-id="wuduTestimony"]')).toBeHidden();
 await optional.locator('summary').click();const testimony=optional.locator('[data-formula-id="wuduTestimony"]');await testimony.locator('.deen-prayer-audio').click();await expect(testimony.locator('audio')).toHaveAttribute('src',/OD-013\.mp3$/);
 await optional.locator('summary').click();await expect(panel.locator('audio')).toHaveCount(0);
 await panel.locator('#deen-lesson-mode').selectOption('prayer');const plan=prayerLessonPlan('prayer','Fajr');
 for(const lesson of ['ruku','rise','sujud']){await step.selectOption(String(plan.findIndex(x=>x.id===lesson)));await expect(optional).toBeVisible();await optional.locator('summary').click();await expect(optional.locator('.deen-prayer-formula')).toHaveCount(prayerOptionalFormulas('prayer',lesson).length);await expect(optional.locator('.deen-prayer-audio')).toHaveCount(prayerOptionalFormulas('prayer',lesson).length);}
 await step.selectOption(String(plan.findIndex(x=>x.id==='rise')));const rise=panel.locator('[data-formula-id="rise"]');await rise.locator('.deen-prayer-audio').click();await expect(rise.locator('audio')).toHaveAttribute('src',/OD-038\.mp3$/);
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});await expect(panel.locator('audio')).toHaveCount(0);await expect(optional.locator('summary')).toHaveText('أذكار أخرى مستحبة');
});

test('family quiz opens local illustrated lessons and retries only missed questions',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="prayer-learning"]').click());
 const quiz=page.locator('#deen-prayer-kids-quiz'),guide=page.locator('#deen-prayer-learning'),{PRAYER_KIDS_QUIZ}=require('../duas-view.mjs');
 await quiz.locator(':scope > summary').click();await quiz.locator('[data-answer="1"]').click();
 await quiz.locator('.deen-kids-review-lesson').click();await expect(guide).toHaveAttribute('open','');await expect(guide.locator('.deen-lesson-card')).toHaveAttribute('data-lesson-id','ready');
 await quiz.locator('#deen-kids-next').click();
 for(const q of PRAYER_KIDS_QUIZ.slice(1)){await quiz.locator('[data-answer="'+q.correct+'"]').click();await quiz.locator('#deen-kids-next').click();}
 await expect(quiz.locator('.deen-quiz-area h3')).toHaveText('Bonnes réponses : 19 / 20');
 await quiz.locator('#deen-kids-retry-missed').click();await expect(quiz.locator('.deen-quiz-area')).toHaveAttribute('data-quiz-id','qibla');await expect(quiz.locator('progress')).toHaveAttribute('max','1');
 await quiz.locator('[data-answer="0"]').click();await quiz.locator('#deen-kids-next').click();await expect(quiz.locator('.deen-quiz-area h3')).toHaveText('Bonnes réponses : 1 / 1');await expect(quiz.locator('#deen-kids-retry-missed')).toHaveCount(0);
 await quiz.locator('#deen-kids-restart').click();await expect(quiz.locator('progress')).toHaveAttribute('max','20');
});

test('first prophet stories are local, translated and link to the exact internal Quran verse',async({page})=>{await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());const panel=page.locator('#deen-prophet-stories');await expect(panel).toHaveAttribute('open','');await expect(panel.locator('.deen-prophet-story')).toHaveCount(16);await expect(panel.locator('[data-prophet-id="nuh"] a')).toHaveAttribute('href','https://quran.com/11/37');const story=panel.locator('[data-prophet-id="adam"]');await expect(story.locator('a')).toHaveAttribute('href','https://quran.com/2/37');await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});await expect(story.locator('h3')).toHaveText('آدم عليه السلام');await page.evaluate(()=>{const form=document.getElementById('quran-reference-search');form.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();window.__storyReference=form.querySelector('input').value},{capture:true,once:true});});await story.locator('button').click();await expect(page.locator('#quran')).toBeVisible();expect(await page.evaluate(()=>window.__storyReference)).toBe('2:37');});

test('Adam illustrated book resumes local chapters and offers final quiz in five-language reader',async({page})=>{await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());const panel=page.locator('#deen-prophet-stories'),book=panel.locator('#deen-adam-book');await expect(panel).toHaveAttribute('open','');await book.locator(':scope > summary').click();await expect(book).toHaveAttribute('data-chapter','earth');await expect(book.locator('img')).toHaveAttribute('src','./prophet-adam-earth.svg');await expect.poll(()=>book.locator('img').evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);await book.locator('#deen-book-next').click();await expect(book).toHaveAttribute('data-chapter','knowledge');await page.reload();await page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await expect(panel).toHaveAttribute('open','');await book.locator(':scope > summary').click();await expect(book).toHaveAttribute('data-chapter','knowledge');for(let i=0;i<4;i++)await book.locator('#deen-book-next').click();await expect(book).toHaveAttribute('data-chapter','guidance');await expect(book.locator('#deen-book-next')).toBeDisabled();await book.locator('[data-book-question="0"] [data-book-answer="0"]').click();await expect(book.locator('[data-book-question="0"] [role=status]')).toHaveText('Bonne réponse !');await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});await expect(book.locator(':scope > h3')).toHaveText('الحياة في الأرض');await book.locator('#deen-book-restart').click();await expect(book).toHaveAttribute('data-chapter','earth');});

test('Adam book contents, readable text sizes and Quranic supplication work across language and reload',async({page})=>{await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());const panel=page.locator('#deen-prophet-stories'),book=panel.locator('#deen-adam-book');await expect(panel).toHaveAttribute('open','');await book.locator(':scope > summary').click();await book.locator('#deen-book-contents').selectOption('4');await expect(book).toHaveAttribute('data-chapter','repentance');await expect(book.locator('.deen-book-supplication')).toBeVisible();await expect(book.locator('.deen-book-supplication p')).toContainText('رَبَّنَا ظَلَمْنَا');await book.locator('#deen-book-text-size').selectOption('xlarge');await expect(book).toHaveAttribute('data-text-size','xlarge');await book.locator('.deen-book-sources summary').click();await expect(book.locator('[data-book-ref="7:23"]')).toBeVisible();await page.reload();await page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await expect(panel).toHaveAttribute('open','');await book.locator(':scope > summary').click();await expect(book.locator('#deen-book-contents')).toHaveValue('4');await expect(book.locator('#deen-book-text-size')).toHaveValue('xlarge');await book.locator('#deen-book-contents').selectOption('0');await expect(book.locator('.deen-book-supplication')).toBeHidden();await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});await expect(book.locator('#deen-book-contents')).toHaveValue('0');await expect(book.locator('.deen-book-reflection strong')).toHaveText('نتأمل مع الأسرة');});

test('Nuh illustrated book reads in five languages, keeps its own position and leaves Adam unchanged',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const adam=page.locator('#deen-adam-book'),book=page.locator('#deen-nuh-book');await expect(page.locator('.deen-prophet-book')).toHaveCount(16);
 await adam.locator(':scope > summary').click();await adam.locator('#deen-book-next').click();await adam.locator(':scope > summary').click();
 await book.locator(':scope > summary').click();const ids=['call','patience','dignity','ark','boarding','flood','son','peace'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-nuh-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='peace'});
  if(i<7)await book.locator('#deen-nuh-book-next').click();
 }
 await expect(book.locator('#deen-nuh-book-next')).toBeDisabled();
 await book.locator('[data-book-question="2"] [data-book-answer="0"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Relis le chapitre puis réessaie.');
 await book.locator('[data-book-question="2"] [data-book-answer="1"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-nuh-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr','La paix après l’épreuve'],['en','Peace after the trial'],['tr','İmtihandan sonra selâmet'],['de','Frieden nach der Prüfung'],['ar','السلام بعد الابتلاء']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','peace');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(adam).toHaveAttribute('data-chapter','knowledge');await expect(adam).toHaveAttribute('data-text-size','normal');
 await page.evaluate(()=>{const form=document.getElementById('quran-reference-search');form.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();window.__bookReference=form.querySelector('input').value},{capture:true,once:true})});
 await book.locator('.deen-book-sources summary').click();await book.locator('[data-book-ref="11:44"]').click();
 await expect(page.locator('#quran')).toBeVisible();expect(await page.evaluate(()=>window.__bookReference)).toBe('11:44');
});

test('Ibrahim illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-ibrahim-book');
 await book.locator(':scope > summary').click();const ids=['sky','father','idols','fire','valley','trial','guests','house'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-ibrahim-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='house'});
  if(i<7)await book.locator('#deen-ibrahim-book-next').click();
 }
 await expect(book.locator('#deen-ibrahim-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-ibrahim-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="2"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-ibrahim-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr','La Maison sacrée'],['en','The Sacred House'],['tr','Kutsal Ev'],['de','Das heilige Haus'],['ar','البيت الحرام']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','house');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});

test('Musa illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-musa-book');
 await book.locator(':scope > summary').click();const ids=['river', 'return', 'forgiveness', 'well', 'valley', 'mission', 'truth', 'sea', 'tablets', 'patience'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-musa-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='mission'});
  if(i<9)await book.locator('#deen-musa-book-next').click();
 }
 await expect(book.locator('#deen-musa-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-musa-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="1"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-musa-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr', 'Apprendre la patience'], ['en', 'Learning patience'], ['tr', 'Sabrı öğrenmek'], ['de', 'Geduld lernen'], ['ar', 'تعلم الصبر']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','patience');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});

test('Issa illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-isa-book');
 await book.locator(':scope > summary').click();const ids=['maryam', 'news', 'palm', 'cradle', 'message', 'signs', 'helpers', 'table', 'raised', 'servant'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-isa-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='table'});
  if(i<9)await book.locator('#deen-isa-book-next').click();
 }
 await expect(book.locator('#deen-isa-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-isa-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="0"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-isa-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr', 'Serviteur et messager'], ['en', 'Servant and messenger'], ['tr', 'Kul ve elçi'], ['de', 'Diener und Gesandter'], ['ar', 'عبد الله ورسوله']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','servant');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});

test('Youssouf illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-yusuf-book');
 await book.locator(':scope > summary').click();const ids=['dream', 'well', 'egypt', 'honesty', 'prison', 'harvest', 'storehouses', 'brothers', 'hope', 'reunion'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-yusuf-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='reunion'});
  if(i<9)await book.locator('#deen-yusuf-book-next').click();
 }
 await expect(book.locator('#deen-yusuf-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-yusuf-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="1"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-yusuf-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr', 'Le pardon et les retrouvailles'], ['en', 'Forgiveness and reunion'], ['tr', 'Bağışlama ve kavuşma'], ['de', 'Vergebung und Wiedersehen'], ['ar', 'العفو واللقاء']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','reunion');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});

test('Younous illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-yunus-book');
 await book.locator(':scope > summary').click();const ids=['messenger', 'departure', 'ship', 'darkness', 'shore', 'people'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-yunus-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='darkness'});
  if(i<5)await book.locator('#deen-yunus-book-next').click();
 }
 await expect(book.locator('#deen-yunus-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-yunus-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="2"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-yunus-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr', 'Un peuple qui crut'], ['en', 'A people who believed'], ['tr', 'İman eden bir kavim'], ['de', 'Ein Volk, das glaubte'], ['ar', 'قوم آمنوا']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','people');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});

test('Muhammad illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-muhammad-book');
 await book.locator(':scope > summary').click();const ids=['orphan', 'read', 'call', 'patience', 'night', 'cave', 'medina', 'mercy', 'makkah', 'seal'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-muhammad-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='read'});
  if(i<9)await book.locator('#deen-muhammad-book-next').click();
 }
 await expect(book.locator('#deen-muhammad-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-muhammad-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="2"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-muhammad-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr', 'Le dernier des prophètes'], ['en', 'The last of the prophets'], ['tr', 'Peygamberlerin sonuncusu'], ['de', 'Der letzte der Propheten'], ['ar', 'خاتم النبيين']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','seal');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});

test('Soulayman illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-sulayman-book');
 await book.locator(':scope > summary').click();const ids=['gifts', 'judgement', 'wind', 'ants', 'hoopoe', 'letter', 'throne', 'palace', 'staff'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-sulayman-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='ants'});
  if(i<8)await book.locator('#deen-sulayman-book-next').click();
 }
 await expect(book.locator('#deen-sulayman-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-sulayman-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="2"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-sulayman-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr', 'Le bâton de Soulayman'], ['en', 'Sulayman’s staff'], ['tr', 'Süleyman’ın asası'], ['de', 'Sulaymans Stab'], ['ar', 'منسأة سليمان']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','staff');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});
test('Dawud illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-dawud-book');
 await book.locator(':scope > summary').click();const ids=['river', 'courage', 'psalms', 'mountains', 'iron', 'ewe', 'justice', 'gratitude'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-dawud-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='courage'});
  if(i<7)await book.locator('#deen-dawud-book-next').click();
 }
 await expect(book.locator('#deen-dawud-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-dawud-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="2"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-dawud-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr', 'Une famille reconnaissante'], ['en', 'A grateful family'], ['tr', 'Şükreden bir aile'], ['de', 'Eine dankbare Familie'], ['ar', 'أسرة شاكرة']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','gratitude');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});
test('Ayyoub illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-ayyub-book');
 await book.locator(':scope > summary').click();const ids=['servant', 'hardship', 'prayer', 'spring', 'family', 'patience'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-ayyub-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='prayer'});
  if(i<5)await book.locator('#deen-ayyub-book-next').click();
 }
 await expect(book.locator('#deen-ayyub-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-ayyub-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="2"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-ayyub-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr', 'La patience d’Ayyoub'], ['en', 'The patience of Ayyub'], ['tr', 'Eyyub’un sabrı'], ['de', 'Die Geduld Ayyubs'], ['ar', 'صبر أيوب']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','patience');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});
test('Zakariya illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-zakariya-book');
 await book.locator(':scope > summary').click();const ids=['care', 'call', 'news', 'sign', 'book', 'kindness', 'together'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-zakariya-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='call'});
  if(i<6)await book.locator('#deen-zakariya-book-next').click();
 }
 await expect(book.locator('#deen-zakariya-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-zakariya-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="1"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-zakariya-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr', 'Une famille qui court vers le bien'], ['en', 'A family that hastens to do good'], ['tr', 'İyiliğe koşan bir aile'], ['de', 'Eine Familie, die zum Guten eilt'], ['ar', 'أسرة تسارع إلى الخير']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','together');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});
test('Salih illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-salih-book');
 await book.locator(':scope > summary').click();const ids=['valley', 'call', 'doubt', 'camel', 'harm', 'saved', 'lesson'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-salih-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='call'});
  if(i<6)await book.locator('#deen-salih-book-next').click();
 }
 await expect(book.locator('#deen-salih-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-salih-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="0"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-salih-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr', 'Choisir le bien sans attendre'], ['en', 'Choosing good without delay'], ['tr', 'İyiliği geciktirmeden seçmek'], ['de', 'Das Gute ohne Zögern wählen'], ['ar', 'المبادرة إلى الخير']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','lesson');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});
test('Hud illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-hud-book');
 await book.locator(':scope > summary').click();const ids=['strong', 'call', 'rain', 'words', 'trust', 'cloud', 'saved'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-hud-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='trust'});
  if(i<6)await book.locator('#deen-hud-book-next').click();
 }
 await expect(book.locator('#deen-hud-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-hud-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="2"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-hud-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr', 'Sauvés avec Hud'], ['en', 'Saved with Hud'], ['tr', 'Hud ile kurtulanlar'], ['de', 'Mit Hud gerettet'], ['ar', 'النجاة مع هود']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','saved');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});
test('Shuayb illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-shuayb-book');
 await book.locator(':scope > summary').click();const ids=['market', 'call', 'scales', 'example', 'mercy', 'pressure', 'saved'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-shuayb-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='example'});
  if(i<6)await book.locator('#deen-shuayb-book-next').click();
 }
 await expect(book.locator('#deen-shuayb-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-shuayb-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="1"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-shuayb-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr', 'Ce qu’Allah laisse est meilleur'], ['en', 'What Allah leaves is better'], ['tr', 'Allah’ın bıraktığı daha hayırlıdır'], ['de', 'Was Allah lässt, ist besser'], ['ar', 'بقية الله خير']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','saved');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});
test('Ilyas illustrated book reads in five languages and keeps its own position',async({page})=>{
 await page.setViewportSize({width:320,height:720});await openHome(page);
 const show=()=>page.evaluate(()=>document.querySelector('[data-tab="prophets"]').click());await show();
 const nuh=page.locator('#deen-nuh-book'),book=page.locator('#deen-ilyas-book');
 await book.locator(':scope > summary').click();const ids=['messenger', 'question', 'lord', 'answer', 'peace'];
 for(const [i,id] of ids.entries()){
  await expect(book).toHaveAttribute('data-chapter',id);await expect(book.locator('img')).toHaveAttribute('src','./prophet-ilyas-'+id+'.svg');
  await expect.poll(()=>book.locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(book.locator('.deen-book-supplication')).toBeVisible({visible:id==='lord'});
  if(i<4)await book.locator('#deen-ilyas-book-next').click();
 }
 await expect(book.locator('#deen-ilyas-book-next')).toBeDisabled();
 // Navigation labels are never broken in the middle of a word.
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:720});
  for(const id of ['prev','restart'])expect(await book.locator('#deen-ilyas-book-'+id).evaluate(b=>{const r=document.createRange();r.selectNodeContents(b);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}),id+' at '+width).toBe(1);
 }
 await book.locator('[data-book-question="2"] [data-book-answer="0"]').click();await expect(book.locator('[data-book-question="2"] [role=status]')).toHaveText('Bonne réponse !');
 await book.locator('#deen-ilyas-book-text-size').selectOption('xlarge');
 for(const [lang,title] of [['fr', 'Que la paix soit sur Ilyas'], ['en', 'Peace be upon Ilyas'], ['tr', 'İlyas’a selam olsun'], ['de', 'Friede sei auf Ilyas'], ['ar', 'سلام على إلياس']]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(book.locator(':scope > h3')).toHaveText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.reload();await show();await book.locator(':scope > summary').click();
 await expect(book).toHaveAttribute('data-chapter','peace');await expect(book).toHaveAttribute('data-text-size','xlarge');
 await expect(nuh).toHaveAttribute('data-chapter','call');await expect(nuh).toHaveAttribute('data-text-size','normal');
});

test('private backup verifies encrypted file without restoring or changing local progress',async({page})=>{await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="quran"]').click());const panel=page.locator('#quran-private-backup');await expect(panel).toBeAttached();await panel.evaluate(el=>{for(let p=el;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true});const {encryptProgress}=require('../privacy/progress-backup.mjs');const pass='migration-test-password';const encrypted=await encryptProgress({reading:{'deen-prophet-adam-page-v1':'4'}},pass);await page.evaluate(()=>localStorage.setItem('deen-prophet-adam-page-v1','1'));await panel.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(encrypted)});await panel.locator('input[type=password]').fill(pass);await panel.locator('#quran-backup-verify').click();await expect(panel.locator('[role=status]')).toContainText('Aucune donnée modifiée.');expect(await page.evaluate(()=>localStorage.getItem('deen-prophet-adam-page-v1'))).toBe('1');await expect(panel.locator('input[type=password]')).toHaveValue('');await panel.locator('input[type=password]').fill('incorrect-password');await panel.locator('#quran-backup-verify').click();await expect(panel.locator('[role=status]')).toContainText('Échec');expect(await page.evaluate(()=>localStorage.getItem('deen-prophet-adam-page-v1'))).toBe('1');});

test('account deletion request is discoverable in app and public page works in all five languages without login',async({page})=>{await openHome(page);await expect(page.locator('#deen-account-deletion-link')).toHaveAttribute('href','./delete-account.html');await page.evaluate(()=>document.querySelector('[data-tab="settings"]').click());await page.locator('#settings a[href="./delete-account.html"]').click();await expect(page).toHaveURL(/delete-account\.html$/);const select=page.locator('#delete-language');for(const [lang,title] of [['fr','Suppression du compte et des données'],['en','Account and data deletion'],['tr','Hesap ve verilerin silinmesi'],['de','Konto und Daten löschen'],['ar','حذف الحساب والبيانات']]){await select.selectOption(lang);await expect(page.locator('h1')).toHaveText(title);await expect(page.locator('html')).toHaveAttribute('dir',lang==='ar'?'rtl':'ltr');await expect(page.locator('#delete-request')).toHaveAttribute('href','mailto:alimenenoor@gmail.com?subject=Noor%20Al-Imene%20-%20Account%20deletion')}await expect(page.locator('#delete-contact')).toBeVisible();await expect(page.locator('input[type=password]')).toHaveCount(0);});

test('prayer times and Qibla have separate pages; learning preserves 28 letters',async({page})=>{
 await openHome(page);await page.evaluate(()=>document.querySelector('[data-tab="prayer"]').click());
 await expect(page.locator('#prayer #prayer-list')).toBeVisible();await expect(page.locator('#qibla .qibla-card')).toBeHidden();
 await expect(page.locator('#prayer .qibla-card')).toHaveCount(0);
 await page.locator('#deen-open-qibla').click();await expect(page.locator('#qibla .qibla-card')).toBeVisible();await expect(page.locator('#prayer')).toBeHidden();
 await expect(page).toHaveURL(/#qibla$/);await page.locator('#deen-page-back').click();await expect(page.locator('#prayer')).toBeVisible();
 const settings=page.locator('#deen-prayer-settings');await expect(settings).not.toHaveAttribute('open','');
 expect(await page.locator('#prayer-list').evaluate(el=>Boolean(el.compareDocumentPosition(document.getElementById('deen-prayer-settings'))&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
 await expect(page.locator('#prayer #deen-prayer-learning,#prayer #deen-prayer-schools,#prayer #deen-prayer-kids-quiz')).toHaveCount(0);
 await settings.locator(':scope > summary').click();await expect(settings.locator('#prayer-location-choice')).toBeVisible();await expect(settings.locator('#prayer-method')).toBeVisible();
 await page.evaluate(()=>document.querySelector('[data-tab="arabic"]').click());await expect(page.locator('#deen-learning-title')).toHaveText('Apprendre l’arabe');
 await expect(page.locator('#arabic > #deen-arabic-course')).toHaveCount(1);
 await expect(page.locator('#arabic > #deen-arabic-course')).not.toHaveAttribute('open','');
 for(const id of ['deen-prayer-learning','deen-prayer-schools','deen-prayer-kids-quiz'])await expect(page.locator('#prayer-learning > #'+id)).toHaveCount(1);
 await expect(page.locator('#prophets > #deen-prophet-stories')).toHaveCount(1);
 await expect(page.locator('#arabic #deen-prayer-learning,#arabic #deen-prophet-stories')).toHaveCount(0);
 await expect(page.locator('#deen-prayer-learning-shortcut,#deen-prayer-kids-shortcut')).toHaveCount(0);
 await page.locator('#deen-arabic-course > summary').click();await expect(page.locator('#alphabet-grid button')).toHaveCount(28);
 await page.locator('#alphabet-grid button').first().click();await expect(page.locator('#letter-result')).toContainText('Alif');
 await expect(page.locator('#alphabet-grid button[aria-pressed=true]')).toHaveCount(1);
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});await expect(page.locator('#deen-learning-title')).toHaveText('تعلم العربية');await expect(page.locator('#letter-result')).toContainText('ألف');
});

test('back action closes overlays before page history and returns to Home from a direct link',async({page})=>{
 await openHome(page);await expect.poll(()=>page.evaluate(()=>typeof window.deenNavigateBack)).toBe('function');
 await page.locator('#deen-bottom-nav button').nth(1).click();await expect(page.locator('#prayer')).toBeVisible();
 await page.locator('#deen-bottom-nav button').nth(2).click();await expect(page.locator('#quran')).toBeVisible();
 await page.locator('#deen-bottom-nav button').nth(4).click();await expect(page.locator('#deen-main-tabs')).toHaveClass(/deen-menu-open/);
 expect(await page.evaluate(()=>window.deenNavigateBack())).toBe('handled');await expect(page.locator('#deen-main-tabs')).not.toHaveClass(/deen-menu-open/);await expect(page.locator('#quran')).toBeVisible();
 await page.locator('#deen-account-shortcut').click();await expect(page.locator('#deen-profile-menu')).toBeVisible();
 expect(await page.evaluate(()=>window.deenNavigateBack())).toBe('handled');await expect(page.locator('#deen-profile-menu')).toBeHidden();await expect(page.locator('#quran')).toBeVisible();
 await page.locator('#deen-page-back').click();await expect(page.locator('#prayer')).toBeVisible();
 await page.locator('#deen-page-back').click();await expect(page.locator('#home')).toBeVisible();
 await page.locator('#deen-home-universes .deen-universe-trigger').first().click();await expect(page.locator('dialog[open]')).toHaveCount(1);
 expect(await page.evaluate(()=>window.deenNavigateBack())).toBe('handled');await expect(page.locator('dialog[open]')).toHaveCount(0);
 expect(await page.evaluate(()=>window.deenNavigateBack())).toBe('root');
 await page.goto('/vision.html#arabic');await expect(page.locator('#arabic')).toBeVisible();
 // Simulate a directly opened page without an in-app history predecessor.
 await page.evaluate(()=>history.replaceState(null,'','#arabic'));
 expect(await page.evaluate(()=>window.deenNavigateBack())).toBe('handled');await expect(page.locator('#home')).toBeVisible();await expect(page).toHaveURL(/#home$/);
});

test('categorized menus expose every route once from Home and inner pages and preserve Back',async({page})=>{
 await openHome(page);await expect(page.locator('#deen-main-tabs')).toHaveAttribute('data-grouped-menu','true');
 const routes=['home','prayer','qibla','quran','arabic','prayer-learning','self-training','quiz','verse-training','duas','allah-names','qudsi','dhikr','tasbih','dhikr-routines','dhikr-reminders','routine','calendar','events','mosques','solidarity','community','prophets','account','settings'];
 const menu=page.locator('#deen-bottom-nav button').nth(4);
 await menu.click();const dialog=page.locator('dialog.deen-grouped-home-menu[open]');await expect(dialog).toHaveCount(1);await expect(dialog.locator('[data-menu-group]')).toHaveCount(5);
 expect(await dialog.locator('[data-menu-route]').evaluateAll(nodes=>nodes.map(n=>n.dataset.menuRoute))).toEqual(routes);
 await dialog.locator('[data-menu-route="duas"]').click();await expect(page.locator('#duas')).toBeVisible();await expect(dialog).toHaveCount(0);
 await menu.click();const drawer=page.locator('#deen-drawer-groups');await expect(drawer).toBeVisible();
 expect(await drawer.locator('[data-menu-route]').evaluateAll(nodes=>nodes.map(n=>n.dataset.menuRoute))).toEqual(routes);
 await expect(drawer.locator('[data-menu-route="duas"]')).toHaveAttribute('aria-current','page');
 await expect(page.locator('#deen-main-tabs > [data-tab]:visible')).toHaveCount(0);
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});await expect(drawer.locator('[data-menu-group="essentials"] h3')).toHaveText('الأساسيات');await expect(drawer.locator('[data-menu-route="arabic"]')).toHaveText('تعلم العربية');
 expect(await page.evaluate(()=>window.deenNavigateBack())).toBe('handled');await expect(drawer).toBeHidden();await expect(page.locator('#duas')).toBeVisible();
 await menu.click();await drawer.locator('[data-menu-route="settings"]').click();await expect(page.locator('#settings')).toBeVisible();await expect(drawer).toBeHidden();
 await page.locator('#deen-page-back').click();await expect(page.locator('#duas')).toBeVisible();
});

test('V171 normal Quran toolbar, immersive exit and landscape resize retain page state',async({page})=>{
 await page.setViewportSize({width:390,height:844});await openHome(page);
 await page.locator('#deen-bottom-nav button').nth(1).click();
 await page.locator('#deen-bottom-nav button').nth(2).click();
 await expect(page.locator('#deen-page-back')).toBeVisible();
 // The bottom dock is the single menu entry point, not the legacy toolbar button.
 await expect(page.locator('#deen-page-menu')).toBeHidden();
 await expect(page.locator('#deen-bottom-nav button').last()).toBeVisible();
 await page.locator('#quran-immersive').click();
 await expect(page.locator('#deen-page-toolbar')).toBeHidden();
 expect(await page.evaluate(()=>window.deenNavigateBack())).toBe('handled');
 await expect(page.locator('#deen-page-back')).toBeVisible();
 await page.evaluate(()=>{window.__rotationProbe='same-document'});
 for(const size of [{width:844,height:390},{width:390,height:844}]){
  await page.setViewportSize(size);
  await expect(page.locator('#quran')).toBeVisible();
  await expect(page.locator('#deen-page-back')).toBeVisible();
  await expect(page).toHaveURL(/#quran$/);
  expect(await page.evaluate(()=>window.__rotationProbe)).toBe('same-document');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
 }
 await page.locator('#deen-page-back').click();await expect(page.locator('#prayer')).toBeVisible();
});

test('V171 an already dismissed opening overlay does not consume Back',async({page})=>{
 await openHome(page);await expect.poll(()=>page.evaluate(()=>typeof window.deenNavigateBack)).toBe('function');
 await page.evaluate(()=>{const overlay=document.createElement('div');overlay.id='deen-opening';overlay.className='deen-opening-done';overlay.setAttribute('aria-hidden','true');document.body.append(overlay)});
 expect(await page.evaluate(()=>window.deenNavigateBack())).toBe('root');
});

test('V172 closing the inner drawer restores focus to the visible menu',async({page})=>{
 await openHome(page);await page.locator('#deen-bottom-nav button').nth(1).click();
 const menu=page.locator('#deen-bottom-nav button').last(),drawer=page.locator('#deen-main-tabs');
 for(const method of ['button','escape','back']){
  await menu.click();await expect(drawer).toHaveClass(/deen-menu-open/);
  if(method==='button')await page.locator('#deen-drawer-close').click();
  else if(method==='escape')await page.keyboard.press('Escape');
  else expect(await page.evaluate(()=>window.deenNavigateBack())).toBe('handled');
  await expect(drawer).not.toHaveClass(/deen-menu-open/);
  await expect(menu).toBeFocused();
  await expect(page.locator('#prayer')).toBeVisible();
 }
});

for(const [group,routes] of [
 ['essential',['home','prayer','qibla','quran','arabic','prayer-learning']],
 ['study',['self-training','quiz','verse-training']],
 ['daily',['duas','allah-names','qudsi','dhikr','tasbih','dhikr-routines','dhikr-reminders','routine']],
 ['discover',['calendar','events','mosques','solidarity','community','prophets']],
 ['personal',['account','settings']]
])test('V172 landscape route audit: '+group,async({page})=>{
 await page.setViewportSize({width:390,height:844});await openHome(page);
 for(const route of routes){
  // Use the canonical navigation handler as every menu proxy does.
  await page.evaluate(id=>document.querySelector('[data-tab="'+id+'"]').click(),route);
  await expect(page.locator('#'+route)).toBeVisible();
  await expect(page.locator('.page:not([hidden])')).toHaveCount(1);
  await page.evaluate(()=>{window.__routeProbe='unchanged'});
  for(const size of [{width:844,height:390},{width:390,height:844}]){
   await page.setViewportSize(size);
   await expect(page.locator('#'+route)).toBeVisible();
   expect(await page.evaluate(()=>window.__routeProbe)).toBe('unchanged');
   await expect(page.locator('#deen-bottom-nav button').last()).toBeVisible();
   if(route!=='home')await expect(page.locator('#deen-page-back')).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' horizontal overflow').toBe(true);
  }
 }
});

test('V174 Friday reminder controls survive periodic refresh without losing focus',async({page})=>{
 await openHome(page,{now:'2026-12-04T10:59:58Z'});
 const panel=page.locator('.deen-friday-details'),summary=panel.locator('summary');
 await expect(summary).toHaveCount(1);
 await summary.evaluate(el=>{el.dataset.refreshProbe='original';el.focus()});
 await page.clock.runFor(61000);
 await expect(summary).toHaveAttribute('data-refresh-probe','original');
 await expect(summary).toBeFocused();
});

test('V174 discovery does not refresh on reconnect away from Home and refreshes when visible',async({page})=>{
 await openHome(page,{now:'2026-12-10T10:00:00Z'});
 const refresh=page.locator('#deen-discover .discover-refresh');
 await expect(refresh).toBeEnabled();
 // Let any initial request settle, then count only later requests.
 let requests=0;
 await page.route('**/data/discover-news.json',route=>{requests++;return route.abort()});
 await page.evaluate(()=>document.querySelector('[data-tab="prayer"]').click());
 await expect(page.locator('#prayer')).toBeVisible();
 await page.evaluate(()=>window.dispatchEvent(new Event('online')));
 await page.clock.runFor(61000);
 expect(requests).toBe(0);
 await page.evaluate(()=>document.querySelector('[data-tab="home"]').click());
 await expect(page.locator('#home')).toBeVisible();
 await page.evaluate(()=>window.dispatchEvent(new Event('online')));
 await expect.poll(()=>requests).toBeGreaterThan(0);
});

test('V176 successful private restore protects restored reading position through reload',async({page})=>{
 await page.addInitScript(()=>{
  if(sessionStorage.getItem('deen-test-restore-committed')){
   // Capture restored values in the new document before application scripts
   // can write a default reading position.
   sessionStorage.setItem('deen-test-restore-after-reload',JSON.stringify({
    position:localStorage.getItem('deen-quran-view-position'),
    adamPage:localStorage.getItem('deen-prophet-adam-page-v1')
   }));
   sessionStorage.removeItem('deen-test-restore-committed');
  }
  window.addEventListener('deen-private-restore-committed',()=>sessionStorage.setItem('deen-test-restore-committed','1'));
 });
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="quran"]').click());
 const panel=page.locator('#quran-private-backup');await expect(panel).toBeAttached();
 await panel.evaluate(el=>{for(let p=el;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true});
 const {encryptProgress}=require('../privacy/progress-backup.mjs'),pass='migration-test-password';
 const position=JSON.stringify({s:112,a:3});
 await page.evaluate(()=>{
  localStorage.setItem('deen-quran-view-position',JSON.stringify({s:112,a:1}));
  localStorage.setItem('deen-prophet-adam-page-v1','1');
 });
 const archive=await encryptProgress({reading:{'deen-quran-view-position':position,'deen-prophet-adam-page-v1':'4'}},pass);
 await panel.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(archive)});
 await panel.locator('input[type=password]').fill(pass);
 page.once('dialog',dialog=>dialog.accept());
 // Import deliberately calls location.reload(). Wait for the next document,
 // not just the same URL or a polling evaluation in the outgoing context.
 await Promise.all([
  page.waitForEvent('domcontentloaded'),
  panel.getByRole('button',{name:'Importer',exact:true}).click()
 ]);
 await expect(page.locator('#deen-home-universes .deen-universe-card')).toHaveCount(6);
 const restored=await page.evaluate(()=>({
  atStartup:JSON.parse(sessionStorage.getItem('deen-test-restore-after-reload')||'null'),
  adamPage:localStorage.getItem('deen-prophet-adam-page-v1'),
  pending:sessionStorage.getItem('deen-test-restore-committed')
 }));
 expect(restored).toEqual({atStartup:{position,adamPage:'4'},adamPage:'4',pending:null});
});

test('V178 official contact menu points to the dedicated support mailbox',async({page})=>{
 await openHome(page);
 await expect(page.locator('#deen-profile-menu a[role="menuitem"][href^="mailto:"]')).toHaveAttribute('href','mailto:alimenenoor@gmail.com?subject=Noor%20Al-Imene%20-%20Contact');
});

test('V179 mosque section translates controls, validation and live statuses in all five languages',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="mosques"]').click());
 const root=page.locator('#mosques');
 await expect(root).toBeVisible();
 for(const [lang,title,search,validation] of [
  ['fr','Mosquées à proximité','Chercher la ville','Indique une ville'],
  ['en','Nearby mosques','Search city','Enter a city'],
  ['tr','Yakındaki camiler','Şehir ara','Şehir ve gerekirse'],
  ['de','Moscheen in der Nähe','Stadt suchen','Gib eine Stadt'],
  ['ar','المساجد القريبة','ابحث عن مدينة','أدخل مدينة']
 ]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(root.locator('h2')).toContainText(title);
  await expect(root.locator('#mosque-city-search')).toHaveText(search);
  await root.locator('#mosque-city').fill('');
  await root.locator('#mosque-city-search').click();
  await expect(root.locator('#mosque-status')).toContainText(validation);
 }
 await expect(root.locator('#mosque-suggest-name')).toHaveAttribute('placeholder','اسم المسجد');
});

test('V180 account form and profile menu labels follow all five languages',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="account"]').click());
 const root=page.locator('#deen-account');
 for(const [lang,title,google,email,password,contact] of [
  ['fr','Mon compte Noor Al-Imene','Continuer avec Google','Adresse e-mail','Mot de passe','Contact'],
  ['en','My Noor Al-Imene account','Continue with Google','Email address','Password','Contact'],
  ['tr','Noor Al-Imene hesabım','Google ile devam et','E-posta adresi','Parola','İletişim'],
  ['de','Mein Noor Al-Imene-Konto','Mit Google fortfahren','E-Mail-Adresse','Passwort','Kontakt'],
  ['ar','حسابي في Noor Al-Imene','المتابعة باستخدام Google','البريد الإلكتروني','كلمة المرور','اتصل بنا']
 ]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(page.locator('#account > h2')).toContainText(title);
  await expect(root.locator('#deen-account-google')).toHaveText(google);
  await expect(root.locator('#deen-account-email')).toHaveAttribute('placeholder',email);
  await expect(root.locator('#deen-account-password')).toHaveAttribute('aria-label',password);
  await expect(page.locator('#deen-profile-menu a[role="menuitem"]')).toContainText(contact);
 }
 await expect(root.locator('#deen-account-email')).toHaveAttribute('dir','ltr');
});

test('V181 prayer alert options and audio validation follow five languages',async({page})=>{
 await openHome(page);
 await page.evaluate(()=>document.querySelector('[data-tab="settings"]').click());
 const voice=page.locator('#adhan-voice-choice'),feedback=page.locator('#adhan-settings-feedback');
 for(const [lang,expected,error] of [
  ['fr','Mon Adhan personnalisé (fichier audio)','Choisis un fichier audio.'],
  ['en','My custom Adhan (audio file)','Choose an audio file.'],
  ['tr','Özel ezanım (ses dosyası)','Bir ses dosyası seç.'],
  ['de','Mein eigener Adhan (Audiodatei)','Wähle eine Audiodatei.'],
  ['ar','أذاني المخصص (ملف صوتي)','اختر ملفًا صوتيًا.']
 ]){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr'},lang);
  await expect(voice.locator('option[value="custom"]')).toHaveText(expected);
  await voice.selectOption('custom');
  await page.locator('#adhan-custom-file').setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('not audio')});
  await page.locator('#adhan-save-settings').click();
  await expect(feedback).toHaveText(error);
 }
});

test('V182 direct menu exposes all shortcuts and independent Qibla navigation',async({page})=>{
 await openHome(page);
 const menu=page.locator('#deen-bottom-nav button').last();
 await menu.click();
 const dialog=page.locator('dialog.deen-grouped-home-menu[open]');
 await expect(dialog.locator('[data-menu-route="prayer"]')).toHaveText('Horaires de prière');
 await expect(dialog.locator('[data-menu-route="qibla"]')).toHaveText('Qibla');
 await expect(dialog.locator('[data-menu-shortcut]')).toHaveCount(5);
 await dialog.locator('[data-menu-route="qibla"]').click();await expect(page.locator('#qibla')).toBeVisible();await expect(page.locator('#prayer')).toBeHidden();
 await menu.click();const drawer=page.locator('#deen-drawer-groups');
 await drawer.locator('[data-menu-route="allah-names"]').click();await expect(page.locator('#deen-allah-names')).toBeVisible();await expect(page.locator('#deen-allah-names')).toHaveAttribute('open','');
 await menu.click();await drawer.locator('[data-menu-route="prayer-learning"]').click();await expect(page.locator('#deen-prayer-learning')).toBeVisible();await expect(page.locator('#deen-prayer-learning')).toHaveAttribute('open','');
 await menu.click();await drawer.locator('[data-menu-route="prophets"]').click();await expect(page.locator('#deen-prophet-stories')).toBeVisible();await expect(page.locator('#deen-prophet-stories')).toHaveAttribute('open','');
 await menu.click();await drawer.locator('[data-menu-shortcut="news"]').click();await expect(page.locator('#deen-discover .discover-news')).toHaveAttribute('open','');
 await menu.click();await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});
 await expect(dialog.locator('[data-menu-route="prayer"]')).toHaveText('مواقيت الصلاة');
 await expect(dialog.locator('[data-menu-route="qibla"]')).toHaveText('القبلة');
});


test('V183 independent learning pages restore from direct URLs and preserve navigation',async({page})=>{
 await openHome(page);
 await page.goto('/vision.html#prayer-learning');await expect(page.locator('#prayer-learning')).toBeVisible();await expect(page.locator('#deen-prayer-learning')).toHaveAttribute('open','');await expect(page.locator('#arabic')).toBeHidden();
 await page.locator('#deen-bottom-nav button').last().click();await page.locator('#deen-drawer-groups [data-menu-route="prophets"]').click();
 await expect(page.locator('#prophets')).toBeVisible();await expect(page.locator('#deen-prophet-stories')).toHaveAttribute('open','');await expect(page.locator('#prayer-learning')).toBeHidden();
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});
 await expect(page.locator('#deen-prophets-page-title')).toHaveText('قصص الأنبياء عليهم السلام');
 await page.locator('#deen-page-back').click();await expect(page.locator('#prayer-learning')).toBeVisible();
 await expect(page.locator('#deen-prayer-learning-page-title')).toHaveText('تعلم الصلاة والوضوء');
});


test('V184 names and Qudsi are independent searchable pages and preserve invocation content',async({page})=>{
 await openHome(page);await page.locator('#deen-bottom-nav button').last().click();
 await page.locator('dialog.deen-grouped-home-menu [data-menu-route="allah-names"]').click();
 await expect(page.locator('#allah-names')).toBeVisible();await expect(page.locator('#deen-allah-names .deen-allah-name')).toHaveCount(99);
 await page.locator('#deen-bottom-nav button').last().click();await page.locator('#deen-drawer-groups [data-menu-route="qudsi"]').click();
 await expect(page.locator('#qudsi')).toBeVisible();await expect(page.locator('#deen-qudsi-hadiths .deen-qudsi-card')).toHaveCount(40);
 await expect(page.locator('#duas #deen-allah-names,#duas #deen-qudsi-hadiths')).toHaveCount(0);
 await page.locator('#deen-page-back').click();await expect(page.locator('#allah-names')).toBeVisible();
 await page.goto('/vision.html#qudsi');await expect(page.locator('#qudsi')).toBeVisible();await expect(page.locator('#deen-qudsi-hadiths')).toHaveAttribute('open','');
});


test('V186 independent Dhikr routes preserve counter state and defer native reminders until entry',async({page})=>{
 await page.addInitScript(()=>{window.__reminderRequests=[];window.DeenOneDhikr={postMessage(raw){const r=JSON.parse(raw);window.__reminderRequests.push(r);queueMicrotask(()=>this.onmessage({data:JSON.stringify({id:r.id,ok:true,allowed:true,exact:true,scheduled:true,plan:{language:'fr',morning:{enabled:false,time:'07:00'},evening:{enabled:false,time:'19:00'}}})}))}}});
 await openHome(page);expect(await page.evaluate(()=>window.__reminderRequests)).toEqual([]);
 const menu=page.locator('#deen-bottom-nav button').last();await menu.click();
 await page.locator('dialog.deen-grouped-home-menu [data-menu-route="tasbih"]').click();
 await expect(page.locator('#tasbih')).toBeVisible();const panel=page.locator('#deen-tasbih');await panel.locator('.deen-tasbih-add').click();await expect(panel.locator('output')).toHaveText('1 / 33');
 await menu.click();await page.locator('#deen-drawer-groups [data-menu-route="dhikr-routines"]').click();await expect(page.locator('#dhikr-routines')).toBeVisible();
 expect(await page.evaluate(()=>window.__reminderRequests)).toEqual([]);
 await menu.click();await page.locator('#deen-drawer-groups [data-menu-route="dhikr-reminders"]').click();await expect(page.locator('#dhikr-reminders')).toBeVisible();
 await expect(page.locator('#deen-dhikr-reminders [role=status]')).toHaveText('Rappels désactivés');
 expect((await page.evaluate(()=>window.__reminderRequests)).map(x=>x.type)).toEqual(['get']);
 await expect(page.locator('#duas #deen-tasbih,#duas #deen-dhikr-routines,#duas #deen-dhikr-reminders')).toHaveCount(0);
 await page.locator('#deen-page-back').click();await expect(page.locator('#dhikr-routines')).toBeVisible();
 await page.locator('#deen-page-back').click();await expect(page.locator('#tasbih')).toBeVisible();await expect(panel.locator('output')).toHaveText('1 / 33');
});


test('community has a bottom tab, home shortcut and truthful closed-pilot status',async({page})=>{
 await openHome(page);
 const nav=page.locator('#deen-bottom-nav button').nth(3);
 await expect(nav).toContainText('Communauté');
 await nav.click();await expect(page.locator('#community')).toBeVisible();
 await expect(nav).toHaveAttribute('aria-current','page');
 await expect(page.locator('#deen-community-status')).toHaveText('Pilote en préparation');
 await expect(page.locator('#deen-community-description')).toContainText('Aucune publication réelle');
 await page.locator('#deen-bottom-nav button').first().click();
 await page.locator('#deen-home-community').click();await expect(page.locator('#community')).toBeVisible();
 await page.locator('#deen-bottom-nav button').last().click();
 await page.locator('#deen-drawer-groups [data-menu-route="arabic"]').click();await expect(page.locator('#arabic')).toBeVisible();
 await nav.click();await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl'});
 await expect(nav).toContainText('المجتمع');await expect(page.locator('#deen-community-page-title')).toHaveText('مجتمعنا');
});

test('opening artwork is optional and preserves dismissal',async({page})=>{
 await page.clock.install({time:new Date('2026-12-15T12:00:00Z')});
 await page.clock.pauseAt(new Date('2026-12-15T12:00:01Z'));
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.route('**/noor-opening.webp',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="9" height="16"><rect width="9" height="16" fill="green"/></svg>'}));
 await page.goto('/vision.html',{waitUntil:'domcontentloaded'});
 const overlay=page.locator('#deen-opening');
 await expect(overlay).toHaveClass(/deen-opening-artwork-ready/);
 await expect(overlay.locator('.deen-opening-artwork')).toBeVisible();
 await expect(overlay.locator('.deen-opening-logo')).toBeHidden();
 await page.locator('#deen-opening-skip').evaluate(button=>button.click());
 await page.clock.fastForward(600);
 await expect(overlay).toHaveCount(0);
});

test('opening uses the real approved artwork when present and retains the original otherwise',async({page})=>{
 const hasArtwork=require('node:fs').existsSync(require('node:path').resolve(__dirname,'../noor-opening.webp'));
 await page.clock.install({time:new Date('2026-12-15T12:00:00Z')});
 await page.clock.pauseAt(new Date('2026-12-15T12:00:01Z'));
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.goto('/vision.html',{waitUntil:'domcontentloaded'});
 const overlay=page.locator('#deen-opening');
 if(hasArtwork){
  await expect(overlay).toHaveClass(/deen-opening-artwork-ready/);
  const dimensions=await overlay.locator('.deen-opening-artwork').evaluate(img=>[img.naturalWidth,img.naturalHeight]);
  expect(dimensions).toEqual([941,1672]);
  await expect(overlay.locator('.deen-opening-logo')).toBeHidden();
  await expect(overlay.locator('#deen-opening-hint')).toBeVisible();
  await expect(overlay.locator('#deen-opening-hint')).toHaveText('اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ');
  await expect(overlay.locator('#deen-opening-translation')).toBeVisible();
  await expect(overlay.locator('#deen-opening-reference')).toBeVisible();
  const bounds=await overlay.evaluate(el=>({image:el.querySelector('.deen-opening-artwork').getBoundingClientRect().toJSON(),message:el.querySelector('#deen-opening-hint').getBoundingClientRect().toJSON()}));
  expect(bounds.message.top).toBeGreaterThan(bounds.image.top+bounds.image.height*.64);
  const stageBounds=await overlay.locator('.deen-opening-stage').boundingBox();
  const greenEnd=stageBounds.y+stageBounds.height-bounds.image.width*282/941;
  expect(bounds.message.bottom).toBeLessThanOrEqual(greenEnd+1);
  await expect(overlay.locator('.deen-opening-stage .deen-opening-artwork-message #deen-opening-hint')).toBeVisible();
 }else{
  await expect(overlay.locator('.deen-opening-artwork')).toHaveCount(0);
  await expect(overlay.locator('.deen-opening-logo')).toBeVisible();
 }
 await page.locator('#deen-opening-skip').evaluate(button=>button.click());
 await page.clock.fastForward(600);
 await expect(overlay).toHaveCount(0);
});

for(const [lang,translation,skipLabel,viewport] of [
 ['fr','Lis, au nom de ton Seigneur qui a créé.','Passer',{width:320,height:568}],
 ['en','Read in the name of your Lord who created.','Skip',{width:360,height:640}],
 ['tr','Yaratan Rabbinin adıyla oku!','Geç',{width:412,height:915}],
 ['de','Lies im Namen deines Herrn, Der erschaffen hat.','Überspringen',{width:568,height:320}],
 ['ar','اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ','تخطي',{width:568,height:320}]
])test('opening honors saved language and fits mobile viewport: '+lang,async({page})=>{
 await page.setViewportSize(viewport);
 await page.clock.install({time:new Date('2026-12-15T12:00:00Z')});
 await page.clock.pauseAt(new Date('2026-12-15T12:00:01Z'));
 await page.addInitScript(lang=>localStorage.setItem('deen-app-language',lang),lang);
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.route('**/noor-opening.webp',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="941" height="1672"><rect width="941" height="1672" fill="green"/></svg>'}));
 await page.goto('/vision.html',{waitUntil:'domcontentloaded'});
 const overlay=page.locator('#deen-opening');
 await expect(overlay).toHaveClass(/deen-opening-artwork-ready/);
 await expect(overlay).toHaveAttribute('lang',lang);
 await expect(overlay).toHaveAttribute('dir',lang==='ar'?'rtl':'ltr');
 await expect(overlay.locator('#deen-opening-translation')).toContainText(translation);
 await expect(overlay.locator('#deen-opening-skip')).toHaveText(skipLabel);
 await expect(overlay.locator('#deen-opening-skip')).toBeInViewport();
 const bounds=await overlay.evaluate(el=>{
  const rect=sel=>el.querySelector(sel).getBoundingClientRect().toJSON();
  return {image:rect('.deen-opening-artwork'),message:rect('#deen-opening-hint'),skip:rect('#deen-opening-skip')};
 });
 expect(bounds.image.width).toBeGreaterThan(0);
 expect(bounds.image.height).toBeGreaterThan(0);
 if(viewport.height>viewport.width){
  expect(bounds.message.top).toBeGreaterThan(bounds.image.top+bounds.image.height*.64);
  const stageBounds=await overlay.locator('.deen-opening-stage').boundingBox();
  const greenEnd=stageBounds.y+stageBounds.height-bounds.image.width*282/941;
  expect(bounds.message.bottom).toBeLessThanOrEqual(greenEnd+1);
  expect(bounds.message.left).toBeGreaterThanOrEqual(bounds.image.left-1);
  expect(bounds.message.right).toBeLessThanOrEqual(bounds.image.right+1);
 }else{
  const separated=bounds.image.right<=bounds.message.left+1||bounds.image.left>=bounds.message.right-1;
  expect(separated).toBe(true);
  expect(bounds.skip.top).toBeGreaterThanOrEqual(bounds.message.bottom-1);
 }
 await expect(overlay.locator('.deen-opening-artwork-message #deen-opening-translation')).toBeVisible();
 expect(bounds.skip.bottom).toBeLessThanOrEqual(viewport.height+1);
 await overlay.locator('#deen-opening-skip').evaluate(button=>button.click());
 await page.clock.fastForward(600);
 await expect(overlay).toHaveCount(0);
});

test('unavailable approved artwork preserves original Iqra message and dismissal',async({page})=>{
 await page.clock.install({time:new Date('2026-12-15T12:00:00Z')});
 await page.clock.pauseAt(new Date('2026-12-15T12:00:01Z'));
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.route('**/noor-opening.webp',route=>route.fulfill({status:404,body:''}));
 await page.goto('/vision.html',{waitUntil:'domcontentloaded'});
 const overlay=page.locator('#deen-opening');
 await expect(overlay.locator('.deen-opening-stage')).toHaveCount(0);
 await expect(overlay.locator('.deen-opening-logo')).toBeVisible();
 await expect(overlay.locator('.deen-opening-inner #deen-opening-hint')).toBeVisible();
 await expect(overlay.locator('.deen-opening-inner #deen-opening-translation')).toBeVisible();
 await overlay.locator('#deen-opening-skip').evaluate(button=>button.click());
 await page.clock.fastForward(600);
 await expect(overlay).toHaveCount(0);
});

for(const [language,heading] of [['fr','Horaires de prière'],['ar','مواقيت الصلاة']])test('V226 compact clock and community icon: '+language,async({page})=>{
 await page.setViewportSize({width:360,height:800});await openHome(page,{language});
 const face=page.locator('#home .makkah-clock-face');await expect(face).toBeVisible();
 expect((await face.boundingBox()).width).toBeGreaterThanOrEqual(94);
 const bounds=await page.locator('.makkah-clock-card').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));expect(bounds.scroll).toBeLessThanOrEqual(bounds.width+1);
 await expect(page.locator('#deen-home-prayer-heading')).toContainText(heading);
 await expect(page.locator('#deen-bottom-nav button').nth(3).locator('[data-people-icon="true"] svg circle')).toHaveCount(1);
 await expect(page.locator('#deen-home-universes .deen-universe-trigger').nth(4).locator('[data-people-icon="true"]')).toHaveCount(1);
 await page.locator('#deen-bottom-nav button').nth(3).click();await expect(page.locator('#community')).toBeVisible();
});

test('opening fills a tall portrait without stretching the arc or rosette and restores system bars',async({page})=>{
 await page.setViewportSize({width:412,height:892});
 await page.clock.install({time:new Date('2026-12-16T09:00:00Z')});
 await page.clock.pauseAt(new Date('2026-12-16T09:00:01Z'));
 await page.addInitScript(()=>{window.openingMessages=[];window.DeenOneAndroid={postMessage:s=>window.openingMessages.push(JSON.parse(s))};});
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.route('**/noor-opening.webp',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="941" height="1672"><rect width="941" height="1672" fill="green"/></svg>'}));
 await page.goto('/vision.html',{waitUntil:'domcontentloaded'});
 const overlay=page.locator('#deen-opening');await expect(overlay).toHaveClass(/deen-opening-artwork-ready/);
 const b=await overlay.evaluate(el=>{const stage=el.querySelector('.deen-opening-stage'),im=el.querySelector('.deen-opening-artwork'),skip=el.querySelector('#deen-opening-skip');return {overlay:el.getBoundingClientRect().toJSON(),image:im.getBoundingClientRect().toJSON(),skip:skip.getBoundingClientRect().toJSON(),top:getComputedStyle(stage,'::before').backgroundImage,bottom:getComputedStyle(stage,'::after').backgroundImage,overflow:getComputedStyle(el).overflow};});
 expect(b.overlay.height).toBeCloseTo(892,0);expect(b.image.width/b.image.height).toBeCloseTo(941/1672,2);
 expect(b.top).toContain('noor-opening.webp');expect(b.bottom).toContain('noor-opening.webp');expect(b.overflow).toBe('hidden');
 const geometry=await overlay.locator('.deen-opening-stage').evaluate(stage=>{const before=getComputedStyle(stage,'::before'),after=getComputedStyle(stage,'::after'),r=stage.getBoundingClientRect(),message=stage.querySelector('.deen-opening-artwork-message').getBoundingClientRect();return {beforeHeight:parseFloat(before.height),beforeTop:parseFloat(before.top),afterHeight:parseFloat(after.height),afterBottom:parseFloat(after.bottom),beforeTransform:before.transform,afterTransform:after.transform,afterSize:after.backgroundSize,stageHeight:r.height,stageWidth:r.width,stageTop:r.top,stageBottom:r.bottom,messageTop:message.top,messageBottom:message.bottom,viewport:innerHeight};});
 expect(geometry.beforeTransform).toBe('none');expect(geometry.afterTransform).toBe('none');
 expect(geometry.stageTop).toBeCloseTo(0,0);expect(geometry.stageBottom).toBeCloseTo(geometry.viewport,0);
 expect(geometry.beforeTop).toBeCloseTo(geometry.stageWidth*1140/941,0);
 expect(geometry.afterHeight).toBeCloseTo(geometry.stageWidth*282/941,0);
 // Chromium serializes the default auto second dimension as a single value.
 expect(geometry.afterSize).toMatch(/^100%(?: auto)?$/);expect(geometry.afterBottom).toBe(0);
 expect(geometry.beforeTop+geometry.beforeHeight+geometry.afterHeight).toBeCloseTo(geometry.stageHeight,0);
 expect(geometry.messageTop).toBeGreaterThanOrEqual(geometry.stageTop+geometry.beforeTop-1);
 expect(geometry.messageBottom).toBeLessThanOrEqual(geometry.stageBottom-geometry.afterHeight+1);
 expect(b.skip.top).toBeGreaterThan(geometry.messageBottom);expect(b.skip.bottom).toBeLessThanOrEqual(geometry.stageBottom);
 await overlay.locator('#deen-opening-skip').evaluate(button=>button.click());await page.clock.fastForward(600);await expect(overlay).toHaveCount(0);
 await expect.poll(()=>page.evaluate(()=>window.openingMessages.filter(m=>m.type==='openingFinished').length)).toBe(1);
});

for(const [native,language] of [[true,'fr'],[true,'ar'],[false,'fr']])test('V230 toolbar Back follows native shell capability: '+native+' '+language,async({page})=>{
 await page.addInitScript(native=>Object.defineProperty(navigator,'userAgent',{configurable:true,get:()=> 'Mozilla/5.0 (Linux; Android 16) Chrome/145.0'+(native?' DeenOneAndroid/1':'')}),native);
 await openHome(page,{language});await expect.poll(()=>page.evaluate(()=>typeof window.deenNavigateBack)).toBe('function');
 await page.locator('#deen-bottom-nav button').nth(1).click();await expect(page.locator('#prayer')).toBeVisible();
 await page.locator('#deen-bottom-nav button').nth(2).click();await expect(page.locator('#quran')).toBeVisible();
 if(native){
  await expect(page.locator('#deen-page-back')).toBeHidden();await expect(page.locator('#deen-page-back')).toHaveCSS('display','none');await expect(page.locator('#deen-page-name')).toBeVisible();
  await page.locator('#deen-bottom-nav button').nth(4).click();await expect(page.locator('#deen-main-tabs')).toHaveClass(/deen-menu-open/);
  expect(await page.evaluate(()=>window.deenNavigateBack())).toBe('handled');await expect(page.locator('#deen-main-tabs')).not.toHaveClass(/deen-menu-open/);await expect(page.locator('#quran')).toBeVisible();
  expect(await page.evaluate(()=>window.deenNavigateBack())).toBe('handled');await expect(page.locator('#prayer')).toBeVisible();
  expect(await page.evaluate(()=>window.deenNavigateBack())).toBe('handled');await expect(page.locator('#home')).toBeVisible();
  expect(await page.evaluate(()=>window.deenNavigateBack())).toBe('root');
 }else{await expect(page.locator('#deen-page-back')).toBeVisible();await page.locator('#deen-page-back').click();await expect(page.locator('#prayer')).toBeVisible();}
});

for(const [language,account,mosques] of [
 ['fr','Mon compte','Mosquées proches'],['en','My account','Nearby mosques'],
 ['tr','Hesabım','Yakındaki camiler'],['de','Mein Konto','Moscheen in der Nähe'],
 ['ar','حسابي','المساجد القريبة']
])test('Noor layout, family activities, localized calendar and menu: '+language,async({page})=>{
 await openHome(page,{language,now:'2026-12-17T10:16:00Z'});
 const quick=page.locator('.noor-quick');
 await expect(quick.locator('button')).toHaveCount(4);
 await quick.locator('button').nth(2).click();
 const family=page.locator('#noor-family[open]');
 await expect(family.locator('.noor-family-links button')).toHaveCount(4);
 await family.locator('.noor-family-links button').first().click();
 await expect(page.locator('#deen-prayer-kids-quiz')).toHaveAttribute('open','');
 await expect(page.locator('#deen-prayer-kids-quiz summary')).toBeInViewport();
 await page.locator('#deen-bottom-nav button').first().click();
 await page.locator('#noor-support').click();
 await expect(page.locator('#solidarity')).toBeVisible();
 await expect(page.locator('#solidarity :is(input,form,iframe)')).toHaveCount(0);
 await page.locator('#deen-bottom-nav button').last().click();
 const drawer=page.locator('#deen-drawer-groups');
 await expect(drawer.locator('[data-menu-route=mosques]')).toHaveText(mosques);
 await drawer.locator('input[type=search]').fill(account);
 await expect(drawer.locator('[data-menu-route=account]')).toBeVisible();
 await expect(drawer.locator('[data-menu-route=mosques]')).toBeHidden();
 await drawer.locator('[data-menu-route=account]').click();
 await expect(page.locator('#deen-page-name')).toHaveText(account);
 await page.locator('#deen-bottom-nav button').last().click();
 await expect(drawer.locator('input[type=search]')).toHaveValue('');
 await drawer.locator('[data-menu-route=calendar]').click();
 if(language==='ar')await expect(page.locator('#month')).toContainText('رجب');
 const labels={fr:'méthode 12',en:'method 12',de:'Methode 12',tr:'yöntem 12',ar:'فرنسا'};
 await expect(page.locator('#prayer-method option[value="12"]')).toContainText(labels[language]);
 await expect(page.locator('#calendar-grid .today small')).toBeVisible();
 expect(await page.locator('#calendar-grid .today').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await page.setViewportSize({width:320,height:740});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('Noor daily checklist and prayer location labels survive language changes at 320px',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:320,height:740});
 await openHome(page,{language:'ar',now:'2026-12-17T10:16:00Z'});
 const route=id=>page.evaluate(id=>document.querySelector('[data-tab="'+id+'"]').click(),id);
 await route('routine');
 const task=page.locator('#routine-tasks label').nth(1);
 await expect(task).toContainText('قراءة القرآن');
 await task.click();
 await expect(page.locator('#routine-progress')).toHaveText('1 / 5');
 await expect(page.locator('#review-summary')).toContainText('لا توجد سور');
 await expect(page.locator('#self-training [data-noor-copy=visible]')).toHaveText('إظهار النص');
 await route('settings');
 page.once('dialog',dialog=>dialog.accept());
 await page.locator('#app-language').selectOption('de');
 await route('routine');
 await expect(task).toContainText('Koran lesen');
 await expect(task.locator('input')).toBeChecked();
 await route('prayer');
 await page.locator('#deen-prayer-settings > summary').click();
 await expect(page.locator('#prayer-location-manual-label')).toHaveText('Manueller Standort');
 const bounds=await page.locator('#prayer-location-choice label').evaluateAll(nodes=>nodes.map(el=>[el.offsetHeight,el.querySelector('span').offsetWidth,el.querySelector('input').offsetWidth]));
 expect(bounds).toHaveLength(2);
 for(const [height,width,radio] of bounds){
  expect(height).toBeGreaterThanOrEqual(44);
  expect(width).toBeGreaterThan(80);
  expect(radio).toBeLessThan(30);
 }
 expect(errors).toEqual([]);
});

test('V241 prayer schedule uses its own clock, skips sunrise and drops the old highlight',async({page})=>{
 await openHome(page,{now:'2026-12-04T04:55:00Z'});
 await page.locator('#deen-bottom-nav button').nth(1).click();
 const current=page.locator('#prayer-list [aria-current=time]');
 await expect(current).toHaveAttribute('data-prayer','Fajr');
 await page.clock.pauseAt(new Date('2026-12-04T04:59:58Z'));
 await page.clock.runFor(3000);
 await expect(current).toHaveAttribute('data-prayer','Dhuhr');
 await expect(page.locator('.noor-next-prayer [role=timer]')).toHaveText('05:59:59');
 await page.evaluate(()=>document.querySelector('#prayer-list').replaceChildren());
 await expect(page.locator('.noor-next-prayer')).toBeHidden();
});

for(const [language,west] of [['fr','O'],['en','W'],['de','W'],['tr','B'],['ar','غ']]){
 test('V241 home compass honors manual location and rotates geographic north with sensor: '+language,async({page})=>{
  await page.addInitScript(()=>{
   window.gpsCalls=0;
   Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition(){window.gpsCalls++}}});
   Object.defineProperty(window,'DeviceOrientationEvent',{value:class extends Event{},configurable:true});
  });
  await page.setViewportSize({width:320,height:740});
  await openHome(page,{language});
  await page.locator('#noor-home-qibla').click();
  const dial=page.locator('.qibla-dial'),card=page.locator('.qibla-card');
  await expect(dial).toBeVisible();
  await expect(page.locator('#qibla-needle')).toBeHidden();
  await expect(page.locator('.qibla-w')).toHaveText(west);
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('deen-qibla-city',{detail:{angle:120,city:'Lyon'}})));
  await expect(page.locator('#noor-qibla-origin')).toContainText('Lyon');
  await page.locator('#qibla-orient').click();
  const point=alpha=>page.evaluate(alpha=>window.dispatchEvent(Object.assign(new Event('deviceorientationabsolute'),{absolute:true,alpha})),alpha);
  await point(270);
  await expect(card).toHaveAttribute('data-qibla-mode','sensor');
  await expect(page.locator('#qibla-needle')).toHaveAttribute('style',/rotate\(30deg\)/);
  await expect(page.locator('#noor-compass-rose')).toHaveAttribute('style',/--north: -90deg/);
  await point(133);
  await page.clock.runFor(550);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.clock.runFor(8200);
  await expect(card).toHaveAttribute('data-qibla-mode','north');
  await expect(page.locator('#noor-compass-rose')).toHaveAttribute('style',/--north: (?:0|360|-360)deg/);
  expect(await page.evaluate(()=>window.gpsCalls)).toBe(0);
  await page.locator('#noor-qibla-city').click();
  await expect(page.locator('#deen-prayer-settings')).toHaveAttribute('open','');
  await expect(page.locator('#prayer-city')).toBeVisible();
  await page.locator('#prayer-city').fill('');
  await expect(card).toHaveAttribute('data-qibla-mode','unavailable');
 });
}

test('V241 late GPS fixes cannot override the city once the compass has closed',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition(ok){window.resolveGps=ok}}});
 });
 await openHome(page);
 await page.locator('#noor-home-qibla').click();
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('deen-qibla-city',{detail:{angle:120,city:'Lyon'}})));
 await page.locator('#qibla-locate').click();
 await page.locator('#deen-page-back').click();
 await expect(page.locator('#home')).toBeVisible();
 await page.evaluate(()=>window.resolveGps({coords:{latitude:48,longitude:2,accuracy:13}}));
 await page.locator('#noor-home-qibla').click();
 await expect(page.locator('#noor-qibla-origin')).toContainText('Lyon');
 await expect(page.locator('#qibla-angle')).toContainText('120');
});

test('V242 Arabic prayer names are localized from the very first render and after reconnecting',async({page})=>{
 await page.addInitScript(()=>{
  window.prayerFrames=[];
  const observer=new MutationObserver(()=>{
   const labels=[...document.querySelectorAll('#home-prayer-times small')].map(el=>el.textContent);
   if(labels.length===5&&window.prayerFrames.length===0){
    window.prayerFrames.push([labels,document.getElementById('home-next-prayer').textContent]);
    observer.disconnect();
   }
  });
  observer.observe(document,{subtree:true,childList:true});
 });
 await openHome(page,{language:'ar',now:'2026-12-17T10:16:00Z'});
 const labels=['الفجر','الظهر','العصر','المغرب','العشاء'];
 const [first,summary]=await page.evaluate(()=>window.prayerFrames[0]);
 expect(first).toEqual(labels);
 expect(summary).toContain('الظهر');
 const repeat=await page.evaluate(()=>new Promise(resolve=>{
  window.addEventListener('deen-prayer-timings',()=>queueMicrotask(()=>{
   resolve([...document.querySelectorAll('#home-prayer-times small')].map(el=>el.textContent));
  }),{once:true});
  window.dispatchEvent(new Event('online'));
 }));
 expect(repeat).toEqual(labels);
 await expect(page.locator('#home-next-prayer')).toContainText('الظهر');
});

for(const [language,width,height] of [['fr',740,350],['ar',800,360],['tr',890,390],['de',640,320],['en',568,320]]){
 test('V243 home clock and prayer actions clear landscape navigation: '+language,async({page})=>{
  const portrait={width:390,height:844};
  await page.setViewportSize(portrait);
  await openHome(page,{language,now:'2026-12-17T06:13:33Z'});
  await page.evaluate(()=>{
   localStorage.setItem('deen-one-local-profile-v1',JSON.stringify({name:'Amine'}));
   window.dispatchEvent(new CustomEvent('deen-auth-state',{detail:{user:{}}}));
  });
  const clock=page.locator('#home .makkah-clock-card'),prayers=page.locator('#home .prayer-home');
  const stacked=async()=>expect((await prayers.boundingBox()).y).toBeGreaterThan((await clock.boundingBox()).y);
  await stacked();
  await page.setViewportSize({width,height});
  await expect(page.locator('#home')).toHaveCSS('display','grid');
  const left=(await clock.boundingBox()).x,right=(await prayers.boundingBox()).x;
  expect(language==='ar'?left>right:left<right).toBe(true);
  const nav=await page.locator('#deen-bottom-nav').boundingBox();
  for(const selector of ['.makkah-clock-face','.makkah-calendar-link','#home-prayer-times','#noor-home-qibla','.noor-prayer-actions summary']){
   const box=await page.locator('#home '+selector).boundingBox();
   expect(box.y,selector).toBeGreaterThanOrEqual(0);
   expect(box.y+box.height,selector).toBeLessThanOrEqual(nav.y+1);
   if(selector!=='#home-prayer-times')expect(box.height,selector).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.locator('#deen-account-shortcut').click();
  await expect(page.locator('#deen-profile-menu-settings')).toBeInViewport();
  await page.locator('#deen-account-shortcut').click();
  await page.locator('#home .noor-prayer-actions summary').click();
  await expect(page.locator('#adhan-play')).toBeVisible();
  await page.setViewportSize(portrait);
  await stacked();
  await expect(page.locator('#adhan-play')).toBeVisible();
 });
}

test('spiritual progress stays private on home, switches days and links to the original tools at 320px',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:320,height:740});
 await openHome(page,{now:'2026-12-18T10:16:00Z'});
 await page.evaluate(()=>{
  localStorage.setItem('deen-prayer-journal-v1',JSON.stringify({'2026-12-17':['fajr','isha'],'2026-12-18':['fajr']}));
  localStorage.setItem('deen-quran-plan-pages','[1,2,2,604]');
 });
 const open=page.locator('#noor-progress-open'),panel=page.locator('#noor-progress');
 await expect(panel).toBeHidden();await open.click();
 await expect(panel).toBeVisible();
 const prayers=panel.locator('[data-metric="prayers"] dd');
 await expect(prayers).toHaveText('3');
 await expect(panel.locator('[data-metric="pages"] dd')).toHaveText('3 / 604');
 const pageMetric=panel.locator('[data-metric="pages"] dd');
 await page.evaluate(()=>{
  localStorage.setItem('deen-quran-plan-pages','{broken');
  window.dispatchEvent(new StorageEvent('storage',{key:'deen-quran-plan-pages',newValue:'{broken'}));
 });
 await expect(pageMetric).toHaveText('—');
 await expect(panel).toContainText('Certaines données sont indisponibles.');
 await page.evaluate(()=>{
  localStorage.setItem('deen-quran-plan-pages','[1,2,2,604]');
  localStorage.setItem('deen-quran-khatm-pending','{broken');
  window.dispatchEvent(new StorageEvent('storage',{key:'deen-quran-khatm-pending',newValue:'{broken'}));
 });
 await expect(pageMetric).toHaveText('—');
 await page.evaluate(()=>{
  localStorage.removeItem('deen-quran-khatm-pending');
  window.dispatchEvent(new StorageEvent('storage',{key:'deen-quran-khatm-pending',newValue:null}));
 });
 await expect(pageMetric).toHaveText('3 / 604');

 await panel.locator('[data-period="2026-12-17"]').click();
 await expect(prayers).toHaveText('2');
 for(const [lang,title] of [['de','Meine spirituelle Entwicklung'],['tr','Manevi gelişimim'],['en','My spiritual progress'],['ar','تقدّمي الإيماني'],['fr','Ma progression spirituelle']]){
  await page.evaluate(lang=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr'},lang);
  await expect(panel.locator('h3')).toHaveText(title);
  await expect(panel.locator('[aria-pressed=true]')).toHaveAttribute('data-period','2026-12-17');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 }
 for(const [route,section] of [['prayer','#deen-prayer-journal'],['quran','#quran-daily-goals'],['self-training','#deen-hafiz-path']]){
  await panel.locator('[data-destination="'+route+'"]').click();
  await expect(page.locator(section)).toBeVisible();
  await page.evaluate(()=>document.querySelector('[data-tab="routine"]').click());
 }
 expect(errors).toEqual([]);
});
