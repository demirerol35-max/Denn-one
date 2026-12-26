# Noor Dev AI — point de reprise

Snapshot vérifié le 26 décembre 2026 ; toujours contrôler le HEAD et les workflows réels avant de reprendre. Branche de travail observée : `review/noor-live-mushaf-v315`. Ne pas fusionner main ou publier une version sans autorisation.

## État connu

- Base : [c41a39f](https://github.com/demirerol35-max/Denn-one/commit/c41a39fa0412b638201ab640a54dde21b0d793cf) : 8/8 workflows verts, Android API 35/36 inclus. Le job APK de test signé a été ignoré ; aucune recette physique.
- A1–A3 : corrections transport/verrou d'écran implantées dans [fd83c7b](https://github.com/demirerol35-max/Denn-one/commit/fd83c7b97a1fb29478c9a24238ae31391f80e2ca). Bilan incomplet en cas d'échec du drain Web : [94bb029](https://github.com/demirerol35-max/Denn-one/commit/94bb029c3b997bf124e54ce0ba7dd7c785ce0caa).
- A4 : le plein écran attend le micro prêt ; 27 tests locaux ciblés réussis et les huit workflows du commit 0416ea1 ont réussi.
- A5 : cache de coquille immuable, priorité aux fichiers installés, délai de 3 s pour les en-têtes réseau en cas de manque, activation différée jusqu'à la fermeture des anciennes pages. Génération de stockage `deen-one-shell-v335-r2`, version publique V335 et candidat gelé inchangés. 49 tests Node et 4 tests Python initiaux réussis. Les deux tests de version obsolètes utilisent désormais `shellStamp`, sans modifier les seuils ni le moteur ; ces tests sont intégrés au plan Dev AI. Reproduction 125/127, puis 178/178 tests Node ciblés. Vérifier la nouvelle CI et la recette physique.
- A6 : préférence locale explicite mode léger, restauration au montage, fonctionnement sans stockage, explication dans cinq langues et moteur inchangé. Cache de stockage `deen-one-shell-v335-r3`. 205 tests Node ciblés et 4 Python verts, scénario Playwright de rechargement ajouté mais non exécuté localement. Mesures RAM/CPU et recette physique à réaliser.
- A7 phase 1 : inventaire statique, candidat connect-src à origines exactes, collecte anonymisée par origine, observation et test navigateur isolé. 43 tests Node ciblés réussis. CSP du produit inchangée. Lire le workflow Network origin observation et traiter les origines manquantes ; vérifier la compatibilité authentifiée, audio/modèle, worker et WebView avant application.
- A7 observation : [workflow](https://github.com/demirerol35-max/Denn-one/actions/runs/51989403220) vert, 2/2 scénarios Chromium ; zéro origine candidate manquante, zéro violation CSP observée, canaries HTTPS/WSS bloquées. Les scénarios authentifiés, workers, médias, moteur réel et appareils restent à valider avant enforcement.
- Compatibilité Android : correction de la regex Kotlin legacy/révision de stockage, prévalidation Node croisée et vérification avant compilation/émulateurs. 192 tests Node + 4 Python ciblés réussis. Vérifier la nouvelle CI API 35/36 ; pas de changement applicatif.
- A8 : dix raccourcis textuels explicites de signalement micro, cinq exemples et conseils en FR/EN/TR/DE/AR, confirmation avant aide. Aucun démarrage micro, modèle ou activation candidat ; les deux manifestes gelés sont vérifiés et activationAllowed:false. Cache de stockage `deen-one-shell-v335-r4`. 222 tests Node + 4 Python ciblés réussis ; les huit workflows du commit [69df93a](https://github.com/demirerol35-max/Denn-one/commit/69df93ad45eaa3186157c6026f263384c44b5415) sont verts.
- A9 : la référence Hafs originale (8 517 268 octets) est partagée avec le cache modèle après vérification de taille, SHA-256 et construction valide de l'index. Écriture facultative et bornée (1 s par ouverture/écriture), sans changer la référence. Stockage `deen-one-shell-v335-r5`. 250 tests Node réussis sur 253 tentés ; trois échecs locaux ENOENT (référence, SDK historique, SHA256SUMS), 4 Python verts et deux candidats gelés vérifiés. Les huit workflows de [ced135c](https://github.com/demirerol35-max/Denn-one/commit/ced135cb8f238f74d7bac1168bf9277598ccac80) sont verts, dont les tests utilisant la référence réelle et Android API 35/36 ; job APK signé ignoré.
- A7 phase 2 : serveur d'essai loopback isolé, candidate connect-src ajouté aux réponses HTML/worker/ressources, sans modifier la CSP de production. La suite offline teste désormais le téléchargement unique de la référence et redémarrage du vrai moteur/WASM sur un nouveau document hors réseau, également sous le candidat, en contrôlant les en-têtes et violations du document. 42 tests Node ciblés verts ; 252/255 Node sur copie partielle (trois ENOENT historiques), 4 Python verts. Les quatre workflows de [df8f1be](https://github.com/demirerol35-max/Denn-one/commit/df8f1be4031c58aed12a9fbd98841f8dce18e7a1) sont verts ; le job Quran offline confirme explicitement le scénario moteur réel sous candidat. Le parallèle Android `990b102` est divergent et n'a pas été fusionné.
- A7 phase 3 : les téléchargements explicites de Coran et d'invocations utilisent fetch sur deux origines exactes omises du candidat ; corrigées après test rouge. Nouveau test Chromium avec un MP3 de silence généré localement (6,192 s, aucun enregistrement), décodage natif réel, téléchargements/cache, lecture blob après fermeture et coupure réseau, aperçu Adhan simulé côté réseau. Wikimedia reste exclu de connect-src. 23 tests ciblés verts ; 255/258 Node sur copie partielle (trois ENOENT historiques), 4 Python verts. CI média à confirmer ; pas de CSP de production/SDK/corpus modifiés ni de validation sur appareils.
- Aucune validation physique R01–R14 nouvellement constatée. Ne pas annoncer de précision vocale, Warsh qualifié, certification ou version prête à publier.

## Reprendre ici

1. Vérifier les workflows et traiter tout échec éventuel. Comparer les branches si une autre avance en parallèle.
2. **A7 phase 3 :** vérifier les workflows Quran offline reading et Network origin observation avec les deux origines audio et les nouveaux scénarios. Vérifier ensuite les véritables médias et redirections, les parcours authentifiés (sans secrets dans les traces), WebView et appareils avant enforcement du connect-src. A9 : mesurer les démarrages à froid/chaud sur appareil ; une concurrence inter-onglets ou un cache indisponible ne garantit pas la déduplication.
3. Recette privée physique S25 Ultra, iOS et Android d'entrée de gamme : suivre `docs/recitation-launch-acceptance.md` et `docs/BETA-ACCEPTANCE.md`. Aucune publication avant les conditions satisfaites.

## Localiser rapidement

| Sous-système | Points d'entrée |
|---|---|
| Capture | `recitation-capture.mjs`, `native-recitation.mjs`, bridge Android |
| Mushaf libre | `recitation-live-panel.mjs`, `recitation-live-mushaf.mjs`, contrôleur dans `vision.html` |
| Noor AI et scores | `recitation-core.mjs`, `recitation-i18n.mjs`, tests et références gelées |
| Hors ligne | `service-worker.js`, `recitation-v251-prep.mjs` |
| Audit et recette | `experiments/noor-live-mushaf/README.md`, `docs/recitation-launch-acceptance.md` |

Les règles du projet restent dans `AGENTS.md`. Mettre à jour cette fiche à chaque jalon ou blocage important ; rester bref, indiquer uniquement des résultats vérifiés et l'action suivante.
