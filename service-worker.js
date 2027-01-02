// Noor Al-Imene: cache only the static application shell, never user/API data.
// The storage generation also changes when the worker policy changes
// without changing the frozen public module revision.
const CACHE = 'deen-one-shell-v335-r96';
const SHELL_NETWORK_TIMEOUT_MS=3000;
const SHELL = ['./noor-sources.mjs', './noor-answers.mjs', './noor-refusals.mjs', './noor-surah-lengths.mjs', './noor-pronunciation.mjs', './noor-tafsir-ui.mjs', './noor-tafsir.css', './data/noor-arabic_mokhtasar.json', './data/noor-english_rwwad.json', './data/noor-french_mokhtasar.json', './data/noor-french_rashid.json', './data/noor-german_rwwad.json', './data/noor-quran_hafs.json', './data/noor-turkish_rwwad.json', './duas-audio.mjs', './duas-quran.mjs', './duas-daily.mjs', './duas-preferences.mjs', './duas-view.mjs', './learning-layout.mjs', './back-navigation.mjs', './menu-layout.mjs', './community/feed-client.mjs', './community/feed-view.mjs', './community/contract.mjs', './community/video-link.mjs', './community/video-mount-controller.mjs', './community/video-player.mjs', './community/video-frame.mjs', './community/meta-reader-frame.mjs', './community/video-services.mjs', './community/video-resolution-client.mjs', './community/meta-render-client.mjs', './prophet-stories.mjs', './prophet-book.mjs', './prophet-adam-earth.svg', './prophet-adam-knowledge.svg', './prophet-adam-garden.svg', './prophet-adam-trial.svg', './prophet-adam-repentance.svg', './prophet-adam-guidance.svg', './qudsi-arabic.mjs', './duas.css', './discover-live.mjs', './discover-photos.mjs', './discover-art.mjs', './discover-news.mjs', './discover-content.mjs', './discover-view.mjs', './discover.css', './events-view.mjs', './events-calendar.mjs', './events-content.mjs', './events.css', './private-files.mjs', './privacy/progress-backup.mjs', './privacy/quran-progress.mjs', './privacy/quran-backup-ui.mjs', './quran-player-ui.mjs', './quran-search.mjs', './data/quran-divisions.json', './quran-reader.css', './quran-reader.mjs', './khatm-progress.mjs', './quran-goal-progress.mjs', './quran-audio.mjs', './quran-reader-i18n.mjs', './home-visual.css', './home-polish.js', './home-reflections.mjs', './home-reflection-view.mjs', './home-prayer.mjs', './home-daily.mjs', './prayer-offline-bridge.mjs', './prayer-journal.mjs', './fasting-times.mjs', './mushaf-focus.mjs','./prayer-response-cache.mjs', './prayer-cache.mjs', './prayer-calendar.mjs', './prayer-offline.mjs', './vendor/supabase/supabase.mjs', './recitation-review-ui.mjs', './recitation-shell.mjs', './recitation-shell-copy.mjs', './recitation-shell.css', './hafiz-review-availability.mjs', './hafiz-history-storage.mjs', './hafiz-session-planner.mjs', './recitation-core.mjs', './recitation-capture.mjs', './recitation-rewind.mjs', './hafiz-fsrs.mjs', './hafiz-memory.mjs', './hafiz-memory-plan.mjs', './hafiz-memory-ui.mjs', './khatm-plan.mjs', './khatm-plan-ui.mjs', './recitation-live-mushaf.mjs', './recitation-live-panel.mjs', './recitation-live-book.mjs', './recitation-live-panel.css', './data/recitation-live-page-index.json', './native-recitation.mjs', './recitation-worklet.js', './recitation-classic-match.mjs', './recitation-model-prep.mjs', './recitation-v251-prep.mjs', './recitation-i18n.mjs', './remote-exams-ui.mjs', './remote-exams-crypto.mjs', './', './index.html', './vision.html', './noor-design.css', './noor-design.mjs', './spiritual-progress.mjs', './noor-rosette.svg', './privacy-policy.html', './terms-of-use.html', './delete-account.html', './account-deletion.mjs', './manifest.webmanifest', './deen-one-icon.svg', './opening-artwork.js', './noor-opening.webp', './mosques.js', './mosque-network.mjs', './android-reminders.js', './android-reminders.js?v=20261129', './quran-offline.mjs', './quran-offline.mjs?v=20261123', './mushaf.mjs', './mushaf.mjs?v=identity-20261122', "./mosques.js?v=20261122-drafts2", "./welcome.js?v=20261122-auth-only9", "./account.js?v=20261122-syntax-fix13", "./home-customization.js?v=3", "./home-background.js?v=1", "./home-density.js?v=1", "./home-shortcuts.js?v=1", "./home-clock-style.js?v=1", "./home-opacity.js?v=1", './prophet-ilyas.mjs', './prophet-ilyas-messenger.svg', './prophet-ilyas-question.svg', './prophet-ilyas-lord.svg', './prophet-ilyas-answer.svg', './prophet-ilyas-peace.svg', './prophet-shuayb.mjs', './prophet-shuayb-market.svg', './prophet-shuayb-call.svg', './prophet-shuayb-scales.svg', './prophet-shuayb-example.svg', './prophet-shuayb-mercy.svg', './prophet-shuayb-pressure.svg', './prophet-shuayb-saved.svg', './prophet-hud.mjs', './prophet-hud-strong.svg', './prophet-hud-call.svg', './prophet-hud-rain.svg', './prophet-hud-words.svg', './prophet-hud-trust.svg', './prophet-hud-cloud.svg', './prophet-hud-saved.svg', './prophet-salih.mjs', './prophet-salih-valley.svg', './prophet-salih-call.svg', './prophet-salih-doubt.svg', './prophet-salih-camel.svg', './prophet-salih-harm.svg', './prophet-salih-saved.svg', './prophet-salih-lesson.svg', './prophet-zakariya.mjs', './prophet-zakariya-care.svg', './prophet-zakariya-call.svg', './prophet-zakariya-news.svg', './prophet-zakariya-sign.svg', './prophet-zakariya-book.svg', './prophet-zakariya-kindness.svg', './prophet-zakariya-together.svg', './prophet-ayyub.mjs', './prophet-ayyub-servant.svg', './prophet-ayyub-hardship.svg', './prophet-ayyub-prayer.svg', './prophet-ayyub-spring.svg', './prophet-ayyub-family.svg', './prophet-ayyub-patience.svg', './prophet-dawud.mjs', './prophet-dawud-river.svg', './prophet-dawud-courage.svg', './prophet-dawud-psalms.svg', './prophet-dawud-mountains.svg', './prophet-dawud-iron.svg', './prophet-dawud-ewe.svg', './prophet-dawud-justice.svg', './prophet-dawud-gratitude.svg', './prophet-sulayman.mjs', './prophet-sulayman-gifts.svg', './prophet-sulayman-judgement.svg', './prophet-sulayman-wind.svg', './prophet-sulayman-ants.svg', './prophet-sulayman-hoopoe.svg', './prophet-sulayman-letter.svg', './prophet-sulayman-throne.svg', './prophet-sulayman-palace.svg', './prophet-sulayman-staff.svg', './prophet-muhammad.mjs', './prophet-muhammad-orphan.svg', './prophet-muhammad-read.svg', './prophet-muhammad-call.svg', './prophet-muhammad-patience.svg', './prophet-muhammad-night.svg', './prophet-muhammad-cave.svg', './prophet-muhammad-medina.svg', './prophet-muhammad-mercy.svg', './prophet-muhammad-makkah.svg', './prophet-muhammad-seal.svg', './prophet-yunus.mjs', './prophet-yunus-messenger.svg', './prophet-yunus-departure.svg', './prophet-yunus-ship.svg', './prophet-yunus-darkness.svg', './prophet-yunus-shore.svg', './prophet-yunus-people.svg', './prophet-yusuf.mjs', './prophet-yusuf-dream.svg', './prophet-yusuf-well.svg', './prophet-yusuf-egypt.svg', './prophet-yusuf-honesty.svg', './prophet-yusuf-prison.svg', './prophet-yusuf-harvest.svg', './prophet-yusuf-storehouses.svg', './prophet-yusuf-brothers.svg', './prophet-yusuf-hope.svg', './prophet-yusuf-reunion.svg', './prophet-isa.mjs', './prophet-isa-maryam.svg', './prophet-isa-news.svg', './prophet-isa-palm.svg', './prophet-isa-cradle.svg', './prophet-isa-message.svg', './prophet-isa-signs.svg', './prophet-isa-helpers.svg', './prophet-isa-table.svg', './prophet-isa-raised.svg', './prophet-isa-servant.svg', './prophet-musa.mjs', './prophet-musa-river.svg', './prophet-musa-return.svg', './prophet-musa-forgiveness.svg', './prophet-musa-well.svg', './prophet-musa-valley.svg', './prophet-musa-mission.svg', './prophet-musa-truth.svg', './prophet-musa-sea.svg', './prophet-musa-tablets.svg', './prophet-musa-patience.svg', './prophet-ibrahim.mjs', './prophet-ibrahim-sky.svg', './prophet-ibrahim-father.svg', './prophet-ibrahim-idols.svg', './prophet-ibrahim-fire.svg', './prophet-ibrahim-valley.svg', './prophet-ibrahim-trial.svg', './prophet-ibrahim-guests.svg', './prophet-ibrahim-house.svg', './prophet-nuh.mjs', './prophet-nuh-call.svg', './prophet-nuh-patience.svg', './prophet-nuh-dignity.svg', './prophet-nuh-ark.svg', './prophet-nuh-boarding.svg', './prophet-nuh-flood.svg', './prophet-nuh-son.svg', './prophet-nuh-peace.svg'];
const TILAWA_RUNTIME_CACHE = 'deen-tilawa-runtime-v251';
const TILAWA_RUNTIME_URLS = new Set(["./vendor/tilawa/v251/tilawa.mjs", "./vendor/tilawa/v251/runtime/ort-wasm-simd-threaded.jsep.mjs", "./vendor/tilawa/v251/runtime/ort-wasm-simd-threaded.jsep.wasm"].map(path=>new URL(path,self.registration.scope).href));
// Revision-qualified public code bypasses the browser's HTTP cache and an
// older controlling worker. Preserve independently pinned vendor/model URLs.
const SHELL_REVISION='V'+CACHE.match(/v(\d+)(?:-r\d+)?$/)[1];
const STAMPED_SHELL=SHELL.filter(path=>/\.(?:mjs|js|css)(?:\?|$)/.test(path)&&!path.startsWith('./vendor/'))
  .map(path=>path+(path.includes('?')?'&':'?')+'shell='+SHELL_REVISION);
const shellPath=path=>{const url=new URL(path,self.registration.scope);return url.pathname+url.search;};
const SHELL_URLS = new Set([...SHELL,...STAMPED_SHELL].map(shellPath));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(async cache => {
    // A single missing optional asset must not prevent the app shell from installing.
    await Promise.all([...SHELL,...STAMPED_SHELL].map(async path => {
      try { await cache.add(new Request(new URL(path,self.registration.scope),{cache:'reload'})); } catch (error) { console.warn('Noor Al-Imene: offline asset unavailable', path, error); }
    }));
    // Do not activate a new shell if its main page or the discovery module graph is incomplete.
    // Keep the previous worker/cache intact when a deployment is incomplete.
    const required = ['./noor-sources.mjs', './noor-answers.mjs', './noor-refusals.mjs', './noor-surah-lengths.mjs', './noor-pronunciation.mjs', './noor-tafsir-ui.mjs', './noor-tafsir.css', './data/noor-arabic_mokhtasar.json', './data/noor-english_rwwad.json', './data/noor-french_mokhtasar.json', './data/noor-french_rashid.json', './data/noor-german_rwwad.json', './data/noor-quran_hafs.json', './data/noor-turkish_rwwad.json', './prayer-journal.mjs', './recitation-capture.mjs', './recitation-rewind.mjs', './hafiz-fsrs.mjs', './hafiz-memory.mjs', './hafiz-memory-plan.mjs', './hafiz-memory-ui.mjs', './khatm-plan.mjs', './khatm-plan-ui.mjs', './recitation-live-mushaf.mjs', './recitation-live-panel.mjs', './recitation-live-book.mjs', './recitation-live-panel.css', './data/recitation-live-page-index.json', './native-recitation.mjs', './recitation-worklet.js', './recitation-classic-match.mjs', './recitation-model-prep.mjs', './recitation-v251-prep.mjs', './quran-reader.mjs', './khatm-progress.mjs', './quran-goal-progress.mjs', './quran-reader-i18n.mjs', './vision.html', './noor-design.css', './noor-design.mjs', './spiritual-progress.mjs', './noor-rosette.svg', './recitation-review-ui.mjs', './hafiz-review-availability.mjs', './hafiz-history-storage.mjs', './hafiz-session-planner.mjs', './recitation-core.mjs', './recitation-i18n.mjs', './community/feed-client.mjs', './community/feed-view.mjs', './community/contract.mjs', './community/video-link.mjs', './community/video-mount-controller.mjs', './community/video-player.mjs', './community/video-frame.mjs', './community/meta-reader-frame.mjs', './community/video-services.mjs', './community/video-resolution-client.mjs', './community/meta-render-client.mjs', './duas-audio.mjs', './duas-quran.mjs', './duas-daily.mjs', './duas-preferences.mjs', './duas-view.mjs', './learning-layout.mjs', './back-navigation.mjs', './menu-layout.mjs', './prophet-stories.mjs', './prophet-book.mjs', './prophet-adam-earth.svg', './prophet-adam-knowledge.svg', './prophet-adam-garden.svg', './prophet-adam-trial.svg', './prophet-adam-repentance.svg', './prophet-adam-guidance.svg', './qudsi-arabic.mjs', './duas.css', './discover-view.mjs', './discover-content.mjs', './discover-news.mjs', './discover-art.mjs', './discover-photos.mjs', './discover-live.mjs', './discover.css', './prophet-ilyas.mjs', './prophet-ilyas-messenger.svg', './prophet-ilyas-question.svg', './prophet-ilyas-lord.svg', './prophet-ilyas-answer.svg', './prophet-ilyas-peace.svg', './prophet-shuayb.mjs', './prophet-shuayb-market.svg', './prophet-shuayb-call.svg', './prophet-shuayb-scales.svg', './prophet-shuayb-example.svg', './prophet-shuayb-mercy.svg', './prophet-shuayb-pressure.svg', './prophet-shuayb-saved.svg', './prophet-hud.mjs', './prophet-hud-strong.svg', './prophet-hud-call.svg', './prophet-hud-rain.svg', './prophet-hud-words.svg', './prophet-hud-trust.svg', './prophet-hud-cloud.svg', './prophet-hud-saved.svg', './prophet-salih.mjs', './prophet-salih-valley.svg', './prophet-salih-call.svg', './prophet-salih-doubt.svg', './prophet-salih-camel.svg', './prophet-salih-harm.svg', './prophet-salih-saved.svg', './prophet-salih-lesson.svg', './prophet-zakariya.mjs', './prophet-zakariya-care.svg', './prophet-zakariya-call.svg', './prophet-zakariya-news.svg', './prophet-zakariya-sign.svg', './prophet-zakariya-book.svg', './prophet-zakariya-kindness.svg', './prophet-zakariya-together.svg', './prophet-ayyub.mjs', './prophet-ayyub-servant.svg', './prophet-ayyub-hardship.svg', './prophet-ayyub-prayer.svg', './prophet-ayyub-spring.svg', './prophet-ayyub-family.svg', './prophet-ayyub-patience.svg', './prophet-dawud.mjs', './prophet-dawud-river.svg', './prophet-dawud-courage.svg', './prophet-dawud-psalms.svg', './prophet-dawud-mountains.svg', './prophet-dawud-iron.svg', './prophet-dawud-ewe.svg', './prophet-dawud-justice.svg', './prophet-dawud-gratitude.svg', './prophet-sulayman.mjs', './prophet-sulayman-gifts.svg', './prophet-sulayman-judgement.svg', './prophet-sulayman-wind.svg', './prophet-sulayman-ants.svg', './prophet-sulayman-hoopoe.svg', './prophet-sulayman-letter.svg', './prophet-sulayman-throne.svg', './prophet-sulayman-palace.svg', './prophet-sulayman-staff.svg', './prophet-muhammad.mjs', './prophet-muhammad-orphan.svg', './prophet-muhammad-read.svg', './prophet-muhammad-call.svg', './prophet-muhammad-patience.svg', './prophet-muhammad-night.svg', './prophet-muhammad-cave.svg', './prophet-muhammad-medina.svg', './prophet-muhammad-mercy.svg', './prophet-muhammad-makkah.svg', './prophet-muhammad-seal.svg', './prophet-yunus.mjs', './prophet-yunus-messenger.svg', './prophet-yunus-departure.svg', './prophet-yunus-ship.svg', './prophet-yunus-darkness.svg', './prophet-yunus-shore.svg', './prophet-yunus-people.svg', './prophet-yusuf.mjs', './prophet-yusuf-dream.svg', './prophet-yusuf-well.svg', './prophet-yusuf-egypt.svg', './prophet-yusuf-honesty.svg', './prophet-yusuf-prison.svg', './prophet-yusuf-harvest.svg', './prophet-yusuf-storehouses.svg', './prophet-yusuf-brothers.svg', './prophet-yusuf-hope.svg', './prophet-yusuf-reunion.svg', './prophet-isa.mjs', './prophet-isa-maryam.svg', './prophet-isa-news.svg', './prophet-isa-palm.svg', './prophet-isa-cradle.svg', './prophet-isa-message.svg', './prophet-isa-signs.svg', './prophet-isa-helpers.svg', './prophet-isa-table.svg', './prophet-isa-raised.svg', './prophet-isa-servant.svg', './prophet-musa.mjs', './prophet-musa-river.svg', './prophet-musa-return.svg', './prophet-musa-forgiveness.svg', './prophet-musa-well.svg', './prophet-musa-valley.svg', './prophet-musa-mission.svg', './prophet-musa-truth.svg', './prophet-musa-sea.svg', './prophet-musa-tablets.svg', './prophet-musa-patience.svg', './prophet-ibrahim.mjs', './prophet-ibrahim-sky.svg', './prophet-ibrahim-father.svg', './prophet-ibrahim-idols.svg', './prophet-ibrahim-fire.svg', './prophet-ibrahim-valley.svg', './prophet-ibrahim-trial.svg', './prophet-ibrahim-guests.svg', './prophet-ibrahim-house.svg', './prophet-nuh.mjs', './prophet-nuh-call.svg', './prophet-nuh-patience.svg', './prophet-nuh-dignity.svg', './prophet-nuh-ark.svg', './prophet-nuh-boarding.svg', './prophet-nuh-flood.svg', './prophet-nuh-son.svg', './prophet-nuh-peace.svg'];
    const requiredStamped=required.filter(path=>/\.(?:mjs|js|css)$/.test(path)&&!path.startsWith('./vendor/')).map(path=>path+'?shell='+SHELL_REVISION);
    const missing = (await Promise.all([...required,...requiredStamped].map(async path => (await cache.match(path)) ? null : path))).filter(Boolean);
    if (missing.length) {
      await caches.delete(CACHE);
      throw new Error('Noor Al-Imene: incomplete offline shell: ' + missing.join(', '));
    }
  }));
  // Do not skipWaiting: an already-controlled tab must stay on the
  // previous complete snapshot until it closes. First installs activate normally.
});
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(keys.filter(key => /^(?:deen-one-shell-v\d+(?:-r\d+)?|deen-one-shell-old)$/.test(key) && key !== CACHE).map(key => caches.delete(key)))),
    self.clients.claim()
  ]));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  // Only explicitly prepared, version-pinned public runtime assets. Do not
  // automatically store network responses or accept ranges/query parameters.
  if(url.origin===self.location.origin&&TILAWA_RUNTIME_URLS.has(url.href)&&!request.headers.has('range')){
    event.respondWith((async()=>{
      try{const saved=await (await caches.open(TILAWA_RUNTIME_CACHE)).match(url.href);if(saved)return saved;}catch{}
      return fetch(request);
    })());
    return;
  }
  // Only exact public shell URLs are cached, including the fixed module revision.
  // Arbitrary query strings (and any private parameters) remain outside the cache.
  if (url.origin !== self.location.origin || !SHELL_URLS.has(url.pathname + url.search)) return;
  const key = new Request(url.origin + url.pathname + url.search);
  event.respondWith((async()=>{
    let cache;
    try{cache=await caches.open(CACHE);}catch{}
    // The controlling worker owns a complete installed snapshot, including
    // its entry HTML. Never keep a cached page waiting on the network, or
    // overwrite its assets with responses from a newer deployment.
    try{const saved=await cache?.match(key);if(saved)return saved;}catch{}
    // An optional missing asset may be fetched, but not written into the
    // snapshot. Bound the wait for response headers, even if fetch ignores
    // abort. The main entry and required assets were checked at installation.
    const controller=new AbortController();
    let timer;
    try{
      const network=Promise.resolve().then(()=>fetch(new Request(request,{cache:'reload',signal:controller.signal}))).catch(()=>Response.error());
      return await Promise.race([network,new Promise(resolve=>{
        timer=setTimeout(()=>{controller.abort();resolve(Response.error());},SHELL_NETWORK_TIMEOUT_MS);
      })]);
    }finally{clearTimeout(timer);}
  })());
});


// Receive server-sent Web Push messages while the app is closed.
// A push subscription and a trusted scheduling server are still required.
self.addEventListener('push', event => {
  event.waitUntil((async () => {
    let data = {};
    try { data = event.data ? event.data.json() : {}; } catch (_) { return; }
    if (!data || data.type !== 'prayer' || typeof data.prayer !== 'string') return;
    const allowed = new Set(['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']);
    if (!allowed.has(data.prayer)) return;
    // Do not display a prayer alert delivered long after its scheduled time.
    // The sending service should include a Unix-millisecond scheduledAt value.
    if (!Number.isSafeInteger(data.scheduledAt)) return;
    const delay = Date.now() - data.scheduledAt;
    // Never announce a prayer before its scheduled time; reject significantly late deliveries.
    if (delay < 0 || delay > 10 * 60 * 1000) return;
    const prayerNames = {
      fr: { Fajr: 'Fajr', Dhuhr: 'Dhuhr', Asr: 'Asr', Maghrib: 'Maghrib', Isha: 'Icha' },
      tr: { Fajr: 'Sabah', Dhuhr: 'Öğle', Asr: 'İkindi', Maghrib: 'Akşam', Isha: 'Yatsı' },
      ar: { Fajr: 'الفجر', Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء' },
      en: { Fajr: 'Fajr', Dhuhr: 'Dhuhr', Asr: 'Asr', Maghrib: 'Maghrib', Isha: 'Isha' },
      de: { Fajr: 'Fadschr', Dhuhr: 'Dhuhr', Asr: 'Asr', Maghrib: 'Maghrib', Isha: 'Ischa' }
    };
    const messages = {
      fr: 'C’est l’heure de la prière.',
      tr: 'Namaz vakti geldi.',
      ar: 'حان وقت الصلاة.',
      en: 'It is time for prayer.',
      de: 'Es ist Zeit für das Gebet.'
    };
    const lang = Object.prototype.hasOwnProperty.call(messages, data.lang) ? data.lang : 'fr';
    const title = 'Noor Al-Imene · ' + prayerNames[lang][data.prayer];
    const options = {
      body: messages[lang],
      icon: './deen-one-icon.svg',
      badge: './deen-one-icon.svg',
      tag: 'deen-one-prayer-' + data.prayer + '-' + (data.scheduledAt),
      lang,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      timestamp: data.scheduledAt,
      data: { kind: 'prayer' }
    };
    // Duplicate push deliveries should not vibrate or alert twice.
    // A transient failure while checking existing notifications must not
    // silently prevent a time-sensitive prayer reminder from appearing.
    try {
      const existing = await self.registration.getNotifications({ tag: options.tag });
      if (existing.length) return;
    } catch (error) {
      console.warn('Noor Al-Imene: notification deduplication unavailable', error);
    }
    await self.registration.showNotification(title, options);
  })());
});

// Open the prayer screen when a notification is tapped. This handler does not
// schedule notifications: Android background delivery requires a push source.
self.addEventListener('notificationclick', event => {
  event.notification.close();
  // Route prayer alerts to Prayer; ordinary/test notifications to the home screen.
  // Never follow an arbitrary URL supplied in a notification payload.
  const note = event.notification;
  const isPrayer = note.data?.kind === 'prayer' ||
    (typeof note.tag === 'string' && (note.tag.startsWith('deen-one-prayer-') || note.tag.startsWith('deen-prayer-')));
  const target = new URL(isPrayer ? './vision.html#prayer' : './vision.html#home', self.registration.scope).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
    const existing = windows.find(client => {
      try {
        const url = new URL(client.url);
        return url.origin === self.location.origin &&
          url.pathname.startsWith(new URL(self.registration.scope).pathname);
      } catch (_) { return false; }
    });
    if (existing) {
      try {
        if ('navigate' in existing) {
          const navigated = await existing.navigate(target);
          await (navigated || existing).focus();
          return;
        }
      } catch (_) { /* Fall back to opening the correct prayer URL. */ }
      if (existing.url === target) {
        await existing.focus();
        return;
      }
      await self.clients.openWindow(target);
      return;
    }
    await self.clients.openWindow(target);
  })());
});


