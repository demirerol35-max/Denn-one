const { test, expect } = require('@playwright/test');
const url = 'http://127.0.0.1:8765/vision.html';
test.use({ serviceWorkers: 'block' });

async function setup(page, { mode = 'auto', gpsDenied = false } = {}) {
  await page.clock.install({ time: new Date('2026-11-28T09:00:00Z') });
  await page.addInitScript(({ mode, gpsDenied }) => {
    localStorage.setItem('deen-home-location-mode', mode);
    localStorage.setItem('deen-prayer-location', JSON.stringify({ city: 'Mulhouse', country: 'FR', method: 'auto' }));
    window.nativeMessages = [];
    window.gpsCalls = 0;
    window.DeenOneAndroid = { postMessage: value => window.nativeMessages.push(JSON.parse(value)) };
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
      getCurrentPosition(success, failure) {
        window.gpsCalls++;
        queueMicrotask(() => gpsDenied ? failure({ code: 1 }) : success({ coords: { latitude: 47.75, longitude: 7.33, accuracy: 30 } }));
      }
    } });
  }, { mode, gpsDenied });
  // Isolate the application from unrelated live APIs and third-party assets.
  await page.route(/^https:\/\//, route => route.abort());
}

function apiResponse(requestUrl, today = '28-11-2026') {
  const request = new URL(requestUrl);
  const date = request.pathname.match(/\d{2}-\d{2}-\d{4}$/)?.[0] || today;
  const newCity = request.searchParams.get('city') === 'Strasbourg';
  return {
    code: 200, data: {
      timings: { Fajr: newCity ? '06:00' : '05:30', Sunrise: '07:00', Dhuhr: '12:30', Asr: '15:30', Maghrib: '18:30', Isha: '20:00' },
      date: { gregorian: { date } },
      meta: { timezone: 'Europe/Paris', latitude: 47.75, longitude: 7.33 }
    }
  };
}

const reply = (route, today) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(apiResponse(route.request().url(), today)) });
const weeks = page => page.evaluate(() => window.nativeMessages.filter(message => message.type === 'scheduleWeek'));
const schedules = page => page.evaluate(() => window.nativeMessages.filter(message => message.type === 'schedule' || message.type === 'scheduleWeek'));

for (const mode of ['auto', 'manual']) {
  test(`Android renews seven days from Home in ${mode} mode`, async ({ page }) => {
    await setup(page, { mode });
    const requests = [];
    await page.route('https://api.aladhan.com/**', route => { requests.push(route.request().url()); return reply(route); });
    await page.goto(url);
    await expect(page.locator('#prayer')).toBeHidden();
    await expect.poll(async () => (await weeks(page)).length).toBe(1);
    const [week] = await weeks(page);
    expect(week.payload.days.map(day => day.date)).toEqual(['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
    expect(week.payload.days.every(day => Object.keys(day.timings).length === 5)).toBe(true);
    const future = requests.filter(request => /\/\d{2}-\d{2}-\d{4}\?/.test(request));
    expect(future).toHaveLength(6);
    expect(future.every(request => mode === 'auto' ? request.includes('latitude=47.75') && !request.includes('city=') : request.includes('city=Mulhouse') && !request.includes('latitude='))).toBe(true);
    expect(await page.evaluate(() => window.gpsCalls)).toBe(mode === 'auto' ? 1 : 0);
  });
}

test('denied GPS never schedules the saved manual city', async ({ page }) => {
  await setup(page, { gpsDenied: true });
  const requests = [];
  await page.route('https://api.aladhan.com/**', route => { requests.push(route.request().url()); return reply(route); });
  await page.goto(url);
  await expect(page.locator('#home-prayer-place')).toContainText(/GPS indisponible|GPS unavailable/);
  await page.clock.runFor(1500);
  expect(await schedules(page)).toEqual([]);
  expect(requests).toEqual([]);
});

test('a failed future day is retried while Home stays open', async ({ page }) => {
  await setup(page);
  let fail = true, failures = 0;
  await page.route('https://api.aladhan.com/**', route => {
    if (fail && route.request().url().includes('/30-11-2026?')) { failures++; return route.abort(); }
    return reply(route);
  });
  await page.goto(url);
  await expect.poll(() => failures).toBe(1);
  await expect.poll(async () => (await schedules(page)).length).toBe(1);
  await page.clock.runFor(1000);
  expect(await weeks(page)).toEqual([]);
  fail = false;
  // The minute check retries no earlier than one minute after the failure.
  await page.clock.fastForward(121000);
  await expect.poll(async () => (await weeks(page)).length).toBe(1);
  await expect(page.locator('#prayer')).toBeHidden();
});

test('changing city cancels an old weekly download before it can replace the new city', async ({ page }) => {
  await setup(page, { mode: 'manual' });
  const oldRequests = [];
  await page.route('https://api.aladhan.com/**', async route => {
    const request = route.request().url();
    if (request.includes('city=Mulhouse') && /\/\d{2}-\d{2}-\d{4}\?/.test(request)) { oldRequests.push(route); return; }
    await reply(route);
  });
  await page.goto(url);
  await expect.poll(() => oldRequests.length).toBe(6);
  await page.evaluate(() => { document.querySelector('#prayer').hidden = false; });
  await page.locator('#prayer-city').fill('Strasbourg');
  await page.locator('#prayer-city').dispatchEvent('change');
  await expect.poll(async () => (await weeks(page)).length).toBe(1);
  for (const route of oldRequests) await reply(route).catch(() => {});
  await page.clock.runFor(1000);
  expect((await weeks(page)).every(week => week.payload.days.every(day => day.timings.Fajr === '06:00'))).toBe(true);
});

test('Home renews the native GPS week on the next local day', async ({ page }) => {
  await setup(page);
  let today = '28-11-2026';
  await page.route('https://api.aladhan.com/**', route => reply(route, today));
  await page.goto(url);
  await expect.poll(async () => (await weeks(page)).length).toBe(1);
  today = '29-11-2026';
  await page.clock.fastForward(86400000);
  await expect.poll(async () => (await weeks(page)).length).toBe(2);
  expect((await weeks(page))[1].payload.days[0].date).toBe('2026-11-29');
  expect((await weeks(page))[1].payload.days[6].date).toBe('2026-12-05');
  await expect(page.locator('#prayer')).toBeHidden();
});

const nativeState = {type:'status',ok:true,enabled:true,hasSchedule:true,notificationPermissionGranted:true,exactAlarmsAllowed:true,soundControlsAvailable:true,sound:{channelSoundEnabled:true,ringerMode:'normal',notificationVolume:5,doNotDisturb:false}};
async function showNativeState(page, state = nativeState) {
  await setup(page, {mode:'manual'});
  await page.addInitScript(() => localStorage.setItem('deen-app-language','fr'));
  await page.route('https://api.aladhan.com/**', route => reply(route));
  await page.goto(url);
  await page.evaluate(state => {
    document.querySelector('#prayer').hidden=false;
    window.DeenOneAndroid.onmessage({data:JSON.stringify(state)});
  },state);
}

test('native sound diagnostics identify mute, vibrate, zero volume and Do Not Disturb', async ({page}) => {
  await showNativeState(page,{...nativeState,sound:{channelSoundEnabled:false,ringerMode:'vibrate',notificationVolume:0,doNotDisturb:true}});
  await expect(page.locator('#deen-android-sound-state')).toContainText('désactivé dans Android');
  await expect(page.locator('#deen-android-sound-state')).toContainText('mode vibreur');
  await expect(page.locator('#deen-android-sound-state')).toContainText('volume des notifications est à zéro');
  await expect(page.locator('#deen-android-sound-state')).toContainText('Ne pas déranger');
  await page.locator('#deen-android-reminders-sound').click();
  await expect.poll(() => page.evaluate(() => window.nativeMessages.at(-1)?.type)).toBe('soundSettings');
});

test('sound test requests a native notification without enabling reminders and waits for confirmation', async ({page}) => {
  await showNativeState(page,{...nativeState,enabled:false});
  await page.locator('#deen-android-reminders-test').click();
  await expect(page.locator('#deen-android-test-result')).toContainText('Envoi');
  expect(await page.evaluate(() => window.nativeMessages.filter(x=>x.type==='enable'))).toEqual([]);
  expect(await page.evaluate(() => window.nativeMessages.filter(x=>x.type==='testNotification'))).toHaveLength(1);
  await page.evaluate(state => window.DeenOneAndroid.onmessage({data:JSON.stringify({...state,type:'testNotification',ok:false,enabled:false})}),nativeState);
  await expect(page.locator('#deen-android-test-result')).toContainText('n’a pas pu être envoyé');
  await expect(page.locator('#deen-android-test-result')).not.toContainText('test envoyée');
});

test('older APKs retain reminder controls and get sound guidance without unsupported test buttons', async ({page}) => {
  const {soundControlsAvailable,sound,...oldState}=nativeState;
  await showNativeState(page,oldState);
  await expect(page.locator('#deen-android-reminders-toggle')).toBeEnabled();
  await expect(page.locator('#deen-android-reminders-test')).toBeHidden();
  await expect(page.locator('#deen-android-reminders-sound')).toBeHidden();
  await expect(page.locator('#deen-android-reminders')).toContainText('paramètres Android');
  await expect(page.locator('#deen-android-reminders')).toContainText('rappels en arrière-plan utilisent le son Android');
});

test('sound diagnostics and actions follow all five interface languages', async ({page}) => {
  // Language changes require the same explicit confirmation as the real UI.
  page.on('dialog',dialog=>dialog.accept());
  await showNativeState(page,{...nativeState,sound:{...nativeState.sound,ringerMode:'silent'}});
  for(const [language,label,message] of [
    ['tr','Hatırlatma sesini dene','Telefon sessiz modda'],
    ['en','Test reminder sound','phone is in silent mode'],
    ['de','Erinnerungston testen','Telefon ist im Lautlosmodus'],
    ['ar','اختبار صوت التذكير','الهاتف في الوضع الصامت'],
    ['fr','Tester le son du rappel','téléphone est en mode silencieux']
  ]){
    await page.locator('#app-language').evaluate((select,language)=>{select.value=language;select.dispatchEvent(new Event('change',{bubbles:true}))},language);
    await expect(page.locator('#app-language')).toHaveValue(language);
    await expect(page.locator('#deen-android-reminders-test')).toHaveText(label);
    await expect(page.locator('#deen-android-sound-state')).toContainText(message);
  }
});

test('blocked native permission is shown as blocked and sound testing is disabled', async ({page}) => {
  await showNativeState(page,{...nativeState,notificationPermissionGranted:false});
  await expect(page.locator('#deen-android-reminders-state')).toContainText('Rappels bloqués');
  await expect(page.locator('#deen-android-reminders-test')).toBeDisabled();
  await expect(page.locator('#deen-android-reminders-sound')).toBeEnabled();
});


test('Android widgets receive the existing Hijri offset on startup, changes and resume', async ({page}) => {
  await setup(page);
  await page.addInitScript(()=>localStorage.setItem('deen-hijri-offset','-2'));
  await page.goto(url);
  const offsets=()=>page.evaluate(()=>window.nativeMessages.filter(m=>m.type==='widgetHijriOffset').map(m=>m.offset));
  await expect.poll(async()=>(await offsets()).at(-1)).toBe(-2);
  await page.evaluate(()=>{const s=document.getElementById('deen-hijri-offset');s.value='2';s.dispatchEvent(new Event('change',{bubbles:true}));});
  await expect.poll(async()=>(await offsets()).at(-1)).toBe(2);
  await page.evaluate(()=>{localStorage.setItem('deen-hijri-offset','1');window.dispatchEvent(new Event('pageshow'));});
  await expect.poll(async()=>(await offsets()).at(-1)).toBe(1);
  await page.evaluate(()=>{localStorage.setItem('deen-hijri-offset','99');window.dispatchEvent(new Event('deen-hijri-offset-changed'));});
  await expect.poll(async()=>(await offsets()).at(-1)).toBe(0);
  expect((await offsets()).every(x=>Number.isInteger(x)&&Math.abs(x)<=2)).toBe(true);
});

test('blocked ordinary channel does not describe permitted vibration reminders as globally blocked', async ({page}) => {
  await showNativeState(page,{...nativeState,notificationPermissionGranted:false,
    delivery:{appAllowed:true,configuredCount:2,blockedCount:0,ordinaryTestAllowed:false}});
  await expect(page.locator('#deen-android-reminders-state')).toContainText('Rappels Android activés');
  await expect(page.locator('#deen-android-reminders-test')).toBeDisabled();
  await expect(page.locator('#deen-android-reminders-sound')).toBeEnabled();
  await expect(page.locator('#deen-android-reminders')).toContainText('L’adhan complet peut être joué en arrière-plan');
});

test('native delivery diagnostics distinguish partially blocked, fully blocked and disabled prayers', async ({page}) => {
  await showNativeState(page,{...nativeState,delivery:{appAllowed:true,configuredCount:3,blockedCount:1,ordinaryTestAllowed:true}});
  await expect(page.locator('#deen-android-reminders-state')).toContainText('Certaines prières sont bloquées');
  for(const [delivery,message] of [
    [{appAllowed:true,configuredCount:3,blockedCount:3,ordinaryTestAllowed:false},'bloquent tous les rappels'],
    [{appAllowed:true,configuredCount:0,blockedCount:0,ordinaryTestAllowed:true},'Toutes les prières sont désactivées'],
    [{appAllowed:false,configuredCount:3,blockedCount:3,ordinaryTestAllowed:false},'Rappels bloqués']
  ]){
    await page.evaluate(state=>window.DeenOneAndroid.onmessage({data:JSON.stringify(state)}),{...nativeState,delivery});
    await expect(page.locator('#deen-android-reminders-state')).toContainText(message);
  }
});
