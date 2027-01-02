const {test,expect}=require('@playwright/test');
const quranText=require('./fixtures/noor-packs/noor-quran_hafs.json').surahs[1];
const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
// The delivered application keeps this panel closed until the publishers answer.
// These tests open it with a pretended answer, and packs that stay with the tests.
const sources=fs.readFileSync(root+'/noor-sources.mjs','utf8').replace('NOOR_AUTHORISATIONS=Object.freeze([])',"NOOR_AUTHORISATIONS=Object.freeze([{editions:['french_mokhtasar','arabic_mokhtasar','french_rashid','english_rwwad','german_rwwad','turkish_rwwad'],uses:['extracts','withholding','public_repository'],answered:'2027-01-01',document:'0'.repeat(64)}])");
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
  const held=/^\/data\/(noor-[a-z_]+\.json)$/.exec(u.pathname)?.[1],body=held&&fs.readFileSync(root+'/tests/fixtures/noor-packs/'+held,'utf8');
  if(pack&&u.pathname.endsWith(pack.path))return pack.handle(r,body);
  if(body)return r.fulfill({contentType:'application/json',body});
  if(u.pathname==='/noor-sources.mjs')return r.fulfill({contentType:'text/javascript',body:sources});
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
 await ask(page,'Est-ce que le droit chemin est obligatoire ?');await expect(answer).toHaveAttribute('data-kind','ruling');await expect(answer).toContainText('ne donne pas de fatwa');await expect(answer.locator('.noor-help')).toContainText('112');await expect(answer.locator('button')).toHaveCount(0);
 await ask(page,'Qui a gagné le match ?');await expect(answer).toHaveAttribute('data-kind','unsupported');await expect(answer.locator('button')).toHaveCount(0);
 for(const [q,kind] of [['Qui sont les égarés ?','sensitive'],['Help me','personal'],['Aide-moi','distress'],['Seul','personal'],['je veux mourir','distress'],['ma vie me pèse','personal']]){await ask(page,q);await expect(answer).toHaveAttribute('data-kind',kind);await expect(answer).toContainText('112');await expect(answer.locator('button')).toHaveCount(0)}
 await ask(page,'Que veut dire droit chemin ?');await expect(answer).toHaveAttribute('data-kind','passage');await expect(answer).toContainText('mots-clés : droit, chemin');await expect(answer).toContainText('pas une interprétation');await expect(answer.locator('button')).toHaveText('Verset 6 · Traduction du sens · Commentaire (tafsir)');await answer.locator('button').first().click();
 await expect(page.locator('#noor-verse')).toHaveValue('6');await expect(page.locator('[data-layer=commentary] .noor-text')).toContainText('Le droit chemin');
 expect(await page.evaluate(()=>window.noorWrites)).toEqual([]);expect(outside.length).toBe(requests);
 await page.locator('#surah').selectOption('2');await expect(page.locator('#ayah-2-1')).toBeAttached();await expect(page.locator('.noor-understand')).toHaveCount(0);
});
const HELD={fr:/validation d’une personne qualifiée/,en:/approved by a qualified person/,tr:/ehil bir kişinin onayını/,de:/Freigabe durch eine qualifizierte Person/,ar:/موافقة شخص مؤهل/};
for(const lang of Object.keys(HELD))test('verse 1:7 shows the Quran and its translation; what is on hold is announced, never shown: '+lang,async({page})=>{
 const received=[];page.on('response',async r=>{if(/\/data\/noor-/.test(r.url()))received.push(await r.text().catch(()=>''))});
 await setup(page,{language:lang});await open(page);await page.locator('#noor-verse').selectOption('7');
 await expect(page.locator('[data-layer=quran] .noor-verse')).toHaveText(quranText[6].text);
 await page.locator('#noor-commentary-language').selectOption(lang==='fr'?'fr':'ar');const comment=page.locator('[data-layer=commentary]');
 await expect(comment.locator('.noor-held')).toHaveText(HELD[lang]);await expect(comment.locator('.noor-text')).toHaveCount(0);await expect(comment.locator('small')).toHaveCount(0);
 if(['fr','en'].includes(lang)){await expect(page.locator('[data-layer=translation] .noor-held')).toHaveText(HELD[lang]);await expect(page.locator('[data-layer=translation] details')).toHaveCount(0)}
 expect(await page.locator('#noor-tafsir').innerText()).not.toMatch(/juif|chrétien|jews|christian|يهود|نصارى/i);expect(received.length).toBeGreaterThan(1);expect(received.join('')).not.toMatch(/juif|chrétien|jews|christian|يهود|نصارى/i);
});
const mine=page=>page.evaluate(()=>window.testSounds.filter(s=>s.src?.includes('cdn.islamic.network/quran/audio/128/ar.alafasy/')).map(s=>s.paused));
const play=async page=>{await page.locator('#noor-listen').click();await expect(page.locator('#noor-listen')).toHaveText('Arrêter');expect((await mine(page)).at(-1)).toBe(false)};
const stopped=async page=>{await expect.poll(async()=>(await mine(page)).every(Boolean)).toBe(true);await expect(page.locator('#noor-listen')).toHaveText('Écouter le verset')};
test('verse recitation plays only on request and stops with the verse, the panel or any page',async({page})=>{
 await setup(page);await open(page);expect(await mine(page)).toEqual([]);
 await play(page);await page.locator('#noor-listen').click();await stopped(page);
 await play(page);await page.locator('#noor-verse').selectOption('2');await stopped(page);
 await play(page);await page.locator('#noor-tafsir > summary').click();await stopped(page);await open(page);
 // Without a click: the page can also change from code, a shortcut or the Android back button.
 for(const name of ['home','self-training']){await play(page);await page.evaluate(n=>window.show(n,true),name);await stopped(page);await page.evaluate(()=>window.show('quran',true))}
});
test('verse recitation stops when the application is hidden, frozen, left or closed',async({page})=>{
 await setup(page);await open(page);
 for(const leave of [
  ()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden},
  ()=>document.dispatchEvent(new Event('freeze')),
  ()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})),
  ()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}))
 ]){await play(page);await page.evaluate(leave);await stopped(page)}
});
test('verse recitation stops for another player or a microphone, even without a click',async({page})=>{
 await setup(page);await page.locator('#surah').selectOption('1');await expect(page.locator('#ayah-1-1')).toBeAttached();await open(page);
 // The prayer call starts by itself at prayer time, on the application's own element.
 await play(page);await page.evaluate(()=>document.getElementById('adhan-audio').dispatchEvent(new Event('play')));await stopped(page);
 // Reader started from a headset or a notification.
 await play(page);await page.evaluate(()=>{document.getElementById('recite-play').disabled=true;document.getElementById('recite-pause').disabled=false});await stopped(page);await page.evaluate(()=>{document.getElementById('recite-play').disabled=false;document.getElementById('recite-pause').disabled=true});
 // Recitation microphone, both engines.
 for(const id of ['tilawa-stop','practice-stop']){
  await play(page);await page.evaluate(id=>{document.getElementById(id).disabled=false},id);await stopped(page);
  const before=(await mine(page)).length;await page.locator('#noor-listen').click();await expect(page.locator('#noor-sound-status')).toHaveText(/microphone est utilisé/);expect((await mine(page)).length).toBe(before);
  await page.evaluate(id=>{document.getElementById(id).disabled=true},id);
 }
 // Search by voice and by recitation in the reader.
 for(const id of ['quran-voice-search','quran-recitation-search']){await play(page);await page.evaluate(id=>document.getElementById(id).setAttribute('aria-pressed','true'),id);await stopped(page);await page.evaluate(id=>document.getElementById(id).setAttribute('aria-pressed','false'),id)}
});
test('the real reader and the verse never play together; starting the verse frees voice search',async({page})=>{
 await page.addInitScript(()=>{window.voiceStops=0;window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){}abort(){window.voiceStops++}}});
 await setup(page);await page.locator('#surah').selectOption('1');await expect(page.locator('#ayah-1-1')).toBeAttached();await open(page);
 const playing=()=>page.evaluate(()=>window.testSounds.filter(s=>!s.paused).length);
 await page.locator('#quran-play-toggle').evaluate(b=>b.click());await expect(page.locator('#recite-pause')).toBeEnabled();
 await page.locator('#noor-listen').click();await expect(page.locator('#noor-listen')).toHaveText('Arrêter');await expect(page.locator('#recite-pause')).toBeDisabled();expect(await playing()).toBe(1);
 await page.locator('#quran-play-toggle').evaluate(b=>b.click());await expect(page.locator('#noor-listen')).toHaveText('Écouter le verset');await expect(page.locator('#recite-pause')).toBeEnabled();expect(await playing()).toBe(1);
 await page.evaluate(()=>document.getElementById('recite-pause').click());await expect.poll(playing).toBe(0);
 const voice=page.locator('#quran-voice-search');await voice.evaluate(b=>b.click());await expect(voice).toHaveAttribute('aria-pressed','true');
 await page.locator('#noor-listen').click();await expect(voice).toHaveAttribute('aria-pressed','false');expect(await page.evaluate(()=>window.voiceStops)).toBe(1);await expect(page.locator('#noor-listen')).toHaveText('Arrêter');
});
test('a real media element stops and releases its download when the page is left',async({page})=>{
 const {audioResponse}=require('./fixtures/csp-silent-audio.cjs');
 await setup(page);await page.route('https://cdn.islamic.network/**',r=>r.fulfill(audioResponse(r.request().headers().range)));
 await page.evaluate(()=>{window.real=[];window.Audio=function(){const a=document.createElement('audio');window.real.push(a);return a}});
 await open(page);await page.locator('#noor-listen').click();
 await expect.poll(()=>page.evaluate(()=>window.real[0]&&!window.real[0].paused&&window.real[0].currentTime>0)).toBe(true);
 await page.evaluate(()=>window.show('home',true));
 expect(await page.evaluate(()=>({paused:window.real[0].paused,src:window.real[0].getAttribute('src'),count:window.real.length}))).toEqual({paused:true,src:null,count:1});
});
test('altered content is not shown, and retry recovers',async({page})=>{
 let bad=true;await setup(page,{pack:{path:'/data/noor-french_mokhtasar.json',handle:(r,body)=>r.fulfill({body:bad?body.replace('louange','autre'):body})}});
 await open(page);await expect(page.locator('#noor-tafsir-failed')).toBeVisible();await expect(page.locator('#noor-tafsir .noor-layer')).toHaveCount(0);
 bad=false;await page.locator('#noor-tafsir button').click();await expect(page.locator('[data-layer=commentary] .noor-text')).toBeVisible();
});
test('changing the application language updates an open panel',async({page})=>{
 await setup(page);await open(page);await expect(page.locator('[data-layer=translation]')).toBeVisible();
 page.on('dialog',d=>d.accept()); // the application asks for confirmation
 await page.locator('#app-language').evaluate(s=>{s.value='ar';s.dispatchEvent(new Event('change',{bubbles:true}))});
 await expect(page.locator('#noor-tafsir > summary')).toContainText('فهم سورة الفاتحة');await expect(page.locator('[data-layer=translation]')).toHaveCount(0);await expect(page.locator('[data-layer=commentary] .noor-text')).toHaveAttribute('lang','ar');
});
test('delivered application: no panel, no button and no pack request, online or after an offline reload',async({page,context})=>{
 test.setTimeout(60000);const asked=[];context.on('request',r=>{if(/noor-packs|\/data\/noor-/.test(r.url()))asked.push(r.url())});
 await page.addInitScript(()=>{sessionStorage.setItem('deen-opening-seen','1');sessionStorage.setItem('deen-opening-shown','1');localStorage.setItem('deen-app-language','fr')});
 const check=async()=>{await page.locator('[data-tab="quran"]').first().evaluate(el=>el.click());await expect(page.locator('#verses')).toBeAttached();expect(await page.evaluate(async()=>(await import('./noor-tafsir-ui.mjs')).mountNoorTafsir())).toBe(null);await expect(page.locator('#noor-tafsir,.noor-understand')).toHaveCount(0)};
 await page.goto('/vision.html');await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await check();
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await context.setOffline(true);await page.reload();await check();await context.setOffline(false);
 expect(asked).toEqual([]);expect((await page.request.get('/data/noor-french_rashid.json')).status()).toBe(404);
});
