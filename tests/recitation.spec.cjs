const { test, expect } = require('@playwright/test');
const tilawa = require('./fixtures/tilawa.cjs');
const verses = ['قُلْ هُوَ اللَّهُ أَحَدٌ', 'اللَّهُ الصَّمَدُ', 'لَمْ يَلِدْ وَلَمْ يُولَدْ', 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ'];
async function openPractice(page) {
  page.on("dialog", dialog => dialog.accept());
  page.on("pageerror", error => { throw error; });
  await page.addInitScript(() => {
    sessionStorage.setItem('deen-opening-shown', '1');
    localStorage.setItem('deen-app-language', localStorage.getItem('deen-app-language') || 'fr');
    window.tilawaFixture = { created: 0, disposed: 0, stopped: 0, ended: 0, listening: false, finalEvents: [] };
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { value: async () => ({
      getAudioTracks: () => [{ readyState: 'live' }], getTracks: () => [{ stop() {} }]
    }) });
  });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'esm.sh' && url.pathname.includes('@tilawa/core')) return route.fulfill({ body: tilawa, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } });
    if (url.hostname === 'api.alquran.cloud' && /\/surah\/112\/ar.alafasy$/.test(url.pathname)) return route.fulfill({ json: { code: 200, data: { ayahs: verses.map((text, i) => ({ text, page: 604, numberInSurah: i + 1 })) } } });
    if (url.hostname !== '127.0.0.1') return route.abort();
    return route.continue();
  });
  await page.goto('/vision.html');
  await page.locator('[data-tab="self-training"]').first().evaluate(b => b.click());
  await expect(page.locator('#practice-page .practice-word')).toHaveCount(15);
}
async function startMemory(page) {
  await page.locator('#tilawa-mode').selectOption('memorization');
  await page.locator('#tilawa-try').click();
  await expect.poll(() => page.evaluate(() => window.tilawaFixture.listening)).toBe(true);
  await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(15);
}
const ref = (ayah, word) => ({ surah: 112, ayah, word });
const position = (ayah, word, state = 'locked') => ({ type: 'position', state, expected: ref(ayah, word), observed: [{ word: ref(ayah, word), confidence: 1 }] });
const issue = (id, errorClass, state = 'confirmed') => ({ type: 'checker', id, state, errorClass, location: ref(1, 2), confidence: 1 });
const emit = (page, event) => page.evaluate(e => window.tilawaFixture.emit(e), event);

test('only locked words reveal individually; uncertain positions do not move the highlight', async ({ page }) => {
  await openPractice(page); await startMemory(page);
  await emit(page, position(1, 1));
  await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(14);
  await emit(page, position(1, 4));
  await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(13);
  await expect(page.locator('.is-tilawa-preview')).toHaveCount(1);
  for (const state of ['acquiring', 'ambiguous', 'lost']) await emit(page, position(2, 1, state));
  await expect(page.locator('.is-tilawa-preview')).toHaveText('أَحَدٌ ');
  await emit(page, position(1, 99));
  await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(13);
});

test('confirmed error outlines and review summary survive stopping the microphone', async ({ page }) => {
  await openPractice(page); await startMemory(page);
  await emit(page, issue('wrong', 'wrong_word'));
  await expect(page.locator('.tilawa-error')).toHaveCount(1);
  await emit(page, { ...issue('omit', 'omitted_word'), location: ref(1, 3) });
  await expect(page.locator('.tilawa-omission')).toHaveCount(1);
  await emit(page, issue('wrong', 'wrong_word', 'resolved'));
  await expect(page.locator('.tilawa-error')).toHaveCount(0);
  await page.locator('#tilawa-stop').click();
  await expect(page.locator('#tilawa-mistake-panel')).toBeVisible();
  await expect(page.locator('#tilawa-mistake-list button')).toHaveCount(1);
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  expect(await page.evaluate(() => window.tilawaFixture.stopped)).toBe(1);
});

test('an expected word differing from the observation never reveals or moves the cursor', async ({page}) => {
  await openPractice(page); await startMemory(page);
  await emit(page, {...position(1,2), expected:ref(1,1)});
  await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(15);
  await expect(page.locator('.is-tilawa-preview')).toHaveCount(0);
  await expect(page.locator('#practice-progress')).toContainText('0 / 15');
});

test('memory really conceals words, and a hint is counted without increasing recognition', async ({page}) => {
  await openPractice(page); await startMemory(page);
  const hidden=page.locator('.tilawa-memory-hidden').first();
  expect(await hidden.evaluate(el=>getComputedStyle(el).webkitTextFillColor)).toBe('rgba(0, 0, 0, 0)');
  await expect(hidden).toHaveAttribute('aria-hidden','true');
  await page.locator('#recitation-hint').click();
  await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(14);
  await expect(page.locator('#practice-progress')).toContainText('0 / 15');
  await emit(page,position(1,1));await page.locator('#tilawa-stop').click();
  await expect(page.locator('#recitation-counts')).toContainText('1 indice');
  await expect(page.locator('#recitation-result')).toContainText('0 %');
});

test('stop drains the final checker events and saves one immutable session', async ({page}) => {
  await openPractice(page); await startMemory(page);await emit(page,position(1,1));
  await page.evaluate(e=>window.tilawaFixture.finalEvents=[e],issue('last','omitted_word'));
  await page.locator('#tilawa-stop').click();
  await expect(page.locator('#recitation-summary')).toBeVisible();
  await expect(page.locator('#tilawa-mistake-list button')).toHaveCount(1);
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions);
  expect((await saved())[0].activeErrors).toBe(1);expect((await saved()).length).toBe(1);
  await emit(page,position(1,4));expect((await saved())[0].recognized).toBe(1);
  await page.reload();await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());
  await expect(page.locator('#recitation-stats')).toContainText('1 séance');
  await expect(page.locator('#recitation-history details')).toHaveCount(1);
});

test('navigation stops listening and rejects callbacks from the old session', async ({page}) => {
  await openPractice(page);await startMemory(page);await emit(page,position(1,1));
  await page.locator('[data-tab="home"]').first().evaluate(b=>b.click());
  await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(false);
  await emit(page,position(1,4));
  await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());
  await expect(page.locator('#practice-progress')).toContainText('1 / 15');
  await expect(page.locator('#tilawa-try')).toBeEnabled();
});

test('cancelling a delayed model load safely disposes it without erasing a newer session',async({page})=>{
  await openPractice(page);await page.evaluate(()=>window.tilawaFixture.delayCreate=true);
  await page.locator('#tilawa-try').click();
  await expect.poll(()=>page.evaluate(()=>typeof window.tilawaFixture.releaseCreate)).toBe('function');
  await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
  await page.evaluate(()=>window.tilawaFixture.delayCreate=false);await page.locator('#tilawa-try').click();
  await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
  await page.evaluate(()=>window.tilawaFixture.releaseCreate());
  await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.disposed)).toBe(1);
  await emit(page,position(1,1));await expect(page.locator('#practice-progress')).toContainText('1 / 15');
  await page.locator('#tilawa-stop').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.disposed)).toBe(2);
});

test('autonomous exam stays hidden, accounts for all words, and persists a complete result',async({page})=>{
  await openPractice(page);await page.locator('#tilawa-mode').selectOption('exam');
  await page.locator('#tilawa-first-verse').fill('1');await page.locator('#tilawa-last-verse').fill('1');
  await page.locator('#recitation-prepare').click();await expect(page.locator('#recitation-challenge')).toContainText('1 à 1');
  await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
  for(let w=1;w<=4;w++)await emit(page,position(1,w));
  await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(4);
  await expect(page.locator('.is-tilawa-preview')).toHaveCount(0);
  await page.locator('#tilawa-stop').click();await expect(page.locator('#recitation-result')).toContainText('100 %');
  await expect(page.locator('#recitation-result')).toContainText('Passage parcouru');
});

test('teacher exam cannot assess silence; a spoken attempt accepts a separate teacher review',async({page})=>{
  await openPractice(page);await page.locator('#tilawa-mode').selectOption('teacher');
  await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
  await page.locator('#tilawa-stop').click();await expect(page.locator('#recitation-result')).toContainText('Non évalué');
  await expect(page.locator('#recitation-save-review')).toBeDisabled();
  await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
  await emit(page,position(1,1));await page.locator('#tilawa-stop').click();
  await page.locator('#recitation-teacher-note').fill('Revoir le deuxième verset.');await page.locator('#recitation-save-review').click();
  await expect(page.locator('#recitation-teacher-status')).toContainText('À retravailler');
  const records=await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions);
  expect(records).toHaveLength(2);expect(records[1].teacher.note).toBe('Revoir le deuxième verset.');
});

test('continue exams show a cue and assess only the following verses; invalid ranges block recording',async({page})=>{
  await openPractice(page);await page.locator('#tilawa-mode').selectOption('exam');await page.locator('#recitation-prompt').selectOption('continue');
  await page.locator('#tilawa-first-verse').fill('1');await page.locator('#tilawa-last-verse').fill('1');
  await page.locator('#tilawa-try').click();await expect(page.locator('#tilawa-status')).toContainText('au moins deux');
  expect(await page.evaluate(()=>window.tilawaFixture.created)).toBe(0);
  await page.locator('#tilawa-last-verse').fill('2');await page.locator('#recitation-prepare').click();
  await expect(page.locator('#recitation-cue')).toHaveText(verses[0]);await page.locator('#tilawa-try').click();
  await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
  expect(await page.evaluate(()=>window.tilawaFixture.passage)).toEqual({surah:112,fromAyah:2,toAyah:2});
  await emit(page,position(1,1));await expect(page.locator('#practice-progress')).toContainText('0 / 2');
});

test('all five languages update the live session, summary and history without losing words',async({page})=>{
  await openPractice(page);await startMemory(page);await emit(page,position(1,1));await emit(page,issue('bad','wrong_word'));
  const languages=[['en','words recognized','Self assessment','Different word'],['tr','kelime tanındı','Kendi kendine sınav','Farklı kelime'],['de','Wörter erkannt','Selbstprüfung','Abweichendes Wort'],['ar','كلمة','اختبار ذاتي','كلمة مختلفة'],['fr','mots reconnus','Examen autonome','Mot différent']];
  for(const [lang,progress,exam,error] of languages){
    await page.locator('#app-language').evaluate((select,lang)=>{select.value=lang;select.dispatchEvent(new Event('change',{bubbles:true}));},lang);
    await expect(page.locator('#practice-progress')).toContainText(progress);
    await expect(page.locator('#tilawa-mode option[value="exam"]')).toContainText(exam);
    await expect(page.locator('#tilawa-mistake-list')).toContainText(error);
    await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(14);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.locator('#tilawa-stop').click();await expect(page.locator('#recitation-summary')).toBeVisible();
  await page.locator('#app-language').evaluate(select=>{select.value='tr';select.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.reload();await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());
  await expect(page.locator('#recitation-stats-title')).toHaveText('İlerlemem');
});

test('a storage write failure remains visible and the result can still be reviewed',async({page})=>{
  await openPractice(page);await startMemory(page);await emit(page,position(1,1));
  await page.evaluate(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='deen-recitation-history-v1')throw new DOMException('Full','QuotaExceededError');return set.call(this,key,value);};});
  await page.locator('#tilawa-stop').click();await expect(page.locator('#recitation-save-status')).toContainText('indisponible');
  await expect(page.locator('#recitation-export')).toBeEnabled();
});

test('default page is blank and held positions cannot expose words',async({page})=>{
  await openPractice(page);
  await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(15);
  expect(await page.locator('.tilawa-memory-hidden').first().evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  await startMemory(page);
  await emit(page,{...position(1,1),hold:'start'});await emit(page,{...position(1,2),spanHold:true});
  await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(15);
});

test('share includes teacher feedback; cancellation does not trigger a download',async({page})=>{
  await openPractice(page);await page.locator('#tilawa-mode').selectOption('teacher');
  await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
  await emit(page,position(1,1));await page.locator('#tilawa-stop').click();
  await page.locator('#recitation-teacher-note').fill('Revoir calmement.');await page.locator('#recitation-save-review').click();
  await page.evaluate(()=>{navigator.share=async data=>{window.sharedReport=data;};});
  await page.locator('#recitation-share').click();
  expect(await page.evaluate(()=>window.sharedReport.text)).toContain('Revoir calmement.');
  await page.evaluate(()=>{navigator.share=async()=>{throw new DOMException('cancel','AbortError');};});
  await page.locator('#recitation-share').click();await expect(page.locator('#recitation-copy-dialog')).toHaveCount(0);
  await page.evaluate(()=>{navigator.share=undefined;});await page.locator('#recitation-share').click();
  await expect(page.locator('#recitation-copy-text')).toHaveValue(/Revoir calmement/);
});

test('remote exam completes teacher → learner → teacher → learner across isolated devices',async({page,browser})=>{
  await openPractice(page);
  await page.locator('#tilawa-last-verse').fill('1');await page.locator('#remote-title').fill('Examen Imene');
  await page.locator('#remote-create').click();
  const openRemote=async p=>{await p.locator('#remote-entries > details').first().evaluate(el=>el.open=true);};
  const codeFrom=async(p,label)=>{
    await p.evaluate(()=>{navigator.share=undefined;});await openRemote(p);
    await p.locator('#remote-entries').getByRole('button',{name:label,exact:true}).first().click();
    const code=await p.locator('#recitation-copy-text').inputValue();await p.locator('#recitation-copy-dialog').getByRole('button',{name:'Fermer',exact:true}).click();return code;
  };
  const send=async(p,code)=>{await p.locator('#remote-input').fill(code);await p.locator('#remote-import').click();await expect(p.locator('#remote-status')).toContainText('enregistré');};
  const taskCode=await codeFrom(page,'Afficher / partager le code');
  const device=await browser.newContext({baseURL:new URL(page.url()).origin,serviceWorkers:'block',locale:'fr-FR',viewport:{width:390,height:844}});
  try {
    const learner=await device.newPage();await openPractice(learner);await send(learner,taskCode);await openRemote(learner);
    await learner.getByRole('button',{name:'Passer cet examen',exact:true}).click();
    await expect(learner.locator('#remote-status')).toContainText('Consigne chargée');
    await expect(learner.locator('#tilawa-mode')).toBeDisabled();
    await learner.locator('#tilawa-try').click();await expect.poll(()=>learner.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
    for(let w=1;w<=4;w++)await emit(learner,position(1,w));
    await learner.locator('#tilawa-stop').click();await expect(learner.locator('#recitation-result')).toContainText('100 %');
    await expect(learner.locator('#recitation-teacher-review')).toBeHidden();
    const submission=await codeFrom(learner,'Partager le code du bilan');await send(page,submission);await openRemote(page);
    await expect(page.locator('#recitation-stats')).toContainText('0 séance');
    await page.locator('.remote-result textarea').fill('Très bien, continue.');await page.locator('.remote-result select').selectOption('validated');
    await page.locator('.remote-result').getByRole('button',{name:'Enregistrer l’évaluation',exact:true}).click();
    const review=await codeFrom(page,'Partager le code de l’évaluation');await send(learner,review);
    expect(await learner.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions[0].teacher.note)).toBe('Très bien, continue.');
    await send(learner,review);expect(await learner.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions.length)).toBe(1);
    await learner.reload();await learner.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());await openRemote(learner);
    await expect(learner.locator('.remote-result')).toContainText('Très bien, continue.');
  } finally {await device.close();}
});
