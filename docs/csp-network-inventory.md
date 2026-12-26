# Network CSP inventory — A7 review candidate (26 December 2026)

This is a **candidate**, not production policy. The production meta CSP in
`vision.html` still allows `connect-src 'self' https: wss: blob: data:`.
Its existing strict script hashes and frame restrictions are unchanged.

## Static inventory of required or potentially required connections

| Exact origin | Purpose and code evidence |
| --- | --- |
| https://api.aladhan.com | Prayer times and calendar: vision.html, prayer-calendar.mjs |
| https://api.alquran.cloud | Quran text and training: vision.html, quran-offline.mjs |
| https://cdn.islamic.network | Explicit Quran audio download with fetch: quran-audio.mjs (phase 3) |
| https://audio.opendua.org | Explicit reviewed dua audio download with fetch: duas-audio.mjs (phase 3) |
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

Quran and dua streaming may use media elements, but phase 3 also verified
explicit fetch download paths on the two origins listed above. Wikimedia
(Adhan/images, including redirect destinations), Google/OpenStreetMap links,
YouTube frames and editorial links are not automatically connect-src origins;
classify their actual resource type and redirects first.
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


## Phase 3 — médias et téléchargements explicites (26 décembre 2026)

Base [df8f1be](https://github.com/demirerol35-max/Denn-one/commit/df8f1be4031c58aed12a9fbd98841f8dce18e7a1) :
les quatre workflows déclenchés ont réussi. L'étape
"Verify the real offline Tilawa runtime with the candidate network policy"
du [workflow Quran offline reading](https://github.com/demirerol35-max/Denn-one/actions/runs/52005600062)
a explicitement réussi.

- Défaut du candidat reproduit : le nouveau test Node échouait car
  `quran-audio.mjs::downloadAudio` et
  `duas-audio.mjs::downloadDuaAudio` font des fetch CORS sur
  `https://cdn.islamic.network` et `https://audio.opendua.org`.
  La lecture avec un élément audio seul ne suffit pas à identifier ces
  connexions. Les deux origines HTTPS exactes sont ajoutées au **candidat**,
  sans wildcard, sous-domaine arbitraire, port alternatif ni ajout de
  Wikimedia à connect-src. Le contrôle rouge passe après correction.
- Le scénario Chromium candidat utilise les modules de téléchargement,
  CacheStorage et lecteur Web existants, avec de vraies instances Audio et
  un MP3 silencieux de 6192 octets (6,192 s, généré à partir d'anullsrc,
  échantillons décodés à zéro). Les réponses locales supportent les requêtes
  Range et CORS. Les URLs exactes sont interceptées ; aucune récitation,
  invocation ou autre voix/musique n'est téléchargée. Le scénario vérifie
  le transport HTTPS, les deux fetch de téléchargement, le stockage,
  le décodage et la lecture blob dans un nouveau document hors réseau,
  sans nouvelle requête média. Un deuxième scénario vérifie l'aperçu Adhan
  via le vrai bouton de l'application et le décodage natif ; la réponse
  Wikimedia est simulée directement, les redirections réelles ne sont pas
  testées. Les rapports de violations ne conservent que directive et origine.
- Les tests de politique et de réponse MP3 sont intégrés aux précontrôles
  Node, la suite Chromium candidate et Noor Dev AI ; déclenchement CI sur
  les fichiers de test et audio concernés. 23/23 tests ciblés et
  255/258 Node sur copie partielle (trois ENOENT vendor historiques),
  4 tests Python et contrôles hashes/candidats gelés verts.
  Vérification FFmpeg locale : 49 536 échantillons décodés, amplitude
  maximale zéro. La CI Chromium des nouveaux scénarios est encore à
  confirmer (runner et ressources vendor absents localement).
- App, CSP de production, V335/r5, textes, SDK et seuils inchangés.
  Restent la disponibilité réelle des fournisseurs et leurs redirections,
  l'authentification, les tests WebView/iOS et la recette physique.


## A10 — isolation des opérations compte/progression (26 décembre 2026)

Base [7cdd436](https://github.com/demirerol35-max/Denn-one/commit/7cdd43643984c4c828105b699d78c0580059adb7) :
les cinq workflows déclenchés ont réussi. L'étape offline Tilawa et médias
du [workflow Quran offline reading](https://github.com/demirerol35-max/Denn-one/actions/runs/52007571745)
a réussi et la [Network origin observation](https://github.com/demirerol35-max/Denn-one/actions/runs/52007571727)
est verte.

- Défaut compte reproduit par un backend en mémoire différé : la seule
  comparaison de l'identifiant ne distinguait pas une déconnexion puis
  reconnexion avec le même compte. De plus, la récupération du mot de passe
  permettait les opérations ordinaires. Les deux nouveaux tests échouaient
  sur la base.
- `account.js` associe maintenant les opérations cloud à l'identifiant ET
  à une époque locale invalidée lors d'un changement d'identité ou d'état
  de récupération, mais pas par un rafraîchissement ordinaire du jeton.
  Les lectures, accusés d'écriture (progression, prénom, suggestion) et la
  vérification d'identité initiale ignorent les réponses obsolètes.
  La récupération ne publie pas d'état authentifié ordinaire, bloque la
  synchronisation de profil/progression et ne réactive pas la session à
  cause d'une ancienne réponse de modification de mot de passe. Une
  erreur asynchrone de getSession n'écrase pas un événement auth plus
  récent. Les diagnostics backend de suggestion restent génériques.
- Cela n'annule pas les mutations déjà envoyées au serveur et ne remplace
  pas les règles d'autorisation/RLS. Les tests utilisent uniquement des
  identités fictives, sans compte utilisateur, secrets ou réseau réel.
  Le SDK local épinglé, la CSP de production et le PKCE restent inchangés.
- 45/45 tests Node ciblés (dont SDK, OAuth Android, reconnexion même
  identité, récupération, rafraîchissement, réponse tardive, sérialisation)
  et 279/282 Node sur la copie partielle réussis ; trois échecs ENOENT
  vendor connus (ref-v3.json, ancien tilawa.mjs, SHA256SUMS). Quatre
  tests Python et hashes/estampilles/candidats gelés verts. Contrôles
  account ajoutés au plan Noor Dev AI et au workflow Network origin
  observation, déclenché aussi par les changements compte. Nouvelle
  génération de stockage `deen-one-shell-v335-r6` ; version publique V335
  inchangée.
- À confirmer en CI. Étape suivante : scénario navigateur avec SDK réel
  et réponses réseau de test sous candidat, puis validation authentifiée
  réellement autorisée, OAuth/session/sync sur appareils. Le test simulé
  de session ne suffit pas pour l'enforcement réseau.

## Phase 4 — authentification synthétique (26 décembre 2026)

- Base A10 [10e2536](https://github.com/demirerol35-max/Denn-one/commit/10e25369d8a69d59babc081b087725a215e2e771) :
  huit workflows terminés verts, Android en cours au contrôle.
- Le vrai SDK Supabase vendored (blob Git vérifié) est testé localement
  avec un transport injecté sur un domaine réservé `.invalid` : connexion,
  restauration de session, lecture/écriture d'une valeur booléenne et
  déconnexion. Les fixtures valident aussi les refus hors propriétaire,
  la révocation de l'ancien jeton et le scénario de réponse retardée.
- Le scénario Chromium applique l'en-tête candidat au document réel,
  charge `account.js` et le SDK épinglé, simule uniquement les endpoints
  nécessaires et interdit toute connexion externe réelle (HTTP intercepté,
  WebSockets fermés, service workers bloqués). Il teste la connexion avec
  des données fictives, rechargement, lecture/écriture et déconnexion,
  puis la reconnexion au même ID et le rejet d'une lecture retardée.
  Le rapport joint contient uniquement des compteurs et le nombre de
  violations connect-src associées à l'origine Supabase ; aucune donnée
  d'authentification réelle ni URL complète n'est collectée.
- 46 tests Node ciblés verts, dont deux tests de fixture et un du SDK réel.
  Le scénario Chromium est intégré au workflow Network origin observation,
  à confirmer (navigateur local absent). Aucun changement de CSP de
  production, de version, de modèle ou de politique backend.
- Ce scénario ne valide ni le service Supabase de production, ni ses
  règles RLS, ni OAuth Google, ni le rafraîchissement réel de jetons, ni
  les WebView physiques. Ces contrôles restent nécessaires avant enforcement.
