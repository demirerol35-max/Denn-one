const { test, expect } = require('@playwright/test');
const openAllTools=require('./fixtures/recite-tools.cjs');
const tilawa = require('./fixtures/tilawa.cjs');
const verses = ['قُلْ هُوَ اللَّهُ أَحَدٌ', 'اللَّهُ الصَّمَدُ', 'لَمْ يَلِدْ وَلَمْ يُولَدْ', 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ'];
async function openPractice(page,source=verses,sdk=tilawa) {
  await page.addInitScript(() => {
    sessionStorage.setItem('deen-opening-shown', '1');
    localStorage.setItem('deen-app-language', localStorage.getItem('deen-app-language') || 'fr');
    window.tilawaFixture = { created: 0, disposed: 0, stopped: 0, ended: 0, listening: false, finalEvents: [] };
    const state = window.tilawaFixture;
    state.requested = state.released = 0;
    // Keep the mock attached to one JS wrapper even if WebKit collects the original.
    Object.defineProperty(navigator, 'mediaDevices', {value:navigator.mediaDevices});
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { value: async () => {
      state.requested++;
      if (state.denied) throw new DOMException('denied','NotAllowedError');
      if (state.busyAlways || (state.busyOnce && state.requested===1))throw new DOMException('busy','NotReadableError');
      if (state.delayPermission) await new Promise(resolve => { state.grant = resolve; });
      const track = Object.assign(new EventTarget(), {
        readyState: 'live', stop() { this.readyState='ended'; state.released++; }
      });
      state.track = track;
      return {getAudioTracks: () => [track], getTracks: () => [track]};
    } });
  });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1' && url.pathname.endsWith('/vendor/tilawa/v251/tilawa.mjs')) return route.fulfill({ body: sdk, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } });
    if (url.hostname === 'api.alquran.cloud' && /\/surah\/112\/ar.alafasy$/.test(url.pathname)) return route.fulfill({ json: { code: 200, data: { ayahs: source.map((text, i) => ({ text, page: 604, numberInSurah: i + 1 })) } } });
    if (url.hostname !== '127.0.0.1') return route.abort();
    return route.continue();
  });
  await page.goto('/vision.html');
  await page.locator('[data-tab="self-training"]').first().evaluate(b => b.click());await openAllTools(page);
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

test('same-origin Tilawa worklet loads in the real browser without opening the real microphone',async({page})=>{
  await openPractice(page);
  const result=await page.evaluate(async()=>{
    const {RecitationCapture}=await import('./recitation-capture.mjs');
    const capture=new RecitationCapture({preferStaticWorklet:true});
    const track=Object.assign(new EventTarget(),{readyState:'live',stop(){this.readyState='ended';}});
    const stream={getAudioTracks:()=>[track],getTracks:()=>[track]};
    let node;
    capture.engine={async listen(_, {prepared}){
      // The deliberately invalid Blob URL can never satisfy this test;
      // the static tap must actually register in the browser's worklet.
      await prepared.context.audioWorklet.addModule('blob:invalid-tap');
      node=new AudioWorkletNode(prepared.context,'tilawa-tap');
      return {async stop(){node.disconnect();node.port.close();}};
    }};
    try{
      const opened=await capture.listen(()=>{}, {getUserMedia:async()=>stream}, AudioContext);
      return {opened,registered:!!node,requested:window.tilawaFixture.requested};
    }finally{await capture.close();}
  });
  expect(result).toEqual({opened:true,registered:true,requested:0});
});

test('classical practice aligns Al-Fatiha standard transcription while preserving the original Quran text',async({page})=>{
  await openPractice(page);
  const fatiha=['بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ','ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ','ٱلرَّحْمَٰنِ ٱلرَّحِيمِ','مَٰلِكِ يَوْمِ ٱلدِّينِ','إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ','ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ','صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ'];
  await page.route('**/v1/surah/1/ar.alafasy',route=>route.fulfill({json:{code:200,data:{ayahs:fatiha.map((text,i)=>({text,page:1,numberInSurah:i+1}))}}}));
  await page.locator('#practice-surah').selectOption('1');
  await expect(page.locator('#practice-page .practice-word')).toHaveCount(29);
  const original=await page.locator('#practice-page .practice-word').allTextContents();
  await page.locator('#practice-transcript').evaluate(el=>{
    el.value='بسم الله الرحمن الرحيم الحمد لله رب العالمين الرحمن الرحيم مالك يوم الدين إياك نعبد وإياك نستعين اهدنا الصراط المستقيم صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين';
    el.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await expect(page.locator('#practice-page .is-recognized')).toHaveCount(29);
  await expect(page.locator('#practice-page .is-uncertain')).toHaveCount(0);
  expect(await page.locator('#practice-page .practice-word').allTextContents()).toEqual(original);
  expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});

test('classic basmala and istiadha before Al-Ikhlas leave all verse words and the detailed comparison unchanged',async({page})=>{
  const opening='بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
  await openPractice(page,[opening+' '+verses[0],...verses.slice(1)]);
  const words=page.locator('#practice-page .practice-word');
  const original=await words.allTextContents();
  await expect(page.locator('#practice-page .practice-prefix')).toHaveText(opening);
  const recitation=verses.join(' ');
  const enter=text=>page.locator('#practice-transcript').evaluate((el,text)=>{
    el.value=text;el.dispatchEvent(new Event('input',{bubbles:true}));
  },text);
  const refuge='أعوذ بالله من الشيطان الرجيم';
  for(const text of ['بسم الله الرحمن','بسم الله الرحمن الرحيم','أعوذ بالله',refuge,refuge+' باسم الله',refuge+' باسم الله الرحمان الرحيم']){
    await enter(text);
    await expect(page.locator('#practice-meter')).toHaveAttribute('aria-valuenow','0');
    await expect(page.locator('#practice-page .is-recognized')).toHaveCount(0);
    await expect(page.locator('#practice-page .is-uncertain')).toHaveCount(0);
  }
  for(const text of [recitation,opening+' '+recitation,refuge+' '+recitation,refuge+' '+opening+' '+recitation,refuge+' باسم الله الرحمان الرحيم '+recitation]){
    await enter(text);
    await expect(page.locator('#practice-page .is-recognized')).toHaveCount(15);
    await expect(page.locator('#practice-page .is-uncertain')).toHaveCount(0);
    await expect(page.locator('#practice-meter')).toHaveAttribute('aria-valuenow','100');
    await page.locator('#practice-compare').evaluate(b=>b.click());
    await expect(page.locator('#practice-results')).toContainText('Écarts indicatifs entre transcription et texte : 0.');
    await expect(page.locator('#practice-transcript')).toHaveValue(text);
    expect(await words.allTextContents()).toEqual(original);
    expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-practice-draft-112')).text)).toBe(text);
  }
  expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});

test('next-verse quiz presents ayah one without an optional basmala clue and scores the selected verse',async({page})=>{
  const opening='بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
  await openPractice(page,[opening+' '+verses[0],...verses.slice(1)]);
  await page.locator('[data-tab="verse-training"]').first().evaluate(b=>b.click());
  // Deterministically pick ayah 2 as the question, making ayah 1 a distractor.
  await page.evaluate(()=>{Math.random=()=>.5});
  await page.locator('#training-start').click();
  await expect(page.locator('#training-prompt')).toHaveText(verses[1]);
  const choices=page.locator('#training-options button');
  await expect(choices).toHaveCount(3);
  await expect(choices.filter({hasText:verses[0]})).toHaveText(verses[0]);
  await choices.filter({hasText:verses[2]}).click();
  await expect(page.locator('#training-feedback .arabic')).toHaveText(verses[2]);
  await expect(page.locator('#training-score')).toContainText('1 bonne(s) réponse(s) sur 1');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-training-score')))).toEqual({correct:1,total:1});
});

test('classic drafts survive reload, missing reference and explicit retry without opening the microphone',async({page})=>{
  await openPractice(page);
  const draft112={start:1,text:'قل هو الله أحد'};
  const draft113={start:2,text:'من شر ما خلق'};
  await page.evaluate(({draft112,draft113})=>{
    const el=document.getElementById('practice-transcript');
    el.value=draft112.text;el.dispatchEvent(new Event('input',{bubbles:true}));
    localStorage.setItem('deen-practice-draft-113',JSON.stringify(draft113));
  },{draft112,draft113});
  const readDraft=n=>page.evaluate(n=>JSON.parse(localStorage.getItem('deen-practice-draft-'+n)),n);
  expect(await readDraft(112)).toEqual(draft112);
  await page.reload();
  await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());await openAllTools(page);
  await expect(page.locator('#practice-page .practice-word')).toHaveCount(15);
  await expect(page.locator('#practice-transcript')).toHaveValue(draft112.text);
  expect(await readDraft(112)).toEqual(draft112);

  const falaq=['قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ','مِنْ شَرِّ مَا خَلَقَ','وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ','وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ','وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ'];
  let available=false,requests=0;
  await page.route('**/v1/surah/113/ar.alafasy',route=>{
    requests++;
    return available?route.fulfill({json:{code:200,data:{ayahs:falaq.map((text,i)=>({text,page:604,numberInSurah:i+1}))}}}):route.abort('internetdisconnected');
  });
  const retry=page.locator('#practice-retry-reference');
  await page.locator('#practice-surah').selectOption('113');
  await expect(retry).toBeVisible();
  expect(await readDraft(113)).toEqual(draft113);
  expect(await readDraft(112)).toEqual(draft112);
  await expect(page.locator('#practice-jump-verse')).toHaveAttribute('max','0');
  await expect(page.locator('#practice-page-count')).toHaveText('—');
  await expect(page.locator('#practice-current-verse')).toHaveText('—');
  await expect(page.locator('#practice-meter')).toHaveAttribute('aria-valuenow','0');
  await expect(page.locator('#practice-page .practice-word')).toHaveCount(0);
  for(const id of ['practice-start','practice-reset','practice-transcript','practice-jump-button','practice-prev-page','practice-next-page','practice-prev-page-bottom','practice-next-page-bottom'])await expect(page.locator('#'+id)).toBeDisabled();

  const beforeRetry=requests;
  await retry.click();
  await expect.poll(()=>requests).toBeGreaterThan(beforeRetry);
  await expect(retry).toBeVisible();
  expect(await readDraft(113)).toEqual(draft113);
  available=true;
  await retry.click();
  await expect(retry).toBeHidden();
  await expect(page.locator('#practice-jump-verse')).toHaveAttribute('max','5');
  await expect(page.locator('#practice-transcript')).toHaveValue(draft113.text);
  await expect(page.locator('#practice-reset')).toBeEnabled();
  await expect(page.locator('#practice-transcript')).toBeEnabled();
  expect(await readDraft(113)).toEqual(draft113);
  expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});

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


test('remote exam consigne, masked recitation and minimal result can be exchanged locally',async({page})=>{
 await openPractice(page);
 await page.evaluate(()=>Object.defineProperty(navigator,'share',{value:undefined,configurable:true}));
 const panel=page.locator('#deen-remote-exams');
 await panel.locator('summary').click();
 await page.locator('#deen-remote-first').fill('1');
 await page.locator('#deen-remote-last').fill('3');
 await page.locator('#deen-remote-prompt').selectOption('continue');
 await page.locator('#deen-remote-create').click();
 const code=page.locator('#deen-remote-code'),raw=await code.inputValue(),a=JSON.parse(raw);
 expect(a.kind).toBe('deen-exam-assignment');expect(a.surah).toBe(112);expect(a.prompt).toBe('continue');
 await page.locator('#deen-remote-leave').click();
 await code.fill(raw);
 await page.locator('#deen-remote-import').click();
 await page.locator('#deen-remote-start').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(6);
 await emit(page,position(2,1));
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(6);
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 const history=page.locator('details.practice-details').filter({has:page.getByText('Historique des séances et des erreurs',{exact:true})});
 await history.locator(':scope > summary').click();
 await history.locator('details > summary').first().click();
 await history.getByRole('button',{name:'Partager le bilan de cet examen'}).click();
 const result=JSON.parse(await code.inputValue());
 expect(result.assignmentId).toBe(a.assignmentId);expect(result.from).toBe(2);expect(result.cueAyah).toBe(1);
 expect(result.recognized).toBe(1);expect(result.total).toBe(6);
 expect(result).not.toHaveProperty('startedAt');expect(result).not.toHaveProperty('teacher');
 await page.locator('#deen-remote-read').click();
 await expect(panel.getByText('Bilan déclaratif : identité et authenticité non vérifiées.')).toBeVisible();
});

test('encrypted assignment requires the correct separate key',async({page})=>{
 await openPractice(page);
 await page.locator('#deen-remote-exams > summary').click();
 await page.locator('#deen-remote-last').fill('3');
 await page.locator('#deen-remote-generate-key').click();
 const secret=page.locator('#deen-remote-key'),code=page.locator('#deen-remote-code');
 const key=await secret.inputValue();expect(key).toMatch(/^[a-f0-9]{64}$/);
 await page.locator('#deen-remote-create').click();
 await expect.poll(async()=>{try{return JSON.parse(await code.inputValue()).format}catch{return ''}}).toBe('deen-exam-encrypted');
 const raw=await code.inputValue();expect(raw).not.toContain(key);expect(raw).not.toContain('assignmentId');
 await page.locator('#deen-remote-leave').click();await expect(secret).toHaveValue('');
 await code.fill(raw);await secret.fill('00'.repeat(32));await page.locator('#deen-remote-import').click();
 await expect(page.locator('#deen-remote-exams [role=status]')).toContainText('Déchiffrement impossible');
 await secret.fill(key);await page.locator('#deen-remote-import').click();
 await expect(page.locator('#deen-remote-start')).toBeEnabled();
});

test('protected exam blocks plaintext sharing after key is cleared',async({page})=>{
 await openPractice(page);
 await page.evaluate(()=>Object.defineProperty(navigator,'share',{value:undefined,configurable:true}));
 const panel=page.locator('#deen-remote-exams'),secret=page.locator('#deen-remote-key'),code=page.locator('#deen-remote-code');
 await panel.locator('summary').click();
 await page.locator('#deen-remote-last').fill('3');
 await page.locator('#deen-remote-generate-key').click();
 const key=await secret.inputValue();
 await page.locator('#deen-remote-create').click();
 await expect.poll(async()=>{try{return JSON.parse(await code.inputValue()).format}catch{return ''}}).toBe('deen-exam-encrypted');
 await page.locator('#deen-remote-start').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,position(1,1));
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 await page.locator('#deen-remote-leave').click();
 await expect(secret).toHaveValue('');
 const history=page.locator('details.practice-details').filter({has:page.getByText('Historique des séances et des erreurs',{exact:true})});
 await history.locator(':scope > summary').click();
 const entry=history.locator('details').first();
 await entry.locator('summary').click();
 await expect(entry.locator('button')).toHaveCount(2);
 await entry.getByRole('button',{name:'Partager le bilan de cet examen'}).click();
 await expect(panel.locator('[role=status]')).toContainText('Cet examen exige un échange chiffré');
 await expect(code).toHaveValue('');
 await secret.fill(key);
 await entry.getByRole('button',{name:'Partager le bilan de cet examen'}).click();
 await expect.poll(async()=>{try{return JSON.parse(await code.inputValue()).format}catch{return ''}}).toBe('deen-exam-encrypted');
});

test('remote exam role groups are translated and fit a narrow mobile viewport',async({page})=>{
 await page.setViewportSize({width:320,height:780});
 await openPractice(page);
 const panel=page.locator('#deen-remote-exams');
 await panel.locator('summary').click();
 const locales=[['fr','Espace enseignant','Espace élève'],['en','Teacher area','Student area'],['tr','Öğretmen alanı','Öğrenci alanı'],['de','Lehrkraftbereich','Lernbereich'],['ar','مساحة المعلم','مساحة الطالب']];
 for(const [lang,teacher,student] of locales){
  await page.evaluate(lang=>{document.documentElement.lang=lang},lang);
  await expect(panel.getByRole('group',{name:teacher,exact:true})).toBeVisible();
  await expect(panel.getByRole('group',{name:student,exact:true})).toBeVisible();
  await expect(panel).toHaveAttribute('dir',lang==='ar'?'rtl':'ltr');
  await expect(page.locator('#deen-remote-key')).toHaveAttribute('dir','ltr');
  const fit=await panel.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,buttons:[...el.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height)}));
  expect(fit.scroll).toBeLessThanOrEqual(fit.width+2);
  expect(fit.buttons.every(h=>h>=44)).toBe(true);
 }
});
test('remote exchange copy is explicit and falls back to selected text',async({page})=>{
 await openPractice(page);
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('denied')}},configurable:true}));
 const panel=page.locator('#deen-remote-exams'),code=page.locator('#deen-remote-code');
 await panel.locator('summary').click();
 await expect(page.locator('#deen-remote-copy')).toBeDisabled();
 await code.fill('sample exchange text');
 await page.locator('#deen-remote-copy').click();
 await expect(panel.locator('[role=status]')).toContainText('Texte sélectionné');
 expect(await code.evaluate(el=>el.selectionEnd-el.selectionStart)).toBe('sample exchange text'.length);
});

test('saved protected assignment can be resumed after reload without retaining its key',async({page})=>{
 await openPractice(page);
 const panel=page.locator('#deen-remote-exams'),secret=page.locator('#deen-remote-key');
 await panel.locator('summary').click();
 await page.locator('#deen-remote-last').fill('3');
 await page.locator('#deen-remote-generate-key').click();
 const key=await secret.inputValue();
 await page.locator('#deen-remote-create').click();
 await expect(page.locator('#deen-remote-draft-save')).toBeEnabled();
 expect(await page.evaluate(()=>localStorage.getItem('deen-remote-assignment-v1'))).toBeNull();
 await page.locator('#deen-remote-draft-save').click();
 await expect(panel.locator('[role=status]')).toContainText('Consigne conservée sur cet appareil.');
 const saved=await page.evaluate(()=>localStorage.getItem('deen-remote-assignment-v1'));
 expect(JSON.parse(saved).encrypted).toBe(true);expect(saved).not.toContain(key);
 await page.reload();
 await page.locator('[data-tab="self-training"]').first().evaluate(b=>b.click());await openAllTools(page);
 await expect(page.locator('#practice-page .practice-word')).toHaveCount(15);
 await panel.locator('summary').click();
 await page.locator('#deen-remote-draft-restore').click();
 await expect(secret).toHaveValue('');
 await expect(page.locator('#deen-remote-start')).toBeEnabled();
 await page.locator('#deen-remote-share').click();
 await expect(panel.locator('[role=status]')).toContainText('Cet examen exige un échange chiffré');
 await page.locator('#deen-remote-draft-delete').click();
 expect(await page.evaluate(()=>localStorage.getItem('deen-remote-assignment-v1'))).toBeNull();
});

test('encrypting a previously clear assignment creates a distinct exam without changing saved draft',async({page})=>{
 await openPractice(page);
 await page.evaluate(()=>Object.defineProperty(navigator,'share',{value:undefined,configurable:true}));
 const panel=page.locator('#deen-remote-exams'),code=page.locator('#deen-remote-code');
 await panel.locator('summary').click();
 await page.locator('#deen-remote-last').fill('3');
 await page.locator('#deen-remote-create').click();
 await expect(page.locator('#deen-remote-draft-save')).toBeEnabled();
 const original=JSON.parse(await code.inputValue());
 await page.locator('#deen-remote-draft-save').click();
 await page.locator('#deen-remote-generate-key').click();
 const secret=await page.locator('#deen-remote-key').inputValue();
 await page.locator('#deen-remote-share').click();
 await expect(panel.locator('[role=status]')).toContainText('Une nouvelle consigne chiffrée');
 const envelope=await code.inputValue();
 const protectedAssignment=await page.evaluate(async({envelope,secret})=>{
  const {decryptRemoteExchange}=await import('/remote-exams-crypto.mjs');
  return JSON.parse(await decryptRemoteExchange(envelope,secret));
 },{envelope,secret});
 expect(protectedAssignment.encrypted).toBe(true);
 expect(protectedAssignment.assignmentId).not.toBe(original.assignmentId);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-remote-assignment-v1')))).toEqual(original);
});

const historyOf = page => page.evaluate(() =>
  JSON.parse(localStorage.getItem('deen-recitation-history-v1') || '{"sessions":[]}').sessions);

test('one stalled browser inference cuts the microphone and saves only the interrupted assessment', async ({page}) => {
  // Synthetic PCM and SDK events only; never open a real microphone.
  const hungTilawa=tilawa.replace('state.listening = true;', 'state.listening = true; state.pushTestAudio=()=>session.pushAudio(new Float32Array(320),16000).catch(()=>{});')
   .replace('state.nativeFirst=samples[0];','state.nativeFirst=samples[0]; await new Promise(()=>{});');
  expect(hungTilawa).toContain('state.pushTestAudio=');
  expect(hungTilawa).toContain('await new Promise(()=>{});');
  await openPractice(page,verses,hungTilawa);
  await startMemory(page);
  await emit(page,position(1,1));
  await page.evaluate(()=>{void window.tilawaFixture.pushTestAudio();});
  await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeFrames)).toBe(1);
  await expect(page.locator('#tilawa-try')).toBeEnabled({timeout:15000});
  await expect(page.locator('#tilawa-status')).toContainText('L’analyse audio ne suit plus le rythme');
  expect(await historyOf(page)).toMatchObject([{reason:'interrupted',recognized:1}]);
  expect(await page.evaluate(()=>({requested:window.tilawaFixture.requested,released:window.tilawaFixture.released,listening:window.tilawaFixture.listening,stopped:window.tilawaFixture.stopped}))).toEqual({requested:1,released:1,listening:false,stopped:1});
});

test('V187 Back stops Tilawa, saves once and never resumes on return', async ({page}) => {
  await openPractice(page);
  await startMemory(page);
  await emit(page, position(1,1));
  // Back now closes one screen of the section; it still interrupts and frees
  // the microphone, and neither Forward nor leaving the section resumes it.
  await page.locator('#deen-page-back').click();
  await expect(page.locator('#self-training')).not.toHaveAttribute('data-recite-view','all');
  await expect.poll(() => page.evaluate(() => window.tilawaFixture.stopped)).toBe(1);
  await page.evaluate(() => window.show('home',true));
  await expect(page.locator('#home')).toBeVisible();
  await page.evaluate(() => history.back());
  await expect(page.locator('#self-training')).toBeVisible();
  await page.locator('#recite-open-all').click();
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  await expect(page.locator('#tilawa-status')).toContainText('interrompue');
  await emit(page, position(1,2));
  expect(await historyOf(page)).toMatchObject([{reason:'interrupted',recognized:1}]);
  expect(await page.evaluate(() => window.tilawaFixture.listening)).toBe(false);
});

test('V187 cancellation during model loading cannot replace the next microphone', async ({page}) => {
  await openPractice(page);
  await page.evaluate(() => {window.tilawaFixture.delayCreate=true});
  await page.locator('#tilawa-try').click();
  await expect.poll(() => page.evaluate(() => !!window.tilawaFixture.releaseCreate)).toBe(true);
  await page.evaluate(() => window.show('home',true));
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  await page.evaluate(() => {window.tilawaFixture.delayCreate=false; window.show('self-training',true)});
  await openAllTools(page);
  // Canceling the UI does not cancel an in-flight SDK factory. Until its
  // late engine has actually been freed, a second model must not be built.
  await page.locator('#tilawa-try').click();
  await expect(page.locator('#tilawa-status')).toContainText('Le moteur vocal précédent n’est pas encore libéré');
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  expect(await page.evaluate(() => ({created:window.tilawaFixture.created,requested:window.tilawaFixture.requested}))).toEqual({created:1,requested:0});
  await page.evaluate(() => window.tilawaFixture.releaseCreate());
  await expect.poll(() => page.evaluate(() => window.tilawaFixture.disposed)).toBe(1);
  await startMemory(page);
  await emit(page,position(1,2));
  await page.locator('#tilawa-stop').click();
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  expect(await historyOf(page)).toMatchObject([{recognized:1}]);
  expect(await page.evaluate(() => window.tilawaFixture.disposed)).toBe(2);
});

test('V187 end includes final words and corrections before saving one result', async ({page}) => {
  await openPractice(page);
  await startMemory(page);
  await emit(page,issue('fixed','wrong_word'));
  await page.evaluate(events => {window.tilawaFixture.finalEvents=events},[
    position(1,1),position(1,1),issue('fixed','wrong_word','resolved'),
    {...issue('bad','wrong_word'),location:ref(1,99)}
  ]);
  await page.locator('#tilawa-stop').click();
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  expect(await historyOf(page)).toMatchObject([{recognized:1,activeErrors:0,corrections:1}]);
  await expect(page.locator('#tilawa-mistake-panel')).toBeHidden();
});

test('V187 silence leaves no grade, no history and no promise of a report', async ({page}) => {
  await openPractice(page);
  await startMemory(page);
  await page.locator('#tilawa-stop').click();
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  expect(await historyOf(page)).toEqual([]);
  await expect(page.locator('#tilawa-status')).toContainText('aucun mot');
});

test('V187 permission denied, retry, microphone loss and explicit restart', async ({page}) => {
  await openPractice(page);
  await page.evaluate(() => {window.tilawaFixture.denied=true});
  await page.locator('#tilawa-try').click();
  await expect(page.locator('#tilawa-status')).toContainText('Accès au micro refusé');
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  await page.evaluate(() => {window.tilawaFixture.denied=false});
  await startMemory(page);
  await page.evaluate(() => window.tilawaFixture.track.dispatchEvent(new Event('ended')));
  await expect(page.locator('#tilawa-status')).toContainText('interrompue');
  expect(await page.evaluate(() => window.tilawaFixture.released)).toBe(1);
  expect(await historyOf(page)).toEqual([]);
  await startMemory(page);
  await page.locator('#tilawa-stop').click();
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  expect(await page.evaluate(() => window.tilawaFixture.requested)).toBe(3);
  expect(await page.evaluate(() => window.tilawaFixture.released)).toBe(2);
});

test('V187 leaving before permission is granted releases the stream without starting', async ({page}) => {
  await openPractice(page);
  await page.evaluate(() => {window.tilawaFixture.delayPermission=true});
  await page.locator('#tilawa-try').click();
  await expect.poll(() => page.evaluate(() => !!window.tilawaFixture.grant)).toBe(true);
  await page.evaluate(() => window.show('quran',true));
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  await page.evaluate(() => window.tilawaFixture.grant());
  await expect.poll(() => page.evaluate(() => window.tilawaFixture.released)).toBe(1);
  expect(await page.evaluate(() => window.tilawaFixture.listening)).toBe(false);
  expect(await historyOf(page)).toEqual([]);
});

test('V187 Back also stops classic speech recognition exactly once', async ({page}) => {
  await page.addInitScript(() => {
    window.classicCalls=[];
    window.SpeechRecognition=class {
      start(){window.classicCalls.push('start')}
      stop(){window.classicCalls.push('stop')}
    };
  });
  await openPractice(page);
  await page.locator('#practice-start').evaluate(b=>b.click());
  expect(await page.evaluate(()=>window.classicCalls)).toEqual(['start']);
  await page.locator('#deen-page-back').click();
  await expect(page.locator('#self-training')).not.toHaveAttribute('data-recite-view','all');
  expect(await page.evaluate(()=>window.classicCalls)).toEqual(['start','stop']);
  await page.evaluate(()=>window.show('home',true));
  await expect(page.locator('#home')).toBeVisible();
  expect(await page.evaluate(()=>window.classicCalls)).toEqual(['start','stop']);
});

test('V187 model failure requests no audio, and failed local saving is reported', async ({page}) => {
  await openPractice(page);
  await page.evaluate(() => {window.tilawaFixture.failLoad=true});
  await page.locator('#tilawa-try').click();
  await expect(page.locator('#tilawa-status')).toContainText('Chargement de Tilawa impossible');
  expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
  await page.evaluate(()=>{
    window.tilawaFixture.failLoad=false;
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='deen-recitation-history-v1')throw new DOMException('full','QuotaExceededError');
      return set.call(this,key,value);
    };
  });
  await startMemory(page);
  await emit(page,position(1,1));
  await page.locator('#tilawa-stop').click();
  await expect(page.locator('#tilawa-status')).toContainText('n’a pas pu être enregistré');
  expect(await historyOf(page)).toEqual([]);
});

test('a damaged Hafiz archive survives a new attempt and saving resumes after restoration',async({page})=>{
 await openPractice(page);await startMemory(page);
 await emit(page,position(1,1));await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 const key='deen-recitation-history-v1',before=await page.evaluate(k=>localStorage.getItem(k),key);
 expect(JSON.parse(before).sessions).toHaveLength(1);
 const damaged=JSON.stringify({...JSON.parse(before),sessions:[...JSON.parse(before).sessions,{id:'damaged'}]});
 await startMemory(page);await emit(page,position(1,2));
 await page.evaluate(({key,damaged})=>localStorage.setItem(key,damaged),{key,damaged});
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-status')).toContainText('n’a pas pu être enregistré');
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(damaged);
 await page.evaluate(({key,before})=>{localStorage.setItem(key,before);window.dispatchEvent(new StorageEvent('storage',{key}));},{key,before});
 await startMemory(page);await emit(page,position(1,3));
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 const saved=await historyOf(page);
 expect(saved).toHaveLength(2);expect(saved[0].id).toBe(JSON.parse(before).sessions[0].id);
 expect(saved[1].recognized).toBe(1);
});

test('V187 microphone denial and range label follow language changes without a new request',async({page})=>{
  await openPractice(page);
  await page.locator('#tilawa-mode').selectOption('memorization');
  await page.evaluate(()=>{window.tilawaFixture.denied=true});
  await page.locator('#tilawa-try').click();
  const status=page.locator('#tilawa-status');
  for(const [lang,message,last] of [
    ['fr','Accès au micro refusé','Dernier verset'],
    ['en','Microphone access denied','Last verse'],
    ['tr','Mikrofon erişimi reddedildi','Son ayet'],
    ['de','Mikrofonzugriff verweigert','Letzter Vers'],
    ['ar','رُفض الوصول إلى الميكروفون','الآية الأخيرة']
  ]){
    await page.evaluate(lang=>{document.documentElement.lang=lang},lang);
    await expect(status).toContainText(message);
    await expect(page.locator('label[for="tilawa-last-verse"]')).toHaveText(last);
  }
  expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(1);
});

test('V188 a late catalogue cannot stop native playback, explicit Stop still works',async({page})=>{
  let release;
  const delayed=new Promise(resolve=>{release=resolve});
  const references=Array.from({length:114},(_,i)=>({number:i+1,name:'سورة '+(i+1),englishName:'Surah '+(i+1)}));
  await page.addInitScript(()=>{
    sessionStorage.setItem('deen-opening-shown','1');
    localStorage.setItem('deen-app-language','fr');
    localStorage.setItem('deen-quran-selected-surah','1');
    window.mediaCommands=[];
    window.DeenOneMedia={
      postMessage(raw){
        const {id,type}=JSON.parse(raw);
        window.mediaCommands.push(type);
        queueMicrotask(()=>this.onmessage({data:JSON.stringify({id,ok:true,state:window.nativeState||{}})}));
      }
    };
  });
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1')return route.continue();
    if(url.hostname==='api.alquran.cloud'&&url.pathname==='/v1/meta'){
      await delayed;
      return route.fulfill({json:{code:200,data:{surahs:{references}}}});
    }
    return route.abort();
  });
  try{
    await page.goto('/vision.html');
    await expect.poll(()=>page.evaluate(()=>window.mediaCommands)).toContain('status');
    await page.evaluate(()=>{
      window.nativeState={surah:112,title:'Al-Ikhlas',index:2,total:4,position:1200,duration:6000,playing:true,reason:'playing',reciter:'ar.alafasy'};
      window.DeenOneMedia.onmessage({data:JSON.stringify({event:'state',state:window.nativeState})});
    });
    await expect(page.locator('#quran-player-title')).toHaveText('Al-Ikhlas');
  }finally{release()}
  await expect(page.locator('#surah option')).toHaveCount(114);
  await expect(page.locator('#verses')).toHaveAttribute('aria-busy','false');
  await expect(page.locator('#surah')).toHaveValue('112');
  await expect(page.locator('#quran-player-subtitle')).toContainText('3 / 4');
  const stops=()=>page.evaluate(()=>window.mediaCommands.filter(x=>x==='stop'||x==='pause'));
  expect(await stops()).toEqual([]);
  await page.locator('#recite-stop').evaluate(button=>button.click());
  expect(await stops()).toEqual(['stop']);
  await page.locator('#surah').evaluate(select=>{select.value='1';select.dispatchEvent(new Event('change'))});
  expect(await stops()).toEqual(['stop','stop']);
});

test('corrected word stays clear on stale confirmation and reopens only on a later timestamp',async({page})=>{
 await openPractice(page);await startMemory(page);
 const wrong=state=>issue('repeat','wrong_word',state);
 await emit(page,{...wrong('confirmed'),timeMs:10});
 await expect(page.locator('.tilawa-error')).toHaveCount(1);
 await emit(page,{...wrong('resolved'),timeMs:20});
 await expect(page.locator('.tilawa-error')).toHaveCount(0);
 await emit(page,{...wrong('confirmed'),timeMs:20});
 await emit(page,{...wrong('confirmed'),timeMs:19});
 await expect(page.locator('.tilawa-error')).toHaveCount(0);
 await emit(page,{...wrong('confirmed'),timeMs:21});
 await expect(page.locator('.tilawa-error')).toHaveCount(1);
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-mistake-panel')).toBeVisible();
 const last=await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions.at(-1));
 expect(last.activeErrors).toBe(1);expect(last.corrections).toBe(0);
});

test('personal review prepares a saved verse without requesting a microphone',async({page})=>{
 await openPractice(page);await startMemory(page);
 await emit(page,{...issue('review-word','omitted_word'),location:ref(2,1)});
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');
 await panel.locator('summary').click();
 await expect(panel).toContainText('Sourate 112, verset 2');
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await panel.getByRole('button',{name:'Préparer ce verset'}).click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 await expect(panel.getByRole('status')).toContainText('Verset préparé');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
});

test('a later clean targeted memorization defers a priority without deleting history',async({page})=>{
 await openPractice(page);await startMemory(page);
 await emit(page,{...issue('review-word','omitted_word'),location:ref(2,1)});
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');
 await panel.locator('summary').click();
 await panel.getByRole('button',{name:'Préparer ce verset'}).click();
 await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,position(2,1));await emit(page,position(2,2));
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(panel).toContainText('Aucun verset prioritaire actuellement.');
 const sessions=await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions);
 expect(sessions).toHaveLength(2);expect(sessions[0].activeErrors).toBe(1);
 expect(sessions[1]).toMatchObject({from:2,to:2,score:100,recognized:2,total:2,hints:0,activeErrors:0});
});

test('surprise review exam prepares a bounded masked test without starting the microphone',async({page})=>{
 await openPractice(page);await startMemory(page);
 await emit(page,{...issue('review-word','omitted_word'),location:ref(2,1)});
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');
 await panel.locator('summary').click();
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await panel.getByRole('button',{name:'Examen surprise — versets à revoir'}).click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('exam');
 await expect(page.locator('#deen-exam-prompt')).toHaveValue('start');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 expect(await page.evaluate(()=>window.tilawaFixture.passage)).toEqual({surah:112,fromAyah:2,toAyah:2});
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(2);
 await emit(page,position(2,1));
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(2);
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 const last=await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions.at(-1));
 expect(last).toMatchObject({mode:'exam',from:2,to:2,recognized:1,total:2,score:50});
});

test('review panel separates autonomous exam results from memorization training',async({page})=>{
 await openPractice(page);await startMemory(page);
 await emit(page,position(1,1));
 await emit(page,{...issue('review-word','omitted_word'),location:ref(2,1)});
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');
 await panel.locator('summary').click();
 const summary=panel.locator('#deen-exam-progress');
 await expect(summary).toContainText('Aucun examen autonome évalué');
 await panel.getByRole('button',{name:'Examen surprise — versets à revoir'}).click();
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,position(2,1));
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(summary).toContainText('1 tentative(s)');
 await expect(summary).toContainText('Moyenne : 50 %');
 await expect(summary).toContainText('dernier résultat : 50 %');
});

test('daily verse goal is editable and updates after a complete targeted memorization',async({page})=>{
 await openPractice(page);await startMemory(page);
 await emit(page,{...issue('review-word','omitted_word'),location:ref(2,1)});
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');
 await panel.locator('summary').click();
 const goal=panel.locator('#deen-daily-verse-goal');
 await goal.locator('select').selectOption('1');
 await expect(goal).toContainText('0 / 1 verset(s)');
 await panel.getByRole('button',{name:'Préparer ce verset'}).click();
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,position(2,1));await emit(page,position(2,2));
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(goal).toContainText('1 / 1 verset(s)');
 await expect(goal).toContainText('Objectif du jour atteint');
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-daily-verse-goal-v1'))).toBe('1');
});

test('seven-day memorization view uses the current target and updates from local history',async({page})=>{
 await openPractice(page);await startMemory(page);
 await emit(page,{...issue('review-word','omitted_word'),location:ref(2,1)});
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');
 await panel.locator('summary').click();
 const week=panel.locator('#deen-weekly-verse-progress');
 await expect(week.getByRole('listitem')).toHaveCount(7);
 await panel.locator('#deen-daily-verse-target').selectOption('1');
 await expect(week.locator('[data-today="true"]')).toContainText('0 / 1');
 await panel.getByRole('button',{name:'Préparer ce verset'}).click();
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,position(2,1));await emit(page,position(2,2));
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(week.locator('[data-today="true"]')).toContainText('1 / 1');
 await expect(week).toContainText('objectif atteint 1 jour(s) sur 7');
 await panel.locator('#deen-daily-verse-target').selectOption('2');
 await expect(week.locator('[data-today="true"]')).toContainText('1 / 2');
 await expect(week).toContainText('objectif atteint 0 jour(s) sur 7');
});

 test('review goal keeps keyboard focus and refreshes when local history is cleared or language changes',async({page})=>{
 await openPractice(page);
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const select=panel.locator('#deen-daily-verse-target');await select.focus();await select.selectOption('4');
 await expect(select).toBeFocused();await expect(select).toHaveValue('4');
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl';});
 await expect(panel).toHaveAttribute('dir','rtl');await expect(select).toBeFocused();await expect(select).toHaveValue('4');
 await page.evaluate(()=>{localStorage.removeItem('deen-recitation-daily-verse-goal-v1');window.dispatchEvent(new StorageEvent('storage',{key:null}));});
 await expect(select).toHaveValue('3');await expect(select).toBeFocused();
 await page.evaluate(()=>{document.documentElement.lang='fr';document.documentElement.dir='ltr';});
 await expect(panel).toHaveAttribute('dir','ltr');await expect(select).toBeFocused();
 });

test('personal review can filter priorities to the loaded chapter without changing the saved history',async({page})=>{
 await openPractice(page);await startMemory(page);
 await emit(page,{...issue('review-word','omitted_word'),location:ref(2,1)});await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await page.evaluate(()=>{const key='deen-recitation-history-v1',data=JSON.parse(localStorage.getItem(key)),r=data.sessions[0];data.sessions.push({...r,id:'other-chapter',surah:1,errors:r.errors.map(e=>({...e,location:{...e.location,surah:1}}))});localStorage.setItem(key,JSON.stringify(data));});
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 await expect(panel).toContainText('Sourate 1, verset 2');await expect(panel).toContainText('Sourate 112, verset 2');
 await panel.locator('#deen-review-scope').selectOption('current');await expect(panel).not.toContainText('Sourate 1, verset 2');await expect(panel).toContainText('Sourate 112, verset 2');
 await panel.getByRole('button',{name:'Examen surprise — versets à revoir'}).click();await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await panel.locator('#deen-review-scope').selectOption('all');await expect(panel).toContainText('Sourate 1, verset 2');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions.length)).toBe(2);
});

test('daily next verse prepares a fresh target without starting the microphone',async({page})=>{
 await openPractice(page);const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const next=panel.getByRole('button',{name:'Préparer le prochain verset'});
 const before=await page.evaluate(()=>window.tilawaFixture.requested);await next.click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');await expect(page.locator('#practice-jump-verse')).toHaveValue('1');await expect(page.locator('#tilawa-last-verse')).toHaveValue('1');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 for(const word of [1,2,3,4])await emit(page,position(1,word));await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 const after=await page.evaluate(()=>window.tilawaFixture.requested);await next.click();await expect(page.locator('#practice-jump-verse')).toHaveValue('2');await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(after);
});

test('daily chapter progress updates and next verse cannot replace a live exercise',async({page})=>{
 await openPractice(page);const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const next=panel.getByRole('button',{name:'Préparer le prochain verset'}),count=panel.locator('#deen-daily-surah-count');
 await expect(count).toContainText('0 / 4');await next.click();await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 const before=await page.evaluate(()=>({requested:window.tilawaFixture.requested,passage:window.tilawaFixture.passage}));
 await next.click();await expect(panel.getByRole('status')).toContainText('Termine d’abord la séance en cours.');
 expect(await page.evaluate(()=>({requested:window.tilawaFixture.requested,passage:window.tilawaFixture.passage}))).toEqual(before);
 for(const word of [1,2,3,4])await emit(page,position(1,word));await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();await expect(count).toContainText('1 / 4');
 await next.click();await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
});

test('uncertain or unseen withdrawn errors do not reappear from older SDK events',async({page})=>{
 await openPractice(page);await startMemory(page);
 const wrong=state=>issue('withdrawn','wrong_word',state);
 await emit(page,{...wrong('uncertain'),timeMs:20});
 await emit(page,{...wrong('confirmed'),timeMs:10});
 await emit(page,{...wrong('confirmed'),timeMs:20});
 await expect(page.locator('.tilawa-error')).toHaveCount(0);
 await emit(page,{...wrong('confirmed'),timeMs:21});
 await expect(page.locator('.tilawa-error')).toHaveCount(1);
 await emit(page,{...wrong('uncertain'),timeMs:30});
 await emit(page,{...wrong('confirmed'),timeMs:30});
 await expect(page.locator('.tilawa-error')).toHaveCount(0);
 // A withdrawn flag is not evidence of recitation. Supply one real position
 // so this attempt is eligible for history, without changing the app policy.
 await emit(page,position(1,1));
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 const last=await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions.at(-1));
 expect(last.recognized).toBe(1);
 expect(last.activeErrors).toBe(0);expect(last.corrections).toBe(0);
});

test('a session with only withdrawn flags is unassessed and creates no history',async({page})=>{
 await openPractice(page);await startMemory(page);
 const before=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 const wrong=state=>issue('withdrawn-empty','wrong_word',state);
 await emit(page,{...wrong('uncertain'),timeMs:20});
 await emit(page,{...wrong('confirmed'),timeMs:10});
 await expect(page.locator('.tilawa-error')).toHaveCount(0);
 await emit(page,{...wrong('confirmed'),timeMs:21});
 await expect(page.locator('.tilawa-error')).toHaveCount(1);
 await emit(page,{...wrong('uncertain'),timeMs:30});
 await emit(page,{...wrong('confirmed'),timeMs:30});
 await expect(page.locator('.tilawa-error')).toHaveCount(0);
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(before);
});

test('similar openings prepare a targeted exercise from the loaded chapter without activating the mic',async({page})=>{
 await openPractice(page);
 const chapter=['قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ','مِنْ شَرِّ مَا خَلَقَ','وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ','وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ','وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ'];
 await page.route('https://api.alquran.cloud/v1/surah/113/ar.alafasy',route=>route.fulfill({json:{code:200,data:{ayahs:chapter.map((text,i)=>({text,page:604,numberInSurah:i+1}))}}}));
 await page.locator('#practice-surah').selectOption('113');
 await expect(page.locator('#practice-page .practice-verse-number')).toHaveCount(5);
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const similar=panel.locator('#deen-similar-verses');
 await similar.getByRole('button',{name:'Rechercher les débuts similaires'}).click();
 await expect(similar).toContainText('Versets 3 et 4');
 await expect(similar).toContainText('Versets 4 et 5');
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await similar.getByRole('button',{name:'Préparer le verset 4',exact:true}).first().click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('4');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('4');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
 // A random examination must select one verse of the displayed pair and
 // leave microphone activation to the user.
 await similar.getByRole('button',{name:'Examen aléatoire sur cette paire'}).first().click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('exam');
 const first=await page.locator('#practice-jump-verse').inputValue();
 expect(['3','4']).toContain(first);
 await expect(page.locator('#tilawa-last-verse')).toHaveValue(first);
 await expect(page.locator('#deen-exam-prompt')).toHaveValue('start');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
});

test('personal coach recommends a targeted exercise without starting the microphone',async({page})=>{
 await openPractice(page);await startMemory(page);
 await emit(page,position(1,1));
 await emit(page,{...issue('coach-omit','omitted_word'),location:ref(2,1)});
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const coach=panel.locator('#deen-recitation-coach');
 await expect(coach).toContainText('Verset 2');
 await expect(coach).toContainText('petits groupes de mots');
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await coach.getByRole('button',{name:'Préparer mon exercice conseillé'}).click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
});

test('spaced review schedules a clean targeted verse and prepares a difficult one without opening the mic',async({page})=>{
 await openPractice(page);
 await page.locator('#tilawa-mode').selectOption('memorization');
 await page.locator('#practice-jump-verse').fill('1');await page.locator('#tilawa-last-verse').fill('1');
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 for(const word of [1,2,3,4])await emit(page,position(1,word));
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const spaced=panel.locator('#deen-spaced-review');
 await expect(spaced).toContainText('0 à réviser maintenant');
 await expect(spaced).toContainText('Prochaine révision : verset 1');
 await page.locator('#practice-jump-verse').fill('2');await page.locator('#tilawa-last-verse').fill('2');
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,position(2,1));await emit(page,position(2,2));
 await emit(page,{...issue('spaced-wrong','wrong_word'),location:ref(2,1)});
 await emit(page,{...issue('spaced-omit','omitted_word'),location:ref(2,2)});
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(spaced).toContainText('1 à réviser maintenant');
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await spaced.getByRole('button',{name:'Réviser le verset 2'}).click();
 await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
});


test('Hafiz pathway prepares the first verse without activating the microphone',async({page})=>{
 await openPractice(page);
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const hafiz=panel.locator('#deen-hafiz-path');
 await expect(hafiz).toContainText('0/4 versets');
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await hafiz.getByRole('button',{name:'Préparer mon étape Hafiz'}).click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('1');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('1');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
});


test('Hafiz overview lists 114 chapters and filters without microphone activation',async({page})=>{
 await openPractice(page);
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const overview=panel.locator('#deen-hafiz-overview');await overview.getByRole('button',{name:'Mon parcours du Coran — 114 sourates'}).click();
 await expect(overview).toContainText('0 / 6236 versets');
 const list=overview.locator('#deen-hafiz-chapter-list');
 await expect(list.getByRole('listitem')).toHaveCount(114);
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await overview.getByRole('combobox',{name:'Filtrer les sourates'}).selectOption('complete');
 await expect(list.getByRole('listitem')).toHaveCount(0);
 await overview.getByRole('combobox',{name:'Filtrer les sourates'}).selectOption('new');
 await expect(list.getByRole('listitem')).toHaveCount(114);
 await list.locator('[data-review-focus="hafiz-surah-112"]').click();
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
 await expect(page.locator('#practice-surah')).toHaveValue('112');
});


test('adaptive exam prepares a bounded masked passage without opening the microphone',async({page})=>{
 await openPractice(page);await startMemory(page);
 await emit(page,position(2,1));
 await emit(page,{...issue('adaptive-priority','omitted_word'),location:ref(2,2)});
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await panel.getByRole('button',{name:'Préparer un examen adaptatif'}).click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('exam');
 await expect(page.locator('#deen-exam-prompt')).toHaveValue('start');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 expect(await page.evaluate(()=>window.tilawaFixture.passage)).toEqual({surah:112,fromAyah:2,toAyah:2});
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(2);
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
});


test('adaptive continuation displays an unscored cue and masks the following target',async({page})=>{
 await openPractice(page);await startMemory(page);
 await emit(page,position(2,1));
 await emit(page,{...issue('continuation-priority','omitted_word'),location:ref(2,2)});
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await panel.getByRole('button',{name:'Préparer un examen de continuation'}).click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('exam');
 await expect(page.locator('#deen-exam-prompt')).toHaveValue('continue');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('1');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 expect(await page.evaluate(()=>window.tilawaFixture.passage)).toEqual({surah:112,fromAyah:2,toAyah:2});
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(2);
 await emit(page,position(2,1));await emit(page,position(2,2));
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 const last=await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions.at(-1));
 expect(last).toMatchObject({mode:'exam',cueAyah:1,from:2,to:2,recognized:2,total:2,score:100});
});


test('continuation report offers a targeted retry and clears it after a clean prompted exam',async({page})=>{
 await openPractice(page);
 await page.locator('#tilawa-mode').selectOption('exam');
 await page.locator('#deen-exam-prompt').selectOption('continue');
 await page.locator('#practice-jump-verse').fill('1');await page.locator('#tilawa-last-verse').fill('2');
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,position(2,1));
 await emit(page,{...issue('transition-error','omitted_word'),location:ref(2,2)});
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const report=panel.locator('#deen-continuation-progress');
 await expect(report).toContainText('Versets 1 → 2');
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await report.getByRole('button',{name:'Retravailler l’enchaînement 1 → 2'}).click();
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,position(2,1));await emit(page,position(2,2));
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(report).toContainText('Aucun enchaînement prioritaire');
 await expect(report).toContainText('2 continuation(s) · 2 évaluée(s) · 1 complète(s)');
});


test('daily training prepares a suggested verse without microphone and refreshes after success',async({page})=>{
 await openPractice(page);
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const training=panel.locator('#deen-daily-training');
 await expect(training).toContainText('Mémorisation · verset 1');
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await training.getByRole('button',{name:'Préparer le verset 1',exact:true}).click();
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('1');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('1');
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 for(const word of [1,2,3,4])await emit(page,position(1,word));
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(training).not.toContainText('Mémorisation · verset 1');
 await expect(training).toContainText('Mémorisation · verset 2');
 await expect(training).toContainText('1 / 3');
});


test('global training opens another chapter explicitly without requesting the microphone',async({page})=>{
 await openPractice(page);
 await page.evaluate(()=>{
  const now=Date.now()-1000;
  localStorage.setItem('deen-recitation-history-v1',JSON.stringify({version:1,sessions:[],spaced:[
   {surah:113,counts:[4,4,4,4,4],entries:[[2,1,'2020-01-01']],last:{startedAt:now-1,endedAt:now,id:'global-browser'}}
  ]}));
 });
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const global=panel.locator('#deen-global-training');
 await expect(global).toContainText('Révision due · verset 2');
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await global.getByRole('button',{name:'Ouvrir la sourate 113',exact:true}).click();
 await expect(page.locator('#practice-surah')).toHaveValue('113');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
});


test('in-app training reminder is optional, opens the plan and can be hidden for the day',async({page})=>{
 await openPractice(page);
 const banner=page.locator('#deen-training-reminder-banner'),panel=page.locator('#deen-review-plan');
 await expect(banner).toBeHidden();
 await panel.locator('summary').click();
 await page.locator('#deen-reminder-time').fill('00:00');
 await page.locator('#deen-reminder-enable').check();
 await expect(banner).toBeVisible();
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await banner.getByRole('button',{name:'Voir mon programme'}).click();
 await expect(panel.locator('#deen-global-training')).toBeVisible();
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
 await banner.getByRole('button',{name:'Masquer pour aujourd’hui'}).click();
 await expect(banner).toBeHidden();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-reminder-v1')).dismissedDay)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});


test('native training notification is explicit, separate from in-app reminder and reports blocked permission',async({page})=>{
 await page.addInitScript(()=>{
  window.nativeTrainingRequests=[];
  window.DeenOneTraining={postMessage(raw){
   const req=JSON.parse(raw);window.nativeTrainingRequests.push(req);
   const plan=req.payload??{enabled:false,time:'19:00',language:'fr'};
   queueMicrotask(()=>this.onmessage?.({data:JSON.stringify({id:req.id,ok:true,plan,allowed:false,scheduled:false})}));
  }};
 });
 await openPractice(page);
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const section=panel.locator('#deen-native-training-settings');
 await expect(section).toContainText('Notification désactivée.');
 await section.locator('#deen-native-reminder-enable').check();
 await section.locator('#deen-native-reminder-time').fill('18:30');
 await section.getByRole('button',{name:'Enregistrer la notification'}).click();
 await expect(section).toContainText('Notifications bloquées');
 expect(await page.evaluate(()=>window.nativeTrainingRequests.filter(r=>r.type==='save'))).toEqual([{id:2,type:'save',payload:{enabled:true,time:'18:30',language:'fr'}}]);
 await expect(page.locator('#deen-reminder-enable')).not.toBeChecked();
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});


test('tracking recovery report distinguishes a recovered loss from a recitation error',async({page})=>{
 await openPractice(page);await startMemory(page);
 await emit(page,{...position(1,1),timeMs:1000});
 await emit(page,{...position(1,2,'lost'),timeMs:1500});
 await emit(page,{...position(1,2,'ambiguous'),timeMs:2000});
 await emit(page,{...position(1,2),timeMs:4000});
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const report=panel.locator('#deen-tracking-progress');
 await expect(report).toContainText('Dernière séance : 1 reprise(s) du suivi.');
 await expect(report).toContainText('2,5 s.');
 const r=await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions.at(-1));
 expect(r).toMatchObject({recognized:2,activeErrors:0,score:13,tracking:{recoveries:1,longestMs:2500}});
});


test('practice recovery offers safe navigation and disappears on a valid lock or stop',async({page})=>{
 await openPractice(page);await startMemory(page);
 const banner=page.locator('#deen-tracking-recovery');
 await expect(banner).toBeHidden();
 await emit(page,{...position(1,1),timeMs:1000});
 await emit(page,{...position(1,2,'lost'),timeMs:1500});
 await emit(page,{...position(1,2,'ambiguous'),timeMs:3000});
 await expect(banner).toBeVisible();
 const hidden=await page.locator('.tilawa-memory-hidden').count();
 await banner.getByRole('button',{name:'Revenir au dernier verset reconnu'}).click();
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(hidden);
 await emit(page,{...position(1,2),timeMs:3500});
 await expect(banner).toBeHidden();
 await emit(page,{...position(1,3,'lost'),timeMs:4000});
 await emit(page,{...position(1,3,'lost'),timeMs:5500});
 await expect(banner).toBeVisible();
 await page.locator('#tilawa-stop').click();await expect(banner).toBeHidden();
});
test('exam recovery is neutral and exposes no navigation or hidden words',async({page})=>{
 await openPractice(page);
 await page.locator('#tilawa-mode').selectOption('exam');
 await page.locator('#practice-jump-verse').fill('1');await page.locator('#tilawa-last-verse').fill('2');
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,{...position(1,1),timeMs:1000});
 await emit(page,{...position(1,2,'lost'),timeMs:1500});
 await emit(page,{...position(1,2,'ambiguous'),timeMs:3000});
 const banner=page.locator('#deen-tracking-recovery');
 await expect(banner).toContainText('Aucun indice');
 await expect(banner.getByRole('button')).toBeHidden();
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(6);
 await emit(page,{...position(1,2),timeMs:3500});
 await expect(banner).toBeHidden();await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(6);
 await page.locator('#tilawa-stop').click();
});


test('beta feedback requires explicit preview and excludes identity and raw event timing',async({page})=>{
 await openPractice(page);await startMemory(page);
 await emit(page,{...position(1,1),timeMs:1000});await emit(page,{...issue('private-flag','wrong_word'),timeMs:1500});
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const beta=panel.locator('#deen-beta-diagnostic'),preview=beta.locator('#deen-beta-preview');
 await expect(preview).toBeHidden();
 await expect(beta.locator('#deen-beta-copy')).toBeHidden();
 await expect(beta.locator('#deen-beta-clear')).toBeHidden();
 await beta.locator('#deen-beta-issue').selectOption('tracking_loss');
 await beta.locator('#deen-beta-condition').selectOption('quiet');
 await beta.getByRole('button',{name:'Préparer le rapport'}).click();
 await expect(preview).toBeVisible();
 await expect(beta.getByRole('button',{name:'Copier le rapport'})).toBeVisible();
 const raw=await preview.inputValue(),report=JSON.parse(raw);
 expect(report).toMatchObject({kind:'recitation-beta-feedback',issue:'tracking_loss',condition:'quiet',session:{surah:112,recognized:1,confirmed:1}});
 expect(raw).not.toMatch(/private-flag|startedAt|endedAt|timeMs/);
 await beta.getByRole('button',{name:'Effacer l’aperçu'}).click();
 await expect(preview).toBeHidden();await expect(preview).toHaveValue('');
 await expect(beta.locator('#deen-beta-copy')).toBeHidden();
});


test('temporary trace is armed explicitly and erased without changing saved results',async({page})=>{
 await openPractice(page);
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const trace=panel.locator('#deen-beta-trace');
 await trace.locator('#deen-trace-arm').click();
 await expect(trace).toContainText('Prêt pour la prochaine séance');
 await startMemory(page);
 await emit(page,{...position(1,1),timeMs:1000});
 await emit(page,{...position(1,2,'lost'),timeMs:1500});
 await emit(page,{...position(1,2),timeMs:3000});
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(trace).toContainText('Rapport temporaire disponible');
 await expect(trace.locator('#deen-trace-preview')).toBeHidden();
 await trace.locator('#deen-trace-show').click();
 const report=JSON.parse(await trace.locator('#deen-trace-preview').inputValue());
 expect(report.version).toBe(2);
 expect(report.transport.modelReadyMs).toBeGreaterThanOrEqual(0);
 expect(report.transport.inputReadyMs).toBeGreaterThanOrEqual(report.transport.modelReadyMs);
 expect(report.transport.sampleRateHz).toBeGreaterThanOrEqual(8000);
 expect(report.events).toHaveLength(3);
 expect(report.events[1]).toMatchObject({type:'position',state:'lost',audioMs:1500});
 for(const event of report.events){
  expect(event.hostElapsedMs).toBeGreaterThanOrEqual(report.transport.inputReadyMs);
  expect(event.hostElapsedMs%50).toBe(0);
 }
 const saved=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 expect(saved).not.toContain('recitation-beta-trace');
 await trace.locator('#deen-trace-discard').click();
 await expect(trace).toContainText('Diagnostic désactivé');
 await expect(trace.locator('#deen-trace-preview')).toHaveCount(0);
});


test('Noor coach explains a suggested exercise and never starts the microphone',async({page})=>{
 await openPractice(page);
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const coach=panel.locator('#deen-noor-coach');
 await expect(coach).toContainText('Pas encore de résultats comparables');
 await expect(coach).toContainText('je propose de mémoriser le verset 1');
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await coach.getByRole('button',{name:'Préparer cet exercice avec Noor AI'}).click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('1');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('1');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
});


test('Noor coach accepts subjective feedback without changing the engine score',async({page})=>{
 await openPractice(page);
 await page.locator('#tilawa-mode').selectOption('memorization');
 await page.locator('#practice-jump-verse').fill('1');await page.locator('#tilawa-last-verse').fill('1');
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 for(const word of [1,2,3,4])await emit(page,position(1,word));
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 const panel=page.locator('#deen-review-plan');await panel.locator('summary').click();
 const coach=panel.locator('#deen-noor-coach');
 await coach.locator('#deen-self-assessment').selectOption('hard');
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await coach.getByRole('button',{name:'Enregistrer mon ressenti'}).click();
 await expect(coach.locator('#deen-self-assessment')).toHaveValue('hard');
 await expect(coach).toContainText('Tu as indiqué que le verset 1 mérite encore du travail');
 const result=await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions.at(-1));
 expect(result).toMatchObject({score:100,selfAssessment:'hard'});
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
});

test('signal guidance is transient and zero confidence cannot reveal words or create a result',async({page})=>{
 await openPractice(page);await startMemory(page);
 const advice=page.locator('#deen-input-advice');
 await page.evaluate(()=>{for(let i=0;i<110;i++)window.tilawaFixture.level(-75)});
 await expect(advice).toContainText('Signal très faible');
 await page.evaluate(()=>{document.documentElement.lang='de'});
 await expect(advice).toContainText('Sehr leises Signal');
 const zero=position(1,1);zero.observed[0].confidence=0;await emit(page,zero);
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(15);
 await expect(page.locator('.is-tilawa-preview')).toHaveCount(0);
 await page.evaluate(()=>{for(let i=0;i<10;i++)window.tilawaFixture.level(-20)});
 await expect(advice).toBeHidden();
 await page.evaluate(()=>{for(let i=0;i<14;i++)window.tilawaFixture.level(-2)});
 await expect(advice).toContainText('Sehr lautes Signal');
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(advice).toBeHidden();
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBeNull();
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(1);
});

test('exam position callbacks count words without exposing their position during the exam',async({page})=>{
 await openPractice(page);await page.locator('#tilawa-mode').selectOption('exam');
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 const status=page.locator('#tilawa-status'),before=await status.textContent();
 await emit(page,position(1,1));await expect(status).toHaveText(before);
 await expect(page.locator('.is-tilawa-preview')).toHaveCount(0);
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions.at(-1).recognized)).toBe(1);
});

test('Noor guided questions include local practice and sourced tajwid without requesting the microphone',async({page})=>{
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 await page.locator('#noor-coach-open').click();
 const answer=page.locator('#noor-answer'),ask=key=>page.locator('[data-topic="'+key+'"]').click();
 await ask('askPlan');await expect(answer).toContainText('0 / 3');
 await ask('askMethod');await expect(answer).toContainText('Écoute le verset 1');
 await ask('askSound');await expect(answer).toContainText('micro');
 await ask('askTajwid');
 for(const lang of ['fr','tr','en','de','ar']){
  await page.evaluate(lang=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr'},lang);
  await expect(answer.locator('[lang=ar].noor-example')).toHaveText(['ٱلنَّاسِ','عَمَّ']);
  expect(await answer.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 }
 await expect(answer).toContainText('حركتين');
 await answer.locator('button').first().click();
 await expect(page.locator('#quran')).toBeVisible();
 await expect(page.locator('#quran-reference-search input')).toHaveValue('114:1');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});

test('Hafiz week shows the next date after a clean targeted exercise and does not advance it early',async({page})=>{
 await openPractice(page);
 await page.locator('#tilawa-mode').selectOption('memorization');
 await page.locator('#tilawa-last-verse').fill('1');await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 for(const word of [1,2,3,4])await emit(page,position(1,word));
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await page.locator('#deen-review-plan > summary').click();
 const week=page.locator('#noor-hafiz-week');
 await expect(week).toContainText('sourate 112, verset 1');
 await expect(week.locator('[data-day]')).toHaveCount(1);await expect(week.locator('button')).toHaveCount(0);
});

test('opening acquisition aligns the full API prefix, the word highlight and the saved score',async({page})=>{
 const prefix='بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ';
 await openPractice(page,[prefix+verses[0],...verses.slice(1)]);
 await expect(page.locator('#practice-page .practice-prefix')).toHaveText(prefix);
 await expect(page.locator('#practice-page .practice-word').first()).toHaveText('قُلْ');
 expect(await page.evaluate(()=>[1,2,3,4].map(v=>window.deenTilawaWordCount(112,v)))).toEqual([4,2,4,5]);
 await startMemory(page);
 const opening={...position(1,4),v:1,referenceVersion:'ref-v2',timeMs:2040};
 Object.assign(opening.observed[0],{span:{start:ref(1,1),end:ref(1,4)},cost:0,per:0});
 await emit(page,opening);
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(11);
 await expect(page.locator('.is-tilawa-preview')).toHaveText('أَحَدٌ');
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions.at(-1))).toMatchObject({total:15,recognized:4,score:27});
 await page.locator('#tilawa-mode').selectOption('exam');
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,opening);
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(15);
 await expect(page.locator('.is-tilawa-preview')).toHaveCount(0);
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
});


test('Noor typed questions require confirmation, reject unknown topics and never retain the text',async({page})=>{
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 await page.locator('#noor-coach-open').click();
 const input=page.locator('#noor-typed-question'),suggestion=page.locator('#noor-typed-suggestion');
 const answer=page.locator('#noor-answer'),confirm=suggestion.locator('button');
 await expect(page.locator('#deen-review-plan').getByRole('status')).toHaveCount(1);
 await expect(suggestion.locator('[aria-live="polite"]')).toHaveAttribute('aria-atomic','true');
 await input.fill('Comment mémoriser ?');await input.press('Enter');
 await expect(input).toHaveValue('');await expect(suggestion).toContainText('Comment m’entraîner ?');
 await expect(answer).toBeEmpty();await expect(confirm).toBeVisible();await confirm.click();
 await expect(answer).toContainText('Écoute le verset 1');
 for(const [lang,q] of [['en','What is ghunnah?'],['tr','Gunne nedir?'],['de','Was ist Ghunnah?'],['ar','ما هي الغنة؟']]){
  await page.evaluate(lang=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr'},lang);
  await input.fill(q);await input.press('Enter');
  await expect(answer).toBeEmpty();await expect(confirm).toBeVisible();await confirm.click();
  await expect(answer.locator('[lang=ar].noor-example')).toHaveText(['ٱلنَّاسِ','عَمَّ']);
 }
 await page.evaluate(()=>{document.documentElement.lang='fr';document.documentElement.dir='ltr'});
 await input.fill('private-question-token');await input.press('Enter');
 await expect(suggestion).toContainText('Je ne reconnais pas ce sujet');await expect(confirm).toBeHidden();
 await expect(answer).toBeEmpty();await expect(input).toHaveValue('');
 expect(await page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}))).not.toContain('private-question-token');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 await input.fill('Comment mémoriser ?');await page.locator('#deen-review-plan > summary').click();
 await expect(input).toHaveCount(0);
 await page.locator('#deen-review-plan > summary').click();await expect(input).toHaveValue('');
});


test('Noor microphone troubleshooting is local, confirmed and available in all five languages',async({page})=>{
 test.setTimeout(90000);
 await page.setViewportSize({width:320,height:740});await openPractice(page);await page.locator('#noor-coach-open').click();
 const input=page.locator('#noor-typed-question'),suggest=page.locator('#noor-typed-suggestion'),confirm=suggest.locator('button'),answer=page.locator('#noor-answer'),example=page.locator('#noor-mic-example');
 const cases=[
  ['fr','Mon micro ne détecte plus les mots quand je récite le Coran','Mon micro ne capte plus ma récitation du Coran','active-le'],
  ['en','My mic no longer picks up my Quran recitation','My mic cannot hear me when I recite the Quran','record my voice'],
  ['tr','Kur’an okurken mikrofon sesimi almıyor','Kur’an okurken mikrofon beni duymuyor','mikrofonu aç'],
  ['de','Das Mikro erkennt meine Koranrezitation nicht mehr','Das Mikro erfasst meine Koranrezitation nicht','schalte es ein'],
  ['ar','الميكروفون لا يلتقط صوتي أثناء تلاوة القرآن','الميكروفون لا يسمعني أثناء تلاوة القرآن','سجل صوتي']
 ];
 for(const [lang,first,question,command] of cases){
  await page.evaluate(lang=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr'},lang);
  await expect(example).toContainText(first);
  await input.fill(question);await input.press('Enter');await expect(input).toHaveValue('');
  await expect(confirm).toBeVisible();await expect(answer).toBeEmpty();await confirm.click();
  await expect(answer.locator('#noor-mic-steps li')).toHaveCount(3);await expect(answer.locator('#noor-mic-limit')).toBeVisible();await expect(answer.locator('button')).toHaveCount(0);
  await input.fill(question+' '+command);await input.press('Enter');await expect(confirm).toBeHidden();await expect(answer).toBeEmpty();
  await example.click();await expect(confirm).toBeVisible();await expect(answer).toBeEmpty();await confirm.click();
  await expect(answer.locator('#noor-mic-steps li')).toHaveCount(3);
  expect(await page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}))).not.toContain(question);
 }
 expect(await page.evaluate(()=>({requested:window.tilawaFixture.requested,created:window.tilawaFixture.created}))).toEqual({requested:0,created:0});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('Noor typed question survives IME confirmation and duplicate submission without bypassing consent',async({page})=>{
 await openPractice(page);await page.locator('#noor-coach-open').click();
 const input=page.locator('#noor-typed-question'),suggest=page.locator('#noor-typed-suggestion');
 const answer=page.locator('#noor-answer'),confirm=suggest.locator('button');
 const question='ما هي الغنة؟';
 await input.fill(question);
 // Some Android/WebView IMEs report Enter + 229 even with isComposing=false.
 const keyboard=async options=>input.evaluate((el,options)=>{
  const event=new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true,...options});
  el.dispatchEvent(event);return {composing:event.isComposing,code:event.keyCode,prevented:event.defaultPrevented};
 },options);
 expect(await keyboard({keyCode:229})).toEqual({composing:false,code:229,prevented:false});
 await expect(input).toHaveValue(question);await expect(confirm).toBeHidden();await expect(answer).toBeEmpty();
 expect(await keyboard({isComposing:true})).toMatchObject({composing:true,prevented:false});
 await expect(input).toHaveValue(question);
 await input.press('Enter');await expect(input).toHaveValue('');
 await expect(confirm).toBeVisible();await expect(answer).toBeEmpty();
 // Repeated or empty Enter/click must neither clear the proposal nor answer it.
 await keyboard({repeat:true});await input.press('Enter');await page.locator('[data-review-focus="noor-typed-search"]').click();
 await expect(confirm).toBeVisible();await expect(answer).toBeEmpty();
 await confirm.click();await expect(answer.locator('[lang=ar].noor-example')).toHaveText(['ٱلنَّاسِ','عَمَّ']);
 const original=await answer.textContent();await input.press('Enter');await page.locator('[data-review-focus="noor-typed-search"]').click();
 await expect(answer).toHaveText(original);await expect(confirm).toBeHidden();
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}))).not.toContain(question);
});


test('Noor answers progress and difficulty using comparable personal sessions and prepares a precise review',async({page})=>{
 await openPractice(page);await page.locator('#noor-coach-open').click();
 const answer=page.locator('#noor-answer'),panel=page.locator('#deen-review-plan');
 await panel.locator('[data-topic="askProgress"]').click();
 await expect(answer).toContainText('Séances personnelles évaluées dans cette sourate : 0');
 await expect(answer).toContainText('Pas encore de résultats comparables');
 await panel.locator('[data-topic="askDifficulty"]').click();
 await expect(answer).toContainText('Pas encore de séance personnelle évaluée');
 await expect(answer.locator('button')).toHaveCount(0);
 await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
  const now=Date.now()-60000,counts=[4,2,4,5],ref=word=>({surah:112,ayah:1,word});
  for(const [id,offset,words] of [['first',0,[1]],['second',2000,[1,2,3]]]){
   const a=new RecitationAttempt({id,now:now+offset,surah:112,counts,from:1,to:1,mode:'memorization'});
   for(const w of words)a.position({type:'position',state:'locked',expected:ref(w),observed:[{word:ref(w)}]});
   a.checker({type:'checker',id:'flag',errorClass:'wrong_word',state:'confirmed',location:ref(2),timeMs:1});
   saveResult(localStorage,a.finish('stopped',now+offset+100));
  }
 });
 await panel.locator(':scope > summary').click();await expect(answer).toHaveCount(0);
 await panel.locator(':scope > summary').click();
 await panel.locator('[data-topic="askProgress"]').click();
 await expect(answer).toContainText('25 % → 50 %');
 await expect(answer).toContainText('Séances personnelles évaluées dans cette sourate : 2');
 await expect(answer).toContainText('7 derniers jours dans cette sourate : 2 séance(s) évaluée(s)');
 await expect(answer).toContainText('0 réussite(s) sans aide en mémorisation');
 await expect(answer.getByRole('button',{name:'Préparer le même passage',exact:true})).toBeVisible();
 const input=page.locator('#noor-typed-question'),suggest=page.locator('#noor-typed-suggestion');
 await input.fill('Où sont mes erreurs ?');await input.press('Enter');
 await expect(answer).toBeEmpty();await suggest.locator('button').click();
 await expect(answer).toContainText('Verset 1 · même type de signalement dans 2 séance(s)');
 await expect(answer).toContainText('Mot différent');
 await answer.getByRole('button',{name:'Préparer le verset à retravailler'}).click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('1');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('1');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});


test('Noor week separates future Hafiz reviews and global priority opens another surah explicitly',async({page})=>{
 await openPractice(page);await page.locator('#noor-coach-open').click();
 const panel=page.locator('#deen-review-plan'),answer=page.locator('#noor-answer');
 await panel.locator('[data-topic="askWeek"]').click();
 await expect(answer).toContainText('aujourd’hui 0 · six prochains jours 0');await expect(answer.locator('button')).toHaveCount(0);
 await page.evaluate(()=>{
  const now=Date.now()-1000,d=new Date();d.setDate(d.getDate()+1);
  const tomorrow=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  localStorage.setItem('deen-recitation-history-v1',JSON.stringify({version:1,sessions:[],spaced:[
   {surah:112,counts:[4,2,4,5],entries:[[1,1,tomorrow]],last:{startedAt:now-1,endedAt:now,id:'week-local'}},
   {surah:113,counts:[4,4,4,4,4],entries:[[2,1,'2020-01-01']],last:{startedAt:now-1,endedAt:now,id:'week-other'}}
  ]}));
 });
 await panel.locator(':scope > summary').click();await expect(answer).toHaveCount(0);
 await panel.locator(':scope > summary').click();
 const input=page.locator('#noor-typed-question');
 await input.fill('Que dois-je réviser cette semaine ?');await input.press('Enter');
 await page.locator('#noor-typed-suggestion button').click();
 await expect(answer).toContainText('aujourd’hui 1 · six prochains jours 1');
 await expect(answer).toContainText('Première révision due : sourate 113, verset 2');
 await expect(answer).toContainText('sourate 112, verset 1');
 await expect(answer.locator('button')).toHaveCount(1);
 await panel.locator('[data-topic="askGlobal"]').click();
 await expect(answer).toContainText('Priorité toutes sourates : sourate 113');
 await expect(answer).toContainText('Révision due · verset 2');
 await answer.getByRole('button',{name:'Ouvrir cette sourate (113)',exact:true}).click();
 await expect(page.locator('#practice-surah')).toHaveValue('113');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});


test('Noor offers a tentative topic for typos, and only confirmation opens the local answer',async({page})=>{
 await openPractice(page);await page.locator('#noor-coach-open').click();
 const input=page.locator('#noor-typed-question'),suggest=page.locator('#noor-typed-suggestion');
 const answer=page.locator('#noor-answer'),confirm=suggest.locator('button');
 await input.fill('Comment mémorsier ?');await input.press('Enter');
 await expect(suggest).toContainText('Sujet probable : Comment m’entraîner ?');
 await expect(input).toHaveValue('');await expect(answer).toBeEmpty();
 await input.fill('question hors périmètre sur les mathématiques');
 await expect(confirm).toBeHidden();await input.press('Enter');await expect(suggest).toContainText('Je ne reconnais pas ce sujet');
 await expect(answer).toBeEmpty();
 await input.fill('S’il te plaît, comment mémorsier ?');await input.press('Enter');
 await expect(suggest).toContainText('Sujet probable');await confirm.click();
 await expect(answer).toContainText('Écoute le verset 1');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}))).not.toContain('mémorsier');
});



test('Noor progress prepares the same continuation exam without starting the microphone',async({page})=>{
 await openPractice(page);
 await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
  const now=Date.now()-2000,counts=[4,2,4,5],word={surah:112,ayah:2,word:1};
  const a=new RecitationAttempt({id:'retest-continuation',now,surah:112,counts,from:2,to:3,cueAyah:1,mode:'exam'});
  a.position({type:'position',state:'locked',expected:word,observed:[{word}]});
  saveResult(localStorage,a.finish('stopped',now+100));
 });
 await page.locator('#noor-coach-open').click();
 const panel=page.locator('#deen-review-plan'),answer=page.locator('#noor-answer');
 await panel.locator('[data-topic="askProgress"]').click();
 await expect(answer).toContainText('après le verset repère 1, réciter les versets 2–3');
 const before=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await answer.getByRole('button',{name:'Préparer le même passage',exact:true}).click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('exam');
 await expect(page.locator('#deen-exam-prompt')).toHaveValue('continue');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('1');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('3');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(before);
});


test('Noor progress revalidates the last saved exercise before preparation',async({page})=>{
 await openPractice(page);
 async function record(id,ayah,offset,clickStale=false){
  await page.evaluate(async({id,ayah,offset,clickStale})=>{
   const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
   const now=Date.now()-offset,counts=[4,2,4,5],word={surah:112,ayah,word:1};
   const a=new RecitationAttempt({id,now,surah:112,counts,from:ayah,to:ayah,mode:'memorization'});
   a.position({type:'position',state:'locked',expected:word,observed:[{word}]});
   saveResult(localStorage,a.finish('stopped',now+100));
   // Click in the same task as the save to exercise the stale guard before observers refresh.
   if(clickStale)document.querySelector('[data-review-focus="noor-progress-retake"]').click();
  },{id,ayah,offset,clickStale});
 }
 await record('retest-old',1,6000);
 await page.locator('#noor-coach-open').click();
 const panel=page.locator('#deen-review-plan'),answer=page.locator('#noor-answer');
 await panel.locator('[data-topic="askProgress"]').click();
 await expect(answer).toContainText('Refaire les versets 1–1');
 const originalMode=await page.locator('#tilawa-mode').inputValue();
 await record('retest-new',2,1000,true);
 await expect(panel.getByRole('status')).toContainText('Le conseil a changé');
 await expect(answer).toContainText('Refaire les versets 2–2');
 await expect(page.locator('#tilawa-mode')).toHaveValue(originalMode);
 await answer.getByRole('button',{name:'Préparer le même passage',exact:true}).click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});

test('Noor lets the learner choose the second flagged verse without requesting audio',async({page})=>{
 await openPractice(page);
 await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
  const counts=[4,2,4,5],base=Date.now()-10000;
  for(const [i,ayah] of [1,2,1].entries()){
   const now=base+500*i,word={surah:112,ayah,word:1};
   const a=new RecitationAttempt({id:'priority-'+i,now,surah:112,counts,from:ayah,to:ayah,mode:'memorization'});
   a.position({type:'position',state:'locked',expected:word,observed:[{word}]});
   a.checker({type:'checker',id:'flag',errorClass:'wrong_word',state:'confirmed',location:{...word,word:2},timeMs:1});
   saveResult(localStorage,a.finish('stopped',now+100));
  }
 });
 await page.locator('#noor-coach-open').click();
 await page.locator('[data-topic="askDifficulty"]').click();
 const rows=page.locator('#noor-answer [data-noor-verse]');
 await expect(rows).toHaveCount(2);
 await expect(rows.first()).toContainText('mot 2 dans 2 séance(s)');
 await expect(rows.last()).toContainText('mot 2 dans 1 séance(s)');
 const before=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 const preview=page.locator('#noor-context-1');
 const show=rows.first().getByRole('button',{name:'Afficher le mot dans son contexte'});
 await expect(preview).toBeHidden();
 await show.click();
 await expect(preview.locator('mark')).toHaveText('هُوَ');
 await expect(preview.locator('[lang="ar"]')).toHaveText('قُلْ هُوَ اللَّهُ أَحَدٌ');
 await expect(rows.first().locator('[aria-controls="noor-context-1"]')).toHaveAttribute('aria-expanded','true');
 await rows.last().getByRole('button',{name:'Afficher le mot dans son contexte'}).click();
 await expect(preview).toBeHidden();
 await expect(page.locator('#noor-context-2 mark')).toHaveText('الصَّمَدُ');
 await rows.last().getByRole('button',{name:'Préparer le verset 2',exact:true}).click();
 await expect(page.locator('#noor-context-2')).toBeHidden();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(before);
});

test('Noor shows an added-word anchor as a whole verse without marking a Quran word',async({page})=>{
 await openPractice(page);
 await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
  const counts=[4,2,4,5],now=Date.now()-4000,word={surah:112,ayah:2,word:1};
  const a=new RecitationAttempt({id:'extra-2',now,surah:112,counts,from:2,to:2,mode:'memorization'});
  a.position({type:'position',state:'locked',expected:word,observed:[{word}]});
  a.checker({type:'checker',id:'skip',errorClass:'added_word',state:'confirmed',location:word,timeMs:1});
  saveResult(localStorage,a.finish('stopped',now+100));
 });
 await page.locator('#noor-coach-open').click();
 const panel=page.locator('#deen-review-plan'),answer=page.locator('#noor-answer');
 await panel.locator('[data-topic="askDifficulty"]').click();
 const before=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await expect(answer).toContainText('Ajout possible');
 const verse=answer.locator('#noor-context-2');
 const show=answer.getByRole('button',{name:'Afficher le verset entier'});
 await show.click();
 await expect(verse.locator('[lang="ar"]')).toHaveText('اللَّهُ الصَّمَدُ');
 await expect(verse.locator('mark')).toHaveCount(0);
 await answer.getByRole('button',{name:'Masquer le verset'}).click();
 await expect(verse).toBeHidden();await expect(verse).toBeEmpty();await expect(show).toBeVisible();
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(before);
});

test('Noor prepares a continuation exam from a skipped-passage flag and clears word previews when recording starts',async({page})=>{
 await openPractice(page);
 await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
  const counts=[4,2,4,5],now=Date.now()-4000,word={surah:112,ayah:2,word:1};
  const a=new RecitationAttempt({id:'skip-2',now,surah:112,counts,from:2,to:2,mode:'memorization'});
  a.position({type:'position',state:'locked',expected:word,observed:[{word}]});
  a.checker({type:'checker',id:'skip',errorClass:'skipped_passage',state:'confirmed',location:word,timeMs:1});
  saveResult(localStorage,a.finish('stopped',now+100));
 });
 await page.locator('#noor-coach-open').click();
 const panel=page.locator('#deen-review-plan'),answer=page.locator('#noor-answer');
 await panel.locator('[data-topic="askDifficulty"]').click();
 const before=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await answer.getByRole('button',{name:'Préparer l’enchaînement 1 → 2',exact:true}).click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('exam');
 await expect(page.locator('#deen-exam-prompt')).toHaveValue('continue');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('1');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(before);
 await expect(page.locator('#noor-targeted-followup [data-targeted-outcome]')).toHaveAttribute('data-targeted-outcome','waiting');
 await expect(page.locator('#noor-targeted-followup')).toContainText('amorce non évaluée');
 await expect(answer).toContainText('Le suivi ne précise pas');
 await answer.getByRole('button',{name:'Afficher le verset entier'}).click();
 await expect(page.locator('#noor-context-2 [lang="ar"]')).toHaveText('اللَّهُ الصَّمَدُ');
 await expect(page.locator('#noor-context-2 mark')).toHaveCount(0);
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await expect(answer.locator('mark')).toHaveCount(0);
 await expect(page.locator('#noor-context-2')).toHaveCount(0);
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 // Finishing the exercise must not automatically reveal the preview again.
 await expect(answer.locator('mark')).toHaveCount(0);
});

test('Noor updates an unresolved transition after a clean continuation while retaining other flags',async({page})=>{
 await openPractice(page);
 await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
  const counts=[4,2,4,5],base=Date.now()-10000,word={surah:112,ayah:2,word:1};
  for(let i=0;i<2;i++){
   const now=base+i*500;
   const a=new RecitationAttempt({id:'repair-skip-'+i,now,surah:112,counts,from:2,to:2,mode:'memorization'});
   a.position({type:'position',state:'locked',expected:word,observed:[{word}]});
   a.checker({type:'checker',id:'skip',errorClass:'skipped_passage',state:'confirmed',location:word,timeMs:1});
   if(i===0)a.checker({type:'checker',id:'other',errorClass:'wrong_word',state:'confirmed',location:{...word,word:2},timeMs:2});
   saveResult(localStorage,a.finish('stopped',now+100));
  }
 });
 await page.locator('#noor-coach-open').click();
 const panel=page.locator('#deen-review-plan'),answer=page.locator('#noor-answer');
 await panel.locator('[data-topic="askDifficulty"]').click();
 const row=answer.locator('[data-noor-verse="2"]');
 await expect(row.getByRole('button',{name:'Préparer l’enchaînement 1 → 2',exact:true})).toBeVisible();
 await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult,HISTORY_KEY}=await import('/recitation-core.mjs');
  const now=Date.now()-1000,counts=[4,2,4,5];
  const a=new RecitationAttempt({id:'repair-exam',now,surah:112,counts,from:2,to:2,mode:'exam',cueAyah:1});
  for(const w of [1,2]){
   const word={surah:112,ayah:2,word:w};
   a.position({type:'position',state:'locked',expected:word,observed:[{word}]});
  }
  saveResult(localStorage,a.finish('stopped',now+100));
  // Simulate the refresh triggered by changes to history in another view.
  window.dispatchEvent(new StorageEvent('storage',{key:HISTORY_KEY}));
 });
 await expect(row).toContainText('Mot différent');
 await expect(row).toContainText('mot 2 dans 1 séance(s)');
 await expect(row.getByRole('button',{name:'Préparer l’enchaînement 1 → 2',exact:true})).toHaveCount(0);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});

test('learner can dispute a personal flag locally without rewriting the machine score or opening the mic',async({page})=>{
 await openPractice(page);
 await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
  const counts=[4,2,4,5],base=Date.now()-4000;
  const a=new RecitationAttempt({id:'local-dispute',now:base,surah:112,counts,from:1,to:1,mode:'memorization'});
  for(const w of [1,2,3,4]){
   const word={surah:112,ayah:1,word:w};
   a.position({type:'position',state:'locked',expected:word,observed:[{word}]});
  }
  a.checker({type:'checker',id:'disputed-example',errorClass:'wrong_word',state:'confirmed',location:{surah:112,ayah:1,word:2},timeMs:1});
  saveResult(localStorage,a.finish('stopped',base+100));
 });
 const history=page.locator('#deen-study-history');
 await history.locator(':scope > summary').click();
 const entry=history.locator('[data-session-id="local-dispute"]');
 await entry.locator(':scope > summary').click();
 await expect(entry).toContainText('Score indicatif : 75 %');
 await expect(entry).toContainText('Mots suivis : 4/4');
 await entry.getByRole('button',{name:'Je conteste ce signalement'}).click();
 await expect(entry).toContainText('Signalement contesté par l’apprenant');
 await expect(entry).toContainText('Score indicatif : 75 %');
 await expect(entry.getByRole('button',{name:'Annuler ma contestation'})).toBeVisible();
 const value=await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions.find(r=>r.id==='local-dispute'));
 expect(value.errors[0].disputed).toBe(true);
 expect(value.score).toBe(75);
 await entry.getByRole('button',{name:'Annuler ma contestation'}).click();
 await expect(entry.getByRole('button',{name:'Je conteste ce signalement'})).toBeVisible();
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});

test('isolated WAV replay crosses the real browser MediaStream capture path without a microphone',async({page})=>{
 await page.route('**/replay-test-page',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><button>Replay</button>'}));
 await page.goto('/replay-test-page');
 await page.locator('button').evaluate(btn=>btn.addEventListener('click',async()=>{
  try{
   const {runReplayBrowserFixture}=await import('/tests/fixtures/recitation-replay-browser.mjs');
   window.replayResult=await runReplayBrowserFixture();
  }catch(e){window.replayResult={error:e.message}}
 },{once:true}));
 await page.locator('button').click();
 await expect.poll(()=>page.evaluate(()=>window.replayResult??null),{timeout:10000}).not.toBeNull();
 const result=await page.evaluate(()=>window.replayResult);
 expect(result.error).toBeUndefined();
 expect(result.rms).toBeGreaterThan(.1);
 expect(result.released).toBe(true);
 expect(result.microphoneRequests).toBe(0);
 expect(result.drains).toBe(1);
 expect(result.report.audioDurationMs).toBe(600);
 expect(result.report.acousticAccuracyVerified).toBe(false);
});

test('measured WAV replay uses browser delivery clock, deduplicates visible flags and keeps drain latency',async({page})=>{
 await page.route('**/measured-replay-test-page',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><button>Replay</button>'}));
 await page.goto('/measured-replay-test-page');
 await page.locator('button').evaluate(btn=>btn.addEventListener('click',async()=>{
  try{
   const {runReplayBrowserFixture}=await import('/tests/fixtures/recitation-replay-browser.mjs');
   window.measuredReplayResult=await runReplayBrowserFixture(true);
  }catch(e){window.measuredReplayResult={error:e.message}}
 },{once:true}));
 await page.locator('button').click();
 await expect.poll(()=>page.evaluate(()=>window.measuredReplayResult??null),{timeout:10000}).not.toBeNull();
 const result=await page.evaluate(()=>window.measuredReplayResult);
 expect(result.error).toBeUndefined();
 expect(result.rms).toBeGreaterThan(.1);
 expect(result.released).toBe(true);
 expect(result.microphoneRequests).toBe(0);
 const measurement=result.measurement;
 expect(measurement.detected).toHaveLength(2);
 expect(measurement.counts.duplicateConfirmed).toBe(1);
 expect(measurement.sdkAudioMs).toEqual([0,580]);
 expect(measurement.detected[0].timeMs).toBeGreaterThanOrEqual(0);
 expect(measurement.detected[1].timeMs).toBeGreaterThan(600);
 expect(measurement.timing.audioDurationMs).toBe(600);
 expect(measurement.modelClockCalibrated).toBe(false);
 expect(measurement.acousticAccuracyVerified).toBe(false);
});


test('isolated operator page stages hashed synthetic audio, denies network and measures a trusted replay',async({browser})=>{
 const {createHash}=require('node:crypto');
 const {buildOperatorPageResources,installOperatorRoutes,replayInOperatorContext}=await import('../scripts/recitation-operator.mjs');
 const resources=await buildOperatorPageResources();
 // Synthetic checker fixture only; the real CLI cannot substitute this
 // runtime because buildOperatorResources checks the production asset hashes.
 resources.set('/vendor/tilawa/tilawa.mjs',{contentType:'text/javascript',body:
 'import {MODEL_RESOURCES} from "../../recitation-model-prep.mjs";\n'+
 'export async function createTilawa(){\n'+
 ' const pin=MODEL_RESOURCES.find(r=>r.path.endsWith("/model.onnx"));let subscriber,interval,source,emitted=false,selectedWord=2;\n'+
 ' const flag=(id,timeMs)=>({type:"checker",id,errorClass:"wrong_word",location:{surah:112,ayah:1,word:selectedWord},state:"confirmed",timeMs});\n'+
 ' const session={subscribe(fn){subscriber=fn;return ()=>{subscriber=null}},async end(){},dispose(){}};\n'+
 ' return {model:{tier:"lite",sha256:pin.sha256},startMemorization(range,policy){if(policy?.confirm?.ms===1250&&policy.confirm.after==="delay")selectedWord=3;else if(policy?.minConfidence===.75)selectedWord=4;else if(policy!==undefined)throw Error("unknown fixture policy");return session},\n'+
 ' async listen(s,{prepared}){const stream=await prepared.stream,context=prepared.context;source=context.createMediaStreamSource(stream);const analyser=context.createAnalyser();analyser.fftSize=1024;source.connect(analyser);const frames=new Float32Array(1024);\n'+
 ' interval=setInterval(()=>{analyser.getFloatTimeDomainData(frames);if(!emitted&&frames.some(v=>Math.abs(v)>.1)){emitted=true;subscriber?.(flag("first",0));}},15);\n'+
 ' return {async stop(){clearInterval(interval);source.disconnect();subscriber?.(flag("drain",580));await s.end()}}},async dispose(){clearInterval(interval)}};\n'+
 '}'});
 const context=await browser.newContext({serviceWorkers:'block',permissions:[],acceptDownloads:false});
 try{
  await installOperatorRoutes(context,resources);
  await context.addInitScript(()=>{navigator.mediaDevices.getUserMedia=()=>{throw Error('real microphone forbidden')}});
  const data=Buffer.alloc(44+9600*2);
  data.write('RIFF',0);data.writeUInt32LE(data.length-8,4);data.write('WAVEfmt ',8);
  data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);
  data.writeUInt32LE(16000,24);data.writeUInt32LE(32000,28);data.writeUInt16LE(2,32);data.writeUInt16LE(16,34);
  data.write('data',36);data.writeUInt32LE(9600*2,40);
  for(let i=0;i<9600;i++)data.writeInt16LE(Math.round(16000*Math.sin(i*Math.PI*2*440/16000)),44+i*2);
  const input={audioSha256:createHash('sha256').update(data).digest('hex'),durationMs:600,passage:{surah:112,from:1,to:1,counts:[4]}};
  const result=await replayInOperatorContext(context,input,data);
  expect(result.audioDurationMs).toBe(600);expect(result.profileId).toBe('baseline');expect(result.detected[0].word).toBe(2);
  expect(result.detected).toHaveLength(2);expect(result.detected[1].timeMs).toBeGreaterThan(600);
  for(const [profileId,word] of [['faster',3],['conservative',4]]){
   const alternative=await replayInOperatorContext(context,input,data,{profileId});
   expect(alternative.profileId).toBe(profileId);expect(alternative.detected[0].word).toBe(word);
  }
  expect(context.pages()).toHaveLength(0);
  const check=await context.newPage();
  await check.goto('https://noor-replay.invalid/');
  expect(await check.evaluate(async()=>{try{await fetch('https://outside.invalid/');return false}catch{return true}})).toBe(true);
  expect(await check.evaluate(async()=>{try{await fetch('/recordings/R0001.wav');return false}catch{return true}})).toBe(true);
  // A second page can stage an invalid file but may never enable playback.
  await check.waitForFunction(()=>window.noorOperator?.status()==='ready');
  await check.evaluate(meta=>window.noorOperator.begin(meta),{...input,byteLength:data.length,audioSha256:'0'.repeat(64)});
  await check.evaluate(chunk=>window.noorOperator.append(chunk),data.toString('base64'));
  expect(await check.evaluate(()=>window.noorOperator.seal())).toBe(false);
  await expect(check.locator('button')).toBeDisabled();
  expect(await check.evaluate(()=>window.noorOperator.status())).toBe('failed');
 }finally{await context.close()}
});


test('isolated operator runs three synthetic Web Audio frame-clock probes before private replay',async({browser})=>{
 const {buildOperatorPageResources,installOperatorRoutes,calibrateOperatorContext}=await import('../scripts/recitation-operator.mjs');
 const context=await browser.newContext({serviceWorkers:'block',permissions:[],acceptDownloads:false});
 try{
  await installOperatorRoutes(context,await buildOperatorPageResources());
  await context.addInitScript(()=>{navigator.mediaDevices.getUserMedia=()=>{throw Error('real microphone forbidden')}});
  const result=await calibrateOperatorContext(context);
  expect(result.transportProbePassed).toBe(true);
  expect(result.passedTrials).toBe(3);
  expect(result.failedTrials+result.missingTrials).toBe(0);
  expect(result.summary.maxAbsoluteRenderOffsetMs).toBeLessThanOrEqual(160);
  expect(result.summary.maxRenderSpreadMs).toBeLessThanOrEqual(80);
  expect(result.sampleOnsetCalibrated).toBe(false);
  expect(result.modelClockCalibrated).toBe(false);
  expect(context.pages()).toHaveLength(0);
 }finally{await context.close()}
});


test('slow initial acquisition gives neutral localized guidance without a hint in practice or exams',async({page})=>{
 await openPractice(page);await startMemory(page);
 const banner=page.locator('#deen-tracking-recovery');
 const hidden=await page.locator('.tilawa-memory-hidden').count();
 await emit(page,{...position(1,1,'acquiring'),timeMs:1000});
 await emit(page,{...position(1,1,'lost'),timeMs:4999});
 await expect(banner).toBeHidden();
 await emit(page,{...position(1,1,'ambiguous'),timeMs:5000});
 await expect(banner).toBeVisible();
 await expect(banner).toContainText('Ce message ne signale pas une faute.');
 await expect(banner.getByRole('button')).toBeHidden();
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(hidden);
 await emit(page,{...position(1,1),timeMs:5200});
 await expect(banner).toBeHidden();
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await page.locator('#tilawa-mode').selectOption('exam');
 await page.locator('#practice-jump-verse').fill('1');await page.locator('#tilawa-last-verse').fill('2');
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,{...position(1,1,'acquiring'),timeMs:1000});
 await emit(page,{...position(1,1,'lost'),timeMs:5000});
 await expect(banner).toBeVisible();
 await expect(banner.getByRole('button')).toBeHidden();
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(6);
 await page.locator('#tilawa-stop').click();await expect(banner).toBeHidden();
});


test('read-only offline resource verification identifies incomplete cache without microphone or download',async({page})=>{
 await openPractice(page);
 await page.evaluate(async()=>{
  await caches.delete('noor-tilawa-v251-models');await caches.delete('deen-tilawa-runtime-v251');
  const cache=await caches.open('noor-tilawa-v251-models');
  await cache.put('https://tilawa.models/tilawa-v3-lite-c16-l256-int8@1/model.onnx',new Response(new Uint8Array(3)));
 });
 const requested=[];
 page.on('request',req=>{if(/tilawa\.dev|\/vendor\/tilawa\//.test(req.url()))requested.push(req.url());});
 await page.locator('#tilawa-check-cache').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(page.locator('#tilawa-status')).toContainText('0/6 ressources vocales valides');
 await expect(page.locator('#tilawa-status')).toContainText('manquantes : 5, invalides : 1');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(requested).toEqual([]);
 const state=await page.evaluate(async()=>{
  const keys=await caches.keys(),cache=await caches.open('noor-tilawa-v251-models');
  const response=await cache.match('https://tilawa.models/tilawa-v3-lite-c16-l256-int8@1/model.onnx');
  return {runtime:keys.includes('deen-tilawa-runtime-v251'),bytes:(await response.arrayBuffer()).byteLength};
 });
 expect(state).toEqual({runtime:false,bytes:3});
});

test('v5 pronunciation notes remain provisional advice and clear when withdrawn',async({page})=>{
 await openPractice(page);await startMemory(page);
 const banner=page.locator('#deen-pronunciation-notes');
 const event={...issue('v5-note','missing_shadda'),v:1,timeMs:200};
 await emit(page,{...event,state:'suspected'});await expect(banner).toBeHidden();
 await emit(page,event);await expect(banner).toContainText('Shadda à vérifier');
 await emit(page,{...event,state:'uncertain',timeMs:300});await expect(banner).toBeHidden();
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
});

test('V311: V3 opening becomes cumulatively tracked in practice; a model withdrawal untracks it',async({page})=>{
 await openPractice(page);await startMemory(page);
 const opening={...position(1,4),v:1,referenceVersion:'ref-v3',timeMs:2040};
 Object.assign(opening.observed[0],{span:{start:ref(1,1),end:ref(1,4)},confidence:.65,cost:.08,per:.1});
 await emit(page,{...opening,spanHold:true,timeMs:1000});
 await expect(page.locator('.is-tilawa-tracked')).toHaveCount(0);
 await emit(page,opening);
 await expect(page.locator('.is-tilawa-tracked')).toHaveCount(4);
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(11);
 await expect(page.locator('.is-tilawa-preview')).toHaveCount(1);
 const later={...position(2,1),v:1,referenceVersion:'ref-v3',timeMs:3000,withdrawn:[ref(1,1),ref(1,2)]};
 await emit(page,later);
 await expect(page.locator('.is-tilawa-tracked')).toHaveCount(3);
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(12);
 await expect(page.locator('#practice-page .practice-word').first()).not.toHaveClass(/is-tilawa-tracked/);
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(page.locator('.is-tilawa-tracked')).toHaveCount(0);
});
test('V311: guided reading tracks the explicitly observed start across the immediate verse boundary',async({page})=>{
 await openPractice(page);
 await page.locator('#tilawa-mode').selectOption('reading');
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 const opening={...position(2,1),v:1,referenceVersion:'ref-v3',timeMs:2040};
 Object.assign(opening.observed[0],{span:{start:ref(1,1),end:ref(2,1)},confidence:.65,cost:.08,per:.1});
 await emit(page,opening);
 await expect(page.locator('.is-tilawa-tracked')).toHaveCount(5);
 await emit(page,position(3,3));
 await expect(page.locator('.is-tilawa-tracked')).toHaveCount(6);
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(0);
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
});
test('V311: approximate initial V3 alignment does not reveal or silently score opening words in exams',async({page})=>{
 await openPractice(page);
 await page.locator('#tilawa-mode').selectOption('exam');
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 const opening={...position(1,4),v:1,referenceVersion:'ref-v3',timeMs:2040};
 Object.assign(opening.observed[0],{span:{start:ref(1,1),end:ref(1,4)},confidence:.65,cost:.08,per:.1});
 await emit(page,opening);
 await expect(page.locator('.is-tilawa-tracked')).toHaveCount(0);
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(15);
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).sessions.at(-1))).toMatchObject({total:15,recognized:1});
});


test('V312: first locked words during actual SDK startup reveal only after the microphone is ready',async({page})=>{
 await openPractice(page);
 await page.evaluate(()=>{window.tilawaFixture.delayPermission=true;window.tilawaFixture.delayListen=true;});
 await page.locator('#tilawa-mode').selectOption('memorization');await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>!!window.tilawaFixture.grant)).toBe(true);
 await emit(page,position(2,2)); // Nothing is scored before permission.
 await page.evaluate(()=>window.tilawaFixture.grant());
 await expect.poll(()=>page.evaluate(()=>!!window.tilawaFixture.releaseListen)).toBe(true);
 const opening={...position(1,4),v:1,referenceVersion:'ref-v3',timeMs:2040};
 Object.assign(opening.observed[0],{span:{start:ref(1,1),end:ref(1,4)},confidence:.65,cost:.08,per:.1});
 await emit(page,opening);
 await expect(page.locator('.is-tilawa-tracked')).toHaveCount(0);
 await page.evaluate(()=>window.tilawaFixture.releaseListen());
 await expect(page.locator('.is-tilawa-tracked')).toHaveCount(4);
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(11);
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 expect((await historyOf(page)).at(-1)).toMatchObject({recognized:4});
});
test('V312: rejected microphone setup cannot score queued startup events',async({page})=>{
 await openPractice(page);await page.evaluate(()=>{window.tilawaFixture.delayListen=true;window.tilawaFixture.failListen=true;});
 await page.locator('#tilawa-mode').selectOption('memorization');await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>!!window.tilawaFixture.releaseListen)).toBe(true);
 await emit(page,position(1,1));await expect(page.locator('.is-tilawa-tracked')).toHaveCount(0);
 await page.evaluate(()=>window.tilawaFixture.releaseListen());
 await expect(page.locator('#tilawa-try')).toBeEnabled();await expect(page.locator('.is-tilawa-tracked')).toHaveCount(0);
 expect(await historyOf(page)).toEqual([]);
});


test('V313: native Android retries a transient startup mic failure, then accepts real-shaped SDK callbacks',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,'userAgent',{value:navigator.userAgent+' DeenOneAndroid/1',configurable:true}));
 await openPractice(page);await page.evaluate(()=>{window.tilawaFixture.busyOnce=true;});
 await startMemory(page);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(2);
 await emit(page,position(1,1));await expect(page.locator('.is-tilawa-tracked')).toHaveCount(1);
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 expect(await page.evaluate(()=>window.tilawaFixture.released)).toBe(1);
});
test('V313: a genuinely occupied Android microphone stops after two attempts and reports the failure',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,'userAgent',{value:navigator.userAgent+' DeenOneAndroid/1',configurable:true}));
 await openPractice(page);await page.evaluate(()=>{window.tilawaFixture.busyAlways=true;});
 await page.locator('#tilawa-try').click();
 await expect(page.locator('#tilawa-status')).toContainText('micro est occupé');
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(2);
 expect(await historyOf(page)).toEqual([]);
});


test('V314 Android direct PCM input reaches the Quran session; browser permissions are not requested',async({page})=>{
 await openPractice(page);
 await page.evaluate(()=>{
  let stopped=false,frames=0;
  window.DeenOneNativeMic={onmessage:null,postMessage(raw){
   const q=JSON.parse(raw);const state=window.tilawaFixture;
   let result={id:q.id,session:q.session,ok:true};
   if(q.type==='start'){stopped=false;frames=0;result.rate=16000;}
   if(q.type==='read'){result.pcm=!stopped&&frames++===0?'AACAAA==':'';result.done=stopped;}
   if(q.type==='stop'||q.type==='cancel'){stopped=true;state.nativeStopped=true;}
   queueMicrotask(()=>this.onmessage?.({data:JSON.stringify(result)}));
  }};
  window.tilawaFixture.nativeEvent={type:'position',state:'locked',expected:{surah:112,ayah:1,word:1},observed:[{word:{surah:112,ayah:1,word:1},confidence:1}]};
 });
 await page.locator('#tilawa-mode').selectOption('memorization');
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.nativeFrames)).toBe(1);
 await expect(page.locator('.tilawa-memory-hidden')).toHaveCount(14);
 expect(await page.evaluate(()=>({requested:window.tilawaFixture.requested,rate:window.tilawaFixture.nativeRate}))).toEqual({requested:0,rate:16000});
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 expect(await page.evaluate(()=>window.tilawaFixture.nativeStopped)).toBe(true);
});

// Same public contract, plus the session states that the pinned SDK reports.
const statefulTilawa=tilawa.replace('async end() {',"state:'active',async end() { this.state='ended';");
const engineCounts=page=>page.evaluate(()=>{const {created,disposed,requested,released,listening}=window.tilawaFixture;return {created,disposed,requested,released,listening};});
test('a second attempt reuses the idle engine with a new microphone, and leaving the page frees it',async({page})=>{
  expect(statefulTilawa).not.toBe(tilawa);
  await openPractice(page,verses,statefulTilawa);
  await startMemory(page);
  await emit(page,position(1,1));
  await page.locator('#tilawa-stop').click();
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  expect(await engineCounts(page)).toEqual({created:1,disposed:0,requested:1,released:1,listening:false});
  await startMemory(page);
  await emit(page,position(1,1));await emit(page,position(1,2));
  await page.locator('#tilawa-stop').click();
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  expect(await engineCounts(page)).toEqual({created:1,disposed:0,requested:2,released:2,listening:false});
  // Results stay independent: nothing from the first attempt is replayed.
  expect((await historyOf(page)).map(r=>r.recognized)).toEqual([1,2]);
  await page.evaluate(()=>window.show('home',true));
  await expect.poll(()=>engineCounts(page)).toEqual({created:1,disposed:1,requested:2,released:2,listening:false});
});
test('interrupting by leaving, hiding the document or checking resources never leaves an engine behind',async({page})=>{
  await openPractice(page,verses,statefulTilawa);
  await startMemory(page);
  await page.evaluate(()=>window.show('home',true));
  await expect.poll(async()=>(await engineCounts(page)).disposed).toBe(1);
  await page.evaluate(()=>window.show('self-training',true));await openAllTools(page);
  for(const [created,leave] of [
    [2,()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;}],
    [3,()=>document.getElementById('tilawa-check-cache').click()]
  ]){
    await startMemory(page);
    await page.locator('#tilawa-stop').click();
    await expect(page.locator('#tilawa-try')).toBeEnabled();
    expect(await engineCounts(page)).toMatchObject({created,disposed:created-1});
    await page.evaluate(leave);
    await expect.poll(async()=>(await engineCounts(page)).disposed).toBe(created);
    await expect(page.locator('#tilawa-try')).toBeEnabled();
  }
  expect(await engineCounts(page)).toMatchObject({requested:3,released:3,listening:false});
});

test('pagehide and a quick foreground return cannot retain an engine from a closing attempt',async({page})=>{
  const delayedStop=statefulTilawa.replace('async stop() {', 'async stop() { if(state.delayStop) await new Promise(resolve=>{state.releaseStop=resolve;});');
  expect(delayedStop).not.toBe(statefulTilawa);
  await openPractice(page,verses,delayedStop);
  for(const [index,interrupt] of ['pagehide','visibilitychange'].entries()){
    await startMemory(page);
    await page.evaluate(()=>{window.tilawaFixture.delayStop=true;document.getElementById('tilawa-stop').click();});
    await expect.poll(()=>page.evaluate(()=>typeof window.tilawaFixture.releaseStop)).toBe('function');
    await page.evaluate(event=>{
      if(event==='pagehide')window.dispatchEvent(new Event('pagehide'));
      else {
        Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});
        document.dispatchEvent(new Event('visibilitychange'));
        delete document.hidden;
      }
      window.tilawaFixture.releaseStop();
      window.tilawaFixture.releaseStop=null;
      window.tilawaFixture.delayStop=false;
    },interrupt);
    await expect(page.locator('#tilawa-try')).toBeEnabled();
    expect(await engineCounts(page)).toEqual({created:index+1,disposed:index+1,requested:index+1,released:index+1,listening:false});
  }
});


test('idle engine disposal timeout blocks a second model and allows a manual retry after actual release',async({page})=>{
  const delayedDispose=statefulTilawa.replace('async dispose() { state.disposed++; }','async dispose() { if(state.delayDispose) await new Promise(resolve=>{state.releaseDispose=resolve;}); state.disposed++; }');
  expect(delayedDispose).not.toBe(statefulTilawa);
  await openPractice(page,verses,delayedDispose);
  await startMemory(page);
  await emit(page,position(1,1));
  await page.evaluate(()=>{window.tilawaFixture.delayDispose=true;});
  await page.locator('#tilawa-stop').click();
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  await page.evaluate(()=>window.show('home',true));
  await expect.poll(()=>page.evaluate(()=>typeof window.tilawaFixture.releaseDispose)).toBe('function');
  await page.evaluate(()=>window.show('self-training',true));await openAllTools(page);
  await page.locator('#tilawa-try').click();
  await expect(page.locator('#tilawa-status')).toContainText('Le moteur vocal précédent n’est pas encore libéré');
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  expect(await engineCounts(page)).toEqual({created:1,disposed:0,requested:1,released:1,listening:false});
  expect((await historyOf(page)).map(r=>r.recognized)).toEqual([1]);
  await page.evaluate(()=>{window.tilawaFixture.delayDispose=false;window.tilawaFixture.releaseDispose();});
  await expect.poll(async()=>(await engineCounts(page)).disposed).toBe(1);
  await startMemory(page);
  await emit(page,position(1,2));
  await page.locator('#tilawa-stop').click();
  await expect(page.locator('#tilawa-try')).toBeEnabled();
  expect(await engineCounts(page)).toEqual({created:2,disposed:1,requested:2,released:2,listening:false});
  await page.evaluate(()=>window.show('home',true));
  await expect.poll(async()=>(await engineCounts(page)).disposed).toBe(2);
});

// R2: hostile timing. Every surah response is late, starts and interruptions
// overlap them, and no attempt may leave a microphone, engine or listener.
test('rapid surah changes and interruptions keep one microphone and leave no resources behind',async({page})=>{
  test.setTimeout(60000);
  await openPractice(page,verses,statefulTilawa);
  await page.route(/api\.alquran\.cloud\/v1\/surah\/\d+\/ar\.alafasy$/,async route=>{
    const surah=Number(new URL(route.request().url()).pathname.split('/')[3]);
    await new Promise(r=>setTimeout(r,surah===112?90:20)); // the older request may finish last
    await route.fulfill({json:{code:200,data:{ayahs:verses.map((text,i)=>({text,page:604,numberInSurah:i+1}))}}}).catch(()=>{});
  });
  const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable');
  const listeners=async()=>{await cdp.send('HeapProfiler.collectGarbage');return (await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='JSEventListeners').value;};
  const run=rounds=>page.evaluate(async rounds=>{
    const wait=ms=>new Promise(r=>setTimeout(r,ms)),$=id=>document.getElementById(id),state=window.tilawaFixture;
    let live=0;const pick=n=>{const s=$('practice-surah');if(s.disabled)return;s.value=String(n);s.dispatchEvent(new Event('change',{bubbles:true}));};
    for(let i=0;i<rounds;i++){
      for(const n of [112,113,114,113])pick(n);
      if(i%3)await wait(i%3===1?120:30);
      $('tilawa-try').click();pick(114);await wait([0,5,60][i%3]);
      live=Math.max(live,state.requested-state.released);
      if(i%4===0)$('tilawa-stop').click();
      else if(i%4===1){window.show('home');await wait(0);window.show('self-training');}
      else if(i%4===2)window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
      else {$('tilawa-stop').click();window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));}
      for(let k=0;k<200&&$('tilawa-try').disabled;k++)await wait(10);
      if($('tilawa-try').disabled)throw Error('stuck at '+i);
    }
    window.show('home');await wait(50);window.show('self-training');
    return {live,created:state.created,disposed:state.disposed,requested:state.requested,released:state.released,listening:state.listening,selector:$('practice-surah').disabled};
  },rounds);
  await run(12);const before=await listeners();
  const result=await run(24);
  expect(result.live).toBeLessThanOrEqual(1);expect(result.requested).toBeGreaterThan(5);
  expect(result.released).toBe(result.requested);expect(result.disposed).toBe(result.created);
  expect(result).toMatchObject({listening:false,selector:false});
  expect(await listeners()-before).toBeLessThan(24);
  // A last choice always wins, whatever the order of the late responses.
  for(const n of ['112','114'])await page.locator('#practice-surah').selectOption(n);
  await page.waitForTimeout(150);
  expect(await page.evaluate(()=>[window.deenTilawaWordCount(114,1),window.deenTilawaWordCount(112,1)])).toEqual([4,0]);
});

test('Hafiz and Noor show unavailable review data instead of a misleading zero',async({page})=>{
 await openPractice(page);
 await page.evaluate(()=>localStorage.setItem('deen-recitation-history-v1','{invalid'));
 await page.locator('#noor-coach-open').click();
 const panel=page.locator('#deen-review-plan'),answer=page.locator('#noor-answer');
 const week=page.locator('#noor-hafiz-week'),spaced=page.locator('#deen-spaced-review');
 const message='Les données de révision sont indisponibles sur cet appareil.';
 await expect(week).toContainText(message);await expect(week.locator('[data-day]')).toHaveCount(0);
 await expect(spaced).toContainText(message);await expect(spaced).not.toContainText('0 à réviser');
 await expect(spaced.locator('button')).toHaveCount(0);
 await panel.locator('[data-topic="askWeek"]').click();
 await expect(answer).toContainText(message);await expect(answer.locator('button')).toHaveCount(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe('{invalid');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 await page.evaluate(()=>localStorage.setItem('deen-recitation-history-v1',JSON.stringify({version:1,sessions:[]})));
 await panel.locator(':scope > summary').click();await expect(answer).toHaveCount(0);
 await panel.locator(':scope > summary').click();
 await panel.locator('[data-topic="askWeek"]').click();
 await expect(answer).toContainText('aujourd’hui 0 · six prochains jours 0');
 await expect(spaced).toContainText('0 à réviser maintenant');
});

test('Noor disables stale recommendations and reminders when a plan checkpoint becomes unreadable',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await openPractice(page);await page.locator('#noor-coach-open').click();
 const panel=page.locator('#deen-review-plan'),answer=page.locator('#noor-answer');
 const daily=page.locator('#deen-daily-training'),global=page.locator('#deen-global-training');
 const banner=page.locator('#deen-training-reminder-banner');
 await page.locator('#deen-reminder-time').fill('00:00');await page.locator('#deen-reminder-enable').check();
 await expect(banner).toBeVisible();
 await panel.locator('[data-topic="askGlobal"]').click();
 const priority=answer.locator('[data-review-focus="noor-global-prepare"]');await expect(priority).toBeVisible();
 const unreadable=JSON.stringify({version:1,sessions:[],transitions:[{bad:true}]});
 // Simulate a storage change between rendering and activating a priority.
 await page.evaluate(raw=>{
  localStorage.setItem('deen-recitation-history-v1',raw);
  document.querySelector('[data-review-focus="noor-global-prepare"]').click();
 },unreadable);
 const message='Le programme personnalisé est indisponible';
 await expect(daily).toContainText(message);await expect(daily.locator('button')).toHaveCount(0);
 await expect(global).toContainText(message);await expect(global.locator('[data-review-focus^="global-training-"]')).toHaveCount(0);
 await expect(answer).toContainText(message);await expect(answer.locator('button')).toHaveCount(0);
 await expect(banner).toBeHidden();
 for(const topic of ['askPlan','askProgress','askDifficulty']){
  await panel.locator('[data-topic="'+topic+'"]').click();
  await expect(answer).toContainText(message);await expect(answer.locator('button')).toHaveCount(0);
 }
 await panel.locator('[data-topic="askSound"]').click();
 await expect(answer.locator('#noor-mic-steps')).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(unreadable);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 await page.evaluate(()=>localStorage.setItem('deen-recitation-history-v1',JSON.stringify({version:1,sessions:[]})));
 await panel.locator(':scope > summary').click();await expect(answer).toHaveCount(0);
 await panel.locator(':scope > summary').click();
 await panel.locator('[data-topic="askPlan"]').click();
 await expect(answer).toContainText('0 / 3');await expect(daily.locator('button').first()).toBeVisible();
 await expect(banner).toBeVisible();
 expect(errors).toEqual([]);
});

test('Hafiz time choice limits daily exercises without changing the daily goal or opening the microphone',async({page})=>{
 await page.setViewportSize({width:320,height:740});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await openPractice(page);const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const daily=panel.locator('#deen-daily-training'),duration=daily.locator('#deen-hafiz-duration');
 const tasks=daily.locator('[data-review-focus^="training-"]');
 const summary=daily.locator('#deen-hafiz-duration-summary');
 const before=await page.evaluate(()=>({
  goal:localStorage.getItem('deen-recitation-daily-verse-goal-v1'),
  history:localStorage.getItem('deen-recitation-history-v1'),
  requested:window.tilawaFixture.requested
 }));
 await expect(duration).toHaveValue('10');
 for(const [minutes,count,estimated] of [[5,1,4],[10,2,8],[15,3,12],[30,3,12]]){
  await duration.selectOption(String(minutes));await expect(tasks).toHaveCount(count);
  await expect(summary).toHaveText('Estimation : '+estimated+' / '+minutes+' min');
  await expect(daily).toContainText('0 / 3');
 }
 await duration.selectOption('5');
 await expect(daily).toContainText('2 exercice(s) restent');
 await expect(tasks).toHaveCount(1);
 await tasks.first().click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('1');
 const after=await page.evaluate(()=>({
  goal:localStorage.getItem('deen-recitation-daily-verse-goal-v1'),
  history:localStorage.getItem('deen-recitation-history-v1'),
  requested:window.tilawaFixture.requested
 }));
 expect(after).toEqual(before);
 // A saved goal update before a click invalidates the stale exercise.
 await duration.selectOption('15');await expect(tasks).toHaveCount(3);
 await page.evaluate(()=>{
  localStorage.setItem('deen-recitation-daily-verse-goal-v1','1');
  document.querySelector('[data-review-focus="training-learn-3"]').click();
 });
 await expect(tasks).toHaveCount(1);
 await expect(daily).toContainText('0 / 1');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('1');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before.requested);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 expect(errors).toEqual([]);
});

test('Hafiz shows seven-day review-first planning and Noor updates the margin when the daily goal changes',async({page})=>{
 await page.setViewportSize({width:320,height:740});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await openPractice(page);
 const stored=await page.evaluate(()=>{
  const now=Date.now()-1000,date=offset=>{
   const d=new Date();d.setDate(d.getDate()+offset);
   return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  const last={id:'week-browser',startedAt:now-1,endedAt:now};
  const a={surah:112,counts:[4,2,4,5]},b={surah:113,counts:[4,4,4,4,4]};
  const raw=JSON.stringify({version:1,sessions:[],spaced:[
   {...a,entries:[[1,1,date(-1)],[2,1,date(1)]],last},
   {...b,entries:[[1,1,date(1)],[2,1,date(1)],[3,1,date(1)]],last}
  ],hafiz:[
   {...a,learned:[1,2],passed:[],chapterPassed:false,last},
   {...b,learned:[1,2,3],passed:[],chapterPassed:false,last}
  ]});
  localStorage.setItem('deen-recitation-history-v1',raw);
  localStorage.setItem('deen-recitation-daily-verse-goal-v1','3');
  return {raw,today:date(0),tomorrow:date(1),next:date(2),requested:window.tilawaFixture.requested};
 });
 await page.locator('#noor-coach-open').click();
 const panel=page.locator('#deen-review-plan'),week=panel.locator('#noor-hafiz-week'),answer=panel.locator('#noor-answer');
 const row=day=>week.locator('[data-program-day="'+day+'"]');
 await expect(week.locator('[data-program-day]')).toHaveCount(7);
 await expect(row(stored.today)).toContainText('1 révision(s) connue(s)');
 await expect(row(stored.today)).toContainText('Jusqu’à 2 nouveau(x) verset(s)');
 await expect(row(stored.today).locator('button')).toHaveCount(1);
 await expect(row(stored.tomorrow)).toContainText('4 révision(s) connue(s)');
 await expect(row(stored.tomorrow)).toContainText('Aucun nouveau verset prévu');
 await expect(row(stored.tomorrow).locator('button')).toHaveCount(0);
 await expect(row(stored.next)).toContainText('Jusqu’à 3 nouveau(x) verset(s)');
 await panel.locator('[data-topic="askWeek"]').click();
 await expect(answer).toContainText('aujourd’hui 1 · six prochains jours 4');
 await expect(answer).toContainText('Aujourd’hui, jusqu’à 2 nouveau(x) verset(s)');
 await panel.locator('#deen-daily-verse-target').selectOption('1');
 await expect(answer).toContainText('Aujourd’hui, aucun nouveau verset prévu');
 await expect(row(stored.today)).toContainText('Aucun nouveau verset prévu');
 await expect(row(stored.tomorrow)).toContainText('4 révision(s) connue(s)');
 await expect(row(stored.next)).toContainText('Jusqu’à 1 nouveau(x) verset(s)');
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(stored.raw);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(stored.requested);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 // A previously visible due-review action must revalidate the local record.
 await page.evaluate(()=>{
  localStorage.setItem('deen-recitation-history-v1','{invalid');
  document.querySelector('[data-review-focus="hafiz-week-next"]').click();
 });
 await expect(week).toContainText('Les données de révision sont indisponibles');
 await expect(week.locator('[data-program-day]')).toHaveCount(0);
 await expect(answer).toContainText('Les données de révision sont indisponibles');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(stored.requested);
 expect(errors).toEqual([]);
});

test('Hafiz and Noor distinguish partial attempts from observed success without changing the daily goal',async({page})=>{
 await openPractice(page);
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const daily=panel.locator('#deen-daily-training'),activity=daily.locator('[data-practice-activity]');
 const before=await page.evaluate(()=>window.tilawaFixture.requested);
 await daily.getByRole('button',{name:'Préparer le verset 1',exact:true}).click();
 await expect(activity).toContainText('0 tentative(s) enregistrée(s)');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(before);
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,position(1,1));
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(activity).toContainText('1 tentative(s) enregistrée(s) · 0 passage(s) couvert(s)');
 await expect(activity).toContainText('1 suivi(s) partiel(s)');
 await expect(daily).toContainText('Dernière tentative aujourd’hui : suivi partiel.');
 await expect(daily).toContainText('0 / 3');
 await daily.getByRole('button',{name:'Préparer le verset 1',exact:true}).click();
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 for(const word of [1,2,3,4])await emit(page,position(1,word));
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(activity).toContainText('2 tentative(s) enregistrée(s) · 1 passage(s) couvert(s), dont 1 réussite(s) sans aide observée(s).');
 await expect(daily).toContainText('1 / 3');
 await panel.locator('[data-topic="askPlan"]').click();
 const answer=panel.locator('#noor-answer');
 await expect(answer.locator('[data-practice-activity]')).toHaveText(await activity.innerText(),{useInnerText:true});
 await expect(answer).toContainText('1 / 3');
});

test('Hafiz and Noor show the same conservative weekly pace from completed days without changing the saved goal',async({page})=>{
 await page.setViewportSize({width:320,height:740});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await openPractice(page);
 await page.evaluate(async()=>{
  const {RecitationAttempt,HISTORY_KEY,DAILY_VERSE_GOAL_KEY}=await import('/recitation-core.mjs');
  const counts=[4,2,4,5],sessions=[];
  for(const offset of [-7,-5,-3,-1]){
   const date=new Date();date.setDate(date.getDate()+offset);date.setHours(12,0,0,0);
   const end=date.getTime();
   const a=new RecitationAttempt({id:'adaptive-week'+offset,now:end-1000,surah:112,counts,from:1,to:1,mode:'memorization'});
   for(let word=1;word<=4;word++){
    const ref={surah:112,ayah:1,word};
    a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
   }
   sessions.push(a.finish(offset===-1?'interrupted':'stopped',end));
  }
  localStorage.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions}));
  localStorage.setItem(DAILY_VERSE_GOAL_KEY,'3');
 });
 await page.locator('#noor-coach-open').click();
 const panel=page.locator('#deen-review-plan'),week=panel.locator('#noor-hafiz-week'),answer=panel.locator('#noor-answer');
 const recent=week.locator('[data-week-practice]');
 await expect(recent).toContainText('4 tentative(s) sur 4 jour(s) de pratique');
 await expect(recent).toContainText('3 verset(s) réussi(s) sans aide');
 await expect(recent).toContainText('1 interrompue(s)');
 await expect(recent).toContainText('1 verset(s)/jour au maximum');
 await expect(recent).toContainText('Ton objectif reste inchangé');
 await expect(week).toContainText('Objectif quotidien : 3 verset(s)');
 await expect(week.locator('[data-program-day]')).toHaveCount(7);
 const history=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await panel.locator('[data-topic="askWeek"]').click();
 await expect(answer.locator('[data-week-practice]')).toHaveText(await recent.innerText(),{useInnerText:true});
 await panel.locator('#deen-daily-verse-target').selectOption('5');
 await expect(answer).toContainText('Objectif quotidien : 5 verset(s)');
 await expect(answer.locator('[data-week-practice]')).toContainText('1 verset(s)/jour au maximum');
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(history);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-daily-verse-goal-v1'))).toBe('5');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 expect(errors).toEqual([]);
});

test('daily pace choice adapts Hafiz and Noor together and restores the original exercise list without changing the saved goal',async({page})=>{
 await page.setViewportSize({width:320,height:740});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await openPractice(page);
 await page.evaluate(async()=>{
  const {RecitationAttempt,HISTORY_KEY,DAILY_VERSE_GOAL_KEY}=await import('/recitation-core.mjs');
  const current={surah:112,counts:[4,2,4,5]},sessions=[];
  const now=Date.now(),date=offset=>{const d=new Date();d.setDate(d.getDate()+offset);d.setHours(8,0,0,0);return d;};
  for(const day of [-7,-5,-3]){
   const end=date(day).getTime(),a=new RecitationAttempt({...current,id:'pace-daily'+day,now:end-1000,from:1,to:1,mode:'memorization'});
   for(let word=1;word<=4;word++){
    const ref={surah:112,ayah:1,word};a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
   }
   sessions.push(a.finish('stopped',end));
  }
  const last={id:'pace-checkpoint',startedAt:now-2000,endedAt:now-1000};
  const due=date(4),dueDay=[due.getFullYear(),String(due.getMonth()+1).padStart(2,'0'),String(due.getDate()).padStart(2,'0')].join('-');
  localStorage.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions,
   hafiz:[{...current,learned:[1],passed:[],chapterPassed:false,last}],
   spaced:[{...current,entries:[[1,1,dueDay]],last}]}));
  localStorage.setItem(DAILY_VERSE_GOAL_KEY,'3');
 });
 await page.locator('#noor-coach-open').click();
 const panel=page.locator('#deen-review-plan'),daily=panel.locator('#deen-daily-training'),global=panel.locator('#deen-global-training');
 const pace=daily.locator('#deen-hafiz-pace'),answer=panel.locator('#noor-answer');
 const dailyLearn=daily.locator('[data-review-focus^="training-learn-"]');
 const globalLearn=global.locator('[data-review-focus*="-learn-"]');
 await daily.locator('#deen-hafiz-duration').selectOption('30');
 await expect(pace).toHaveValue('adaptive');
 await expect(dailyLearn).toHaveCount(1);await expect(globalLearn).toHaveCount(1);
 await expect(daily.locator('[data-review-focus^="training-exam-"]')).toHaveCount(1);
 await expect(daily.locator('[data-daily-pace]')).toContainText('2 exercice(s) de nouveau verset non proposés');
 await expect(daily).toContainText('0 / 3');
 const history=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await panel.locator('[data-topic="askPlan"]').click();
 await expect(answer.locator('[data-daily-pace]')).toContainText('jusqu’à 1 nouveau(x) verset(s)');
 await pace.selectOption('full');
 await expect(dailyLearn).toHaveCount(3);await expect(globalLearn).toHaveCount(3);
 await expect(answer.locator('[data-daily-pace]')).toContainText('Programme initial choisi');
 await expect(panel.locator('#noor-hafiz-week')).toContainText('1 verset(s)/jour au maximum');
 await pace.selectOption('adaptive');
 await expect(dailyLearn).toHaveCount(1);await expect(globalLearn).toHaveCount(1);
 await expect(answer.locator('[data-daily-pace]')).toContainText('jusqu’à 1 nouveau(x) verset(s)');
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(history);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-daily-verse-goal-v1'))).toBe('3');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 // The old learn button must not prepare anything after today's allowance
 // is consumed by a newly recorded result, even without an intervening render.
 await page.evaluate(async()=>{
  const {RecitationAttempt,HISTORY_KEY}=await import('/recitation-core.mjs');
  const end=Date.now(),a=new RecitationAttempt({surah:112,counts:[4,2,4,5],id:'pace-today',now:end-1000,from:1,to:1,mode:'memorization'});
  for(let word=1;word<=4;word++){
   const ref={surah:112,ayah:1,word};a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
  }
  const raw=JSON.parse(localStorage.getItem(HISTORY_KEY));raw.sessions.push(a.finish('stopped',end));
  localStorage.setItem(HISTORY_KEY,JSON.stringify(raw));
  document.querySelector('[data-review-focus="training-learn-2"]').click();
 });
 await expect(dailyLearn).toHaveCount(0);await expect(globalLearn).toHaveCount(0);
 await expect(daily).toContainText('1 / 3');
 await expect(answer.locator('[data-daily-pace]')).toContainText('jusqu’à 0 nouveau(x) verset(s)');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 expect(errors).toEqual([]);
});

test('Hafiz and Noor show concrete review reasons from the same local evidence and revalidate a changed due date',async({page})=>{
 await page.setViewportSize({width:320,height:740});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await openPractice(page);
 const seed=await page.evaluate(async()=>{
  const {RecitationAttempt,HISTORY_KEY,DAILY_VERSE_GOAL_KEY}=await import('/recitation-core.mjs');
  const current={surah:112,counts:[4,2,4,5]},now=Date.now(),sessions=[];
  const date=offset=>{const d=new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
  const format=value=>new Intl.DateTimeFormat('fr',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z'));
  for(const [id,offset] of [['first',8000],['second',6000]]){
   const end=now-offset,a=new RecitationAttempt({...current,id,now:end-1000,from:3,to:3,mode:'memorization'});
   const ref={surah:112,ayah:3,word:1};
   a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
   a.checker({type:'checker',id:'flag',errorClass:'wrong_word',state:'confirmed',location:ref,timeMs:1});
   sessions.push(a.finish('stopped',end));
  }
  const last={id:'why-checkpoint',startedAt:now-2200,endedAt:now-2000};
  const data={version:1,sessions,spaced:[{...current,entries:[[1,1,date(-1)]],last}],
   transitions:[{...current,entries:[[2,3,now-3000]],last}]};
  localStorage.setItem(HISTORY_KEY,JSON.stringify(data));localStorage.setItem(DAILY_VERSE_GOAL_KEY,'5');
  return {oldDate:format(date(-1)),newDate:format(date(-2)),newDay:date(-2)};
 });
 await page.locator('#noor-coach-open').click();
 const panel=page.locator('#deen-review-plan'),daily=panel.locator('#deen-daily-training'),global=panel.locator('#deen-global-training'),answer=panel.locator('#noor-answer');
 await daily.locator('#deen-hafiz-duration').selectOption('30');
 const reasons=daily.locator('[data-task-reason]');
 await expect(reasons).toHaveCount(4);
 await expect(reasons.nth(0)).toContainText('Échéance de révision : '+seed.oldDate);
 await expect(reasons.nth(1)).toContainText('après le verset 1 a été signalé 3 fois');
 await expect(reasons.nth(2)).toContainText('signalé dans 2 séance(s)');
 await expect(reasons.nth(2)).toContainText('pas une preuve de faute');
 await expect(reasons.nth(3)).toContainText('pas marqué comme acquis');
 await expect(global.locator('[data-task-reason]')).toHaveCount(4);
 await panel.locator('[data-topic="askPlan"]').click();
 await expect(answer.locator('[data-task-reason]')).toContainText(seed.oldDate);
 await panel.locator('[data-topic="askGlobal"]').click();
 await expect(answer.locator('[data-task-reason]')).toContainText(seed.oldDate);
 // The passage remains a due review but its reason changes. Re-render rather
 // than silently activating the former recommendation.
 await page.evaluate(day=>{
  const raw=JSON.parse(localStorage.getItem('deen-recitation-history-v1'));
  raw.spaced.find(row=>row.surah===112).entries.find(entry=>entry[0]===1)[2]=day;
  localStorage.setItem('deen-recitation-history-v1',JSON.stringify(raw));
  document.querySelector('[data-review-focus="global-training-112-review-1"]').click();
 },seed.newDay);
 await expect(global.locator('[data-task-reason]').first()).toContainText(seed.newDate);
 await expect(answer.locator('[data-task-reason]')).toContainText(seed.newDate);
 await expect(page.locator('#tilawa-mode')).toHaveValue('reading');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 expect(errors).toEqual([]);
});

test('Noor targeted practice tracks a new matching attempt without requesting audio on preparation',async({page})=>{
 await openPractice(page);
 await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
  const counts=[4,2,4,5],now=Date.now()-4000,word={surah:112,ayah:2,word:1};
  const a=new RecitationAttempt({id:'targeted-old',now,surah:112,counts,from:2,to:2,mode:'memorization'});
  a.position({type:'position',state:'locked',expected:word,observed:[{word}]});
  a.checker({type:'checker',id:'flag',errorClass:'wrong_word',state:'confirmed',location:{...word,word:2},timeMs:1});
  saveResult(localStorage,a.finish('stopped',now+100));
 });
 await page.locator('#noor-coach-open').click();
 await page.locator('[data-topic="askDifficulty"]').click();
 const row=page.locator('#noor-answer [data-noor-verse="2"]'),follow=page.locator('#noor-targeted-followup');
 await expect(row).toContainText('Observe le mot repère 2');
 await row.getByRole('button',{name:'Afficher le mot dans son contexte'}).click();
 await expect(row.locator('mark')).toHaveText('الصَّمَدُ');
 const history=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await row.locator('[data-review-focus="noor-difficulty-2"]').click();
 await expect(follow.locator('[data-targeted-outcome]')).toHaveAttribute('data-targeted-outcome','waiting');
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 await expect(row.locator('mark')).toHaveCount(0);
 // Before the first attempt, changing the controls must not strand the
 // prepared comparison. Reprepare the exact original exercise manually.
 const repeat=follow.getByRole('button',{name:'Préparer à nouveau cet exercice'});
 const settings=follow.locator('[data-targeted-settings]');
 await expect(settings).toHaveAttribute('data-targeted-settings','matching');
 await expect(settings).toBeHidden();
 await page.locator('#tilawa-mode').selectOption('reading');
 await page.locator('#practice-jump-verse').fill('3');
 await expect(settings).toHaveAttribute('data-targeted-settings','changed');
 await expect(settings).toBeVisible();
 await expect(settings).toContainText('Les réglages actuels');
 await expect(repeat).toBeEnabled();
 await repeat.click();
 await expect(settings).toHaveAttribute('data-targeted-settings','matching');
 await expect(settings).toBeHidden();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 await expect(follow.locator('[data-targeted-outcome]')).toHaveAttribute('data-targeted-outcome','waiting');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(history);
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,position(2,1));await emit(page,position(2,2));
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(follow.locator('[data-targeted-outcome]')).toHaveAttribute('data-targeted-outcome','success');
 await expect(page.locator('#noor-answer [data-noor-verse="2"]')).toHaveCount(0);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(1);
 await expect(follow.locator('[data-targeted-advice]')).toHaveAttribute('data-targeted-advice','repeat');
 const saved=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await follow.getByRole('button',{name:'Préparer à nouveau cet exercice'}).click();
 await expect(follow.locator('[data-targeted-comparison]')).toContainText('1 tentative(s) correspondante(s)');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(1);
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await expect(follow.getByRole('button',{name:'Préparer à nouveau cet exercice'})).toBeDisabled();
 await emit(page,position(2,1));await emit(page,position(2,2));
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(follow.locator('[data-targeted-comparison]')).toContainText('2 tentative(s) correspondante(s)');
 await expect(follow.locator('[data-targeted-advice]')).toHaveAttribute('data-targeted-advice','continuePlan');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(2);
 // A stale repeat action cannot prepare from corrupt history.
 await page.evaluate(()=>localStorage.setItem('deen-recitation-history-v1','{invalid'));
 await follow.getByRole('button',{name:'Préparer à nouveau cet exercice'}).click();
 await expect(follow.locator('[data-targeted-outcome]')).toHaveAttribute('data-targeted-outcome','unavailable');
 await expect(follow.getByRole('button',{name:'Préparer à nouveau cet exercice'})).toHaveCount(0);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(2);
});

test('Hafiz retains a prepared comparison on cached page return but stops audio and revalidates the history',async({page})=>{
 await openPractice(page,verses,statefulTilawa);
 await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
  const counts=[4,2,4,5],now=Date.now()-4000,word={surah:112,ayah:2,word:1};
  const a=new RecitationAttempt({id:'target-before-pagehide',now,surah:112,counts,from:2,to:2,mode:'memorization'});
  a.position({type:'position',state:'locked',expected:word,observed:[{word}]});
  a.checker({type:'checker',id:'flag',errorClass:'wrong_word',state:'confirmed',location:{...word,word:2},timeMs:1});
  saveResult(localStorage,a.finish('stopped',now+100));
 });
 await page.locator('#noor-coach-open').click();
 await page.locator('[data-topic="askDifficulty"]').click();
 await page.locator('[data-review-focus="noor-difficulty-2"]').click();
 const follow=page.locator('#noor-targeted-followup'),outcome=follow.locator('[data-targeted-outcome]');
 await expect(outcome).toHaveAttribute('data-targeted-outcome','waiting');
 // A brief trip to the background before starting also keeps the exercise
 // ready, without requesting permission or making an attempt.
 await page.evaluate(()=>{
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});
  document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;
  document.dispatchEvent(new Event('visibilitychange'));
 });
 await expect(outcome).toHaveAttribute('data-targeted-outcome','waiting');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,position(2,1));
 // The browser keeps this document in its navigation cache. The existing
 // capture interrupt must release the engine; restoring the document does
 // not create a new audio session or pretend the attempt was a success.
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect.poll(()=>engineCounts(page)).toEqual({created:1,disposed:1,requested:1,released:1,listening:false});
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
 await expect(outcome).toHaveAttribute('data-targeted-outcome','interrupted');
 await expect(follow.locator('[data-targeted-advice]')).toHaveAttribute('data-targeted-advice','retryWhenReady');
 expect((await historyOf(page)).at(-1)).toMatchObject({reason:'interrupted',recognized:1,from:2,to:2});
 const saved=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 // A restoration may have changed the history while the page was cached.
 // Re-read it at pageshow, rather than reusing the stale comparison.
 await page.evaluate(()=>{localStorage.setItem('deen-recitation-history-v1','{invalid');window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
 await expect(outcome).toHaveAttribute('data-targeted-outcome','unavailable');
 await expect(follow.getByRole('button',{name:'Préparer à nouveau cet exercice'})).toHaveCount(0);
 await page.evaluate(raw=>{localStorage.setItem('deen-recitation-history-v1',raw);window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));},saved);
 await expect(outcome).toHaveAttribute('data-targeted-outcome','interrupted');
 await follow.getByRole('button',{name:'Préparer à nouveau cet exercice'}).click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(1);
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await emit(page,position(2,1));await emit(page,position(2,2));
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(outcome).toHaveAttribute('data-targeted-outcome','success');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(2);
 // A non-cached departure is not a resumable comparison.
 await page.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}));window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
 await expect(follow).toHaveCount(0);
});

test('Noor journal compares compatible practices across local days at mobile width without writing history or starting audio',async({page})=>{
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 const [today,yesterday]=await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
  const now=new Date(),date=new Date(now);date.setDate(date.getDate()-1);date.setHours(12,0,0,0);
  const localKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  // Today starts at local midnight even if the CI runs just after midnight.
  const midnight=new Date(now);midnight.setHours(0,0,0,0);
  const todayTime=Math.max(midnight.getTime(),now.getTime()-2000);
  for(const [id,time,flag] of [['journal-previous',date.getTime(),true],['journal-today',todayTime,false]]){
   const a=new RecitationAttempt({id,now:time-1000,surah:112,counts:[4,2,4,5],from:2,to:2,mode:'memorization'});
   for(const word of [1,2]){const ref={surah:112,ayah:2,word};a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});}
   if(flag)a.checker({type:'checker',id:'flag',errorClass:'wrong_word',state:'confirmed',location:{surah:112,ayah:2,word:2},timeMs:1});
   saveResult(localStorage,a.finish('stopped',time));
  }
  return [localKey(now),localKey(date)];
 });
 await page.locator('#noor-coach-open').click();
 const saved=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await page.locator('[data-topic="askProgress"]').click();
 const journal=page.locator('#noor-practice-journal');
 await expect(journal).toContainText('2 jour(s) de pratique enregistrée');
 await expect(journal.locator('[data-noor-journal-day]')).toHaveCount(7);
 await expect(journal.locator('[data-noor-journal-day="'+yesterday+'"]')).toContainText('Signalement(s) à vérifier dans 1 tentative');
 await expect(journal.locator('[data-noor-journal-day="'+today+'"]')).toContainText('1 réussite(s) sans aide observée');
 await expect(journal.locator('[data-noor-journal-passage]')).toHaveCount(1);
 await expect(journal.locator('[data-noor-journal-passage]')).toContainText('2 jour(s) · 2 tentative(s) · 1 réussite(s)');
 expect(await journal.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
 await journal.locator('[data-noor-journal-passage]').getByRole('button',{name:'Préparer ce passage',exact:true}).click();
 const follow=page.locator('#noor-targeted-followup[data-journal-replay]');
 await expect(follow.locator('[data-journal-baseline]')).toContainText('2 tentative(s), 1 réussite(s)');
 await expect(follow.locator('[data-targeted-outcome]')).toHaveAttribute('data-targeted-outcome','waiting');
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('2');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('2');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 // Noor's existing busy guard removes the entire answer during capture.
 // Assert that no journal action is present (rather than expecting a
 // disabled button inside a hidden answer), and that capture is unchanged.
 await expect(page.locator('#noor-answer')).toHaveText('Termine d’abord la séance en cours.');
 await expect(journal).toHaveCount(0);
 await expect(follow.locator('[data-targeted-outcome]')).toHaveAttribute('data-targeted-outcome','waiting');
 await expect(follow.getByRole('button',{name:'Préparer à nouveau cet exercice'})).toBeDisabled();
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(1);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
 await emit(page,position(2,1));await emit(page,position(2,2));
 await page.locator('#tilawa-stop').click();
 await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(follow.locator('[data-targeted-outcome]')).toHaveAttribute('data-targeted-outcome','success');
 await expect(follow.locator('[data-journal-baseline]')).toContainText('2 tentative(s), 1 réussite(s)');
 await expect(follow.locator('[data-targeted-comparison]')).toContainText('1 tentative(s) correspondante(s)');
 // Ending the session restores the journal and its explicit action.
 await expect(journal).toBeVisible();
 await expect(journal.locator('[data-noor-journal-passage]').getByRole('button',{name:'Préparer ce passage',exact:true})).toBeEnabled();
 await expect(journal.locator('[data-noor-journal-passage]')).toContainText('3 tentative(s)');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(1);
 await page.evaluate(()=>{localStorage.setItem('deen-recitation-history-v1','{invalid');window.dispatchEvent(new StorageEvent('storage',{key:'deen-recitation-history-v1'}));});
 await expect(journal).toHaveCount(0);
 await expect(page.locator('#noor-answer')).toContainText('données de révision ne peuvent pas être lues');
});


test('Noor journal revalidates a stale choice and prepares the exact multi-verse continuation without audio',async({page})=>{
 await openPractice(page);
 await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
  const getTime=day=>{const d=new Date();d.setDate(d.getDate()+day);d.setHours(12,0,0,0);return d.getTime();};
  const save=(id,time)=>{
   const a=new RecitationAttempt({id,now:time-1000,surah:112,counts:[4,2,4,5],from:2,to:3,mode:'exam',cueAyah:1});
   for(const [ayah,count] of [[2,2],[3,4]])for(let word=1;word<=count;word++){
    const ref={surah:112,ayah,word};a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
   }
   saveResult(localStorage,a.finish('stopped',time));
  };
  save('journal-cue-1',getTime(-2));save('journal-cue-2',getTime(-1));
  window.saveJournalCue=()=>save('journal-cue-3',Date.now()-1);
 });
 await page.locator('#noor-coach-open').click();
 await page.locator('[data-topic="askProgress"]').click();
 const row=page.locator('#noor-practice-journal [data-noor-journal-passage]');
 await expect(row).toContainText('Enchaînement · verset(s) 2–3, amorce 1');
 const action=row.getByRole('button',{name:'Préparer ce passage',exact:true});
 const follow=page.locator('#noor-targeted-followup[data-journal-replay]');
 const initialMode=await page.locator('#tilawa-mode').inputValue();
 await page.evaluate(()=>window.saveJournalCue()); // history changed without a UI refresh
 await action.click();
 await expect(follow).toHaveCount(0);
 await expect(page.locator('#tilawa-mode')).toHaveValue(initialMode);
 await expect(row).toContainText('3 tentative(s)');
 const history=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await action.click();
 await expect(follow).toBeVisible();
 await expect(page.locator('#tilawa-mode')).toHaveValue('exam');
 await expect(page.locator('#deen-exam-prompt')).toHaveValue('continue');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('1');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('3');
 await expect(follow.locator('[data-journal-baseline]')).toContainText('3 tentative(s)');
 await expect(follow.locator('[data-targeted-outcome]')).toHaveAttribute('data-targeted-outcome','waiting');
 const settings=follow.locator('[data-targeted-settings]');
 await expect(settings).toHaveAttribute('data-targeted-settings','matching');
 await page.locator('#deen-exam-prompt').selectOption('start');
 await expect(settings).toHaveAttribute('data-targeted-settings','changed');
 await page.locator('#deen-exam-prompt').selectOption('continue');
 await expect(settings).toHaveAttribute('data-targeted-settings','matching');
 await page.locator('#tilawa-mode').selectOption('memorization');
 await page.locator('#practice-jump-verse').fill('4');
 await page.locator('#tilawa-last-verse').fill('4');
 await expect(settings).toBeVisible();
 await follow.getByRole('button',{name:'Préparer à nouveau cet exercice'}).click();
 await expect(settings).toHaveAttribute('data-targeted-settings','matching');
 await expect(settings).toBeHidden();
 await expect(page.locator('#tilawa-mode')).toHaveValue('exam');
 await expect(page.locator('#deen-exam-prompt')).toHaveValue('continue');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('1');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('3');
 await expect(follow.locator('[data-journal-baseline]')).toContainText('3 tentative(s)');
 await expect(follow.locator('[data-targeted-outcome]')).toHaveAttribute('data-targeted-outcome','waiting');
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(history);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});

test('Hafiz chapter history separates retained practice and four civil weeks from current milestones',async({page})=>{
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
  const getTime=day=>{const d=new Date();d.setDate(d.getDate()+day);d.setHours(12,0,0,0);return d.getTime();};
  for(const [id,day,ayah,flag] of [['hafiz-older',-40,1,false],['hafiz-flag',-9,2,true],['hafiz-clean',-1,2,false]]){
   const time=getTime(day);
   const a=new RecitationAttempt({id,now:time-1000,surah:112,counts:[4,2,4,5],from:ayah,to:ayah,mode:'memorization'});
   for(let word=1;word<=[4,2,4,5][ayah-1];word++){
    const ref={surah:112,ayah,word};a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
   }
   if(flag)a.checker({type:'checker',id:'flag',errorClass:'wrong_word',state:'confirmed',location:{surah:112,ayah,word:2},timeMs:1});
   saveResult(localStorage,a.finish('stopped',time));
  }
 });
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const hafiz=panel.locator('#deen-hafiz-path'),history=hafiz.locator('#deen-hafiz-chapter-history');
 await expect(hafiz).toContainText('2/4 versets');
 const saved=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await history.getByRole('button',{name:'Historique Hafiz · sourate 112',exact:true}).click();
 await expect(history.locator('[data-hafiz-retained]')).toContainText('3 tentative(s) · 2 réussite(s)');
 const weeks=history.locator('[data-hafiz-history-week]');
 await expect(weeks).toHaveCount(4);await expect(weeks.first()).toContainText('Aucune tentative compatible conservée');
 await expect(weeks.nth(2)).toContainText('Signalement(s) à vérifier dans 1 tentative');
 await expect(weeks.last()).toContainText('1 tentative(s) · 1 réussite(s)');
 expect(await history.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
 await page.evaluate(()=>{localStorage.setItem('deen-recitation-history-v1','{invalid');window.dispatchEvent(new StorageEvent('storage',{key:'deen-recitation-history-v1'}));});
 await expect(history).toHaveCount(0);
 await expect(hafiz.getByRole('button',{name:'Préparer mon étape Hafiz'})).toHaveCount(0);
 await expect(hafiz).toContainText('données de révision ne peuvent pas être lues');
});

test('Hafiz opens an older period and revalidates the chosen continuation before preparing it without audio',async({page})=>{
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 await page.evaluate(async()=>{
  const {RecitationAttempt,saveResult}=await import('/recitation-core.mjs');
  const getTime=day=>{const d=new Date();d.setDate(d.getDate()+day);d.setHours(12,0,0,0);return d.getTime();};
  const save=(id,day,cue=1)=>{
   const time=getTime(day);
   const a=new RecitationAttempt({id,now:time-1000,surah:112,counts:[4,2,4,5],from:2,to:3,mode:'exam',cueAyah:cue});
   for(const [ayah,count] of [[2,2],[3,4]])for(let word=1;word<=count;word++){
    const ref={surah:112,ayah,word};a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
   }
   saveResult(localStorage,a.finish('stopped',time));
  };
  save('period-cue',-19);save('period-exam',-18,null);save('recent-cue',-2);
  window.saveOldHafizCue=()=>save('period-cue-2',-17);
 });
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const history=panel.locator('#deen-hafiz-chapter-history');
 await history.getByRole('button',{name:'Historique Hafiz · sourate 112',exact:true}).click();
 const weeks=history.locator('[data-hafiz-history-week]'),older=weeks.nth(1);
 const toggle=older.getByRole('button',{name:'Voir les passages travaillés (2)',exact:true});
 await toggle.click();
 const passages=older.locator('[data-hafiz-period-passage]');
 await expect(passages).toHaveCount(2);
 const cue=passages.filter({hasText:'Enchaînement · verset(s) 2–3, amorce 1'});
 const action=cue.getByRole('button',{name:'Préparer ce passage',exact:true});
 const follow=page.locator('#noor-targeted-followup[data-journal-replay]');
 const initialMode=await page.locator('#tilawa-mode').inputValue();
 await expect(cue).toContainText('1 tentative(s)');
 await page.evaluate(()=>window.saveOldHafizCue());
 await action.click();
 await expect(follow).toHaveCount(0);
 await expect(page.locator('#tilawa-mode')).toHaveValue(initialMode);
 await expect(cue).toContainText('2 tentative(s)');
 const saved=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await action.click();
 await expect(follow).toBeVisible();
 await expect(follow).toContainText('Suivi de la révision Hafiz');
 await expect(follow.locator('[data-journal-baseline]')).toContainText('2 tentative(s)');
 await expect(follow.locator('[data-targeted-outcome]')).toHaveAttribute('data-targeted-outcome','waiting');
 await expect(page.locator('#tilawa-mode')).toHaveValue('exam');
 await expect(page.locator('#deen-exam-prompt')).toHaveValue('continue');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('1');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('3');
 expect(await history.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
});

test('Hafiz dashboard filters due, recent, saved milestones and unresolved references at mobile width',async({page})=>{
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 await page.evaluate(async()=>{
  const {RecitationAttempt,HISTORY_KEY}=await import('/recitation-core.mjs');
  const time=new Date();time.setDate(time.getDate()-2);time.setHours(12,0,0,0);
  const old=new Date(time);old.setDate(old.getDate()-10);
  const date=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const last={id:'saved',startedAt:old.getTime()-1000,endedAt:old.getTime()};
  const a=new RecitationAttempt({id:'recent',now:time.getTime()-1000,surah:112,counts:[4,2,4,5],from:1,to:1,mode:'exam'});
  for(let word=1;word<=4;word++){
   const ref={surah:112,ayah:1,word};a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
  }
  localStorage.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[a.finish('stopped',time.getTime())],
   hafiz:[{surah:113,counts:[4,4,4,4,4],learned:[1,2],passed:[],chapterPassed:false,last},
    {surah:114,counts:[5,4,4,4,4,4],learned:[1],passed:[],chapterPassed:false,last}],
   spaced:[{surah:113,counts:[4,4,4,4,4],entries:[[1,1,date(old)],[2,1,date(time)]],last},
    {surah:114,counts:[4,4,4,4,4,4],entries:[[1,1,date(old)]],last}]}));
 });
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const overview=panel.locator('#deen-hafiz-overview');await overview.getByRole('button',{name:'Mon parcours du Coran — 114 sourates'}).click();
 const filter=overview.getByRole('combobox',{name:'Filtrer les sourates'}),list=overview.locator('#deen-hafiz-chapter-list');
 await expect(list.getByRole('listitem')).toHaveCount(114);
 await expect(overview.locator('[data-hafiz-dashboard-summary]')).toContainText('1 sourate(s) à réviser · 2 verset(s) dû(s)');
 const spaced=panel.locator('#deen-spaced-review'),week=panel.locator('#noor-hafiz-week');
 await expect(spaced).toContainText('Toutes sourates : 2 versets à réviser dans 1 sourate(s) · 2 planifiés.');
 await expect(spaced).toContainText('1 sourate(s) à vérifier : référence absente ou contradictoire');
 await expect(week.locator('[data-program-day]').first()).toContainText('2 révision(s) connue(s)');
 await expect(week).toContainText('1 sourate(s) à vérifier : référence absente ou contradictoire');

 const saved=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await filter.selectOption('due');await expect(list.getByRole('listitem')).toHaveCount(1);
 await expect(list.locator('[data-hafiz-dashboard-surah="113"]')).toContainText('2 verset(s) à réviser');
 await filter.selectOption('recent');await expect(list.getByRole('listitem')).toHaveCount(1);
 await expect(list.locator('[data-hafiz-dashboard-surah="112"]')).toContainText('28 jours : 1 tentative(s)');
 await filter.selectOption('milestone');await expect(list.getByRole('listitem')).toHaveCount(1);
 await expect(list.locator('[data-hafiz-dashboard-surah="113"]')).toContainText('Jalon conservé : 2 verset(s)');
 await filter.selectOption('verify');await expect(list.getByRole('listitem')).toHaveCount(1);
 await expect(list.locator('[data-hafiz-dashboard-surah="114"]')).toContainText('Référence complète absente ou contradictoire');
 await expect(list.locator('[data-hafiz-dashboard-surah="114"]')).not.toContainText('verset(s) à réviser');
 await filter.selectOption('recent');await list.locator('[data-review-focus="hafiz-surah-112"]').click();
 expect(await overview.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
});

test('Hafiz dashboard opens a due chapter, waits for its reference and prepares only a freshly confirmed verse',async({page})=>{
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 const chapter=['قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ','مِنْ شَرِّ مَا خَلَقَ','وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ','وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ','وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ'];
 let release;const gate=new Promise(resolve=>{release=resolve;});
 await page.route('https://api.alquran.cloud/v1/surah/113/ar.alafasy',async route=>{
  await gate;await route.fulfill({json:{code:200,data:{ayahs:chapter.map((text,i)=>({text,page:604,numberInSurah:i+1}))}}});
 });
 await page.evaluate(async chapter=>{
  const {HISTORY_KEY,practiceVerse}=await import('/recitation-core.mjs');
  const counts=chapter.map((text,i)=>practiceVerse(113,i+1,text).words.length);
  const now=Date.now()-1000;
  localStorage.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[],spaced:[
   {surah:113,counts,entries:[[3,1,'2020-01-01'],[4,1,'2020-01-02']],last:{id:'saved',startedAt:now-1,endedAt:now}}
  ]}));
 },chapter);
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const overview=panel.locator('#deen-hafiz-overview');
 await overview.getByRole('button',{name:'Mon parcours du Coran — 114 sourates'}).click();
 await overview.getByRole('combobox',{name:'Filtrer les sourates'}).selectOption('due');
 const row=overview.locator('[data-hafiz-dashboard-surah="113"]');
 await expect(row.getByRole('button',{name:'Ouvrir pour réviser le verset 3',exact:true})).toBeEnabled();
 try{
  await row.getByRole('button',{name:'Ouvrir pour réviser le verset 3',exact:true}).click();
  await expect(page.locator('#practice-surah')).toHaveValue('113');
  await expect(row.getByRole('button',{name:'Attendre le chargement de la référence',exact:true})).toBeDisabled();
  expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 }finally{release();}
 const prepare3=row.getByRole('button',{name:'Préparer la révision du verset 3',exact:true});
 await expect(prepare3).toBeEnabled();
 await expect(page.locator('#practice-page .practice-verse-number')).toHaveCount(5);
 const beforeStart=await page.locator('#practice-jump-verse').inputValue(),beforeMode=await page.locator('#tilawa-mode').inputValue();
 expect(beforeStart).not.toBe('3');
 // Change the due schedule without a UI refresh: the old action must not
 // prepare verse 3 or silently substitute another exercise.
 await page.evaluate(()=>{
  const key='deen-recitation-history-v1',data=JSON.parse(localStorage.getItem(key));
  data.spaced.find(r=>r.surah===113).entries=[[4,1,'2020-01-02']];localStorage.setItem(key,JSON.stringify(data));
 });
 await prepare3.click();
 await expect(page.locator('#practice-jump-verse')).toHaveValue(beforeStart);
 await expect(page.locator('#tilawa-mode')).toHaveValue(beforeMode);
 const prepare4=row.getByRole('button',{name:'Préparer la révision du verset 4',exact:true});
 await expect(prepare4).toBeEnabled();
 const saved=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await prepare4.click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('4');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('4');
 expect(await overview.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
});

test('Hafiz daily review balance changes only after a recorded individual attempt, not preparation or capture start',async({page})=>{
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 await page.evaluate(()=>{
  const now=Date.now()-4000;
  localStorage.setItem('deen-recitation-history-v1',JSON.stringify({version:1,sessions:[],spaced:[
   {surah:112,counts:[4,2,4,5],entries:[[2,1,'2020-01-01'],[3,1,'2020-01-02']],last:{id:'saved',startedAt:now-1,endedAt:now}}
  ]}));
 });
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const balance=panel.locator('#deen-hafiz-daily-reviews'),overview=panel.locator('#deen-hafiz-overview');
 await expect(balance).toContainText('0 verset(s) avec tentative enregistrée · 0 avec réussite');
 await expect(balance).toContainText('2 échéance(s) encore due(s), dont 0 avec tentative aujourd’hui');
 await overview.getByRole('button',{name:'Mon parcours du Coran — 114 sourates'}).click();
 const filter=overview.getByRole('combobox',{name:'Filtrer les sourates'}),list=overview.locator('#deen-hafiz-chapter-list');
 await filter.selectOption('today');await expect(list.getByRole('listitem')).toHaveCount(0);
 await filter.selectOption('due');
 const chapter=list.locator('[data-hafiz-dashboard-surah="112"]');
 const saved=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await chapter.getByRole('button',{name:'Préparer la révision du verset 2',exact:true}).click();
 await expect(balance).toContainText('0 verset(s) avec tentative enregistrée');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await expect(balance).toContainText('0 verset(s) avec tentative enregistrée');
 await emit(page,position(2,1));await emit(page,position(2,2));
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(balance).toContainText('1 verset(s) avec tentative enregistrée · 1 avec réussite');
 await expect(balance).toContainText('1 échéance(s) encore due(s), dont 0 avec tentative aujourd’hui');
 await expect(balance).toContainText('1 avec échéance ultérieure · 0 encore dû(s) · 0 sans échéance');
 await filter.selectOption('today');await expect(list.getByRole('listitem')).toHaveCount(1);
 await expect(chapter).toContainText('1 verset(s) avec tentative enregistrée · 1 avec réussite');
 expect(await balance.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(1);
 await page.evaluate(()=>{localStorage.setItem('deen-recitation-history-v1','{invalid');window.dispatchEvent(new StorageEvent('storage',{key:'deen-recitation-history-v1'}));});
 await expect(balance).toContainText('données de révision ne peuvent pas être lues');
 await expect(balance).not.toContainText('échéance(s) encore due(s)');
});

test('Hafiz reference shortcut opens the pending filter and explains temporary compatibility without preparing a session',async({page})=>{
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 const chapter=['قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ','مِنْ شَرِّ مَا خَلَقَ','وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ','وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ','وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ'];
 let release;const gate=new Promise(resolve=>{release=resolve;});
 await page.route('https://api.alquran.cloud/v1/surah/113/ar.alafasy',async route=>{
  await gate;await route.fulfill({json:{code:200,data:{ayahs:chapter.map((text,i)=>({text,page:604,numberInSurah:i+1}))}}});
 });
 await page.evaluate(async chapter=>{
  const {HISTORY_KEY,practiceVerse}=await import('/recitation-core.mjs');
  const counts=chapter.map((text,i)=>practiceVerse(113,i+1,text).words.length);
  const mismatch=[...counts];mismatch[0]++;
  const now=Date.now()-4000,last={id:'saved',startedAt:now-1,endedAt:now};
  localStorage.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[],
   hafiz:[{surah:113,counts:mismatch,learned:[1],passed:[],chapterPassed:false,last}],
   spaced:[{surah:113,counts,entries:[[3,1,'2020-01-01']],last}]}));
 },chapter);
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const saved=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 const overview=panel.locator('#deen-hafiz-overview'),filter=overview.getByRole('combobox',{name:'Filtrer les sourates'});
 const row=overview.locator('[data-hafiz-dashboard-surah="113"]');
 await panel.locator('#deen-hafiz-daily-reviews').getByRole('button',{name:'Voir les sourates à vérifier'}).click();
 await expect(filter).toHaveValue('verify');await expect(filter).toBeFocused();
 await expect(row).toContainText('Les références locales conservées ne correspondent pas entre elles.');
 await expect(row.locator('[data-hafiz-due-action]')).toHaveCount(0);
 try{
  await row.getByRole('button',{name:/Ouvrir pour vérifier/}).click();
  await expect(page.locator('#practice-surah')).toHaveValue('113');
  await expect(row.getByRole('button')).toBeDisabled();
  await expect(row).toContainText('Référence complète non chargée');
  expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 }finally{release();}
 await expect(overview.locator('[data-hafiz-reference-loaded]')).toContainText('elle peut de nouveau être à vérifier');
 await expect(row).toHaveCount(0);
 await expect(filter).toHaveValue('verify');
 await filter.selectOption('due');
 await expect(row.getByRole('button',{name:'Préparer la révision du verset 3'})).toBeEnabled();
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
 expect(await overview.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await page.locator('#practice-surah').selectOption('112');
 await filter.selectOption('verify');
 await expect(row).toContainText('Les références locales conservées ne correspondent pas entre elles.');
});

test('Hafiz calendar expands exact review ranges for one day without changing dates or starting a session',async({page})=>{
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 const stored=await page.evaluate(()=>{
  const date=offset=>{
   const d=new Date();d.setDate(d.getDate()+offset);
   return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  const time=Date.now()-4000,last={id:'review-days',startedAt:time-1,endedAt:time};
  const raw=JSON.stringify({version:1,sessions:[],spaced:[
   {surah:112,counts:[4,2,4,5],entries:[[1,1,date(-1)],[2,1,date(1)],[4,1,date(1)]],last},
   {surah:113,counts:[4,4,4,4,4],entries:[[1,1,date(-2)],[2,1,date(0)],[3,1,date(1)],[4,1,date(1)]],last}
  ]});
  localStorage.setItem('deen-recitation-history-v1',raw);
  localStorage.setItem('deen-recitation-daily-verse-goal-v1','3');
  return {raw,today:date(0),tomorrow:date(1)};
 });
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const week=panel.locator('#noor-hafiz-week');
 const today=week.locator('[data-hafiz-week-details="'+stored.today+'"]');
 const tomorrow=week.locator('[data-hafiz-week-details="'+stored.tomorrow+'"]');
 await expect(today.locator('summary')).toContainText('2 sourate(s)');
 await expect(today).toHaveJSProperty('open',false);
 await today.locator('summary').click();
 await expect(today).toHaveJSProperty('open',true);
 await expect(today.locator('li[data-review-chapter]')).toHaveCount(2);
 await expect(today.locator('li[data-review-chapter]').first()).toHaveAttribute('data-review-chapter','113');
 await expect(today.locator('[data-review-chapter="113"]')).toContainText('Versets : 1–2');
 await expect(today.locator('[data-review-chapter="113"]')).toContainText('Dont 1 en retard');
 await tomorrow.locator('summary').click();
 await expect(today).toHaveJSProperty('open',false);
 await expect(tomorrow).toHaveJSProperty('open',true);
 await expect(tomorrow.locator('[data-review-chapter="112"]')).toContainText('Versets : 2 et 4');
 await expect(tomorrow.locator('[data-review-chapter="113"]')).toContainText('Versets : 3–4');
 await expect(tomorrow).not.toContainText('en retard');
 await expect(tomorrow.locator('button')).toHaveCount(0);
 await panel.locator('#deen-daily-verse-target').selectOption('1');
 await expect(tomorrow).toHaveJSProperty('open',true);
 await expect(tomorrow.locator('[data-review-chapter="113"]')).toContainText('Versets : 3–4');
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl';});
 await expect(tomorrow.locator('summary')).toContainText('تفاصيل المراجعة');
 await expect(tomorrow).toHaveJSProperty('open',true);
 expect(await week.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(stored.raw);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});

test('Hafiz calendar prepares a selected chapter only after its full reference loads and its due item is revalidated',async({page})=>{
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 const chapter=['قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ','مِنْ شَرِّ مَا خَلَقَ','وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ','وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ','وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ'];
 let release;const gate=new Promise(resolve=>{release=resolve;});
 await page.route('https://api.alquran.cloud/v1/surah/113/ar.alafasy',async route=>{
  await gate;await route.fulfill({json:{code:200,data:{ayahs:chapter.map((text,i)=>({text,page:604,numberInSurah:i+1}))}}});
 });
 const stored=await page.evaluate(async chapter=>{
  const {HISTORY_KEY,practiceVerse}=await import('/recitation-core.mjs');
  const counts=chapter.map((text,i)=>practiceVerse(113,i+1,text).words.length);
  const time=Date.now()-4000,last={id:'review-days',startedAt:time-1,endedAt:time};
  const day=offset=>{
   const d=new Date();d.setDate(d.getDate()+offset);
   return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  const raw=JSON.stringify({version:1,sessions:[],spaced:[
   {surah:112,counts:[4,2,4,5],entries:[[1,1,'2020-01-01']],last},
   {surah:113,counts,entries:[[3,1,'2020-01-02'],[4,1,'2020-01-03'],[5,1,day(1)]],last}
  ]});
  localStorage.setItem(HISTORY_KEY,raw);
  return {raw,today:day(0),tomorrow:day(1)};
 },chapter);
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const week=panel.locator('#noor-hafiz-week'),today=week.locator('[data-hafiz-week-details="'+stored.today+'"]');
 const tomorrow=week.locator('[data-hafiz-week-details="'+stored.tomorrow+'"]');
 const third=today.locator('[data-review-chapter="113"]'),first=today.locator('[data-review-chapter="112"]');
 await expect(today.locator('[data-hafiz-calendar-action]')).toHaveCount(0);
 await today.locator('summary').click();
 await expect(first.getByRole('button',{name:'Préparer la révision du verset 1'})).toBeEnabled();
 await expect(week.locator('[data-review-focus="hafiz-week-next"]')).toBeHidden();
 await expect(tomorrow.locator('button')).toHaveCount(0);
 try{
  await third.getByRole('button',{name:'Ouvrir pour réviser le verset 3'}).click();
  await expect(page.locator('#practice-surah')).toHaveValue('113');
  await expect(third.getByRole('button',{name:'Attendre le chargement de la référence'})).toBeDisabled();
  expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 }finally{release();}
 const prepare3=third.getByRole('button',{name:'Préparer la révision du verset 3'});
 await expect(prepare3).toBeEnabled();
 await expect(today).toHaveJSProperty('open',true);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(stored.raw);
 const before=await page.locator('#practice-jump-verse').inputValue(),mode=await page.locator('#tilawa-mode').inputValue();
 expect(before).not.toBe('3');
 const changed=await page.evaluate(()=>{
  const key='deen-recitation-history-v1',data=JSON.parse(localStorage.getItem(key));
  const row=data.spaced.find(r=>r.surah===113);row.entries=row.entries.filter(e=>e[0]!==3);
  const raw=JSON.stringify(data);localStorage.setItem(key,raw);return raw;
 });
 await prepare3.click();
 await expect(page.locator('#practice-jump-verse')).toHaveValue(before);
 await expect(page.locator('#tilawa-mode')).toHaveValue(mode);
 const prepare4=third.getByRole('button',{name:'Préparer la révision du verset 4'});
 await expect(prepare4).toBeEnabled();await prepare4.click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('4');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('4');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(changed);
 await tomorrow.locator('summary').click();
 await expect(today.locator('[data-hafiz-calendar-action]')).toHaveCount(0);
 await expect(tomorrow.locator('button')).toHaveCount(0);
 await expect(week.locator('[data-review-focus="hafiz-week-next"]')).toBeVisible();
});

test('Hafiz calendar distinguishes still-due verses with and without a retained attempt today',async({page})=>{
 await page.clock.setFixedTime(new Date(2026,0,28,12));
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 await page.evaluate(async()=>{
  const {HISTORY_KEY,RecitationAttempt}=await import('/recitation-core.mjs');
  const time=Date.now()-4000,counts=[4,2,4,5],last={id:'review-status',startedAt:time+1000,endedAt:time+2000};
  const a=new RecitationAttempt({id:'partial',now:time-1000,surah:112,counts,from:1,to:1,mode:'memorization'});
  const word={surah:112,ayah:1,word:1};
  a.position({type:'position',state:'locked',expected:word,observed:[{word}]});
  localStorage.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[a.finish('stopped',time)],
   spaced:[{surah:112,counts,entries:[[1,1,'2026-01-27'],[2,1,'2026-01-28'],[3,1,'2026-01-29']],last}],
   hafiz:[{surah:112,counts,learned:[],passed:[],chapterPassed:false,last}]}));
 });
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const saved=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 const week=panel.locator('#noor-hafiz-week'),today=week.locator('[data-program-day="2026-01-28"]');
 const tomorrow=week.locator('[data-program-day="2026-01-29"]');
 await expect(today.locator('[data-hafiz-week-activity]')).toHaveText('Encore dus : 1 avec tentative aujourd’hui · 1 sans tentative conservée aujourd’hui.');
 await expect(panel.locator('#deen-hafiz-daily-reviews')).toContainText('2 échéance(s) encore due(s), dont 1 avec tentative aujourd’hui');
 const detail=today.locator('[data-hafiz-week-details]'),chapter=detail.locator('[data-review-chapter="112"]');
 await detail.locator('summary').click();
 await expect(chapter).toContainText('Versets : 1–2');
 await expect(chapter.locator('[data-review-attempt-state="attempted"]')).toHaveText('Tentative conservée aujourd’hui : 1 · Versets : 1');
 await expect(chapter.locator('[data-review-attempt-state="unrecorded"]')).toHaveText('Sans tentative conservée aujourd’hui : 1 · Versets : 2');
 await expect(detail).toContainText('pas nécessairement réussies');
 await expect(chapter.getByRole('button',{name:'Préparer la révision du verset 1'})).toBeEnabled();
 await tomorrow.locator('summary').click();
 await expect(detail).toHaveJSProperty('open',false);
 await expect(tomorrow.locator('[data-review-chapter="112"]')).toContainText('Versets : 3');
 await expect(tomorrow.locator('[data-hafiz-week-activity], [data-review-attempt-state], button')).toHaveCount(0);
 await detail.locator('summary').click();
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl';});
 await expect(chapter.locator('[data-review-attempt-state="attempted"]')).toContainText('لها محاولة محفوظة اليوم');
 expect(await week.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});

test('Hafiz calendar explicitly chooses a non-oldest due verse across reference loading and rejects a stale choice',async({page})=>{
 await page.clock.setFixedTime(new Date(2026,0,28,12));
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 const chapter=['قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ','مِنْ شَرِّ مَا خَلَقَ','وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ','وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ','وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ'];
 let release;const gate=new Promise(resolve=>{release=resolve;});
 await page.route('https://api.alquran.cloud/v1/surah/113/ar.alafasy',async route=>{
  await gate;await route.fulfill({json:{code:200,data:{ayahs:chapter.map((text,i)=>({text,page:604,numberInSurah:i+1}))}}});
 });
 const saved=await page.evaluate(async chapter=>{
  const {HISTORY_KEY,practiceVerse}=await import('/recitation-core.mjs');
  const counts=chapter.map((text,i)=>practiceVerse(113,i+1,text).words.length);
  const time=Date.now()-4000,last={id:'exact-review',startedAt:time-1,endedAt:time};
  const raw=JSON.stringify({version:1,sessions:[],spaced:[
   {surah:113,counts,entries:[[3,1,'2026-01-20'],[4,1,'2026-01-28'],[5,1,'2026-01-29']],last}
  ]});
  localStorage.setItem(HISTORY_KEY,raw);return raw;
 },chapter);
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const week=panel.locator('#noor-hafiz-week'),today=week.locator('[data-hafiz-week-details="2026-01-28"]');
 const tomorrow=week.locator('[data-hafiz-week-details="2026-01-29"]');
 await today.locator('summary').click();
 const row=today.locator('[data-review-chapter="113"]'),select=row.getByRole('combobox',{name:'Choisir un verset à réviser'});
 const button=row.locator('[data-hafiz-calendar-action]');
 await expect(select).toHaveValue('3');
 await expect(select.locator('option:not([disabled])')).toHaveCount(2);
 await expect(select.locator('option[value="5"]')).toHaveCount(0);
 try{
  await select.selectOption('4');
  await expect(button).toHaveText('Ouvrir pour réviser le verset 4');
  await button.click();
  await expect(page.locator('#practice-surah')).toHaveValue('113');
  await expect(select).toHaveValue('4');
  await expect(button).toBeDisabled();
  expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 }finally{release();}
 await expect(button).toHaveText('Préparer la révision du verset 4');
 await expect(button).toBeEnabled();
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl';});
 await expect(row.locator('[data-hafiz-calendar-verse]')).toHaveValue('4');
 await expect(row.locator('label')).toHaveText('اختر آية للمراجعة');
 expect(await week.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await page.evaluate(()=>{document.documentElement.lang='fr';document.documentElement.dir='ltr';});
 await expect(select).toHaveValue('4');
 await button.click();
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('4');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('4');
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
 await select.selectOption('3');
 await expect(button).toHaveText('Préparer la révision du verset 3');
 const changed=await page.evaluate(()=>{
  const key='deen-recitation-history-v1',data=JSON.parse(localStorage.getItem(key));
  data.spaced[0].entries[0][2]='2026-01-21';
  const raw=JSON.stringify(data);localStorage.setItem(key,raw);return raw;
 });
 await button.click();
 await expect(page.locator('#practice-jump-verse')).toHaveValue('4');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('4');
 await expect(select).toHaveValue('');
 await expect(row.getByRole('status')).toContainText('La révision sélectionnée a changé');
 await expect(button).toHaveCount(0);
 await select.selectOption('3');
 await expect(button).toBeEnabled();await button.click();
 await expect(page.locator('#practice-jump-verse')).toHaveValue('3');
 await expect(page.locator('#tilawa-last-verse')).toHaveValue('3');
 await tomorrow.locator('summary').click();
 await expect(today.locator('[data-hafiz-calendar-controls]')).toHaveCount(0);
 await expect(tomorrow.locator('select, button')).toHaveCount(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(changed);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});

test('Hafiz seven-day individual review history refreshes after a saved attempt and stays distinct from the current schedule',async({page})=>{
 await page.clock.setFixedTime(new Date(2026,0,28,12));
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 await page.evaluate(async()=>{
  const {HISTORY_KEY,RecitationAttempt}=await import('/recitation-core.mjs');
  const end=new Date(2026,0,26,10).getTime(),counts=[4,2,4,5],other=[4,4,4,4,4];
  const create=(id,surah,counts,words)=>{
   const a=new RecitationAttempt({id,now:end-1000,surah,counts,from:1,to:1,mode:'memorization'});
   for(let word=1;word<=words;word++){const w={surah,ayah:1,word};a.position({type:'position',state:'locked',expected:w,observed:[{word:w}]});}
   return a.finish('stopped',end);
  };
  const time=Date.now()-4000,last={id:'review-history',startedAt:time-1,endedAt:time};
  localStorage.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[create('past-full',112,counts,4),create('past-partial',113,other,1)],
   spaced:[{surah:112,counts,entries:[[2,1,'2026-01-28']],last}],
   hafiz:[{surah:113,counts:other,learned:[],passed:[],chapterPassed:false,last}]}));
 });
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const balance=panel.locator('#deen-hafiz-daily-reviews'),history=balance.locator('#deen-hafiz-review-history');
 // Once the surah text is loaded, the existing migration adds its own row, once.
 // Wait for that known write before checking that reading writes nothing more.
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).hafiz.some(r=>r.surah===112))).toBe(true);
 const saved=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await expect(history).toHaveJSProperty('open',false);
 await history.locator(':scope > summary').click();
 await expect(history).toHaveJSProperty('open',true);
 await expect(history).toContainText('1 jour(s) avec tentative · 1 avec réussite observée · 2 tentative(s) conservée(s).');
 const past=history.locator('[data-hafiz-review-day="2026-01-26"]'),today=history.locator('[data-hafiz-review-day="2026-01-28"]');
 await expect(history.locator('[data-hafiz-review-day]')).toHaveCount(7);
 await expect(past).toContainText('2 verset(s) avec tentative enregistrée · 1 avec réussite');
 await expect(today).toContainText('Aucune tentative compatible conservée ce jour.');
 await expect(past).not.toContainText('échéance(s) encore due(s)');
 const pastDetails=past.locator('[data-hafiz-review-day-details]');
 await pastDetails.locator(':scope > summary').click();
 await expect(pastDetails.locator('[data-hafiz-review-chapter]')).toHaveCount(2);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
 const week=panel.locator('#noor-hafiz-week');
 await week.locator('[data-hafiz-week-details="2026-01-28"] summary').click();
 await week.locator('[data-review-chapter="112"] [data-hafiz-calendar-action]').click();
 await expect(today).toContainText('Aucune tentative compatible conservée ce jour.');
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 await page.locator('#tilawa-try').click();
 await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 await expect(today).toContainText('Aucune tentative compatible conservée ce jour.');
 await emit(page,position(2,1));await emit(page,position(2,2));
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(history).toHaveJSProperty('open',true);
 await expect(history).toContainText('2 jour(s) avec tentative · 2 avec réussite observée · 3 tentative(s) conservée(s).');
 await expect(pastDetails).toHaveJSProperty('open',true);
 await expect(pastDetails.locator('[data-hafiz-review-chapter]')).toHaveCount(2);
 await expect(today).toContainText('1 verset(s) avec tentative enregistrée · 1 avec réussite');
 await expect(past).toContainText('2 verset(s) avec tentative enregistrée · 1 avec réussite');
 const after=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 expect(after).not.toBe(saved);
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl';});
 await expect(history.locator(':scope > summary')).toContainText('حفظ آيات منفردة');
 await expect(history).toHaveJSProperty('open',true);
 expect(await history.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(after);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(1);
 await page.evaluate(()=>{localStorage.setItem('deen-recitation-history-v1','{invalid');window.dispatchEvent(new StorageEvent('storage',{key:'deen-recitation-history-v1'}));});
 await expect(history).toHaveCount(0);
});

test('Hafiz seven-day history opens exact historical verse ranges by chapter without preparing a session',async({page})=>{
 await page.clock.setFixedTime(new Date(2026,0,28,12));
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 await page.evaluate(async()=>{
  const {HISTORY_KEY,RecitationAttempt}=await import('/recitation-core.mjs');
  const current=[4,2,4,5],other=[4,4,4,4,4];
  const create=(id,surah,counts,ayah,words,day,hour=10)=>{
   const end=new Date(2026,0,day,hour).getTime();
   const a=new RecitationAttempt({id,now:end-1000,surah,counts,from:ayah,to:ayah,mode:'memorization'});
   for(let word=1;word<=words;word++){const w={surah,ayah,word};a.position({type:'position',state:'locked',expected:w,observed:[{word:w}]});}
   return a.finish('stopped',end);
  };
  const time=Date.now()-4000,last={id:'review-history',startedAt:time-1,endedAt:time};
  localStorage.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[
   create('past-1',112,current,1,4,26),create('past-3',112,current,3,4,26),
   create('past-2',112,current,2,1,26),create('past-3-repeat',112,current,3,1,26,11),
   create('other-2',113,other,2,4,26),create('other-3',113,other,3,4,26),create('other-4',113,other,4,1,26),
   create('next-day',112,current,2,2,27)
  ],hafiz:[{surah:112,counts:current,learned:[],passed:[],chapterPassed:false,last},
           {surah:113,counts:other,learned:[],passed:[],chapterPassed:false,last}]}));
 });
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const history=panel.locator('#deen-hafiz-review-history');
 // Opening the panel lets the existing migration add the calendar, once.
 // Wait for that known write before checking that reading writes nothing more.
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('deen-recitation-history-v1')).spaced?.length)).toBe(2);
 const saved=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 const before=await page.locator('#practice-jump-verse').inputValue(),mode=await page.locator('#tilawa-mode').inputValue();
 await history.locator(':scope > summary').click();
 await expect(history.locator('[data-hafiz-review-chapter-list]')).toHaveCount(0);
 const old=history.locator('[data-hafiz-review-day-details="2026-01-26"]');
 const recent=history.locator('[data-hafiz-review-day-details="2026-01-27"]');
 await expect(old.locator(':scope > summary')).toContainText('2 sourate(s)');
 await old.locator(':scope > summary').click();
 const chapter=old.locator('[data-hafiz-review-chapter="112"]'),other=old.locator('[data-hafiz-review-chapter="113"]');
 await expect(old.locator('[data-hafiz-review-chapter]')).toHaveCount(2);
 await expect(chapter.locator('[data-hafiz-review-range="success"]')).toHaveText('Versets avec réussite sans aide observée : 1 et 3');
 await expect(chapter.locator('[data-hafiz-review-range="no-observed-success"]')).toHaveText('Réussite sans aide non établie dans les tentatives conservées : versets 2');
 await expect(other.locator('[data-hafiz-review-range="success"]')).toHaveText('Versets avec réussite sans aide observée : 2–3');
 await expect(other.locator('[data-hafiz-review-range="no-observed-success"]')).toContainText('versets 4');
 await recent.locator(':scope > summary').click();
 await expect(old).toHaveJSProperty('open',false);
 await expect(old.locator('[data-hafiz-review-chapter-list]')).toHaveCount(0);
 await expect(recent.locator('[data-hafiz-review-range="success"]')).toHaveText('Versets avec réussite sans aide observée : 2');
 await expect(recent.locator('[data-hafiz-review-range="no-observed-success"]')).toHaveCount(0);
 await expect(recent.locator('[data-hafiz-history-replay-action]')).toHaveText('Préparer le verset 2 à retravailler');
 await expect(history.locator('[data-hafiz-calendar-action], [data-hafiz-due-action]')).toHaveCount(0);
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl';});
 await expect(recent).toHaveJSProperty('open',true);
 await expect(recent.locator('[data-hafiz-review-range="success"]')).toContainText('الآيات التي رُصد فيها نجاح دون مساعدة');
 expect(await history.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(saved);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 await expect(page.locator('#practice-jump-verse')).toHaveValue(before);
 await expect(page.locator('#tilawa-mode')).toHaveValue(mode);
 // Removing the only retained attempt for an open day must remove its
 // chapter list instead of showing the old details after refresh.
 await page.evaluate(()=>{
  const key='deen-recitation-history-v1',value=JSON.parse(localStorage.getItem(key));
  value.sessions=value.sessions.filter(s=>s.id!=='next-day');
  localStorage.setItem(key,JSON.stringify(value));window.dispatchEvent(new StorageEvent('storage',{key}));
 });
 await expect(recent).toHaveCount(0);
 await expect(history.locator('[data-hafiz-review-day="2026-01-27"]')).toContainText('لا توجد محاولة مطابقة محفوظة لهذا اليوم');
});

test('Hafiz historical verse replay revalidates the selected evidence, reference and exact old-day comparison',async({page})=>{
 await page.clock.setFixedTime(new Date(2026,0,28,12));
 await page.setViewportSize({width:320,height:740});await openPractice(page);
 const chapter=['قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ','مِنْ شَرِّ مَا خَلَقَ','وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ','وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ','وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ'];
 let release;const gate=new Promise(resolve=>{release=resolve;});
 await page.route('https://api.alquran.cloud/v1/surah/113/ar.alafasy',async route=>{
  await gate;await route.fulfill({json:{code:200,data:{ayahs:chapter.map((text,i)=>({text,page:604,numberInSurah:i+1}))}}});
 });
 await page.evaluate(async chapter=>{
  const {HISTORY_KEY,RecitationAttempt,practiceVerse}=await import('/recitation-core.mjs');
  const counts=chapter.map((text,i)=>practiceVerse(113,i+1,text).words.length);
  const old=new Date(2026,0,27,10).getTime(),time=Date.now()-4000,last={id:'review-history',startedAt:time-1,endedAt:time};
  const create=(id,ayah,words)=>{
   const a=new RecitationAttempt({id,now:old-1000,surah:113,counts,from:ayah,to:ayah,mode:'memorization'});
   for(let word=1;word<=words;word++){const w={surah:113,ayah,word};a.position({type:'position',state:'locked',expected:w,observed:[{word:w}]});}
   return a.finish('stopped',old);
  };
  localStorage.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[create('old-2',2,1),create('old-4',4,counts[3])],
   spaced:[{surah:113,counts,entries:[[2,1,'2026-02-01'],[4,1,'2026-02-02']],last}],
   hafiz:[{surah:113,counts,learned:[],passed:[],chapterPassed:false,last}]}));
 },chapter);
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const history=panel.locator('#deen-hafiz-review-history');await history.locator(':scope > summary').click();
 const day=history.locator('[data-hafiz-review-day-details="2026-01-27"]');await day.locator(':scope > summary').click();
 const row=day.locator('[data-hafiz-review-chapter="113"]'),select=row.locator('[data-hafiz-history-replay-verse]'),button=row.locator('[data-hafiz-history-replay-action]');
 const raw=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 await expect(select).toHaveValue('');await expect(button).toHaveCount(0);
 await expect(select.locator('option:not([disabled])')).toHaveCount(2);
 try{
  await select.selectOption('4');
  await expect(button).toHaveText('Ouvrir pour retravailler le verset 4');
  await button.click();await expect(page.locator('#practice-surah')).toHaveValue('113');
  await expect(select).toHaveValue('4');await expect(button).toBeDisabled();
  expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 }finally{release();}
 await expect(button).toHaveText('Préparer le verset 4 à retravailler');await expect(button).toBeEnabled();
 // Opening the chapter did not prepare a session or change the schedule.
 await expect(page.locator('#noor-targeted-followup')).toHaveCount(0);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(raw);
 await button.click();
 const follow=page.locator('#noor-targeted-followup[data-journal-replay]');
 await expect(follow).toContainText('Reprise d’un verset de l’historique');
 await expect(follow.locator('[data-journal-baseline]')).toContainText('1 tentative(s) conservée(s) · 1 réussite(s)');
 await expect(follow.locator('[data-targeted-outcome]')).toHaveAttribute('data-targeted-outcome','waiting');
 await expect(page.locator('#tilawa-mode')).toHaveValue('memorization');
 await expect(page.locator('#practice-jump-verse')).toHaveValue('4');await expect(page.locator('#tilawa-last-verse')).toHaveValue('4');
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(raw);
 await select.selectOption('2');
 const changed=await page.evaluate(()=>{
  const key='deen-recitation-history-v1',value=JSON.parse(localStorage.getItem(key));
  value.sessions=value.sessions.filter(s=>s.id!=='old-2');
  const raw=JSON.stringify(value);localStorage.setItem(key,raw);return raw;
 });
 await button.click();
 await expect(page.locator('#practice-jump-verse')).toHaveValue('4');
 await expect(select).toHaveValue('');await expect(button).toHaveCount(0);
 await expect(row.getByRole('status')).toContainText('La tentative historique sélectionnée a changé');
 await select.selectOption('4');await button.click();
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(changed);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
 await page.locator('#tilawa-try').click();await expect.poll(()=>page.evaluate(()=>window.tilawaFixture.listening)).toBe(true);
 const count=await page.evaluate(()=>window.deenTilawaWordCount(113,4));
 for(let word=1;word<=count;word++){
  const w={surah:113,ayah:4,word};await emit(page,{type:'position',state:'locked',expected:w,observed:[{word:w,confidence:1}]});
 }
 await page.locator('#tilawa-stop').click();await expect(page.locator('#tilawa-try')).toBeEnabled();
 await expect(follow.locator('[data-targeted-outcome]')).toHaveAttribute('data-targeted-outcome','success');
 await expect(follow.locator('[data-journal-baseline]')).toContainText('1 tentative(s) conservée(s) · 1 réussite(s)');
 await expect(follow.locator('[data-targeted-comparison]')).toContainText('1 tentative(s) correspondante(s)');
 await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl';});
 await expect(day).toHaveJSProperty('open',true);
 await expect(select).toHaveValue('4');
 await expect(follow).toContainText('إعادة التدريب على آية من السجل');
 expect(await history.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(1);
});

// Verses 1 to 4 of surah 112 learned on earlier days; fixed clock.
async function seedHafizMemory(page){
 await page.clock.setFixedTime(new Date(2026,0,28,12));
 await page.evaluate(async()=>{
  const {RecitationAttempt}=await import('/recitation-core.mjs'),{saveResult}=await import('/hafiz-history-storage.mjs');
  const counts=[4,2,4,5];let n=0;
  for(const [day,ayah] of [[20,1],[20,2],[22,3],[27,4]]){
   const end=new Date(2026,0,day,10).getTime(),a=new RecitationAttempt({id:'memory-'+(++n),now:end-1000,surah:112,counts,from:ayah,to:ayah,mode:'memorization'});
   for(let word=1;word<=counts[ayah-1];word++){const w={surah:112,ayah,word};a.position({type:'position',state:'locked',expected:w,observed:[{word:w}]});}
   if(!saveResult(localStorage,a.finish('stopped',end)))throw Error('not saved');
  }
 });
}
test('Hafiz memory: the calendar choice, estimates, catch-up and passages stay local and never open the microphone',async({page})=>{
 await openPractice(page);await seedHafizMemory(page);
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const memory=panel.locator('#noor-hafiz-memory');await memory.locator(':scope > summary').click();
 await expect(memory.locator('#hafiz-schedule')).toHaveValue('classic');
 await expect(memory.locator('[data-hafiz-memory-summary]')).toContainText('Versets suivis : 4');
 await expect(memory.locator('[data-hafiz-offer]')).toHaveCount(0);
 const history=await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'));
 const dates=()=>page.evaluate(async()=>(await import('/hafiz-review-availability.mjs')).readSpacedVerseReview(localStorage,{surah:112,counts:[4,2,4,5]}).map(r=>r.dueDay));
 const classic=await dates();
 await memory.locator('#hafiz-schedule').focus();
 await memory.locator('#hafiz-schedule').selectOption('adaptive90');
 await expect(memory).toHaveJSProperty('open',true);await expect(memory.locator('#hafiz-schedule')).toBeFocused();
 expect(await dates()).not.toEqual(classic);
 await expect(panel.locator('#deen-spaced-review')).toContainText('Adaptatif : selon mes résultats');
 await expect(memory.locator('[data-hafiz-catch-up]')).toContainText('À revoir : 3, dont en retard : 3.');
 await memory.locator('#hafiz-capacity').selectOption('5');
 await expect(memory.locator('[data-hafiz-catch-up-finish]')).toContainText('à jour aujourd’hui');
 await expect(memory.locator('[data-hafiz-forecast] li')).toHaveCount(4);
 await memory.locator('[data-hafiz-offer=passages]').click();
 await expect(page.locator('#practice-jump-verse')).toHaveValue('1');await expect(page.locator('#tilawa-last-verse')).toHaveValue('3');
 await expect(page.locator('#tilawa-mode')).toHaveValue('exam');
 await memory.locator('#hafiz-schedule').selectOption('classic');expect(await dates()).toEqual(classic);
 expect(await page.evaluate(()=>localStorage.getItem('deen-recitation-history-v1'))).toBe(history);
 expect(await page.evaluate(()=>window.tilawaFixture.requested)).toBe(0);
});
test('Hafiz memory is readable on a 320 px screen in five languages and follows the clear-data button',async({page})=>{
 await page.setViewportSize({width:320,height:740});await openPractice(page);await seedHafizMemory(page);
 await page.evaluate(()=>localStorage.setItem('deen-hafiz-schedule-v1','adaptive95'));
 const panel=page.locator('#deen-review-plan');await panel.locator(':scope > summary').click();
 const memory=panel.locator('#noor-hafiz-memory'),seen=new Set();
 for(const lang of ['fr','en','tr','de','ar']){
  await page.evaluate(l=>{document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';},lang);
  await expect.poll(async()=>{const t=await memory.locator(':scope > summary').innerText();return !seen.has(t);}).toBe(true);
  seen.add(await memory.locator(':scope > summary').innerText());
  await memory.evaluate(el=>{el.open=true;});
  await expect(memory.locator('progress')).toHaveCount(3);
  expect(await memory.evaluate(el=>el.textContent)).not.toMatch(/[{}]|undefined|NaN/);
  const fit=await memory.evaluate(el=>({inside:[...el.querySelectorAll(':not(option)')].every(n=>{const r=n.getBoundingClientRect(),b=el.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1;}),page:document.documentElement.scrollWidth<=innerWidth}));
  expect(fit,lang).toEqual({inside:true,page:true});
  if(process.env.SHOTS)await memory.screenshot({path:process.env.SHOTS+'/memory-'+lang+'.png'});
 }
 expect(await page.evaluate(()=>getComputedStyle(document.querySelector('#noor-hafiz-memory')).direction)).toBe('rtl');
 page.on('dialog',d=>d.accept());await page.evaluate(()=>document.querySelector('#settings-clear').click());
 expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes('hafiz')))).toEqual([]);
});
