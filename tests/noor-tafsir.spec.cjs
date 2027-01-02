const {test,expect}=require('@playwright/test');
const quranText=require('../data/noor-quran_hafs.json').surahs[1];
async function setup(page,{language='fr',pack}={}){
 const outside=[];
 await page.addInitScript(language=>{
  sessionStorage.setItem('deen-opening-seen','1');sessionStorage.setItem('deen-opening-shown','1');if(!localStorage.getItem('deen-app-language'))localStorage.setItem('deen-app-language',language);
  // The application writes its own position in the background: record only writes
  // whose call stack goes through a Noor module.
  window.noorWrites=[];for(const name of ['setItem','removeItem','clear']){const real=Storage.prototype[name];Storage.prototype[name]=function(...args){if(/\/noor-(?:tafsir-ui|answers|sources|pronunciation)\.mjs/.test(new Error().stack))window.noorWrites.push([name,args[0]]);return real.apply(this,args)}}
  window.testSounds=[];window.Audio=class{constructor(){this.paused=true;window.testSounds.push(this)}addEventListener(){}async play(){this.paused=false}pause(){this.paused=true}};
 },language);
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.hostname!=='127.0.0.1'){
   outside.push(u.hostname);
   const m=u.pathname.match(/\/surah\/(\d+)\/([a-z.]+)$/);
   if(u.hostname==='api.alquran.cloud'&&u.pathname==='/v1/meta')return r.fulfill({json:{code:200,data:{surahs:{references:Array.from({length:114},(_,i)=>({number:i+1,englishName:'Surah '+(i+1),name:'سورة'}))}}}});
   if(u.hostname==='api.alquran.cloud'&&m){const n=Number(m[1]);return r.fulfill({json:{code:200,data:{number:n,numberOfAyahs:7,englishName:'Surah '+n,edition:{identifier:m[2],englishName:m[2]},ayahs:Array.from({length:7},(_,i)=>({number:i+1,numberInSurah:i+1,text:'نص '+(i+1),audio:'https://cdn.islamic.network/quran/audio/128/ar.alafasy/'+(i+1)+'.mp3'}))}}})}
   return r.abort();
  }
  if(pack&&u.pathname.endsWith(pack.path))return pack.handle(r);
  return r.continue();
 });
 await page.goto('/vision.html');await page.locator('[data-tab="quran"]').first().evaluate(el=>el.click());
 await expect(page.locator('#noor-tafsir')).toBeAttached();
 return outside;
}
const open=page=>page.locator('#noor-tafsir > summary').click();
const ask=async(page,q)=>{await page.locator('#noor-tafsir-question').fill(q);await page.locator('#noor-tafsir-question').press('Enter')};

const expected={fr:['quran','translation','commentary'],en:['quran','translation','commentary'],tr:['quran','translation','commentary'],de:['quran','translation','commentary'],ar:['quran','commentary']};
for(const [lang,layers] of Object.entries(expected))test('separate labelled layers with their sources: '+lang,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await setup(page,{language:lang});await open(page);
 await expect(page.locator('#noor-tafsir .noor-layer[data-layer=quran] .noor-verse')).toHaveText(quranText[0].text);
 expect(await page.locator('#noor-tafsir .noor-layer').evaluateAll(l=>l.map(x=>x.dataset.layer))).toEqual([...layers,'sound','ask']);
 const comment=page.locator('[data-layer=commentary]');
 if(['fr','ar'].includes(lang))await expect(comment.locator('small')).toContainText('Tafsir Center for Quranic Studies · QuranEnc.com');
 else{await expect(comment.locator('.noor-text')).toHaveCount(0);await expect(comment.locator('.noor-note')).not.toBeEmpty();
  await page.locator('#noor-commentary-language').selectOption('ar');await expect(comment.locator('.noor-text')).toHaveAttribute('dir','rtl')}
 if(lang!=='ar')await expect(page.locator('[data-layer=translation] > small')).toContainText('QuranEnc.com');
 await expect(page.locator('.noor-words li')).toHaveCount(4);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});
test('verse buttons, refusals and passages; nothing stored, no outside request',async({page})=>{
 const outside=await setup(page);await page.locator('#surah').selectOption('1');
 await expect(page.locator('#ayah-1-5 .noor-understand')).toHaveText('Comprendre');
 const requests=outside.length;
 await page.locator('#ayah-1-5 .noor-understand').click();await expect(page.locator('#noor-verse')).toHaveValue('5');
 await expect(page.locator('[data-layer=translation] .noor-text').first()).toHaveText('C’est Toi seul que nous adorons et de Toi seul que nous implorons aide.');
 const answer=page.locator('#noor-tafsir-answer');
 await ask(page,'Est-ce que le droit chemin est obligatoire ?');await expect(answer).toHaveAttribute('data-kind','ruling');await expect(answer).toContainText('ne donne pas de fatwa');await expect(answer.locator('button')).toHaveCount(0);
 await ask(page,'Qui a gagné le match ?');await expect(answer).toHaveAttribute('data-kind','unsupported');await expect(answer.locator('button')).toHaveCount(0);
 await ask(page,'Que veut dire droit chemin ?');await expect(answer).toHaveAttribute('data-kind','passage');await answer.locator('button').first().click();
 await expect(page.locator('#noor-verse')).toHaveValue('6');await expect(page.locator('[data-layer=commentary] .noor-text')).toContainText('Le droit chemin');
 expect(await page.evaluate(()=>window.noorWrites)).toEqual([]);expect(outside.length).toBe(requests);
 await page.locator('#surah').selectOption('2');await expect(page.locator('#ayah-2-1')).toBeAttached();await expect(page.locator('.noor-understand')).toHaveCount(0);
});
test('verse recitation plays only on request and stops with the verse, the page or the panel',async({page})=>{
 await setup(page);await open(page);const sounds=()=>page.evaluate(()=>window.testSounds.map(s=>[s.src,s.paused]));
 const mine=async()=>(await sounds()).filter(s=>s[0]?.includes('cdn.islamic.network'));
 await page.locator('#noor-listen').click();expect((await mine()).at(-1)).toEqual(['https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3',false]);await expect(page.locator('#noor-listen')).toHaveText('Arrêter');
 await page.locator('#noor-verse').selectOption('2');expect((await mine()).every(s=>s[1])).toBe(true);
 await page.locator('#noor-listen').click();expect((await mine()).at(-1)[1]).toBe(false);
 await page.locator('[data-tab="self-training"]').first().evaluate(el=>el.click());await expect.poll(async()=>(await mine()).every(s=>s[1])).toBe(true);
});
test('altered content is not shown, and retry recovers',async({page})=>{
 let bad=true;await setup(page,{pack:{path:'/data/noor-french_mokhtasar.json',handle:async r=>{if(!bad)return r.continue();const x=await r.fetch();return r.fulfill({body:(await x.text()).replace('louange','autre')})}}});
 await open(page);await expect(page.locator('#noor-tafsir-failed')).toBeVisible();await expect(page.locator('#noor-tafsir .noor-layer')).toHaveCount(0);
 bad=false;await page.locator('#noor-tafsir button').click();await expect(page.locator('[data-layer=commentary] .noor-text')).toBeVisible();
});
test('changing the application language updates an open panel',async({page})=>{
 await setup(page);await open(page);await expect(page.locator('[data-layer=translation]')).toBeVisible();
 page.on('dialog',d=>d.accept()); // the application asks for confirmation
 await page.locator('#app-language').evaluate(s=>{s.value='ar';s.dispatchEvent(new Event('change',{bubbles:true}))});
 await expect(page.locator('#noor-tafsir > summary')).toContainText('فهم سورة الفاتحة');await expect(page.locator('[data-layer=translation]')).toHaveCount(0);await expect(page.locator('[data-layer=commentary] .noor-text')).toHaveAttribute('lang','ar');
});
test('the panel opens after a real offline reload',async({page,context})=>{
 test.setTimeout(60000);
 await page.addInitScript(()=>{sessionStorage.setItem('deen-opening-seen','1');sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language','fr')});
 await page.goto('/vision.html');await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await context.setOffline(true);await page.reload();await page.locator('[data-tab="quran"]').first().evaluate(el=>el.click());await open(page);
 await expect(page.locator('[data-layer=commentary] .noor-text')).toContainText('Cette formule signifie');await context.setOffline(false);
});
