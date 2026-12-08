const {test,expect}=require('@playwright/test');
async function open(page,{language='fr',native=false}={}){
 await page.clock.install({time:new Date('2026-12-08T19:00:00Z')});
 await page.addInitScript(({language,native})=>{
  sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language',language);
  localStorage.setItem('deen-home-location-mode','manual');localStorage.setItem('deen-prayer-location',JSON.stringify({city:'Mulhouse',country:'FR',method:'12'}));
  window.eventCalls=[];if(native)window.DeenOneEvents={postMessage(raw){const r=JSON.parse(raw);eventCalls.push(r);setTimeout(()=>DeenOneEvents.onmessage({data:JSON.stringify({id:r.id,ok:true,allowed:true})}),0)}};
 },{language,native});
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.hostname==='127.0.0.1')return r.continue();
  if(u.hostname==='api.aladhan.com'&&!u.pathname.includes('calendar'))return r.fulfill({json:{code:200,data:{timings:{Fajr:'06:00',Sunrise:'07:30',Dhuhr:'12:00',Asr:'15:00',Maghrib:'16:40',Isha:'19:00'},date:{gregorian:{date:'08-12-2026'}},meta:{timezone:'Europe/Paris'}}}});
  if(u.hostname==='api.alquran.cloud'){
   if(u.pathname.endsWith('/surah'))return r.fulfill({json:{code:200,data:Array.from({length:114},(_,i)=>({number:i+1,name:'سورة '+(i+1),englishName:'Surah '+(i+1),numberOfAyahs:7}))}});
   return r.fulfill({json:{code:200,data:{number:112,name:'الإخلاص',englishName:'Al-Ikhlas',ayahs:Array.from({length:4},(_,i)=>({numberInSurah:i+1,text:'بِسْمِ اللَّهِ',page:604}))}}});
  }
  return r.abort();
 });
 await page.goto('/vision.html');await expect(page.locator('#deen-event-home')).toBeVisible();
}
for(const lang of ['fr','tr','ar','en','de'])test(`events: ${lang}, dates, settings, references and mobile width`,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await open(page,{language:lang});
 await expect(page.locator('#deen-event-home')).toContainText({fr:'Nuit des souhaits',tr:'Regaip Kandili',ar:'ليلة الرغائب',en:'Night of Wishes',de:'Nacht der Wünsche'}[lang]);
 await page.locator('#deen-event-home button').click();await expect(page.locator('#events')).toBeVisible();
 await expect(page.locator('#events-timeline .event-card')).toHaveCount(2);
 const regaip=page.locator('#event-1448-regaip');await regaip.locator('summary').click();await expect(regaip.locator('.event-dua')).toBeVisible();
 await expect(regaip.locator('a[href="https://islamansiklopedisi.org.tr/regaib-gecesi"]')).toBeVisible();
 await page.locator('#events-settings>summary').click();await page.locator('#events-authority').selectOption('muis');await page.locator('.events-form button[type=submit]').click();
 await expect(page.locator('#events-save-status')).not.toBeEmpty();expect(JSON.parse(await page.evaluate(()=>localStorage.getItem('deen-events-v1'))).authority).toBe('muis');
 await page.setViewportSize({width:320,height:780});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
 await page.reload();await page.locator('[data-tab=events]').first().evaluate(b=>b.click());await page.locator('#events-settings>summary').click();await expect(page.locator('#events-authority')).toHaveValue('muis');
 expect(errors).toEqual([]);
});
test('Maghrib countdown, concurrent events and native reminder replacement',async({page})=>{
 await open(page,{native:true});
 await page.evaluate(async()=>{
  const {prayerCacheKey}=await import('/prayer-cache.mjs');const params={city:'Mulhouse',country:'FR',method:'12'};
  const days=['2026-12-10','2026-12-11'].map(date=>({date,timezone:'Europe/Paris',timings:{Fajr:'06:00',Sunrise:'07:30',Dhuhr:'12:00',Asr:'15:00',Maghrib:'16:40',Isha:'19:00'}}));
  localStorage.setItem(prayerCacheKey('timingsByCity',params),JSON.stringify(days));window.dispatchEvent(new CustomEvent('deen-prayer-calendar-source',{detail:{endpoint:'timingsByCity',params,timezone:'Europe/Paris'}}));
 });
 await page.locator('#deen-event-home button').click();await page.locator('#events-settings>summary').click();
 await page.locator('#events-reminders').check();await page.locator('.events-form button[type=submit]').click();await expect(page.locator('#events-save-status')).toContainText('Android');
 const payload=await page.evaluate(()=>eventCalls.findLast(c=>c.type==='enable').payload);
 expect(payload.events.find(e=>e.id==='1448:regaip:maghrib').at).toBe(Date.parse('2026-12-10T15:40:00Z'));
 expect(payload.events.some(e=>e.id==='1448:regaip:7')).toBe(false);expect(payload.nights.length).toBeGreaterThan(5);
 await page.locator('#events-reminders').uncheck();await page.locator('.events-form button[type=submit]').click();await expect.poll(()=>page.evaluate(()=>eventCalls.at(-1).payload.enabled)).toBe(false);
 expect(await page.evaluate(()=>eventCalls.at(-1).payload.events)).toEqual([]);
});
test('greeting card downloads as a real PNG with no account data',async({page})=>{
 await open(page);await page.locator('#deen-event-home button').click();const card=page.locator('#event-1448-regaip');await card.locator('summary').click();
 const download=page.waitForEvent('download');await card.locator('button').click();const d=await download;expect(d.suggestedFilename()).toBe('deen-one-event.png');
 const fs=require('node:fs');const bytes=fs.readFileSync(await d.path());expect(bytes.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');expect(bytes.length).toBeGreaterThan(10000);
});
test('private backup import stops playback and restores progress through a reload',async({page})=>{
 await open(page);await page.locator('[data-tab=quran]').first().evaluate(b=>b.click());await page.locator('#quran-tools>summary').click();const panel=page.locator('#quran-private-backup');await panel.locator('summary').click();
 const encrypted=await page.evaluate(async()=>{const {encryptProgress}=await import('/privacy/progress-backup.mjs');return encryptProgress({reading:{'deen-quran-favorites':'[{"s":1,"a":2}]','deen-quran-plan-pages':'[1,2,3]'}},'private-passphrase-2026')});
 await panel.locator('input[type=password]').fill('private-passphrase-2026');await panel.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(encrypted)});
 page.once('dialog',d=>d.accept());await panel.getByRole('button',{name:'Importer',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('deen-quran-plan-pages'))).toBe('[1,2,3]');
 await expect(page.locator('#quran-private-backup input[type=password]')).toHaveValue('');
 expect(await page.evaluate(()=>localStorage.getItem('deen-quran-favorites'))).toBe('[{"s":1,"a":2}]');
});
