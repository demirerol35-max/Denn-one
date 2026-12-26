# Network CSP inventory — A7 review candidate (26 December 2026)

This is a **candidate**, not production policy. The production meta CSP in
`vision.html` still allows `connect-src 'self' https: wss: blob: data:`.
Its existing strict script hashes and frame restrictions are unchanged.

## Static inventory of required or potentially required connections

| Exact origin | Purpose and code evidence |
| --- | --- |
| https://api.aladhan.com | Prayer times and calendar: vision.html, prayer-calendar.mjs |
| https://api.alquran.cloud | Quran text and training: vision.html, quran-offline.mjs |
| https://api.bigdatacloud.net | Reverse geocoding: vision.html |
| https://geocoding-api.open-meteo.com | City search fallback: vision.html |
| https://geodb-free-service.wirefreethought.com | City search: vision.html |
| https://nominatim.openstreetmap.org | Mosque city lookup: mosques.js |
| https://overpass-api.de | Mosque search: mosques.js |
| https://overpass.kumi.systems | Mosque search fallback: mosques.js |
| https://overpass.private.coffee | Mosque search fallback: mosques.js |
| https://kyvgbbmngslofnkzkzru.supabase.co | Configured account and progress backend: account.js |
| wss://kyvgbbmngslofnkzkzru.supabase.co | Candidate realtime transport of the configured backend; verify authenticated use |
| https://tilawa.dev | Legacy pinned model preparation: recitation-model-prep.mjs; verify whether the path remains reachable |

The current V251 preparer (`recitation-v251-prep.mjs`) downloads verified
model and reference files from the app origin. Synthetic Cache API keys
`https://tilawa.models/` and `https://local.invalid/` are not approved
remote destinations. Preserve `'self'`, `blob:` and `data:` in this
candidate while validating local WASM and worker compatibility.

`cdn.islamic.network` (Quran audio), `audio.opendua.org` (dua audio),
Wikimedia (Adhan/images, including redirect destinations), Google/OpenStreetMap
links, YouTube frames and editorial source links are not automatically
connect-src origins; classify their actual resource type and redirects first.
Google Places is disabled (empty endpoint); community optional video services
are disabled by default and their enabled API paths are same-origin.
OAuth navigation and the final identity-provider callback require an
authenticated review; never add a broad provider wildcard merely to fix a
failed test. Unknown or dynamic origins and `other` resource types require
manual review.

## Reproducible, privacy-minimized verification

- `scripts/csp-network-policy.cjs` defines the candidate and an origin-only
  collector. Exact host/protocol matching; no broad remote schemes or
  wildcard. Reports contain only predefined categories, normalized origins,
  redirect/failure counts and CSP directive labels. No paths, queries,
  credentials, request/response data or WebSocket frames.
- `tests/csp-network-policy.test.cjs` verifies candidate grammar,
  origin normalization, redaction and separation of media/navigation from
  connect requests.
- The Network origin observation workflow runs two distinct scenarios:
  (1) fresh unauthenticated Chromium with the current CSP, public fixed
  Quran/city selections, several sections, origins/redirects/failures and
  candidate misses; (2) a test-only response header enforcing the candidate
  on the app page, with a stubbed approved API probe plus denied HTTPS/WSS
  canaries. All real external traffic is aborted in scenario 2.
- A passing canary is evidence of browser enforcement, not a proof of
  complete app compatibility. Scenario 1 blocks service workers by design
  and excludes authentication, real geolocation, actual microphone/model
  initialization and media playback. The observations are time-bounded;
  absence of a request does not establish that it is unnecessary.

## Release gate

1. Inspect the origin-only observation report and each candidate miss;
   match to a reviewed feature and classify redirects, optional features,
   unknown or other resource types.
2. Repeat representative flows under the strict candidate, including
   real V251/worker initialization, Quran and Adhan playback,
   geocoding fallbacks, authenticated account/session refresh/Google OAuth,
   sync, push, offline startup and optional features. No user recordings
   or tokens in diagnostic artifacts.
3. Check Android WebView and iOS/PWA separately on actual devices.
4. Only after these checks may the production connect-src be narrowed.
   Use a new storage-cache generation for the changed shell; keep the
   pinned public build and script hashes consistent. Do not publish without approval.


## First observed run — 26 December 2026

[Network origin observation](https://github.com/demirerol35-max/Denn-one/actions/runs/51989403220)
on [d5510c6](https://github.com/demirerol35-max/Denn-one/commit/d5510c6c18193b2d4b5aa2be77a27a94382101f0)
completed successfully: four Node policy tests and both Chromium scenarios.
The unauthenticated observation visited all seven declared sections and
reported zero candidate misses and zero CSP violations. Observed external
connect origins were Aladhan, Alquran Cloud, Nominatim and the three Overpass
origins. Four Aladhan redirect responses were observed with no candidate miss recorded; two
requests to Overpass Kumi and one to Private Coffee were reported failed
(the report does not determine the reason). The isolated candidate allowed
the stubbed reviewed API and blocked the HTTPS and WSS negative canaries.
The production policy remains unchanged: authenticated account, live model
and media paths, service workers and real devices are still unverified.


## Phase 2 — modèle réel et service worker (26 décembre 2026)

Base [ced135c](https://github.com/demirerol35-max/Denn-one/commit/ced135cb8f238f74d7bac1168bf9277598ccac80) :
les huit workflows A9 ont réussi, dont [Quran offline reading](https://github.com/demirerol35-max/Denn-one/actions/runs/52002249024)
et Android API 35/36. Aucun APK signé livré.

- Le serveur d'essai `scripts/csp-candidate-server.py` est uniquement
  lié à 127.0.0.1. Il sert les fichiers originaux avec le seul en-tête
  candidat `connect-src` provenant de la définition canonique JS (en plus
  de la meta CSP existante), y compris le script du service worker.
  `Cache-Control: no-store` empêche le cache HTTP de masquer une panne ;
  les CacheStorage explicites du produit sont conservés. Le serveur
  n'enregistre pas les chemins ou requêtes. Il ne doit pas servir de serveur
  de production.
- La commande `NOOR_TEST_NETWORK_CSP=1 npx playwright test --config playwright.quran.config.cjs`
  utilise un port isolé, sans réutiliser un serveur existant. Le workflow
  Quran offline reading lance ce scénario en plus de la suite normale.
  Le scénario prépare le Mushaf libre depuis la référence authentique,
  audite son entrée, prépare toutes les ressources épinglées, compte les
  demandes réseau de la référence (une seule attendue) et vérifie les
  en-têtes du document initial, du worker et du document servi hors ligne.
  Il compile le WASM, initialise puis libère le moteur et le vérificateur
  réels après fermeture du document initial et coupure réseau ; l'absence
  de violations connect-src dans les documents est contrôlée, sans URL
  complète. Les canaries hors réseau existantes sont conservées.
- Le test de prévalidation du serveur échouait avant implémentation,
  puis 42/42 tests Node ciblés réussissent (dont corps de réponse et
  en-têtes inchangés hors politique de test). 252/255 tests Node de la
  copie partielle réussissent ; les trois échecs ENOENT concernent
  ref-v3.json, l'ancien SDK et SHA256SUMS. Quatre tests Python, vérification
  des hashes et candidats Noor AI gelés réussis. CI Chromium à confirmer :
  le runner et les ressources vendor ne sont pas présents localement.
- La CSP de production, le cache r5, V335, les modèles et les seuils
  restent inchangés. Cette phase ne vérifie pas la précision vocale,
  l'authentification réelle, la lecture audio des médias ni les WebView
  physiques. Un résultat vert ne permet pas à lui seul l'enforcement.
