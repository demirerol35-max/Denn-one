const {test,expect}=require('@playwright/test');
async function setup(page,{language='fr',native=false}={}){
 await page.addInitScript(({language,native})=>{
  sessionStorage.setItem('deen-opening-seen','1');sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language',language);
  window.mediaCalls=[];window.testSounds=[];
  if(native){window.DeenOneMedia={postMessage(raw){const r=JSON.parse(raw);window.mediaCalls.push(r);setTimeout(()=>window.DeenOneMedia.onmessage?.({data:JSON.stringify({id:r.id,ok:true,version:1,state:{},downloading:false,download:{}})}),0)}}}
  window.Audio=class {
   constructor(){this.currentTime=0;this.paused=true;this.ended=false;this.duration=60;this.events={};window.testSounds.push(this)}
   addEventListener(name,fn){this.events[name]=fn}
   async play(){this.paused=false;this.events.loadedmetadata?.();this.onplay?.()}
   pause(){this.paused=true;this.onpause?.()}
  };
 },{language,native});
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.hostname==='127.0.0.1')return r.continue();
  if(u.hostname==='api.alquran.cloud'){
   if(u.pathname==='/v1/meta')return r.fulfill({json:{code:200,data:{surahs:{references:Array.from({length:114},(_,i)=>({number:i+1,englishName:'Surah '+(i+1),name:'سورة'}))}}}});
   const match=u.pathname.match(/\/surah\/(\d+)\/([a-z.]+)$/);if(match){const n=Number(match[1]),id=match[2];return r.fulfill({json:{code:200,data:{number:n,numberOfAyahs:40,englishName:'Surah '+n,edition:{identifier:id,englishName:id},ayahs:Array.from({length:40},(_,i)=>({numberInSurah:i+1,text:'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ '+(i+1),audio:'https://cdn.islamic.network/quran/audio/128/'+(id.startsWith('ar.')?id:'ar.alafasy')+'/'+(i+1)+'.mp3'}))}}})}
  }
  if(u.hostname==='cdn.islamic.network')return r.fulfill({body:Buffer.from([1,2,3,4]),contentType:'audio/mpeg'});
  return r.abort();
 });
 await page.goto('/vision.html');await page.locator('[data-tab="quran"]').first().evaluate(el=>el.click());
 await expect(page.locator('#verses')).toHaveAttribute('aria-busy','false');await expect(page.locator('#quran-audio-options')).toBeAttached();
}
async function openAudio(page){if(await page.locator('#quran-tools').getAttribute('open')===null)await page.locator('#quran-tools > summary').click();if(await page.locator('#quran-audio-options').getAttribute('open')===null)await page.locator('#quran-audio-options > summary').click()}
for(const lang of ['fr','en','tr','de','ar'])test(`compact reader, fixed controls, immersive exit and language: ${lang}`,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await setup(page,{language:lang});await expect(page.locator('#quran details[open]')).toHaveCount(0);
 if(lang==='fr')await page.screenshot({path:test.info().outputPath('reader-mobile.png')});
 const top=await page.locator('#verses .quran-ayah').first().boundingBox();expect(top.y).toBeLessThan(570);
 await page.locator('#verses .quran-ayah').last().scrollIntoViewIfNeeded();for(const id of ['quran-play-toggle','recite-stop','recite-next','recite-prev'])await expect(page.locator('#'+id)).toBeInViewport();
 const controls=await page.locator('.quran-mini-controls').boundingBox();expect(controls.height).toBeLessThan(160);
 await page.locator('#quran-immersive').click();await expect(page.locator('#quran-immersive')).toHaveAttribute('aria-pressed','true');await page.keyboard.press('Escape');await expect(page.locator('#quran-immersive')).toHaveAttribute('aria-pressed','false');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});
test('web pause, resume, speed, repeat cancellation and surah changes keep one player',async({page})=>{
 await setup(page);await page.locator('#quran-play-toggle').click();await expect(page.locator('#recite-state')).toContainText('Lecture');
 await page.evaluate(()=>{window.testSounds.at(-1).currentTime=12.5});await page.locator('#quran-play-toggle').click();await expect(page.locator('#recite-state')).toContainText('En pause');await page.locator('#quran-play-toggle').click();
 expect(await page.evaluate(()=>window.testSounds.at(-1).currentTime)).toBe(12.5);
 await openAudio(page);await page.locator('#quran-speed').selectOption('0.75');expect(await page.evaluate(()=>window.testSounds.at(-1).playbackRate)).toBe(.75);
 await page.locator('#recite-next').click();await expect(page.locator('#recite-state')).toContainText('Verset 2');
 await page.locator('#surah').selectOption('18');await expect(page.locator('#verses')).toHaveAttribute('aria-busy','false');expect(await page.evaluate(()=>window.testSounds.filter(a=>!a.paused).length)).toBe(0);
 await page.locator('#quran-play-toggle').click();await expect(page.locator('#recite-state')).toContainText('18');
 const activeSounds=()=>page.evaluate(()=>window.testSounds.filter(a=>!a.paused).length);
 // The status can render before asynchronous audio playback starts.
 await expect.poll(activeSounds).toBe(1);
 // Check again after queued playback callbacks can run: no delayed second player.
 await page.waitForTimeout(300);
 expect(await activeSounds()).toBe(1);
});
test('native bridge receives queue and controls without starting HTML audio',async({page})=>{
 await setup(page,{native:true});await page.locator('#quran-play-toggle').click();await expect.poll(()=>page.evaluate(()=>window.mediaCalls.filter(c=>c.type==='load').length)).toBe(1);
 expect(await page.evaluate(()=>window.testSounds.length)).toBe(0);
 const payload=await page.evaluate(()=>window.mediaCalls.find(c=>c.type==='load').payload);expect(payload.tracks).toHaveLength(40);expect(payload.reciter).toBe('ar.alafasy');
 await page.evaluate(()=>window.DeenOneMedia.onmessage({data:JSON.stringify({event:'state',state:{surah:112,title:'Surah 112',reciter:'ar.alafasy',index:9,total:40,position:2500,playing:true,reason:'playing'}})}));
 await expect(page.locator('#recite-state')).toContainText('Verset 10');await expect(page.locator('#ayah-112-10')).toHaveClass(/is-listening/);
 // The reader polls native status every two seconds, even after a pause.
 // Check only new commands and reject missing, duplicate or wrong controls.
 const beforePause=await page.evaluate(()=>window.mediaCalls.length);
 await page.locator('#quran-play-toggle').click();
 await expect.poll(()=>page.evaluate(start=>window.mediaCalls.slice(start)
  .map(call=>call.type).filter(type=>type!=='status'),beforePause)).toEqual(['pause']);
 expect(await page.evaluate(()=>window.testSounds.length)).toBe(0);
});
test('audio download and text copy survive offline reload and can be removed',async({page,context})=>{
 await setup(page);await openAudio(page);await page.locator('#quran-audio-download').click();await expect(page.locator('#quran-audio-message')).toContainText('Audio enregistré');
 expect(await page.evaluate(async()=> (await (await caches.open('deen-quran-audio-v1')).keys()).length)).toBe(40);
 await page.evaluate(()=>navigator.serviceWorker.ready);await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await page.route('https://api.alquran.cloud/**',route=>route.abort('internetdisconnected'));
 await page.route('https://cdn.islamic.network/**',route=>route.abort('internetdisconnected'));
 expect(await page.evaluate(async()=> (await (await caches.open('deen-quran-text-v1')).keys()).length)).toBeGreaterThan(0);
 await context.setOffline(true);await page.reload();await page.locator('[data-tab="quran"]').first().evaluate(el=>el.click());await expect(page.locator('#quran-status')).toContainText('copie locale');
 await page.locator('#quran-play-toggle').click();await expect.poll(()=>page.evaluate(()=>window.testSounds.at(-1)?.src?.startsWith('blob:'))).toBe(true);
 await openAudio(page);await page.locator('#quran-audio-delete').click();await expect(page.locator('#quran-audio-message')).toContainText('supprimés');expect(await page.evaluate(()=>caches.has('deen-quran-audio-v1'))).toBe(false);
});
test('listening resume survives reload without automatic sound, favorites remain available',async({page})=>{
 await setup(page);await page.locator('#quran-play-toggle').click();await expect.poll(()=>page.evaluate(()=>window.testSounds.some(a=>!a.paused))).toBe(true);await page.evaluate(()=>{const a=window.testSounds.at(-1);a.currentTime=17;a.ontimeupdate?.()});await page.locator('#quran-play-toggle').click();
 await page.reload();await page.locator('[data-tab="quran"]').first().evaluate(el=>el.click());await expect(page.locator('#quran-listen-resume')).toBeVisible();expect(await page.evaluate(()=>window.testSounds.length)).toBe(0);
 await page.locator('#quran-listen-resume').click();await expect.poll(()=>page.evaluate(()=>window.testSounds.at(-1)?.currentTime)).toBe(17);
 await page.locator('#ayah-112-1 .quran-actions button').first().click();await expect(page.locator('#ayah-112-1')).toHaveClass(/marked/);
});

test('immersive reading exposes independent text controls in all five languages',async({page})=>{
 page.on('dialog',dialog=>dialog.accept());
 await setup(page);await page.locator('#quran-immersive').click();
 const controls=page.locator('.quran-immersive-settings');await expect(controls).toBeVisible();
 const latin=controls.locator('button').nth(0),translation=controls.locator('button').nth(1);
 const original=await page.locator('#quran-latin').isChecked();await latin.click();expect(await page.locator('#quran-latin').isChecked()).toBe(!original);
 const translated=await page.locator('#quran-french').isChecked();await translation.click();expect(await page.locator('#quran-french').isChecked()).toBe(!translated);expect(await page.locator('#quran-latin').isChecked()).toBe(!original);
 for(const [lang,label] of [['en','Translation'],['tr','Çeviri'],['de','Übersetzung'],['ar','الترجمة'],['fr','Traduction']]){
 await page.locator('#app-language').evaluate((el,lang)=>{el.value=lang;el.dispatchEvent(new Event('change',{bubbles:true}))},lang);await expect(translation).toHaveText(label);
 }
 await page.keyboard.press('Escape');await expect(controls).toBeHidden();
});

test('Juz and Hizb selectors navigate without starting audio',async({page})=>{
 await setup(page);
 await page.locator('#quran-tools > summary').click();
 await page.locator('#quran-divisions > summary').click();
 const juz=page.locator('#quran-division-30'),hizb=page.locator('#quran-division-60');
 await expect(juz.locator('option')).toHaveCount(30);
 await expect(hizb.locator('option')).toHaveCount(60);
 await juz.selectOption('1');await page.locator('#quran-divisions button').nth(0).click();
 await expect(page.locator('#surah')).toHaveValue('1');await expect(page.locator('#ayah-1-1')).toBeVisible();
 await expect(page.locator('#quran-divisions button').nth(0)).toBeEnabled();
 await hizb.selectOption('1');await page.locator('#quran-divisions button').nth(1).click();
 await expect(page.locator('#quran-divisions button').nth(1)).toBeEnabled();
 expect(await page.evaluate(()=>window.testSounds.filter(a=>!a.paused).length)).toBe(0);
});

test('automatic reading position survives reload independently of manual bookmark',async({page})=>{
 await setup(page);
 await page.evaluate(()=>localStorage.setItem('deen-quran-last',JSON.stringify({s:1,a:2})));
 await page.locator('#ayah-112-20').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('deen-quran-auto-position')||'null')?.s)).toBe(112);
 const saved=await page.evaluate(()=>localStorage.getItem('deen-quran-auto-position'));
 await page.reload();await page.locator('[data-tab="quran"]').first().evaluate(el=>el.click());
 await expect(page.locator('#verses')).toHaveAttribute('aria-busy','false');
 await expect(page.locator('#quran-auto-resume')).toBeEnabled();
 expect(await page.evaluate(()=>localStorage.getItem('deen-quran-auto-position'))).toBe(saved);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-quran-last')))).toEqual({s:1,a:2});
 expect(await page.evaluate(()=>window.testSounds.filter(a=>!a.paused).length)).toBe(0);
});

test('daily reading goals deduplicate confirmations and preserve previous days',async({page})=>{
 await setup(page);
 await page.evaluate(()=>{const d=new Date();d.setDate(d.getDate()-1);const day=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');localStorage.setItem('deen-quran-daily-goal',JSON.stringify({target:15,day,verses:['1:1','1:2']}));localStorage.setItem('deen-quran-goal-history',JSON.stringify({[day]:2}));localStorage.setItem('deen-quran-auto-position',JSON.stringify({s:112,a:1}));});
 await page.locator('#quran-tools > summary').click();await page.locator('#quran-daily-goals > summary').click();
 const goals=page.locator('#quran-daily-goals');await expect(goals.getByRole('spinbutton',{name:'Versets par jour',exact:true})).toHaveValue('15');await expect(goals.getByRole('progressbar',{name:'Versets confirmés',exact:true})).toHaveJSProperty('value',0);
 await goals.getByRole('button',{name:'Confirmer le dernier verset consulté',exact:true}).click();await goals.getByRole('button',{name:'Confirmer le dernier verset consulté',exact:true}).click();await expect(goals.getByRole('progressbar',{name:'Versets confirmés',exact:true})).toHaveJSProperty('value',1);
 const history=await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-quran-goal-history')));expect(Object.values(history).sort()).toEqual([1,2]);
 await expect(goals.locator('#quran-reading-calendar [aria-current="date"]')).toHaveCount(1);
});

test('Hafs reading plan counts unique valid pages independently of verse goals',async({page})=>{
 await setup(page);
 await page.locator('#quran-tools > summary').click();await page.locator('#quran-daily-goals > summary').click();
 const goals=page.locator('#quran-daily-goals'),input=goals.getByRole('spinbutton',{name:'Page Hafs lue',exact:true}),confirm=goals.getByRole('button',{name:'Confirmer la page',exact:true}),meter=goals.getByRole('progressbar',{name:'Pages confirmées',exact:true});
 await input.fill('1');await confirm.click();await confirm.click();await expect(meter).toHaveJSProperty('value',1);
 await input.fill('605');await confirm.click();await expect(meter).toHaveJSProperty('value',1);
 await input.fill('604');await confirm.click();await expect(meter).toHaveJSProperty('value',2);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-quran-plan-pages')))).toEqual([1,604]);
 await expect(goals.getByRole('progressbar',{name:'Versets confirmés',exact:true})).toHaveJSProperty('value',0);
 await page.reload();await page.locator('[data-tab="quran"]').first().evaluate(el=>el.click());await expect(page.locator('#verses')).toHaveAttribute('aria-busy','false');
 await page.locator('#quran-tools > summary').click();await page.locator('#quran-daily-goals > summary').click();await expect(meter).toHaveJSProperty('value',2);
});

test('completed Khatm restart requires confirmation and preserves history',async({page})=>{
 await setup(page);
 await page.evaluate(()=>{localStorage.setItem('deen-quran-plan-pages',JSON.stringify(Array.from({length:603},(_,i)=>i+1)));localStorage.setItem('deen-quran-plan-start','2026-01-01');localStorage.setItem('deen-quran-khatm-history',JSON.stringify([{completed:'2025-12-31'}]));});
 await page.locator('#quran-tools > summary').click();await page.locator('#quran-daily-goals > summary').click();
 const goals=page.locator('#quran-daily-goals'),restart=goals.getByRole('button',{name:'Commencer un nouveau Khatm',exact:true});
 await expect(restart).toBeDisabled();await goals.getByRole('spinbutton',{name:'Page Hafs lue',exact:true}).fill('604');await goals.getByRole('button',{name:'Confirmer la page',exact:true}).click();await expect(restart).toBeEnabled();
 page.once('dialog',d=>d.dismiss());await restart.click();await expect(restart).toBeEnabled();
 page.once('dialog',d=>d.accept());await restart.click();await expect(restart).toBeDisabled();await expect(goals.getByRole('progressbar',{name:'Pages confirmées',exact:true})).toHaveJSProperty('value',0);
 const history=await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-quran-khatm-history')));expect(history).toHaveLength(2);expect(history[0].completed).toBe('2025-12-31');expect(history[1].started).toBe('2026-01-01');
 await goals.locator('#quran-khatm-history-toggle').click();
 const saved=goals.locator('#quran-khatm-history-list li');
 await expect(saved).toHaveCount(2);
 await expect(saved.first().locator('time').nth(0)).toHaveAttribute('datetime',history[1].completed);
 await expect(saved.first().locator('time').nth(1)).toHaveAttribute('datetime',history[1].started);

});

test('interrupted Khatm archive recovers exactly once after reload',async({page})=>{
 await setup(page);
 const history=[{completed:'2026-01-31',started:'2026-01-01'}];
 await page.evaluate(history=>{localStorage.setItem('deen-quran-plan-pages',JSON.stringify(Array.from({length:604},(_,i)=>i+1)));localStorage.setItem('deen-quran-khatm-history',JSON.stringify(history));localStorage.setItem('deen-quran-khatm-pending',JSON.stringify({history,pages:[],start:'2026-02-01'}));},history);
 for(let i=0;i<2;i++){
 await page.reload();await page.locator('[data-tab="quran"]').first().evaluate(el=>el.click());await expect(page.locator('#verses')).toHaveAttribute('aria-busy','false');
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('deen-quran-khatm-pending'))).toBe(null);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-quran-khatm-history')))).toEqual(history);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-quran-plan-pages')))).toEqual([]);
 expect(await page.evaluate(()=>localStorage.getItem('deen-quran-plan-start'))).toBe('2026-02-01');
 }
});

test('Khatm archiving refuses unreadable or stale history and explicitly retries an interrupted reset',async({page})=>{
 await page.setViewportSize({width:320,height:740});await setup(page);
 const previous=[{completed:'2026-01-31',started:'2026-01-01'}];
 const complete=JSON.stringify(Array.from({length:604},(_,i)=>i+1));
 await page.evaluate(({complete})=>{
  localStorage.setItem('deen-quran-plan-pages',complete);
  localStorage.setItem('deen-quran-plan-start','2026-01-01');
  localStorage.setItem('deen-quran-khatm-history','{broken');
  localStorage.setItem('deen-khatm-day-v1','{}');
 },{complete});
 await page.locator('#quran-tools > summary').click();await page.locator('#quran-daily-goals > summary').click();
 const goals=page.locator('#quran-daily-goals'),restart=goals.getByRole('button',{name:'Commencer un nouveau Khatm',exact:true});
 const retry=goals.getByRole('button',{name:'Réessayer la récupération',exact:true}),count=goals.locator('#quran-khatm-history-count');
 await expect(count).toHaveText('Lectures intégrales terminées : —');await expect(restart).toBeDisabled();
 await expect(goals.locator('#quran-khatm-archive-status')).toContainText('Historique du Khatm indisponible.');
 expect(await page.evaluate(()=>localStorage.getItem('deen-quran-khatm-history'))).toBe('{broken');
 await page.evaluate(previous=>{
  localStorage.setItem('deen-quran-khatm-history',JSON.stringify(previous));
  window.dispatchEvent(new StorageEvent('storage',{key:'deen-quran-khatm-history'}));
 },previous);
 await expect(restart).toBeEnabled();await expect(count).toHaveText('Lectures intégrales terminées : 1');
 // Simulate another tab changing the saved reading while the dialog is open.
 await page.evaluate(()=>{
  window.savedConfirm=window.confirm;
  window.confirm=()=>{localStorage.setItem('deen-quran-plan-pages','[1,2]');return true;};
 });
 await restart.click();await expect(restart).toBeDisabled();
 expect(await page.evaluate(()=>localStorage.getItem('deen-quran-plan-pages'))).toBe('[1,2]');
 expect(await page.evaluate(()=>localStorage.getItem('deen-quran-khatm-pending'))).toBe(null);
 await page.evaluate(complete=>{
  window.confirm=window.savedConfirm;
  localStorage.setItem('deen-quran-plan-pages',complete);
  window.dispatchEvent(new StorageEvent('storage',{key:'deen-quran-plan-pages'}));
  window.savedSetItem=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){
   if(key==='deen-quran-plan-start')throw new DOMException('Full','QuotaExceededError');
   return window.savedSetItem.call(this,key,value);
  };
 },complete);
 await expect(restart).toBeEnabled();
 page.once('dialog',d=>d.accept());await restart.click();
 await expect(count).toHaveText('Lectures intégrales terminées : —');
 await expect(retry).toBeVisible();await expect(restart).toBeDisabled();
 const marker=await page.evaluate(()=>localStorage.getItem('deen-quran-khatm-pending'));expect(marker).toBeTruthy();
 // Other page actions cannot silently recover then mark a page of the new cycle.
 await goals.getByRole('spinbutton',{name:'Page Hafs lue',exact:true}).fill('2');
 await goals.getByRole('button',{name:'Confirmer la page',exact:true}).click();
 expect(await page.evaluate(()=>localStorage.getItem('deen-quran-khatm-pending'))).toBe(marker);
 await page.evaluate(()=>{Storage.prototype.setItem=window.savedSetItem;});
 await retry.click();await expect(retry).toBeHidden();await expect(count).toHaveText('Lectures intégrales terminées : 2');
 expect(await page.evaluate(()=>localStorage.getItem('deen-quran-plan-pages'))).toBe('[]');
 expect(await page.evaluate(()=>localStorage.getItem('deen-quran-khatm-pending'))).toBe(null);
 expect(await page.evaluate(()=>localStorage.getItem('deen-khatm-day-v1'))).toBe(null);
 const history=await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-quran-khatm-history')));expect(history[0]).toEqual(previous[0]);expect(history).toHaveLength(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 await page.reload();await page.locator('[data-tab="quran"]').first().evaluate(el=>el.click());
 await expect(page.locator('#verses')).toHaveAttribute('aria-busy','false');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-quran-khatm-history')))).toEqual(history);
});


test.describe('Khatm archive consultation',()=>{
 test.use({timezoneId:'America/Los_Angeles'});
 test('saved Khatms show exact civil dates, paginate, translate and never write progress',async({page})=>{
  await page.setViewportSize({width:320,height:740});await setup(page);
  await page.locator('#quran-tools > summary').click();await page.locator('#quran-daily-goals > summary').click();
  const goals=page.locator('#quran-daily-goals'),toggle=goals.locator('#quran-khatm-history-toggle'),panel=goals.locator('#quran-khatm-history-panel');
  const list=panel.locator('#quran-khatm-history-list'),more=panel.locator('#quran-khatm-history-more'),count=goals.locator('#quran-khatm-history-count');
  await expect(toggle).toBeHidden();
  const history=Array.from({length:10},(_,i)=>({completed:'2026-03-'+String(i+1).padStart(2,'0')}));
  history.push({completed:'2026-03-29'},{completed:'2026-03-29',started:'2026-03-01'});
  const write=async(key,value)=>page.evaluate(({key,value})=>{
   if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
   window.dispatchEvent(new StorageEvent('storage',{key,newValue:value}));
  },{key,value});
  await write('deen-quran-plan-pages','[1,2]');
  await write('deen-quran-khatm-history',JSON.stringify(history));
  const saved=async()=>page.evaluate(()=>['deen-quran-plan-pages','deen-quran-plan-start','deen-quran-khatm-history','deen-quran-khatm-pending','deen-khatm-day-v1'].map(k=>localStorage.getItem(k)));
  const before=await saved();
  await expect(count).toHaveText('Lectures intégrales terminées : 12');
  await expect(toggle).toHaveAttribute('aria-expanded','false');await expect(list.locator('li')).toHaveCount(0);
  await toggle.click();await expect(panel).toBeVisible();await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(list.locator('li')).toHaveCount(10);
  const first=list.locator('li').nth(0),second=list.locator('li').nth(1);
  await expect(first.locator('time').nth(0)).toHaveAttribute('datetime','2026-03-29');
  await expect(first.locator('time').nth(1)).toHaveAttribute('datetime','2026-03-01');
  await expect(first.locator('time').nth(0)).toHaveText('29 mars 2026');
  await expect(second.locator('time')).toHaveAttribute('datetime','2026-03-29');
  await expect(second).toContainText('Début du programme non renseigné');
  await expect(more).toHaveText('Afficher 2 autres');await more.click();
  await expect(list.locator('li')).toHaveCount(12);await expect(more).toBeHidden();
  await expect(list.locator('li').last().locator('time')).toHaveAttribute('datetime','2026-03-01');
  expect(await saved()).toEqual(before);
  const language=page.locator('#app-language');
  // The settings screen asks for confirmation before committing a language
  // change. Playwright dismisses unhandled dialogs; that is a cancelled change.
  const switchLanguage=async(lang,accept)=>{
   const dialogPending=page.waitForEvent('dialog');
   const dispatch=language.evaluate((el,lang)=>{el.value=lang;el.dispatchEvent(new Event('change',{bubbles:true}))},lang);
   const dialog=await dialogPending,type=dialog.type();
   if(accept)await dialog.accept();else await dialog.dismiss();
   await dispatch;expect(type).toBe('confirm');
  };
  await switchLanguage('en',false);
  await expect(language).toHaveValue('fr');await expect(toggle).toHaveText('Masquer l’historique');
  await expect(list.locator('li')).toHaveCount(12);expect(await saved()).toEqual(before);
  for(const [lang,label] of [['en','Hide history'],['tr','Geçmişi gizle'],['de','Verlauf ausblenden'],['ar','إخفاء السجل'],['fr','Masquer l’historique']]){
   await switchLanguage(lang,true);
   await expect(language).toHaveValue(lang);await expect(page.locator('html')).toHaveAttribute('lang',lang);
   await expect(page.locator('html')).toHaveAttribute('dir',lang==='ar'?'rtl':'ltr');
   await expect.poll(()=>page.evaluate(()=>localStorage.getItem('deen-app-language'))).toBe(lang);
   await expect(toggle).toHaveText(label);await expect(list.locator('li')).toHaveCount(12);
   await expect(first.locator('time').nth(0)).toHaveAttribute('datetime','2026-03-29');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
  expect(await saved()).toEqual(before);
  await write('deen-quran-khatm-pending','{broken');
  await expect(toggle).toBeHidden();await expect(panel).toBeHidden();await expect(list.locator('li')).toHaveCount(0);
  await expect(count).toHaveText('Lectures intégrales terminées : —');
  await write('deen-quran-khatm-pending',null);
  await expect(toggle).toHaveAttribute('aria-expanded','false');await toggle.click();
  await expect(list.locator('li')).toHaveCount(10);
  await write('deen-quran-khatm-history','{broken');
  await expect(panel).toBeHidden();await expect(list.locator('li')).toHaveCount(0);
  expect(await page.evaluate(()=>localStorage.getItem('deen-quran-khatm-history'))).toBe('{broken');
  await write('deen-quran-khatm-history',JSON.stringify(history));
  expect(await saved()).toEqual(before);
 });
});

test('voice search fills editable query and stops when search closes',async({page})=>{
 await page.addInitScript(()=>{window.voiceStops=0;window.SpeechRecognition=class{start(){window.activeVoice=this}abort(){window.voiceStops++;this.onend?.()}}});
 await setup(page);await page.locator('#quran-tools > summary').click();await page.locator('#quran-global-search > summary').click();
 const voice=page.locator('#quran-voice-search');await voice.click();await expect(voice).toHaveAttribute('aria-pressed','true');
 await page.evaluate(()=>window.activeVoice.onresult({results:[[{transcript:'Miséricorde'}]]}));await expect(page.locator('#quran-global-search input[type=search]')).toHaveValue('Miséricorde');
 await page.locator('#quran-global-search > summary').click();await expect(voice).toHaveAttribute('aria-pressed','false');expect(await page.evaluate(()=>window.voiceStops)).toBe(1);
});

for(const [lang,locale,label] of [['fr','fr-FR','Dicter'],['en','en-US','Dictate'],['tr','tr-TR','Sesle ara'],['de','de-DE','Diktieren'],['ar','ar-SA','بحث صوتي']])test('voice search locale and label: '+lang,async({page})=>{
 await page.addInitScript(()=>{window.SpeechRecognition=class{start(){window.voiceLocale=this.lang}abort(){}}});
 await setup(page,{language:lang});await page.locator('#quran-tools > summary').click();await page.locator('#quran-global-search > summary').click();const voice=page.locator('#quran-voice-search');await expect(voice).toContainText(label);await voice.click();expect(await page.evaluate(()=>window.voiceLocale)).toBe(locale);await voice.click();await expect(voice).toHaveAttribute('aria-pressed','false');
});

for(const lang of ['fr','en','tr','de','ar'])test(`player toggle, seek and expansion preserve focus: ${lang}`,async({page})=>{
 await setup(page,{language:lang});await page.setViewportSize({width:320,height:780});
 const toggle=page.locator('#quran-play-toggle');
 await expect(page.locator('#recite-play')).toBeHidden();await expect(page.locator('#recite-pause')).toBeHidden();
 const playLabel=await toggle.getAttribute('aria-label');await toggle.click();await expect(toggle).not.toHaveAttribute('aria-label',playLabel);
 await expect(toggle).toBeFocused();await expect(page.locator('#quran-player-progress')).toBeEnabled();
 await page.locator('#quran-player-progress').evaluate(el=>{el.value='17500';el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))});
 expect(await page.evaluate(()=>window.testSounds.at(-1).currentTime)).toBe(17.5);
 await toggle.click();await expect(toggle).toHaveAttribute('aria-label',playLabel);
 await page.locator('#quran-player-expand').click();await expect(page.locator('#quran-player-extra')).toBeVisible();
 await page.locator('#quran-player-expand').click();await expect(page.locator('#quran-player-extra')).toBeHidden();
 // Normal reading needs Back; only immersive reading hides the toolbar.
 await expect(page.locator('#deen-page-toolbar')).toBeVisible();
 await expect(page.locator('#deen-page-back')).toBeVisible();
 await expect(page.locator('#deen-page-menu')).toBeHidden();
 await expect(page.locator('#deen-bottom-nav button').last()).toBeVisible();
 await page.locator('#quran-immersive').click();
 await expect(page.locator('#deen-page-toolbar')).toBeHidden();
 await page.locator('#quran-immersive').click();
 await expect(page.locator('#deen-page-back')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});


test('custom Khatm date adapts remaining pages and preserves previously confirmed pages',async({page})=>{
 await setup(page);
 await page.evaluate(()=>localStorage.setItem('deen-quran-plan-pages','[1,3,604]'));
 await page.locator('#quran-tools > summary').click();await page.locator('#quran-daily-goals > summary').click();
 const goals=page.locator('#quran-daily-goals');
 const target=await page.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+9);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')});
 await goals.locator('#quran-khatm-date').fill(target);await goals.locator('#quran-khatm-save-date').click();
 await expect(goals.locator('#quran-khatm-today')).toContainText('2, 4–63');
 await expect(goals).toContainText('Pages restantes par jour : 61');
 expect(await page.evaluate(()=>localStorage.getItem('deen-quran-reading-plan'))).toBe('10');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-quran-plan-pages')))).toEqual([1,3,604]);
 await goals.getByRole('spinbutton',{name:'Page Hafs lue',exact:true}).fill('2');
 await goals.getByRole('button',{name:'Confirmer la page',exact:true}).click();
 await expect(goals).toContainText('Pages restantes par jour : 60');
 await expect(goals.locator('#quran-khatm-today')).toContainText('4–63');
});

test('daily Khatm target survives reload and stops proposing extra pages after the quota',async({page})=>{
 await setup(page);
 await page.evaluate(()=>{
  const d=new Date(),today=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  localStorage.setItem('deen-quran-plan-start',today);
  localStorage.setItem('deen-quran-reading-plan','3');
  localStorage.setItem('deen-quran-plan-pages',JSON.stringify(Array.from({length:599},(_,i)=>i+1)));
 });
 const goals=page.locator('#quran-daily-goals'),next=goals.locator('#quran-khatm-open-next');
 const open=async()=>{await page.locator('#quran-tools > summary').click();await goals.locator('summary').click();};
 const mark=async n=>{
  await goals.getByRole('spinbutton',{name:'Page Hafs lue',exact:true}).fill(String(n));
  await goals.getByRole('button',{name:'Confirmer la page',exact:true}).click();
 };
 await open();await mark(601);await mark(601);
 await expect(goals.locator('#quran-khatm-count')).toContainText('1 / 2');
 await expect(next).toContainText('page 600');
 await page.reload();await page.locator('[data-tab="quran"]').first().evaluate(el=>el.click());await open();
 await expect(goals.locator('#quran-khatm-count')).toContainText('1 / 2');
 await mark(600);await expect(goals.locator('#quran-khatm-today')).toHaveText('Objectif du jour atteint');
 await expect(next).toBeHidden();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-quran-plan-pages')).length)).toBe(601);
});

test('Khatm refuses to replace unreadable confirmations or count a failed write',async({page})=>{
 await setup(page);
 await page.evaluate(()=>localStorage.setItem('deen-quran-plan-pages','{broken'));
 await page.locator('#quran-tools > summary').click();await page.locator('#quran-daily-goals > summary').click();
 const goals=page.locator('#quran-daily-goals');
 await goals.getByRole('spinbutton',{name:'Page Hafs lue',exact:true}).fill('2');
 const confirm=goals.getByRole('button',{name:'Confirmer la page',exact:true});
 await confirm.click();await expect(goals).toContainText('Impossible d’enregistrer la progression.');
 expect(await page.evaluate(()=>localStorage.getItem('deen-quran-plan-pages'))).toBe('{broken');
 await page.evaluate(()=>{
  localStorage.setItem('deen-quran-plan-pages','[1]');
  const original=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
   if(k==='deen-quran-plan-pages')throw new DOMException('Full','QuotaExceededError');
   return original.call(this,k,v);
  };
 });
 await confirm.click();
 await expect(goals).toContainText('Impossible d’enregistrer la progression.');
 await expect(goals.getByRole('progressbar',{name:'Pages confirmées',exact:true})).toHaveJSProperty('value',1);
 expect(await page.evaluate(()=>localStorage.getItem('deen-quran-plan-pages'))).toBe('[1]');
});

test('Khatm withholds suggestions during unavailable confirmations and refreshes instead of using a stale page',async({page})=>{
 await page.setViewportSize({width:320,height:740});await setup(page);
 await page.evaluate(()=>{
  const d=new Date(),today=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  localStorage.setItem('deen-quran-plan-start',today);
  localStorage.setItem('deen-quran-reading-plan','30');
  localStorage.setItem('deen-quran-plan-pages','[1,2]');
 });
 await page.locator('#quran-tools > summary').click();await page.locator('#quran-daily-goals > summary').click();
 const goals=page.locator('#quran-daily-goals'),next=goals.locator('#quran-khatm-open-next'),status=goals.locator('#quran-khatm-pages-status');
 await expect(next).toContainText('page 3');
 await page.evaluate(()=>localStorage.setItem('deen-quran-plan-pages','[1,2,3]'));
 // The old action must refresh, not navigate to a different page.
 await next.click();await expect(next).toContainText('page 4');await expect(goals).toBeVisible();
 await page.evaluate(()=>localStorage.setItem('deen-quran-plan-pages','{broken'));
 await next.click();
 await expect(next).toBeHidden();await expect(status).toHaveText('Progression du Khatm indisponible.');
 await expect(goals.getByRole('progressbar',{name:'Pages confirmées',exact:true})).toBeHidden();
 await expect(goals.locator('#quran-khatm-today')).toHaveText('');
 expect(await page.evaluate(()=>localStorage.getItem('deen-quran-plan-pages'))).toBe('{broken');
 const change=async(key,value)=>page.evaluate(({key,value})=>{
  if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
  window.dispatchEvent(new StorageEvent('storage',{key,newValue:value}));
 },{key,value});
 await change('deen-quran-khatm-pending','{broken');
 await change('deen-quran-plan-pages','[1,2,3]');
 await expect(next).toBeHidden();
 await expect(status).toHaveText('Progression du Khatm indisponible.');
 await change('deen-quran-khatm-pending',null);
 await expect(next).toContainText('page 4');await expect(status).toContainText('3 / 604');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});


// R2: one microphone owner at a time, and none once the reader is left.
async function setupReciteSearch(page){
 const sdk=`export async function createTilawa(){const s=window.searchFixture;s.created++;if(window.delaySearchCreate)await new Promise(resolve=>{window.releaseSearchCreate=resolve;});return {startFreeRecitation:()=>({subscribe(){},async pushAudio(){},dispose(){}}),
  async listen(){s.listening=true;return {async stop(){s.listening=false;}}},async dispose(){if(window.delaySearchDispose)await new Promise(resolve=>{window.releaseSearchDispose=resolve;});s.disposed++;}}}`;
 await page.addInitScript(()=>{window.searchFixture={created:0,disposed:0,listening:false};const tracks=window.searchTracks=[];
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{const track=Object.assign(new EventTarget(),{readyState:'live',stop(){this.readyState='ended'}});tracks.push(track);return {getAudioTracks:()=>[track],getTracks:()=>[track]}}});window.voiceStops=0;window.SpeechRecognition=class{start(){}abort(){window.voiceStops++;}};});
 await setup(page);
 await page.route('**/vendor/tilawa/tilawa.mjs',r=>r.fulfill({body:sdk,contentType:'application/javascript'}));
 await page.locator('#quran-tools > summary').click();await page.locator('#quran-global-search > summary').click();
}
const searchState=page=>page.evaluate(()=>({...window.searchFixture}));
const liveTracks=page=>page.evaluate(()=>window.searchTracks.filter(t=>t.readyState==='live').length);
const listenForSearch=async page=>{await page.locator('#quran-recitation-search').click();await expect.poll(async()=>(await searchState(page)).listening).toBe(true);};
test('leaving the Quran reader or the document stops recitation search and frees its engine',async({page})=>{
 await setupReciteSearch(page);await listenForSearch(page);
 await page.evaluate(()=>window.show('home',true));
 await expect.poll(()=>searchState(page)).toEqual({created:1,disposed:1,listening:false});
 await page.evaluate(()=>window.show('quran',true));await expect(page.locator('#quran-recitation-search')).toHaveAttribute('aria-pressed','false');
 await listenForSearch(page);await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 await expect.poll(()=>searchState(page)).toEqual({created:2,disposed:2,listening:false});
 expect(await liveTracks(page)).toBe(0);
});
test('leaving the Quran reader stops voice dictation',async({page})=>{
 await setupReciteSearch(page);const voice=page.locator('#quran-voice-search');await voice.click();await expect(voice).toHaveAttribute('aria-pressed','true');
 await page.evaluate(()=>window.show('home',true));
 await expect(voice).toHaveAttribute('aria-pressed','false');expect(await page.evaluate(()=>window.voiceStops)).toBe(1);
});
test('starting Quran playback releases the search microphone',async({page})=>{
 await setupReciteSearch(page);await listenForSearch(page);
 await page.locator('#quran-play-toggle').click();
 await expect.poll(()=>searchState(page)).toEqual({created:1,disposed:1,listening:false});
 await expect(page.locator('#recite-state')).toContainText('Lecture');
});


test('cancelling search during model load releases the reader and protects the next search from late allocation',async({page})=>{
 await setupReciteSearch(page);
 const button=page.locator('#quran-recitation-search');
 await page.evaluate(()=>{window.delaySearchCreate=true;});
 await button.click();await expect.poll(()=>page.evaluate(()=>typeof window.releaseSearchCreate)).toBe('function');
 await button.click();await expect(button).toHaveAttribute('aria-pressed','false');
 expect(await searchState(page)).toEqual({created:1,disposed:0,listening:false});expect(await liveTracks(page)).toBe(0);
 await button.click();await expect(button).toHaveAttribute('aria-pressed','false');
 expect(await searchState(page)).toEqual({created:1,disposed:0,listening:false});expect(await liveTracks(page)).toBe(0);
 await page.evaluate(()=>{window.delaySearchCreate=false;window.releaseSearchCreate();});
 await expect.poll(()=>searchState(page)).toEqual({created:1,disposed:1,listening:false});
 await listenForSearch(page);await button.click();await expect(button).toHaveAttribute('aria-pressed','false');
 await expect.poll(()=>searchState(page)).toEqual({created:2,disposed:2,listening:false});expect(await liveTracks(page)).toBe(0);
});


test.describe('cross-feature voice engine isolation with simulated SDKs',()=>{
 // A service worker can return the real module before Playwright's page route.
 // Real SDK and offline-shell scenarios retain the suite's normal SW setting.
 test.use({serviceWorkers:'block'});
 test('the reader and Smart Recitation never allocate overlapping SDK models even after disposal times out',async({page})=>{
 test.setTimeout(45000);
 await page.addInitScript(()=>{window.tilawaFixture={created:0,disposed:0,stopped:0,ended:0,listening:false,finalEvents:[]};});
 await setupReciteSearch(page);
 expect(page.context().serviceWorkers()).toHaveLength(0);
 const tilawa=require('./fixtures/tilawa.cjs');
 const pinned=tilawa.replace('async dispose() { state.disposed++; }','async dispose() { if(state.delayDispose) await new Promise(resolve=>{state.releaseDispose=resolve;}); state.disposed++; }');
 expect(pinned).not.toBe(tilawa);
 let pinnedRequests=0;
 await page.route('**/vendor/tilawa/v251/tilawa.mjs',r=>{pinnedRequests++;return r.fulfill({body:pinned,contentType:'application/javascript'});});
 const verses=['قُلْ هُوَ اللَّهُ أَحَدٌ','اللَّهُ الصَّمَدُ','لَمْ يَلِدْ وَلَمْ يُولَدْ','وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ'];
 await page.route('**/v1/surah/112/ar.alafasy',r=>r.fulfill({json:{code:200,data:{ayahs:verses.map((text,i)=>({text,page:604,numberInSurah:i+1}))}}}));
 const search=page.locator('#quran-recitation-search'),practice=page.locator('#tilawa-try');
 await listenForSearch(page);await page.evaluate(()=>{window.delaySearchDispose=true;});
 await search.click();await expect.poll(()=>page.evaluate(()=>typeof window.releaseSearchDispose)).toBe('function');await expect(search).toHaveAttribute('aria-pressed','false');
 await page.evaluate(()=>window.show('self-training',true));await require('./fixtures/recite-tools.cjs')(page);await page.locator('#practice-surah').selectOption('112');await expect(page.locator('#practice-page .practice-word')).toHaveCount(15);await expect(practice).toBeEnabled();
 await practice.click();await expect(page.locator('#tilawa-status')).toContainText('Le moteur vocal précédent n’est pas encore libéré');await expect(practice).toBeEnabled();
 expect(pinnedRequests,'the pinned SDK import must use the test fixture, not the offline cache').toBe(1);
 expect(await page.evaluate(()=>window.tilawaFixture.created)).toBe(0);expect(await liveTracks(page)).toBe(0);
 await page.evaluate(()=>{window.delaySearchDispose=false;window.releaseSearchDispose();});await expect.poll(async()=>(await searchState(page)).disposed).toBe(1);
 await practice.click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 expect(await page.evaluate(()=>window.tilawaFixture.created)).toBe(1);expect(await liveTracks(page)).toBe(1);
 // The reverse direction: release the pinned engine late, then manually retry search.
 await page.evaluate(()=>{window.tilawaFixture.delayDispose=true;window.show('quran',true);});
 await expect.poll(()=>page.evaluate(()=>typeof window.tilawaFixture.releaseDispose)).toBe('function');await expect(practice).toBeEnabled();
 if(await page.locator('#quran-tools').getAttribute('open')===null)await page.locator('#quran-tools > summary').click();
 if(await page.locator('#quran-global-search').getAttribute('open')===null)await page.locator('#quran-global-search > summary').click();
 await search.click();await expect(page.locator('#quran-global-search')).toContainText('Le moteur vocal précédent n’est pas encore libéré');await expect(search).toHaveAttribute('aria-pressed','false');
 expect((await searchState(page)).created).toBe(1);expect(await liveTracks(page)).toBe(0);
 await page.evaluate(()=>{window.tilawaFixture.delayDispose=false;window.tilawaFixture.releaseDispose();});await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.disposed)).toBe(1);
 await listenForSearch(page);expect((await searchState(page)).created).toBe(2);expect(await liveTracks(page)).toBe(1);
 await search.click();await expect(search).toHaveAttribute('aria-pressed','false');await expect.poll(async()=>(await searchState(page)).disposed).toBe(2);expect(await liveTracks(page)).toBe(0);
});
});

test('reading goal and dashboard agree after a partial restore and reject invalid references',async({page})=>{
 await page.setViewportSize({width:320,height:740});
 await setup(page);
 const daily='deen-quran-daily-goal',history='deen-quran-goal-history',position='deen-quran-auto-position';
 const today=await page.evaluate(()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');});
 async function put(key,value){await page.evaluate(({key,value})=>{localStorage.setItem(key,JSON.stringify(value));window.dispatchEvent(new StorageEvent('storage',{key,newValue:JSON.stringify(value)}));},{key,value});}
 await put(history,{[today]:5});
 await put(position,{s:112,a:1});
 await page.locator('#quran-tools > summary').click();await page.locator('#quran-daily-goals > summary').click();
 const goals=page.locator('#quran-daily-goals'),progress=goals.getByRole('progressbar',{name:'Versets confirmés',exact:true}),add=goals.getByRole('button',{name:'Confirmer le dernier verset consulté',exact:true}),target=goals.getByRole('spinbutton',{name:'Versets par jour',exact:true});
 await expect(progress).toHaveJSProperty('value',5);await expect(add).toBeDisabled();await expect(target).toBeDisabled();await expect(goals.getByRole('status').first()).toContainText('confirmations sont suspendues');
 await page.locator('[data-tab="routine"]').first().evaluate(el=>el.click());
 const panel=page.locator('#noor-progress'),metric=panel.locator('[data-metric="verses"] dd');
 await expect(metric).toHaveText('5');await expect(panel).toContainText('Certaines données sont indisponibles.');
 await panel.locator('[data-destination="quran"]').click();
 await put(daily,{day:today,target:15,verses:['1:1','1:1','1:8','01:1','114:6']});
 await put(position,{s:112,a:5});
 await expect(progress).toHaveJSProperty('value',2);await expect(add).toBeDisabled();await expect(target).toBeEnabled();
 await put(position,{s:112,a:1});
 await expect(add).toBeEnabled();await add.click();await add.click();
 await expect(progress).toHaveJSProperty('value',3);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),history)).toEqual({[today]:3});
 await page.locator('[data-tab="routine"]').first().evaluate(el=>el.click());
 await expect(metric).toHaveText('3');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

const khatmDay=(page,n)=>page.evaluate(n=>{const d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');},n);
async function seedKhatm(page){
 const days=Object.fromEntries(await Promise.all([-8,-7,-5,-3,-2].map(async n=>[n,await khatmDay(page,n)])));
 await page.evaluate(days=>{
  localStorage.setItem('deen-quran-plan-start',days[-8]);localStorage.setItem('deen-quran-reading-plan','30');
  localStorage.setItem('deen-quran-plan-pages',JSON.stringify(Array.from({length:40},(_,i)=>i+1)));
  localStorage.setItem('deen-khatm-log-v1',JSON.stringify({version:1,since:days[-8],entries:[[days[-8],1,10],[days[-7],11,20],[days[-5],21,30],[days[-3],31,38],[days[-2],39,40]]}));
 },days);
}
const openGoals=async page=>{await page.locator('#quran-tools > summary').click();await page.locator('#quran-daily-goals > summary').click();return page.locator('#quran-daily-goals');};
const quota=goals=>goals.locator('#quran-khatm-count').innerText().then(t=>Number(t.split('/').at(-1)));

test('a missed day is explained, can still be confirmed, and the last confirmation can be undone',async({page})=>{
 await setup(page);await seedKhatm(page);const goals=await openGoals(page),note=key=>goals.locator('[data-khatm-note='+key+']');
 await expect(note('missed')).toBeVisible();await expect(note('hint')).toBeVisible();await expect(note('real')).toContainText('5');
 const before=await quota(goals);
 await goals.getByRole('spinbutton',{name:'Page Hafs lue',exact:true}).fill('41');await goals.locator('#quran-khatm-to').fill('45');
 await goals.locator('#quran-khatm-when').selectOption('yesterday');await goals.getByRole('button',{name:'Confirmer la page',exact:true}).click();
 await expect(goals.locator('#quran-khatm-entry-status')).toHaveText('Pages ajoutées : 5.');await expect(note('hint')).toHaveCount(0);
 await expect(goals.locator('#quran-khatm-count')).toContainText('· 0 /');expect(await quota(goals)).toBeLessThanOrEqual(before);
 await expect(goals.locator('#quran-khatm-to')).toHaveValue('');await expect(goals.locator('#quran-khatm-when')).toHaveValue('today');
 await goals.locator('#quran-khatm-undo').click();await expect(goals.locator('#quran-khatm-entry-status')).toHaveText('Confirmation annulée.');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-quran-plan-pages')).length)).toBe(40);expect(await quota(goals)).toBe(before);
});
test('personal goals, rest days, limits and the proposed date apply at once and survive a reload',async({page})=>{
 await setup(page);await seedKhatm(page);let goals=await openGoals(page);const before=await quota(goals);
 await goals.locator('#khatm-catch-up').selectOption('fast');await expect.poll(()=>quota(goals)).toBeGreaterThan(before);
 await goals.locator('#khatm-max').fill('10');await goals.locator('#khatm-max').blur();
 await expect.poll(()=>quota(goals)).toBe(10);await expect(goals.locator('[data-khatm-note=extended]')).toBeVisible();
 await goals.locator('#khatm-max').fill('700');await goals.locator('#khatm-max').blur();await expect(goals.locator('#noor-khatm-plan [role=alert]')).toContainText('604');expect(await quota(goals)).toBe(10);
 await goals.locator('#khatm-max').fill('');await goals.locator('#khatm-max').blur();await goals.locator('#khatm-auto').check();await expect.poll(()=>quota(goals)).toBe(9); // 8 a day when reading, never above +20 %
 await goals.locator('#khatm-auto').uncheck();const weekday=await page.evaluate(()=>String(new Date().getDay()));
 await goals.locator('#khatm-rest input[value="'+weekday+'"]').check();await expect(goals.locator('#quran-khatm-today')).toContainText('Aucune lecture prévue');await expect(goals.locator('#quran-khatm-open-next')).toBeHidden();
 await page.reload();await page.locator('[data-tab="quran"]').first().evaluate(el=>el.click());goals=await openGoals(page);
 await expect(goals.locator('#khatm-rest input[value="'+weekday+'"]')).toBeChecked();await goals.locator('#khatm-rest input[value="'+weekday+'"]').uncheck();
 await goals.locator('#khatm-adopt').click();await expect(goals.locator('#khatm-adopt')).toBeHidden();
 expect(await page.evaluate(()=>[localStorage.getItem('deen-quran-plan-start'),JSON.parse(localStorage.getItem('deen-quran-plan-pages')).length])).toEqual([await khatmDay(page,0),40]);
 await goals.locator('#khatm-mode').selectOption('pace');await goals.locator('#khatm-per-day').fill('4');await goals.locator('#khatm-per-day').blur();
 await expect(goals.locator('#quran-khatm-today')).toContainText('41–44');await expect(goals.locator('[data-khatm-note=paceDate]')).toBeVisible();await expect(goals.locator('#khatm-max')).toBeHidden();
});
test('reading beside memorization: due verses are shown and no Hafiz data is written',async({page})=>{
 await setup(page);await seedKhatm(page);
 await page.evaluate(async()=>{
  const core=await import('/recitation-core.mjs'),{saveResult}=await import('/hafiz-history-storage.mjs');
  const end=Date.now()-9*86400000,counts=Array.from({length:286},()=>2),a=new core.RecitationAttempt({id:'khatm',now:end-1000,surah:2,counts,from:255,to:255,mode:'memorization'});
  for(const word of [1,2]){const w={surah:2,ayah:255,word};a.position({type:'position',state:'locked',expected:w,observed:[{word:w}]});}
  saveResult(localStorage,a.finish('stopped',end));
 });
 const hafiz=()=>page.evaluate(()=>JSON.stringify(Object.keys(localStorage).filter(k=>/hafiz|recitation/.test(k)).sort().map(k=>[k,localStorage.getItem(k)])));
 const before=await hafiz(),goals=await openGoals(page);expect(before).toContain('khatm');
 await expect(goals.locator('#khatm-hafiz')).toContainText('2:255');
 await goals.getByRole('spinbutton',{name:'Page Hafs lue',exact:true}).fill('41');await goals.locator('#quran-khatm-to').fill('44');await goals.getByRole('button',{name:'Confirmer la page',exact:true}).click();
 await expect(goals.locator('#khatm-hafiz')).toContainText('Révisions Hafiz à faire : 1');expect(await hafiz()).toBe(before);
 await goals.locator('#khatm-open-hafiz').click();await expect(page.locator('#self-training')).toBeVisible();
 await page.evaluate(()=>document.dispatchEvent(new CustomEvent('noor-recite-open',{detail:{view:'noor'}})));
 await expect(page.locator('#noor-khatm-today')).toContainText('4 /');await page.locator('#noor-khatm-today button').click();
 await expect(page.locator('#khatm-plan-title')).toBeInViewport();await expect(page.locator('#quran')).toBeVisible();
});
for(const lang of ['fr','en','tr','de','ar'])test('personal Khatm fits a 320px screen in '+lang,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewportSize({width:320,height:700});await setup(page,{language:lang});await seedKhatm(page);
 const goals=await openGoals(page),plan=goals.locator('#noor-khatm-plan');await expect(plan).toBeVisible();
 if(lang==='ar')expect(await plan.evaluate(el=>getComputedStyle(el).direction)).toBe('rtl');else expect(await plan.innerText()).not.toMatch(/[\u0600-\u06ff]/);
 expect(await plan.innerText()).not.toMatch(/\{|undefined|NaN/);
 for(const mode of ['pace','date']){
  await plan.locator('#khatm-mode').selectOption(mode);
  expect(await goals.evaluate(root=>[document.documentElement.scrollWidth<=innerWidth,...[...root.querySelectorAll('#noor-khatm-plan *,#noor-khatm-entry *,#quran-khatm-undo')].filter(e=>e.tagName!=='OPTION'&&e.getClientRects().length&&(e.getBoundingClientRect().left<-1||e.getBoundingClientRect().right>innerWidth+1)).map(e=>e.id||e.tagName)])).toEqual([true]);
 }
 expect(errors).toEqual([]);
});

test('an older backup restored over today’s reading and an abrupt close stay coherent in the reader',async({page})=>{
 await setup(page);let goals=await openGoals(page);
 await goals.locator('#quran-khatm-date').fill(await khatmDay(page,29));await goals.locator('#quran-khatm-save-date').click();
 await goals.getByRole('spinbutton',{name:'Page Hafs lue',exact:true}).fill('1');await goals.locator('#quran-khatm-to').fill('10');await goals.getByRole('button',{name:'Confirmer la page',exact:true}).click();
 await expect(goals.locator('#quran-khatm-count')).toContainText('10 / 21');
 // The system ends the page right after the intention and one value were saved.
 await page.evaluate(async()=>{
  const {confirmKhatmPages}=await import('/khatm-plan.mjs'),d=new Date(),today=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  let left=2;const write=f=>(...a)=>{if(left--<=0)throw Error('closed');return localStorage[f](...a);};
  try{confirmKhatmPages({getItem:k=>localStorage.getItem(k),setItem:write('setItem'),removeItem:write('removeItem')},{from:11,to:12,today});}catch{}
 });
 const reopen=async()=>{await page.reload();await page.locator('[data-tab="quran"]').first().evaluate(el=>el.click());goals=await openGoals(page);};
 await reopen();await expect(goals.locator('#quran-khatm-count')).toContainText('12 / 21');await expect(goals.locator('#quran-khatm-undo')).toContainText('11–12');
 expect(await page.evaluate(()=>localStorage.getItem('deen-khatm-write-v1'))).toBeNull();
 await page.evaluate(async()=>{const {restoreQuranProgress}=await import('/privacy/quran-progress.mjs');restoreQuranProgress(localStorage,{reading:{'deen-quran-plan-pages':JSON.stringify(Array.from({length:100},(_,i)=>i+1))}});});
 await reopen();await expect(goals.locator('#quran-khatm-pages-status')).toContainText('100 / 604');
 await expect(goals.locator('#quran-khatm-undo')).toBeHidden();await expect(goals.locator('#quran-khatm-count')).toContainText('· 0 /');
});
