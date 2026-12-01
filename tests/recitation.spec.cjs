const { test, expect } = require('@playwright/test');
const tilawa = require('./fixtures/tilawa.cjs');
const verses = ['قُلْ هُوَ اللَّهُ أَحَدٌ', 'اللَّهُ الصَّمَدُ', 'لَمْ يَلِدْ وَلَمْ يُولَدْ', 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ'];
async function openPractice(page) {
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
    if (url.hostname === '127.0.0.1' && url.pathname.endsWith('/vendor/tilawa/tilawa.mjs')) return route.fulfill({ body: tilawa, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } });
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
