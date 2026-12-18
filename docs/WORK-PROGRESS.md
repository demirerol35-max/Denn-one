# Noor Al-Imene (anciennement Deen One) — suivi de développement

## Point de reprise actif — 13 décembre 2026
- Branche : `review/duas-audio-v86`. Base confirmée : `2b2922a32f517879bfcb64215ec40d353fd66957`.
- Dernier commit : utiliser `git log -1` sur cette branche ; chaque entrée ci-dessous décrit son commit porteur et le dernier candidat validé, sans SHA autoréférentielle.
- Priorités et décisions : `docs/ROADMAP-2026-12-10.md`. Gratuité, cinq langues, émeraude/or, lecture interne, fonctionnalités existantes à conserver.
- État : 284 fiches, 117 associations audio conservées ; V132 complète les 99 noms d'Allah selon la sélection d'Ibn Uthaymin (81 Coran, 18 Sunna), cinq langues et sources. V133 ajoute les 40 fiches Qudsi avec résumés originaux en cinq langues, références et liens vers les textes intégraux. V153 porte à 39/40 les textes arabes locaux ; le n°26 reste en résumé avec avertissement de classement discuté et lien. Relecture indépendante et traductions intégrales restent à finaliser.
- Contrôles de base : V148 4474e03 : 8/8 workflows push réussis ; V149 370cbfd : 7/8 workflows push réussis ; Home 49133063468 échoue uniquement sur une assertion temporelle du compte à rebours Iftar. V150 a05534c : 3/3 workflows push déclenchés réussis (Home, régression, récitation) ; aucun changement applicatif. V151 142c0e4 : 8/8 workflows push réussis. V152 5c16acb : 8/8 workflows push réussis. V153 cdf0afe : 8/8 workflows push réussis. V154 f868448 : 8/8 workflows push réussis. V155 fc3dea1 et V156 d36e001 : 16/16 workflows push réussis. V157 7fba7ae : 8/8 workflows réussis. Correctif signature 5e56c3b : 2/2 workflows déclenchés réussis. V158 e53ce26 : 7/8 workflows réussis, échec installation FFmpeg (dépôt Microsoft HTTP 403). V159 c418502 et V160 3824e7e : 16/16 workflows réussis. V161 a4eb65e : CI en cours, 4 workflows réussis au dernier contrôle (sur 9 déclenchés). V162 ca017d0 : 8/9 workflows réussis au contrôle, Android en cours ; V163 70d4a2b : 6/8 workflows verts au contrôle, Home et Android en cours ; V164 16936aa : 7/8 workflows verts au contrôle, Android en cours ; V165 486e4ef : 4/4 workflows déclenchés réussis. V166 8011006 : 3/8 workflows verts au premier contrôle, autres en cours ; V167 07cfebe : 4/4 workflows déclenchés réussis. V168 168ffd1 : 5/8 verts au contrôle, échec test alphabet du Mushaf (ancien parcours), Home/Android en cours ; V169 56da1ad : 6/8 verts au contrôle, Mushaf réparé, Home/Android en attente ; V170 : CI à confirmer.
- GitHub base : régression 48642684180, récitation 48642684330 et accueil 48642684549 réussis. Ancien Android 48642617440 : compilation/lint/APK réussis ; émulateur bloqué avant tests par Maven Central HTTP 429 sur kotlin-bom 1.8.0. Ce n'est pas une panne Media3 démontrée.
- Correction : déclencher Android pour tous les fichiers réellement embarqués par `bundleWebShell`, notamment les catalogues `*.mjs`. Déclencher aussi Accueil sur les modules/styles Duas. Ubuntu 24.04 Chromium conservé, aucun test supprimé.
- Suite immédiate : contrôler la nouvelle CI, enrichir par lots sourcés et traduits, vérifier les fichiers audio réels, documenter le candidat APK. Aucune fusion avant validation ; recette physique distincte.


## 2 décembre 2026 — reprise accueil V2

Base vérifiée : c5b24549eaa83d37a7079eacca472eb15e43ad63.
Spécification : docs/home-v2-approved.md.

### Constat vérifié
- welcome.js charge home-daily.mjs et affiche la salutation et le vendredi.
- home-daily.mjs contient sept messages par langue, pas encore 365.
- Tests et compilations non vérifiés lors de cette reprise.

### Prochaines étapes
- Vérifier le calendrier hors connexion et les caches.
- Étendre les messages à 365 par langue et tester la rotation locale.
- Compléter vendredi, Ramadan, Aïd, horaires et navigation selon la spécification.
- Vérifier les sept compilations avant fusion et préparation APK.

### Règles de reprise
- Commit publié à chaque étape terminée ; sauvegarde intermédiaire au plus tard après cinq minutes de modifications lorsque possible.
- Mettre à jour ce journal à chaque jalon, avec résultats réels des tests et prochaine étape.
- Ne pas fusionner de modifications non validées.
- Préserver toutes les fonctionnalités existantes, notamment Tilawa, microphone, Mushaf et prières hors connexion.

## Jalon messages quotidiens
- 6a2cbb7 : 365 entrées par langue, obtenues par combinaison de thèmes et souhaits, rotation locale hors réseau.
- 312b59a : 12 tests Node couvrant unicité, rotation, confidentialité, RTL et vendredi selon fuseau.
- Exécution des tests et intégration CI non confirmées.
- Suite : vérifier la découverte des tests par CI, les caches hors connexion et les dates du calendrier.

## Jalon calendrier hors connexion
- 3b90ee1 : workflow dédié Home V2.
- db93c7f : cache Web v30 avec home-daily.mjs.
- d072328 : conservation des dates hégiriennes du fournisseur.
- bba1ba5 : rafraîchissement des anciens caches sans dates hégiriennes.
- b3d00cf : publication de la date hégirienne vers l’accueil via deen-home-calendar.
- Tests CI non confirmés. Affichage, gestion du changement de jour et ambiances spéciales restent à intégrer et tester.

## Checkpoint — Home V2 audit
- Six universes, bottom navigation, Quran resume implemented in vision.html.
- Welcome privacy and duplicate clock guards: e5eb88b, 3e23bd7.
- Offline calendar and midnight rollover: ea7d20c, c3a4898.
- Timezone-aware prayer countdown: 660b52f.
- Legacy shortcuts consolidated in expandable section; original controls retained.
- Pending: verify customization, translations, runtime navigation, DST and offline tests, all seven builds. No merge or APK validation yet.

## CI recovery checkpoint
- Personalization and accessibility: 070344e, e44ce40, 0613710.
- Regression run 46936158257: 132/134 passed; browser recitation passed. CSP and offline calendar fixture corrected in 524c6b2 and 9cbfedd.
- Home validation run 46937970801: 128 passed, one failed because sharp was not installed. Added npm ci in bcedbe3.
- Awaiting new CI results; no merge or APK validation. Do not resume feature changes until regression is green.

- Run 46937971569: validate job completed successfully, 41/41 tests passed. Full regression and Home V2 post-bcedbe3 results still unconfirmed.

- User screenshot confirms full regression and recitation runs #133 (0db1140) and #134 (47e8f82) green. Home V2 dedicated workflow and remaining build gates still require confirmation before merge.

- Midnight rollover: cached prayer schedule event and source invalidation in 665a7da; countdown listener and CSP hashes in aadec24. User reports green CI; exact run logs not independently verified. Dedicated midnight, DST and airplane-mode tests remain pending.

- Added three focused prayer cache/date tests in 820649e. CI d034046 explicitly runs these tests and upgrades checkout/setup-node to v5. No push or pull-request runs returned for d034046; latest visible Home V2 run #12 is older. Do not merge until current tests are verified.

## 3 décembre 2026 — reprise vérifiée depuis dc24f2d
- Nouvelle copie de travail propre ; les modifications non publiées des anciennes sessions sont conservées dans leurs dossiers d’origine.
- GitHub vérifié : Home V2 46948390434, non-régression 46948390301 et récitation 46948390584 réussis sur dc24f2d.
- Dépendances locales installées. Audit comportemental en cours : calendrier configuré, compte à rebours, langues, personnalisation, navigation et reprise Coran.
- Aucun APK ni fusion validés pour cette reprise à ce stade.

### Jalon calendrier et fêtes
- Les 140 tests de base passent localement.
- Correction : date civile explicitement grégorienne dans les cinq langues, y compris arabe, avec année.
- Les fêtes de l’accueil utilisent maintenant le même calendrier Umm al-Qura et le même ajustement utilisateur que la page Calendrier, sans dépendance au réseau ni à une ville de prière.
- Actualisation de la date hégirienne et des messages au changement de jour local et au retour au premier plan.
- Validation navigateur en préparation ; aucune fusion.

### Jalon synchronisation des prières
- Compte à rebours extrait dans home-prayer.mjs ; nom et surlignage changent à la même seconde que la prochaine prière.
- Fajr du lendemain contrôlé par date et fuseau ; rafraîchissement à la fin de la journée ; cache shell version 31.
- Deux tests temporels passent (été/hiver, heure inexistante/doublée, transition exacte, cache périmé et fuseau différent).
- Suite navigateur ajoutée pour les cinq langues, 13 destinations des univers, 5 boutons de navigation, fêtes, minuit et Al-Kahf ; exécution en cours. Les premiers lancements locaux ont été bloqués par l’absence du binaire Chromium, pas par l’application.

### Jalon parcours réels
- 12/12 tests navigateur passent après correction du bouton Menu (propagation du clic) et d’une course au démarrage du compte à rebours.
- 142/142 tests Node passent avant les dernières retouches de présentation.
- Accueil par défaut : horloge, prières, reprise Coran, routine et six univers. Les blocs historiques restent disponibles dans Personnaliser l’accueil ; les choix déjà enregistrés sont conservés.
- Carte de reprise intégrée à la personnalisation ; état de connexion, menu de compte et raccourci mosquées traduits en cinq langues.
- Prochaine étape : sauvegarde/restauration des préférences, connexion simulée, reprise Coran, hors connexion puis validation CI du résultat final.

### Reprise après interruption Work
- Commit 4dfe05cb330589775f0469ed83ff993bbc6820c9 : huit workflows push terminés avec succès, vérifiés via GitHub Actions (Home V2 47156467216, Android 47156466994, régression 47156467429, récitation 47156466956, hors ligne 47156467072, Mushaf navigateur 47156467164, éditions 47156467225, dépendances 47156467207).
- Restent à vérifier : persistance des préférences, connexion simulée et reprise Coran en conditions réelles. Aucun test physique ni fusion effectué.

### Blocage Android constaté sur téléphone
- Capture utilisateur du 3 décembre : ancien accueil, absence de navigation basse et de compte à rebours.
- MainActivity.kt charge https://demirerol35-max.github.io/Denn-one/vision.html, sans sélectionner la branche review/home-v2. La compilation Android ne prouve donc pas le déploiement de cette branche sur Pages.
- Vérifier la source de publication Pages et prévoir une prévisualisation isolée ou un déploiement validé avant de déclarer l'APK conforme. Préserver origine OAuth, stockage local, service worker et bridge natif. Aucune fusion ni modification de l'origine effectuée.


## 2026-12-04 — Home visual V3
Branche review/home-visual-v3, non fusionnée. Commits d67e794, a400e1f, 6ede30c, 9368af8, 0bcec2b, d31a5d6, 3735014 : lisibilité mobile, dialogues indépendants, pictogrammes SVG, catalogue de 65 entrées en cinq langues, distinction des accès existants et prévisionnels, navigation basse et surfaces de prière. Les maquettes conversationnelles ne constituent pas des captures réelles. À vérifier : rendu Android, contrastes et palettes, navigation retour et focus, traductions, horaires et compte à rebours, absence de régression Tilawa/Mushaf/offline. Aucun test ni compilation V3 confirmé. Ne pas fusionner avant validation.


## 2026-12-04 — Home Visual V3 checkpoint
- 113 daily reflections in five languages (565 texts); 252 remaining. Editorial review pending.
- CSP hashes regenerated in 2024360; seven workflows passed, Home V2 browser tests still used obsolete details selectors.
- 28fec87 updated browser tests for universe dialogs and focus restoration; Home V2, full regression and intelligent recitation workflows all passed on that commit. Other five passed on 2024360, not rerun on test-only commit.
- Next: append reflections in batches, regenerate CSP hashes whenever inline scripts change, verify CI before further changes. Physical Android visual acceptance and merge remain pending.

## 4 décembre 2026 — reprise depuis cbaad1d
- Nouvelle copie propre sur review/home-visual-v3 ; 142/142 tests Node passent localement.
- Extraction sans modification des 113 pensées vers home-reflections.mjs ; premier lot de 63 pensées originales FR/EN/TR/DE/AR ajouté (176 au total). Intégration de cette source unique après achèvement des 365 entrées.
- Anomalies repérées : deux sources de messages concurrentes ; la carte V3 des fêtes ignore l’ajustement hégirien ; APK charge la version Pages et non la branche.
- Aucun changement des moteurs Tilawa, microphone ou Mushaf. Suite : 189 pensées, intégration, CSP, rendu mobile, huit workflows et APK.
- Lot 2 : 239 pensées disponibles dans la nouvelle source, avec 63 textes supplémentaires sur la famille et les échanges respectueux. 126 restent à rédiger. Les 113 entrées originales sont conservées dans le même ordre.
- Lot 3 : 302 pensées rédigées en cinq langues ; entraide, travail collectif, ressources et respect des lieux. Dernier lot de 63 en cours. Les sauvegardes GitHub utilisent le connecteur authentifié, le push shell ne disposant pas d’identifiants.
- Catalogue terminé : 365 pensées originales, 1 825 textes, sans citations religieuses attribuées. Vérification automatique : 365 textes uniques par langue, cinq traductions pour chaque entrée, conservation exacte des 113 premières entrées.
- home-daily.mjs et la carte V3 utilisent désormais la même source ; ancien générateur combinatoire retiré. Catalogue et module de carte mis en cache hors connexion (shell v32).
- Carte des fêtes V3 alignée sur le calendrier configuré et son ajustement ; actualisation au changement de jour. CSP régénérée (54 scripts inline, politique stricte conservée).
- Validation visuelle et nouveaux tests de régression en cours ; aucune fusion.

### Validation des pensées et finition visuelle V3
- Huit workflows push vérifiés réussis sur 3cc64b0 : Android 47432455666, Home 47432455749, régression 47432455671, récitation 47432455657, Coran hors ligne 47432455654, Mushaf navigateur 47432455684, éditions 47432455647, dépendances 47432455602.
- Finition locale : horloge lisible en mode clair/sombre et palettes, en-tête compact sans recouvrement, pensées affichées une seule fois, une seule carte festive avec Al-Kahf et invocations dépliables, pied de page traduit. Les options de personnalisation sont conservées ; les cartes quotidiennes suivent leurs blocs lors d’un réordonnancement.
- 144/144 tests Node et 22/22 tests navigateur passent localement : cinq langues, quatre thèmes à 320 px, rotation au minuit local, année bissextile, calendrier ajusté, navigation/focus, Coran, hors connexion réel via service worker.
- Android : numérotation de version par compilation et identification du commit source ; contrôle CSP avant compilation. La source Web reste l’origine existante pour conserver OAuth, stockage et permissions.
- Prochaine étape : huit workflows sur la finition, fusion uniquement après succès, vérification de la version publiée et récupération de l’APK. Aucun test physique du téléphone effectué.

## 5 décembre 2026 — reprise Coran depuis a892184
- Branche review/quran-reader-v1 vérifiée au commit a8921840d7c4f34adddc6fcea172eb13b309a92f. Quatre workflows déclenchés sur ce commit sont verts (récitation, régression, hors connexion, accueil) ; les quatre autres ne se sont pas déclenchés sur ce changement de test.
- Audit : trois menus encore ouverts par défaut ; absence de service Android Coran ; moteur audio Web dépendant des timers JavaScript.
- Premier jalon : sélection de sourate en haut, outils regroupés et tous repliés, commandes audio fixes indépendantes des menus. Styles limités à la rubrique Coran ; accueil V3 inchangé.
- Tests de base en cours. Les contrôles avancés et le service natif ne sont pas encore intégrés ; aucune fusion ni validation physique.
- Jalon natif : service Media3 distinct de l’Adhan, session multimédia et métadonnées par verset, file autonome, répétitions/pauses, vitesse, minuterie, sauvegarde de position, interruption explicite avant Adhan et audio focus. Canal Web restreint à l’origine et au chemin Deen One. Téléchargements explicites avec plafond de 200 Mio, annulation et fichiers temporaires atomiques. Intégration Web et validation Android encore en cours.
- Base locale : 144/144 tests Node réussis. Aucun test physique effectué.
- Jalon Web : moteur audio unique par contexte (natif sur APK, Web sur navigateur), vitesse 0,75–1,5, minuterie, reprise de position, historique local limité à 50 sourates/récitateurs, suivi de verset désactivable, lecture immersive et téléchargement explicite. Interface traduite FR/EN/TR/DE/AR. Les contrôles historiques restent utilisés pour l’entraînement vocal.
- Cache shell v33 et signatures CSP actualisés. Contrôles de courses et tests de comportement en préparation ; ces nouvelles fonctions ne sont pas encore déclarées validées.
- Tests ciblés du moteur : 9/9 réussis (répétitions, pause/reprise, annulation pendant chargement, minuterie, téléchargement, historique, validation des URL et cinq langues). Les trois récitateurs Alafasy, Husary et Sudais ont été vérifiés directement auprès de l’API du fournisseur.
- Tests navigateur ajoutés ; premier lancement local bloqué avant exécution par un binaire Chromium manquant. Configuration du navigateur en cours, aucune régression applicative conclue à ce stade.
- Correction CSP : le premier appel calculait les hashes sans les écrire. Le contrôle CI l’a détecté (échecs avant compilation et dans la régression). Régénération explicite avec `node scripts/csp-apply-hashes.mjs --write`, puis `--check` réussi. Les anciens résultats rouges ne constituent pas une validation ; attendre les relances.
- APK : ajout d’un shell Web embarqué depuis le commit compilé, servi sous l’origine HTTPS existante pour conserver OAuth et stockage. Les modèles Tilawa et le moteur ne sont pas remplacés. Notification multimédia ouvrant la rubrique Coran ; restauration native après arrêt du processus ; commandes externes limitées au transport, sans injection de playlist.
- Tests Android ajoutés pour les limites de file, récitateurs, URL, vitesse et répétitions. Validation du nouveau package en cours.
- Validation locale : 153/153 tests Node, 22/22 tests accueil V3 et 16/16 tests navigateur Coran réussis. Parcours couverts : cinq langues, commandes fixes après long défilement, immersion/Échap, zéro double audio natif/Web, reprise à la seconde, vitesse, téléchargement puis rechargement hors réseau, suppression et favoris.
- Corrections supplémentaires : pause à l’ouverture du microphone, bouton Arrêter de la notification traduit, verrou CPU borné pendant les pauses entre répétitions, minuterie choisie avant la première lecture native. Tests Mushaf réadaptés pour ouvrir les nouveaux menus après rechargement.

### Reprise après interruption Work — corrections CI
- 9fe1a1c : constante Media3 SessionError corrigée ; Android 47545982627 et régression 47545982536 réussis.
- 0419333 : blocage explicite des réponses simulées en mode hors connexion et contrôle du cache texte ; hors connexion 47546321440, régression 47546321529, accueil 47546321441 et récitation 47546321437 réussis.
- Mushaf réussi sur 3606139 (47544995137). Les résultats couvrent plusieurs commits, pas huit workflows sur une même révision. Validation complète et test physique Android, Bluetooth, écran verrouillé et Wear OS encore nécessaires. Aucune fusion.

### 5 décembre — lecture immersive
Contrôles directs phonétique/traduction et taille de texte ajoutés. Correction de la relance audio en fin de sourate. Le test de changement de langue devait accepter la confirmation des paramètres ; correction 01bb0f7. Quatre workflows verts sur ce commit : régression 47577365681, Coran hors ligne 47577365705, récitation 47577365682, accueil 47577365724. Audit Mushaf : validation SHA-256, manifeste éditorial obligatoire, cache limité à 12 pages et double page existants. Prochaine étape : navigation et ergonomie Mushaf, sans contourner les validations éditoriales. Taille de texte et lecture native restent à vérifier physiquement. Aucune fusion.

### 6 décembre — Mushaf mobile
Navigation tactile RTL raccordée (149b834), tests de direction et gestes accidentels (80cbb33), marges plein écran mobile réduites (655214e). Les huit workflows du commit 655214e sont verts, dont Android 47630125080 et Mushaf navigateur 47630125050. Accès direct aux pages et marque-pages déjà présents. Validation physique, disponibilité des éditions vérifiées et contrôles multimédia natifs restent nécessaires avant fusion.

### 6 décembre — divisions du Coran
Index Tanzil importé (f3ab7ea), navigation Juz/Hizb (a6146da), cache statique v34 (ed31a96), test navigateur sans démarrage audio (3b3609d), quarts de Hizb (e4e1b51), cohérence des données réelles (bf051bf). Deux workflows verts sur e4e1b51 et quatre sur bf051bf. Restent à tester : navigation intermédiaire et quarts dans le navigateur, index hors connexion et inclusion APK, validation éditoriale indépendante. Prochaine phase : audit des favoris, marque-pages, reprise de lecture et objectifs. Aucune fusion.


## Point de reprise — 6 décembre 2026 — suivi de lecture et Khatm
- Reprise manuelle et automatique du dernier verset distinctes, objectifs quotidiens explicites, historique 7/30 jours, graphique et calendrier mensuel.
- Programme Hafs 604 pages sur 7/15/30/60 jours, confirmation manuelle unique par page, progression persistante, date cible et rythme restant, bouton Mushaf, archivage des cycles terminés après confirmation.
- Commits de référence : 776966c, 0755446, dbe8a66, a339362, 2bba643 (sélecteurs de tests corrigés), bd4e79d, da9fa40, 404e395, 2a6a820, 4c239de.
- Sur 4c239de : quatre workflows réussis, régression générale 47644762145, Coran hors connexion 47644762179, récitation 47644762146, accueil 47644762140.
- Restent à sécuriser : atomicité de l'archivage et de la remise à zéro, identification explicite de l'édition Mushaf indépendante du texte traduit, double page, tests de date cible, sauvegarde/restauration privée. Validation physique Android et huit workflows sur une même révision avant fusion. Ne pas considérer Warsh ni les commandes multimédias physiques comme validés.

## Point de reprise — 6 décembre 2026 — recherche et suivi du Coran
- Khatm : journal de récupération (9f023d2), double page (ecd7243), édition explicite via dataset (9d7c226, e0e628b), correction DOM simulé (d753dd0), désactivation des pages déjà comptées (0d7c7e0).
- Recherche normalisée multilingue, références directes, recherche dans les sourates enregistrées ou dans les 114 sourates en ligne, annulation et délai réseau ; cache statique v35. Commits 906fd72, a9b2786, b38cfd0, fc493f8, e132475, 3438881, 17711ff, 6f7a480.
- Dictée Web Speech (dc11022), recherche par récitation Tilawa avec positions verrouillées (8487508, 7f08aef, 58c9551), résultats enrichis avec texte arabe et traduction (5605fda, f7b9c10).
- Tests de positions, fermeture et annulation du microphone simulé, dictée et cinq langues (233ff8f, 9b4d850, 63cdb4f, 590256d, 2b261b4).
- Sur 2b261b4 : régression générale 47672794072, récitation 47672794018, accueil 47672794115, Coran hors connexion 47672794017 : tous réussis.
- Restent : audit de concurrence microphone Tilawa et dictée, vérification des résultats enrichis et navigation réelle, support Web Speech Android WebView (non garanti), tests physiques audio en arrière-plan, écran verrouillé, Bluetooth, Wear OS ; validation éditoriale des éditions et divisions ; sauvegarde privée. Préparer APK de la révision actuelle et vérifier huit workflows sur une même révision avant fusion. Aucune fusion effectuée.


## 6 décembre 2026 — reprise S25 Ultra depuis dec336c
- Copie propre de la branche ; les anciens dossiers non publiés sont préservés.
- Cause identifiée dans le code : démarrage par intent interne sans MediaController, donc sans appel à onGetSession ni enregistrement de session. Ajout explicite de la session au service pour activer le suivi Media3, la notification et le premier plan.
- Lecture continue déléguée à la timeline ExoPlayer ; pause en fin de verset seulement si répétition ou intervalle demandé. Ajout de durée/position et de la commande de déplacement pour la barre de progression.
- Ce jalon est une correction en cours de validation, pas une confirmation sur appareil. Prochaines étapes : tests natifs sur émulateur, lecteur compact/extensible, cinq langues, huit workflows et APK.
- Ne pas fusionner : confirmation réelle sur le S25 Ultra requise, ainsi que contrôles Bluetooth/voiture/Wear OS.
- f9f639d publié : 168 tests Node passent ; régression GitHub 47688286810 réussie, Android 47688286851 en cours lors de ce point.
- Interface : un bouton stable Lecture/Pause, icônes SVG, titre/récitateur/verset, progression déplaçable et détails extensibles. Traductions FR/EN/TR/DE/AR, module mis en cache (v36). Contrôles historiques conservés pour la compatibilité des autres parcours.
- Premier lancement navigateur local bloqué avant les tests : wrapper Chromium installé sans exécutable. Configuration du navigateur de test en cours ; aucun résultat applicatif revendiqué pour ce lancement.

- c8e2be5 : lecteur compact sauvegardé. Android natif f9f639d compilé avec succès (47688286851). Régression, récitation, accueil et éditions réussis sur c8e2be5 ; navigateur Coran encore en cours.
- Ajout de tests instrumentés Android API 35 : ExoPlayer réel avec audio PCM local, notification avant connexion d’un contrôleur, lecture de plusieurs versets écran éteint, commandes de session, pause dans les répétitions et interruption Adhan/microphone. Exécution désormais incluse dans le workflow Android ; résultats non encore disponibles.
- Cinq parcours navigateur supplémentaires pour le bouton unique, la progression, le focus, le panneau extensible et la largeur 320 px.

- Correction de la grille du lecteur : les transports restent sur une seule ligne (hauteur compacte 152 px) ; contraste du titre et du choix de sourate amélioré. Vérification visuelle réelle en Chromium effectuée.
- 169/169 tests Node et 34/34 tests navigateur Coran passent localement, dont cinq langues, progression, focus, hors connexion, recherche vocale, historique et objectifs. CSP vérifiée.
- Le test Android passe désormais par le bridge du WebView réellement embarqué pour lancer la file, et non uniquement par un intent de test. Attente du résultat instrumenté avant livraison.

- Premier job instrumenté (47688815299) arrêté à la compilation du nouveau test : propriétés MediaMetadata/PlaybackState nullables sous API 35. Assertions explicites ajoutées ; l’APK applicatif et le lint compilaient déjà. Aucun test appareil n’a été exécuté dans ce job.
- Les huit workflows d’acceptation sont désormais déclenchés aussi par les changements Android, pour contrôler une même révision. Harmonisation des commandes externes playWhenReady et seek avec le transport interne.
- 22/22 tests navigateur accueil passent aussi localement. Sept contrôles non Android réussis sur 564ee59 ; la compilation applicative Android est réussie, le test instrumenté de cette révision contient encore l'erreur de nullabilité corrigée ensuite dans 2c147f8.
- Ajout du protocole physique `docs/quran-media-device-qa.md`. Le filtre YAML compact du workflow récitation a aussi été adapté pour inclure Android.

### 2026-12-07 — Android media checkpoint
- 866a6ef isolates instrumentation service lifecycle; eight workflows passed (Android 47711247389).
- fb141a3 embeds local emerald launcher artwork in MediaMetadata; eight workflows passed (Android 47854662447).
- 1fcfbbe tests external media keys PAUSE, PLAY and two PLAY_PAUSE toggles; all eight workflows passed, Android 47856196734. APK artifact 16074939566.
- Physical Ray-Ban Meta resume and artwork display still require verification; simulated key success is not hardware acceptance. Wear OS pause/resume previously confirmed by user. No merge. Web publication and iOS deferred at user request.


## 2026-12-08 — Bluetooth diagnostics checkpoint
- Validated revision `b9c146e1ec70dfad5cda311cb8a7091b7b6757f5`: all eight push workflows passed, Android run 48035677807, APK artifact 16156221993.
- Media3 1.5.1 restored after foreground-service failures on 1.9.4. Test isolation hardened. Local bounded media diagnostics exposed through trusted Android bridge and expanded Quran player, with refresh, clear and copy in five languages.
- Pending physical Samsung/Ray-Ban Meta test: clear diagnostics, play, pause and attempt resume using glasses, refresh and copy trace. No automatic upload. Accessory resume fix not yet confirmed. Do not merge until physical validation.


## 2026-12-08 — Physical Bluetooth validation
- Revision `c41a1b1dbefe568188285e2add78fc184e346f84`: eight workflows passed; Android run 48122589524; APK artifact 16195083206.
- User confirms Ray-Ban Meta playback works very well with experimental compatibility disabled. Physical trace shows Bluetooth KEYCODE_MEDIA_PAUSE (127), then KEYCODE_MEDIA_PLAY (126), successful playback resume, suppression 0.
- Exact cause of restored native behavior unknown. Keep Media3 1.5.1 and compatibility disabled by default; do not claim experimental fallback validated. Individual double-tap and screen-off results not separately documented in latest confirmation.

## 8 décembre 2026 — reprise depuis 1554b11
- Les huit workflows push de 1554b116a4151fde29cefd45cabdd1244e88e22e sont réussis (Android 48134529246). 174/174 tests Node passent localement.
- Défaut sauvegarde APK identifié : absence de sélecteur WebView et de prise en charge des téléchargements blob. Ajout du sélecteur système JSON et d'un canal de sauvegarde chiffrée, restreint à la page de confiance ; succès affiché après écriture effective. Validation native à venir.
- Calendriers officiels Diyanet 2026/2027 consultés : trois mois le 10/12/2026, Regaip le même soir. Moteur annuel hors connexion, sources explicites et choix de tradition en préparation. Aucune fusion.
- Moteur calendrier ajouté : règles annuelles autonomes, données Diyanet 2026–2028 et MUIS 2026–2027, nuits débutant la veille au Maghrib, deux occurrences de Miraj en 2027, cinq nuits impaires de fin Ramadan. Au-delà des données publiées : estimation Umm al-Qura signalée. Préférences de tradition et correction locale distinctes.
- Rappels : plan J-7/J-3/J-1 et Maghrib uniquement avec un horaire correspondant à la date et au fuseau sélectionnés. Aucun horaire inventé si absent.
- Sauvegarde : cache du pont de fichiers, arrêt de lecture avant restauration, rechargement du lecteur, protection contre un journal Khatm en attente ; huit tests privés réussis.
- Interface Événements : liste annuelle filtrable, cartes émeraude/or par ambiance, choix de source/tradition/décalage, sélection individuelle, contenu et invocations FR/TR/AR/EN/DE, export PNG des vœux. Carte d'accueil additionnelle sans retrait des blocs existants. Cache shell v40 et CSP à jour.
- 180/180 tests Node passent. L'interface navigateur, le pont natif de rappels et l'APK restent en validation.
- Rappels Android : canal et file séparés des prières, autorisation uniquement à l'activation explicite, restauration au redémarrage/changement d'heure/mise à jour, dédoublonnage, ouverture de la rubrique au toucher. Un seul réveil natif pour la prochaine échéance ; notifications autorisées au relais Wear OS.
- Les nuits futures sans Maghrib sont conservées comme demandes non datées en heure ; les horaires validés du fournisseur de prière les complètent lors des mises à jour natives. Pas de réutilisation d'un ancien horaire ni d'heure arbitraire. Validation Android en cours.
- Validation locale : 22/22 parcours accueil réussis. Les premiers tests Événements ont révélé un débordement à 320 px ; grille et champs corrigés. Assertions de traduction AR/DE adaptées aux noms réellement traduits. Le test d'import ouvre maintenant le menu Coran parent comme l'utilisateur.
- Ajout des tests événementiels au workflow de régression, tests unitaires Android de fuseau/dédoublonnage/rejet d'entrée et test instrumenté de notification indépendante. Partage natif des cartes PNG via FileProvider limité au dossier de cartes, sans exposer les sauvegardes.


## 8 décembre 2026 — validation CI événements et média
- Révision d404ef79011199b3b1873bc088d6dce2fb26e351 : huit workflows push réussis, dont Android 48152678632 après relance (Maven HTTP 429 au premier essai).
- Correction limitée aux fixtures et assertions du test média; moteur Media3 inchangé. Tests physiques de cette version et validation utilisateur des événements restent à effectuer.
- Ne pas fusionner avant validation utilisateur. Prochaine évolution proposée : actualités sourcées et directs autorisés, sur branche séparée, avec contrôle éditorial et cinq langues.


### 2026-12-09 — Localisation des événements et de l’accueil
- Titres des événements, options du calendrier, références coraniques et salutations adaptés aux cinq langues. Textes arabes originaux et liens des sources conservés.
- Tests ciblés ajoutés. Six workflows verts sur 02fce79 ; trois workflows déclenchés et verts sur b3bd152 (Home V2, récitation intelligente, régression complète). Ne pas assimiler ces résultats à huit workflows validés sur une même révision.
- Cache v43 pour les nouvelles traductions. Audit global, validation Android de cette révision et essais physiques encore nécessaires. Pas de fusion.


### 2026-12-09 — Notifications Android multilingues
- Couverture des dictionnaires du lecteur Coran : ffc8f56, trois workflows verts.
- Langue des notifications de prière persistée depuis le WebView de confiance (6f70ca8), dialogues d’autorisation traduits (56e56c2).
- Huit workflows verts sur 56e56c2 après relance Android 48226110234 (échec initial Maven HTTP 429). Jobs android et media-device réussis.
- Aucun changement des horaires, de Media3 ou de Tilawa. Vérifier sur appareil la langue des notifications après fermeture et changement de langue, ainsi que les dialogues. Audit global encore ouvert. Pas de fusion.


### 2026-12-09 — Widgets multilingues
- b2a0f64 / b041d8e : quatre widgets, noms de prières, dates, Qibla et rafraîchissement lors du changement de langue.
- 67b0c03 : réglages, aperçu et thèmes dans les cinq langues, direction RTL arabe.
- Huit workflows verts sur 67b0c03, Android 48254989690. Le précédent test audio de répétition avait échoué sur b041d8e ; cause non établie, relance encore en cours lors du contrôle. Aucun changement Media3.
- Contrôle physique des quatre widgets et des notifications toujours nécessaire. Pas de fusion.


### 2026-12-09 — Reprise apprentissage et mémorisation
- 91b54b2 : huit workflows verts, Android 48257673647 ; APK 16261438014. Widgets conservés, finition visuelle reportée à la demande de l’utilisateur.
- 2d5fea6, 1fe7cef : corrections personnalisation et compte ; respectivement deux et trois workflows verts. 21bb69c : tests supplémentaires de localisation récitation.
- ee62801 : libellés de versets similaires et sélection de sourate du programme de révision traduits dans les cinq langues, CSP recalculée ; cache hors ligne actualisé ensuite.
- Validation CI des nouvelles modifications en attente ; audit des rubriques apprentissage et examens à poursuivre, puis actualités vérifiées et directs autorisés sur branche séparée. Media3, Tilawa et microphone inchangés. Pas de fusion.


### 2026-12-09 — Retour dynamique de récitation multilingue
- Reprise vérifiée sur 34c5223 : régression générale 48264930308 réussie ; huit workflows sur 91b54b2 consignés au jalon précédent.
- 8581cb4 : 16 remplacements ciblés des messages Tilawa codés en français (initialisation, microphone, téléchargement, position, erreurs, fin de séance et reprise), utilisation du dictionnaire FR/EN/TR/DE/AR, actualisation lors du changement de langue, libellés de signalements traduits. Les 53 signatures CSP recalculées et vérifiées par rapport à la politique complète ; aucune modification du moteur Tilawa, du microphone, de Media3 ou des widgets.
- 194a591 : test de régression de couverture des messages dynamiques ajouté ; a035ac4 : cache shell v45. Tests CI non encore intégralement terminés. Sur 8581cb4, éditions et dépendances réussies, six autres workflows en cours lors du contrôle.
- Suite : vérifier les résultats CI et le comportement réel dans les cinq langues. Auditer ensuite les examens (contradiction possible entre la promesse de masquage jusqu'au bilan et la révélation progressive des mots), les consignes commence/continue, puis le partage de bilan à distance. Ne pas modifier le moteur vocal ni fusionner avant validation. Widgets visuels reportés.


### 2026-12-09 — Masquage et consignes des examens
- Validation du jalon précédent : huit workflows push réussis sur 8581cb4, dont Android 48319150321. Trois workflows sur 194a591, six sur a035ac4, et régression 48319290450 sur 5436b8c également réussis.
- 7636aa7 : les modes examen autonome et avec enseignant n'affichent plus les mots reconnus ni les signalements détaillés avant la fin ; l'indice du mode plein écran reste réservé à la mémorisation. Mode et sélection du passage verrouillés pendant l'examen puis restaurés. Le verset d'amorce Continue est montré et conservé dans le bilan, sans compter dans le score. Les positions hold/spanHold sont ignorées et les erreurs de plage traduites. CSP 53 hashes vérifiés. Tilawa, microphone, Media3 et widgets inchangés.
- d09de89 : assertions de câblage UI ; 6894b82 : test du score et de la persistance du verset d'amorce dans les deux modes ; a1d849c : cache v46.
- Sur 7636aa7 : deux workflows réussis, six en cours au moment de ce point. Tests ajoutés non encore confirmés. Vérification navigateur et physique nécessaire ; masquage d'interface local, pas un dispositif anti-triche sécurisé ni un examen à distance authentifié.
- Suite : vérifier CI, tester les parcours réels commence/continue/aléatoire et le bilan, puis développer le partage à distance explicite et privé. Pas de fusion.


### 2026-12-09 — Contrôle de non-régression Android avant partage à distance
- Huit workflows de 7636aa7 réussis ; tests supplémentaires d09de89 et 6894b82 (trois workflows chacun) réussis. Régression générale du journal 887a1b4 réussie.
- Sur a1d849c, cinq workflows réussis et Android 48323064187 en échec : compilation applicative réussie, test instrumenté repeatGapCanBePausedAndAdhanInterruptionDoesNotRestartPlayback arrêté sur le délai de démarrage. Le snapshot terminal montre playing=true, reason=gap, duration=4000, position=4001 ; ces valeurs satisfont le prédicat de démarrage. Hypothèse de délai CI, non preuve d'absence de défaut natif.
- Relance du seul job en échec demandée (succès de la requête ; résultat en attente). 1d4e919 : contrôle de polling effectué aussi au seuil de délai et délai de démarrage froid WebView augmenté de 15 à 30 s, assertions de lecture, pause, reprise et interruption inchangées. Aucun changement de Media3, Bluetooth, Tilawa, microphone ou widgets.
- Suite : vérifier relance et CI du nouveau commit avant développement du partage privé des résultats et examens à distance. Ne pas fusionner ni déclarer l'APK validé à ce stade.


### 2026-12-09 — Base des examens à distance
- Révision 1d4e919 : sept workflows non Android réussis, job Android et media-device 48324608044 réussis. La relance de l'ancienne révision a1d849c a échoué avant test sur HTTP 429 Maven (kotlin-bom 1.8.0), distinct de l'échec de délai précédent.
- Nouvelle branche review/remote-exams-v1 créée depuis 6103ecb pour isoler le développement. a605144 : fonctions de création, export et import de consignes JSON avec identifiant aléatoire 128 bits, vérification de la sourate et du passage sur le texte chargé, modes commence/continue/aléatoire, rapprochement du résultat avec la consigne. Bilan minimisé (score indicatif, progression, coordonnées des erreurs confirmées), sans audio, nom, e-mail, notes privées, date ni historique complet. Taille limitée à 32 768 caractères et validation des champs/coordonnées.
- f7fb636 : trois tests couvrant export/import, trois consignes, exclusion des données privées, rejets de paquets incohérents. CI de cette nouvelle branche à vérifier.
- Limites : format JSON non chiffré, non signé ; aucune authentification de l'enseignant ou intégrité contre falsification. Les fonctions ne sont pas encore reliées à l'interface ni aux notifications. Aucun partage automatique ni transfert réel.
- Suite : vérifier CI, associer durablement la consigne à la séance réelle (pas seulement rapprochement de plage), concevoir interface et traductions des cinq langues, import/export natif et web avec consentement explicite et avertissement de confidentialité, puis test complet sur deux appareils. Pas de fusion. Widgets et moteur audio inchangés.


### 2026-12-09 — Liaison consigne/séance et dictionnaire distant
- f7fb636 : trois workflows réussis (récitation 48325796784, régression 48325796896, accueil 48325796823). Journal 97d899e : régression 48325864410 réussie.
- 7167f1f : startRemoteAttempt valide la consigne sur la sourate chargée et choisit le départ une seule fois ; une copie de la consigne est associée à la séance dès sa création, conservée dans son résultat et son historique. L'export refuse une séance sans consigne liée ou une consigne différente même si le passage correspond. Ce contrôle local ne constitue pas une preuve cryptographique.
- b44376a : adaptation des tests d'échange et deux nouveaux tests de liaison, persistance, refus de consignes différentes et tirage unique. ecaaf6e : 16 nouveaux libellés FR/EN/TR/DE/AR pour l'interface et les avertissements de confidentialité ; 80 textes.
- Derniers workflows encore en cours au moment de ce point. Interface non raccordée, cache et tests navigateur à faire. La branche principale de validation review/quran-reader-v1 reste inchangée ; pas de fusion.
- Suite : écran élève/enseignant, création et import de consigne à partir de la sourate chargée, utilisation de startRemoteAttempt par le démarrage Tilawa, partage explicite du bilan lié, lecture du bilan reçu, avertissement non chiffré/non authentifié, cache, CSP et vérifications. Aucune modification du moteur audio ou des widgets.


### 2026-12-09 — Interface des examens à distance
- b44376a : trois workflows réussis ; ecaaf6e : deux workflows réussis. Aucun workflow retourné pour le journal 217ec44.
- 3fcaf98 et b2f2802 : interface locale repliable, choix du passage et de la consigne sur la sourate déjà chargée, génération/import du texte, partage explicite (Web Share si disponible ou copie manuelle), lecture du bilan et avertissement non authentifié/non chiffré. Traductions FR/EN/TR/DE/AR, RTL arabe, design hérité émeraude/or. Pas d'envoi automatique.
- 1f5c2e4 : raccordement au démarrage Tilawa existant avec startRemoteAttempt, consigne consommée une fois au démarrage, bilan partageable depuis l'historique seulement pour une séance liée, sans remplacer le moteur ni le microphone ; 53 hashes CSP vérifiés. Deux workflows réussis et six en cours au contrôle.
- a3748ef : cache shell v47, nouveau module inclus hors connexion (Android Gradle inclut les modules racine *.mjs). 7f20524 : parcours navigateur avec fixture Tilawa, création/import, masquage, arrêt, partage et lecture du bilan. Résultats CI non encore connus.
- Limites : consigne sélectionnée en mémoire, à réimporter après rechargement ; la sourate correspondante doit être chargée avant import. Aucun chiffrement, signature, serveur ou vérification d'identité ; la fonctionnalité est un échange asynchrone de texte, pas un examen en visioconférence. Partage natif et fonctionnement physique Android non validés.
- Suite : vérifier CI et corriger les anomalies, tester cinq langues à 320 px et hors connexion, persister les consignes si nécessaire avec contrôle de confidentialité, étudier chiffrement authentifié et procédure de confiance, puis validation sur deux appareils. Pas de fusion. Widgets et moteur média inchangés.

### 2026-12-09 — Chiffrement facultatif des examens
- Huit workflows de 1f5c2e4, six de a3748ef, trois de 7f20524 et régression 8d998e1 réussis. Une révision intermédiaire f38d420 contenait déjà le module AES-256-GCM et ses traductions ; deux workflows réussis. Création redondante refusée par GitHub, fichier existant conservé.
- 6a1cc1f : raccordement de la clé aléatoire 256 bits à l'interface, chiffrement et déchiffrement des consignes et bilans, clé non persistée, effacement à la sortie, contrôle des opérations concurrentes. Sans clé, échange en clair explicitement indiqué. 0d19cf7 : cache v48. df49caa : test navigateur de clé correcte/incorrecte et absence de clé dans le paquet.
- CI des nouveaux commits à confirmer. Limites : identité non authentifiée, clé à transmettre séparément, aucune preuve de résultat honnête ; partage natif et deux appareils à tester. Vérifier également focus du texte après opération asynchrone et absence de rétrogradation involontaire vers le clair. Pas de fusion ; Tilawa, microphone, Media3 et widgets inchangés.


### 2026-12-09 — Prévention des exports accidentels en clair
- 6a1cc1f, df49caa et bf0de96 : tous les workflows déclenchés réussis. 0d19cf7 : cinq réussis, job Android compilation réussi mais media-device 48332580490 bloqué avant instrumentation par Maven HTTP 429 (kotlin-bom 1.8.0). Relance du job défaillant demandée ; en cours.
- a615ea8 : attribut encrypted facultatif associé à la consigne et conservé dans la séance/historique, contrôle de correspondance. 3a713f7 : import de consigne protégée en clair refusé, export du bilan et import de résultat protégés refusés sans enveloppe/clé appropriée, création transactionnelle, sélection du texte après opération. c7c0bfd : avertissement cinq langues.
- bc56cf1 : bouton générique d'export texte masqué pour les nouveaux résultats protégés ; 53 signatures CSP vérifiées. 261bc10 : ouverture du panneau de partage et effacement du texte ancien avant export.
- aaca05e et b0bf6ab : tests de persistance et de refus de partage en clair lorsque la clé a été effacée, puis partage chiffré avec clé. 87d78e7 : cache v49.
- CI nouveaux commits à confirmer. Limites : anciens résultats créés sans attribut encrypted ne sont pas rétroactivement identifiables ; historique local et sauvegardes distincts du chiffrement des échanges ; clé non persistée, identité non authentifiée. Pas de preuve anti-triche ni de validation physique. Pas de fusion. Suite : vérifier CI, revoir ergonomie/mobile/RTL, tester échanges réels et examiner la sauvegarde privée.


### 2026-12-09 — Ergonomie mobile des examens à distance
- bc56cf1 : huit workflows réussis. b0bf6ab : trois réussis, journal 2da7111 : régression réussie. Relance Android 48332580490 réussie (deux jobs).
- Cache v49 87d78e7 : cinq workflows réussis, media-device du run 48348603532 réussi ; compilation Android bloquée par HTTP 429 Maven kotlin-bom 1.8.0. Relance du job défaillant demandée, sans modifier Media3 ou dépendances.
- aba91f1 : douze nouvelles clés de traduction FR/EN/TR/DE/AR. dfc5632 : groupes enseignant, échange sécurisé, élève, bilan ; cibles tactiles 44 px, grilles adaptatives, indication de la sourate, copie explicite avec fallback sélection manuelle. edfd92a : groupes accessibles, direction RTL/LTR et rafraîchissement du statut de la sourate.
- 9569ed2 : tests navigateur à 320 px dans les cinq langues, direction des clés et taille des boutons, copie manuelle en cas de refus du presse-papiers. 14f47de : cache v50. Nouveaux tests en cours, non encore validés.
- Pas de fusion. Chiffrement d'échange et garde-fous précédents conservés, pas de modification de Tilawa/microphone/Media3/widgets. Identité des participants non authentifiée ; consigne active non persistée ; pas encore de validation physique. Suite : vérifier CI, corriger tout débordement constaté, examiner sauvegarde privée et persistance volontaire des consignes, puis test réel sur deux appareils.


### 2026-12-09 — Reprise volontaire d'une consigne à distance
- Relance cache v49 48348603532 : les deux jobs Android et media-device sont réussis. Refonte mobile déjà présente sur f3e00ed (régression réussie). Tests 9569ed2 : accueil et régression réussis, récitation en cours. Cache v50 : quatre workflows réussis, deux en cours.
- d2e1481 : API locale explicite de sauvegarde, lecture et suppression d'une consigne, champs autorisés seulement. a3a841b : huit libellés de conservation dans les cinq langues. be0aaaa : boutons de sauvegarde volontaire, reprise et suppression ; validation de la sourate chargée et effacement de la clé lors de la reprise. La consigne locale n'est pas chiffrée, avertissement explicite ; aucun enregistrement automatique ni sauvegarde de la clé.
- fc9232f et 263fc28 : tests unitaires et navigateur, dont reprise après rechargement et refus de partage protégé sans clé. 361f5ff : cache v51. CI de ces modifications non encore confirmée.
- Limites : une seule consigne locale, distincte de l'archive privée chiffrée ; les données de passage sont en clair sur l'appareil si l'utilisateur choisit de les conserver. Vérifier la cohérence d'une ancienne consigne sauvegardée si le mode de protection change ensuite, les tests mobiles et la sauvegarde privée. Pas de fusion ni validation physique. Tilawa, microphone, Media3 et widgets non modifiés.


### 2026-12-09 — Sauvegarde privée de la récitation et des examens
- 9569ed2, 14f47de, 263fc28, 361f5ff et 01093de : tous les workflows déclenchés réussis, dont Android v50/v51. Point stable de référence 01093de.
- dc052b9 : sérialisation canonique et bornée de l'historique de récitation et de la consigne conservée, liste stricte de champs, conservation des notes pédagogiques et du marqueur de protection, rejet d'historique invalide. 675c0c6 : raccordement à la sauvegarde Coran chiffrée existante et validation des entrées avant écriture ; anciennes archives sans ces clés laissent les données existantes intactes.
- 660601a : avertissement sur le contenu des archives dans les cinq langues, y compris les notes et l'exclusion des clés d'échange. 7f31de4 : tests de chiffrement/restauration, mauvais mot de passe, absence de champs secrets, compatibilité ancienne et rejet sans écriture partielle. 82f908c : cache v52.
- CI de ces commits à confirmer. Limites : archive chiffrée avec mot de passe existant, mais historique/consigne restaurés en clair localement ; notes libres incluses et susceptibles de contenir des informations personnelles saisies par l'utilisateur. Clé d'échange non sauvegardée en tant que champ. Taille maximale de l'archive inchangée (500 Ko de données utiles), échec explicite si dépassée. Pas de migration automatique ni de fusion. Vérifier les tests et la cohérence du marqueur de protection lors d'une nouvelle exportation de consigne, puis validation sur deux appareils. Tilawa, microphone, Media3 et widgets inchangés.


### 2026-12-09 — Derniers contrôles de cohérence des examens
- 7f31de4 : tests de sauvegarde et régression réussis ; abfd656 : régression réussie. Cache v52 82f908c : cinq workflows réussis, APK compilé, mais test instrumenté EventRemindersTest en échec (assertion sans détail) dans 48359945061. Les tests de lecture média n'ont pas signalé d'échec. Relance du job défaillant demandée ; résultat encore en cours.
- d1fcfcb : test Android des notifications plus diagnostique, attente de fin de commande de permission, interrogation bornée de notification réellement visible et contrôle du marqueur de livraison ; vérification anti-duplication maintenue. Aucun changement de la logique native des rappels.
- 5849f89 : le passage d'une consigne en clair à une consigne protégée génère un nouvel identifiant. Les bilans et la consigne locale éventuellement sauvegardée restent associés à l'ancien examen, sans modification silencieuse. 005fdab : message explicite FR/EN/TR/DE/AR. ca1ab25 : test navigateur de changement d'identifiant et conservation du brouillon original. 7d5e266 : cache v53.
- CI des nouveaux commits à confirmer ; pas de fusion. Vérifier en priorité les résultats Android, puis validation sur deux appareils, échange chiffré consigne/bilan, restauration de sauvegarde, lecture hors ligne, et parcours mémoire/examen. Ne pas annoncer une validation physique ni une authentification des participants. Aucun changement des widgets, de Tilawa ou de Media3.


### 2026-12-09 — Candidat V53 et recette physique
- d1fcfcb : huit workflows réussis. ca1ab25 : trois réussis. 7d5e266 : six réussis dont Android 48361483428. 2cf4adc : régression réussie. Relance Android V52 48359945061 : deux jobs réussis.
- Artefact Android debug V53 vérifié dans GitHub : deen-one-android-debug, ID 16312382034, non expiré. Téléchargement via https://github.com/demirerol35-max/Denn-one/actions/runs/48361483428 ; pas de publication Play Store.
- Comparaison avec review/quran-reader-v1 : 54 commits d'avance, aucun retard, 14 fichiers modifiés/ajoutés, avant la documentation de recette. Aucun changement de code natif Media3 ni de widgets.
- a733bc0 : docs/remote-exams-validation.md, procédure d'installation prudente, liste de recette réelle sur deux appareils et critères de fusion. PR brouillon #22 ouverte vers review/quran-reader-v1 : https://github.com/demirerol35-max/Denn-one/pull/22. Aucune fusion.
- Reste : recette utilisateur réelle (microphone, écoute verrouillée/Bluetooth, échange entre deux appareils, restauration et notifications). Ne pas assimiler les fixtures à un test physique, ni le chiffrement à une authentification. Suite : après validation, fusion contrôlée ; les autres rubriques peuvent être préparées sur des branches séparées sans toucher au candidat V53.


### 2026-12-09 — Découvrir et s'informer, première version
- Priorité réaffirmée par l'utilisateur : actualités et contenus vivants à l'accueil avant les invocations. Branche review/discover-news-v1 créée depuis 2aece78 ; le candidat V53 et la PR brouillon #22 restent inchangés.
- 3e177d4 : catalogue éditorial FR/EN/TR/DE/AR, deux publications SPA vérifiées (2 décembre https://spa.gov.sa/en/N2741717 et 29 novembre https://spa.gov.sa/en/w2738818, toutes deux sur le T2 2026), séparation date de publication/période observée, vieillissement automatique après 14 jours, liens HTTPS sur domaines autorisés, deux pistes de réflexion coranique tournantes (49:13 et 2:286, non présentées comme traductions littérales). Pas de fausses actualités du jour.
- Diffusions : Aloula officiel https://aloula.sba.sa/en/live/quran vérifié pour La Mecque ; lien vers l'accueil officiel pour sélectionner la chaîne Sunna de Médine, URL directe non confirmée. Source SPA https://www.spa.gov.sa/fr/N2354573 confirme les deux chaînes. Aucun statut de lecture en temps réel revendiqué ; liens externes volontaires, pas d'intégration vidéo ni de retransmission sans autorisation.
- 35f59e0 et 0ed3625 : rail horizontal compact, cartes émeraude/or, navigation manuelle/tactile, liste d'actualités repliable, sources et dates, raccourci vers événements existants. 77c5073 : intégration via module externe, scripts en ligne inchangés. 04102a4 : tests unitaires des domaines/dates/langues. eae51c9 : cache v54.
- Limites : catalogue éditorial statique de départ, actualisation automatique des dates/rotation locale mais pas de récupération automatique de nouveaux articles ; deux sources d'articles encore du même éditeur, pas de hadith quotidien ni de bibliothèque complète de connaissances. Pas de flux vidéo intégré, pas de défilement automatique, pas de tests réels. Prévoir sources diversifiées, procédure de validation régulière, affichage hors ligne, tests navigateur et CI, contenu quotidien plus riche. Ne pas fusionner avant validation. Widgets et moteur Coran inchangés.

### 2026-12-09 — Communauté Deen One
- L'utilisateur valide le principe d'une page de publications des utilisateurs, gratuite et distincte des actualités vérifiées. Cahier des charges initial : docs/community-roadmap.md. Actualités en priorité, puis reprise de la feuille de route (duas et invocations) ; communauté à planifier comme chantier séparé. Aucun service activé, aucune fusion. Protections et modération obligatoires avant ouverture publique.


### 2026-12-09 — Actualités, hadiths et défilement
- 77c5073 : huit workflows réussis ; eae51c9 : six réussis dont Android ; 1a15ead : trois réussis, tests mobile et dates inclus.
- Communauté, dons facultatifs et partenariats enregistrés dans docs/community-roadmap.md (3d5460b), sans activation de collecte.
- f93bf11 : publication SPA du 8 décembre sur Quba (https://www.spa.gov.sa/en/N2746299), deux résumés du sens de hadiths sahih vérifiés (https://sunnah.com/bukhari:1 et https://sunnah.com/muslim:2699a), agenda UNESCO du 18 décembre (https://indico.un.org/event/1024479/overview), distinct des nouvelles datées. Cinq langues.
- 78da3d1 : cartes hadith et culture, rotation volontaire toutes les neuf secondes lorsque visible, arrêt pendant interaction, lecture de la liste, arrière-plan ou mouvement réduit. Tests actualisés 98139a9 et 30d2240. Cache v55.
- Limites : deux hadiths tournants seulement, trois articles, un rendez-vous culturel ; les nouveaux articles ne sont pas encore récupérés automatiquement. Rotation opt-in et non persistée. URL directe Médine non confirmée (lien officiel conservé). CI des nouvelles modifications à vérifier ; pas de fusion. Suite : flux éditorial révisé et actualisé, renouvellement sécurisé, catalogue plus riche et sources diversifiées.


### 2026-12-09 — Catalogue éditorial actualisable indépendamment de l'APK
- 3263bfd : data/discover-news.json, révision 1, trois articles existants. README et MainActivity confirment l'hébergement Pages main et le chargement du site officiel dans Android. Aucun déploiement main réalisé.
- 88e56f6 : chargeur du catalogue public même origine, délai 8 s, taille 256 Ko, maximum 80 articles, cinq langues obligatoires, sources autorisées, dates vérifiées, refus des doublons et des retours en arrière, conservation locale du dernier catalogue valide. Retrait possible par nouvelle révision vide. 8e75148 et 090df5d : actualisation au démarrage, toutes les six heures en activité, retour en ligne et bouton manuel, statut localisé. Cache v56 1f80398 : module statique uniquement, JSON dynamique hors cache service worker.
- 1f074b3 / 2e549d3 : tests de schéma, refus des données invalides, hors connexion, retrait et anti-rollback ; 4a6f766 / 318379f : test navigateur de mise à jour sans redémarrage. 236f30a / 2c9d7f9 : documentation docs/news-editorial-process.md.
- Tests V55 vérifiés partiellement en début de session ; nouveaux workflows à confirmer. Limites : publication manuelle après revue éditoriale ; pas de récupération automatique de nouveaux articles externes, pas de déploiement de la branche ni de promesse de véracité automatique. Le catalogue reste public sans données personnelles. Suite : vérifier CI, diversifier les sources et enrichir le catalogue avec des contenus vérifiés, puis préparer l'automatisation de la veille éditoriale. Aucune fusion.


### 2026-12-09 — Enrichissement des contenus quotidiens
- V56 1f80398 : les six workflows sont verts, dont Android 48369739165. 1f074b3 et 318379f : trois workflows verts chacun ; d83bb9d : régression verte. V55 48369126595 : media-device réussi ; compilation bloquée par HTTP 429 Maven kotlin-bom, relance demandée. Aucun changement de Media3.
- 1fde726 : sept pistes de réflexion coranique (49:13, 2:286, 94:5-6, 20:114, 16:90, 17:23, 39:53), sept hadiths référencés (Bukhari 1, 6464, 12, 6018 ; Muslim 2699a, 2588, 2593). Sources Quran.com et Sunnah.com consultées, résumés du sens et non citations littérales. Quatre faits culturels vérifiés : calligraphie arabe https://ich.unesco.org/en/RL/arabic-calligraphy-knowledge-skills-and-practices-01718 ; Hüsn-i Hat https://ich.unesco.org/en/decisions/16.COM/8.B.43 ; Fès https://whc.unesco.org/en/list/170 ; journée de la langue arabe https://www.un.org/en/observances/arabiclanguageday. FR/EN/TR/DE/AR.
- dad7426 : carte « Le savais-tu ? » sur l'accueil, rotation indépendante et lien source. 67636a6 et 8ca10a0 : tests de rotation hebdomadaire, domaines et mobile. 0419999 : cache v57.
- Limites : sept jours de contenu religieux et quatre jours de faits culturels avant répétition ; aucune validation religieuse indépendante des résumés/traductions ; les trois actualités datées restent du même éditeur SPA. La veille éditoriale automatique, les illustrations et le direct intégré restent à traiter. Nouveaux tests à confirmer. Aucune fusion, aucune publication main, aucun changement des widgets. Communauté/dons/partenariats restent planifiés.


### 2026-12-09 — Sources diversifiées et traçabilité
- Branche reprise à 67636a6 : le catalogue actualisable et les sept hadiths/sept versets ainsi que quatre découvertes UNESCO/ONU sont déjà présents. V55 : tests d'accueil corrigés sur 30d2240 (3/3), cinq workflows cache réussis et Android encore en cours lors du contrôle.
- d31e6e2 : nouveau contenu culturel sur l'inscription des savoir-faire pakhlava/baklava en 2026 (UNESCO, Turquie et Azerbaïdjan, décision 21.COM 7.b.37 ; https://ich.unesco.org/en/RL/artisanal-knowledge-and-cultural-practices-of-pakhlava-baklava-02411), sans inventer de date de publication.
- 1d8277a et cb9c739 : domaine officiel UNESCO autorisé et révision 2 du catalogue, quatrième article sur le programme patrimoine/climat au Yémen annoncé le 25 novembre (https://www.unesco.org/en/articles/unesco-and-european-union-announce-eur10-million-programme-combining-climate-action-and-heritage). Publication datée distincte du lancement du programme ; pas d'actualisation fictive. Article disponible dans le catalogue distant, pas dans la copie embarquée de secours.
- 4c53e26 et e0f2fba : présentation de la période concernée et date de consultation, tests navigateur adaptés à la révision 2. Cache V58. CI à vérifier, pas de fusion ni publication Pages. Le client actualise le catalogue automatiquement, mais la revue et publication de nouveaux articles restent humaines ; prévoir un contrôle de publication automatisé et une veille éditoriale régulière.


### 2026-12-09 — Contrôle automatisé de publication éditoriale
- e0f2fba : 3/3 workflows verts, résout l'échec accueil de 67636a6. V58 8a12f2a : 6/6 verts dont Android 48383628295. 54b4ca4 : régression verte.
- 2d46c76 : script de validation éditoriale, champs stricts, taille UTF-8, liens canoniques, cinq langues, date civile Paris, comparaison de révision avec commit Git de base ; retrait par catalogue vide et révision supérieure. d2f44d5 et a9f0927 : tests indépendants et validation du fichier réel. 651e4b6 / ff53d7b : raccordement au workflow de régression existant (lecture seule), récupération de l'historique Git, échec si catalogue supprimé.
- Aucun changement applicatif ni de cache ; V58 conservé. Pas de nouveau contenu publié sur main, aucune fusion. Contrôle structurel uniquement, pas de validation journalistique automatique. CI des nouveaux commits à confirmer. Prochaine étape : renforcer la revue des sources et enrichir les contenus quotidiens, puis vérifier l'expérience de lecture réelle et les directs autorisés.


### 2026-12-09 — Recherche et archives des actualités
- Cache V58 8a12f2a : 6/6 workflows verts, Android compris ; e0f2fba : 3/3 ; 54b4ca4 : régression verte. Échec accueil antérieur 67636a6 dépassé par les validations suivantes.
- Contrôle éditorial strict déjà présent sur la branche à la reprise (2d46c76 et d2f44d5) : révision croissante, dates, schéma, refus des champs inattendus, liens de suivi et caractères directionnels. Ne pas confondre ce contrôle de format avec une vérification des faits ; intégration CI complète à confirmer.
- 6717d00, 29e6b09, e822f31, 325dddb : recherche locale multilingue et filtre toutes/récentes/archives, état de recherche conservé lors des changements de langue ou de date. Aucun appel réseau associé à la recherche. 2035601 : normalisation des accents après casse locale pour le turc. d0c88af : tests navigateur. eed03f7 : cache V59.
- CI V59 et nouveaux tests à confirmer. Aucune fusion ni publication Pages. Recherche du lien direct officiel de Médine : la page Aloula est accessible, mais l'URL de chaîne spécifique et l'autorisation d'intégration ne sont pas confirmées. Maintenir le lien externe officiel. Suite : finaliser le contrôle CI de publication, la veille éditoriale et les illustrations autorisées.


### 2026-12-09 — Illustrations de l'accueil, V60
- V59 eed03f7 : 6/6 workflows verts, Android 48393835125 compris. d0c88af : 3/3 verts ; ffe07b0 : régression verte.
- Test réel utilisateur : lunettes Bluetooth envoient des commandes Pause (key 127) même pour la reprise ; l'option existante de compatibilité permet la reprise. Ne pas modifier Media3 ni imposer le réglage aux autres utilisateurs. Persistance du réglage à vérifier physiquement.
- d4f7fc1 : huit pictogrammes vectoriels originaux et locaux, sans images tierces ni téléchargement (Mecque, Médine, verset, hadith, connaissance, culture, actualités, événements). Schématiques, non photographiques, ne représentent pas un événement réel ou un direct.
- 803824b : montage dans le rail existant ; eef276e : styles émeraude/or, focus visible, dimensions adaptatives. 7275f3c : tests de présence des illustrations, accessibilité et chargement hors ligne. 7297826 : cache V60 incluant discover-art.mjs.
- Nouveaux tests à confirmer. Aucune fusion, aucune publication. Le moteur Coran, Bluetooth, les widgets et l'authentification restent inchangés. Suite : vérifier les tests et la qualité sur appareil, préparer la veille éditoriale ; photos et directs intégrés seulement après vérification de droits et disponibilité.


### 2026-12-09 — Veille éditoriale et catalogue révision 3
- V60 7297826 : accueil, régression complète et Mushaf validation verts lors du premier contrôle ; Android, Coran hors ligne et récitation encore en cours. L'échec accueil de 7275f3c est dépassé par le résultat vert de l'accueil V60.
- f023928 : cinquième article du catalogue, musée du Coran de Hira, supports anciens d'écriture (SPA, 8 décembre https://spa.gov.sa/en/w2746363, consulté le 9 décembre). Résumés originaux dans les cinq langues. Révision 3, aucune modification du secours embarqué ; 118d421 adapte les attentes navigateur. Pas de nouvel APK nécessaire pour le catalogue distant une fois déployé.
- 03c2c7c : rapport local de fraîcheur et de sources à consulter, seuil de revue 7 jours et alerte si moins de 2 actualités récentes ; tests 7c9d769. ef7d0a2 : workflow en lecture seule, rapport GitHub Actions, exécution sur modifications et planification 06:17 UTC (quotidienne uniquement après fusion sur la branche par défaut). Pas de récupération automatique des articles ni de publication automatique. Conditions de syndication UNESCO/WHC vérifiées et respectées par l'absence de syndication.
- Aucun changement des modules applicatifs, cache V60 inchangé. CI et résultat du workflow de veille à contrôler. Aucune fusion, aucun déploiement Pages. Suite : recette et validation de la rubrique, puis duas et invocations ; droits et disponibilité du direct intégré restent à vérifier.


### 2026-12-09 — Candidat V60 et recette utilisateur
- V60 7297826 : régression complète, Mushaf, accueil et récitation verts. Coran hors ligne 48395356128 : 33/34 tests navigateur réussis, échec de création de contexte Chromium (signal 11), relance des jobs en échec demandée. Android 48395356494 : compilation réussie, media-device en cours au contrôle. Artefact debug vérifié ID 16331665134, non expiré. Rapport éditorial 48396099509 vert ; accueil et récitation 118d421 verts.
- 081ac41 : docs/discover-validation.md, procédure de recette, limites de déploiement, demande d'autorisation de diffusion rédigée mais non envoyée. Lien officiel La Mecque https://aloula.sba.sa/en/live/quran confirmé ; URL directe stable de Médine et autorisation d'intégration non confirmées. Maintien du lien officiel externe.
- PR brouillon #23 https://github.com/demirerol35-max/Denn-one/pull/23 vers review/remote-exams-v1, ouverte sans fusion. Validation physique, résultats des relances et examen de la PR encore requis. Aucun changement de Media3, Bluetooth, Tilawa ou microphone. Le candidat APK précède la révision 3 du catalogue. Pas de publication sur branche officielle.


### 2026-12-09 — Actualités façon magazine et lecture interne V61
- V60 : relance Coran hors ligne 48395356128 réussie ; Android 48395356494 deux jobs réussis ; rapport éditorial 48396099509 réussi. La PR #23 reste brouillon.
- Demande utilisateur : privilégier l'affichage dans Deen One et des informations illustrées, liens de sources en complément. 508e567 : cinq langues. 8f8ad0d : illustrations vectorielles originales adaptées à chaque sujet, fallback générique pour les futurs articles. Aucun visuel tiers ni prétention de photo réelle.
- 8cec265, 22e8644 : article à la une, miniatures, résumé court, écran modal de lecture interne avec résumé rédactionnel, dates, source, illustration et retour au focus. Mise à jour du lecteur lors du changement de langue/catalogue, fermeture si retrait de l'article ; pause de rotation pendant lecture. eeda062 : actualité récente mise en première position du rail. 04f7ccc : tests navigateur mobile, lecture interne, focus et RTL.
- 06c58b2 : catalogue révision 4, résumé UNESCO Yémen enrichi dans les cinq langues avec les informations vérifiées du communiqué du 25 novembre : programme SHAMIL lancé en août, durée 30 mois, réservoirs Tawila, alertes et formation de 150 professionnels. Source https://www.unesco.org/en/articles/unesco-and-european-union-announce-eur10-million-programme-combining-climate-action-and-heritage. Pas de reproduction de l'article original.
- Cache V61. Nouveaux tests à confirmer. Les illustrations restent des dessins, pas des photographies ; photos réelles seulement si licence et attribution vérifiées. Lecture vidéo intégrée à développer sous réserve d'un flux officiel intégrable, autorisation, éventuelles publicités du fournisseur et validation Android ; liens officiels maintenus. Aucun changement de Media3, Bluetooth, Tilawa, microphone, widgets. Pas de fusion ni publication.


### 2026-12-09 — Photographies des actualités, V62
- V61 c662dbb : Mushaf, Coran hors ligne et récitation verts lors du contrôle ; Android en cours, accueil et régression en attente. Aucun résultat final revendiqué.
- 62dd940 : quatre photographies/illustrations documentaires vérifiées sur Wikimedia Commons : Quba Masjid (MrSalmon2, CC BY-SA 4.0, 2023), Kaaba Masjid Al Haram Mecca (Shahin Olakara, CC BY 2.0, 2012), CisternsofTawila (Ahmedxalkatheri, CC BY-SA 4.0, 2023), manuscrit 1933.494.b de Cleveland Museum of Art (CC0, IXe–Xe siècle). Le manuscrit est explicitement distingué d'une pièce du musée de Hira. Liens de crédits et licences dans le module et l'interface. Images de contexte, pas des clichés de l'événement rapporté.
- 4884de5, 6495b26, 46e234d, 779a5ec : intégration des photos dans les cartes et le lecteur interne, conservation de l'image entière, chargement différé et sans Referer, fallback vectoriel si échec ou absence de réseau. Les photos restent servies par Wikimedia : pas de copie locale des fichiers, le fournisseur peut recevoir l'adresse IP et les requêtes. Préférer hébergement local après vérification des fichiers et licences. 1980b2a : test navigateur des crédits et fallback. 15cc7ce : cache V62 (module local, pas de cache garanti des photos distantes).
- Directs : recherche de chaînes YouTube officielles stables et intégrables non concluante ; ne pas intégrer une rediffusion tierce non confirmée. YouTube exige notamment une identification Referer et un lecteur de taille suffisante (https://developers.google.com/youtube/terms/required-minimum-functionality), et peut diffuser des publicités. Conserver les liens officiels actuels ; aucune modification de frame-src ou de Media3. Pas de nouvelle fusion ni publication. Suite : vérification CI V61/V62, validation physique du chargement photo, hébergement local et solution vidéo officielle.


### 2026-12-09 — Lecteur vidéo expérimental V63
- V61 au dernier contrôle : Coran hors ligne, Mushaf et récitation verts ; autres workflows non terminés. V62 : résultats encore en attente.
- Sources identifiées : chaîne YouTube officielle vérifiée Saudi Quran TV https://www.youtube.com/channel/UCos52azQNBgW63_9uDJoPDA ; vidéo https://www.youtube.com/watch?v=eC4LfEVxvKg ; chaîne vérifiée Sunna saoudienne https://www.youtube.com/watch?v=Rs7St51oDDc. Les IDs de ces publications sont fixes mais leur état de direct actuel et leur intégrabilité réelle ne sont pas confirmés. Ne pas afficher un statut LIVE assuré.
- eaf87ef, 0a22666, 12e3214 : lecteur expérimental dans une fenêtre interne, activation volontaire après notice YouTube, pas d'autoplay, commandes fournisseur, fermeture/déchargement lors de sortie, changement de langue ou passage arrière-plan, lien officiel de secours. Le lecteur peut afficher la publicité du fournisseur et transmettre les données de connexion ; aucun contrôle contourné. 913a9d4 : CSP frame-src limitée à https://www.youtube-nocookie.com, autres scripts inchangés. Aucun flux extrait, republié ni enregistré.
- caf9c7b : test navigateur avec réponse simulée ; tests unitaires des IDs, langues et CSP. Cache V63 337dd01. Tests et validation réelle du flux Android/WebView, lecture, plein écran, interaction audio avec Media3 et disponibilité des chaînes restent nécessaires. Le lecteur ne garantit ni silence automatique ni absence de publicité ; lecture lancée manuellement. Les liens externes restent fonctionnels en secours. Aucun accord individuel de retransmission obtenu ; utiliser uniquement le lecteur officiel si intégration autorisée par le fournisseur. Pas de fusion. Aucune modification du moteur Media3.


### 2026-12-09 — Compatibilité Android du lecteur vidéo expérimental V64
- V61 c662dbb : cinq workflows verts (Android, accueil, Coran hors ligne, Mushaf, récitation), régression complète encore en file. V62 et V63 non entièrement validées.
- Audit MainActivity : shouldOverrideUrlLoading bloquait les navigations externes des sous-cadres. b1dc1e8 et 0c830ea : autorisation limitée aux deux URL intégrées exactes du lecteur YouTube, uniquement sous-cadre HTTPS et page Deen One de confiance. Pas d'autorisation de navigation principale, d'autres domaines, d'autres IDs ni de paramètres supplémentaires. Restrictions d'origine et de cadre des ponts natifs conservées, cookies tiers bloqués, permissions inchangées. b5a24b2 : tests JUnit des cas positifs/négatifs.
- 37bbb5d : suppression immédiate de l'iframe lors de fermeture ou Escape. 8230264 : test du chargement photo simulé, crédits et fallback, fermeture vidéo Escape. Cache V64 8c62eb5.
- Limites : aucune vérification réelle du flux vidéo, des droits d'intégration, de sa disponibilité actuelle, du plein écran natif ou de la coexistence audio. Les URL restent expérimentales, liens officiels en secours. Aucun changement de Media3, Bluetooth, Tilawa, microphone. Tests V64 à confirmer ; pas de fusion ni publication. Suite : vérifier CI et recette sur téléphone ; ne pas élargir les autorisations si le fournisseur refuse l'intégration.


### 2026-12-09 — Stabilisation hors connexion V65
- Audit utilisateur des échecs : Home V2 48400219835 (1980b2a), 48400823671 (913a9d4), 48400903184 (caf9c7b) ont tous échoué sur la même assertion de rechargement hors ligne : illustration Mecque absente. Les autres jobs de validation de ces runs sont verts ; les commits intermédiaires importaient un nouveau module avant son ajout au shell. V62 (15cc7ce) a déjà retrouvé un accueil vert après intégration du module photo au cache. Aucun résultat de V64 encore disponible au premier contrôle.
- 6c4a77a : test hors connexion vérifie désormais toute la chaîne des dépendances Discover (y compris discover-photos et discover-live) avant coupure, ainsi que l'illustration avant et après rechargement. 20a0383 : cache V65 ; refuse l'installation du nouveau service worker si une des dépendances Discover ou la page principale manque, préserve le worker précédent lors d'un déploiement incomplet. Les fichiers optionnels non concernés conservent leur comportement.
- Ne pas relancer les anciens commits qui ne contiennent pas le correctif. Attendre la validation du nouveau candidat avant tout ajout fonctionnel ou fusion. Aucun changement de Media3, Bluetooth, Tilawa, microphone. Tests V65 à confirmer.


### 2026-12-10 — V65 validée par CI, recette physique restante
- Cache V65 20a0383 : six workflows réussis, Android 48402825793 et Home V2 48402825685 compris. PR #23 sur 55893c6 : huit workflows réussis, dont smoke navigateur et Mushaf livre ; régression push 48402887627 verte. Artefact debug vérifié ID 16334921944 : https://github.com/demirerol35-max/Denn-one/actions/runs/48402825793/artifacts/16334921944.
- Les échecs intermédiaires du cache incomplet sont dépassés. Recette docs/discover-validation.md actualisée : images, lecteur interne, vidéo expérimentale, droits et tests réels non confirmés. Ne pas fusionner la PR #23 avant validation physique et éditoriale ; pas de publication officielle.
- Préparation de la rubrique invocations sur branche séparée issue de ce candidat, afin de préserver une référence stable. Conserver intégralement les fonctionnalités existantes et ne pas modifier le moteur du Coran.


### 2026-12-10 — Rubrique Duas V66, première étape
- Branche review/duas-v1 créée à partir du candidat V65 documenté a84624f ; la branche Actualités reste isolée, PR #23 non fusionnée. L'écran Duas existant contient cinq invocations coraniques avec arabe, traduction du sens, références et copie.
- 8d22716 : recherche locale multilingue et arabe sans signes diacritiques, cinq thèmes, compteur de résultats et réinitialisation. Conserve les cinq cartes et leurs commandes de copie. Aucun texte religieux nouveau ni nouvelle donnée personnelle. 0d75709 : présentation responsive. b827f0c : cache V66 avec dépendances obligatoires avant intégration ; b4837c0 : liaison de la rubrique. 00f5dd4 et 670c782 : tests de recherche, filtre, RTL et conservation des cartes. Les tests V66 restent à confirmer ; pas de fusion.
- Prochaines étapes : contrôle CI, corriger la traduction des retours de copie (ancien script rétablit le texte français après une copie), enrichir progressivement les invocations avec références vérifiées, ajouter translittération contrôlée et favoris avec intégration à la sauvegarde/suppression des données. Aucune modification du lecteur Coran, Media3, Bluetooth, Tilawa ou microphone. Le test physique V65 du lecteur vidéo reste requis.


### 2026-12-10 — Bibliothèque de dix duas, V67
- V66 b4837c0 : sept workflows réussis sur huit, compilation Android réussie mais test media-device repeatGapCanBePausedAndAdhanInterruptionDoesNotRestartPlayback en échec (48460489485). Relance du seul job en échec ; pas de modification Media3. Récitation 48460534180 : échec installation Chromium (paquets de polices Ubuntu indisponibles), relance réussie. Accueil et régression 670c782 verts. Test émulateur relancé reste à contrôler.
- e0dc0fd : copie localisée FR/EN/TR/DE/AR, succès, refus du presse-papiers et réinitialisation. f95f57d : cinq nouvelles invocations, extraits arabes vérifiés contre Quran.com 21:87, 23:118, 28:24, 25:74, 3:8 ; résumés explicatifs originaux et non traductions littérales, références et liens sources. Dix cartes, six thèmes. Aucune validation indépendante par un enseignant religieux encore effectuée. 5a2ac42, b24ad8c : tests interface, références, cinq langues, copie. b0f1139 : espacement et accès aux sources. Cache V67 b197ca6. Nouveaux tests à confirmer. Prochaine étape : translittération contrôlée, favoris, puis invocations quotidiennes sourcées. Aucun changement de Media3, Bluetooth, Tilawa, microphone ; pas de fusion.


### 2026-12-10 — Phonétique et favoris, V68
- V67 b197ca6 : cinq workflows verts au premier contrôle ; Android en cours. Relance V66 48460489485 : les deux jobs Android et media-device sont verts ; ne pas modifier le moteur audio sur la base de cet ancien échec intermittent.
- e74520e : identifiants stables des dix invocations (sourate:verset), aides originales de lecture en alphabet latin, normalisation des favoris, stockage local. Référence comparative : https://quran.com/fr/duas/arabic-english-transliteration ; aides approximatives, convention latine commune (pas adaptation phonétique par langue, pas certification de tajwid), relecture par enseignant à prévoir.
- 0f0dbb8 : cache V68 et module requis mis en cache avant import. 2918b9a : phonétique facultative, favoris persistants, filtre et boutons traduits FR/EN/TR/DE/AR. ccef15e : favoris inclus et validés lors de la sauvegarde/restauration chiffrée, sauvegardes anciennes sans cette clé préservant les favoris actuels ; la suppression générale des clés deen- couvre ces favoris. 0ae8b3a : notice de sauvegarde actualisée. fa51661 : style des contrôles.
- 4c62e3e et 11976a3 : tests des références, aides latines, favoris, sauvegarde privée et restauration atomique, persistance après rechargement et cache. Tests V68 à confirmer. Prochaine étape : invocations quotidiennes authentiques référencées puis audio de récitation avec contrôle des droits et de l'interaction Media3. Pas de fusion ; pas de modification Media3, Bluetooth, Tilawa ou microphone.


### 2026-12-10 — Invocations quotidiennes V69
- V68 : régression complète du checkpoint 967308f réussie ; contrôle accueil 48464671712 et régression 48464671690 à suivre. Relance Android V67 (48463847496) après HTTP 429 à contrôler ; media-device réussi.
- bdc25c7 : sept nouvelles entrées quotidiennes vérifiées dans les textes de référence : réveil/coucher Bukhari 6325 (https://sunnah.com/bukhari/80/22), repas Bukhari 5376 (https://sunnah.com/bukhari:5376 ; formule selon l'instruction, pas citation littérale du hadith), entrée/sortie de mosquée Muslim 713a (https://sunnah.com/muslim:713a), extrait du voyage Muslim 1342 (https://sunnah.com/muslim/15/479), protection à l'arrivée dans un lieu Muslim 2708a (https://sunnah.com/muslim:2708a). Textes arabes, aides latines, sens résumés originaux dans les cinq langues. Ne pas présenter l'extrait du voyage comme invocation complète. Relecture religieuse indépendante restante.
- Cache V69 88c3415 : module ajouté avant ses imports ; 6dd56cb : favoris et transcription compatibles avec identifiants de hadith stables, ancienne sauvegarde Coran compatible ; 0506e78 : 17 entrées, 11 thèmes, indication distincte hadith/Coran, lien source. 4b796d7 et 95c6cec : tests des références, catégories, cinq langues, sauvegarde et favoris, cache. Aucun changement de Media3, Bluetooth, Tilawa ou micro. V69 non validée à ce stade ; aucune fusion.


### 2026-12-10 — V70, vingt invocations et navigation vers le lecteur Coran
- V69 : cache 88c3415 six workflows verts ; tests 95c6cec accueil, régression complète et récitation verts ; checkpoint 28ed1e5 régression verte. Android V67 relancé après HTTP 429 vert.
- a857a3b : trois nouvelles invocations, sources consultées le 10 décembre : https://sunnah.com/muslim/48/123 (2734a, louange après repas/boisson, formule selon l'enseignement), https://sunnah.com/bukhari/80/66 (6369, soucis et dettes), https://sunnah.com/muslim/48/97 (2721a, guidance). Textes arabes, aides latines et résumés originaux dans les cinq langues. Vingt entrées dont dix coraniques et dix issues des hadiths ; onze thèmes, favoris existants conservés.
- de50403 et a171a64 : pour les dix invocations coraniques, bouton ouvrant le verset complet via le formulaire existant quran-reference-search, sans démarrage automatique ni nouveau moteur audio. Le verset peut être plus long que l'invocation ; notice multilingue. Les hadiths n'ont pas de bouton de lecture audio : enregistrements autorisés et vérification de prononciation nécessaires. Aucun TTS présenté comme récitation.
- d9d9a4c et 55c958e : tests des références, décompte et navigation vers le formulaire (test d'intégration simulant sa soumission, pas validation physique de l'écoute). Cache V70. Contrôler les workflows du candidat final ; certains commits intermédiaires peuvent échouer sur les anciens décomptes. Aucune fusion ni publication. Relecture religieuse indépendante et test physique vidéo V65 toujours nécessaires.


### 2026-12-10 — V71, premier audio d'invocation sous licence libre
- V70 : accueil, Coran hors ligne, Mushaf, récitation et régression verts ; compilation Android 48468895140 encore en cours au contrôle.
- Source audio identifiée : https://opendua.org/licence/audio (CC BY 4.0, applicable depuis le 17 novembre 2026 ; streaming, redistribution et intégration dans une application autorisés) ; https://opendua.org/dua/when-you-wake-up-1 et https://opendua.org/developers documentent le texte et l'URL exacte OD-001. Crédit exigé affiché : Recitation by Muhammad Jumah for OpenDua. Aucun partenariat ni caution du fournisseur revendiqué. Les autres variantes ne sont pas associées automatiquement à un enregistrement : notamment le coucher présente un ordre de mots différent.
- 75fb0c7 : pilote pour le réveil uniquement, URL versionnée fixe, activation volontaire, commandes audio HTML, aucun autoplay ; fermeture/déchargement lors d'un changement de rubrique, filtre masquant la carte, langue, arrière-plan ou démarrage d'un autre média. Le lecteur Coran existant possède déjà une écoute de l'événement play pour mettre en pause Media3 ou WebQuranPlayer. Interaction réelle à tester ; aucun changement de ces moteurs.
- 2f7e3c8 : cache V71 du module UI (pas du MP3). 647390d, 64e7ffc : intégration et style. 7fde366, 55e2b79 : tests de correspondance et cycle de vie, aucun test de lecture réelle du MP3. Le fournisseur reçoit les requêtes de lecture, dont l'adresse IP ; notice en cinq langues. Le fichier distant n'a pas été écouté ni téléchargé ici ; fonctionnement réel à confirmer. Préférer héberger/bundler les fichiers autorisés après vérification de leur contenu. Tests V71 et recette physique nécessaires. Pas de fusion.


### 2026-12-10 — V72, trois invocations avec audio
- Catalogue OpenDua v0.0.5 vérifié : https://opendua.org/v0.0.5/catalogue.json (249 enregistrements dans le fichier, page d'accueil affichant 230 entrées avec audio). Licence https://opendua.org/licence/audio CC BY 4.0, crédit Muhammad Jumah conservé.
- c77d547 : deux correspondances nouvelles, en plus du réveil OD-001 : Muslim 2708a (protection lors d'une halte) = entrée 216, OD-216.mp3 ; Coran 2:201 (bien ici-bas et dans l'au-delà) = entrée 235, OD-235.mp3. Le catalogue contient un seul texte récité dans chacune de ces étapes. Aucun MP3 écouté sur appareil ici. Les variantes du coucher, des soucis/dettes et les formules de mosquée ne sont pas associées automatiquement (ordre différent ou textes plus longs).
- Contrôle matchedRecording : compare le texte arabe affiché au texte répertorié, en ignorant diacritiques, ponctuation, espaces et tatweel, pas l'ordre des lettres. ff020fe et d19b8a5 : tests d'identifiants, correspondances et changement d'enregistrement sans superposition. Cache V72. Toujours 20 invocations dont trois audios intégrés (lecture distante, aucun téléchargement ni autoplay). Aucun changement du moteur Coran, Media3, Bluetooth, Tilawa ou micro. Tests CI et lecture réelle à confirmer ; pas de fusion.


### 2026-12-10 — V73, téléchargement des trois récitations d'invocations
- V71 cache 2f7e3c8 : six workflows réussis au contrôle. V72 à vérifier, voir résultats GitHub.
- a70ca1f : cache dédié deen-dua-audio-v1, téléchargement explicite des trois URL autorisées uniquement, requête CORS sans identifiants ni Referer, refus des redirections, limite de 2 Mio par MP3 (6 Mio pour les trois actuels), contrôle type et en-tête MP3 et lecture bornée, annulation lors de fermeture / changement de langue / page masquée, délai d'annulation 25 s. Lecture locale via blob et libération de l'URL à la fermeture ; suppression individuelle, retour au flux distant si fichier absent. Aucun téléchargement automatique. Messages traduits dans cinq langues.
- 21ae624 et e1608be : tests unitaires avec cache simulé et test navigateur avec réponse MP3 synthétique (stockage et cycle de vie, pas décodage réel). Le téléchargement réel dépend du CORS du serveur et de Cache Storage sur Android ; aucun fichier réel écouté ou téléchargé lors de ce développement. Échec explicite si serveur ou stockage indisponible. Le stockage des médias publics est distinct des favoris et sauvegardes chiffrées ; fichiers non inclus dans les sauvegardes de progression. Cache shell V73. Contrôler les workflows et réaliser une recette physique avec un vrai MP3, mode avion, suppression, coexistence audio et retour au Coran. Aucun changement de Media3, Bluetooth, Tilawa ou micro. Aucune fusion.


### 2026-12-10 — V74, vingt-quatre invocations et quatre audios
- V72 32de0e6 : six workflows réussis. V73 2d927ae : cinq verts, Android encore en cours au contrôle ; tests ajoutés e1608be tous verts, dont téléchargement simulé et réouverture depuis cache.
- d3003c0 et 6f6d7c0 : quatre textes arabes comparés aux hadiths https://sunnah.com/bukhari:6115 (colère), https://sunnah.com/muslim:918a (épreuve), https://sunnah.com/bukhari:614 (après adhan), https://sunnah.com/muslim:2691 (rappel quotidien, 100 fois selon le hadith). Titres et résumés originaux dans les cinq langues, aides latines, favoris et sources. 24 entrées (10 coraniques, 14 hadiths), onze thèmes.
- a153918 : audio OD-254 associé exclusivement au rappel quotidien Subhan Allah wa bihamdih ; source https://opendua.org/dua/excellence-of-remembering-allah-1 et catalogue https://opendua.org/v0.0.5/catalogue.json (URL exacte et texte concordants, durée annoncée 4 s). Audio d'une formule, pas de 100 répétitions. Crédit Muhammad Jumah et licence CC BY 4.0 existants. La variante OpenDua après adhan contient une phrase supplémentaire ; ne pas l'associer au texte Bukhari 614. Quatre MP3 possibles, limite individuelle 2 Mio, maximum théorique 8 Mio pour ces quatre.
- 47298d6 et c1e600a : tests de décompte, sources, correspondances audio, catégories et affichage. Cache V74. Tests du candidat complet à contrôler ; aucun changement Media3, Bluetooth, Tilawa, microphone. Recette physique du téléchargement réel et relecture religieuse indépendante encore nécessaires. Pas de fusion.


### 2026-12-10 — Stabilisation V74, test de la quatrième récitation
- Cache V74 3517424 : 5/6 workflows verts, Android compris ; Home V2 48471022493 et 48470981452 échouent exclusivement sur le même test du rappel quotidien. 35/36 tests navigateur réussis dans chaque run. Cause prouvée par les logs : locator('.note') ambigu (trois éléments : référence et deux notices audio), pas un défaut de contenu ou de lecture démontré.
- 8cd3cd6 : sélection de la référence directe de la carte (:scope > p.note), sans relâcher la vérification du texte attendu ; test de lecture et URL inchangés. Nouveau résultat CI à contrôler, ne pas relancer les anciens commits qui ne contiennent pas le correctif. Aucune modification du moteur audio ni du contenu dans cette étape.
- Vérification documentaire : https://sunnah.com/muslim:2691 confirme le rappel et cent répétitions ; https://opendua.org/v0.0.5/catalogue.json (entry-000254) confirme la formule, URL OD-254 et durée annoncée 4 secondes ; https://opendua.org/licence/audio confirme CC BY 4.0 et crédit. La page individuelle https://opendua.org/dua/excellence-of-remembering-allah-1 n'a pas pu être ouverte par l'outil web ; ne pas assimiler cette vérification au test réel du MP3. Revue indépendante et recette Android restent nécessaires. Pas de fusion.


### 2026-12-10 — V75, vingt-huit invocations
- V74 correctif 8cd3cd6 : accueil 48476229687, récitation 48476229616 et régression 48476229884 verts ; checkpoint d69cd92 régression verte. Les cinq autres validations du cache V74 étaient déjà vertes.
- Tests adaptés au catalogue réel, avec minimum protégé et références uniques (c4eb680, e2fcc5c). 2708add : quatre ajouts vérifiés dans les textes de référence le 10 décembre : Muslim 591 (paix après la prière), Bukhari 6306 (Sayyid al-Istighfar), Muslim 2722 (purification de l'âme, extrait), Muslim 2702a (istighfar quotidien, formule conforme au hadith). Sources https://sunnah.com/muslim:591, https://sunnah.com/bukhari:6306, https://sunnah.com/muslim:2722, https://sunnah.com/muslim:2702a. Textes arabes, aides latines, sens résumés originaux dans les cinq langues. 28 invocations, 12 thèmes, quatre audios existants ; aucune association audio nouvelle non vérifiée. Nouveau minimum de 28 vérifié par test. Cache V75.
- Tests V75 à contrôler ; relecture religieuse indépendante et écoute/téléchargement réel sur appareil nécessaires. Pas de modification Media3, Bluetooth, Tilawa ou micro. Aucune fusion.


### 2026-12-10 — V76, six récitations d'invocations
- V75 cache a5ba836 : six workflows push réussis (Mushaf 48476778853, récitation 48476778879, régression 48476779060, Coran hors ligne 48476778931, accueil 48476778916, Android 48476779003). Journal 86c3b90 : régression 48476786978 réussie. Les deux autres workflows n'ont pas été déclenchés sur ce cache.
- Catalogue OpenDua v0.0.5 consulté : entry-000193, anger, OD-193.mp3 (6 s), correspondance exacte avec Bukhari 6115 ; entry-000124, anguish-3, OD-124.mp3 (14 s), correspondance avec Coran 21:87. Chaque étape comporte une seule formule. Comparaison normalisée vérifiée contre les textes affichés du dépôt ; aucune modification de ces textes. Source https://opendua.org/v0.0.5/catalogue.json et licence https://opendua.org/licence/audio (CC BY 4.0, crédit conservé). Sayyid al-Istighfar et paix après prière non associés : variante avec différence de mots.
- Six audios, 28 invocations, cache shell V76 ; téléchargement explicite existant, plafond 2 Mio par fichier (12 Mio au maximum pour six). Tests unitaires et navigateur étendus, aucune lecture réelle de MP3 ni exécution locale de la suite. Vérifier CI, recette physique hors ligne et relecture religieuse indépendante. Media3, Bluetooth, Tilawa et microphone inchangés. Aucune fusion.


### 2026-12-10 — V77, 32 invocations et nouveau thème santé
- V76 2b826e5 : six workflows push réussis (Coran hors ligne 48506157486, Mushaf 48506150556, régression 48506150624, récitation 48506150528, accueil 48506150692, Android 48506150729).
- Quatre ajouts vérifiés dans les textes de référence le 10 décembre : https://sunnah.com/bukhari:5743 (guérison), https://sunnah.com/bukhari:3371 (protection des enfants, formule exacte du récit), https://sunnah.com/muslim:2720 (foi et vie), https://sunnah.com/muslim:2739 (préservation des bienfaits). Textes arabes, aides latines, résumés originaux FR/EN/TR/DE/AR. Nouveau thème santé et bienfaits. 32 invocations, 13 thèmes, six audios existants ; aucune nouvelle association audio non vérifiée. Tests unitaires et navigateur ajoutés, cache shell V77. CI et revue religieuse indépendante en attente ; écoute physique toujours nécessaire. Media3, Bluetooth, Tilawa et microphone inchangés. Aucune fusion.


### 2026-12-10 — V78, 36 invocations, sept audios
- V77 9aadff3 : six workflows push réussis (récitation 48510597241, accueil 48510597192, Android 48510597101, Mushaf 48510597068, régression 48510597063, hors ligne 48510597064).
- Sources relues : https://sunnah.com/bukhari:1166 (Istikhara : une variante du texte, deux unités non obligatoires et mention du besoin), https://sunnah.com/muslim:2713a (extrait final du coucher, dettes), https://sunnah.com/muslim:2726a (trois répétitions du rappel), https://sunnah.com/muslim:2725a (guidance). Textes arabes, aides latines, résumés originaux dans les cinq langues. Nouveau thème rappels du matin. 36 invocations, 14 thèmes.
- Catalogue OpenDua https://opendua.org/v0.0.5/catalogue.json entry-000094, morning-and-evening-20 : texte arabe normalisé identique, OD-094.mp3, durée annoncée 18 s, trois répétitions prescrites. Nombre de répétitions dans le fichier lui-même non vérifié par écoute. Licence et crédit conservés. Sept audios, maximum théorique 14 Mio si tous téléchargés, cache shell V78. Tests ajoutés, CI et recette physique à contrôler ; revue religieuse indépendante nécessaire. Media3, Bluetooth, Tilawa et microphone inchangés. Pas de fusion.


### 2026-12-10 — V79, 40 invocations et rappels du soir
- V78 649cc5b : six workflows push réussis (régression 48515838896, hors ligne 48515838802, accueil 48515839140, Android 48515838811, Mushaf 48515838894, récitation 48515838868).
- Quatre ajouts comparés au texte arabe des sources https://sunnah.com/muslim:2723a (extrait du soir), https://sunnah.com/muslim:2723b (extrait matinal explicitement cité), https://sunnah.com/bukhari:6311 (coucher, ablutions, côté droit, formulation nabiyyika), https://sunnah.com/bukhari:6320 (protection au coucher). Extraits signalés, résumés originaux et aides latines FR/EN/TR/DE/AR. 40 invocations, 15 thèmes, sept audios conservés ; aucun audio supplémentaire associé faute de correspondance vérifiée. Cache V79, tests unitaires et navigateur ajoutés, ancien test du filtre matin adapté au catalogue. CI à contrôler, revue religieuse indépendante et écoute physique encore nécessaires. Pas de modification Media3, Bluetooth, Tilawa ou micro. Aucune fusion.


### 2026-12-10 — V80, compteur de dhikr quotidien
- V79 beb7d19 : six workflows push réussis (Mushaf 48533154469, récitation 48533154496, Android 48533154492, hors ligne 48533154486, accueil 48533154506, régression 48533154483).
- Trois compteurs manuels distincts sur les cartes existantes : 100 glorifications quotidiennes (https://sunnah.com/muslim:2691), 100 demandes de pardon (https://sunnah.com/muslim:2702a ; formule conforme à l'enseignement), trois répétitions du rappel matinal (https://sunnah.com/muslim:2726a). Sources relues. Les objectifs sont des repères facultatifs, non des obligations ou une évaluation de l'adoration.
- Ajout +1, annulation -1, remise à zéro avec confirmation, barre de progression, libellés dans cinq langues, persistance locale bornée par jour civil de l'appareil, remise à zéro au changement de date, fonctionnement en mémoire si stockage indisponible. Pas d'historique, synchronisation cloud, attribution au compte ou intégration à la sauvegarde privée existante. Aucune comptabilisation par écoute ou micro. Les 40 invocations, 15 thèmes et sept audios sont conservés.
- Tests unitaires et parcours navigateur ajoutés ; cache V80. Exécution CI et recette sur téléphone à vérifier. Media3, Bluetooth, Tilawa et microphone inchangés. Aucune fusion.


### 2026-12-10 — V81, espace Tasbih
- Branche review/tasbih-v1 issue de V80 2c2a931. V80 en cours de validation au premier contrôle (Mushaf vert), ne pas fusionner avant les résultats. Trois compteurs quotidiens V80 conservés.
- Sources vérifiées le 10 décembre : https://sunnah.com/muslim:596a (33 tasbih, 33 tahmid, 34 takbir après prière prescrite) et https://sunnah.com/muslim:597a (33/33/33 et formule finale d'unicité). Deux séries distinctes guidées, transition automatique de l'affichage mais aucun comptage automatique. Compteur libre sans objectif religieux, plafond technique 999999. +1, -1, remise à zéro confirmée, progression indépendante par mode persistée sur l'appareil jusqu'à remise à zéro ; pas de rattachement à une prière, historique, compte ou sauvegarde cloud. Cinq langues. Pas de modification de Media3, Bluetooth, Tilawa ou micro. Catalogue 40/7/15 inchangé.
- Cache V81, tests unitaires des limites/transitions et parcours navigateur ajoutés. CI et recette sur téléphone à vérifier. Pas de fusion.


### 2026-12-10 — V82, Tasbih immersif et vibration facultative
- V81 f91d4b7 : six workflows réussis, récitation 48584574745 à la deuxième tentative (installation Chromium bloquée par des polices absentes sur le runner Ubuntu 26.04, 245/245 tests Node réussis au premier essai). Android 48584575385, APK 16424240258, accueil 48584574203, régression 48584574566, hors ligne 48584574291, Mushaf 48584574579 verts. Aucun changement de workflow requis après relance ; tentative précédente de modification refusée.
- V82 : un seul compteur partagé entre vue normale et dialogue immersif HTML, thème émeraude/or, grand bouton de comptage, indication de fin, fermeture explicite/Échap/changement de rubrique, retour du focus. Vibration facultative désactivée par défaut, enregistrée localement, seulement pour incréments acceptés via API navigateur si disponible ; impulsions distinctes pour changement d'étape et fin de série. Aucun audio, microphone ou permission supplémentaire ; vibration physique Android non confirmée. Tests unitaires et navigateur avec vibration simulée, cache V82. 40 invocations, sept audios, 15 thèmes, compteurs et progression existants conservés. CI et recette sur téléphone à vérifier. Pas de fusion.


### 2026-12-10 — V83, routines personnelles matin et soir
- V82 22b7039 : six workflows réussis (Mushaf 48586701225, régression 48586701693, hors ligne 48586701082, accueil 48586701146, récitation 48586701438, Android 48586701450).
- Deux listes personnalisables et indépendantes, intégrées à la rubrique invocations. Par défaut : les deux rappels matinaux et l'extrait du soir déjà présents dans le catalogue. Ajouts facultatifs depuis les entrées existantes (pardon, protection, louange) sans les présenter comme des prescriptions spécifiques à ces moments. Textes arabes, aides latines, résumés existants FR/EN/TR/DE/AR, références conservées. Cases de lecture manuelles, progression par liste, choix locaux persistants, coches effacées au changement de jour civil de l'appareil. Aucune notation de la valeur de l'adoration ; pas de compte automatique, pas de lien avec les compteurs quotidiens ou Tasbih, pas de cloud, de notification ni d'historique. Mode mémoire si stockage indisponible. Aucun nouveau texte religieux ou nombre de répétitions.
- Cache V83, tests unitaires des références/états/limites et parcours navigateur ajoutés. Catalogue 40 invocations, 7 audios, 15 thèmes, Tasbih, Media3, Bluetooth, Tilawa et microphone préservés. CI et recette sur téléphone à vérifier. Aucune fusion.


### 2026-12-10 — V84, rappels de Dhikr Android
- V83 8788a1b : six workflows verts ; Android 48593385561 à la seconde tentative après HTTP 429 Maven Central. Aucun changement de dépendance.
- Rappels facultatifs désactivés par défaut, deux heures locales indépendantes (suggestions modifiables 07:00/19:00), cinq langues, canal Android propre, alarmes récurrentes en arrière-plan, reprogrammation après redémarrage/changement d'heure/fuseau, déduplication quotidienne et rejet des alarmes périmées, permission de notification demandée uniquement lors d'un enregistrement activé. Mode inexact si nécessaire ; délai possible. Appui sur la notification vers la rubrique invocations. Aucun serveur ni données personnelles envoyées ; pas de rappel Web/iOS annoncé. Tests de politique native et de bridge simulé navigateur. Aucun changement aux dépendances, Media3, Bluetooth, Tilawa, microphone, calendrier ou alarmes de prière. Cache V84. CI et test physique de livraison à vérifier. Pas de fusion.


### 2026-12-10 — Correctif V84.1
- V84 846a61c : 7/8 workflows verts, Android natif et tests des nouveaux rappels réussis. Home V2 48612154620 : 45/46 tests navigateur, échec de l'ancien test de recherche car le nouveau statut accessible des rappels rend le sélecteur global [role=status] ambigu.
- Restreint le sélecteur à #deen-duas-tools ; assertion existante et couverture conservées. Pas de changement du code applicatif, ni du cache V84, ni des notifications. CI à vérifier sur le nouveau commit. Pas de fusion.


### 2026-12-10 — V85, enrichissement du catalogue des invocations
- V84.1 98f282e : trois workflows déclenchés verts (Accueil 48618189415, récitation 48618188994, régression 48618189221). Les cinq autres validations V84 étaient vertes, code applicatif inchangé par le correctif de test.
- Quatre nouvelles entrées, textes arabes vérifiés dans les hadiths : https://sunnah.com/bukhari:834 (pardon enseigné à Abou Bakr), https://sunnah.com/bukhari:6345 (détresse), https://sunnah.com/muslim:2723c (extrait de la demande de bien et de protection nocturnes), https://sunnah.com/bukhari:6406 (deux formules de glorification, sans nombre imposé). Résumés originaux et aides latines, cinq langues, recherche/favoris/sauvegarde existants. Ajout facultatif de la glorification aux deux routines et de l'extrait nocturne au soir uniquement, sans changement des choix par défaut. Catalogue 44 invocations, 7 audios vérifiés inchangés, 15 thèmes. Aucun audio non vérifié ajouté. Tests des références, des favoris et des routines ; cache V85. CI à vérifier, pas de fusion.


### 2026-12-10 — Correctif V85.1 et feuille de route complémentaire
- V85 f86a96c : 249 tests Node réussis, échec temporaire installation Chromium (polices absentes) sur récitation 48622270405, relance demandée et confirmée. Accueil 48622270373 : 45/46, ancien test V79 attend une invocation du soir alors que V85 en ajoute une seconde. Assertion actualisée à deux entrées avec vérification des deux sources et de leur exclusion du filtre coucher. Aucun test désactivé ni changement du code applicatif/cache V85. Android encore en cours au contrôle.
- Ajout de docs/ROADMAP-2026-12-10.md : inspirations des captures (widgets, écran verrouillé, galerie de thèmes, 200+ invocations, 99 noms, 40 hadiths Qudsi, apprentissage illustré, suivi prières, Mushaf). Planification uniquement pour ces nouveautés. V86 audio après stabilisation. Pas de fusion.


### 2026-12-10 — V86 candidate audio (branche isolée)
- Base V85.1 54f5b4f : récitation V85 relancée et verte, Android V85 vert, mais aucun workflow encore visible pour le commit correctif. Ne pas fusionner la candidate ni avancer la branche review/tasbih-v1 avant validation.
- Ajout OD-057 pour Bukhari 834 : https://opendua.org/dua/after-the-final-tash-ahhud-and-before-ending-the-prayer-3. Concordance caractère par caractère après normalisation existante confirmée entre texte publié et catalogue. Licence https://opendua.org/licence/audio CC BY 4.0, crédit Muhammad Jumah for OpenDua, chemin audio v0.0.3. Lecture physique et téléchargement réel à vérifier ; pas d'écoute directe effectuée pendant cet audit. Les autres variantes (sortie de mosquée, coucher, deux formules de louange en ordre inverse) ne sont pas associées automatiquement. Catalogue 44, huit audios candidats, contrôles du cache, tests unitaires et navigateur mis à jour. Pas de modification de Media3, Bluetooth, Tilawa ou micro. CI à vérifier, pas de fusion.


### 2026-12-10 — V87, premier jalon 50 invocations
- V86 2c22ce4 : six workflows réussis (Accueil 48624079690, régression 48624079913, Android 48624079678, Mushaf 48624079503, hors ligne 48624079587, récitation 48624079519 à la deuxième tentative après erreur Chromium). Correctif V85.1 également validé. V87 continue sur review/duas-audio-v86 ; pas de fusion.
- Six textes ajoutés, références consultées : https://sunnah.com/muslim:484a (ruku/sujud), https://sunnah.com/muslim:487a (glorification), https://sunnah.com/muslim:486 (refuge en prosternation), https://sunnah.com/muslim:588a (refuge après tashahhud), https://sunnah.com/muslim:2715 (gratitude au coucher), https://sunnah.com/bukhari:1154 (réveil nocturne ; dhikr puis indication de demander pardon ou d'invoquer). Nouvelle catégorie « Pendant la prière » distincte de « Après la prière », préparation du futur module pédagogique. Résumés originaux et aides latines, cinq langues, favoris et recherche préservés. 50 invocations, 8 audios associés, 16 thèmes. Aucun audio non vérifié ajouté. Tests unitaires et navigateur, cache V87. CI et recette sur téléphone à vérifier. Pas de fusion.


### 2026-12-10 — V88, 60 invocations contextualisées
- V87 a7c3fc8 : six workflows réussis au premier essai (Mushaf 48632912185, récitation 48632912219, régression 48632912104, hors ligne 48632912151, accueil 48632912235, Android 48632912234).
- Dix cartes supplémentaires sourcées : Bukhari 6224 (trois échanges distincts après éternuement), Muslim 2018a (mention du nom d'Allah à l'entrée, instruction), Bukhari 142 (toilettes), Muslim 2202 (douleur, contexte et répétitions exactes, pas de substitution aux soins), Bukhari 1032 (pluie, formulation de cette version), Muslim 899b (vent), Muslim 2718 (aube en voyage), Bukhari 6384 (force). Références consultées sur sunnah.com le 10 décembre. Deux catégories Vie quotidienne et Nature et météo, cinq langues. 60 cartes, 8 audios associés, 18 thèmes. Les formules identiques dans des contextes différents sont des cartes distinctes, pas de nouveaux textes uniques. Aucun audio ajouté sans concordance vérifiée. Tests unitaires et navigateur, cache V88. Pas de fusion ; CI et recette téléphone à vérifier.


### 2026-12-10 — V88.1, stabilisation structurelle des tests
- V88 58f33bc : 5/6 workflows verts, Android vert ; Accueil 48635827267 : 48/49 tests, ancien filtre Santé attend 2 entrées alors que le nouveau catalogue en comporte 3. Cause identifiée, pas de régression applicative observée dans ce test.
- Correction durable : les filtres sont comparés aux ensembles exacts d'identifiants issus du catalogue et des cinq anciennes entrées, pas à un nombre figé. Tous les thèmes sont testés, les références historiques et leurs sources restent contrôlées. Les compteurs de cartes Coran et boutons audio dérivent des registres, et chaque audio conserve son URL autorisée, licence, crédit et concordance textuelle. Les jalons restent des minimums, les doublons restent interdits. Les anciennes assertions sur des audios absents sont remplacées par une vérification conditionnelle stricte, pour autoriser les futurs ajouts vérifiés. Les autres tests de comportement restent en place. Aucun changement de fonctionnalité ni cache. CI à vérifier, pas de fusion.
- Prochaine action : épingler une image Ubuntu compatible avec Playwright si les autorisations GitHub le permettent ; sinon signaler la restriction. Ne pas désactiver les tests. Préférer des lots cohérents de contenu et un contrôle de toutes les assertions avant commit.


### 2026-12-10 — Stabilisation de l'environnement CI
- GitHub a accepté le commit b58b115 fixant Ubuntu 24.04 pour le job de récitation Playwright. Les erreurs répétées d'installation des polices sur les images Ubuntu évolutives ont motivé ce choix.
- Même image Ubuntu 24.04 pour les autres jobs utilisant explicitement `playwright install --with-deps chromium` : Accueil, régression complète (deux jobs), Mushaf navigateur, observation réseau, smoke prières. Pas de suppression de tests, pas de modification des versions Node/Playwright ou du code applicatif. Les jobs ne nécessitant pas Chromium restent inchangés. Validation GitHub en cours ; l'épinglage réduit le risque lié au changement d'image mais ne garantit pas l'absence de pannes réseau ou de dépendances. Pas de fusion.


### 2026-12-10 — V89, lecture des versets dans Deen One
- V88.1 : tous les workflows déclenchés par les correctifs de tests et d'environnement CI sont verts, dont accueil 48638392019, régression 48638392027, Mushaf navigateur 48638392017, observation réseau 48638392125 et récitation Ubuntu 24.04 48638161450. Les autres validations V88 étaient vertes.
- Demande Erol : supprimer le parcours externe « Lire le verset à la source » dans les invocations coraniques. Les cartes conservent leur référence sourate:verset et leur texte ; bouton unique de navigation « Lire dans Deen One », cinq langues, lecteur interne existant et recherche exacte, sans lecture audio automatique. Les liens de provenance des hadiths et crédits audio restent accessibles. Aucun changement de lecteur, Media3, cache des versets ou fonctionnalités hors ligne. Tests navigateur pour chaque référence coranique (soumission interceptée), absence de liens externes Quran.com sur ces cartes, conservation des liens hadiths. Cache shell V89. CI à vérifier, pas de fusion. Catalogue reste à 60 cartes ; prochaine extension après validation.


### 2026-12-10 — V90, 70 cartes d'invocations
- V89 621d990 : 6/6 workflows verts au premier essai (Mushaf 48639304919, régression 48639304956, récitation 48639305730, offline 48639305034, accueil 48639304960, Android 48639304927). Les tests de navigation interne valident les références soumises au lecteur ; recette physique encore distincte.
- Ajout des dix textes vérifiés dans les passages arabes consultés sur sunnah.com : muslim:483, muslim:2716b, muslim:2697b, bukhari:141, muslim:2042a, bukhari:6398, muslim:770, muslim:1373a, bukhari:6330, muslim:234a. Les deux extraits de textes plus longs (Bukhari 6398 et Muslim 1373a) sont explicitement signalés. Nouvelle catégorie Ablutions et purification. Famille utilise la catégorie préexistante. 70 cartes, 19 thèmes, 8 enregistrements associés, cinq langues, phonétique, favoris, sources. Aucun nouvel audio sans vérification. Pas de redirection Quran.com réintroduite. Tests par références et minimum de catalogue évolutif. Cache V90. Pas de fusion ; CI à confirmer.

- Contrôle préventif V90.1 : déclaration explicite du thème Famille dans le registre des hadiths avec les mêmes cinq libellés que le thème coranique existant, pour respecter la validation globale du catalogue ; aucun nouveau thème en double. Pas de changement de cache, CI à vérifier.

### 11 décembre — V91, premier lot coranique et continuité
- Correctif CI publié : c5d49d0. Déclenchements Android/Accueil complets pour le catalogue. CI en cours (Android 48705720182).
- 80 cartes : dix passages coraniques supplémentaires, arabe extrait du texte de référence, titres/sens originaux dans cinq langues, aides latines, sources et empreintes conservées. Voir `docs/duas-quran-sources.md` et `tests/fixtures/duas-quran-sources.json`.
- Module séparé `duas-quran.mjs`, intégré aux favoris et au cache obligatoire V91, embarqué par Android. Pas de nouvelle requête distante dans l'application ; navigation vers le lecteur Coran existant.
- 256/256 tests Node et contrôle CSP réussis avant publication. Chromium local absent et téléchargement Playwright refusé HTTP 403 par l'environnement ; ce blocage n'est pas un échec applicatif. Validation navigateur sur GitHub Ubuntu 24.04 à contrôler. Aucun test désactivé.
- Suite : deuxième lot vérifié, contrôle des MP3 et de leur décodage, puis validation APK. Ni fusion ni certification religieuse indépendante.

### 11 décembre — Stabilisation des téléchargements Gradle
- V91 sauvegardée : f35cc23. Le nouveau contrôle Android c5d49d0/48705720182 a encore compilé/linté l’APK avec succès mais échoué avant tout test d’émulateur : même HTTP 429 Maven Central, kotlin-bom 1.8.0. Accueil et régression c5d49d0 verts.
- Cause aggravante : setup-gradle ne sauvegarde par défaut que les caches de la branche principale, alors que le projet travaille sur review/*. Documentation : https://github.com/gradle/actions/blob/main/docs/setup-gradle.md.
- Correction : cache Gradle enregistré sur les push autorisés de branche, lecture seule sur pull_request ; le job émulateur attend le job Android pour bénéficier du cache. Compilation des deux APK avant démarrage émulateur, trois tentatives au maximum uniquement en cas de HTTP 429 (attente 15 puis 30 secondes). Les erreurs de compilation ordinaires ne sont pas relancées. La commande connectedDebugAndroidTest reste inchangée et s’exécute une seule fois.
- Ce mécanisme ne masque ni panne durable du fournisseur ni erreur applicative. Aucun test désactivé. À valider dans la CI du prochain commit.

### 11 décembre — V92, cent cartes et contrôle des passages
- Stabilisation Gradle sauvegardée : dbde565. Quatre essais locaux du script avec commande simulée confirment réussite immédiate, arrêt sur erreur de compilation, récupération après 429 et arrêt après trois refus.
- Vingt passages coraniques supplémentaires : total 100 cartes (40 coraniques, 60 issues des hadiths). Arabe et sources verrouillés, résumés originaux FR/EN/TR/DE/AR, contexte des prophètes, aides latines, favoris et lecture interne. Aucune répétition obligatoire inventée.
- Les extraits sont conservés sans réécriture des mots arabes ; 28:16 et 71:28 sont coupés à la fin de la demande, le verset complet reste accessible. 23:97 mentionne sa continuation. Tous les liens et textes de contrôle : docs/duas-quran-sources.md et tests/fixtures/duas-quran-sources.json.
- Cache V92, tests Node et CSP exécutés. CI et APK du dernier candidat à contrôler ; aucun changement des moteurs natifs. Prochaine étape : audios réels et contrôles navigateur. Objectif 200+ encore non atteint ; 99 noms, Qudsi, apprentissage et design à poursuivre sans remplir artificiellement le catalogue.

### 11 décembre — Extension du contrôle 429 au premier job Android
- dbde565/48706389403 : le même refus Maven 429 s’est produit dans le premier job, avant le démarrage du job émulateur. Le préchargement avec relance bornée s’applique donc également avant les tests unitaires du premier job ; il compile les tests sans les exécuter. Les trois portes testDebugUnitTest, lintDebug et connectedDebugAndroidTest restent strictes et sans relance automatique.
- Lot 100 cartes sauvegardé : f8ed6fc. Nouveau contrôle Android requis. Les refus fournisseurs persistants doivent rester des échecs visibles, pas être transformés en succès.

### 11 décembre — V93, vingt enregistrements documentés et décodés
- Douze correspondances nouvelles, toutes explicites, mot pour mot (hors signes/ponctuation) entre le texte arabe existant et l’étape de récitation OpenDua v0.0.5 : OD-030, 034, 035, 046, 108, 154, 182, 187, 192, 215, 260 et 263. Le contexte de chaque page fournisseur correspond à la carte retenue. Pas d’association automatique avec une variante de texte.
- Les 20 MP3 (8 existants + 12 nouveaux) ont réellement été téléchargés et entièrement décodés avec FFmpeg sans erreur. 3 089 920 octets au total, chaque fichier sous 2 Mio. HTTP audio/mpeg, CORS autorisant l’origine de l’application, durées et SHA-256 enregistrés dans docs/duas-audio-verification.json. Cela confirme l’intégrité technique, pas une écoute humaine certifiée de la prononciation : revue indépendante et recette S25 Ultra encore nécessaires.
- Licence relue : https://opendua.org/licence/audio, CC BY 4.0, crédit Muhammad Jumah affiché. Lecture/téléchargement restent volontaires ; aucune requête audio avant action, coexistence audio existante et suppression individuelle conservées. Pas de modification Media3/Bluetooth/Tilawa/microphone.
- Cache V93, tests de concordance étendus au registre entier et contrôle des preuves. CI finale à suivre ; aucun APK déclaré validé tant que tous les tests Android ne sont pas verts. Correctif 429 étendu au premier job : cc4fbca.

### 11 décembre — Couverture des huit portes de validation
- V93 publiée : 9d31d62, 257/257 tests Node locaux réussis, contrôle CSP réussi. Les 20 associations audio et preuves techniques sont sauvegardées.
- Audit de tous les workflows Chromium : quran-offline.yml utilisait encore ubuntu-latest. Épinglé lui aussi à ubuntu-24.04, en conservant exactement sa suite navigateur. Les autres jobs Chromium étaient déjà épinglés.
- Le changement de version du shell déclenche désormais aussi Mushaf livre navigateur et la disponibilité des dépendances ; le candidat peut ainsi obtenir ses huit contrôles sur le même commit, plutôt que réutiliser des résultats anciens.
- Chromium a pu être téléchargé depuis Google, mais son lancement local échoue car l’environnement interdit le socket Unix de processus (Operation not permitted). Les tests n’ont pas pu exercer l’application localement ; ne pas compter ces lancements comme échecs fonctionnels ou comme tests réussis. CI Ubuntu 24.04 reste la référence.
- Les suites GitHub sont en cours ; conserver les résultats exacts et les liens APK au prochain point de reprise. Aucun changement de fonctionnalité dans cette étape.

### 11 décembre — V94, tests de navigation proportionnés au catalogue
- f8ed6fc : Home 48706666769, 51/52 scénarios réussis ; seul échec : 40 ouvertures successives dans un unique test limité à 30 secondes, expiration à 18:10. Les références déjà parcourues étaient correctes ; pas de panne applicative démontrée.
- Chaque référence coranique du catalogue dispose désormais de son propre test de navigation, avec le même délai de 30 secondes et les mêmes contrôles : référence affichée, vraie activation du bouton, rubrique Coran visible, référence soumise exacte, sources des hadiths préservées au retour. Aucune référence ignorée, aucun délai global allongé.
- Catalogue synchrone chargé par require(ESM), supporté par Node 22 CI ; collecte locale Playwright vérifiée sans lancement navigateur. 91 tests Accueil après développement du paramétrage (contre 52 dont un regroupait 40 références).
- Cache V94 pour le candidat de validation des huit workflows, sans nouveau contenu. Préparation Android 429 déjà franchie sur cc4fbca ; attente du résultat complet du candidat final.

### 11 décembre — Conservation vérifiable des APK testés
- Candidat précédent : f3933b8 (100 cartes, 20 audios, 257 tests Node, 91 scénarios Accueil collectés). Les huit workflows ont été déclenchés pour ce candidat.
- Ajout d’un artefact `deen-one-android-tested`, créé seulement après succès des tests unitaires, lint et tests Android API 35 sur émulateur. Il contient l’APK, son SHA-256, l’identification de source et `validation.json` (commit, branche, version, lien du run, périmètre réellement testé et limites).
- Conservation 90 jours sur GitHub Actions. L’artefact APK debug du job de compilation reste disponible pour diagnostic mais ne doit pas être présenté comme validé si le job émulateur échoue. Les contrôles Web et la recette physique restent distincts et nécessaires.
- Dernier résultat Android/CI à vérifier avant toute annonce de validation ou fusion. Prochaine étape immédiate : relever huit résultats sur le même candidat, corriger tout échec, enregistrer le lien exact de l’artefact et sa date d’expiration.

### 11 décembre — Sources et décisions conservées pour la prochaine rubrique
- `docs/RELIGIOUS-CONTENT-NEXT.md` rassemble les limites précises, les sources consultées pour les 99 noms, les Qudsi et le parcours de prière, ainsi que les choix de design déjà approuvés. Ne pas présenter ces rubriques comme développées.
- Point à préserver : Bukhari 7392 ne donne pas une liste ; la transmission énumérée Tirmidhi 3507 est marquée Da’if (Darussalam) sur la source consultée. Construire des fiches sourcées individuellement, sans transformer une liste pédagogique en attribution prophétique certaine.
- Candidat fonctionnel Web f3933b8 : six portes déjà vertes au contrôle, Accueil et Android en cours. cfe1a05 ajoute uniquement l’archivage APK testé ; résultats à consigner dès achèvement.


### 11 décembre — Reprise hors Work, correctif navigateur
- Tête vérifiée à la reprise : 09968f7. Régression 48707742979 verte ; Android cfe1a05/48707418234 vert ; sur f3933b8 les sept portes hors Accueil sont vertes (dont Android). Accueil 48707303613 : validation Node verte, navigateur 39/91 réussis, 52 échecs avec `ReferenceError: exports is not defined in ES module scope` au chargement dynamique des modules Duas depuis les tests CJS.
- Correctif 3e671a19 : remplacement des 12 imports dynamiques côté Node des modules Duas par require(ESM), déjà utilisé à la collecte des tests et pris en charge par Node 22. Imports exécutés dans le navigateur inchangés. Aucun scénario ni assertion supprimé, Ubuntu 24.04 conservé. Le correctif reste à confirmer par la nouvelle CI ; pas de fusion.
- Catalogue inchangé : 100 cartes, 20 audios, 257 tests Node réussis au dernier bilan local V93. Suite : vérifier les 91 scénarios Accueil puis reprendre les lots sourcés. Recette sur S25 Ultra distincte.


### 11 décembre — V95, reprise du catalogue
- Correctif 3e671a1 : étapes npm test et npm run test:home réussies sur 48709270276 ; régression 48709270321 et récitation 48709270275 vertes. Android cfe1a05/48707418234 vert, artefact testé https://github.com/demirerol35-max/Denn-one/actions/runs/48707418234/artifacts/16485047015 (expiration 11 mars 2027). Test physique distinct.
- Cinq textes arabes issus de sources relues le 11 décembre : https://sunnah.com/muslim:2717, https://sunnah.com/muslim:2724, https://sunnah.com/bukhari:6390, https://sunnah.com/bukhari:6376, https://sunnah.com/muslim:600. Titres, sens originaux et aides latines, cinq langues, thèmes existants. Muslim 600 est une louange approuvée, pas une obligation. Aucun audio ajouté, aucune fréquence inventée. 105 cartes, 20 associations audio. Cache V95 et test de sources. Pas de test local exécuté lors de cette reprise par connecteur ; CI à vérifier avant fusion.


### 11 décembre — V96, trois invocations supplémentaires
- V95 47ec2df : huit workflows réussis sur le même commit (Android 48709891205, Accueil 48709891174, régression 48709891202, récitation 48709891196, offline 48709891179, Mushaf navigateur 48709891223, éditions 48709891134, dépendances 48709891147). Les cinq passages arabes V95 ont été revérifiés sur les pages Sunnah.com.
- Ajout des passages arabes originaux consultés sur https://sunnah.com/bukhari:6386 (bénédiction, extrait), https://sunnah.com/bukhari:6316 (lumière), https://sunnah.com/muslim:2706a (protection). Cinq langues, phonétique, sources et tests dédiés ; aucun audio nouveau ni répétition inventée. Les variantes déjà présentes n’ont pas été ajoutées pour gonfler le compteur. 108 cartes, 20 audios, cache V96. Tests locaux non exécutés via connecteur ; CI à confirmer. Aucune fusion.


### 11 décembre — V97, enrichissement et préparation de la prière
- V96 4aa257d : huit workflows verts sur le même commit (Android 48711129839, Accueil 48711129858, régression 48711129783, récitation 48711129840, offline 48711129890, Mushaf navigateur 48711129835, éditions 48711129820, dépendances 48711130055).
- Textes arabes contrôlés sur https://sunnah.com/muslim:2712 (coucher), https://sunnah.com/muslim:477 (redressement après rukūʿ), https://sunnah.com/bukhari:6393 (extrait de qunūt, protection des croyants opprimés). Les contextes et limites sont précisés dans les cinq langues. Pas de nouvelle obligation ni fréquence. 111 cartes, 20 associations audio, cache V97, tests dédiés. Validation GitHub en attente, aucun test local exécuté via connecteur. Aucune fusion ni modification des moteurs natifs.


### 11 décembre — V98, salawat, défunts et purification du cœur
- V97 bb2153c : huit workflows verts sur le même commit (Android 48713404186, Accueil 48713404231, régression 48713404187, récitation 48713404184, offline 48713404237, Mushaf navigateur 48713404246, éditions 48713404286, dépendances 48713404320).
- Quatre nouvelles cartes, sources arabes effectivement consultées : https://sunnah.com/muslim:406a (salawat), https://sunnah.com/muslim:963a (début de l'invocation funéraire), https://sunnah.com/muslim:920a (extrait de la prière pour Abu Salama), https://sunnah.com/bukhari:6368 (extrait final sur la purification). Les extraits et pronoms masculins du récit sont explicités, autres formulations de salawat reconnues. Cinq langues, phonétique, cache V98, tests dédiés. 115 cartes, 20 associations audio, aucune fréquence ni audio ajouté. Aucun test local exécuté via connecteur. CI à confirmer, relecture religieuse indépendante encore nécessaire. Aucune fusion.


### 11 décembre — V99, dhikr et récitations de prière nocturne
- V98 aae2be5 : huit workflows verts sur le même commit (Android 48715259979, Accueil 48715259966, régression 48715259965, récitation 48715259922, offline 48715259915, Mushaf navigateur 48715259919, éditions 48715259850, dépendances 48715259848).
- Quatre cartes : textes arabes comparés aux pages https://sunnah.com/muslim:2696 (premier dhikr), https://sunnah.com/muslim:771a (deux formules distinctes, rukūʿ et sujūd), https://sunnah.com/bukhari:6335 (court extrait). Les contextes sont explicités, sans obligation ni répétition inventée. Les variantes de détresse déjà couvertes n'ont pas été ajoutées. 119 cartes, 20 audios, cinq langues, phonétique, cache V99 et tests dédiés. Relecture religieuse indépendante à prévoir. Pas de test local exécuté via connecteur. CI à vérifier, pas de fusion.


### 11 décembre — V100, pluie excessive, caractère et fin de prière
- V99 c32809b : huit workflows réussis sur le même commit (Android 48771103424, Accueil 48771103429, régression 48771103395, récitation 48771103551, offline 48771103517, Mushaf navigateur 48771103413, éditions 48771103399, dépendances 48771103414).
- Quatre cartes, arabe comparé aux textes consultés ce jour sur https://sunnah.com/bukhari:6342 (pluie excessive), https://sunnah.com/muslim:771a (extrait de l’ouverture sur le comportement et formule complète avant le salut), https://sunnah.com/muslim:2722 (dernière demande, savoir bénéfique et humilité). Les extraits sont signalés ; aucune fréquence inventée ni obligation supplémentaire. 123 cartes (40 coraniques, 83 hadiths), 20 audios, cinq langues, phonétique, cache V100 et tests dédiés. Relecture religieuse indépendante nécessaire. Aucun test local exécuté via connecteur ; CI à vérifier avant fusion.


### 11 décembre — V101, famille, visites et pèlerinage
- V100 2b48752 : huit workflows réussis sur le même commit (Android 48800237310, Accueil 48800237191, régression 48800237215, récitation 48800237379, offline 48800237416, Mushaf navigateur 48800237342, éditions 48800237322, dépendances 48800237190).
- Quatre cartes, texte arabe original contrôlé sur https://sunnah.com/bukhari:6344 (Anas), https://sunnah.com/muslim:975 (version de Zuhayr, visite au cimetière), https://sunnah.com/muslim:1184a (Talbiyah prophétique, sans les ajouts rapportés d’Ibn Umar), https://sunnah.com/bukhari:5656 (visite au malade). Contexte explicite dans les cinq langues, pas de garantie de guérison ni de fréquence inventée. 127 cartes (40 coraniques, 87 hadiths), 20 audios, cache V101, tests dédiés. Relecture religieuse indépendante nécessaire. Aucun test local exécuté via connecteur. CI à vérifier avant fusion.


### 11 décembre — V102, dhikr, aumône, repas et ouverture de prière
- V101 a05985d : huit workflows réussis sur le même commit (Android 48801802129, Accueil 48801801200, régression 48801801274, récitation 48801801508, offline 48801801595, Mushaf navigateur 48801801359, éditions 48801801211, dépendances 48801801686).
- Quatre cartes, arabe comparé aux textes consultés : https://sunnah.com/bukhari:6403 (tahlil, cent récitations journalières explicitement attestées, sans nouveau compteur), https://sunnah.com/muslim:1078a (aumône, formule au pluriel), https://sunnah.com/bukhari:5458 (repas), https://sunnah.com/muslim:601 (ouverture de la prière, non présentée comme obligation). Les variantes Muslim 2714a, 2730a et Bukhari 6380 n'ont pas été ajoutées car proches de cartes existantes. 131 cartes (40 coraniques, 91 hadiths), 20 audios, cache V102, cinq langues, tests dédiés avec verrouillage des textes arabes du lot. Aucun test local exécuté via connecteur ; CI et relecture religieuse indépendante à confirmer. Aucune fusion.


### 11 décembre — V103, premier lot de vingt invocations
- V102 43bcbb3 : huit workflows réussis sur le même commit (Android 48805094729, Accueil 48805094372, régression 48805094355, récitation 48805094367, offline 48805094395, Mushaf navigateur 48805094357, éditions 48805094378, dépendances 48805094275).
- Demande Erol : lots de vingt. Extension à Sunan Abi Dawud et Jamiʿ at-Tirmidhi, en conservant la qualification attribuée au spécialiste indiqué sur Sunnah.com. Les références du lot sont https://sunnah.com/abudawud:5095, https://sunnah.com/abudawud:5094, https://sunnah.com/abudawud:1522, https://sunnah.com/abudawud:5074, https://sunnah.com/abudawud:5068, https://sunnah.com/abudawud:4023, https://sunnah.com/tirmidhi:3513, https://sunnah.com/abudawud:2130, https://sunnah.com/abudawud:2602, https://sunnah.com/abudawud:5054, https://sunnah.com/abudawud:5088, https://sunnah.com/abudawud:5090, https://sunnah.com/abudawud:1516, https://sunnah.com/abudawud:1554, https://sunnah.com/abudawud:3106, https://sunnah.com/abudawud:2357, https://sunnah.com/tirmidhi:3522, https://sunnah.com/tirmidhi:3444. Sahih, hasan ou chaîne hasan selon les évaluations affichées ; 2603, 5052, 5072 et Tirmidhi 3451 écartés (faibles). Pour 4023, Al-Albani exclut l'ajout relatif aux péchés ultérieurs de son évaluation hasan ; les cartes ne revendiquent aucun de ces mérites. Tirmidhi 3513 conserve le texte de l'édition consultée avec mention de la variante sans karīm. Les extraits sont explicités et les fréquences indiquées seulement lorsqu'elles figurent dans les récits. Aucun audio ajouté.
- 151 cartes (40 coraniques, 111 hadiths), 20 associations audio, cinq langues, phonétique, cache V103. Affichage exact de la collection, qualification et évaluateur, y compris arabe ; favoris acceptant les deux collections tout en conservant validation des identifiants. Tests de texte arabe, langues, sources, qualification, favoris et unicité. Aucun test local exécuté via connecteur. CI et relecture religieuse indépendante à confirmer, aucune fusion.


### 11 décembre — V104, deuxième lot de vingt
- V103 b1eb5ab : huit workflows réussis sur le même commit (Android 48807439220, Accueil 48807439143, régression 48807439255, récitation 48807439117, offline 48807439084, Mushaf navigateur 48807439018, éditions 48807439307, dépendances 48807439317).
- Sources arabes et qualifications consultées : https://sunnah.com/abudawud:3767, https://sunnah.com/abudawud:4020, https://sunnah.com/abudawud:5045, https://sunnah.com/abudawud:5067, https://sunnah.com/abudawud:4859, https://sunnah.com/tirmidhi:3502, https://sunnah.com/tirmidhi:3524, https://sunnah.com/tirmidhi:3443, https://sunnah.com/abudawud:1425, https://sunnah.com/tirmidhi:3501, https://sunnah.com/tirmidhi:3551, https://sunnah.com/tirmidhi:3563, https://sunnah.com/tirmidhi:3475, https://sunnah.com/tirmidhi:3591, https://sunnah.com/abudawud:5051, https://sunnah.com/muslim:2695, https://sunnah.com/abudawud:850, https://sunnah.com/abudawud:1537, https://sunnah.com/tirmidhi:3418, https://sunnah.com/tirmidhi:2035. 5045 : Al-Albani authentifie le texte hors mention des trois répétitions, qualification explicite en cinq langues ; 4859 : hasan sahih. Muslim 2695 ne nécessite pas d'évaluation supplémentaire affichée. Les candidats faibles ou fabriqués (5083, 5096, 5075, 5081, Tirmidhi 3521, 3599, 3432, 3455, 3450) sont écartés. Extraits signalés ; aucune nouvelle obligation, aucun nouvel audio. 171 cartes (40 coraniques, 131 hadiths), 20 associations audio, cache V104, tests dédiés. Aucun test local exécuté via connecteur. CI et relecture religieuse indépendante à confirmer ; aucune fusion.


### 11 décembre — V105, troisième lot de vingt
- V104 40f56ea : huit workflows réussis sur le même commit (Android 48822494476, Accueil 48822494872, régression 48822494867, récitation 48822494854, offline 48822494444, Mushaf navigateur 48822494398, éditions 48822494486, dépendances 48822494416).
- 20 passages arabes consultés dans les références suivantes : https://sunnah.com/muslim:402a, https://sunnah.com/muslim:594a, https://sunnah.com/muslim:593a, https://sunnah.com/bukhari:6372, https://sunnah.com/bukhari:6360, https://sunnah.com/bukhari:6385, https://sunnah.com/muslim:2186, https://sunnah.com/muslim:2185, https://sunnah.com/abudawud:1430, https://sunnah.com/abudawud:1525, https://sunnah.com/abudawud:5058, https://sunnah.com/tirmidhi:3445, https://sunnah.com/abudawud:1495, https://sunnah.com/abudawud:5085, https://sunnah.com/abudawud:5112, https://sunnah.com/abudawud:1510, https://sunnah.com/abudawud:1544, https://sunnah.com/abudawud:1547, https://sunnah.com/abudawud:1549, https://sunnah.com/abudawud:1552. Les extraits et variantes sont identifiés, les évaluations attribuées (5058 : chaîne sahih selon Al-Albani). Candidats faibles 5079, 5069, 5084, 5087, 1524, 1546 et Tirmidhi 3431 écartés, de même que les doublons proches. Comparaison normalisée des textes nouveaux avec le catalogue quotidien avant commit et nouveau test de non-duplication, sources, cinq langues, favoris et intégrité arabe. 191 cartes (40 coraniques, 151 issues des hadiths), 20 associations audio, cache V105. Aucun nouvel audio. Pas d'exécution locale via connecteur. CI et relecture religieuse indépendante à confirmer ; aucune fusion.


### 11 décembre — V106, quatrième lot de vingt, seuil de 200 dépassé
- V105 56302ba : huit workflows réussis sur le même commit (Android 48829018748, Accueil 48829018757, régression 48829018811, récitation 48829018724, offline 48829018756, Mushaf navigateur 48829018850, éditions 48829018763, dépendances 48829018740).
- 20 passages arabes consultés dans les références suivantes : https://sunnah.com/muslim:1342, https://sunnah.com/muslim:963a, https://sunnah.com/abudawud:5074, https://sunnah.com/abudawud:5090, https://sunnah.com/tirmidhi:3444, https://sunnah.com/abudawud:1510, https://sunnah.com/tirmidhi:3502, https://sunnah.com/bukhari:6397, https://sunnah.com/bukhari:6336, https://sunnah.com/tirmidhi:3490, https://sunnah.com/muslim:485, https://sunnah.com/muslim:771a, https://sunnah.com/muslim:2655, https://sunnah.com/muslim:920a. Plusieurs cartes complètent des passages distincts de hadiths déjà référencés, et ne sont donc pas 20 nouveaux hadiths indépendants. Trois passages historiques nominatifs sont signalés ; aucune généralisation de ces noms. 5090 : chaîne hasan selon Al-Albani ; 5074 et 1510 : sahih ; Tirmidhi 3444 et 3490 : hasan selon Darussalam, 3502 : sahih. Textes faibles 5092, 5093, 5057, Tirmidhi 3491, 3523, 3562 et 3520 non retenus. Contrôle normalisé des doublons exacts avant commit et test dédié. 211 cartes (40 coraniques, 171 passages de hadiths), 20 associations audio, cache V106. Relecture religieuse indépendante, audit des chevauchements sémantiques et développement audio restent nécessaires ; aucun test local exécuté via connecteur. CI à confirmer. Aucune fusion.


### 11 décembre — V107, audit du catalogue et qualification des sources
- V106 99ef76f : huit workflows réussis (Android 48831876905, Accueil 48831877043, régression 48831876926, récitation 48831876921, offline 48831876980, Mushaf navigateur 48831876970, éditions 48831876962, dépendances 48831877155).
- 211 fiches conservées ; 171 fiches de hadiths provenant de 146 identifiants de source distincts. Deux paires de textes identiques dans des situations distinctes, six inclusions textuelles relevées ; décisions et limites documentées dans docs/duas-catalogue-audit.md. Correction du libellé générique hadith en cinq langues pour ne pas présenter un hasan comme sahih. Qualification nominative conservée. Tests de recoupements explicites, affichage des grades et inventaire audio. 20 associations directes, 191 fiches sans audio dédié ; licence OpenDua consultée, aucun nouveau téléchargement ni écoute. Cache V107. CI à confirmer et relecture religieuse indépendante nécessaire. Aucune fusion.


### 11 décembre — V108, audit reproductible des récitations audio
- V107 58d451b : huit workflows réussis (Android 48834660312, Accueil 48834660421, régression 48834660351, récitation 48834660394, offline 48834660542, Mushaf navigateur 48834660311, éditions 48834660554, dépendances 48834660516).
- Catalogue OpenDua v0.0.5 consulté, 249 enregistrements annoncés ; licence audio CC BY 4.0 confirmée sur https://opendua.org/licence/audio. Téléchargement local impossible (DNS indisponible). Ajout de scripts/audit-dua-audio.mjs et trois tests hors réseau : correspondance arabe stricte, exclusion des étapes ambiguës, multiples, répétées ou à compléter, versions et récitant fixés. Maximum 20 candidats par exécution, téléchargement borné, CORS, MIME, MP3, empreinte SHA-256, décodage complet ffmpeg, durée, rapport JSON. Intégration dans le workflow de disponibilité existant (aucun test précédent supprimé). Les cinq fiches coraniques historiques ne sont pas incluses dans cette recherche de candidats. Aucun enregistrement automatiquement activé : écoute et revue éditoriale nécessaires. 211 fiches, 20 audios existants, cache V108 ; CI et rapport à confirmer. Aucune fusion.


### 11 décembre — V109, correction du runner audio
- V108 520bc3a : échec du workflow External dependency availability, run 48836572052, job 150164849708. Le journal confirme les contrôles npm/CDN et les trois tests unitaires audio réussis. Ubuntu 26.04 via ubuntu-latest : arrêt immédiat à command -v ffmpeg, code 1, avant toute tentative de lecture du catalogue. Aucun rapport audio produit.
- Runner fixé à Ubuntu 24.04 ; installation explicite du paquet ffmpeg si ffmpeg ou ffprobe manque, puis affichage des versions et maintien des vérifications existantes. Délai CI porté à 15 minutes pour l'installation. Cache V109 pour relancer les huit validations. Aucun test désactivé ; 211 fiches et 20 audios conservés. CI et accès au catalogue externe à confirmer ; aucun nouvel audio ni fusion.


### 11 décembre — V110, 19 nouveaux audios techniquement vérifiés
- V109 3e67657 : 8/8 workflows réussis (Android 48836920632, Accueil 48836920593, régression 48836920620, récitation 48836920443, offline 48836920496, Mushaf navigateur 48836920605, éditions 48836920483, dépendances 48836920429). Job 150166092395, rapport artifact 16551139179 : 206 fiches comparées, 22 candidats uniques, 7 ambigus, 158 sans correspondance, 20 traités, 20 techniquement vérifiés, 0 rejet technique, 2 restant à traiter.
- Sélection manuelle de 19 candidats à partir du journal réel, nouvelle comparaison stricte du texte avec le catalogue local, URL figée, taille, empreinte SHA-256, CORS et décodage complet déjà constatés dans le journal. Licence audio https://opendua.org/licence/audio vérifiée (CC BY 4.0, crédit Muhammad Jumah pour OpenDua). Abou Dawoud 4023 vêtement laissé de côté à cause des parenthèses et points de suspension, le matcher écarte désormais les ellipses et un test dédié a été ajouté. Support des noms MP3 suffixés (OD-188-2 etc.) dans les assertions sans supprimer les vérifications de domaine/version. Registre de preuve complété, aucune écoute humaine revendiquée. Intégration uniquement sur branche review, pas de fusion ; validation par écoute indispensable avant publication définitive. 211 fiches et 39 associations directes en version de test, cache V110 ; nouvelle CI à confirmer.


### 11 décembre — V111, objectif 117 enregistrements (tripler les 39)
- Demande Erol : tripler la couverture audio. V110 98c6bd8 : à la dernière consultation 6/8 workflows verts, Android et Home V2 encore en cours ; dépendances 48839223109 réussies, job 150174281800 : deux nouveaux candidats uniques techniquement vérifiés, sept ambigus, 159 sans correspondance. Aucun échec constaté à ce moment. Les deux fichiers OD-125 et OD-123 sont associés aux textes existants après comparaison stricte, preuves SHA-256, CORS et décodage complet tirées du journal ; écoute humaine toujours en attente. 41 associations pour 211 fiches.
- OpenDua annonce 249 pistes (https://opendua.hdfund.org/credits/), données et audio CC BY 4.0, crédit à respecter (https://opendua.org/licence/audio et https://opendua.hdfund.org/developers/). Pour dépasser la limite de correspondances exactes avec nos fiches actuelles, le rapport propose désormais les invocations complètes enregistrées absentes de la liste comparée, avec références, texte, traduction fournisseur et éventuels recoupements. Les options ambiguës sont documentées sans sélection automatique. Les cinq fiches coraniques historiques restent hors du scan. Toute nouvelle fiche nécessite contrôle du hadith et de sa qualification, traduction originale en cinq langues, déduplication complète, contrôle technique et écoute ; le rapport n'active rien. Aucun audio inventé ; pas de fusion. Objectif 117, non encore atteint. Cache V111 et trois nouveaux tests ; CI à confirmer.


### 11 décembre — V112, sélection contextualisée et nouvelles fiches enregistrables
- V110 98c6bd8 et V111 6af8214 : 16/16 workflows réussis. V111 : Android 48839847950, Accueil 48839847699, régression 48839848350, récitation 48839847733, offline 48839847535, Mushaf navigateur 48839847885, éditions 48839847585, dépendances 48839847927. Job 150176512251 : 0 candidat unique restant, 7 ambigus, 159 sans correspondance, 102 candidats éditoriaux (non validés religieusement ni téléchargés).
- Six choix précis issus des options réelles du rapport : {"bukhari:5376-meal":"OD-178-1","muslim:2734a-meal":"OD-264-1","bukhari:6224-sneeze":"OD-188-1","bukhari:6224-reply":"OD-188-3","abudawud:4859-gathering":"OD-196","muslim:2695-fourwords":"OD-257"}. Pour Bismillah à l'entrée du domicile aucun contexte exact disponible dans les options, non retenu. Alhamdulillah après le repas : piste de dhikr générale, texte identique ; pas de prétention à une piste spécifiquement consacrée au repas. Quatre paroles : piste 257, sélection d'une version de texte identique, écoute encore requise. L'audit n'accepte un choix que s'il appartient aux options exactes du catalogue et n'active aucun audio. Nouveau test.
- Cinq fiches intégrées sur la base de l'arabe OpenDua confronté aux sources affichées : https://sunnah.com/abudawud:30 (sahih Al-Albani), https://sunnah.com/abudawud:873 (sahih Al-Albani), https://sunnah.com/bukhari:799 (deux formules distinctes), https://sunnah.com/tirmidhi:3424 (hasan Darussalam). Les textes et les usages ont été comparés aux pages arabes ; paraphrases originales en cinq langues, phonétique, références, tests. Les MP3 correspondants sont uniquement candidats au prochain contrôle. 216 fiches, 41 audios intégrés, jusqu'à 11 candidats pour vérification technique, cache V112. Aucun test supprimé, aucun nouvel audio activé, écoute humaine et CI à confirmer ; pas de fusion.


### 11 décembre — V113, 51 enregistrements et quatre fiches supplémentaires
- V112 ac3b8b0 : 8/8 workflows réussis (Android 48844906309, Accueil 48844906553, régression 48844906441, récitation 48844906529, offline 48844906439, Mushaf navigateur 48844906310, éditions 48844906534, dépendances 48844906487). Job 150194514106 : 211 fiches comparées, 10 candidats vérifiés, 0 rejet technique, 2 ambigus, 159 sans correspondance et 97 candidats éditoriaux. Ajout des dix pistes d'après le journal réel : texte concordant, URL fixe, taille, CORS, SHA-256, décodage complet. Aucune écoute humaine revendiquée. Le onzième candidat abudawud:873-majesty est ambigu entre les pistes 037 et 045 (même texte, inclinaison ou prosternation) ; choix de 037 pour le prochain audit, pas d'activation avant preuve technique. muslim:2018a-home reste sans choix adapté au contexte.
- Quatre nouvelles fiches à partir des entrées OpenDua 003, 028, 048, 061. Comparaison avec les textes arabes effectivement consultés https://sunnah.com/tirmidhi:3401 (sahih Darussalam, hasan par At-Tirmidhi), https://sunnah.com/abudawud:775 (sahih Al-Albani, divergence de chaîne signalée), https://sunnah.com/abudawud:874 et https://sunnah.com/abudawud:792 (sahih Al-Albani). Titres et résumés originaux en cinq langues, translittération, contrôle de doublons exacts. Candidats audio non activés. 220 fiches (40 coraniques, 180 hadiths) et 51 associations audio en branche review. Objectif 117 ; cinq pistes supplémentaires attendent l'audit. Cache V113, deux tests ajoutés. CI et écoute indépendante à confirmer ; aucun test supprimé, aucune fusion.


### 11 décembre — V114, 56 audios et deux variantes attestées
- V113 922a971 : 8/8 workflows réussis (Android 48847415175, Accueil 48847415127, régression 48847415199, récitation 48847415173, offline 48847415122, Mushaf navigateur 48847415120, éditions 48847415119, dépendances 48847415333). Job 150203507293 : 5 candidats vérifiés, 0 rejet technique, 1 ambigu, 159 sans correspondance et 93 candidats éditoriaux. Ajout des cinq pistes du journal réel avec concordance arabe, taille, URL fixe, CORS, SHA-256 et décodage complet. Aucune écoute humaine revendiquée.
- Deux variantes nouvelles, sans modifier les précédentes, vérifiées sur les textes arabes des sources réellement consultées : https://sunnah.com/muslim:234b et https://sunnah.com/bukhari:3370. Correspondance exacte normalisée aux entrées OpenDua 013 et 053 ; 013 contient deux points finaux, retirés de la fiche en suivant le hadith. Audio à vérifier avant activation. La formule complémentaire de Tirmidhi 55 n'a pas été retenue (édition Darussalam : da'if) ; les variantes audio dont le texte diffère des éditions consultées ne sont pas assimilées automatiquement. Rapport éditorial affichant 45 candidats au lieu de 20 dans le journal, sans augmenter le nombre de téléchargements. Relecture indépendante de l'ensemble des références, traductions et qualifications toujours nécessaire ; aucun test local via connecteur. 222 fiches, 56 audios en branche review, objectif 117. Deux nouveaux tests, cache V114. CI à confirmer ; aucun test supprimé, aucune fusion.


### 11 décembre — V115, 58 audios et cinq nouveaux candidats
- V114 a41e3b5 : 8/8 workflows réussis (Android 48855019898, Accueil 48855019936, régression 48855019984, récitation 48855019991, offline 48855019916, Mushaf navigateur 48855019873, éditions 48855019906, dépendances 48855019975). Job 150230330138 : 2 candidats vérifiés, 0 rejet technique, 1 ambigu, 159 sans correspondance et 91 candidats éditoriaux. Ajout des deux pistes du journal réel avec concordance arabe, taille, URL fixe, CORS, SHA-256 et décodage complet. Aucune écoute humaine revendiquée.
- Cinq fiches dont les textes arabes ont été consultés sur https://sunnah.com/abudawud:4020 (usage des Compagnons rapporté par Abou Nadra ; grade du récit Sahih Al-Albani, pas de prétention à une parole prophétique), https://sunnah.com/bukhari:6324 (variante coucher), https://sunnah.com/bukhari:4563 (formule coranique 3:173 également rapportée dans le hadith), https://sunnah.com/muslim:3005 (invocation du jeune croyant dans un récit) et https://sunnah.com/muslim:2664 (rappel face aux difficultés). Concordance normalisée avec les entrées 007, 105, 128, 132, 144 du rapport OpenDua. Aucune modification des variantes existantes ; les formules 027 et 056 divergent des textes Bukhari 744 et 832 consultés, donc non assimilées. 227 fiches dont 58 associations audio en branche review, objectif 117. Cinq nouveaux candidats à télécharger. Relecture indépendante de toutes les références et qualifications toujours nécessaire ; aucun test local via connecteur. Deux tests ajoutés, cache V115. CI à confirmer ; aucun test supprimé, aucune fusion.


### 11 décembre — V116, 63 enregistrements (palier de 60 dépassé)
- V115 8195582 : 8/8 workflows réussis (Android 48857361196, Accueil 48857361159, régression 48857361186, récitation 48857361183, offline 48857361153, Mushaf navigateur 48857361242, éditions 48857361298, dépendances 48857361150). Job 150238632268 : 5 candidats vérifiés, 0 rejet technique, 1 ambigu, 159 sans correspondance, 86 candidats éditoriaux. Ajout des cinq pistes du journal réel, avec texte correspondant, URL fixe, taille, CORS, SHA-256 et décodage complet. Aucune écoute humaine revendiquée.
- Nouvelles fiches après consultation effective des textes arabes et comparaison normalisée au rapport OpenDua : https://sunnah.com/bukhari:5674, https://sunnah.com/muslim:2730a, https://sunnah.com/abudawud:1427. Rejet des doublons exacts et des formulations non concordantes. Le contexte du Witr, si retenu, est explicitement distingué du classement du fournisseur. Les formulations du soir d'Abou Dawoud 5068 et Tirmidhi 3391 consultées ne correspondent pas à la piste 078 du soir ; aucune assimilation. Le récit Tirmidhi 3528 est classé faible par Darussalam, non retenu. Rapport éditorial étendu à 100 lignes au maximum pour couvrir la réserve actuelle, sans augmenter les téléchargements (20 maximum). 230 fiches et 63 audios sur la branche review, objectif 117. Les nouvelles pistes candidates doivent passer les contrôles techniques. Relecture indépendante et écoute restent nécessaires ; aucun test local via connecteur. Cache V116, CI à confirmer. Aucun test désactivé ni fusion.


### 11 décembre — V117, 65 enregistrements et nouvelles fiches
- V116 7eacb22 : 8/8 workflows réussis (Android 48867801807, Accueil 48867801864, régression 48867801863, récitation 48867801815, offline 48867801829, Mushaf navigateur 48867801854, éditions 48867801887, dépendances 48867801839). Job 150275761755 : 2 candidats vérifiés, 0 rejet technique, 2 ambigus, 159 sans correspondance, 83 candidats éditoriaux. Ajout des deux pistes du journal réel avec correspondance exacte du texte, URL, taille, SHA-256, CORS et décodage complet. Aucune écoute humaine revendiquée.
- Sélection contextualisée de OD-117 (qunut-in-the-witr-prayer-2) pour abudawud:1427-refuge ; audio non activé avant vérification. Fiche mise à jour dans les cinq langues. Bismillah entrée au domicile sans piste spécifique, non retenue.
- 5 fiches nouvelles, textes arabes comparés aux pages consultées : https://sunnah.com/bukhari:846, https://sunnah.com/bukhari:1014, https://sunnah.com/bukhari:1014, https://sunnah.com/muslim:1151a, https://sunnah.com/abudawud:5125. Le récit Abu Dawud 5125 est hasan selon Al-Albani et décrit la réponse d'un homme. Bukhari 1014 comprend deux invocations distinctes dans un seul récit ; la formule de pluie courte est conservée. Bukhari 1032 ne contient pas Allahumma dans l'édition consultée, piste OD-172 non assimilée ; Bukhari 2048 ne contient pas la formule recherchée, non retenu. Les nouvelles pistes restent candidates. 235 fiches et 65 audios sur la branche review, objectif 117. Relecture indépendante et écoute restent nécessaires. Cache V117, CI à confirmer. Aucun test désactivé ni fusion.


### 11 décembre — V118, 71 enregistrements et nouvelles fiches
- V117 203ab07 : 8/8 workflows réussis (Android 48871189578, Accueil 48871189579, régression 48871189557, récitation 48871189549, offline 48871189619, Mushaf navigateur 48871189548, éditions 48871189559, dépendances 48871189569). Job 150287827200 : 6 candidats vérifiés, 0 rejet technique, 1 ambigu, 159 sans correspondance, 78 candidats éditoriaux. Ajout des six pistes du journal réel avec correspondance exacte du texte, URL, taille, SHA-256, CORS et décodage complet. Aucune écoute humaine revendiquée. Le Witr utilise OD-117 ; retrait de la note de développement du résumé utilisateur.
- 4 nouvelles fiches, passages arabes consultés dans les recueils et comparés au rapport : https://sunnah.com/abudawud:3854, https://sunnah.com/abudawud:3213, https://sunnah.com/bukhari:3780, https://sunnah.com/abudawud:1169. Abu Dawud 3854, 3213, 1169 : sahih selon Al-Albani ; Bukhari 3780 : paroles d'un Compagnon, explicitement distinguées des paroles prophétiques. Les pistes correspondantes attendent la vérification technique. Muslim 2055a comporte وأَسْقِ contre وَاسْقِ dans le catalogue audio, non assimilés automatiquement. Abu Dawud 1176 (hasan) présente une différence orthographique dans وأحي, non intégré à ce stade. 239 fiches et 71 audios sur la branche review, objectif 117. Relecture indépendante et écoute restent nécessaires. Cache V118, CI à confirmer. Aucun test désactivé ni fusion.


### 11 décembre — V119, 75 audios et une nouvelle fiche
- V118 a49957a : 8/8 workflows réussis (Android 48876037345, Accueil 48876037360, régression 48876037398, récitation 48876037346, offline 48876037337, Mushaf navigateur 48876037386, éditions 48876037322, dépendances 48876037396). Job 150304880199 : 4 candidats vérifiés, 0 rejet technique, 1 ambigu, 159 sans correspondance, 74 candidats éditoriaux. Ajout des quatre pistes du journal réel avec correspondance exacte du texte, URL, taille, SHA-256, CORS et décodage complet. Aucune écoute humaine revendiquée.
- Tirmidhi 3444 : https://sunnah.com/tirmidhi:3444 (arabe et grade Hasan Darussalam consultés). Les trois souhaits successifs sont groupés pour la mémorisation, pas présentés comme une récitation continue prescrite ; les deux extraits existants restent. Correspondance stricte à l'entrée 213 du catalogue audio ; MP3 encore candidat. Abu Dawud 1176 : https://sunnah.com/abudawud:1176 consulté, mais la graphie du catalogue diffère et le contrôle strict a refusé la fiche ; non ajoutée. Aucune normalisation assouplie. Deux tests ajoutés. 240 fiches et 75 audios en branche review, objectif 117. Relecture indépendante, écoute et CI V119 restent nécessaires. Prochaine piste : étudier la prise en charge explicite de Nasai et Ibn Majah, sans modifier les références existantes. Cache V119. Aucun test désactivé ni fusion.


### 12 décembre — V120, 76 enregistrements
- V119 a43295f : 8/8 workflows réussis (Android 48878376406, récitation 48878376539, régression 48878376424, Mushaf 48878376403, offline 48878376467, accueil 48878376432, éditions 48878376446, dépendances 48878376407). Audit job 150313047828 : 1 candidat vérifié, 0 rejet, 1 ambigu, 159 sans correspondance, 73 candidats éditoriaux.
- Ajout OD-213 pour tirmidhi:3444-fulltravel à partir de la preuve technique réelle (SHA-256, taille, CORS et décodage complet). Les trois souhaits restent présentés comme une aide à la mémorisation d'un dialogue. 240 fiches, 76 pistes. Test dédié ajouté, cache V120. Aucune écoute humaine ni validation CI V120 revendiquée. Aucun test désactivé ni fusion. Suite : étudier Nasai et Ibn Majah, puis poursuivre les ajouts sourcés.


### 12 décembre — V121, extension aux six recueils
- V120 50d843d : 8/8 workflows réussis (dépendances 48953708949, récitation 48953709018, éditions 48953708950, Mushaf 48953709015, offline 48953708931, accueil 48953708929, régression 48953708906, Android 48953708999). Audit job 150566663789 : 0 candidat nouveau vérifié, 1 ambigu, 159 sans correspondance, 73 candidats éditoriaux.
- Ajout des collections Nasai et Ibn Majah dans les libellés, identifiants de favoris et sauvegarde privée. Sources effectivement consultées : https://sunnah.com/nasai:1301, https://sunnah.com/ibnmajah:3878, https://sunnah.com/ibnmajah:2825. Pour Nasai 1301, qualification sahih Al-Albani vérifiée aussi sur https://fawazahmed0.github.io/hadiths/books/nasai/1301 et variante référencée https://dorar.net/h/uxdHvjyx?sims=1. Ibn Majah 3878 : deux passages regroupés pour mémorisation; 2825 : singulier, pas de confusion avec la piste au pluriel. Correspondances strictes OpenDua relevées : nasai:1301-forgiveness=; ibnmajah:3878-nightwake=; ibnmajah:2825-farewell=. Aucun audio activé sans téléchargement et preuve technique. 243 fiches, 76 audios. Test dédié des langues, références, favoris et restauration privée; cache V121. CI et relecture indépendante à confirmer; aucun test supprimé ni fusion.


### 12 décembre — V122, nouvelles fiches et candidats audio
- V121 d2f60d6 : 8/8 workflows réussis (offline 48979965921, accueil 48979965870, éditions 48979965910, dépendances 48979965875, Mushaf 48979965883, régression 48979965826, récitation 48979965853, Android 48979965918). Audit job 150650276993 : 0 candidat nouveau vérifié, 1 ambigu, 162 sans correspondance, 71 candidats éditoriaux.
- Ajouts après consultation effective des textes arabes sur https://sunnah.com/muslim:407, https://sunnah.com/tirmidhi:3458, https://sunnah.com/nasai:4683 et comparaison stricte aux entrées OpenDua entry-000054, entry-000180, entry-000202. Titres, translittération et résumés originaux en cinq langues; grade Hasan Darussalam pour Tirmidhi 3458 et Nasai 4683. Le texte de Muslim 2712 ne contient pas le premier إني de la piste 103; Ibn Majah 2424 inverse les termes finaux de 202; Ibn Majah 3794 est classé faible dans l'édition consultée; Tirmidhi 3432 est classé faible par Darussalam malgré l'appréciation de Tirmidhi. Non retenus pour ce lot. Les trois références V121 ont également été revérifiées sur les textes arabes Sunnah.com; la qualification Nasai 1301 nécessite une source de grade séparée. 246 fiches, 76 audios. Aucun audio nouveau activé avant vérification technique. Test ajouté, cache V122. CI et écoute indépendante à confirmer; pas de fusion ni test supprimé.


### 12 décembre — V123, 79 enregistrements et reprise après interruption
- V122 10c6ef8 : 8/8 workflows réussis (offline 48993407552, accueil 48993407539, Android 48993407547, éditions 48993407599, dépendances 48993407660, récitation 48993407542, régression 48993407640, Mushaf 48993407579). Audit job 150692906158 : 3 candidats vérifiés, 0 rejet, 1 ambigu, 162 sans correspondance, 68 candidats éditoriaux.
- Ajout des pistes OD-054, OD-180 et OD-202 après contrôle strict des trois textes existants et lecture du journal technique réel : URL fixe, taille, SHA-256, CORS et décodage complet. Aucune écoute humaine revendiquée. 246 fiches, 79 audios, objectif 117. Nouveau test de non-régression, cache V123. Aucun test local via connecteur; CI V123 à confirmer. Aucune modification du Coran, Media3, Tilawa ou sauvegarde; aucun test supprimé ni fusion. Reprendre à partir du HEAD de cette branche si la conversation est interrompue.


### 12 décembre — V124, trois invocations sourcées supplémentaires
- V123 df352cb : 8/8 workflows réussis (Mushaf éditions 48997591430, dépendances 48997591435, récitation 48997591474, régression 48997591445, Mushaf navigateur 48997591447, accueil 48997591429, offline 48997591439, Android 48997591434). Job 150706391735 : 0 candidat nouveau vérifié, 1 ambigu, 162 sans correspondance, 68 candidats éditoriaux.
- Trois nouvelles fiches : https://sunnah.com/bukhari:6363, https://sunnah.com/ibnmajah:1498 et https://sunnah.com/ibnmajah:1499. Textes arabes effectivement consultés et concordance stricte avec les entrées OpenDua 121, 157 et 158 vérifiée. Ibn Majah 1498 et 1499 classés hasan par Darussalam. Variante Bukhari 6363 conservée à côté de 6369 avec différence d’ordre explicitée. Le nom générique de 1499 est expliqué. Les textes de Ibn Majah 3558 (da'if Darussalam), Abu Dawud 5095 (absence du premier wa dans la source), Ibn Majah 3727 (instruction sans formule exacte) et Bukhari 2822 (formulation différente) ne sont pas assimilés. 249 fiches, 79 audios ; aucune activation audio sans preuve technique. Nouveau test, cache V124. CI et écoute indépendante à confirmer; aucun test supprimé ni fusion, pas de tests locaux via connecteur.


### 12 décembre — V125, palier de 80 audios dépassé
- V124 d834853 : 8/8 workflows réussis (dépendances 48998747073, éditions 48998747151, récitation 48998747087, régression 48998747085, Mushaf navigateur 48998747047, offline 48998747045, accueil 48998747081, Android 48998747146). Job 150710112771 : 2 candidats vérifiés, 0 rejet, 2 ambigus, 162 sans correspondance, 65 candidats éditoriaux.
- Ajout des pistes OD-157 et OD-158 après contrôle strict des textes et preuve technique issue du journal : URL, taille, SHA-256, CORS et décodage intégral. Les textes et les grades Hasan Darussalam de https://sunnah.com/ibnmajah:1498 et https://sunnah.com/ibnmajah:1499 ont été consultés et reconfirmés, ainsi que l'arabe de https://sunnah.com/bukhari:6363. Pour ce dernier, sélection contextualisée de OD-121 (soucis et tristesse) plutôt que OD-137 (dettes) parmi les deux options exactes du journal; pas d'activation avant contrôle technique. Le Bismillah à l'entrée du domicile reste ambigu et non sélectionné. Deux tests ajoutés. 249 fiches, 81 audios, objectif 117; cache V125. Aucune écoute humaine revendiquée, aucun test local via connecteur, aucune fusion ni suppression de test. CI V125 à confirmer.


### 12 décembre — V126, 250 fiches et 82 audios
- V125 310585d : 8/8 workflows réussis (éditions 49001810189, Mushaf navigateur 49001810213, dépendances 49001810207, récitation 49001810164, régression 49001810197, offline 49001810260, accueil 49001810212, Android 49001810180). Job 150720090120 : 1 candidat vérifié, 0 rejet, 1 ambigu, 162 sans correspondance, 65 candidats éditoriaux.
- Ajout OD-121 pour Bukhari 6363 : texte de https://sunnah.com/bukhari:6363 consulté, concordance stricte, SHA-256, taille, CORS et décodage intégral du journal. Pas d'écoute humaine revendiquée. Nouvelle fiche Nasai 1309 (https://sunnah.com/nasai:1309, sahih Darussalam, texte arabe consulté), concordance stricte avec entrée OpenDua 056 ; traduction originale et phonétique en cinq langues, audio non activé avant vérification technique. Les textes consultés Tirmidhi 3426, Muslim 588b, Nasai 1310, Abu Dawud 983 et Nasai 1523 ne correspondent pas strictement aux pistes examinées; non assimilés. 250 fiches, 82 audios, objectif 117; nouveau test, cache V126. CI à confirmer, relecture indépendante et écoute nécessaires. Aucune fusion ni suppression de test; pas de tests locaux via connecteur.


### 12 décembre — V127, passage au précontrôle audio en masse
- V126 54edb09 : 6/8 workflows verts, Android et accueil encore en cours au dernier relevé, aucun échec observé. Audit 49004203045, job 150727793663 : 1 candidat vérifié, 0 rejet, 1 ambigu, 162 sans correspondance, 64 candidats éditoriaux.
- Ajout OD-056 pour Nasai 1309 (https://sunnah.com/nasai:1309, arabe et qualification sahih Darussalam revérifiés dans cette session), preuve SHA-256, taille, CORS et décodage intégral. Ajout de Nasai 5479, arabe et grade sahih Darussalam effectivement consultés sur https://sunnah.com/nasai:5479, correspondance stricte OD-060, contexte fin de prière; audio non activé avant vérification technique.
- Demande Erol : faire les ajouts en bloc. Le script effectue désormais un précontrôle technique de jusqu'à 64 candidats éditoriaux en une exécution CI, par groupes de quatre, budget indicatif 5 minutes (arrêt avant groupe suivant), limite absolue 80, téléchargement borné par fichier et mêmes contrôles existants. Rapport séparé des candidats techniques de fiches déjà sourcées : religieux et écoute restent en attente; rien n'est activé automatiquement. Les candidats non traités sont explicitement listés. L'option 64 est activée dans le workflow pour ce lot et pourra être remise à zéro après collecte du rapport afin de ne pas répéter inutilement les téléchargements. Tests de limites, rejet et absence d'approbation ajoutés. 251 fiches, 83 audios, objectif 117; cache V127. Aucune fusion, aucune désactivation de test. Aucun test local via connecteur; CI V127 à confirmer.


### 12 décembre — V128, conservation du lot technique et intégration des textes vérifiés
- V127 e884af6 : 8/8 workflows verts (Android 49004564221, accueil 49004564193, dépendances 49004564346, régression 49004564236, éditions 49004564217, Mushaf navigateur 49004564280, récitation 49004564245, offline 49004564201). Job 150728972769 : 63 pistes éditoriales traitées, 62 vérifiées, 1 rejet OD-004 (taille), aucune restante. Archivage de toutes les preuves dans docs/duas-audio-editorial-preflight-v127.json. Précontrôle massif désactivé par défaut après collecte pour éviter les téléchargements répétés ; aucun test supprimé.
- Ajout OD-060 pour Nasai 5479 avec preuve du journal. Nouvelles fiches intégrées avec leurs pistes : bukhari:115-subhanallah https://sunnah.com/bukhari:115; bukhari:6218-takbir https://sunnah.com/bukhari:6218; bukhari:3346-tawhid https://sunnah.com/bukhari:3346. Pour Bukhari 115 et 3346, extraits explicites des paroles du Prophète ; Bukhari 6218, parole d'Omar explicitement identifiée. Textes sources consultés et concordance stricte, traductions originales en cinq langues. Pas de prescription de répétition ajoutée. 
- Exclusions maintenues : Abu Dawud 5084 (faible Al-Albani), Tirmidhi 3431/3432 et 3528 (faibles Darussalam, 3528 aussi variante), Ibn Majah 3794 (faible et variante), Muslim 2055a (أسقاني et non سقاني), Ibn Majah 2825 (singulier), Abu Dawud 5095 (conjonction différente), Tirmidhi 3391 (terminaison du soir différente), Bukhari 1032 (absence de Allahumma), Abu Dawud 1176 (orthographe différente de la piste, à examiner), Nasai 1305 et Abu Dawud 5074/Ibn Majah 3871 (variantes). Aucun élargissement de la normalisation stricte. Les autres preuves ne confèrent pas d'approbation religieuse ou d'écoute. 254 fiches, 87 audios. Cache V128, test de preuve et concordance. CI à confirmer, aucun test local ni écoute humaine revendiqués, aucune fusion.


### 12 décembre — V129, intégration en un lot de 30 audios
- V128 ecac185 : 8/8 workflows verts (Android 49010063946, éditions 49010063917, dépendances 49010063915, régression 49010063935, Mushaf navigateur 49010063963, offline 49010063964, récitation 49010063981, accueil 49010063918).
- 30 nouvelles fiches, 30 pistes issues des preuves techniques du job 150728972769. Textes comparés aux pages Hisn al-Muslim sur Sunnah.com, formulations du recueil distinguées explicitement des citations d'un hadith isolé et références sous-jacentes conservées dans docs/duas-audio-hisn-v129.json. Pas d'attribution automatique de grade sahih à une variante. Parole du compagnon pour le tonnerre et passage coranique au coucher identifiés comme tels. Cinq langues avec résumés originaux et translittération OpenDua adaptée CC BY 4.0, crédit dans l'interface et rapport. Les variantes incertaines, faibles déjà repérées ou non concordantes restent exclues ; garde de doublon conservée. Ajout du type de source Hisn dans l'affichage, les favoris et tests sans affaiblissement des garde-fous. 284 fiches, 117 audios, objectif 117; 0 doublons évités. Cache V129. Écoute humaine et relecture religieuse indépendante non effectuées, CI V129 à confirmer, aucun test supprimé ni fusion.


### 12 décembre — V130, correction de la régression navigateur et dossier Adhan Al-Qatami
- V129 : 7/8 workflows réussis. Home V2 run 49015318999, job navigateur 150763948100 : 41 échecs, 50 réussites. Les assertions comptaient 244 fiches quotidiennes comme hadiths directs au lieu de 214 hadiths directs et 30 compilations Hisn. Aucun autre message d'erreur distinct dans le journal. Corriger les assertions pour compter séparément les deux types, vérifier les liens de source et conserver toutes les assertions de navigation Coran. Nouveau test navigateur pour les 30 fiches Hisn : arabe, source, type, présence d'un audio, favori et libellé arabe. Aucun test désactivé. Ubuntu 24.04 conservé.
- Demande Erol Adhan Nasser Al-Qatami : sources et conditions vérifiées, mais vidéo exacte non authentifiée et droits de redistribution non établis. Dossier dans ADHAN-CREDITS.md, sans intégration non autorisée ni modification des notifications. Import personnalisé existant préservé.
- 284 fiches et 117 associations audio conservées. Cache V130. Nouvelle CI à confirmer ; écoute indépendante et relecture religieuse restent en attente. Prochain chantier : les 99 noms d'Allah puis les 40 hadiths Qudsi, avec sources et cinq langues ; aucune fusion avant CI verte.


### 12 décembre — V131, 55 noms d'Allah et stabilisation du navigateur
- V130 Home V2 run 49024901191 job 150795026728 : 91 tests réussis, 1 échec strict-mode sur .note (trois notes dont celle du lecteur). La note correcte en arabe est présente. Sélecteur corrigé : :scope > .note, assertion et test conservés. Les sept autres workflows réussis.
- Ajout de 55 noms avec écriture arabe, translittération, explication originale en FR/EN/TR/DE/AR, référence du Coran et recherche indépendante. Sources Quran.com pour 59:22, 59:23, 59:24, 2:255, 57:3, 42:11, 85:14, 51:58, 34:26, 39:5, 112:1, 112:2, 3:8, 13:16, 22:63, 2:263, 11:73, 11:61, 2:115, 35:30, 42:19, 42:28, 2:37, 4:99, 9:117, 6:102, 4:86, 4:85 ; distinction entre hadith Bukhari 2736 (nombre, sans liste) et Tirmidhi 3507 (énumération faible). Sélection progressive, pas de prétention à une liste définitive ni répétitions prescrites. Panneau séparé des invocations, émeraude/or, hors ligne via module existant ; liens externes facultatifs pour lire le verset. Relecture religieuse indépendante et CI en attente. Tests unitaires et navigateur ajoutés ; 284 fiches et 117 audios inchangés. Adhan Al-Qatami en attente des droits. Cache V131 ; aucune fusion.


### 12 décembre — V132, catalogue des 99 noms complet
- V131 3ea7a97 : 8/8 workflows réussis. Ajout des 44 noms restants en un lot ; 99 identifiants et écritures uniques, explications originales en cinq langues. Sélection explicite d'Ibn Uthaymin, 81 noms coraniques et 18 de la Sunna ; d'autres listes savantes existent. Références et distinction des sources : docs/allah-names-sources.md. Deux références de Sahih al-Jamiʿ (1744, 1824) avec lien secondaire et qualification attribuée, pas de fausse référence de hadith direct. Recherche et affichage hors ligne conservés, accès source externe facultatif. Tests des 99 noms, 81/16/2 sources, liens et recherche, cache V132. Relecture religieuse indépendante et CI V132 à confirmer. 284 invocations / 117 audios inchangés. Adhan Al-Qatami toujours en attente d'autorisation. Prochain chantier : 40 hadiths Qudsi. Aucun test désactivé, aucune fusion.


### 13 décembre — V133, catalogue pédagogique des 40 hadiths Qudsi
- V132 : huit workflows push réussis, notamment Home V2 49028805765 et Android 49028805847. 99 noms, 284 invocations et 117 associations audio conservés.
- Ajout des 40 fiches numérotées selon https://sunnah.com/qudsi40, avec résumés originaux dans les cinq langues, titres, rapporteurs, collections, liens individuels vers les textes intégraux, recherche et sept thèmes. Ce sont des résumés et non des traductions intégrales ni des citations attribuées à Allah. Le numéro 23 renvoie aussi à Muslim 2566 ; les mentions de collections ne constituent pas une qualification indépendante de chaque version. Aucun audio ajouté pour ces fiches ; pas de texte intégral hors ligne revendiqué. La relecture religieuse indépendante et l'intégration de textes arabes intégraux à partir d'une source réutilisable restent nécessaires. Le panneau local est disponible hors connexion grâce au module existant. Tests unitaires et navigateur, cache V133. Adhan Al-Qatami en attente des droits. Aucune fusion avant validation. Prochain chantier : textes intégraux vérifiés et apprentissage prière/ablutions.


### 13 décembre — V134, apprentissage illustré de la prière
- V133 a8cd26c : huit workflows push réussis (Home 49095881049, Android 49095881066, Mushaf éditions 49095881099, dépendances 49095881048, régression 49095881068, récitation 49095881079, Mushaf navigateur 49095881081, offline 49095881111). 284 invocations, 117 audios, 99 noms et 40 résumés Qudsi conservés.
- Ajout de 20 fiches pédagogiques, 8 étapes d'ablutions, parcours des 5 prières obligatoires à 2/3/4 rakats (deux prosternations par rakat, tashahhud après la deuxième et en fin), 3 conseils sur la tranquillité, l'oubli et l'adaptation aux capacités. Schémas vectoriels originaux simplifiés, navigation précédente/suivante, références, 5 langues, accès Prières et raccourci Apprendre, aucune collecte ni compteur de validité. Accès interne à Al-Fatiha. Basé sur Coran 5:6, Bukhari 1/164/756/757/812/831/1117 et Muslim 498/684a. Différences entre écoles signalées, pas de règle exhaustive ni prescription de formule d'intention. Les récitations intégrales, leur audio, les variantes détaillées des écoles, quiz enfant et relecture religieuse restent à développer. Tests unitaires et navigateur ; cache V134 ; CI à confirmer. Aucune fusion. Adhan Al-Qatami en attente des droits.


### 13 décembre — V135, récitations dans le guide de prière
- V134 : sept workflows réussis, Android encore en cours lors de la préparation V135. Aucun échec observé à ce stade. Aucune fusion.
- 13 formules ou passages réutilisables, dont Al-Fatiha intégrale et Al-Ikhlas (lecture Hafs, sens résumé), tachahhud, salawat, refuge avant le salut, takbir, formules rukūʿ/sujūd, louange et salutation. Texte arabe, phonétique indicative, résumés en cinq langues, liens de référence. Invocation d'ouverture et sourate supplémentaire explicitement présentées comme exemples. Réutilisation des audios existants uniquement après correspondance exacte du texte, crédit CC BY 4.0 et cache de téléchargement existant. Lecture manuelle, arrêt à la navigation et à la fermeture ; aucun audio synthétique, aucune nouvelle piste. Audio Coran via lecteur existant pour Fatiha ; écoute des autres formules sans piste correspondante encore à compléter. 284 invocations / 117 audios / 99 noms / 40 Qudsi conservés. Relecture religieuse indépendante, tests CI et recette physique restent nécessaires. Cache V135.


### 13 décembre — V136, écoles sunnites et quiz familial
- V135 : huit workflows push réussis, notamment Home 49098072451 et Android 49098072436. 284 invocations / 117 audios / 99 noms / 40 résumés Qudsi / 20 leçons / 13 récitations conservés.
- Ajout de quatre thèmes comparatifs (intention, étendue du masḥ, bouche/nez, lever des mains) avec 16 repères de fiqh, filtre par école ou comparaison, cinq langues, sources Dorar et rappel des nuances internes. Pas de jugement de validité ni de moteur de fatwa. Relecture qualifiée avant publication.
- Ajout du quiz familial de 12 questions, 3 réponses proposées, correction et lien de leçon, bilan et reprise à zéro ; pas de minuterie, collecte, compte, classement ni mesure religieuse. Accès Prières et Apprendre ; contenu local hors ligne. Tests unitaires et navigateur, cache V136, CI à confirmer. Prochain chantier : enrichir les illustrations et variantes, développer l'audio manquant et la lecture Qudsi intégrale vérifiée avant publication ; widgets ensuite. Adhan Al-Qatami en attente des droits. Aucune fusion.


### 13 décembre — V137, gestes articulés et téléchargement audio dans le guide
- V136 49968d4 : huit workflows push réussis (Home 49099631899, Android 49099631952, Mushaf éditions 49099631890, régression 49099631909, récitation 49099631926, dépendances 49099631893, Mushaf navigateur 49099631918, offline 49099631913).
- Illustrations vectorielles originales articulées de cinq positions (debout, takbir, rukūʿ, sujūd, assise), tapis indicatif, interpolation des huit points articulaires sur demande uniquement, annulation à la navigation et respect de prefers-reduced-motion. Schémas d'ablutions conservés. Aucun rythme religieux prescrit ; validation pédagogique humaine nécessaire.
- Téléchargement et suppression des audios déjà associés exactement aux formules directement dans le guide, même cache OpenDua, limite de taille et validation MP3 existantes, crédit et lien source, annulation au changement de leçon. Liens internes Al-Fatiha et Al-Ikhlas dans les deux premières rakats (Fatiha seule ensuite). Pas de nouveaux enregistrements ni de synthèse vocale ; les formules sans piste vérifiée restent à compléter. Tests unitaires et navigateur ajoutés, cache V137, CI et recette téléphone à confirmer. 284 invocations / 117 audios / 99 noms / 40 Qudsi / 20 leçons / 13 formules / 12 questions conservés. Adhan Al-Qatami en attente des droits. Aucune fusion.


### 13 décembre — V138, refonte des quatre widgets Android
- V137 ee6b3df : huit workflows push réussis, notamment Android 49100811447 et Home 49100811487. Toutes les fonctions d'apprentissage et le catalogue existant conservés.
- Quatre widgets natifs existants conservés, mêmes providers, IDs de données et préférences theme/opacity. Fond dégradé arrondi avec contour, motifs arches/étoiles locaux facultatifs, quatre palettes, taille de texte compacte/standard/grande, horaires en gras, accent prochaine prière, date secondaire. Images de fond calculées localement avec taille max 320x320 ; pas de réseau ni rafraîchissement supplémentaire. Réglages par instance, aperçu construit avec le même RemoteViews sans actions, annulation et enregistrement explicites. Horloge, compte à rebours, Qibla, date hijri et planification existants préservés. 
- Tests unitaires de bornes/compatibilité, compilation CI et validation réelle sur Samsung/launcher restent à confirmer. Les widgets pensée/verset et galerie de fonds personnalisés seront des ajouts distincts. Aucune fusion ; Adhan Al-Qatami en attente des droits. Cache V138 pour repère de version. Documentation Android : https://developer.android.com/develop/ui/views/appwidgets et https://developer.android.com/reference/android/widget/RemoteViews.


### 13 décembre — V139, trois widgets quotidiens natifs
- V138 d4fde20 : huit workflows push réussis, notamment Android 49102331846 et Home 49102331755. Quatre widgets de prière conservés, sans changement des providers ou préférences existants.
- Ajout des widgets Pensée du jour, Extrait du Coran et Calendrier islamique (sept widgets au total). Les 365 pensées et les 21 extraits coraniques courts sont repris sans réécriture depuis home-reflections.mjs et duas-quran.mjs ; data/widget-daily.json vérifié par tests de parité, cinq langues, sélection par jour local et même modulo 365 que l'accueil. Les extraits sont explicitement nommés comme tels, titre de sens et référence, pas de fausse traduction ni de texte tronqué volontairement. Calendrier Umm al-Qura indicatif via WidgetHijri, date locale du téléphone ; l'ajustement web ±2 jours n'est pas encore synchronisé avec le widget. Paramètres et aperçu partagés avec V138 ; ouverture de l'application au toucher, pas de nouvelle permission ni réseau. Actualisation par l'alarme commune avec minuit local pour les widgets quotidiens ; périodicité Android existante conservée. Tests JS de parité, structure et tests Kotlin de sélection/validation ajoutés. CI et recette sur téléphone à confirmer ; aucune fusion. Adhan Al-Qatami en attente des droits. Cache V139.


### 13 décembre — V140, galerie de fonds et compatibilité écran verrouillé
- V139 b318b39 : sept workflows réussis au contrôle, Android 49104023708 encore en cours. Aucun échec observé ; aucune fusion.
- Galerie native de neuf combinaisons originales et six motifs (dégradé, arches, étoiles, mosaïque, croissant, horizon), vignettes générées localement, état sélectionné, aperçu commun aux sept widgets. Identifiants historiques 0–2 conservés, nouvelles valeurs 3–5 ; opacité et taille du texte préservées à la sélection. Aucune photo personnelle, permission, réseau ou texte religieux décoratif. Tests des bornes et presets ajoutés.
- Les trois widgets quotidiens sans localisation déclarent home_screen|keyguard et initialKeyguardLayout. Les quatre widgets de prière restent home_screen (ville et horaires). Aucun contournement du verrouillage, aucune permission spéciale ni notification permanente. Disponibilité dépend du système/hôte et du choix utilisateur, recette physique Samsung/LockStar nécessaire. Documentation : https://developer.android.com/develop/ui/compose/glance/create-app-widget ; https://developer.android.com/reference/android/appwidget/AppWidgetProviderInfo ; https://www.samsung.com/uk/support/mobile-devices/one-ui-8-widgets-on-your-samsung-galaxy-s25/ ; https://galaxystore.samsung.com/detail/com.samsung.systemui.lockstar . L'ajustement hégirien web ±2 reste à synchroniser. Tests structurels et Kotlin, CI à confirmer, cache V140. Adhan Al-Qatami en attente des droits. Catalogue et sept providers préservés.


### 13 décembre — V141, synchronisation du calendrier hégirien Android
- V139 b318b39 et V140 1c22372 : seize workflows push réussis, notamment Android 49104023708 et 49104687677. Sept widgets et galerie validés par CI.
- Réutilisation du réglage web deen-hijri-offset (−2 à +2 jours) comme source de vérité. Synchronisation via le pont Android existant (origine HTTPS, document principal et chemin Deen One déjà contrôlés) au démarrage, changement et retour dans l'application. Valeurs strictement entières et bornées côté Kotlin, stockage local, redraw seulement si changement. Les anciens APK peuvent ignorer le message. Le réglage n'affecte que la date hégirienne Deen Royal et Calendrier islamique, pas les horaires, alarmes, date grégorienne ni sélection pensée/extrait. L'écart est indiqué dans le calendrier. Conversion native Umm al-Qura toujours indicative ; les bases de calendrier web/natif et le fuseau du lieu de prière peuvent différer autour de minuit. Tests Kotlin et navigateur ajoutés, cache V141, aucune fusion. Pas de nouvelle permission, ni nouvel audio. Relecture et recette physique restent nécessaires ; Adhan Al-Qatami en attente des droits.


### 13 décembre — V142, galerie visuelle de thèmes et fonds de l’accueil
- V141 50508dc : huit workflows push réussis, notamment Android 49106048743 et Home 49106048772. Calendrier hégirien partagé validé en CI.
- Galerie dans les paramètres : aperçu des cinq modes existants (système, clair, sombre, Royal, rouge et or), 10 choix de fonds dont 7 nouveaux motifs originaux CSS, sélection avec état visible, aperçu distinct, sauvegarde/annulation/réinitialisation. Fond d’accueil uniquement, aucune réorganisation de Home V3 ni modification du lecteur Coran. Compatibilité de la clé deen-home-background-v1 et des trois modes historiques ; photo personnelle conservée localement, validation MIME et JPEG borné, annulation d'une lecture en cours, aucun upload. Suppression photo confirmée par sauvegarde. Cinq langues. Aucun changement de script inline/CSP. Tests de structure et navigateur, cache V142 ; CI et recette sur téléphone à confirmer. Les modes globaux existants ne sont pas multipliés ; animations et nouveaux thèmes globaux restent des chantiers séparés. Aucune fusion. Adhan Al-Qatami en attente des droits.


### 13 décembre — V143, changement du nom public en Noor Al-Imene
- Décision Erol : remplacer le nom public Deen One par Noor Al-Imene. Accueil, titre, écran d’ouverture, cinq langues, paramètres, pied de page, lecteur audio web, pages de confidentialité/conditions/suppression, rappels web et aperçu montre ; nom dérivé Noor Royal. Logo graphique conservé. Manifest PWA et label Android actualisés ; instructions iOS de CFBundleDisplayName, projet Xcode non encore créé. Les identifiants package com.deenone.prayers, dépôt Denn-one, URLs, OAuth, fichiers, caches et clés de stockage historiques, formats de sauvegarde application:'Deen One' restent compatibles. Aucun changement de compte, ni migration de données. Le projet Supabase/Google OAuth et les fiches stores externes ne sont pas modifiés. Textes natifs périphériques à harmoniser. Recherche de disponibilité juridique du nom à effectuer avant publication.
- V142 : sept workflows réussis, Home V2 navigateur 98 tests réussis, un échec changement de thème (expected dark, received light). Correction du test pour passer par la navigation Settings au lieu d'afficher artificiellement deux sections et de forcer les clics ; branchement de la galerie sur le handler existant du select. Attentes de noms visibles mises à jour, pas de test désactivé. CSP recalculée et vérifiée contre l'ancienne politique avant remplacement. Cache V143, CI et recette sur téléphone à confirmer. Aucune fusion.


### 13 décembre — V144, animation facultative des fonds d’accueil
- V143 complément de renommage 6d09a6f : huit workflows push réussis, notamment Home 49109227305 et Android 49109227148. Logo, identifiants historiques et nom public Noor Al-Imene conservés.
- Option d'animation lente (32 secondes) des huit motifs CSS existants, sans image distante ni vidéo, aperçu avant sauvegarde, désactivée par défaut, indisponible sur fond du thème et photo personnelle. Respect de prefers-reduced-motion et pause lorsque le document est masqué. Aucun mouvement des cartes ou textes, aucune nouvelle permission, aucune modification du lecteur Coran. Les fonds et photos historiques restent compatibles. Cinq langues. Test navigateur ajouté : aperçu, annulation, sauvegarde, réduction du mouvement, persistance, réinitialisation. Cache V144. CI et mesure de consommation/recette physique non effectuées à ce stade ; aucune fusion. Suite : suivi des prières facultatif. Adhan Al-Qatami en attente des droits.


### 13 décembre — V145, carnet personnel des cinq prières
- V144 7df6f3f : huit workflows push réussis, notamment Home 49116634071 et Android 49116634047.
- Ajout d'un carnet facultatif replié dans Prières, cinq cases réversibles, navigation par date locale du téléphone sur 30 jours, bascule à minuit, suppression intégrale après confirmation. Aucune inscription automatique, aucun score ou jugement religieux, aucun réseau, compte, localisation ou export vers la sauvegarde Coran. Clé distincte de la routine générale existante, non chiffrée dans le stockage local ; données effaçables. Les anciennes dates sont filtrées à la lecture et purgées lors d'une modification. Cinq langues. Tests unitaires et navigateur, cache V145 ; scripts inline et politique CSP inchangés. CI et recette sur téléphone à confirmer ; aucune fusion. Suite : Iftar et Suhoor selon calendrier local.


### 13 décembre — V146, horaires Suhoor et Iftar
- V145 9c28f74 : huit workflows push réussis, notamment Home 49125194700 et Android 49125194617. Carnet local conservé.
- Carte dans Prières, utilisable toute l'année sans supposer que l'utilisateur jeûne. Fajr (fin Suhoor) et Maghrib (Iftar) tirés du même horaire configuré, date civile et fuseau du lieu de prière, conversion DST via prayerInstant, compte à rebours Suhoor avant Fajr puis Iftar ; après Maghrib, prochain Suhoor uniquement si Fajr du lendemain est connu et concordant. Réutilisation du calendrier hors ligne existant, invalidation immédiate sur changement de lieu, aucune requête supplémentaire. Horaires absents/incohérents signalés, pas de calcul arbitraire d'imsak. Cinq langues ; aucune notification, donnée personnelle supplémentaire, ni changement de calendrier religieux. Vérification des horaires locaux recommandée ; référence de principe Coran 2:187. Tests unitaires et navigateur, cache V146, CSP inline inchangée. CI et recette sur téléphone à confirmer ; aucune fusion. Suite : amélioration du Mushaf immersif.


### 13 décembre — V147, lecture épurée du Mushaf
- V146 8897afd : sept workflows réussis au contrôle, Android 49129672851 encore en cours ; aucun échec observé, aucune fusion.
- Mode facultatif Lecture épurée dans le Mushaf, sans dépendance à Fullscreen API, cinq langues, barre de commandes compacte avec précédent/suivant et compteur synchronisés sur les commandes d'origine. Masque les outils de lecture non liés au Mushaf sans déplacer le lecteur audio ni la navigation du bas. Retour par bouton ou Escape, sortie automatique quand la rubrique ou bibliothèque est fermée ; page et édition conservées. Images originales, zoom, favoris, double page, gestes, sécurité et vérification SHA inchangés. Aucun nouveau contenu coranique, aucune activation d'édition ni changement de licence. Tests navigateur (mobile et page corrompue), cache V147, scripts inline/CSP inchangés. CI et recette sur téléphone à confirmer ; aucune fusion. Suite : amélioration Qibla.


### 13 décembre — V148, Qibla : état du capteur et lecture du cadran
- V146 8897afd : huit workflows push réussis. V147 6ee4a02 : sept workflows réussis au contrôle, Android 49130449183 en cours. Aucune fusion.
- Indicateur en cinq langues : direction indisponible (flèche masquée), nord géographique, mesure récente du capteur (indicative). Rejet des valeurs relatives/non finies et des mesures WebKit signalées invalides ; retour au nord après huit secondes sans lecture. Rotation continue par le chemin angulaire le plus court, arrêt du capteur en quittant Prières ou en masquant l'application, annulation des demandes de permission devenues obsolètes. Calcul de direction, GPS et sources existants préservés ; aucune nouvelle permission. Ne prétend pas corriger la déclinaison magnétique ni calibrer physiquement le capteur. Test navigateur avec capteur simulé ; validation réelle nécessaire. Hash CSP recalculé pour le seul script modifié, tous les scripts inline vérifiés, cache V148. CI à confirmer ; aucune fusion.


### 13 décembre — V149, premier lot des textes arabes Qudsi
- V148 4474e03 : huit workflows push réussis, notamment Home 49131309357 et Android 49131309430.
- 15 textes arabes classiques locaux issus de fawazahmed0/hadith-api, concordance de lettres et chiffres avec AhmedBaset/hadith-json ; 19 concordants sur 40, quatre exclus (notes ou attribution). Les deux transcriptions ne sont pas des sources savantes indépendantes. Les 25 autres restent en résumés avec lien source, sans texte incertain. Aucun nouveau grade, traduction intégrale moderne ou audio. 40 résumés et liens conservés, bouton de lecture arabe accessible et distinct du résumé en cinq langues. Provenance et limites dans docs/qudsi-arabic-sources.md. Relecture religieuse indépendante et confrontation aux éditions originales encore nécessaires. Module local ajouté au cache obligatoire V149, tests unitaires et navigateur ; CI à confirmer, aucune fusion.


### 13 décembre — V150, stabilisation du test Iftar
- V149 370cbfd : sept workflows réussis ; Home 49133063468 échoue dans le test navigateur du compte à rebours (06:00:xx attendu, 05:59:55 obtenu). Le test Qudsi arabe et le test Qibla passent.
- Fige la date simulée après le démarrage du navigateur, tout en conservant les timers actifs ; contrôle exactement 06:00:00 puis 05:59:58 deux secondes plus tard, et conserve les assertions d'invalidation de l'horaire. Le test de transition Fajr reste inchangé. Aucun test désactivé, aucun changement de code applicatif, de CSP ou de cache. CI à confirmer ; aucune fusion.


### 13 décembre — V151, deuxième lot arabe Qudsi
- V150 a05534c : Home 49153191547, régression 49153191605 et récitation 49153191534 réussis ; trois workflows déclenchés pour cette modification de test/documentation.
- Sept nouveaux textes classiques (6, 16, 17, 24, 29, 35, 40), comparaison des deux mêmes blobs après conversion des balises de saut de ligne en texte simple, sans notes numérotées ni changement du contenu arabe. 22/40 disponibles localement, 18 en attente ; 40 résumés multilingues conservés. Provenance documentée ; relecture religieuse indépendante requise. Tests unitaires et navigateur étendus, cache V151, aucun script inline ni CSP modifié. CI à confirmer ; aucune fusion.


### 13 décembre — V152, troisième lot arabe Qudsi
- V151 142c0e4 : huit workflows push réussis, notamment Home 49154062396 et Android 49154062442.
- Ajout des textes 27, 30, 31 et 36 après concordance technique des deux blobs déjà référencés, sans altération des variantes explicatives. 26/40 textes locaux, 14 à revoir (notes, attribution ou transcription). Tests unitaires et navigateur étendus pour les longs textes et le maintien des entrées en attente. Cache V152 ; aucun changement inline ni CSP. Relecture indépendante requise, CI à confirmer, aucune fusion.


### 13 décembre — V153, lot éditorial Qudsi
- V152 5c16acb : huit workflows push réussis, notamment Home 49159453125 et Android 49159453121.
- 13 textes ajoutés après comparaison des deux transcriptions, retrait documenté des seuls appels de notes éditoriaux, correction d'attribution du n°23 (Muslim 2566), restauration du verbe introducteur du n°28 (Bukhari 3463). 39/40 textes arabes locaux, n°26 maintenu en résumé avec avertissement explicite en cinq langues (Tirmidhi 2347, classement discuté). Sources, limites et décisions consignées. Aucun nouveau grade, traduction intégrale moderne ou audio. Tests unitaires/navigateur renforcés, cache V153, aucun inline/CSP modifié. CI et relecture indépendante à confirmer ; aucune fusion.


### 13 décembre — V154, entraînement audio et accès direct aux étapes
- V153 cdf0afe : huit workflows push réussis, notamment Home 49161871783 et Android 49161871802.
- Contrôles communs aux 117 associations audio existantes et aux récitations de l'apprentissage : vitesse 0,75/1/1,25, répétition facultative du fichier, désactivée par défaut, sans imposer de nombre rituel. Réglages temporaires par ouverture, aucune donnée sauvegardée, lecture non automatique, cache et licences existants conservés. Fermeture lors du changement de rubrique/étape, règles d'exclusivité précédentes préservées. Sélecteur d'étape dans les parcours ablutions, prière et conseils, avec titres et rakats ; précédent/suivant et changement de prière restent synchronisés. Cinq langues. Test navigateur ajouté, cache V154, aucune modification inline/CSP. Pas de nouvel enregistrement ; écoute réelle et relecture religieuse restent nécessaires. CI à confirmer ; aucune fusion.


### 13 décembre — V155, bibliothèque d'invocations : sources et audio local
- V154 f868448 : huit workflows push réussis, notamment Home 49165239728 et Android 49165239796.
- Filtres combinables en cinq langues : Coran/hadith/recueil, audio associé/texte seul/téléchargements locaux, catégories, recherche et favoris. Les associations audio utilisent la concordance arabe existante. Index des seules URLs autorisées du cache public audio, lecture explicite à la sélection du filtre, rafraîchissement après téléchargement/suppression et retour dans la rubrique ; état de chargement/erreur et protection contre lectures obsolètes. Les entrées de cache restent contrôlées à la lecture par le validateur MP3 existant. Aucun réseau supplémentaire, aucune donnée personnelle, aucune nouvelle permission. Tests navigateur ajoutés, cache V155, aucun inline/CSP modifié. Les 284 fiches et 117 associations audio sont conservées ; aucune nouvelle licence ni enregistrement. CI et recette sur téléphone à confirmer ; aucune fusion.


### 13 décembre — V156, récitations complémentaires dans le guide de prière
- V155 fc3dea1 : sept workflows réussis dont Home 49166101546 ; Android 49166101580 en cours au contrôle. Aucune fusion.
- Ajout de six formules déjà sourcées dans le catalogue au guide (témoignage après ablutions, deux louanges rukūʿ/sujūd, louange après rukūʿ, deux invocations en sujūd), panneaux facultatifs repliés par défaut et explication en cinq langues : ni liste à réciter intégralement ni obligation. Le redressement utilise désormais OD-038 déjà associé au même arabe. Aucune nouvelle piste ni licence, 117 associations conservées, réutilisation via matchedRecording et cache existants. Arrêt à la fermeture du panneau et à la navigation ; parcours et formules principales inchangés. Test navigateur de concordance, navigation, audio et langue ajouté ; cache V156, aucun inline/CSP modifié. Relecture religieuse et écoute humaine restent nécessaires ; CI V156 à confirmer.


### 13 décembre — V157, quiz familial et révision guidée
- V155 fc3dea1 et V156 d36e001 : 16/16 workflows réussis, notamment Home 49166849675 et Android 49166849727 pour V156.
- 20 questions (+8) en cinq langues, tirées des leçons déjà référencées : intention, mains, bouche, nez, redressement, assise, taslim et adaptation aux capacités. Correction avec accès direct à la leçon locale illustrée et lien source séparé. Bilan des erreurs et reprise des seules questions manquées ou de tout le quiz. Réponses en mémoire de session uniquement, sans compte, classement, minuterie ou jugement religieux. Les leçons et formules existantes restent inchangées. Tests unitaires et navigateur étendus, cache V157, aucun script inline ni CSP modifiés. Relecture pédagogique et religieuse requise, CI à confirmer, aucune fusion.


### 13 décembre — correction du processus de signature Android après refus d'installation
- Capture Samsung : « Application non installée ». Comparaison des APK téléchargés V156/V157 : deux certificats Android Debug SHA-256 distincts (voir docs/android-test-signing.md), malgré identifiant d'application inchangé et versionCode croissant dans CI. Certificat installé non accessible ; ne pas désinstaller sans sauvegarde vérifiée.
- Préparation de la restauration d'une clé de test persistante depuis secret GitHub et empreinte publique épinglée, uniquement sur la branche de revue lors des pushes/dispatchs fiables, hors PR. Sans configuration, CI continue et signale la signature éphémère ; configuration partielle ou incohérente refusée. Vérification apksigner et empreinte publique dans build-info et validation.json. Script d'administration local et documentation ; aucun secret ou clé privée dans le dépôt. Le secret doit être configuré par le propriétaire ; la migration initiale et le test réel de deux mises à jour restent à faire. Aucun changement de fonctionnalité ni désactivation des tests.


### 13 décembre — V158, premiers récits familiaux des prophètes
- V157 : huit workflows réussis ; correctif signature 5e56c3b : Android 49168457883 et régression 49168457886 réussis. Clé permanente non configurée : accès aux secrets GitHub absent. Les APK restent des candidats de test, aucune promesse de mise à jour sans réinstallation.
- Six fiches locales dans Apprendre, résumés originaux et leçons familiales en cinq langues : Adam (2:37), Nuh (11:37), Ibrahim et Ismail (2:127), Yusuf (12:90), Musa (20:25), Yunus (21:87). Versets consultés individuellement sur quran.com le 13 décembre ; liens vers la source et lecture interne du verset exact. Pas de récit complet, chronologie inventée, représentation de prophète ou traduction intégrale copiée. Pas de données personnelles. Cache obligatoire V158, tests unitaires et navigateur ; aucun inline/CSP modifié. Relecture qualifiée et CI nécessaires ; aucune fusion.


### 13 décembre — V159, livre illustré Adam et périmètre de lancement
- Décision Erol : uniquement Adam au lancement ; les autres récits restent dans le catalogue de travail (masqués dans l'interface) et seront développés après publication en lien avec TikTok. Aucun épisode vidéo intégré.
- Six chapitres originaux en cinq langues : 2:30–34, 2:35 et 7:19, 7:20–22, 7:23/2:37/20:122, 2:38–39. Passages consultés sur Quran.com. Six illustrations SVG originales symboliques, sans représentation d'Allah, des anges ou des prophètes ; ni identification de l'arbre ni prétention de représenter le Paradis. Livre local, navigation et reprise par index borné (stockage appareil, non inclus dans la sauvegarde privée), quiz de trois questions sans sauvegarde. Liens vers chaque verset et lecture interne. V158 conserve les six résumés en source, un seul visible. Relecture qualifiée et amélioration visuelle à effectuer avant publication.
- V158 : 7/8, échec dépendances 49174540088 : dépôt packages.microsoft.com HTTP 403 lors de apt-get update avant installation FFmpeg. Restriction des sources apt à Ubuntu signé pour cette installation et retries bornés ; tous les contrôles npm/CDN/MP3 conservés. Cache V159 avec six SVG, tests unitaires et navigateur. Aucun inline/CSP modifié. CI à confirmer, aucune fusion. Signature permanente encore non configurée.


### V160 — lecture familiale Adam et préparation éditoriale post-publication
- V159 : 7/8 workflows réussis au contrôle, dont dépendances 49175802996 ; Android 49175802950 en cours. V160 enrichit les chapitres avec références 38:71, 38:76 et 20:120 consultées sur Quran.com, et invocation arabe de 7:23 consultée ; résumés originaux en cinq langues, six questions/réflexions familiales, sommaire, trois tailles de texte mémorisées localement et références repliables. Six illustrations SVG existantes conservées ; qualité graphique et relecture religieuse restent à valider. Aucun nouveau prophète ni vidéo. Tests ajoutés, cache V160, aucun CSP inline modifié.
- Roadmap : Adam seul avant publication, autres livres et épisodes YouTube/TikTok après lancement. Pas de vidéo ni de chaîne prétendument créée. Priorité suivante après validation : préparation bêta et recette Android physique, signature permanente à configurer. Aucune fusion.


### V161 — préparation bêta, migration du livre et recette physique
- V159 et V160 : 16/16 workflows réussis. V160 Android 49176442830, APK testé 16702413373. Nouveau document docs/BETA-ACCEPTANCE.md : conditions de sortie et matrice de recette. Ne pas confondre CI et essais sur appareils physiques.
- Sauvegarde privée chiffrée étendue aux deux clés du livre d'Adam (page et taille de texte). Validation stricte avant écriture, anciens fichiers compatibles ; aucun ajout du carnet de prières, des jetons, des médias, des réponses aux quiz ou de données personnelles à la sauvegarde. Notice dans cinq langues et test de migration chiffrée, rejet des valeurs invalides sans écriture partielle. Cache V161. Aucun changement de fonctionnalité majeure ni de périmètre de lancement. Aucun test supprimé, CI à confirmer. Signature persistante à configurer, relecture religieuse/visuelle à faire. Aucune fusion.


### V162 — vérification non destructive de la sauvegarde avant migration Android
- V161 : 9 workflows déclenchés, 4 réussis au dernier relevé, aucun échec observé. Ajout du bouton Vérifier sans restaurer : déchiffrement local, validation de la liste de clés et des valeurs déjà contrôlées, nombre d'entrées, aucun accès en écriture au stockage ni appel au préparateur de restauration. Import valide désormais avant confirmation et préparation. Mot de passe effacé après usage, limites explicites en cinq langues. Test unitaire et navigateur (mot de passe correct/incorrect, contenu local inchangé), cache V162. Ne prouve pas une restauration réelle et ne couvre pas toutes les données ; aucune modification du format chiffré ni extension de la collecte. Signature permanente et recette physique restent ouvertes. Aucun test supprimé ni fusion.


### V163 — migration Android 16 et préparation Google Play
- V161 9/9 ; V162 8/9 au contrôle, aucun échec observé, Android 49177811925 en cours. Exigence Google Play API 36 vérifiée le 14 décembre 2026 (docs/GOOGLE-PLAY-PREPARATION.md). SDK 36, AGP 8.10.1, Gradle 8.11.1, Kotlin 2.2.21, Java 17 ; minSdk 26 et applicationId inchangés. Gestion native des marges système/cutout/clavier pour MainActivity et réglages widgets sur Android >=35. Retour prédictif désactivé temporairement pour préserver le retour WebView existant ; migration dédiée ultérieure. CI conserve les tests API 35 et ajoute API 36 en matrice, plus compilation du bundle release non signé (inspection uniquement). Aucun changement des modules Coran, Tilawa, Media3, contenu ou sauvegarde ; aucun test supprimé. Dossier Play et limites documentés. Aucune signature de production, aucun dépôt Play, aucun test matériel déclaré réussi ; pas de fusion. Vérifier la CI et les barres système sur Samsung avant distribution.


### V164 — demande de suppression de compte accessible et multilingue
- V163 : 6/8 workflows réussis au dernier contrôle, aucun échec observé, compilation/tests unitaires Android passés, lint et recette encore en cours. V164 rend la procédure existante directement accessible depuis le compte et les paramètres, sans nouvelle authentification. Page publique cinq langues avec choix indépendant, RTL, adresse copiable et lien e-mail explicite ; aucun identifiant prérempli, aucune transmission automatique ni suppression déclenchée. Android n'autorise ce mailto exact que depuis la page HTTPS dédiée, sur geste utilisateur. Aucun élargissement des bridges natifs. Cache V164, test navigateur ajouté, scripts inline de vision inchangés. Processus opérateur documenté ; suppression réelle Supabase et vérification en environnement de test non effectuées, public URL et réception e-mail à contrôler avant Play. Aucune conformité finale ni fusion.


### V165 — préparation des comptes dédiés sans retarder le développement
- V163 et V164 : 7/8 workflows réussis chacune au dernier contrôle, Android en cours (V163 compilation réussie, émulateurs API 35/36 en cours). Décision utilisateur : créer administration et support lorsque l'application sera prête. Ajout d'une configuration de contact et d'un outil de migration vérifiant les cinq fichiers concernés (pages légales, autorisation native mailto, test navigateur). Contrôles de cohérence intégrés à CI, tests unitaires du changement et du garde-fou de publication. Commande de contrôle de lancement refuse le statut provisoire ou non vérifié ; vérification de réception humaine et revue des autres surfaces requises. Adresse actuelle inchangée, aucun compte ni secret créé. Aucun changement de fonctionnalité ni cache ; aucune fusion.


### V166 — audit initial des permissions et protection des callbacks natifs
- V163 8/8 réussis. V164 7/8 : Android 49179243624, job API 36 151289937633, téléchargement Maven Central HTTP 429 malgré les retries, avant instrumentation ; compilation, lint et API 35 réussis. Relance des jobs échoués demandée avec succès. CI V165 4/4. V166 limite le parallélisme des deux émulateurs sans désactiver de test ni changer de dépôt Maven.
- Audit ciblé de MainActivity, vision, mosques, compte, ressources et service worker : docs/PRIVACY-DATA-AUDIT.md. Mode classique SpeechRecognition distinct de Tilawa WASM ; aucune promesse de traitement vocal intégralement local. Politique de confidentialité enrichie (brouillon, toujours à valider), contact provisoire inchangé et garde-fou V165 conservé. PermissionRequestSlot empêche qu'une réponse d'un dialogue Android annulé par navigation soit livrée à une nouvelle demande, refuse les demandes simultanées micro/GPS et conserve le contrôle d'origine HTTPS ; tests unitaires de concurrence/cancellation ajoutés. Cache V166. Pas de modification du moteur Tilawa, Media3, des horaires ou des contenus. Validation physique, backend, SDK tiers et flux réels restent nécessaires ; aucun test supprimé, aucune fusion.


### V167 — préparation des fiches Play localisées
- V166 : 3/8 workflows terminés avec succès au premier contrôle, aucun nouvel échec à ce relevé ; relance Android V164 encore en cours. Cinq fiches brouillon (FR/EN/TR/DE/AR) sauvegardées dans release/play-listing.json, contrôle automatisé des limites 30/80/4000, de la présence des langues et du nom. Tests positifs/négatifs et intégration dans le workflow dépendances ; aucun changement APK, de contenu religieux ou de CSP. Programme des captures et visuels réels dans docs/PLAY-ASSETS-CHECKLIST.md. Pas de visuels inventés ni de soumission. Relecture linguistique, validation des fonctions, signature, support, audit des données et recette physique restent nécessaires. Aucune fusion.


### V168 — premières corrections de placement après captures Samsung
- V163 8/8, V164 8/8 après relance, V165 4/4, V166 8/8, V167 4/4. Les captures utilisateur du 14 décembre montrent les trois leçons avant les horaires, des raccourcis redondants et alphabet vide ; le code confirme que le conteneur alphabet n'était pas rempli. V168 : horaires et statut en tête de Prières, source/copie, Qibla, réglages GPS/méthode/notifications repliables, carnet conservé. Apprendre : alphabet et exercices regroupés, leçons prière/ablutions, écoles, quiz, Adam dans leur propre rubrique, sans renvoi redondant. 28 lettres interactives rétablies, noms arabes et translittération, cinq langues, pas de reconnaissance vocale ajoutée. Cartes compactes, cibles tactiles conservées. IDs, logique et scripts inline inchangés ; cache V168, tests existants déplacés vers le nouveau parcours sans retirer les assertions de contenu, nouveau test d'ordre et d'alphabet. Recette réelle Samsung encore nécessaire, aucun changement de l'accueil, Coran/Tilawa/Media3 ou contenus. Voir NAVIGATION-REVIEW.md ; audit des autres rubriques à poursuivre. Aucune fusion.


### V169 — retour Android et navigation interne
- V168 : Mushaf navigateur 11/12, échec unique du quiz alphabet car le nouveau panneau était fermé ; correction du parcours de test (ouverture du panneau puis contrôle des 28 lettres, toutes assertions quiz conservées). V169 ajoute Retour visible et localisé dans le bandeau des rubriques, et un gestionnaire partagé pour Android : ferme les dialogues/menus, quitte la lecture épurée ou immersive, puis utilise l'historique interne ; lien direct sans historique revient à Accueil sans créer une boucle. Accueil sans panneau rend la main au système. Android appelle ce gestionnaire uniquement sur vision.html HTTPS de confiance ; fallback WebView si absent. Évite les doubles pressions concurrentes, aucune modification Media3/Tilawa. Hash CSP de l'unique script inline modifié actualisé, ancien hash vérifié, cache V169 et tests navigateur/unitaires ajoutés. Le clavier, le geste retour système, la lecture immersive et la sortie nécessitent un essai réel Samsung ; retour prédictif natif toujours à traiter séparément. Pas de fusion.


### V170 — menu catégorisé et parcours cohérents
- V169 : six workflows réussis au contrôle, notamment Mushaf navigateur, correction alphabet confirmée ; Home et Android pas encore terminés. V170 regroupe les seize destinations existantes en cinq familles dans le menu accueil et le tiroir des rubriques : essentiel, récitation/mémorisation, spiritualité, calendrier/communauté, espace personnel. Les boutons d'origine restent les seuls porteurs de data-tab et des événements de navigation/audio ; le menu contient des raccourcis vers ces routes, une occurrence par destination, pas de nouveaux écrans. Apprendre remplace le libellé Arabe dans les cinq langues. Compte et paramètres accessibles dans le menu, raccourci profil conservé. Titres, état actif, focus, RTL, retour V169, cache offline V170, tests de parcours et inventaire des destinations. Aucun changement de l'accueil approuvé, du contenu, du moteur Coran, Tilawa ou Android natif. Aucun script inline changé. CI et recette réelle à confirmer, aucune fusion.


### V171 — correction rotation Android et retour Coran (audit ciblé)
- V169 Home : 116/117 tests ; V170 Home : 117/118, même échec bouton Retour invisible dans le Coran (49251054113). Six autres workflows V170 réussis, Android en cours au relevé. La règle historique quran-reader.css masquait tout le bandeau même en lecture normale. Supprimée ; mode immersif maintenu. Retour ne consomme plus un écran d'ouverture déjà masqué et ne quitte les modes Coran que sur la rubrique Coran. Cache V171.
- Rotation signalée par utilisateur : MainActivity ne gérait aucune configuration de taille/orientation et Android pouvait recréer la WebView. Déclaration configChanges ciblée, conservation de la WebView, recalcul des insets, fallback de restauration si historique absent. Pas de verrouillage portrait, pas de changement Media3, microphone, Tilawa, données privées ou scripts inline CSP.
- Tests existants conservés, nouveaux tests navigateur (retour/immersion, redimensionnement, ouverture fermée) et instrumentation Android (même Activity/WebView, DOM et route après deux rotations). CI à confirmer ; essai physique Samsung et audit exhaustif des autres rubriques toujours nécessaires. Aucun APK validé ni fusion.


### V172 — audit de navigation et cohérence des tests
- V171 : 5/8 workflows verts, Android encore en cours au relevé ; Mushaf relancé après HTTP 403 et réussi. Home 119/120 : ancien test Retour V169 désormais réussi, nouveau test V171 attendait à tort le bouton de menu supérieur volontairement caché. Offline : cinq assertions historiques exigeaient le bandeau Coran caché (contradictoires avec Retour V169). Tests ajustés à la navigation unique inférieure ; vérification supplémentaire de la visibilité Retour en cinq langues et de la disparition/réapparition en mode immersif. Aucune assertion audio supprimée.
- Menu : après fermeture depuis une rubrique, le focus retournait à un bouton supérieur invisible. Restauration vers le bouton Menu inférieur pour fermeture sans changement de route, avec test bouton/Échap/Retour. Cache V172.
- Audit automatisé ajouté pour les seize rubriques : route active unique, maintien du document, Retour/Menu, absence de débordement horizontal après portrait/paysage/portrait. Vérification navigateur et Android réelle distinctes ; tests non exécutés localement. Pas de changement du contenu religieux, moteur audio/Tilawa, paramètres de sécurité ni fusion. CI V172 à confirmer.


### V173 — audit des ressources audio et de l'historique
- V171 Android réussi ; V172 8/8 workflows réussis, instrumentation API 35/36 et APK testé (49255297113), validation navigateur des seize routes. Recette physique toujours requise.
- WebQuranPlayer : libérer la source du lecteur précédent au remplacement/arrêt/pause, après mémorisation de la position et retrait des callbacks ; conserver les jetons d'annulation et le cache audio explicite. Tests de libération, pause/reprise et changement de verset.
- Historique : l'état natif répété toutes les secondes pouvait réécrire localStorage et recréer les boutons même en pause. Enregistrer immédiatement les transitions/positions réellement modifiées en pause, les changements de piste, et au plus toutes les cinq secondes la progression ordinaire ; ignorer les doublons. Test unitaire des transitions. Requêtes de statut natif sérialisées pour éviter l'empilement lors des délais du bridge ; commandes utilisateur inchangées.
- Cache V173 ; aucun changement Media3 natif, Bluetooth, Tilawa, données religieuses, CSP ou tests existants. Gains batterie/mémoire non mesurés ; CI à confirmer et profilage réel restant. Aucune fusion.


### V174 — rafraîchissements en arrière-plan et stabilité du focus
- V173 : 8/8 workflows push réussis, dont Android 49258559752. Référence stable conservée.
- Accueil : ne plus reconstruire les contrôles du vendredi à chaque minute si la langue et le jour vendredi sont inchangés ; préserve focus et état ouvert. Suspendre les rafraîchissements périodiques de bienvenue et de pensée du jour lorsque le document est caché, reprise via visibilitychange déjà présente.
- Découverte : pas de rafraîchissement automatique du catalogue hors Accueil ou document caché, même lors d'une reconnexion ; actualisation au retour à l'Accueil si échéance atteinte, actualisation manuelle conservée. Événements : ignorer le tick de présentation en arrière-plan Android natif, sans toucher aux alarmes natives ; conserver les rappels de secours Web.
- Deux tests navigateur ajoutés (focus du vendredi, réseau catalogue en changeant de rubrique/reconnexion). Cache V174 ; scripts inline et CSP inchangés. GPS et horloge/prière inline examinés mais non modifiés à cette étape, gains batterie non mesurés. CI à confirmer, pas de fusion.


### V175 — réseau mosquées et calendrier de prière
- V174 : 8/8 workflows verts, Android 49261932003. Référence stable conservée.
- Recherche mosquées : annuler les requêtes Overpass perdantes et toutes les requêtes d'une recherche abandonnée, empêcher le second essai après annulation. Recherche de ville bornée à dix secondes et génération de localisation pour empêcher un ancien GPS de remplacer une ville choisie. Arrêter la recherche automatique lorsque la rubrique/application est cachée ; préserver la sélection manuelle. Trois tests du réseau ajoutés.
- Calendrier de prière : une lecture du cache au lieu de trente, mutualiser uniquement les demandes de la même date, zone, stockage et configuration, délai de reprise de 60 s après échec sans bloquer une autre ville. Deux tests unitaires. Les horaires et calculs eux-mêmes restent inchangés.
- Cache V175, module réseau inclus dans le shell ; pas de modification des scripts inline/CSP, des alarmes ou de Qibla (capteurs déjà arrêtés en arrière-plan). CI et tests sur appareil à confirmer ; aucun gain batterie chiffré, aucune fusion.


### V176 — sauvegarde privée et protection de la restauration
- V175 : sept workflows réussis au relevé, Android encore en cours (49269271904).
- Restauration : ignorer les écritures identiques ; en cas d'erreur, ne supprimer/restaurer que les écritures effectivement réussies, jamais les entrées intactes. Tenter toutes les opérations de rollback et signaler un rollback incomplet. Deux tests quota persistant/première écriture ajoutés.
- Après restauration réussie, empêcher les écritures tardives du lecteur de l'ancien document et masquer la rubrique Coran avant rechargement pour neutraliser l'ancien gestionnaire de position pagehide sans modifier le script inline. Test d'import chiffré et valeur au démarrage après rechargement. Correction de la traduction allemande des exclusions de la sauvegarde. Cache V176.
- Pas de changement du format AES-GCM/PBKDF2, des permissions, de la liste de données privées exportables ni de l'authentification. La reprise de l'état du service audio natif, la connexion Google réelle, la migration signée et la restauration sur appareil restent à vérifier séparément. CI à confirmer ; pas de fusion.


### V177 — session et synchronisation de profil
- V175 8/8 et V176 9/9 réussis, y compris sauvegarde privée et Android (49271444312).
- Session : ignorer la réponse initiale si un événement auth plus récent est reçu ; traiter une exception de vérification serveur sans effacer une nouvelle session. Requêtes de profil différées hors callback Supabase.
- Profil : une opération par propriétaire, invalidée lors du changement de compte, ignorer réponse tardive si modification locale depuis la demande. Borner le prénom à 40 caractères, contrôler le propriétaire de la proposition de mosquée au retour. Réinitialiser le champ mot de passe et l'état récupération au changement de compte/déconnexion, rendre visible le champ de récupération.
- Trois tests de régression ajoutés ; PKCE, politique SDK locale et périmètre des données synchronisées inchangés. Progression locale reste liée à l'appareil (pas un cloisonnement multi-utilisateurs). Test Google réel et configuration serveur/RLS déployée non vérifiés ici. Cache V177, aucune fusion.


### V178 — contact officiel Noor Al-Imene
- Le propriétaire confirme le 14 décembre la création et validation de la boîte dédiée alimenenoor@gmail.com. Remplacement de l'ancien contact dans le menu, les trois pages légales et le parcours de suppression ; contrôle de cohérence étendu à vision.html et aux deux liens Android.
- Android : autoriser uniquement les deux liens mailto exacts, depuis leurs pages d'origine HTTPS autorisées, après geste utilisateur. Aucun envoi automatique. Sujet Contact renommé Noor Al-Imene, scripts inline et CSP inchangés. Tests navigateur et contrôle statique de la restriction.
- Statut configured-unverified maintenu jusqu'au test effectif réception/réponse et ouverture du composeur sur appareil ; aucune modification d'identifiants OAuth, GitHub ou de la console Play. Anciennes versions et historique Git non effacés. Cache V178, CI à confirmer, aucune fusion.


### V179 — localisation de la rubrique Mosquées
- V178 : 8/8 workflows verts, Android 49281367200. Contact officiel intégré ; réception réelle encore à vérifier.
- Traduction des libellés, instructions, placeholders, messages GPS, erreurs réseau, résultats, formulaire de proposition et validation dans FR/EN/TR/DE/AR. Mise à jour dynamique des messages et distances lors du changement de langue ; noms/adresses fournis par les sources conservés. Messages serveur bruts non affichés. Pas de modification des appels GPS, du réseau, des sources ou de la logique de sauvegarde.
- Test navigateur cinq langues, cache V179 ; autres rubriques et affichage RTL physique restent à auditer. CI à confirmer, aucune fusion.


### V180 — localisation des comptes
- V179 8/8 workflows verts, Android 49286978984.
- Libellés du compte, menu profil, aide sans compte, placeholders et attributs accessibles traduits FR/EN/TR/DE/AR. Conserver e-mail et mot de passe en LTR, champ de récupération avec autocomplete new-password. Re-rendre le dernier message lors du changement de langue ; messages d'erreur locaux au lieu de détails serveur bruts, exceptions de requête prises en charge. Aucun changement de fournisseur, des identifiants OAuth ou des données synchronisées.
- Deux tests (navigateur cinq langues et politique d'erreurs). Cache V180, scripts inline/CSP inchangés. Connexion Google et récupération réelle encore à vérifier sur appareil. CI à confirmer, aucune fusion.


### V181 — localisation des réglages Adhan
- V180 8/8 verts après relance du job Android API 35 (archive SDK illisible avant tests, deuxième tentative réussie, run 49292824446).
- Traduire les deux préférences d'alerte, quatre voix/modes, aperçu montre, erreurs de validation audio, d'enregistrement et de notification dans les cinq langues. Actualiser le bouton lecture/arrêt de préécoute au changement de langue et le rendu des rappels Android lors de l'événement de langue. Préserver les préférences, la logique de programmation, le fichier audio, les permissions et la distinction rappels natifs / navigateur. Pas de nouveau son ajouté.
- Recalcul de l'empreinte CSP du seul script inline modifié, vérification de toutes les empreintes et de leur ordre. Test navigateur cinq langues, cache V181 ; aucun résultat physique supposé, aucune fusion. CI à confirmer.


### V182 — accès direct à toutes les rubriques principales
- V181 8/8 verts, Android 49308444475.
- Demande utilisateur : toutes les rubriques visibles dans le menu, horaires de prière et Qibla séparés. Nouvelle page #qibla et entrée dédiée, page #prayer réservée aux horaires et réglages. Deux liens croisés, conserver le calcul de direction et arrêter les capteurs hors Qibla. Le chargement manuel peut aussi fournir le cap estimé depuis la ville en ouvrant Qibla ; pas de seconde demande GPS introduite par le moteur des horaires.
- 17 routes et 13 accès directs supplémentaires dans les deux menus : alphabet/cours, ablutions/prière, écoles, quiz, noms d'Allah, Qudsi, tasbih guidé, routines et rappels Dhikr, Adam, actualités, direct, réglages prières. Les accès secondaires ouvrent le panneau existant et défilent vers lui, sans dupliquer les composants ni les données. Le découpage en pages autonomes de ces panneaux est une étape suivante ; pas de promesse de séparation déjà réalisée. Accueil et barre inférieure existants préservés.
- Libellés cinq langues, tests de routes, menu, navigation Retour et paysage mis à jour. Signatures CSP recalculées (53), cache V182. Validation CI à confirmer et recette physique à faire ; pas de fusion.


### 14 décembre — décision produit, communauté (documentation)
- L'utilisateur demande une rubrique indépendante de publications des membres avec conditions, J’aime et commentaires, après annonce de l'arrivée de l'application.
- Cahier des charges community-roadmap.md actualisé au nom Noor Al-Imene : parcours textuel, pré-modération pilote, pseudonymes, signalement/blocage, réactions uniques, commentaires, autorisations serveur, protection des données, règles proposées, validation par étapes. Photos/vidéos et messagerie hors périmètre du premier pilote. Recette de lancement distincte ajoutée à BETA-ACCEPTANCE.md.
- Aucun changement applicatif, cache, migration serveur, publication ou collecte. V182 reste le dernier candidat logiciel ; ses workflows sont encore en cours au relevé. Pas de fusion. Date d'ouverture de la communauté et règles définitives à valider.

### 14 décembre — décision propriétaire : communauté avant publication et soutien sur l'accueil
- V182 : sept workflows réussis au relevé, Android 49316359340 encore en cours ; candidat logiciel inchangé. Commit documentaire précédent 3f5ce67b.
- La communauté (publications, J’aime, commentaires, modération) devient un critère bloquant du lancement public. Espace de soutien volontaire demandé sur l'accueil. Vision tout-en-un, gratuité intégrale sans publicité ni avantages payants.
- Mise à jour du cahier des charges, de la feuille de route, de la recette et de la préparation Google Play ; nouveau document support-and-donations.md. Révision du choix antérieur de reporter éventuellement la communauté après publication : ce choix est désormais caduc.
- Documentation uniquement. Aucun paiement, prestataire, compte, rôle serveur, migration ou contenu utilisateur activé. Choix juridiques, prestataire et tests réels à valider avant collecte. Pas de fusion.


### 14 décembre — décision produit : récitation prioritaire et accès sans connexion
- V182 8/8 workflows verts, Android 49316359340. Le candidat logiciel reste 1ae91b9 ; commits documentaires ultérieurs sans changement du code.
- Récite toi-même est un critère bloquant du lancement. Lecture du code et des tests : recitation-core.mjs (lecture, mémorisation, examen, enseignant, erreurs, progression, échanges), vision.html (Tilawa, micro classique), tests/recitation.spec.cjs et tests/fixtures/tilawa.cjs (événements simulés, aucune mesure acoustique), modèles ONNX présents dans le dépôt. La présence des modèles ne démontre ni leur disponibilité hors ligne effective ni leur compatibilité physique. Audit micro/traitement et licences restant.
- Nouveau protocole recitation-launch-acceptance.md ; séparer absence de compte et absence d'Internet, conserver la gratuité, indiquer clairement les limitations. Vérifier la reconnaissance réelle, la confidentialité et les ressources hors ligne. Aucune modification du moteur, aucune donnée/audio collecté, aucun test physique prétendu, aucune fusion.


### V183 — pages indépendantes d'apprentissage et histoires
- V182 8/8 verts (Android 49316359340). Les décisions documentaires communauté/soutien/récitation restent bloquantes pour le lancement selon la recette.
- Nouvelles pages #prayer-learning et #prophets, accès directs menu, panneaux principaux ouverts par défaut ; apprentissage de l'arabe reste distinct, écoles et quiz conservent leurs accès directs sur la page prière. Livre Adam, audio, illustrations, quiz et données existants réutilisés sans copie. 19 routes et 10 raccourcis ; retrait du doublon de menu du cours arabe uniquement. Cinq langues. Aucun script inline changé ; cache V183.
- Tests existants adaptés au nouvel emplacement et ouverture initiale, audit paysage étendu, test lien direct/retour/RTL ajouté. CI et recette physique à confirmer ; aucune fusion. Autres panneaux à séparer, communauté, dons et validation réelle Tilawa encore à réaliser.


### V184 — noms d'Allah, hadiths Qudsi et formule de respect
- V183 : six workflows réussis au relevé, Home 49321839917 et Android 49321840068 non terminés. Pas de fusion anticipée.
- Pages autonomes #allah-names et #qudsi, composants existants remontés sans dupliquer textes, références, filtres ni stockage. 21 routes et 8 raccourcis. Les 99 noms et 40 résumés Qudsi (39 textes arabes, un en attente) gardent leur provenance et leurs avertissements. Le catalogue d'invocations reste inchangé.
- Demande du propriétaire : formule de respect pour le prophète Adam, ajoutée au titre de menu/page, titre de la fiche et du livre dans les cinq langues. Aucun changement de citation coranique ou de texte source. Audit des autres mentions et futurs prophètes encore à faire.
- Tests existants adaptés à la navigation, nouvelle recette des deux pages et retour, paysage étendu. Aucun script inline changé, cache V184. CI et recette physique à confirmer. Communauté, dons et récitation restent prioritaires avant lancement.


### V185 — correction ciblée des validations V183/V184
- V183 7/8 verts : Home 49321839917, 133 tests réussis, deux échecs de sélecteurs hérités. V184 : six workflows réussis, Home 49323199433 (134 réussis, deux mêmes sélecteurs), Android 49323199422 (compilation et API 35 réussies ; API 36 échec d'installation APK, zéro test démarré, console émulateur indisponible). Relance des jobs Android V184 en échec demandée avec succès, résultat à confirmer.
- Corriger les deux assertions de destination dans home-v2.spec.cjs : cours et quiz prière sous #prayer-learning, non #arabic. Conserver les assertions fonctionnelles et ajouter contrôle de séparation. Aucun test retiré ni ignoré. Aucun changement de code applicatif, ni du cache V184. V185 désigne ce commit de validation, pas une nouvelle version du cache.
- CI à confirmer ; pas de fusion, pas de nouveau développement tant que les régressions identifiées ne sont pas validées.


### V186 — trois rubriques Dhikr autonomes
- V185 : quatre workflows déclenchés verts (Home 49334146149, Full 49334146713, Recitation 49334146689, External 49334146466). Relance Android V184 49323199422 réussie ; corrections validées, aucun test supprimé.
- Tasbih guidé, routines et rappels de Dhikr disposent de trois pages et entrées indépendantes, 24 routes et 5 raccourcis. Les composants et clés de stockage existants sont conservés, notamment compteurs, vibration, dialogue plein écran, routines, programmation Android. Les rappels ouvrent le panneau et demandent l'état natif uniquement à l'entrée de leur page. Aucun changement de programmation, de permissions ni de données religieuses.
- Libellés cinq langues, tests existants adaptés à leur destination et ouverture, test de navigation/retour, état du compteur et requête native différée, audit paysage étendu. Aucun changement des scripts inline. Cache V186. CI et recette physique à confirmer ; pas de fusion. 

### V187 — Arrêt du micro et bilan de récitation
- V186 1ddbdd7 validée par les huit workflows. Accueil 49337171164 (137 tests), Android 49337171348 (81 tests unitaires et quatre essais sur chaque émulateur API 35 et 36). La recette sur téléphone reste ouverte.
- Récite toi-même. Le bouton Retour et les changements de rubrique interrompent Tilawa et la dictée classique. Chaque tentative possède ses propres ressources. Le micro est demandé une seule fois après le chargement du moteur. Une annulation arrête le téléchargement en cours lorsque le moteur le permet et libère aussi les ressources arrivées en retard. Aucun redémarrage au retour.
- La fin de séance traite les derniers événements avant la sauvegarde. Un passage incomplet ne peut plus atteindre 100 % par arrondi. Le silence sans événement ne produit aucun bilan. Messages localisés en cas de refus, échec de chargement ou stockage indisponible.
- 25 tests Node de récitation réussis en local. 53 scripts intégrés vérifiés avec leurs empreintes CSP. Cache V187. Huit scénarios navigateur ajoutés avec entrées simulées. CI à contrôler, sans fusion ni publication. Les essais de reconnaissance acoustique, le mode avion, les variantes, les interruptions réelles et la validation communautaire restent ouverts.

### V187.1 — Messages et consigne de continuation
- Sur a2351e2, les 17 scénarios Chromium de récitation ont réussi (job 151842562332). Deux contrôles du code ont échoué dans la suite Node, qui est partagée par plusieurs workflows. Le premier vérifie les messages de vérification du micro, d’échec et de mode classique. Le second contrôle la transmission du verset d’amorce et la sortie du mode examen.
- Les messages sont de nouveau explicites, la cause d’un refus reste traduisible après changement de langue et la consigne de continuation est transmise au bilan. Test de refus dans les cinq langues avec une seule demande d’accès. Aucun test retiré ni assoupli. Les 31 tests locaux de récitation et de langues réussissent. Empreintes CSP actualisées, cache V187.1. Contrôler la CI de ce correctif et la recette physique.

### V188 — Préserver une écoute démarrée avant la fin du chargement
- V187.1 1aff6ad. Sept workflows réussis, dont 369 tests de régression, 18 scénarios de récitation et 137 tests de navigation. APK de développement compilé, signature éphémère différente de la V186. Ne pas désinstaller une version existante sans sauvegarde vérifiée.
- Android 49343389367, première tentative API 35. Délai de réponse de la WebView dépassé au démarrage du test de rotation. Lors du test multimédia, arrêt du lecteur avec reason=stopped. Les journaux indiquent aussi des ralentissements de l’émulateur. La cause exacte des deux échecs n’est pas établie.
- Défaut reproduit séparément avec un catalogue retardé et une lecture déjà démarrée. Le chargement initial envoyait une commande stop et remettait le verset à zéro. Il conserve désormais la sourate en cours de lecture et son index. Le bouton Arrêter et un changement manuel de sourate gardent leur effet. Le même essai local n’envoie plus de commande lors de l’initialisation et envoie bien stop pour une sélection explicite.
- Test Chromium ajouté avec réponse du catalogue différée et lecteur natif simulé. Aucun changement de Media3, des tests Android, des délais ou des permissions. 37 tests locaux réussis, 53 signatures vérifiées, cache V188. CI et recette sur téléphone à confirmer. Aucune fusion.

### Signature Android — séparation de la compilation et de la distribution de test
- V188 d1077c1 validée, huit workflows réussis. APK debug contrôlé dans 49346052361, certificat éphémère différent de la V186.
- Réserver la signature persistante au job final de la branche de confiance, après les contrôles Android 15 et 16. Vérifier la provenance, le paquet, le code de version et l’empreinte de deux signatures. Aucune clé injectée dans Gradle. Fichiers internes de CI identifiés séparément.
- Lorsque la clé et son empreinte manquent, exécuter la vérification avec une clé temporaire sans livrer d’archive de mise à jour. Bloquer les configurations partielles ou incohérentes. Activation privée du propriétaire et mise à jour réelle de deux builds à vérifier. Aucune modification du paquet installé ni de la signature de publication.

### Signature Android — sécuriser la première configuration
- Sur le commit 8eb6d25, 369 tests de régression, 19 scénarios de récitation, 8 d’événements et 81 tests unitaires Android réussis. Vérification finale sur les deux API dans le workflow 49350869256.
- Script propriétaire limité au dépôt du projet. Contrôle de la clé locale et des deux réglages GitHub, création de l’empreinte avant le secret, reprise après interruption, refus de remplacer une identité existante. Test hors ligne réussi avec GitHub simulé et une clé jetable. Aucune clé privée enregistrée dans le dépôt.
- La clé persistante doit être activée dans les paramètres privés du dépôt. Vérifier ensuite deux compilations distinctes et un essai d’installation par-dessus la première sur un appareil de test avant toute migration.


### 14 décembre — signature persistante et socle Communauté A1
- APK 3.711 (run 49350869256) et 3.713 (run 49366561674) : signature persistante et validation Android réussies ; 4018e88 : 8/8 workflows verts. La conservation des données après installation sur le téléphone et le test émulateur des deux APK réellement signés restent à confirmer. Le cache applicatif reste V188.
- 97c9ca2 : nouveau module isolé community/contract.mjs, contrat de saisie du pilote texte (pseudonyme, quatre catégories, publications, commentaires, signalements, état J’aime explicite et conditions d’accès côté interface). Limites Unicode, refus des liens/contacts courants et champs privilégiés non transmis. Ces contrôles ne sont pas une autorisation serveur ni un filtre exhaustif. Aucun branchement à l’interface, aucune collecte ou migration distante.
- bdbaad8 : six tests Node ajoutés pour les cinq langues, limites, champs privilégiés, entrées risquées, réactions et accès fermé par défaut. CI à confirmer ; aucun test existant supprimé. Suite : modèle SQL et contrôle d’accès serveur/RLS en environnement isolé, puis interface et modération. Pas de publication ni fusion.


### Communauté A2 — modèle PostgreSQL fermé et recette isolée
- A1 : régression complète 49373041429 (trois jobs réussis), récitation intelligente 49373041373 réussie ; 49373082709 réussie. Home 49373041385 en cours au relevé.
- 8655699 : proposition SQL dans community/sql, hors dossier de migration automatique. Neuf tables pour membres/éligibilité, pseudonymes, consentements versionnés, publications, commentaires, réactions uniques, blocages, signalements et décisions de modération liées à une révision. RLS activée et forcée ; aucun accès client, aucune politique permissive, aucun RPC, aucune migration distante. Les contraintes ne remplacent pas les futures vérifications serveur (éligibilité, visibilité, blocages, limites et modération). Conservation et recours à définir.
- 993299f : recette SQL avec données fictives, contraintes, doublons, suppression en cascade et refus des accès anonymes/authentifiés. 4ddcde1 : workflow PostgreSQL 16 jetable, identités Supabase simulées, aucun secret réel. CI à confirmer ; pas de test PostgreSQL local disponible via le connecteur. Suite : API/RPC à privilèges minimaux, tests d'autorisation inter-comptes, puis interface. Pas d'activation publique ni modification de l'APK, de la signature, de Tilawa ou du Mushaf.


### Communauté A3 — accès au pilote et publications en attente
- A2 : validation PostgreSQL 49373903942 réussie ; régression 49373903811 (trois jobs réussis). Home 49373041385 : navigateur encore en cours au relevé.
- 5bdd5af : proposition de quatre RPC (capabilities, accept_rules, set_pseudonym, create_post) dans un schéma privé non exposé. Rôle propriétaire dédié sans connexion ni BYPASSRLS, permissions limitées et politiques RLS ciblées. Identité issue de auth.uid(), éligibilité et suspension contrôlées, acceptation versionnée, pseudonyme, publication en attente, contrôle de saisie serveur et limite provisoire de cinq publications par heure. Aucun accès direct aux tables des membres ; aucun droit de changer les rôles ou les statuts. Ne pas déployer cette proposition avant revue et validation Supabase réelle, concurrence, idempotence, limites anti-abus, identité et privilèges.
- c7d0f91 : tests SQL avec deux comptes éligibles, un suspendu et visiteur, contrôle de consentement, attribution, prémodération, limites et refus des accès directs. 9190965 : workflow isolé étendu, identité JWT simulée. CI à confirmer, aucun test PostgreSQL local exécuté via le connecteur. Suite : lecture du fil, commentaires, réactions, blocages et modération côté serveur, puis interface. Aucune migration distante, aucune collecte ni changement APK/signature/Coran/Tilawa, aucune fusion.


### Communauté A4 — assistance de modération OpenAI (14 décembre)
- Décision propriétaire : intégrer la modération gratuite OpenAI dans le pilote, avec pré-modération humaine obligatoire. Documentation officielle https://developers.openai.com/api/docs/guides/moderation consultée ; endpoint /v1/moderations, modèle omni-moderation-latest. Ne pas traiter les scores comme preuve de faute ni comme validation religieuse. Spam, escroqueries, références religieuses et contexte nécessitent des contrôles complémentaires.
- 49374826407 : échec avant tests RPC, syntaxe de la fonction auth.uid() simulée (délimiteurs SQL réduits à un seul dollar). f4ec529 : correction avec corps SQL RETURN, CI à confirmer.
- dcc1663 : adaptateur serveur isolé, désactivé par défaut, appel texte seulement, URL fixe HTTPS, redirections interdites et délai borné. Aucun identifiant membre envoyé intentionnellement ; le texte peut cependant contenir des données personnelles. Trois files (standard, prioritaire, manuelle), jamais d'approbation automatique ni de sanction. Erreurs, quota, clé absente ou réponse invalide => traitement manuel. Aucun contenu, secret ou exception fournisseur journalisé. cf71ddf : quatre tests simulés, sans requête réelle.
- Avant activation : revue confidentialité et information des membres, base juridique et accord de traitement, minimisation du texte, contrôle de résidence/rétention, clé de projet côté serveur uniquement, quotas et file de travail avec reprise/idempotence liée à la révision, revue des cinq langues et validation humaine. Aucun appel réel ni clé créée ou stockée dans GitHub ; aucune migration, aucun déploiement, aucun APK modifié. Suite : vérifier CI, puis intégration worker et permissions de modération en environnement isolé.


### Communauté A5 — file de modération des publications
- A4 : PostgreSQL 49379617438, régression 49379617439, récitation 49379710135 et régression 49379710251 réussis ; Home 49379710223, validation réussie, navigateur en cours au relevé.
- ae33f9f : résultats de triage par publication/révision (standard, prioritaire, manuel), résultat manquant => manuel. Rôle worker isolé sans droit de publier, modifier le statut ou sanctionner. Premier résultat enregistré par révision, doublons et révisions obsolètes ignorés pour la file courante. File réservée aux modérateurs actifs éligibles, sans identifiant technique d'auteur, tri prioritaire puis manuel puis standard ; décisions humaines motivées, atomiques, sur révision exacte, sans auto-approbation ni double décision. Les commentaires, recours, sanctions, pagination robuste, prévention de famine et worker réel restent à développer. Aucune API distante exposée.
- be447ab : tests PostgreSQL fictifs de séparation des rôles, tri, révision, refus d'accès et décisions. 1606f37 : workflow étendu ; CI à confirmer. Aucun appel OpenAI réel, aucun secret, aucune migration, aucun écran intégré, aucune modification APK/signature/Coran/Tilawa et aucun test retiré. Suite : vérifier CI, développer file des commentaires, fil et interactions, puis interface et orchestration worker sécurisée.


### Communauté A6 — administration des fondateurs et modérateurs
- A5 : régression 49380842733, PostgreSQL 49380842762 et Home 49379710223 intégralement réussis.
- Organisation validée : deux fondateurs (Erol et Imene), futurs modérateurs recrutés par eux, IA limitée au triage. Aucun compte réel identifié ou doté de privilèges.
- c679457 : table des fondateurs protégée, rôle SQL dédié sans connexion ni BYPASSRLS, affectation/retrait des modérateurs uniquement par un fondateur actif avec niveau MFA aal2. Pas de modification des fondateurs, de l'éligibilité ni de la suspension via cette RPC. Changement motivé, journalisé et idempotent. Aucun accès aux finances, secrets ou données religieuses privées par ces fonctions. La protection des sessions réelles, révocations concurrentes et procédure de récupération des comptes doivent être vérifiées avant déploiement.
- d25bdd4 : tests avec identités fictives, deux fondateurs, refus sans MFA, impossibilité d'auto-escalade, révocation, protection des fondateurs et droits minimaux. f28ab68 : CI PostgreSQL étendue avec simulation JWT. Validation à confirmer. Écran administrateur, invitation des membres, statistiques, recours et contrôle des sanctions restent à développer. Aucun déploiement, compte réel, clé API ou changement APK/signature/Coran/Tilawa ; aucun test supprimé.


### Communauté A7 — fil, J’aime et commentaires
- A6 : validation PostgreSQL 49381842100 réussie, identités fictives uniquement.
- b1a82b8 : API privée de consultation du fil approuvé et des commentaires approuvés, pagination par date/ID, pseudonymes sans identifiant technique d’auteur, visibilité selon éligibilité et blocages dans les deux sens. J’aime explicite et idempotent, compteurs calculés côté serveur, création de commentaires en attente et limite provisoire de 20/h. Les droits du rôle dédié ne permettent aucune approbation. Retrait d’un J’aime personnel autorisé même si le contenu n’est plus visible. Aucun endpoint distant exposé.
- 240f6a1 : tests fictifs de visibilité, blocages, réactions uniques et retrait, prémodération, pagination invalide et refus d’accès direct. 9d75cb4 : workflow isolé étendu. CI à confirmer. Concurrence, édition/suppression, API de blocage/signalement, modération des commentaires, intégration worker et écrans restent à développer. Aucun déploiement, donnée réelle, appel OpenAI, changement APK ou signature ; aucun test supprimé.


### Communauté A8 — modération des commentaires
- A7 : régression complète 49382315766 (trois jobs) et validation PostgreSQL 49382315816 réussies.
- 8a48a00 : proposition SQL de triage par commentaire/révision, file prioritaire/manuelle/standard et décisions humaines motivées. Rôle worker limité au triage, refus des auto-approbations, doublons et révisions obsolètes. Approbation conditionnée à une publication parente approuvée, auteurs éligibles et absence de blocage. Pas de modification du contenu par les modérateurs. Aucun appel OpenAI réel ni exposition de RPC.
- fe69802 : tests fictifs de séparation des rôles, visibilité avant/après approbation, refus de parent retiré, révision, doublons et journal de décisions. 19a9632 : workflow PostgreSQL isolé étendu. CI à confirmer. Signalements et blocages côté API, recours, édition/suppression, protection concurrente et interface restent à développer. Aucun déploiement, donnée réelle, modification APK/signature ou suppression de test.


### Communauté A9 — signalements et blocages
- A8 : régression complète 49383410993 et PostgreSQL 49383410838 réussis.
- Organisation validée : Erol et Imene fondateurs, deux modérateurs recrutés (publications et communauté/commentaires/signalements) avec possibilité de remplacement. Permissions granulaires, sanctions et interface à développer ; aucune attribution réelle.
- daa288a : API privée de signalement des publications/commentaires visibles, motif contrôlé, dédoublonnage des dossiers ouverts, limite provisoire 10/h ; blocage via contenu visible, liste privée de pseudonymes et déblocage via jeton opaque propre au membre. Masquage dans les deux sens par le fil existant. Aucun identifiant technique d'auteur exposé ni accès direct aux rapports. Un blocage répété via un contenu devenu invisible est refusé ; la liste privée permet de retrouver son blocage. Pas de sanction automatique. Traitement des signalements par modérateur, signalement d'un contenu déjà bloqué ou disparu, limites et concurrence à revoir avant ouverture.
- e8d2646 : tests fictifs de confidentialité, refus d'accès, dédoublonnage, blocage/déblocage et visibilité. f20ff9c : CI PostgreSQL étendue, validation à confirmer. Aucun déploiement, données réelles, appel OpenAI, changement APK/signature ou suppression de test.


### Communauté A10 — traitement humain des signalements
- A9 : validation PostgreSQL 49394580397 réussie ; régression 49394580421 en cours au relevé initial.
- 3f44e80 : file privée des signalements accessible aux modérateurs actifs, tri provisoire des motifs sécurité/harcèlement/vie privée avant autres motifs, pagination par priorité/date/ID, contenu ciblé et statut sans identifiants techniques du déclarant ou de l'auteur. Exclusion des conflits d'intérêts (propre signalement, propre contenu ou publication parente). Transitions atomiques ouvert/en cours/clôturé avec décision motivée (classé ou traité) et journal protégé. Clôturer un rapport ne supprime pas un contenu et ne sanctionne pas un compte. Aucun droit de modifier membres ou contenus pour le rôle dédié.
- 6f6532a : tests fictifs de priorité, pagination, confidentialité, conflits d'intérêts, double traitement et séparation des droits. d3ae30c : CI PostgreSQL étendue ; validation à confirmer. Prochaine étape : retrait de contenu, avertissements/suspensions sous contrôle des fondateurs, permissions granulaires et recours avant interfaces. Conservation et suppression des signalements, concurrence et accès aux journaux à revoir avant ouverture. Aucun compte réel, déploiement, appel OpenAI, changement APK/signature ou suppression de test.


### Communauté A11a — avertissements et propositions de sanctions
- A10 : régression complète 49394940585 et PostgreSQL 49394940824 réussis.
- f4febf4 : avertissements privés et propositions de suspension temporaire (durée provisoire 1 à 720 heures) ou bannissement, associés à un signalement en cours d'examen et à un auteur résolu côté serveur. Un avertissement et une proposition au maximum par rapport. Protection contre conflits d'intérêts et ciblage direct des comptes fondateurs/modérateurs ; escalade indépendante à prévoir. Consultation des avertissements par le seul membre concerné, y compris suspendu. File des propositions accessible seulement aux fondateurs actifs avec MFA aal2. Aucun effet de sanction à ce stade ; aucun droit de modification des membres pour le rôle dédié.
- b953ec0 : tests fictifs des autorisations, doublons, confidentialité, MFA, durées et absence de suspension automatique. 213972a : workflow PostgreSQL étendu ; CI à confirmer. A11b : décision des fondateurs, application effective et expiration des suspensions, recours, contrôle des cas concernant l'équipe, cohérence transactionnelle et notifications. Aucun compte réel, déploiement, appel OpenAI, changement APK/signature ou suppression de test.


### Communauté A11b — décisions des fondateurs et expiration des sanctions
- A11a : PostgreSQL 49395690853 réussi ; régression 49395690845 en cours au relevé initial.
- bab46bc : décision motivée et indépendante réservée aux fondateurs actifs avec MFA aal2 ; proposition approuvée ou refusée une seule fois. Restriction limitée à la communauté, distincte de la suspension administrative existante ; durée contrôlée par l'heure serveur, expiration automatique sur lecture, bannissement permanent. Vérifications d'accès, visibilité du fil, approbation des contenus et nomination des modérateurs adaptées. Verrou partagé avec nomination, rôle SQL dédié sans accès aux secrets/finances. Motif et état consultables par le seul membre concerné. Pas de sanction automatique ni de comptes réels ; le recours et la levée anticipée restent indispensables avant mise en production.
- e0462f6 : tests fictifs MFA, indépendance, refus, doublons, visibilité, expiration simulée et confidentialité. bc243e6 : CI PostgreSQL étendue ; validation à confirmer. Prochaine étape A11c : recours, annulation et journal de révision, puis permissions granulaires et interfaces. Revue de concurrence et protection des sessions réelles avant ouverture. Aucun déploiement, appel OpenAI, changement APK/signature ou suppression de test.


### Communauté A11c — recours et rétablissement des comptes
- A11a et A11b : PostgreSQL 49395690853/49396233250 et régressions 49395690845/49396233190 réussis.
- c3d6b94 : recours privé du membre même sanctionné, un recours par décision approuvée ; historique du recours et réponse motivée. Réexamen par fondateur actif avec MFA, indépendant de la décision et de la proposition initiales. Annulation liée à l'identifiant exact de la sanction, sans lever une sanction ultérieure ni une suspension administrative indépendante. File avec indicateur de possibilité de réexamen. Migration de provenance volontairement bloquée si des restrictions préexistantes sont présentes ; pilote non déployé. Si les deux fondateurs sont impliqués ou indisponibles, procédure indépendante d'escalade à définir avant ouverture.
- 71524d2 : tests fictifs des recours privés, doublons, MFA, indépendance, maintien, annulation et protection d'une sanction plus récente. b24deed : workflow PostgreSQL isolé étendu, CI à confirmer. Prochaines étapes : permissions granulaires et retrait de contenus approuvés, puis interfaces et tests réels. Aucun déploiement, compte réel, appel OpenAI, changement APK/signature ou suppression de test.


### Communauté A12 — permissions individuelles des modérateurs
- A11c : PostgreSQL 49397004171 et régression 49397004176 réussis.
- 3d73167 : quatre permissions serveur distinctes (publications, commentaires, signalements, discipline). Modérateur nouvellement nommé sans permission par défaut ; fondateurs actifs conservent les quatre permissions, attribution/retrait motivé et journalisé avec MFA. Discipline nécessite signalements. Remplacement possible par ajout explicite de permissions ; révocation efface les droits et une nouvelle nomination ne les rétablit pas. Les huit fonctions de revue/discipline vérifient le périmètre côté serveur. Les fonctions de sanction, recours et administration restent réservées aux fondateurs. Aucun accès aux finances ni secrets. UI de consultation des propres permissions préparée par RPC ; aucun compte réel attribué.
- 1443a13 : tests fictifs des deux profils, refus d'escalade, MFA, remplacement et révocation. b33227f : CI PostgreSQL étendue ; validation à confirmer. Prochaines étapes : retrait motivé de contenus déjà approuvés, audit/recours de contenu et écrans graphiques. Revue des opérations concurrentes et validation complète de la chaîne avec permissions finales à effectuer avant déploiement. Aucun déploiement, appel OpenAI, changement APK/signature ou suppression de test.


### Communauté A13 — retrait de contenus publiés
- A12 : PostgreSQL 49397912754 et régression 49397912745 réussis.
- 9f9e912 : retrait motivé réservé aux modérateurs disposant de la permission correspondant au type de contenu. Révision exacte, statut approuvé et contrôle des conflits d'intérêts (propre contenu et propre fil pour les commentaires). Le retrait masque le contenu et, pour une publication, son fil ; aucune suppression physique, aucune sanction automatique. Motif consultable par l'auteur concerné même si son compte communautaire est restreint. Le rôle dédié ne peut pas modifier les comptes. Conservation des preuves limitée à la politique à définir avant production.
- b0d3e27 : tests fictifs des droits, révision, doublons, confidentialité, visibilité et conservation. 31aee35 : CI PostgreSQL étendue ; validation à confirmer. Prochaines étapes : recours sur le retrait de contenu, édition/suppression par auteur, interfaces communautaires et administratives, intégration worker et tests bout en bout. Aucun déploiement, compte réel, appel OpenAI, changement APK/signature ou suppression de test.


### Communauté A14a — premier écran de démonstration isolé
- A13 : PostgreSQL 49399100581 et régression 49399100384 réussis.
- deb56a6, 36a4922, 23fbdde, 1fb01e4 : aperçu autonome community/preview.html avec thème émeraude/or, clair/sombre, FR/EN/TR/DE/AR, RTL, filtres, exemples explicitement identifiés, J'aime local, règles simulées et brouillons locaux en attente. Aucun contenu réel, aucun stockage persistant, CSP sans connexions réseau, texte rendu via textContent. Les actions commentaires/signalement/blocage sont désactivées dans cette première maquette. Les règles affichées sont un résumé de démonstration, pas les conditions définitives. Le libellé aperçu privé ne représente pas un contrôle d'accès ; ne pas publier cette route comme service actif. Aucun changement de navigation principale, APK, cache, signature, compte ou serveur.
- c0fc0f4, 7b5f38e, 40b68e1 : deux tests navigateur et nouveau job Chromium Ubuntu 24.04 dans la régression, couvrant navigation, consentement simulé, texte inerte, cinq langues, RTL, mobile, absence de stockage et de requêtes externes. CI à confirmer. Prochaines étapes : aperçu des commentaires/signalements/blocages, tableau de bord modérateur et administrateur, parcours réels après validation et autorisation de déploiement, recours de contenu et édition/suppression par auteur. Aucun test retiré ni données réelles transmises.


### Communauté A14b — interactions de démonstration
- A14a : job community-preview-browser 152095660703 et regression 152095660692 réussis dans 49413734060 ; autres jobs navigateur encore en cours au relevé initial.
- bcdbb75 et 17db1a7 : commentaires soumis à validation simulée et visibles seulement dans les brouillons, signalements avec six motifs et dédoublonnage par publication, confirmation du blocage et liste privée de déblocage, deux profils fictifs distincts. Cinq langues, RTL, règle acceptée avant ces actions ; aucune persistance, connexion ou donnée réelle. Le signalement dans cette maquette enregistre seulement l'état local, pas un dossier de modération réel. Aucun changement de navigation principale, APK ou cache.
- f1765b7 : test navigateur supplémentaire couvrant consentement, commentaire en attente, signalement et blocage/déblocage. CI à confirmer. Prochaine étape : aperçu modérateur avec files et permissions, puis espace fondateurs. Intégration serveur et recette réelle, recours sur contenu et édition/suppression restent nécessaires avant lancement. Aucun test retiré ni déploiement.


### Communauté A14c — aperçu modérateur
- A14b : dans 49414112496, regression 152096986720, community-preview-browser 152096987063 et event-browser 152096987095 réussis ; recitation-browser en cours au relevé. Récitation intelligente 49414112494 réussie.
- bee5661, b43d345, ff0a1e6 : écran autonome community/moderation-preview.html, cinq langues, RTL, thème existant, sélection explicite d'un rôle fictif (publications, communauté ou fondateur), files prioritaire/manuelle/standard et compteurs, décisions locales avec motif obligatoire, historique filtré par périmètre, traitement distinct des signalements. Indicateur IA clairement simulé, aucun verdict automatique. La sélection du rôle est une démonstration UX et non une authentification ; aucune connexion, persistance, donnée réelle ou permission réelle. Aucun changement de navigation principale, APK ou cache.
- 5464493 : test navigateur des périmètres, files, motifs, décisions, cinq langues, RTL et absence de persistance/réseau externe. CI à confirmer. Prochaine étape : aperçu administrateur, puis raccordement sécurisé et recette réelle, recours sur contenu et édition/suppression. Aucun test retiré ni déploiement.


### Communauté A14d — aperçu administrateur et correction mobile
- A14c : 49414561283 regression, event-browser et recitation-browser réussis ; community-preview-browser échoue uniquement sur débordement horizontal à 320 px lors du changement de langue (job 152098600548). 6757733 : correction CSS des tailles intrinsèques des contrôles et textes, sans masquer le débordement ni affaiblir le test. Nouvelle validation à confirmer.
- 23c8a31, b57d267, 4dcafd7, db27dc4 : aperçu autonome community/admin-preview.html avec deux fondateurs fictifs et deux modérateurs fictifs, modification locale des quatre permissions, dépendance discipline/signalements, motif et historique, décision de sanction simulée, recours fictif réservé au fondateur indépendant. FR/EN/TR/DE/AR, RTL, clair/sombre. Aucun compte réel, MFA réel, connexion, persistance, sanction ou changement de navigation principale. Les trois aperçus ne sont pas un service communautaire activé ; les données fictives ne sont pas partagées entre eux.
- b5cb5bc : test navigateur des permissions, motifs, décision, indépendance du recours et mobile. CI à confirmer. Extension vidéo validée par le propriétaire dans 8f3383e (TikTok, YouTube, Facebook, Instagram) : prochain chantier contrat des liens autorisés, tests puis stockage/modération et lecteurs officiels avec consentement. Les recours sur contenu, édition/suppression, intégration serveur et recette réelle restent des portes de lancement. Aucun test retiré, changement APK/signature ou déploiement.


### Communauté A15a — contrat des liens vidéo externes
- A14d : correction mobile 49415602668 et régression complète 49415794398 réussies.
- 4752895 : parseur pur community/video-link.mjs, liste fermée YouTube (watch/Shorts/live/youtu.be), TikTok (lien direct vidéo), Facebook (watch/vidéos/Reels), Instagram (Reels/publications/TV). HTTPS uniquement, hôtes exacts, identifiants stricts, canonicalisation sans paramètres de suivi ; rejet HTML, domaines trompeurs, identifiants ambigus et redirections courtes non résolues. Aucun appel réseau, aucun lecteur créé ; un lien reconnu ne garantit ni vidéo publique, ni disponibilité, ni autorisation d'intégration. Un lien Instagram /p/ peut désigner une photo et doit être vérifié avant approbation. Documentation officielle fournisseurs revue le 15 décembre 2026.
- 5455c54 : tests Node intégrés à npm test (formes autorisées, canonicalisation, entrées hostiles, liens courts à résoudre, pièce jointe optionnelle). CI à confirmer. Prochaines étapes : validation serveur/SQL et modération liée à la révision, traitement contrôlé des liens de partage courts TikTok/Facebook, aperçu de saisie, lecteurs officiels isolés sur consentement et tests réels Android/iOS/Web. Aucun lien réel publié, aucune requête fournisseur, modification APK ou déploiement.


### Communauté A15b — validation serveur et modération des vidéos
- A15a : dans 49416449247, regression, community-preview-browser et event-browser réussis ; recitation-browser en cours au relevé initial.
- 991921b : couche SQL isolée, adresse vidéo canonique validée indépendamment du client, quota partagé avec les publications textuelles, file vidéo séparée (manuelle/prioritaire), validation humaine explicite du lien et de sa révision, blocage de l'approbation par l'ancienne API texte, contrainte SQL empêchant une vidéo approuvée sans révision validée. Lecture du lien à la demande seulement si publication approuvée et auteur visible ; retrait masque aussi le lien. Aucun changement de lien par le modérateur, aucune récupération de médias ni appel de plateforme. La confirmation humaine est une déclaration, pas une preuve technique de visionnage.
- f6d30a9, 733a380 : tests PostgreSQL des quatre fournisseurs, quota, droits, contournement de validation, révision, visibilité et retrait. CI à confirmer. Prochaines étapes : indicateur de pièce jointe dans le fil, aperçu de saisie, résolution contrôlée des liens courts, lecteurs isolés avec consentement, tests de lecture réels et intégration serveur. Les modifications de publication devront invalider la validation vidéo et repasser en modération. Aucun changement APK, compte réel, déploiement ou test supprimé.


### Communauté A15c — formulaire de publication vidéo isolé
- A15b : Community database validation 49416816979 réussie ; autres régressions en cours au relevé initial.
- 3666e39, 7756ac0, 756e11d : champ URL vidéo facultatif séparé du texte, reconnaissance locale des quatre fournisseurs, aperçu de l'adresse canonique sans paramètres de suivi, retrait du lien, erreurs traduites et conservation du brouillon lors du changement de langue. La publication vidéo simulée reste en attente dans Mes brouillons ; aucun iframe, vidéo, requête externe ni stockage persistant. Les liens courts à redirection restent signalés comme non résolus. FR/EN/TR/DE/AR, RTL, clair/sombre. Aucun changement de navigation principale, APK, cache ou signature.
- 98dc4cd : test navigateur des quatre fournisseurs, refus des domaines hostiles, liens courts, suppression de pièce jointe, RTL et confidentialité. CI à confirmer. Prochaines étapes : descripteurs de lecteurs officiels et consentement, indicateur de pièce jointe dans le fil, file vidéo modérateur, résolution sécurisée des liens courts et validation réelle des lecteurs. Aucun test retiré ni déploiement.


### Communauté A15d — préparation des lecteurs officiels et consentement
- A15c : job 152107686880, cinq tests navigateur sur six réussis dont le nouveau test vidéo ; échec de l'ancien test texte dû à deux régions role=status. 833bc27 nomme la région vidéo et 991b861 cible explicitement la région texte originale, sans supprimer ni affaiblir l'assertion. Nouvelle CI à confirmer.
- 61955a2 : plan de lecture pur community/video-player.mjs, désactivé par défaut. Exige statut approuvé, révision vidéo validée, visibilité vérifiée par serveur, connexion et accord temporaire lié à l'identifiant/révision/URL canonique. YouTube privacy-enhanced et TikTok player/v1, autoplay=0 ; referrer strict-origin-when-cross-origin pour identification du client, à tester en WebView. Facebook et Instagram : état résolution officielle oEmbed requise, aucun HTML distant injecté ni URL lecteur inventée. Documents officiels consultés : https://developers.tiktok.com/docs/en/embed-player ; https://support.google.com/youtube/answer/171780 ; https://developers.google.com/youtube/terms/required-minimum-functionality ; https://developers.facebook.com/docs/graph-api/reference/oembed-video ; https://developers.facebook.com/docs/graph-api/reference/instagram-oembed/ . Le mode confidentialité YouTube ne signifie pas absence de collecte/publicité.
- 1268900 : tests Node des protections et des deux URL lecteur, refus d'accès après changement de révision, état Meta, rejet URL non canonique. CI à confirmer. Prochaines étapes : adaptateur officiel Meta côté serveur, interface de consentement et montage isolé avec contrôles d'origine/navigation, indicateur vidéo du fil, liens courts et lecture réelle multi-plateforme. Aucun lecteur monté, aucune requête fournisseur, modification APK/cache, donnée réelle ou déploiement. Aucun test supprimé.


### Communauté A15e — adaptateur Meta oEmbed
- A15d : régressions complètes 49417471406 et 49417549488 réussies ; récitation intelligente 49417471342 et 49417549519 réussies.
- e2b24aa : adaptateur serveur community/server/meta-oembed.mjs. Documentation officielle Meta consultée le 15 décembre 2026 : accès oEmbed sans jeton depuis le 15 juin 2026 (1 000 requêtes/heure/endpoint annoncé), Graph API v27.0, /oembed_video et /instagram_oembed. Sources : https://developers.facebook.com/docs/graph-api/reference/oembed-video/ et https://developers.facebook.com/docs/graph-api/reference/instagram-oembed/ . Désactivé par défaut ; exige publication approuvée/visible et accord lié à la révision. Requête HTTPS fixe, sans cookies/jeton/identifiant membre, redirections interdites, délai 8 s, réponse JSON limitée à 128 Kio, contrôle fournisseur et type. HTML et médias distants jamais renvoyés au client ni injectés. Résultat de disponibilité seulement ; ne prouve pas qu'un contenu Instagram est une vidéo ni qu'il sera lisible. Contrôle de débit serveur global/par membre et moteur de rendu isolé encore à intégrer.
- d566372 : tests simulés des deux fournisseurs, consentement, absence de secrets et données personnelles de compte, erreurs, limite de taille, 429. CI à confirmer. Prochaines étapes : interface de consentement et montage isolé des lecteurs, signalement/indicateur dans le fil, rendu Meta officiel, résolution contrôlée des liens courts et tests réels Android/iOS/Web. Aucun appel Meta réel, aucune modification APK/cache, aucun déploiement, aucun test supprimé.


### Communauté A15f — cartes vidéo et préparation du montage officiel
- A15e : dans 49418252389, regression, community-preview-browser et event-browser réussis ; recitation-browser en cours au relevé initial. Aucun appel Meta réel.
- 95e7b19, 88362d7, 099b714 : cartes vidéo fictives dans le fil de démonstration existant, avertissement sur IP/données techniques/publicités du fournisseur, consentement par carte, fermeture et réinitialisation lors de navigation/changement de langue. YouTube et Instagram illustrent les états lecteur et résolution Meta ; pas de connexion externe, iframe, vidéo réelle ou stockage. Cinq langues, RTL et thème existant. 3959c61 : test navigateur des cartes et confidentialité.
- ab4152c : fabrique de frames officielles YouTube/TikTok détachées, désactivée sans consentement et révision visible approuvée ; sandbox sans popups, formulaires, navigation supérieure ou permission autoplay, fullscreen et encrypted-media seulement. Elle n'est pas montée ni importée dans l'aperçu. 7220e0b : test navigateur du descripteur DOM détaché et absence de réseau. Compatibilité réelle des restrictions sandbox/referrer/CSP à vérifier avant activation. CI à confirmer.
- Prochaines étapes : métadonnées vidéo du fil côté serveur, file vidéo modérateur, résolution sécurisée des liens courts, montage réel isolé avec consentement/revalidation et rendu officiel Meta, recette Android/iOS/Web. Aucun changement de navigation principale, APK, cache, signature, déploiement, données réelles ou test retiré.


### Communauté A15g — métadonnées vidéo du fil et accès par révision
- A15e : régression complète 49418252389, récitation intelligente 49418252272, accueil 49418252383 réussis. A15f : commit 5a7748d, régression complète 49418682393 réussie.
- 365f972 : list_feed_with_video réutilise la pagination et visibilité existantes, renvoie révision et fournisseur approuvé sans URL externe. get_post_video_revision vérifie l'éligibilité, les règles, le statut approuvé, la révision exacte et la visibilité avant de renvoyer le lien canonique. L'ancien RPC sans révision est retiré des droits authenticated. Le consentement reste un contrôle applicatif ; le RPC ne prouve pas une action humaine. Aucun lecteur actif.
- 161458e, 06eae0e : tests PostgreSQL des métadonnées, pagination, absence d'URL dans le fil, refus de révision obsolète, publication en attente, blocage et retrait ; CI à confirmer. Prochaines étapes : file vidéo modérateur dans l'interface, résolution sécurisée des liens courts, raccordement réel du serveur et consentement, rendu officiel Meta et recette Android/iOS/Web. Aucun changement de navigation principale, APK, cache, signature, déploiement, données réelles ou test retiré.


### Communauté A15h — file vidéo de modération
- A15g : Community database validation 49420536737 réussie ; autres régressions en cours au relevé initial.
- 07a7fa5, 84bf942 : onglet Vidéos dans l'aperçu modérateur publications/fondateur (pas pour le profil commentaires/signalements), quatre dossiers fictifs fournisseurs, files manuelle/prioritaire, confirmation distincte de l'examen complet avant approbation, motif obligatoire, refus possible pour contenu indisponible, historique local filtré. Cinq langues, RTL, aucun lecteur externe ; la confirmation est simulée et ne constitue pas une preuve de visionnage réel.
- 4a7a41a : test navigateur des quatre fournisseurs, obligation de confirmation, refus, permissions, historique, RTL et confidentialité. CI à confirmer. Prochaine étape : résolution contrôlée des liens courts TikTok/Facebook sans redirections arbitraires ni accès réseau interne, puis raccordement serveur et recette réelle des lecteurs. Aucun compte réel, déploiement, changement APK/cache/signature ou test retiré.


### Communauté A15i — résolution contrôlée des liens de partage
- A15h : régressions complètes 49420795961 et 49420823801 réussies, récitation intelligente 49420795372 réussie.
- 4cd0b6e : adaptateur Node serveur community/server/video-share-resolver.mjs. Liens directs normalisés sans réseau ; vm/vt.tiktok.com, TikTok /t/, fb.watch et Facebook /share/ autorisés uniquement pour des chemins de partage stricts. Désactivé sans activation, autorisation et consentement explicites fournis par un appelant de confiance. Trois requêtes de redirection maximum, délai total 6 s, HTTPS/TLS, résolution IPv4 publique contrôlée à chaque étape et adresse épinglée à la connexion, aucun suivi automatique, changement de fournisseur, cookie, secret, téléchargement de corps ou paramètre de suivi transmis. Refus des chaînes ambiguës, IP privées/spéciales, IPv6 (non pris en charge), liens login ou non résolus. Ce n'est pas une garantie de disponibilité de tous les liens courts : plateformes pouvant exiger paramètres, cookies ou JavaScript. Le quota et contrôle d'accès réels de l'endpoint, la politique réseau de production et une revue indépendante SSRF restent obligatoires avant activation.
- 77eed89 : tests simulés des formes TikTok/Facebook, consentement, absence de réseau pour liens directs, adresses interdites, redirections hostiles, boucles et plafonds. CI à confirmer. Prochaine étape : endpoint authentifié avec quotas et raccordement du formulaire, puis montage isolé des lecteurs et rendu officiel Meta, recette réelle Android/iOS/Web. Aucun appel réseau réel aux fournisseurs, aucune donnée réelle, modification APK/cache/signature, déploiement ou test retiré.


### Communauté A15j — autorisation et quotas des liens courts
- A15i : regression et community-preview-browser réussis dans 49421768975 ; event-browser et recitation-browser encore en cours au relevé initial.
- 5e02f21, 180e1e5 : quota transactionnel PostgreSQL, fenêtres fixes de dix minutes (5 résolutions par membre et 100 globales, limites provisoires du pilote), verrou transactionnel commun, horodatage après verrou, éligibilité et règles requises, tables privées et purge opportuniste des anciennes fenêtres. Aucun lien conservé dans les compteurs. Limites non glissantes ; un membre pourrait consommer sa part et le quota global est partagé. L'API privée n'est pas exposée ; ne pas exposer directement le RPC de réservation dans le service public sans protection supplémentaire.
- b9827ac : gestionnaire serveur indépendant du framework, désactivé par défaut, POST uniquement, consentement explicite et requête bornée, authentification via adaptateur de confiance lié à la session réelle, règles/éligibilité, réservation du quota avant résolution externe, normalisation de la réponse, refus des entrées/retours invalides. Aucun accès réseau pour liens directs. Route HTTP, authentification réelle, limites IP, contrôle CSRF/origine et liaison formulaire restent à intégrer ; aucun client ne doit pouvoir fournir les indicateurs internes d'autorisation.
- 1886d63, 6c3ceb1, 5b173c0 : tests Node simulés et PostgreSQL des quotas, autorisation, refus et absence de fuite ; CI à confirmer. Prochaine étape : interface de résolution du formulaire avec consentement, état de chargement, annulation et protection contre réponses obsolètes, puis intégration authentifiée et lecteurs réels. Aucun appel plateforme, déploiement, changement APK/cache/signature, compte réel ou test retiré.


### Communauté A15k — résolution des liens courts dans le formulaire
- A15j : régression complète 49422087810, récitation intelligente 49422087803 et Community database validation 49422158049 réussies.
- c9f2136 : contrôleur indépendant de l'interface, consentement explicite, états vide/direct/invalide/consentement/chargement/erreur/quota, annulation et génération invalidant les réponses tardives, nouvelle validation du fournisseur et de l'adresse canonique. Aucun réseau par défaut ; dépendance de résolution injectée.
- 32b39cf, 6f101bf : raccordement à l'aperçu du formulaire en cinq langues, deux liens strictement fictifs (NoorDemo) pour simuler succès TikTok/Facebook, autres liens courts non résolus, indication explicite de la simulation, annulation et nouvelle tentative. Changement de vue ou de langue annule la résolution. URL canonique dans le brouillon en attente, aucun envoi ni requête fournisseur. Les liens directs restent inchangés.
- 8cf5850, 5682df9 : tests Node des réponses tardives, consentement, erreurs/quota et fournisseur ; tests navigateur du formulaire et absence de réseau. CI à confirmer. Prochaine étape : liaison authentifiée du contrôleur au gestionnaire serveur avec quotas, puis montage des lecteurs avec consentement/revalidation et rendu officiel Meta. La communauté réelle n'est pas activée et les tests physiques restent nécessaires. Aucun changement APK/cache/signature, données réelles, déploiement ou test retiré.


### Communauté A15l — chaîne de résolution authentifiée préparée
- A15k : regression et community-preview-browser réussis dans 49422523331 ; event-browser et recitation-browser en cours au relevé initial.
- d325a8e : adaptateur HTTP privé, désactivé par défaut, POST JSON, origine HTTPS exacte, Sec-Fetch-Site si fourni, bearer obligatoire, corps borné à 12 Kio, réponse sans cache. Dépendances obligatoires : authentification réelle de session et limitation IP de confiance. Aucun en-tête IP client utilisé par le module ; le déploiement doit fournir une politique réseau et un proxy fiables. Aucune route installée, aucun secret créé.
- 6b6e217 : transport client à chemin relatif fixe /api/community/video-resolution, jeton éphémère obtenu auprès du gestionnaire de session, sans cookies, redirections interdites, consentement explicite et signal d'annulation, réponse bornée et normalisation du lien/fournisseur. L'aperçu reste hors connexion et n'importe pas ce transport.
- cbde3b0 : tests de composition contrôleur/client/route/quota/résolveur entièrement simulés, origine, authentification, limites, refus des entrées/retours et annulation. CI à confirmer. Prochaine étape : montage des lecteurs avec consentement/revalidation et rendu officiel Meta, puis raccordement effectif à l'infrastructure authentifiée, audit et recette physique. L'authentification, les quotas IP et l'exécution SQL dans un serveur réel restent à raccorder ; aucune activation publique, donnée réelle, modification APK/cache/signature ou suppression de test.


### Communauté A15m — cycle de vie des lecteurs intégrés
- A15l : régressions complètes 49422817746 et 49422850457 réussies, récitation intelligente 49422817637 réussie.
- 086895e, c9a7ab2 : contrôleur de montage privé community/video-mount-controller.mjs. Désactivé par défaut ; exige consentement, connexion et réponse d'autorisation du serveur correspondant exactement au post, à sa révision et au fournisseur. Montage du cadre officiel YouTube/TikTok dans un conteneur fourni, sans lecture automatique ; fermeture et invalidation des réponses tardives lors de changement de post ou perte de consentement/connexion. Revalidation explicite retire le lecteur en cas de révocation/erreur. L'application hôte devra déclencher fermeture/revalidation sur navigation, déconnexion, événement de retrait/blocage, changement de révision et perte de réseau ; aucun suivi automatique installé. Le montage d'un iframe ne prouve pas sa lecture réelle. Facebook/Instagram restent en attente de rendu isolé ; aucune injection de HTML Meta.
- 93baa29, 29cf590 : tests Node avec DOM et autorisation simulés, montage conditionnel, refus des révisions/URL incorrectes, annulation, révocation, perte de consentement/connexion, Meta non injecté. CI à confirmer. Prochaines étapes : rendu officiel Meta isolé, test navigateur du montage avec réseau intercepté, connexion effective au serveur et événements de cycle de vie, politique CSP et recette physique. Aucun lecteur réel monté dans l'application, aucune requête fournisseur, modification APK/cache/signature, donnée réelle, déploiement ou test retiré.


### Communauté A15n — document isolé pour les lecteurs Meta
- A15m : régression complète 49423524716 et 49423555333, récitation intelligente 49423524699 et accueil 49423524707 réussis.
- cc6e31a : générateur serveur community/server/meta-embed-document.mjs, désactivé par défaut. Exige consentement, révision approuvée/visible et disponibilité oEmbed liée à la même adresse canonique ; origine HTTPS de rendu distincte. Modèle HTML local avec plugin vidéo Facebook (SDK officiel, pas le champ Graph embed_html déprécié) ou blockquote Instagram et embed.js officiel ; aucun HTML oEmbed ni script fourni par un utilisateur injecté. CSP par fournisseur, sandbox sans allow-same-origin/popups/navigation haute, interdiction autoplay/caméra/micro/localisation, cache interdit, langues FR/EN/TR/DE/AR. Sources officielles : https://developers.facebook.com/docs/plugins/embedded-video-player/ ; https://developers.facebook.com/docs/graph-api/reference/oembed-video/ ; https://developers.facebook.com/docs/graph-api/reference/instagram-oembed/ . Le rendu reste un candidat : compatibilité réelle du SDK et de la sandbox restrictive à confirmer. Un hébergement sur un site distinct sans cookies partagés, une autorisation éphémère à usage unique et liée à la session/révision, une revalidation côté serveur et le raccordement au contrôleur de montage sont encore requis ; aucun serveur de rendu installé.
- d49fe1e : tests Node des préconditions, origine, contenu local, isolation, en-têtes et langues. CI à confirmer. Prochaine étape : test navigateur des quatre fournisseurs avec réseau intercepté, puis mécanisme de délivrance et consommation de l'autorisation de rendu, montage Meta et recette réelle. Aucun appel plateforme, déploiement, changement APK/cache/signature, données réelles ou test retiré.


### Communauté A15o — recette navigateur interceptée des quatre lecteurs
- A15n : dans 49424712598, regression, recitation-browser et community-preview-browser réussis ; event-browser en cours au relevé initial.
- d10afde : deux tests Playwright ajoutés à la suite existante. YouTube/TikTok : import du véritable contrôleur, montage conditionné au consentement et à l'autorisation simulée, contrôle des URL fixes et attributs de sandbox, démontage après révocation. Facebook/Instagram : documents produits par le véritable générateur, origine HTTPS de test distincte, CSP et sandbox, chargement des scripts officiels remplacés par des réponses fictives, absence d'accès DOM depuis le parent. Toutes les requêtes de ces tests sont interceptées ; les requêtes inattendues sont bloquées et vérifiées. Aucun SDK réel, média réel ou compte réel testé. CI à confirmer.
- Prochaines étapes : autorisation éphémère de rendu Meta à usage unique et liée à la session/révision, raccordement au contrôleur, hébergement isolé, recette réelle sur Android/iOS/Web et audit avant activation. Aucun test retiré, changement APK/cache/signature, déploiement ou transfert de données aux plateformes.


### Communauté A15p — autorisations éphémères de rendu Meta
- A15o : dans 49425016346, regression et community-preview-browser réussis (152134982921, 152134982818), event-browser et recitation-browser en cours au relevé initial. Montage Chromium des quatre fournisseurs avec requêtes interceptées, pas de lecture réelle.
- c87c3e3 : service serveur meta-render-grants.mjs, désactivé par défaut. Jeton aléatoire 256 bits, durée 30 secondes, stockage des condensats SHA-256 uniquement (jeton, session et clé de consentement), lié à la publication/révision/URL canonique et session vérifiée. Consommation atomique exigée du stockage injecté ; revalidation avant et après résolution oEmbed, refus après expiration ou révocation, jeton brûlé même si rendu échoue. Aucun accès avec simple URL iframe considéré comme preuve de session : le futur échange serveur de confiance devra garantir le lien de session sans exposer de bearer ou cookie à Meta. Aucun stockage de production ni route activés.
- 94d9204 : tests simulés consentement, confidentialité du stockage, session incorrecte, consommation unique concurrente, expiration, changement du lien, retrait avant/après I/O et désactivation. CI à confirmer. Prochaine étape : stockage transactionnel privé et quotas d'émission/consommation, échange serveur authentifié et montage Meta sécurisé, hébergement distinct et recette physique. Aucun appel plateforme, déploiement, changement APK/cache/signature, données réelles ou test retiré.

 
### Communauté A15q — stockage privé et quotas de rendu Meta
- A15p : régression complète du commit 60f33c2, run 49425296812, réussie (regression, event-browser, community-preview-browser, recitation-browser).
- 841cf8b : proposition PostgreSQL community/server/meta-render-store.candidate.sql, hors migrations automatiques. Schéma privé, condensats uniquement pour jeton/session/clé, consommation DELETE RETURNING conditionnée à la session et à l'expiration selon l'horloge de la base. Quotas atomiques par session et minute (10 émissions, 30 consommations) via upsert ; refus des accès publics, fonctions SECURITY INVOKER, purge à planifier. Aucun rôle applicatif ni base provisionnés. Les limites par session ne remplacent pas les protections globales et de passerelle.
- 127ceab : adaptateur serveur à requêtes paramétrées, validation stricte et refus des réponses incohérentes, conversion des bigint. Aucun raccordement à un serveur ou au navigateur.
- 0c8ddbf : tests Node de l'adaptateur par requêtes simulées (paramètres, conversions, refus, erreurs). CI à confirmer ; SQL non exécuté sur une vraie instance PostgreSQL. Prochaine étape : recette PostgreSQL concurrente et permissions effectives, purge/quotas globaux et contrôle en amont des entrées invalides, échange serveur authentifié, montage isolé et recette physique. Aucun déploiement, appel Meta, changement APK/cache/signature, données réelles ou test retiré.

### Communauté A15r — recette PostgreSQL isolée
- A15q : 7 tâches réussies dans les runs 49425776290 (regression, community-preview-browser, recitation-browser, event-browser), 49425776434 (regression) et 49425776435 (browser, validate).
- 26f626e : script tests/postgres/meta-render-store.sh pour une base jetable exclusivement, vérifiant migration, permissions de rôles navigateur/serveur, émission, doublon, mauvaise session, rejeu, durée excessive, expiration et purge, quotas émission/consommation et non-destruction en cas de quota, course de huit connexions (un seul gagnant attendu). Les limites restent provisoires ; aucune base de production visée.
- 99aa977 : workflow dédié community-meta-postgres.yml, Ubuntu 24.04 et service PostgreSQL 16 jetable, déclenchement ciblé et manuel, droits lecture seule. Pas de modification des workflows existants. Résultat PostgreSQL encore non confirmé au point de reprise ; aucun PostgreSQL local disponible.
- Suite : vérifier le nouveau workflow et corriger tout échec, ajouter les protections globales et de passerelle, échange serveur authentifié et montage isolé, recette physique Android/iOS/Web avant activation. Aucun appel plateforme, déploiement, changement APK/cache/signature, données réelles ou test retiré.

### Communauté A15s — quotas globaux du rendu Meta
- A15r : PostgreSQL 16 réel vert (49427548307), régressions complètes 49427548190 et 49427586787 vertes. Les huit connexions concurrentes, permissions et quotas par session ont passé la recette isolée.
- 0a20778 : permissions du rôle de recette pour la future table de quotas partagés.
- 5e8c272 : budget partagé PostgreSQL par minute après le quota individuel, 300 émissions et 1200 consommations maximum au total, avec upsert atomique et purge des fenêtres anciennes. Valeurs candidates conservatrices, à dimensionner avant production. Les sessions bloquées individuellement ne dépensent pas le budget global. Limitation de débit en amont et défense contre la création massive de sessions restent requises.
- e7876a3 : recette PostgreSQL étendue aux plafonds globaux multi-sessions, permissions, conservation d'un jeton refusé par le quota et purge. CI à confirmer. Prochaine étape : protection en amont et échange serveur authentifié sans identité fournie par le navigateur, montage isolé, recette physique Android/iOS/Web avant activation. Aucun appel plateforme, déploiement, changement APK/cache/signature, données réelles ou test retiré.

### Communauté A15t — frontière authentifiée du rendu Meta
- A15s : PostgreSQL 16 (49432574633), régression générale (49432574578 et 49432600483), récitation intelligente (49432574675), accueil (49432574543) verts.
- 51c7013 : échange serveur candidat désactivé par défaut. POST JSON d'origine HTTPS exacte, contrôle d'admission injecté avant analyse et authentification, corps limité à 2048 octets (le framework devra limiter avant mise en mémoire), schéma fermé et identité de session exclusivement issue du vérificateur serveur. Le document consommé est transmis uniquement au canal privé injecté, jamais au client ; aucun grant ou identité transmis au canal de rendu. Aucun endpoint ni transport réel activé.
- 0a5e2ad : tests de la frontière, refus d'identité falsifiée, origine/méthode/type/corps incorrects, authentification ou admission manquante, absence de fuite HTML et échecs du canal privé. CI à confirmer.
- Suite : raccorder au framework réel avec métadonnées de passerelle fiables, admission distribuée, vérification de session et CSRF, transport privé authentifié, liaison du rendu au montage isolé sans URL bearer, révocation/recette physique Android/iOS/Web avant activation. Aucun appel plateforme, déploiement, changement APK/cache/signature, données réelles ou test retiré.

### Communauté A15u — adaptateur HTTP authentifié Meta
- A15t : régression complète 49434703696 et 49434729638, récitation intelligente 49434703677 et accueil 49434703660 réussis.
- 4e892fa : adaptateur Fetch Request suivant le modèle du serveur de résolution vidéo existant, désactivé par défaut. POST, origine HTTPS exacte, Sec-Fetch-Site si fourni, JSON, bearer vérifié par dépendance serveur, admissibilité communautaire et acceptation du règlement. Admission avant lecture du corps et authentification ; plafond réel de 2048 octets lu en flux, UTF-8 strict, réponse JSON sans cache. La session stable vérifiée n'est ni le bearer ni un identifiant fourni par le navigateur. Canal de livraison privé créé par requête avec contexte de session vérifié ; aucune livraison HTML dans la réponse publique. Le framework et la passerelle doivent fournir authentification, admission distribuée et limites de connexion effectives.
- 83c8543 : six tests Node de l'adaptateur (réponses, contrôles d'origine, authentification, limite d'octets, isolation de deux livraisons concurrentes, refus si canal manquant). CI à confirmer.
- Suite : implémenter et vérifier le transport privé et sa liaison à une instance de lecteur précise sans URL bearer, révocation, puis raccorder au contrôleur existant. Aucun serveur réel, route publique, hébergement, lecteur Meta actif, appel plateforme, déploiement, changement APK/cache/signature, données réelles ou test retiré.

### Communauté A15v — liaison du transport privé à une instance de lecteur
- A15u : régression complète 49436129349 et 49436157586, récitation intelligente 49436129413 et accueil 49436129342 verts.
- 1cbc724 : échange Meta exige un condensat SHA-256 de preuve de lecteur ; transmis au canal privé avec la session vérifiée côté serveur seulement, jamais au service oEmbed. Contrats et tests existants adaptés ensemble, refus de canal absent/malformé et isolation des canaux concurrents.
- 3e28fec : module serveur de transport privé candidat, HMAC-SHA256 à secret dédié de 256 bits, fenêtre de dix secondes, enveloppe bornée et vérifiée avant stockage, liste fermée d'en-têtes. Aucun bearer, grant ou identifiant de session dans l'enveloppe. Consommation par preuve aléatoire du lecteur, stockage atomique avec tombstones anti-rejeu et revalidation d'autorisation injectée avant livraison. Désactivé par défaut ; aucun transport HTTPS/mTLS, registre de canaux ni stockage de production raccordé.
- 0586d5c : cinq tests de signature, altération, expiration, course de huit consommations, révocation, en-têtes et dépendances manquantes avec stockage simulé. CI à confirmer.
- Suite : implémenter registre de canaux et stockage transactionnel avec limite/purge, transport privé réel authentifié, réception POST isolée sans preuve dans l'URL, client et montage/révocation. Recette réelle Android/iOS/Web avant activation. Aucun appel plateforme, déploiement, changement APK/cache/signature, données réelles ou test retiré.

### Communauté A15w — stockage transactionnel du transport privé
- A15v : régression complète 49439732360 et 49439759516, récitation intelligente 49439732354 et accueil 49439732347 verts.
- 21ca878 : SQL candidat du renderer dans un schéma privé distinct, stockage des condensats et documents bornés, durée maximale dix secondes, verrou de ligne pour la consommation unique, effacement immédiat du document et tombstone jusqu'à expiration contre le rejeu, verrou transactionnel d'admission et plafond provisoire de 3000 lignes non expirées, purge. Adaptateur PostgreSQL paramétré et trois tests Node. Extension de la recette PostgreSQL 16 existante : droits, expiration, purge, doublons, tombstones, huit connexions concurrentes et plafond de capacité. Aucun test retiré. CI à confirmer.
- Le stockage de production, la maintenance planifiée, les rôles et les secrets restent à provisionner. Le plafond est un choix conservateur à dimensionner. Les tests de capacité et de concurrence utilisent exclusivement une base jetable.
- Suite : vérifier CI, registre privé liant le canal à la session, à la publication/révision et au consentement, réception POST isolée, raccordement au client et montage/révocation. Aucun appel plateforme, déploiement, changement APK/cache/signature, données réelles ou test retiré.

### Communauté A15x — registre des canaux liés au consentement
- A15w : PostgreSQL 16 (49472520865), régression complète (49472520822 et 49472542488), récitation intelligente (49472521088) et accueil (49472520852) verts.
- 335061d : métadonnées privées du grant consommé (condensats session/consentement, publication, révision, expiration) transmises au canal de livraison uniquement côté serveur. Registre candidat lié à ces métadonnées et à la session authentifiée ; durée maximale dix secondes sans dépasser le grant initial, contrôles d'admissibilité, règlement, consentement et publication visible avant enregistrement puis avant consommation unique. Adaptation du raccord de livraison existant ; aucune identité, grant ou URL canonique dans le registre ou le transport signé. Le stockage atomique et le vérificateur de session/consentement réels doivent être raccordés.
- 46696a0 : cinq tests supplémentaires de liaison, refus d'autre session, expiration, changement de révision/lien, révocation, huit consommations concurrentes et transmission sans identité. Contrats et tests HTTP/grants adaptés sans suppression. CI à confirmer.
- Suite : stockage PostgreSQL du registre côté application avec purge et plafond, raccordement au vérificateur réel, réception POST isolée et montage/révocation côté client, recette Android/iOS/Web avant activation. Aucun appel plateforme, déploiement, changement APK/cache/signature, données réelles ou test retiré.

### Communauté A15y — stockage transactionnel du registre des lecteurs
- A15x : régressions complètes 49493400859 et 49493433349 et récitation intelligente 49493400727 réussies. Accueil 49493400722 : validate réussi, browser encore en cours au relevé.
- eff1812 : registre PostgreSQL candidat côté application, schéma privé distinct, condensats de session/consentement/canal et identifiant/révision de publication, durée maximale dix secondes, consommation atomique par verrou de ligne, effacement des métadonnées lors de la consommation et tombstone jusqu'à expiration. Admission sérialisée avec plafond provisoire de 3000 lignes, purge, adaptateur paramétré. Trois tests Node et extension de la recette PostgreSQL existante (permissions, liaison, durée, doublons, effacement, rejeu, purge, concurrence de huit connexions et plafond). CI à confirmer.
- Suite : vérifier les tests, raccorder registre au vérificateur de session et consentement réels, réception POST isolée, transport privé et client/montage avec révocation ; recette Android/iOS/Web avant activation. Plafond à dimensionner, purge à planifier en production, aucun rôle ni base de production provisionnés. Aucun appel plateforme, déploiement, changement APK/cache/signature, données réelles ou test retiré.

### Communauté A15z — client, réception isolée et montage Meta
- A15y : PostgreSQL 16 (49493883555), régressions complètes (49493883600 et les quatre jobs de 49493929681), récitation intelligente (49493883552) verts. Accueil 49493883539 : validate vert, browser en cours au relevé.
- 21b49a3 : client Meta désactivé par défaut avec preuve aléatoire 256 bits et SHA-256, deux POST JSON authentifiés same-origin, réponses bornées, aucun jeton en URL ni stockage persistant. Réception isolée POST à chemin fixe, preuve seule dans le corps, origine contrôlée, sans cookie/Authorization, limites et revalidation. Montage du contrôleur existant via formulaire éphémère vers iframe sandboxée sans allow-same-origin ; aucun HTML ou URL de frame fourni par la réponse. Le chemin historique YouTube/TikTok et la résolution Meta sans montage restent inchangés. Montage signifie soumission, pas lecture réussie.
- 0954450 : six tests Node dont chaîne complète client/serveur/grant/registre/transport/lecteur avec dépendances simulées, révocation, rejouabilité, entrées invalides, montage et annulation.
- af86bc3 : recette Chromium du POST réel vers origine isolée avec serveur et SDK interceptés ; ajout du nouveau module à la fixture existante YouTube/TikTok, sans retrait de test. CI à confirmer.
- Suite : vérifier CI, assembler la configuration de déploiement (vérificateur réel de session et consentement, endpoints privés authentifiés entre les deux serveurs, secrets, bases et origine isolée distincte, CSP, quotas passerelle et purge), raccorder le feed réel et effectuer recette physique sur Android/iOS/Web avec médias réels. Aucun endpoint installé, appel plateforme, déploiement, changement APK/cache/signature, données réelles ou test retiré.

### Communauté A16 — assemblage des services et préparation de la recette réelle
- A15z : échec intermédiaire de community-preview-browser (49494349043) corrigé par l'ajout du nouveau module à la fixture. Régressions complètes 49494437569 et 49494475157, accueil 49494437727 et récitation intelligente 49494437555 verts.
- 3455b28 : assemblage candidat des deux services (application et renderer) avec adaptateurs PostgreSQL existants, routes publiques exactes, deux routes privées de transmission/validation, contrôle injecté de l'identité du pair, corps bornés, délais réseau, refus de démarrer sans configuration complète. Quatre nouveaux tests Node dont chaîne complète sur dépendances et pairs simulés, révocation, rejet d'en-tête usurpé et désactivation sans configuration. CI à confirmer.
- 02511a7 : documentation de recette et déploiement docs/community-video-deployment.md (origines, mTLS, secrets, rôles, session/consentement, limites, purge, CSP, appareils et retour arrière).
- Blocage réel : aucun environnement serveur ou fournisseur configuré et vérifié dans ce travail. Ne pas multiplier les prototypes de transport : passer à la configuration autorisée, au raccord du fil communautaire au backend du pilote, aux essais des quatre fournisseurs et des trois plateformes. En attendant, poursuivre les autres rubriques sans modifier les garanties de la communauté ni présenter les simulations comme fonctionnelles. Aucun appel plateforme, migration, déploiement, changement APK/cache/signature, données réelles ou test retiré.

### Récitation R10 — arrêt borné du microphone
- A16 : régression complète 49495652668 et 49495780085, récitation intelligente 49495652570 et accueil 49495652673 verts. Services communautaires non déployés ; prérequis réels documentés.
- 85c6ee0 : RecitationCapture borne l'attente de stop/end/dispose à deux secondes par opération, conserve le flush normal des derniers événements confirmés, libère les pistes et le contexte même si une opération échoue, signale le flush incomplet comme interruption via le parcours existant. Trois tests de blocage/erreur ajoutés sans suppression. CI à confirmer. Ce délai borne l'attente asynchrone, pas un blocage synchrone du thread ; un moteur tardif n'est pas garanti terminé.
- Suite : vérifier CI, poursuivre la recette R01–R14 de docs/recitation-launch-acceptance.md, notamment micro physique, interruptions, modèle réellement hors ligne, exactitude Hafs/Warsh et cinq langues. Aucun test acoustique réel ni publication, aucune migration ou suppression de test.

### Récitation R02 — préparation volontaire du modèle vocal
- 9b1e957 : bouton « Préparer le modèle vocal (30 Mo) » dans Récite toi-même, cinq langues, progression, annulation par Arrêter/Retour/arrière-plan via le propriétaire de capture existant, aucun accès micro pendant la préparation. Modèle lite 24 650 054 octets et référence ref-v2 4 749 281 octets, identifiants et SHA-256 issus du SDK Tilawa épinglé, téléchargement borné, contrôle de taille/intégrité et estimation de stockage, réutilisation des ressources déjà vérifiées dans le cache tilawa-models compatible SDK. Les anciens fichiers ONNX ne sont pas substitués au modèle actuel. Module léger ajouté au shell V189 ; trois tests Node. CI à confirmer.
- Le message distingue modèle/référence enregistrés et fonctionnement hors connexion non vérifié. Le runtime WASM, le bundle JS, le service worker natif/WebView, les textes et la recette physique restent à contrôler séparément. Aucun téléchargement automatique, aucune activation micro, aucun changement de modèle ni de version du SDK, aucun test supprimé.
- Suite : vérifier les compilations Android et navigateur R10/R02 ; préparer les ressources runtime manquantes sur demande et vérifier leur disponibilité réelle après redémarrage en mode avion. Conserver la recette acoustique R01–R14 avant publication.
- 58ff835 : correction des empreintes CSP strictes après échec Android 49497758793 (contrôle de synchronisation des scripts, avant compilation). Recalcul conforme à l'inventaire des 53 scripts, vérification préalable sur la version antérieure. Aucune directive assouplie. Nouvelle CI à confirmer.

### Stabilisation Android — lecteur natif API 35
- Correction CSP 58ff835 : sept workflows sur huit verts (Mushaf, dépendances, récitation, régression générale, livre Mushaf, lecture hors ligne, accueil). Android 49497932050 : signature et build verts, media-device API 36 vert, API 35 échec notificationAndScreenOffQueueWorkBeforeAnyControllerConnects (état arrêté à 0 ms), APK testé non publié. API 35 échouait aussi sur 85c6ee0 (49497301046), notamment démarrage et répétition.
- 30ac6db : correction d'une anomalie identifiée dans snapshot : lorsque le service est détruit, une ancienne file en mémoire ne doit plus être restaurée après effacement des préférences. Conservation de l'état arrêté/pausé uniquement si la file sauvegardée et sa position correspondent ; traces des commandes et origine transport/commande personnalisée pour diagnostiquer un arrêt. Assertion supplémentaire dans la recette Android réelle avant lancement et diagnostic dans les messages d'échec. Aucune assertion de lecture ou commande multimédia supprimée. Cause exacte de l'arrêt API 35 non démontrée, CI à confirmer.
- Priorité : obtenir la recette Android 15/16 verte avant nouvel APK testé ; si échec, examiner les nouvelles traces, ne pas masquer par délai ou désactivation. Reprendre ensuite ressources WebAssembly et vérification hors connexion R02/R11. Aucun changement de modèle, migration ou déploiement.

### Récitation R02/R11 — ressources WebAssembly sur demande
- Au relevé avant développement : 6/8 workflows du 30ac6db verts, Android et accueil en cours ; régression 49507402268 du checkpoint verte. Ne pas considérer le défaut API 35 comme résolu sans résultat de recette.
- fefd2fa : préparation volontaire des trois fichiers runtime réellement sélectionnés par le bundle épinglé (tilawa.mjs, paire ORT JSEP), en plus du modèle et de la référence. Total 60 399 389 octets, bouton traduit « 61 Mo », progression cumulée, vérification taille/SHA-256, reprise par fichiers complets et contrôle d'espace. Cache runtime dédié, service worker V190 limité aux trois URL exactes sans query ni Range, pas de cache automatique de réponses réseau. CSP recalculée et ancienne politique vérifiée ; trois tests supplémentaires couvrant manifeste, réutilisation et périmètre du worker. CI à confirmer.
- Le stockage de ces ressources ne prouve ni le démarrage du moteur hors ligne ni la précision acoustique. Tester redémarrage en mode avion sur Web/Android/iOS, disponibilité du texte de la sourate, activation du worker et interaction avec WebView. Aucun changement de SDK, Media3, modèle, migration ou suppression de test.

### Récitation R11 — recette réelle des ressources WASM dans Chromium
- fefd2fa : 7/8 workflows verts, Android 49508253089 entièrement réussi (API 35 et 36, APK testé), récitation et régression réussies ; accueil 49508253230 : 136 tests réussis, V83 routines de Dhikr dépasse le délai global de 30 secondes au rechargement. Le panneau est ouvert par son montage ; aucun défaut fonctionnel établi par ce journal. Relance du seul job en échec demandée avec succès, sans changer assertion ni délai. Régression du checkpoint 49508289477 verte. L'ancien échec API 35 reste à surveiller malgré la dernière réussite.
- e967922 : ajout à la recette Quran offline d'un test Chromium réel des 31 000 054 octets du runtime épinglé, téléchargement et intégrité via le module de préparation, fermeture du document, coupure réseau, nouvelle page contrôlée par le worker, imports du SDK et chargeur, compilation WebAssembly réelle et SHA-256, refus d'une URL avec paramètre non préparée. Aucun modèle vocal distant téléchargé dans ce test, aucune évaluation acoustique ou microphone physique. CI à confirmer.
- Suite : vérifier la relance accueil et les nouvelles compilations ; tester l'initialisation complète du modèle et la récitation physique en mode avion, sans annoncer que le moteur complet fonctionne sur téléphone avant preuve. Aucun changement de fonctionnalité, sécurité, Media3, SDK ou test supprimé.

### Navigation communautaire — emplacement approuvé et recette hors ligne
- e967922 : régression générale et récitation vertes ; recette Quran offline 49525782378 : 34 scénarios réussis, nouveau test runtime charge le SDK et le chargeur réels, compile les 29 520 971 octets WASM et refuse l'URL non préparée ; seul navigator.onLine reste true. af8b9fd : remplacement de cet indicateur non fiable par une coupure indépendante des routes navigateur, une requête fraîche refusée et assertion du blocage effectif, sans retrait des contrôles d'intégrité et de compilation.
- 51a2d4f : décision de navigation approuvée par le propriétaire le 15 décembre : Accueil / Prières / Coran / Communauté / Menu. Rubrique indépendante, raccourci direct sur l'accueil et entrée dans le menu Calendrier et communauté ; arabe conservé dans son univers et dans L'essentiel. Page de statut du pilote non ouvert (cinq langues), aucune fausse publication ni collecte ; raccordement au backend et modération restent bloquants avant publication. Tests de couverture 25 routes, conservation de l'arabe, navigation et localisation, cache V191 et empreintes CSP synchronisées. CI à confirmer.
- Suite : vérifier les workflows et relance accueil 49508253230, puis intégrer le fil réel du pilote et poursuivre la recette microphone/modèle hors connexion. Aucun serveur activé, migration, changement de signature, suppression de test ou ouverture publique.

### Communauté A17 — raccord client du fil, pilote fermé
- 51a2d4f : 7/8 workflows verts, emplacement communautaire et test runtime hors ligne réussis ; Android 49527158993 en cours au relevé initial, régression checkpoint 49527199002 verte.
- Raccord au compte Supabase existant via closure account.js, sans exposer de token ni d'accès RPC générique au window. Client feed-client.mjs à liste d'opérations fixe : capabilities, list_feed_with_video, list_comments, set_like (état explicite). Validation des lignes et du curseur horodaté sans perdre les microsecondes, aucune URL vidéo ni identité privée copiée, résultats annulés si session change. Vue feed-view.mjs cinq langues, texte DOM sans HTML, pagination, réactions et commentaires approuvés, effacement à la sortie/déconnexion/hors ligne, pas de cache des publications. Cache shell V192 : uniquement modules publics. Cinq tests Node.
- COMMUNITY_PILOT_ENABLED=false : aucune nouvelle requête ni vue réelle dans le build normal, pas de migration, pas de donnée réelle ni de lancement. Avant activation : autorisation du propriétaire, environnement serveur et schéma exposé contrôlés, règles/version, pseudonyme, création de publications/commentaires, signalements/blocages, tests d'accès entre comptes et recette UI pilote. Le fil n'est pas encore utilisable publiquement.
- Test Chromium supplémentaire : montage du vrai composant de fil dans un hôte de test isolé, données RPC fictives, texte hostile rendu littéralement, réaction explicite, commentaire, annulation lors du changement de compte, refus d'accès et déconnexion. Effacement du fil également sur erreur de capacités ; aucune modification des règles ou activation du pilote. CI à confirmer.

### Communauté A18 — contrat des écritures du pilote
- A17 : Android du placement communautaire 49527158993 intégralement vert (API 35/36 et APK). Les tests navigateur du composant fil, récitation et événements du a879c36 passent ; trois workflows rouges partagent la seule assertion account-sdk-policy sur les imports. 0dfb182 : liste exacte des deux imports locaux et contrôle des dépendances du module fil, aucun import externe ajouté, PKCE conservé. CI à confirmer.
- Ajout des opérations client accept_rules (version exacte et confirmation explicite), set_pseudonym, create_post et create_comment vers les fonctions SQL existantes. Validation et normalisation, résultat en attente de revue seulement après identifiant serveur valide, aucune répétition automatique si réponse perdue, annulation à changement de session. Cinq tests Node supplémentaires. L'interface de saisie et la recette en environnement réellement déployé restent à faire ; COMMUNITY_PILOT_ENABLED=false, aucune écriture réelle, aucun changement de sécurité serveur ni suppression de test.

### Communauté A19 — rédaction et modération
- Correction 0dfb182 : les trois workflows réussis. A18 b5f7c5d : régression générale et récitation vertes, accueil en cours au relevé initial.
- Interface du pilote : acceptation explicite des règles versionnées, pseudonyme, rédaction post/commentaire, catégorie, validation, aperçu du texte normalisé puis confirmation distincte. Accusé d'attente de modération uniquement sur réponse RPC valide, pas de publication fictive ajoutée au fil. Envoi ambigu : bloque le renvoi/modification du brouillon courant jusqu'à annulation, informe de vérifier le statut. Aucune persistance du brouillon, nettoyage au changement de compte, langues FR/EN/TR/DE/AR. Nouveau test Chromium du vrai composant en hôte isolé avec RPC simulé. Shell V193 ; CI à confirmer.
- La page de suivi des publications en attente, signalement/blocage, gestion des vidéos et recette du serveur réel restent nécessaires. Le texte des règles est provisoire pour le pilote et doit être approuvé avant ouverture. COMMUNITY_PILOT_ENABLED=false, aucune écriture réelle, aucun test supprimé.

### Communauté A20 — protections membres
- A19 ff94079 : 6/8 workflows verts au relevé initial, incluant la recette navigateur rédaction et règles ; accueil et Android en attente.
- Raccord des signalements, blocage post/commentaire, liste des membres bloqués et déblocage aux RPC existantes, identifiants opaques, aucune transmission d'identité technique d'auteur. Motifs traduits, détail facultatif validé, aperçu et confirmation, refus/échec sans faux succès. Après blocage/déblocage, effacement des contenus et relecture du fil autorisé ; effacement de la liste à la déconnexion. Deux tests Node et un test Chromium à RPC simulé. Shell V194. CI à confirmer.
- Le suivi des publications personnelles requiert un RPC dédié par auteur ; ne pas réutiliser la file des modérateurs ni présenter un accusé en mémoire comme un statut durable. Pilote toujours désactivé ; aucune migration, aucun signalement réel ni suppression de test.

### Communauté A20b — suivi privé des publications et commentaires
- Nouveau candidat SQL pilot-my-content : RPC par type de contenu, page bornée, pagination stable, vérification du membre/règles et filtre auteur issu de auth.uid(), rôle dédié en lecture avec RLS auteur, aucune identité privée ni accès à la file modérateur. Tests SQL de séparation entre comptes, refus sans règles, bornes et privilèges, intégrés au workflow PostgreSQL existant.
- Client et interface « Mes publications » / « Mes commentaires » : état réel retourné par le serveur (en attente, approuvé, refusé, retiré), lecture personnelle sans confondre avec visibilité publique, mise à jour explicite, pagination et effacement sur déconnexion. Un test Node et un test Chromium à RPC simulé. Correctif du contrôle de session après déblocage. Pas de déploiement, pilote désactivé ; édition/suppression de ses contenus, motifs des décisions et raccordement du serveur restent à traiter. CI à confirmer.

### Communauté A21 — révisions et retrait par l'auteur
- A20b 1faeaf8 : PostgreSQL, régression générale et récitation verts ; accueil en cours au relevé initial.
- Candidat SQL avec rôle distinct des lectures, RLS sur l'auteur, droits UPDATE limités, révision exacte. Modification de texte/catégorie renvoie en attente, incrémente la révision, annule l'approbation vidéo sans changer son URL. Retrait logique incrémente la révision, rend le contenu invisible, ne permet pas de restauration par édition. Tests PostgreSQL de révision périmée, autre auteur, commentaires, ancienne approbation vidéo, et retrait. Aucun effacement définitif prétendu, aucune migration réelle.
- Client : opérations editOwn et withdrawOwn à confirmation explicite, résultat validé contre la révision suivante, aucune donnée auteur/statut envoyée. Test Node. Interface à raccorder ensuite ; les contenus et leurs audits restent conservés selon une politique de conservation encore à approuver. Pilote fermé, CI à confirmer.
- Raccord interface A21 : boutons Modifier le contenu et Retirer du fil dans le suivi auteur, préremplissage, aperçu, avertissement de nouvelle modération, confirmation distincte du retrait logique, relecture du fil et du statut auteur après succès, pas de réutilisation d'une révision périmée ni de renvoi automatique. Test Chromium à RPC simulé. Shell V195. CI à confirmer.
- Premier workflow PostgreSQL A21 49546023390 : échec sur permission denied for function canonical_video_url pendant UPDATE d'un post vidéo ; correction par droit EXECUTE du seul validateur de contrainte au rôle auteur dédié. Aucun accès à la modération ou modification des assertions. Nouvelle CI à confirmer.

### Communauté A22 — file privée de modération textuelle
- A21 : correction SQL 11a9e3b et régression verte ; 7/8 workflows 10adf83 réussis, Android en cours au relevé initial.
- Raccord aux RPC my_moderator_scopes, pending_posts, pending_comments, review_post, review_comment. Contrôle serveur des périmètres, file bornée de 30, priorité/triage affiché sans décision automatique, approbation/refus motivé et révision exacte. Commentaire dont le parent n'est pas approuvé : approbation désactivée. Relecture de la file après succès, retrait de la file et verrouillage en cas de réponse ambiguë, effacement à la déconnexion. Cinq langues. Test Node et test Chromium avec RPC simulé. Shell V196.
- Signalements, vidéos, administration des rôles et sanctions restent à raccorder ; aucune ouverture du pilote ni attribution de droits. CI à confirmer.

### Communauté A23 — modération des signalements
- A22 f38d7f2 : six workflows verts, accueil et Android en cours au relevé initial. Raccord list_reports/review_report avec périmètre reports indépendant, pagination stable priorité/date/ID, détails rendus en texte, identité du déclarant non copiée. Prise en charge, clôture résolue/sans suite, motif obligatoire et confirmation ; résultat false ou incertain ne vaut pas succès, file à relire. Aucune sanction ou suppression implicite. Vue FR/EN/TR/DE/AR, deux tests Node et un test Chromium à RPC simulé. Shell V197. CI à confirmer. Pilote fermé ; sanctions, retrait modérateur et administration restent à raccorder.

### Communauté A24 — discipline et décisions fondateurs
- A23 : 7/8 workflows verts, Android en cours au relevé initial. Raccord issue_warning/propose_sanction uniquement pour signalement en cours et double périmètre reports/discipline. Durée 1–720 h, bannissement proposé sans durée, confirmation et motif. File pending_sanctions et decide_sanction : serveur exige fondateur authentifié AAL2 et décision indépendante ; l'affichage du bouton n'est pas une autorisation, refus sans données. Proposition distincte de sanction effective, résultat false/ambigu sans faux succès ni renvoi automatique. 5 langues, deux tests Node et un navigateur à RPC simulé. Shell V198. CI à confirmer. Aucun compte réel sanctionné, aucune migration, aucun pilote ouvert. Restent les recours, notifications personnelles et administration des rôles, recette réelle et activation autorisée.

### Communauté A25 — décisions personnelles et recours
- A24 6196e07 : six workflows réussis au relevé initial, accueil et Android en attente. Raccord des avertissements, sanctions personnelles et recours via RPC existantes, canal personnel indépendant de l'éligibilité au fil. Liste bornée à 30 éléments par catégorie, textes privés, aucun stockage local. Confirmation du recours et relecture serveur. Fondateur AAL2 : file des recours et décision motivée, can_review respecté et vérifié serveur, distinction annulation / levée effective. Cinq langues, deux tests Node et un navigateur à RPC simulé. Shell V199. Pilote fermé ; aucun compte ni décision réelle. Pas encore de notifications push de ces décisions ; elles sont consultables dans la vue personnelle du pilote. Administration des rôles et déploiement restent à traiter. CI à confirmer.

### Stabilisation Android — priorité avant administration A26
- A25 1a6795b : 7/8 workflows verts, Android 49552765532 en échec API 35 (API 36, signature et build réussis). Test repeatGapCanBePausedAndAdhanInterruptionDoesNotRestartPlayback : AssertionError sans détail de l'assertion. Ne pas considérer le défaut comme résolu avant nouvelle CI.
- Garde explicite playbackRequested distincte de playWhenReady : une pause utilisateur/interruption annule l'intention et le gap ; les callbacks de fin de média et l'avance différée ne peuvent plus réarmer le gap après cette pause. Reprise explicite rétablit l'intention ; arrêt/erreur/fin naturelle la désactivent. Diagnostic de pause ajouté. Recette réelle ExoPlayer : attend l'accusé de pause et contrôle continûment pendant 3,5 s l'état, le motif et l'index, y compris interruption. Aucun test retiré ni contournement de Media3. CI Android à confirmer. Administration A26 reportée à la stabilisation.

### Communauté A26 — annuaire fondateur et opérations de rôles
- Android 4d3cfd6 toujours en cours (signature et Mushaf réussis au premier relevé). Travail isolé sur serveur/client, pas de nouveau changement du lecteur natif.
- Candidat SQL moderator_directory : exige require_founder (AAL2, éligibilité), rôle dédié lecture minimale, liste des modérateurs ou recherche de pseudonyme exact, page 30 et curseur UUID. Exclut fondateurs et candidats non éligibles, affiche uniquement UUID technique, pseudonyme, rôle/périmètres et éligibilité ; aucune adresse de connexion. Test PostgreSQL de refus modérateur/MFA, recherche, protection fondateurs, nomination/périmètres/révocation. Client moderatorDirectory, setModerator et setModeratorScopes, motif/confirmation et validation stricte, false distinct d'un succès. Deux tests Node. Interface à raccorder ensuite. Aucun compte réel modifié, aucun serveur déployé. L'inscription MFA des fondateurs reste à configurer avant ouverture.
- Interface A26 : annuaire privé accessible après vérification serveur, recherche exacte, identifiant de compte pour distinguer les homonymes, nomination sans droits implicites, quatre cases de périmètres, dépendance discipline/signalements, révocation de tous les droits, motif et confirmation à chaque opération. Échec/false non confirmé, relecture après succès, suppression de la vue à déconnexion/fermeture. 5 langues, test Chromium avec RPC simulé. Shell V200. Aucune inscription MFA ni attribution réelle de rôle ; pilote toujours fermé. CI à confirmer.

### Communauté A27 — contrat client des publications vidéo
- A26 261ea6f : sept des huit workflows généraux réussis, Android inclus ; regression, community-preview-browser et recitation-browser verts. Seul event-browser 152593788391 échoue avant tests (403 du dépôt APT Microsoft pendant installation Chromium). Relance du seul job demandée avec succès, sans retirer de test ni modifier Ubuntu. Validation SQL A26 a56aa61 : verte.
- Raccord client create_video_post, pending_video_posts et review_video_post. Parseur local existant, URL canonique sans paramètres de suivi ; confirmation explicite avant envoi ; file modérateur distincte, validation des lignes et révision/URL exactes ; approbation exige une confirmation de visionnage humain, refus possible sans visionnage. Quatre nouveaux tests Node. Shell V201 inclut uniquement le module public de parsing. Pas de lecture distante, de déploiement, de migration ou d'activation du pilote. CI à confirmer.
- Suite : raccorder saisie et aperçu du lien, file vidéo avec lecture volontaire et confirmation humaine, puis tester le lecteur réel sur les appareils. Les liens courts demandant une résolution restent refusés par ce contrat jusqu'au raccordement du résolveur sécurisé. Aucun faux succès ou donnée réelle.

### Communauté A28 — rédaction et file de modération vidéo
- A27 6169636 : 8/8 workflows verts, Android inclus ; la relance event-browser A26 est également réussie.
- Saisie facultative d'un lien public direct YouTube/TikTok/Facebook/Instagram dans une nouvelle publication, aperçu canonique sans requête fournisseur, messages dédiés aux liens courts non résolus, envoi confirmé via create_video_post. Les publications textuelles et l'édition de contenu existant gardent leurs opérations distinctes.
- File vidéo réservée au périmètre posts : lien externe volontaire (sans referrer ni opener), avertissement de confidentialité, motif et confirmation de visionnage explicite pour approuver, contrôle de la révision et de l'URL par le contrat client et le serveur. Le refus reste possible sans visionnage. En cas de réponse ambiguë, verrouillage de la décision et relecture nécessaire. Cinq langues.
- Test Chromium à RPC simulé : aperçu sans envoi, lien court refusé, canonisation, approbation bloquée sans attestation, appels exacts, aucune requête fournisseur, effacement à la déconnexion. Liste des imports locaux contrôlée ; shell V202. CI à confirmer.
- Le lecteur intégré, la résolution des liens courts et la recette physique restent à faire. Aucune vidéo réelle consultée, aucune migration, aucune activation du pilote, aucun test supprimé.

### Communauté A29a — lecteur intégré sous verrou de recette
- A28 ad7b29a : 8/8 workflows verts, Android compris.
- Raccord de get_post_video_revision : consentement, révision exacte, URL canonique et fournisseur attendu. Réponse nulle ou malformée n'autorise aucun lecteur. Vue du fil : bouton distinct puis consentement explicite ; montage officiel YouTube/TikTok via contrôleur existant. Un seul lecteur, démonté au moindre nouveau rendu, à la fermeture de rubrique, déconnexion, hors ligne et changement de visibilité. Revalidation toutes les 15 s, fermeture au plus tard 30 s après la dernière autorisation en l'absence de réponse valide. Aucun jeton ni URL conservé en cache.
- Les deux verrous COMMUNITY_PILOT_ENABLED et COMMUNITY_PLAYBACK_ENABLED restent false. La CSP de production n'est pas élargie ; TikTok nécessite une autorisation frame-src revue avant activation. Meta reste en préparation, sans faux lecteur ni transfert externe. Test Node et test Chromium avec serveur et iframe simulés. Shell V203 : modules statiques seuls. CI à confirmer.
- Suite : recette TikTok dans le fil, tests de révocation périodique et session, intégration Meta avec origine isolée validée, résolution volontaire des liens courts. Aucun déploiement, lecture réelle, migration ni test supprimé.

### Ouverture V204 — préparation du design approuvé
- Le propriétaire valide le visuel émeraude et or le 15 décembre. Adaptateur local optionnel `opening-artwork.js`, affichage intégral sans recadrage, bouton Passer, durée/session existantes et écran précédent en repli. Aucun script inline changé ; pas de voix ni de requête tierce. Préparation cache web, inclusion APK et MIME WebP. Test Node et test navigateur à image simulée. Shell V204 ; CI à confirmer.
- **Actif manquant :** l’illustration originale optimisée doit encore être transférée à la racine sous `noor-opening.webp` (941 × 1672). Ne pas prétendre que le nouveau visuel est déjà installé ou testé sur appareil. Aucun changement de l'accueil, de l'icône ou des fonctionnalités communautaires.

### V205 — intégrité du paquet communautaire Android
- V204 5794731 : 8/8 workflows verts, Android compris. Visuel approuvé converti localement en WebP (941 × 1672, 159328 octets), sans redessin ; transfert de l'actif binaire GitHub restant à effectuer. Le repli précédent reste actif tant que le fichier manque.
- Ajout des huit modules du graphe communautaire revu à la liste explicite des assets Android. Aucun serveur, SQL ni aperçu de démonstration embarqué. Ces modules deviennent également obligatoires pour l'installation du cache Web V205 afin d'éviter une mise à jour incomplète. Nouveau test Node de cohérence du graphe et test Android instrumenté de présence des fichiers dans le paquet et d'absence de fichiers inattendus. CI à confirmer. Les verrous de publication et lecture restent fermés ; aucune activation ni changement de CSP.

### V206 / A29b — interface de résolution des liens courts
- V205 bd32930 : le job community-preview-browser a échoué avant test sur APT Microsoft HTTP 403 ; relance ciblée réussie. Six workflows verts au relevé initial, Android et accueil en attente. Aucun contournement.
- Raccord de l'interface à un résolveur injecté uniquement : consentement explicite, lien court reconnu localement, contrôle de session, génération de requête annulable via le contrôleur du fil, validation du fournisseur et de l'URL canonique, refus en cas de réponse ambiguë. La résolution ne publie jamais automatiquement ; l'aperçu et la confirmation restent obligatoires. Cinq langues. Test Chromium à résolveur simulé (absence de requête avant consentement, fournisseur incorrect, succès et publication séparée).
- Aucun résolveur réel injecté par account.js : le serveur same-origin authentifié doit être déployé avant activation. Le comportement actuel sans résolveur reste inchangé. Shell V206, CI à confirmer. Meta, recette réelle et transfert du visuel d'ouverture restent à traiter.

### V207 / A29c — raccord des lecteurs Facebook et Instagram
- V206 6ec9535 : 7/8 workflows verts, Android et régression communautaire compris. Échec du seul audit de disponibilité externe sur UND_ERR_CONNECT_TIMEOUT lors de l'audit audio des invocations ; relance ciblée demandée sans modifier le contrôle ni ses sources.
- Interface du fil compatible avec Facebook/Instagram lorsque le pilote, la lecture et une configuration Meta explicite sont autorisés. Origine HTTPS isolée distincte du domaine applicatif, fournie uniquement par la configuration de confiance ; aucun HTML fournisseur ni URL de lecteur reçue du réseau injecté. Consentement, autorisation de la révision, preuve éphémère POST, fermeture à la déconnexion et revalidation périodique comme pour YouTube/TikTok. Nom du fournisseur affiché correctement.
- Test Chromium avec origines HTTPS simulées, refus de préparation, aucun transfert avant consentement, cible POST fixe, iframe sans privilège same-origin et destruction à la déconnexion. Shell V207 ; CI à confirmer.
- Aucun serveur Meta réellement configuré ni activation dans account.js. La CSP de production n'est pas élargie ; il faudra configurer le serveur, l'origine isolée et effectuer une recette physique avant d'ouvrir la lecture. Image d'ouverture toujours à déposer. Aucun test existant supprimé.

### V208 / A30 — raccord de session aux transports vidéo privés
- V206 et V207 : 8/8 workflows verts, Android compris ; relance audit audio V206 réussie. V207 comprend le test Chromium Meta simulé réussi.
- Nouveau module video-services : configuration versionnée fermée par défaut, origine applicative HTTPS exacte, autorisations indépendantes pour liens courts et Meta, origine isolée requise pour le renderer. Pas de configuration distante, de jeton dans le code ou de réseau au démarrage. account.js fournit le bearer à la demande uniquement pour la session courante et non expirée. La composition contrôle la session avant chaque requête et après réponse, annule les résultats devenus obsolètes et limite les transports à trois routes locales fixes. Aucun changement de CSP ni activation du pilote/de la lecture.
- Trois tests Node de fermeture, consentement, origine, perte de session et échange Meta empêché. Liste statique des trois modules ajoutée au cache obligatoire et à l'APK, tests de graphe et instrumentation actualisés. Shell V208 ; CI à confirmer. L'hébergement réel des routes same-origin (absentes de GitHub Pages), les permissions fournisseur, les origines isolées, SQL et recette matérielle sont encore bloquants. Visuel d'ouverture toujours à déposer. Aucun déploiement, migration ni test supprimé.

### V209 — correction de la recette navigateur Meta
- V208 3084a77 : 7/8 workflows verts, Android et les nouveaux tests Node de transport compris. Dans Full regression and recitation, seuls les tests community-preview-browser échouent : 26 réussis, un échec au chargement du module feed-view sur l'origine HTTPS simulée. La liste explicite du serveur de test Meta était restée à huit modules et bloquait les trois nouveaux imports de V208.
- Ajout des trois modules clients approuvés à la liste de la fixture HTTPS, et vérification de chaque dépendance locale avant l'import navigateur afin de produire une erreur précise en cas d'oubli futur. Les assertions d'autorisation, consentement, isolation et fermeture restent inchangées. Aucun changement de code applicatif, de CSP ou de cache (shell V208 conservé), aucun élargissement aux modules serveur, aucun test supprimé. CI V209 à confirmer.

### V210 — Récite toi-même : téléchargement résilient
- V209 f5fe2d6 : les trois workflows déclenchés par le correctif de test sont verts (régression complète/communauté, récitation intelligente, accueil). Les cinq autres ne se sont pas déclenchés pour ce changement limité aux tests/documentation ; leurs derniers résultats V208 étaient verts.
- Ajout d'une limite d'inactivité de 30 s pour chaque ressource Tilawa (en-têtes et flux). Annulation même si le transport ne répond pas, aucun fichier partiel dans le cache, conservation des fichiers déjà vérifiés, reprise au prochain essai. Les tailles et SHA-256 épinglés ne changent pas ; pas de microphone ni d'audio envoyé par la préparation. Deux nouveaux tests Node. Shell V210 ; CI à confirmer. Les essais physiques R02/R11 et l'intégration du visuel d'ouverture restent nécessaires.

### V211 — Récite toi-même : autocorrections et événements dupliqués
- V210 64852b2 : 8/8 workflows verts, Android compris.
- Corrige la comptabilisation d'une erreur résolue puis réouverte : elle ne peut pas être simultanément active et autocorrigée. Une confirmation explicitement horodatée au même instant que la résolution (ou plus ancienne) ne réaffiche pas l'accusation ; les confirmations ultérieures restent possibles. Événements non horodatés en ordre d'arrivée, résolution seule sans reconnaissance fictive. Sauvegarde canonique cohérente avec l'état courant. Aucun changement de modèle, d'édition du Coran, ni d'interface inline/CSP.
- Deux tests Node (quatre classes, événements sans date) et un test Chromium (marquage, correction, répétition, bilan). Shell V211 ; CI à confirmer. Essais acoustiques sur Samsung encore indispensables, aucun taux de précision annoncé. Web/iOS différés sur décision du propriétaire. Aucun test supprimé.

### V212 — Récite toi-même : intégrité du bilan et de la progression
- V211 8789273 : 8/8 workflows verts, Android compris.
- Refus des résultats stockés ou restaurés incohérents : note entière limitée à la proportion reconnue, indices limités au total, identifiant non vide. Les statistiques ne comptent qu'une fois chaque tentative et chaque couple mot/classe d'erreur par séance ; date de dernière occurrence exacte même si les séances arrivent dans le désordre. Conservation du détail individuel et des règles de calcul de séance. Aucun changement du modèle ou du microphone.
- Deux nouveaux tests Node et un test de restauration atomique. Shell V212 ; CI à confirmer. La validation acoustique et les essais physiques restent nécessaires ; aucun changement iOS/Web bêta ni suppression de test.

### V213 — correction de la fixture des statistiques
- V212 d8ebd13 : 6/9 workflows verts (Android, Mushaf, offline, dépendances et prière/sauvegarde). Trois workflows échouent sur la même assertion Node : le test historique réutilisait l'identifiant fixe attempt pour la séance évaluée et la séance silencieuse. Les navigateurs communautaire, récitation, accueil et événements ont réussi.
- Attribue un identifiant distinct à la séance silencieuse, conserve les assertions d'origine et ajoute le contrôle des trois séances, de la note nulle et de la répétition de véritables doublons. Aucun changement applicatif, aucun test supprimé, shell V212 conservé. CI V213 à confirmer.

### V214 — Récite toi-même : parcours de révision personnalisé
- V213 e31a893 : les trois workflows relancés sont verts (régression, récitation, accueil), les six autres V212 étaient verts.
- Liste locale des versets à revoir : regroupement des écarts confirmés, priorité aux points récurrents, puis nombre de points et date. Exercice préparé en un clic sur un verset de la sourate chargée ; aucun démarrage automatique du micro, refus pendant une séance, aucune requête réseau propre ni compte requis. Cinq langues, module externe sans modification de script inline/CSP. Cache V214 et inclusion Android par le motif racine *.mjs existant. Tests Node et navigateur ajoutés ; CI à confirmer. Les observations acoustiques, le déploiement communautaire et l'actif d'ouverture restent à finaliser. Aucun test retiré.

### V215 — Récite toi-même : suivi évolutif des versets à revoir
- V214 95fcccf : 8/8 workflows verts, Android compris.
- Une priorité sort de la liste après une mémorisation ciblée strictement ultérieure, complète, sans indice, sans événement d'écart et non interrompue ; un nouvel écart la réactive. L'historique des séances et la récurrence historique sont conservés. Une lecture, un examen ou une séance partielle ne suffisent pas. Pas de certification de tajwid ni de modification du moteur acoustique.
- Réutilisation de la déduplication des séances, information en cinq langues, un test Node et un test Chromium. Cache V215 ; CI à confirmer. Essais réels sur Samsung, visuel d'ouverture et déploiement communautaire encore à finaliser ; iOS/Web bêta différés. Aucun test supprimé.

### V216 — Récite toi-même : examen surprise sur les priorités
- V215 3ba1244 : 8/8 workflows verts, Android compris.
- Bouton examen surprise : tirage parmi les priorités visibles de la sourate chargée, coordonnées vérifiées, choix sans doublon. Prépare le mode examen autonome et le passage d'un verset, aucun micro automatique, aucune sélection forcée d'une autre sourate. Refus si séance active, y compris dictée classique. Les réponses restent masquées pendant l'examen selon le moteur existant. Cinq langues. Aucun changement de modèle, d'édition ou de CSP.
- Un test Node et un test Chromium (préparation, consentement, masquage, bilan partiel). Cache V216 ; CI à confirmer. Essais réels, communauté et visuel d'ouverture restent à finaliser ; iOS/Web bêta différés. Aucun test supprimé.

### V217 — Récite toi-même : bilan des examens autonomes
- V216 d7366f9 : 8/8 workflows verts, Android compris.
- Ajoute au panneau de révision un bilan distinct des examens autonomes : nombre de tentatives, évaluées, interrompues/non évaluées, complètes sans écart signalé, moyenne et dernier score. Exclut les entraînements et examens enseignant de cette moyenne ; déduplication et ordre chronologique. Données locales uniquement, cinq langues, aucun changement de modèle ni de CSP.
- Un test Node et un test Chromium. Cache V217 ; CI à confirmer. Essais réels sur Samsung, communauté et visuel d'ouverture restent à finaliser ; iOS/Web bêta différés. Aucun test supprimé.

### V218 — Récite toi-même : objectif quotidien
- V217 0c91c04 : 8/8 workflows verts, Android compris.
- Objectif réglable de 1 à 10 versets, 3 par défaut, préférence locale. Compte une fois chaque verset après mémorisation ciblée complète sans indice ni écart signalé, sur la date locale de fin ; exclut les autres modes et les interruptions. Barre de progression, message d'objectif atteint, actualisation après séance et changement de jour. Cinq langues. Pas de nouvelle collecte, de rappel automatique, ni de synchronisation.
- Un test Node et un test Chromium. Cache V218 ; CI à confirmer. Essais réels sur Samsung, communauté et visuel d'ouverture restent à finaliser ; iOS/Web bêta différés. Aucun test supprimé.

### V219 — Récite toi-même : progression sur sept jours
- V218 e7c9a77 : 8/8 workflows verts, Android compris.
- Calendrier glissant des sept derniers jours (aujourd'hui inclus), barres de progression par date locale, total des versets travaillés par jour, jours actifs et jours atteignant l'objectif actuel. Règle de comptage commune au jour et à la semaine, sans doublons intra-journée. Les mêmes versets peuvent compter à nouveau un autre jour ; pas de prétention à un total mémorisé à vie. Cinq langues, aucune collecte ou synchronisation supplémentaire.
- Un test Node (changement d'année, bornes, doublons et cohérence quotidienne) et un test Chromium (actualisation et changement d'objectif). Cache V219 ; CI à confirmer. Essais réels, communauté et visuel d'ouverture restent à finaliser ; iOS/Web bêta différés. Aucun test supprimé.

### V220 — préparation de la recette Android privée
- V219 0d09c4e : 8/8 workflows verts, Android compris ; archive signée deen-one-android-tested 16944169297 du run 49677181315 disponible. Étapes de signature persistante, intégrité, API 35 et 36 réussies. Référence de bêta actualisée, R01–R14 laissés à faire. Pas de nouveau binaire annoncé pour V220 avant sa propre compilation.
- Ajoute une vérification d'instrumentation de l'inclusion effective des modules de récitation dans l'APK, de l'entrée UI et du cache statique. Aucun changement de fonctionnalité ni de cache applicatif. La mise à jour physique et la reconnaissance acoustique restent à vérifier ; aucun test supprimé. Communauté non activée et image d'ouverture encore à déposer. iOS/Web bêta différés.

### V221 — verrouillage de l'intégration du visuel d'ouverture approuvé
- V220 9a5b153 : six workflows réussis au dernier contrôle ; Home en cours et Android en attente. Aucun résultat matériel acquis.
- Ajoute noor-opening.webp aux déclencheurs push/PR Home et Android, contrôle SHA-256 et inclusion octet pour octet dans l'APK ; test navigateur du fichier réel ou de l'écran de secours en son absence. Aucun test retiré, shell V219 conservé. Fichier optimisé approuvé disponible hors dépôt (159328 octets, 941×1672) ; le transfert binaire via le connecteur reste bloquant. Dépôt manuel à la racine de la branche nécessaire. Ne pas annoncer le nouveau visuel comme actif avant dépôt et compilation vérifiée.

### V222 — identité Noor Al-Imene et message Iqra
- Le propriétaire a déposé noor-opening.webp au commit 85c3a68, taille conforme 159328 octets. Régression complète verte au contrôle ; Home et Android encore en cours.
- Rétablit le verset arabe Al-Alaq 96:1, traduction et référence visibles avec l'illustration approuvée, sans modifier ses pixels ni le délai/Skip. Mise en page séparée sans chevauchement en portrait/paysage. Pas de voix automatique.
- Adaptation vectorielle du symbole or sur émeraude : icône web et Android, pictogramme de notification monochrome, accueil, compte, sept widgets et aperçu web Noor Royal. Identifiants, compte et sauvegardes inchangés ; aucune modification des scripts inline/CSP. Cache V222. Tests de cohérence et navigateur renforcés. iOS natif, fiches magasins, cadran Wear OS natif et validation visuelle matérielle restent à faire ; CI à confirmer.

### V223 — ouverture localisée et recette compacte
- V222 cb4a28a : 8/8 workflows verts, Android compris ; archive signée disponible (run 49683342374, artefact 16946914788). Actualise la référence de bêta privée.
- Message Iqra, traduction, référence, libellé du dialogue et bouton dans la langue sauvegardée, repli navigateur si préférence absente/invalide, direction RTL en arabe. Cinq scénarios navigateur portrait/paysage et test statique. Aucun changement de l'illustration, délai, voix, scripts inline ou CSP. Cache V223. CI à confirmer. Essais physiques, communauté et publication restent à finaliser ; iOS/Web bêta différés.

### V224 — message Iqra intégré au visuel d'ouverture
- Retour utilisateur sur Samsung : le verset apparaissait sous l'image. Le place dans sa zone verte libre, entre le nom et le motif inférieur, avec traduction et référence localisées. Aucune modification du WebP approuvé, pas de nouveau fichier binaire à transférer. Ratio conservé ; bouton Passer séparé ; paysage court avec texte à côté pour lisibilité ; repli original en cas d'erreur.
- V223 : cinq workflows réussis au premier contrôle ; Home en cours, Android en attente. Le test Intelligent recitation a échoué à l'installation Chromium (dépôt Microsoft APT HTTP 403) ; relance demandée. Aucun test désactivé. Assertions de géométrie mises à jour pour le nouveau comportement, test du repli ajouté. Cache V224, scripts inline/CSP inchangés. CI et recette sur téléphone à confirmer.

### V225 — harmonisation du démarrage après vidéo Samsung
- V224 36af8e8 : huit workflows push réussis ; APK testé disponible (run 49744478510, artefact 16973689559).
- Fenêtre Android, racine et WebView alignées sur le fond émeraude de l'ouverture, sans modification de Media3 ni des autorisations. Android 12+ conserve son écran système obligatoire. Préchargement prioritaire du WebP approuvé, script d'ouverture non différé, masquage transitoire du visuel de secours (600 ms maximum, restauration immédiate en cas d'erreur). Illustration agrandie sans recadrage, bouton Passer discret et accessible. Le verset et les cinq langues restent inchangés ; aucun script inline ni hash CSP modifié. Cache V225. Test de cohérence ajouté ; CI et test physique à confirmer. Icône Communauté et horloge restent à traiter séparément.

### V226 — accueil compact et navigation visuelle
- V225 c5e8664 : huit workflows push réussis, Android inclus (49749877774). Validation visuelle physique de l'ouverture encore requise.
- Cadran agrandi de 80 à 94–126 px, carte moins rembourrée, heure numérique et modes analogique/digital conservés. Le titre Horaires de prière distingue la section de la prochaine prière déjà affichée, cinq langues ; décompte masqué si indisponible. Icône Communauté remplacée par deux personnes dans la navigation et la carte univers, sans changer les routes. Script externe, CSP inline inchangée, cache V226. Tests Chromium ajoutés en français et arabe sur 360 px ; CI à confirmer. Aucun changement de Media3, Mushaf, Tilawa, microphone ou calcul des prières.

- Correctif V226 : les deux régressions 49752871823 et 49752871950 échouent sur la même assertion de branding figée à V225 (520/521 réussis chacune). Le contrôle exige désormais une version de cache au moins égale à 225 et la présence des deux assets d'ouverture ; contrôle supplémentaire du script home-polish dans le shell hors connexion. Aucun test retiré ni code applicatif changé. Home et Android encore en cours au diagnostic ; CI du correctif à confirmer.

- Validation V226 : Android 49752871896 vert, APK signé 16977828342 ; les quatre autres workflows de dda4ecd non concernés sont verts. Correctif 554cf80 : 3/3 workflows déclenchés verts (49753526519, 49753526524, 49753526491). Référence de recette privée actualisée, A15–A20 ajoutés pour le test visuel réel. Aucune fusion ni publication. Les résultats répartis sur deux commits ne constituent pas une CI intégrale sur un seul commit.

### V227 — ouverture immersive après vidéo Samsung du 16 décembre
- La vidéo V226 (2,81 s) ne montre plus de flash noir, mais un fond vert puis le verset seul avant l'image ; bandes haut/bas et barre de défilement visibles. Le propriétaire souhaite que le visuel occupe tout l'écran. Conservation du WebP approuvé et des cinq langues : extensions décoratives réfléchies aux bords portrait et fond dérivé flouté, aucun étirement du visuel principal, bouton Passer dans l'image, défilement bloqué pendant l'ouverture seulement.
- Android : immersion limitée au premier lancement par le lanceur, libération à la disparition du splash par message d'origine contrôlée, en cas d'erreur, sortie de l'activité ou délai maximum de 4,5 s ; insets usuels rétablis, aucun changement de permissions ni de lecture. L'écran système de lancement reste géré par Android. Tests ciblés ajoutés, cache V227, CI et rendu physique à confirmer.

- Validation V227 93739e3 : 8/8 workflows push réussis sur un même commit. Android 49764116215 et les cinq jobs associés verts ; archive signée deen-one-android-tested 16984021253 non expirée (6 919 390 octets). Home 49764116143 vert, notamment géométrie du portrait haut et message de restauration. BETA-ACCEPTANCE.md actualisé avec A21–A23. Le résultat visuel et les barres système sur Samsung restent à constater ; aucun test matériel présumé, aucune fusion ni publication.

### V228 — suppression du reflet décoratif après capture Samsung
- V227 : rendu matériel plein écran constaté sur capture, mais double arc en haut et double rosace en bas dus au miroir CSS ; le propriétaire rejette ce rendu. Retrait du miroir. Extension verticale des seuls 12 % supérieurs et 17 % inférieurs de l'illustration, dans leur orientation originale, sans répétition ; les 71 % centraux restent aux proportions originales. Le verset, le logo, le bouton et l'immersion Android sont conservés. Tests de couverture et d'absence de retournement, cache V228. CI et nouvelle recette physique nécessaires. Aucun changement de fichier image ni des autres rubriques.

- Validation V228 7a91d55 : 8/8 workflows push réussis sur le même commit. Android 49770939404 et ses cinq jobs verts ; archive signée 16986172674, non expirée (6 919 582 octets). Recette privée actualisée (A24). Rendu physique de V228 non vérifié, aucune fusion ni publication.

### V229 — conserver les ornements à leurs proportions originales
- Retour physique V228 : le haut et le bas paraissent étirés ; rendu refusé. Nouvelle composition basée sur les coordonnées du WebP approuvé 941 × 1672 : lignes 0–1140 conservées à l'échelle uniforme, lignes 1390–1672 (rosace) à l'échelle uniforme, seules les lignes 1140–1390 (fond vert sans ornement doré principal) s'adaptent à la hauteur. Le texte est centré dans cette zone, le bouton reste accessible, aucune duplication ni modification du WebP. Mode paysage et immersion native inchangés. Tests de proportions et continuité géométrique renforcés, cache V229. CI et esthétique sur appareil restent à confirmer.

### V230 — retour système Android à la demande du propriétaire
- Supprime visuellement le bouton Retour de la barre des rubriques uniquement lorsque le shell Android annonce son marqueur explicite DeenOneAndroid/1, après installation du gestionnaire deenNavigateBack. Titre centré et agrandi, dock inférieur conservé. Le bouton Web/iPhone reste disponible ; retour système ferme d'abord les menus/dialogues, puis l'historique interne ou Accueil, sans modifier la logique existante. Tests unitaires et Chromium français/arabe, navigateur Android ordinaire et retour du Coran vers Prières puis Accueil. Cache V230 ; aucun changement de l'ouverture V229, du moteur de récitation ni des données. CI et test du geste physique à confirmer.

- Validation V231 862bc9c : 8/8 workflows push réussis sur le même commit. Android 49777369706 et ses cinq jobs verts ; archive signée 16990000900 non expirée (6 920 073 octets). Home 49777369748 vert après résolution des trois échecs V230. Recette privée actualisée (A25–A26). Rendu physique V231 et navigation système restent à vérifier. Aucune fusion ni publication.

### V232 — Récite toi-même : suivi local et accessibilité
- Reprise des priorités fonctionnelles après V231 (8/8 workflows verts). Le panneau de révision conserve le focus clavier sur objectif quotidien, examen surprise ou verset après actualisation ; si la tâche disparaît, focus sur le titre du panneau. Pas de défilement imposé. L'observation de l'historique ne dépend plus de sa langue au moment du montage. Une suppression globale du stockage reçue d'un autre onglet actualise également le panneau. Test Chromium focus, changement FR/AR, réinitialisation de la préférence. Cache V232 ; aucune modification de l'ouverture, de l'accueil, du micro ou de la reconnaissance vocale. CI et recette réelle à confirmer.

### V233 — filtre de révision par sourate
- V232 : six workflows verts au contrôle, y compris régression complète après relance du job Chromium (403 APT externe) ; Home en cours et Android en attente. Aucun test retiré.
- Récite toi-même : filtre Toutes les sourates / Sourate sélectionnée dans les versets prioritaires, cinq langues, sans modification de l'historique ni des statistiques générales. Filtrage avant classement et limite, afin que les erreurs d'autres sourates ne masquent pas celles de la sourate chargée. Examen surprise tiré parmi jusqu'à 30 priorités de cette sourate, jamais démarré automatiquement. Test unitaire et navigateur. Cache V233. Aucun changement de l'ouverture, du microphone, Tilawa ou Media3. CI et recette réelle à confirmer.

### V234 — prochain verset de mémorisation
- V233 37c9117 : 8/8 workflows verts, Android compris (49781868483).
- Ajoute au suivi quotidien un bouton « Préparer le prochain verset » : sélection du premier verset de la sourate chargée non encore compté aujourd'hui, selon les règles de V218. Vérification des ressources et de l'historique au clic, passage borné à un seul verset, aucune activation automatique du micro. Message explicite si toute la sourate a été travaillée aujourd'hui. Cinq langues, tests Node et Chromium. Cache V234. Aucune modification du visuel d'ouverture, de l'accueil, de Tilawa ou de Media3. CI et recette physique à confirmer.

### V235 — progression quotidienne de la sourate et protection des exercices
- V234 e6233fb : huit workflows push verts, Android compris (49810457796).
- Compteur et barre par sourate chargée, distincts de l'objectif global : seuls les versets ciblés répondant aux règles de V218 aujourd'hui sont comptés, sans doublons. Le prochain verset utilise la même fonction de calcul. Rafraîchissement après chargement du texte, historique et changement de langue. Le bouton de prochain verset et l'examen surprise refusent de préparer un autre passage pendant l'écoute ou le chargement, avant toute sélection. Test Node et Chromium de progression et non-interférence avec un exercice actif. Cinq langues, cache V235 ; pas de changement du moteur micro, de Media3, de l'accueil ou de l'ouverture. CI et recette réelle à confirmer.

### V236 — point de référence visuel du 17 décembre 2026
- V235 (68a654c) a passé les huit workflows, dont Android 49815957538. Branche de test conservée pour la signature persistante.
- Référence examinée avant intervention : noor-opening.webp, dominant #052F1C, halo #194B29, or #F8D265, reflets ivoire, arche et rosace. Aucune retouche du logo ni de l’ouverture.
- Captures Chromium de départ des 25 routes, du menu, des raccourcis, des actualités et du quiz enfant, avec données de démonstration. Ajout du rendu des sept RemoteViews aux tests sur émulateur pour pouvoir comparer les widgets avant et après. La collecte de dons reste inactive.

### V237 — identité, accès directs, prière, calendrier et lecture
- Palette de l’ouverture, rosace vectorielle décorative, marque officielle inchangée, un seul titre visible par page, retour Web et iOS orienté selon la langue. Le geste Android reste prioritaire. Le menu filtrable garde les 25 destinations et les cinq liens internes.
- Horaires rapprochés de l’horloge, raccourcis vers la récitation, les invocations, le quiz enfants et les actualités. Soutien relié au statut existant sans collecte. Les commandes de raccourcis réutilisent les routes et les contrôles d’origine.
- Six horaires compacts, calendrier corrigé pour la date du jour, cadran Qibla, barre audio, accès au micro sans déclenchement et au suivi. Les nouveaux fichiers sont requis en cache hors ligne. Contrôle visuel Chromium FR clair et AR sombre. 527 tests Node réussis et empreintes CSP vérifiées. Recette des appareils et CI à suivre.

### V238 — famille, lecture quotidienne, widgets et accès aux réglages
- Raccourci Enfants et fenêtre Famille reliés au quiz, au livre illustré d’Adam, à l’alphabet et à la prière. La recherche d’invocations, le Dhikr, le Tasbih, les 99 noms, les hadiths Qudsi, les leçons, les actualités, le profil, le projet de communauté et le soutien suivent les deux thèmes. Index des réglages et retour en haut sur les pages longues, sans recouvrir les commandes.
- Corrige le premier affichage du calendrier dans la langue mémorisée et les titres Compte/Mosquées des cinq menus. Cinq nouveaux parcours Chromium réussis, avec navigation, recherche, calendrier, famille, absence de paiement et écran 320 px. 527 tests Node réussis. Aucun test retiré.
- Les sept captures Android 15 du rendu initial (V236, artefact 17063485511) ont permis de retrouver une ancienne attribution dans le widget de pensée. Nom public corrigé en cinq langues. Palette et rosaces des sept widgets, écran de personnalisation et boussole harmonisés. Préférences de taille, thème et opacité conservées. CI de la V238 et rendu physique à contrôler.

### V239 — finitions multilingues et contrôle des menus
- La matrice V238 couvre 33 états sur 25 routes, dans les deux thèmes et cinq langues, ainsi que le Web large. La revue a repéré des mentions de méthode laissées en français, des coupures de mots sur Android étroit et un marqueur de dépliage différent sur WebKit.
- Localise les six méthodes de calcul et leur provenance sans modifier les valeurs de calcul. Abréviations du calendrier arabe, barre allemande à 320 px, liens des rubriques à venir regroupés sous un volet, parcours clavier et champ de recherche dans le tiroir. Les neuf projets Famille restent consultables sous les quatre activités disponibles.
- Première passe WebKitGTK en largeur 393 px, distincte d’une validation iPhone. Les contrôles Node et CSP passent localement. Android et contrôles distants de cette version en attente. Aucun changement de canal de distribution ni de clé de signature.

### V240 — contrôle des petits écrans et de la langue
- Les sept validations Web de la V239 (6a6315c) ont réussi. L’APK et le bundle de contrôle ont compilé. La revue des 407 captures Chromium a révélé des mots coupés dans les choix GPS et manuel malgré l’absence de débordement horizontal. Les deux options ont désormais une zone tactile complète. Les captures d’ouverture sont identiques à la V235 sur cinq formats, dont un en paysage.
- Correction des libellés de routine, révisions, affichage de la récitation et mode livre. Le test ajouté passe de l’arabe à l’allemand, confirme le changement de langue et retrouve la même activité cochée à 320 px. Les données de progression et les moteurs de lecture restent inchangés.
- Les captures Android précédentes dépendaient des horaires disponibles au démarrage de l’émulateur. Le test des sept widgets utilise désormais une journée de démonstration isolée sans modifier les alarmes ni les données utilisateur.

#### V240 validée pour les essais — 17 décembre 2026
- Les cinq versions de V236 à V240 ont chacune passé les huit workflows. Dernier code applicatif [29585a2](https://github.com/demirerol35-max/Denn-one/commit/29585a2b2ac91d085351c5a19d54a62d0d64f1e8). Ce bilan modifie uniquement le journal.
- [Compilation Android 49939473271](https://github.com/demirerol35-max/Denn-one/actions/runs/49939473271), artefact signé `deen-one-android-tested` (17063974242), version 0.2.0-v3.769, code 1000769. SHA-256 de l’APK `b0a32113c993deec574c7644ff8b08ba5edfc105ad49fcb167a630fb4036cf3e`. Vérification indépendante des signatures v2 et v3 par apksigner. Certificat de test identique à la V235. Logo, ouverture et script identiques dans les deux APK. Fichiers de la refonte contrôlés dans l’archive signée.
- 527 tests Node, 158 tests Chromium de la suite Accueil, 81 tests unitaires Android et 7 tests sur chaque émulateur Android 15 et 16 réussis. Lint Android conserve 98 avertissements, aucune erreur. Aucun test désactivé.
- 407 captures après modification sous Chromium, 50 sous WebKitGTK et 7 widgets contrôlés par émulateur. Migration du cache V235 vers V240 puis ouverture hors connexion des 25 destinations et conservation de la routine en français clair et en arabe sombre. Les horaires des captures sont des exemples.
- Reste à vérifier sur appareil physique le lanceur, le microphone, la lecture écran verrouillé et la reprise Bluetooth sur Galaxy S25 Ultra, ainsi que Safari sur iPhone. La communauté reste au stade pilote et les dons inactifs. Aucune publication en production.

### V241 — Qibla et horaires de prière, 17 décembre 2026
- Accès direct à la Qibla depuis l’accueil, à côté de l’Adhan. La page des horaires met en évidence la prochaine prière en se fondant sur la date, le fuseau et les six heures affichées. Le lever du soleil est exclu des cinq prières. La méthode de calcul reste visible sans répéter la ville et le fuseau.
- Le cadran gradué fait tourner les points cardinaux avec la flèche. Affichage du lieu et de l’angle, repère fixe au nord en l’absence de mesure récente, disposition paysage et libellés des cinq langues. Le mode manuel respecte la ville sélectionnée et le bouton GPS reste facultatif. Les résultats GPS tardifs sont ignorés après fermeture. Aucune modification du logo, de l’ouverture, de Tilawa ou du lecteur.
- Comparaison de sept vues en clair et sombre dans les cinq langues. Vérification du changement de prière, de la rotation, du retour au nord après huit secondes, de l’absence de demande GPS en mode manuel et du changement de ville. 527 tests Node réussis. Ajout du test du raccourci et du retour dans la WebView Android avec capture de démonstration sur émulateur. CI et signature à contrôler.

### V242 — libellés de prière au premier affichage, 17 décembre 2026
- Une capture WebKit en arabe a montré les cinq noms en caractères latins lors du chargement. Le premier rendu et le compte à rebours utilisaient deux listes différentes. L’accueil, les horaires et le minuteur utilisent désormais le même dictionnaire dans les cinq langues. Les clés des horaires, les notifications et les réglages de calcul restent inchangés.
- Un nouveau test Chromium reproduit le problème sur la V241 avant la correction. Il observe les cinq noms dès leur insertion et lors du retour en ligne. Contrôle du rendu sur WebKitGTK en français et en arabe, avec des données de démonstration.
- Les 527 tests Node passent. La migration du cache V240 vers V242 garde les 25 rubriques accessibles hors connexion et la progression de la routine en français clair et en arabe sombre. Les cinq comparaisons d’ouverture sont identiques pixel pour pixel.

#### V242 validée pour les essais — 17 décembre 2026
- Les huit workflows GitHub ont réussi pour chacune des versions [V241](https://github.com/demirerol35-max/Denn-one/commit/4e5322cb5b25f4dc8416947a70b25c14c1f6653d) et [V242](https://github.com/demirerol35-max/Denn-one/commit/48af66a5f0527b41c7c9280af43d676ba027fe38). Ce bilan modifie uniquement le journal.
- [Compilation Android 49985731743](https://github.com/demirerol35-max/Denn-one/actions/runs/49985731743), artefact signé `deen-one-android-tested` (17085349852), version 0.2.0-v3.771, code 1000771. Empreinte SHA-256 de l’APK `61d35adfcd99e3d88cbb1ed0f8a9ab37f0d012b2da4eb10e0b04dbc459647a76`. Contrôle indépendant des signatures v2 et v3 par apksigner. Même certificat de test que la V240. Logo, ouverture et script identiques dans les deux APK.
- 527 tests Node, 166 tests Chromium de la suite Accueil, 81 tests unitaires Android et 8 tests sur chacun des émulateurs Android 15 et 16 réussis. Lint Android conserve les 98 avertissements de la V240 et aucune erreur. Aucun test désactivé.
- 312 captures archivées, dont 220 vues Chromium avant et après sur mobile, tablette et ordinateur, 10 ouvertures, 66 vues WebKitGTK et 16 captures Android de la Qibla et des sept widgets. Aucune largeur de page supérieure à celle de la fenêtre sur les scénarios contrôlés. Les horaires, lieux et relevés des capteurs sont simulés.
- Contrôles complémentaires en cinq langues. WebKitGTK respecte le refus du capteur et ignore une mesure invalide. Chromium garde la flèche et les points cardinaux alignés sur 14 600 mesures simulées, pour quatre orientations et deux formats d’événement. Les essais physiques sur Galaxy S25 Ultra et iPhone restent à faire, notamment la précision du cap, la veille, les permissions et la navigation. Aucune publication en production.

### V243 — accueil en paysage, 17 décembre 2026
- Sur une vue Android de 740 × 350 pixels CSS reproduisant le format signalé, le cadran de la V242 descendait sous la barre de navigation. En paysage court, le logo, la formule arabe et le profil tiennent sur une ligne. L’horloge et les cinq prières se placent côte à côte quand leur ordre personnalisé le permet. La disposition suit le sens de lecture et les raccourcis gardent une hauteur tactile de 44 pixels au minimum.
- Aucun changement des horaires, de la logique de calcul, des préférences, du logo ou de l’ouverture. Cache de l’interface actualisé. Le mode portrait conserve la disposition existante.
- 527 tests Node et cinq nouveaux tests de rotation Chromium réussis. Vérification du profil, du calendrier, des horaires, de la Qibla et de la conservation du volet Adhan. Un test Android supplémentaire contrôle le cadran et capture l’accueil en paysage dans la WebView sur émulateur.

#### V243 validée pour les essais — 17 décembre 2026
- [Code V243](https://github.com/demirerol35-max/Denn-one/commit/7a2f2e7a261f3c4dd5ccbe4c517e67fda9a67b96). Les huit workflows ont réussi. 527 tests Node, 171 tests Chromium de la suite Accueil, 81 tests unitaires Android et 9 tests sur chacun des émulateurs Android 15 et 16 réussis. Lint conserve les 98 avertissements de V242, sans erreur. Aucun test désactivé.
- [Compilation Android 49991100962](https://github.com/demirerol35-max/Denn-one/actions/runs/49991100962), artefact signé `deen-one-android-tested` (17088560216), version 0.2.0-v3.772, code 1000772. SHA-256 de l’APK `b51054897c6c986f773363ec807182e30d7609f683b7afd73ac7ff1beaa725b1`. Signatures v2 et v3 vérifiées indépendamment, même certificat de test que la V242. Logo et ouverture identiques dans les deux APK.
- Sur la reproduction à 1 384 × 654 pixels, la barre recouvrait environ 19 pixels CSS du cadran. Après correction, les commandes de prière se terminent environ 14 pixels CSS au-dessus de la barre. Vérification des dimensions dans 18 formats paysage par langue et rotation WebKitGTK dans les cinq langues. Positions et tailles des éléments inchangées en portrait dans les dix combinaisons de langues et de thèmes.
- 99 captures archivées dont les deux WebView Android en paysage. Mise à jour du cache V242 vers V243 validée avec la routine et 25 destinations hors connexion en français clair et arabe sombre. Horaires de démonstration sur les captures comparatives. Essai physique du Galaxy S25 Ultra et de l’iPhone encore nécessaire. Aucune publication en production.


### V244 — chantier Récite intelligente, branche isolée
- Base : bilan V243 dd9334b, code V243 7a2f2e7, huit workflows vérifiés verts. Logo, ouverture et design conservés.
- Corrige le retour d'une incertitude SDK de même horodatage après une autocorrection enregistrée. Les événements ultérieurs gardent leur comportement. Cache V244.
- Ajoute un évaluateur hors application (précision, rappel, F1, faux positifs, latence, Hafs/Warsh) et six tests Node synthétiques. Aucun changement de modèle, audio, données coraniques ou interface. Contrôle synthétique initial passé dans le connecteur; suite Node et CI à confirmer. Aucune mesure sur des voix réelles ni comparaison avec Tarteel effectuée. Ne pas fusionner avant validation et synchronisation avec les changements Work.


### V245 — cycle de vie microphone et modèle
- V244 db4265a : huit workflows push vérifiés réussis, dont récitation 50010089457 et Android 50010089166.
- Empêche une demande de permission ou un chargement après fermeture; protège les pistes tardives contre une exception isolée; limite les attentes de nettoyage des handles Tilawa arrivant après annulation; déduplique les interruptions. Six nouveaux tests de capture. Cache V245. Aucun changement de modèle, Mushaf, logo ou design.
- Validation Node et CI à confirmer sur V245; essais vocaux et physiques toujours nécessaires.


### V246 — suivi mot à mot, ordre des événements audio
- V245 7e580cd : 8/8 workflows push vérifiés verts, récitation 50014063847 et Android 50014063995 inclus.
- Audit du SDK Tilawa épinglé : événements position horodatés en millisecondes audio et états locked/lost/ambiguous/acquiring. Le suivi refuse les positions obsolètes, y compris après perte de suivi ou suspension plus récente; ne bloque ni répétitions ultérieures ni événements de même trame. Horodatages du checker indépendants; compatibilité des événements non horodatés conservée. Cinq nouveaux tests Node. Cache V246.
- Ne modifie pas le modèle acoustique, le texte du Coran, le logo ni le design. CI de V246 à confirmer, corpus vocal réel et validation Tajwid restent nécessaires. Branche isolée, pas de fusion ni APK distribué.


### V247 — intégrité des corrections et de la couverture
- V246 8b7f0c5 : huit workflows push vérifiés verts, récitation 50021166703 et Android 50021166994 inclus.
- Un mot ajouté est ancré à un mot du référentiel par le SDK, mais ne prouve pas que le mot attendu a été tenté. Il reste signalé et pénalisé selon la règle existante, sans couvrir artificiellement sa position. Les omissions, substitutions et passages sautés conservent leur comptage existant. Les horodatages checker explicitement invalides sont refusés; les événements anciens non horodatés gardent leur compatibilité.
- Quatre tests Node supplémentaires, cache V247. Aucun changement de modèle, micro, données coraniques ou design. CI à confirmer; pas de fusion, de distribution ni de mesure acoustique réelle.


### V248 — alertes incertaines et événements retardés
- V247 c7cbaae : huit workflows push vérifiés verts, récitation 50027263736 et Android 50027263689 inclus.
- Un retrait SDK inédit et horodaté est mémorisé uniquement en RAM (limite 2000 identifiants) pour empêcher une confirmation ancienne ou de même trame de créer une faute. Une alerte déjà retirée ne réapparaît pas sur confirmation de même trame. Les confirmations ultérieures restent possibles et les événements sans horodatage gardent leur comportement. Aucune faute ni autocorrection fictive n'est ajoutée à l'historique pour un retrait inédit.
- Quatre tests Node et un parcours Chromium supplémentaires, cache V248. Aucun changement de modèle, micro, données coraniques ou design. CI à confirmer; pas de fusion, de distribution ni de mesure acoustique réelle.


### V248.1 — correction du scénario Chromium
- V248 653cc68 : six workflows verts dont Android 50030968108; deux rouges (régression 50030968209 et récitation 50030968198), même assertion du test ajouté. Logs du job 154228302093 : 30 tests navigateur réussis, un échec car l'historique est null. Les tests Node passent. Le code applicatif n'enregistre intentionnellement aucune séance sans mot reconnu, faute active ni indice.
- Corrige le scénario en fournissant un mot effectivement reconnu avant de vérifier l'historique, et ajoute un scénario distinct vérifiant l'absence de nouvelle entrée quand tous les signalements sont retirés sans reconnaissance. Aucun test désactivé; aucun changement du code applicatif, du modèle ou du cache V248. Validation du nouveau commit requise avant toute fonctionnalité supplémentaire.


### V249 — entraînement aux versets similaires
- V248.1 9f1d301 : trois workflows déclenchés et réussis (régression, récitation et accueil); les cinq autres non déclenchés par le changement de tests seul.
- Ajoute au panneau de révision une recherche locale explicite des versets de la sourate chargée partageant au moins deux mots initiaux sans signes vocaliques et ayant des continuations distinctes. Maximum 12 paires, références seulement, préparation ciblée de chaque verset sans microphone automatique. Cinq langues; aucun changement au texte coranique, au moteur acoustique ou à l'ouverture. Ne prétend pas détecter les confusions vocales ni couvrir les ressemblances inter-sourates. Deux tests Node et un parcours Chromium, cache V249. CI à confirmer, aucune fusion.


### V250 — révision adaptative des versets similaires
- V249 a51e929 : huit workflows push vérifiés verts, récitation 50041660733 et Android 50041660591 inclus.
- Les paires contenant un verset encore prioritaire selon le plan de révision local remontent avant la limite de 12 paires, par récurrence; les paires ne sont jamais inventées à partir de l'historique. Libellé de priorité et bouton d'examen aléatoire sur chaque paire (un des deux versets, pas de démarrage micro). Cinq langues; un test Node supplémentaire et extension du parcours Chromium. Cache V250.
- Ne prouve pas une confusion acoustique, ni une amélioration du modèle. Pas de modification du logo, du texte coranique ou du moteur, ni fusion. CI V250 à confirmer.


### V251 — coach pédagogique local
- V250 f340fdd : huit workflows push vérifiés verts, récitation 50046041638 et Android 50046041608 inclus.
- Ajoute un coach au plan de révision : sur la sourate chargée, priorité non résolue issue des séances évaluées non interrompues, avec classe de signalement confirmée la plus fréquente (une occurrence par séance et par classe). Vérifie les coordonnées et le total des mots. Conseils distincts pour substitution, omission, ajout, saut. Prépare un verset à la demande sans micro automatique, revalide le conseil avant action. Une séance ciblée ultérieure sans écart peut retirer la priorité. Cinq langues; deux tests Node et un parcours Chromium; cache V251.
- Coach déterministe hors ligne, pas de modèle génératif ni d'évaluation du Tajwid. Aucun changement de modèle acoustique, texte coranique ou logo; pas de fusion. CI V251 à confirmer.


### V252 — répétition espacée locale
- V251 289c784 : huit workflows push vérifiés verts, récitation 50050437138 et Android 50050437885 inclus.
- Calendrier reconstruit à partir des 200 séances locales conservées, par verset ciblé de la sourate chargée. Réussites sans indice ni signalement : 1, 3, 7, 14, 30 jours; répétition anticipée ne reporte pas l'échéance. Faute confirmée ou indice remet à réviser aujourd'hui; séance partielle sans difficulté confirmée, incertitude et autocorrection neutres. Dates calendaires locales, séances futures/interrompues exclues, dédoublonnage par identifiant. Liste de cinq versets dus et prochaine échéance, préparation explicite sans micro. Cinq langues; deux tests Node et un parcours Chromium; cache V252.
- Heuristique pédagogique, non certification; historique limité à 200 séances, pas encore de calendrier persistant séparé ni notifications. Aucun changement de modèle acoustique, texte coranique, logo ou design global. Pas de fusion. CI V252 à confirmer.


### V253 — parcours Hafiz, première étape
- V252 2405cfd : huit workflows push vérifiés verts avant reprise.
- Parcours local sur la sourate chargée : exercices individuels sans indice ni signalement, examens par blocs de cinq versets maximum, puis examen complet (une seule épreuve si la sourate tient dans un bloc). Les difficultés confirmées ou indices réouvrent les étapes concernées ; séances interrompues, futures ou non évaluées exclues.
- Indicateur fondé sur les 200 séances conservées, pas un registre permanent du Coran entier ni une certification de mémorisation/Tajwid. Aucun changement de modèle acoustique ou de texte coranique. Préparation explicite sans activation micro. Cinq langues. Test Node et scénario Chromium ajoutés, cache V253. CI à confirmer. Prochaine étape : suivi durable inter-sourates, épreuves à départ aléatoire et révisions à long terme. Pas de fusion.


### V254 — acquis Hafiz durables
- V253 85d4990 : huit workflows push vérifiés verts, récitation 50063726767 et Android 50063725847 inclus.
- Point de contrôle par sourate dans le même enregistrement local que l'historique, indépendamment de la limite des 200 séances. État compact : nombres de mots du référentiel, versets acquis, blocs réussis, examen complet et dernier événement traité. Écriture atomique avec les séances, pas d'audio, pas de serveur. Une difficulté ultérieure invalide les étapes concernées. Les événements antérieurs au dernier point de contrôle ne sont pas rejoués.
- Migration des séances encore disponibles à la première sauvegarde évaluée de chaque sourate; séances déjà effacées non récupérables, une sourate non encore migrée peut perdre ses anciennes séances si elles sortent de l'historique. Référentiel différent : reconstruction prudente à partir de l'historique compatible. Sauvegarde privée existante conserve le point de contrôle et valide ses champs. Pas de synchronisation cloud automatique ni de certification.
- Cinq langues; deux tests Node pour éviction, restauration, validation et invalidation; cache V254. CI à confirmer. Prochaine étape : tableau de bord des 114 sourates et migration proactive des séances anciennes compatibles. Aucun changement de modèle acoustique ni de texte coranique.


### V255 — tableau de bord Hafiz des 114 sourates
- V254 4fac63b : huit workflows push vérifiés verts, récitation 50071326286 et Android 50071326143 inclus.
- Vue globale locale : 114 sourates, 6236 versets selon les métadonnées Tanzil déjà présentes dans data/quran-divisions.json. Compteurs d'entraînement et parcours, filtres, accès au sélecteur existant sans activation du microphone. Cinq langues.
- Migration proactive lors du rendu du panneau : anciennes séances encore disponibles et référentiel complet chargé ou en cache local, contrôle des nombres de mots et de versets; pas de requête réseau ni remplacement passif d'un point de contrôle incompatible. Les historiques sans référence restent à vérifier, les séances effacées ne sont pas récupérables. Indicateurs non certificatifs; pas de changement du moteur acoustique.
- Deux tests Node et un parcours Chromium ajoutés, cache V255. CI à confirmer; aucune fusion. Suite : révisions espacées durables et examens à départ aléatoire.

- Ajustement V255 avant validation : ouverture du tableau de bord par bouton accessible (aria-expanded), sans ajouter un second summary au panneau de révision existant ; conserve les sélecteurs des anciens tests.


### V256 — révisions espacées durables
- V255 aa83ffb : quatre workflows du correctif vérifiés verts, récitation 50083048039, régression 50083047936, accueil 50083047917 et Android 50083047820. Android API 35 initialement en échec sur délai WebView; relance réussie API 35 et 36. APK signé non distribué.
- Le calendrier par verset (1, 3, 7, 14, 30 jours) est désormais conservé dans le même enregistrement local que l'historique et inclus dans la sauvegarde privée validée. Points de contrôle compacts par sourate, avec référence des nombres de mots et dernier événement traité. Réussites anticipées sans report; difficultés confirmées remettent à réviser; incertitudes neutres. Migration compatible à partir des séances encore présentes et des références Hafiz.
- Compteur global des versets dus et des sourates concernées; préparation ciblée existante dans la sourate chargée. Pas de notification système, pas de synchronisation cloud automatique, pas de récupération des séances effacées avant migration. Cinq langues; deux tests Node ajoutés, cache V256. CI à confirmer. Pas de changement du moteur acoustique ni du texte coranique.


### V257 — examen adaptatif de mémorisation
- V256 cc0a08f : les huit workflows push vérifiés verts avant reprise (récitation 50089500077, Android 50089499798).
- Tirage pondéré dans la sourate chargée à partir des priorités validées, révisions dues et acquis Hafiz compatibles. Passage contigu de 1 à 3 versets, sans dépasser le référentiel; aléatoire si aucune preuve locale; évite de répéter immédiatement un départ réussi si une alternative existe. L'examen utilise le moteur masqué existant et demande un démarrage manuel. Le départ est sélectionné à la préparation et visible dans les réglages, pas un examen secret ou une certification.
- Cinq langues; deux tests Node et un scénario Chromium, cache V257. CI à confirmer. Aucune modification du modèle acoustique, du texte coranique ou des contrôles Android. Pas de fusion. Suite : épreuves de continuation avec amorce et tableau de résultats ciblés.


### V258 — examen adaptatif de continuation
- V257 b55fb96 : sept workflows push verts à la vérification initiale; compilation Android et API 35 réussies, API 36 encore en cours à ce moment.
- Nouvelle action de continuation : tirage adaptatif parmi les versets 2 à N, amorce sur le verset précédent, cible de 1 à 3 versets. Réutilise le moteur d'examen existant, exclut l'amorce du comptage et de la note, masque la cible au démarrage manuel. Aucune modification du modèle acoustique. La réussite avec amorce ne valide pas un examen Hafiz sans indice.
- Cinq langues; deux tests Node et un scénario Chromium, cache V258. CI à confirmer. Pas de fusion. Suite : résultats détaillés des examens de continuation et suivi des transitions difficiles.


### V259 — bilan des continuations et enchaînements
- V257 b55fb96 et V258 6388128 : huit workflows push verts chacun, Android inclus (50095668921 et 50099553862).
- Bilan de la sourate chargée : tentatives de continuation, évaluations, réussites sans écart, moyenne et dernier résultat. Priorités de transition uniquement sur les deux premiers mots du verset cible avec écart confirmé (hors ajout de mot), une occurrence par tentative. Un examen propre avec même amorce retire la priorité. Aucune inférence depuis silence, interruption, hésitation, erreurs plus loin ou signaux incertains; indicateurs pédagogiques, pas de mesure acoustique ni de tajwid.
- Préparation d'un nouvel examen ciblé avec amorce, sans microphone automatique; priorités pondérées dans les examens adaptatifs de continuation. Fondé sur les 200 séances conservées (pas encore de points de contrôle de transitions durables). Cinq langues; un test Node et un scénario Chromium. Cache V259, CI à confirmer. Pas de fusion.


### V260 — mémoire durable des enchaînements
- V259 3cafc2c : huit workflows push verts vérifiés avant reprise, récitation 50103921197 et Android 50103921192 inclus.
- Point de contrôle compact par sourate : référence des nombres de mots, transitions encore prioritaires, fréquence, dernière difficulté et watermark chronologique. Les priorités survivent à l'éviction des 200 séances; une réussite conserve un watermark même sans priorité, évitant de rejouer des erreurs anciennes. Écriture locale dans l'historique existant et sauvegarde privée validée. Migration des séances compatibles encore conservées via références Hafiz. Les compteurs et moyennes demeurent limités à l'historique récent.
- Les examens adaptatifs et exercices ciblés utilisent les priorités durables. Pas d'audio sauvegardé, de mesure des hésitations ni de diagnostic acoustique. Cinq langues; deux tests Node, cache V260. CI à confirmer, pas de fusion.


### V261 — programme quotidien personnalisé
- V260 81c7907 : huit workflows push verts vérifiés avant reprise, récitation 50108517954 et Android 50108518003 inclus.
- Programme de la sourate chargée, maximum quatre exercices : jusqu'à deux révisions dues, un enchaînement difficile, une correction ciblée selon disponibilité, puis nouveaux versets dans la limite de l'objectif restant et un court examen autonome si des acquis sont disponibles. Déduplication des départs, priorité aux références chargées, pas de deuxième examen autonome propre proposé le même jour. Les tâches sont recalculées depuis les séances et points de contrôle, pas un calendrier figé ou une certification.
- Préparation explicite avec contrôles existants, sans activation automatique du microphone; cinq langues, deux tests Node et un scénario Chromium, cache V261. CI à confirmer. Pas de fusion. Pas encore de programme inter-sourates ni de notification quotidienne.


### V262 — programme quotidien inter-sourates
- V261 b2cfb49 : huit workflows push verts vérifiés avant reprise, récitation 50116706727 et Android 50116706794 inclus.
- Vue globale distincte du programme local, couvrant les 114 sourates selon les références de mots disponibles et les points de contrôle compatibles. Quatre tâches au maximum : deux révisions les plus anciennes parmi les propositions locales, un enchaînement prioritaire, une correction si disponible, nouveaux versets dans l'objectif restant et un examen autonome si applicable. Déduplication par sourate/verset; une seule cible quotidienne globale. Références incompatibles ignorées sauf référence chargée, historique sans référence à rouvrir. Aucun comptage supposé pour une sourate non chargée.
- Navigation explicite vers une autre sourate, puis préparation manuelle après chargement du texte, sans activation automatique du micro. Cinq langues; deux tests Node et un scénario Chromium, cache V262. CI à confirmer. Pas de fusion. Pas encore de rappel système ni de préparation automatique inter-sourates.


### V263 — rappel de mémorisation dans l'application
- V262 8cbb35c : huit workflows push verts vérifiés avant reprise, récitation 50120663456 et Android 50120663315 inclus.
- Rappel facultatif et désactivé par défaut; heure locale configurable, affichage dans la rubrique ouverte après l'heure choisie si le programme comporte une priorité ou un objectif de mémorisation non atteint avec tâche disponible. Masquage jusqu'au lendemain; accès au programme sans microphone. Actualisation à la reprise de visibilité, après sauvegarde de séance et toutes les 30 secondes lorsque l'application est visible.
- Préférences locales spécifiques à l'appareil (deen-recitation-reminder-v1), pas de sauvegarde exportée de cette préférence, pas de permission système, serveur ni notification en arrière-plan. Les alarmes natives de prière ne sont pas modifiées. Cinq langues; un test Node et un scénario Chromium, cache V263. CI à confirmer. Pas de fusion. Suite : notification native Android facultative avec annulation et contrôle des permissions.


### V264 — notification Android de mémorisation
- V263 6260818 : huit workflows push verts vérifiés avant reprise, récitation 50126240207 et Android 50126240213 inclus.
- Canal Android indépendant, activation explicite et heure locale, rappel générique privé même hors WebView, sans exact alarm ni lecture du progrès. Permission système au clic de sauvegarde si nécessaire, état retourné par pont limité à l'origine et au chemin de confiance. Annulation à la désactivation, recalcul au redémarrage, changement d'heure/fuseau ou retour à l'application; déduplication quotidienne, rejet des livraisons anciennes. Notification ouvrant la rubrique récitation sans microphone.
- Le rappel natif est distinct du rappel visuel intelligent; ne connaît pas les tâches dues et peut être retardé ou bloqué par Android. Pas de service permanent, pas de serveur, pas de changement des alarmes de prière. Cinq langues; deux tests JVM et un scénario Chromium simulant le pont. Cache V264; CI à confirmer et test appareil réel nécessaire. Pas de fusion.


### V265 — diagnostic des reprises du suivi vocal
- V264 9aeea7e : huit workflows push verts vérifiés avant reprise, récitation 50131930237 et Android 50131930423 inclus.
- À partir des événements horodatés du moteur existant, un épisode explicite lost/ambiguous/acquiring/hold après un verrouillage valide, puis un nouveau mot verrouillé valide, compte comme reprise si au moins 1,5 s. Événements périmés et coordonnées invalides exclus; absence de signal, fin non reprise et événements non horodatés ne sont pas des pauses mesurées. Agrégats uniquement : nombre de reprises et durée maximale. Pas de modification du score, du texte, du modèle acoustique ni de mesure des hésitations humaines.
- Bilan de la sourate chargée, sessions récentes avec et sans mesure, dernière séance; pas de diagnostic pour les examens enseignant ou interrompus. Sauvegarde privée validée, aucun audio ni trace de temps par mot ajouté. Cinq langues; deux tests Node et un scénario Chromium, cache V265. CI à confirmer. Pas de fusion. Suite : recommandations de reprise après perte de suivi et essais acoustiques sur appareil réel.


### V266 — assistance à la reprise de suivi
- V265 91415a1 : huit workflows push verts vérifiés avant reprise, récitation 50136308900 et Android 50136308752 inclus.
- Après au moins 1,5 s entre événements explicites d'incertitude horodatés suivant un verrouillage valide, message de reprise. En entraînement, bouton de navigation vers le dernier verset reconnu, sans modifier le passage, révéler de mot ou redémarrer le micro. En examen autonome/enseignant, message neutre sans position ni bouton. Disparition après verrouillage valide ou arrêt.
- Pas de mesure de silence, pas d'ajout de pénalité ou de données sauvegardées. Moteur acoustique inchangé. Cinq langues; un test Node et deux scénarios Chromium, hash CSP actualisé sans affaiblissement. Cache V266; CI à confirmer. Pas de fusion. Suite : vérification acoustique et mesures de qualité sur corpus de référence.


### V267 — banc d'essai comparatif à corpus identique
- V266 49da92a : huit workflows push verts vérifiés avant reprise, récitation 50150554671 et Android 50150554903 inclus.
- Evaluateur développeur à corpus commun : chaque moteur doit fournir exactement une sortie par enregistrement, coordonnées et horodatages validés, durée d'exposition identique. Précision, rappel, F1, latence, fausses alertes par heure, proportion de séances avec fausse alerte, mesures sur récitations sans erreur annotée, ventilation Hafs/Warsh et conditions. Aucun classement automatique ni estimation acoustique inventée.
- Commande locale npm, exemple synthétique et trois tests Node. Pas de modification de l'application, du modèle, du cache PWA ou des données utilisateur. Pas d'audio ni annotations personnelles ajoutés au dépôt. Corpus réel consenti et mesures physiques toujours manquants; CI à confirmer. Pas de fusion. Suite : protocole de recette et capture d'événements anonymisés sur appareil avec accord explicite.


### V268 — diagnostic bêta volontaire
- V267 9645879 : trois workflows déclenchés verts vérifiés avant reprise (récitation 50161880429, régression 50161880508, accueil 50161880448). Aucun changement Android dans V267.
- Dans la rubrique, rapport de la dernière séance personnelle enregistrée de la sourate chargée, excluant enseignant. Motif et environnement à choix fixes, aperçu explicite avant copie, effacement local. Liste bornée à 100 positions d'écarts, agrégats, passage, durée arrondie, version et suivi; sans identifiant de séance, heure/date absolue, texte récité, voix, compte, appareil ou clé. Pas de nouveau stockage, télémétrie, envoi ni microphone automatique. Le presse-papiers peut être accessible à d'autres apps; l'utilisateur décide du partage.
- Ce rapport est déclaratif et ne remplace ni les annotations humaines ni un flux d'événements horodaté du banc V267. Les séances sans preuve non sauvegardées ne sont pas disponibles ici. Cinq langues; un test Node et un scénario Chromium, cache V268. CI à confirmer. Pas de fusion. Suite : protocole de recette réelle et collecte volontaire structurée des événements, distincte du bilan.

- Correctif V268a : deux workflows navigateur V268 en échec sur le même scénario (47 autres scénarios réussis dans le workflow récitation). Le textarea portait bien hidden mais la cascade CSS le laissait visible. Masquage explicite local de l'aperçu et des boutons de copie/effacement, avec restauration de leur affichage après génération volontaire; assertions de visibilité renforcées. Aucun test supprimé. Cache V268a, CI à confirmer.

- Correctif de stabilisation V269 : le suffixe alphabétique du cache V268a ne respectait pas le contrat numérique du test d'ouverture (branding.test.mjs). Cache V269 numérique strict, conservation du correctif CSS et de tous les tests. Les boutons bêta disposent d'identifiants explicites pour vérifier leur masquage indépendamment de leur nom accessible lorsqu'ils sont cachés. Aucun changement de fonctionnalité ni désactivation de test. Validation navigateur encore nécessaire.


### V270 — trace temporaire volontaire du suivi
- V269 8ff6bf1 : huit workflows push verts vérifiés avant reprise. Correctifs V268 confirmés.
- Armement explicite pour une seule tentative de lecture ou mémorisation, hors examen. Trace en mémoire uniquement des changements de position acceptés, incertitudes/holds horodatés et transitions de signalement acceptées. Maximum 500 entrées et dix minutes d'horloge audio; dédoublonnage consécutif, compteurs de données omises/non horodatées. Pas d'identifiant d'événement, voix, texte, date absolue, compte, ni envoi automatique. Aperçu puis copie manuelle; effacement sur abandon, interruption, nouvelle tentative, masquage de l'application ou départ de rubrique. Pas de modification du score, historique, modèle ou texte. Ce flux de callbacks filtrés n'est pas une liste d'alertes affichées utilisable telle quelle dans le banc d'essai.
- Cinq langues; un test Node et un scénario Chromium, cache numérique V270. CI à confirmer. Pas de fusion. Suite : protocole de recette réelle et coach pédagogique.


### V271 — Noor AI, coach local explicable
- V270 6e0be1c : huit workflows push verts vérifiés avant reprise. Nouveau bloc dans le coach existant; recommandation expliquée à partir de la sourate chargée, priorité révisions dues, transitions, corrections puis apprentissage/examen. Comparaison uniquement de séances personnelles évaluées et non interrompues, même passage, mode et amorce, sans chevauchement temporel. Pas d'affirmation de maîtrise/tajwid, pas de génération de texte coranique, pas de réseau ni stockage supplémentaire. Le bouton prépare l'exercice après revalidation, sans démarrage micro. Ce moteur adaptatif n'est pas encore un assistant conversationnel génératif.
- Cinq langues; deux tests Node et un scénario Chromium, cache V271. CI à confirmer. Pas de fusion. Suite : explications pédagogiques et validation acoustique réelle.


### V272 — autoévaluation pédagogique Noor AI
- V271 5635719 : sept workflows push verts vérifiés avant reprise ; compilation Android et API 35 réussies, API 36 encore en cours à ce contrôle. Autoévaluation facultative sur la dernière séance personnelle évaluée de mémorisation d'un seul verset, trois niveaux et effacement. Le ressenti difficile/moyen peut proposer une reprise, après révisions dues, transitions et signalements confirmés. Une séance ciblée ultérieure remplace la pertinence du ressenti précédent pour ce verset. Aucun changement de note, d'acquis Hafiz, de calendrier ou de résultat enseignant. Mise à jour locale du résultat existant sans rejouer la séance, champ validé dans sauvegarde privée. Cinq langues; un test Node et un scénario Chromium, cache V272. CI à confirmer. Pas de fusion. Suite : Khatm intelligent et recette acoustique.


### V273 — Khatm intelligent à date personnalisée
- V271 5635719 : huit workflows push verts. V272 4e48179 : sept verts, Android encore en file lors du premier contrôle. Le lecteur disposait déjà du suivi manuel des pages Hafs et de l'archivage des Khatm. Ajout d'une date personnalisée jusqu'à 365 jours à venir, durée inclusive de 1 à 366 jours, conservation des pages confirmées lors d'un changement d'objectif. Calcul de rythme restant et plages des premières pages non confirmées, même en cas de trous dans la lecture, sans déclaration automatique. Date passée signalée, lecture complète distinguée. Utilise le stockage existant; pas de nouveau compte, pas de suivi Warsh par pages Hafs. Cinq langues; deux tests Node et un scénario Chromium, cache V273. CI à confirmer. Pas de fusion. Suite : navigation ciblée vers les pages à lire et validation sur appareil.


### V274 — ouverture ciblée du Mushaf depuis le Khatm
- V273 : régression complète, Mushaf navigateur, éditions et dépendances verts au contrôle préalable; autres workflows encore en cours. Bouton proposant la première page non confirmée du programme courant, recalcul au clic. Ouverture Hafs via le chargeur vérifié existant, page cible explicite, sans écriture de progression de lecture. Ne réutilise pas la pagination Warsh et ne contourne ni manifeste ni vérification SHA-256. En cas d'échec, message traduit. Cinq langues; scénario Chromium de passage Warsh vers Hafs page 300, aucune confirmation implicite. Hash CSP du script actualisé après vérification de l'ancien hash, cache V274. CI à confirmer. Pas de fusion.

### V275 — test du passage Warsh vers Hafs
- V274, workflow Mushaf 50190152127 en échec. La configuration du navigateur choisit en-US. Le scénario vérifie maintenant le libellé anglais puis les quatre autres langues, en conservant la date choisie. Contrôles maintenus sur l’image vérifiée, la page 300 et les 299 confirmations.
- Validation locale du 18 décembre 2026 avec 591 tests Node réussis et le scénario Chromium Khatm réussi. Compilation Android V274 réussie, émulateurs et accueil en cours lors du contrôle.

### V276 — tableau de bord de progression spirituelle
- V275 eb154bb, contrôle Mushaf 50190914422 et régression 50190914459 réussis. L’accueil donne accès à Ma routine sans y exposer les détails. Vue hebdomadaire et sélection d’un jour, carnet de prières, lecture confirmée et versets réussis en mémorisation. Compteurs distincts pour le Khatm, les acquis Hafiz et les révisions dues. Accès direct aux trois rubriques, sans micro ni inscription.
- Calcul à l’ouverture depuis les données existantes, selon les dates locales. Aucun score de foi, aucun nouveau suivi, les séances disponibles restent limitées aux 200 dernières. Cinq langues, RTL et thèmes conservés. Le cache V276 exige les modules de progression et de capture pour activer une nouvelle version.
- Validation locale du 18 décembre avec 593 tests Node réussis et deux scénarios Chromium réussis (320 px, liens, langues et rechargement hors connexion). Validation Android à suivre sur GitHub.

### V277 — entrée audio et suivi de récitation
- V276, contrôle Mushaf 50191429699, éditions et dépendances réussis au dernier point. V274, accueil réussi. Les essais Android sur émulateur restent à confirmer.
- Le retour de niveau du moteur déjà actif avertit si le signal reste très faible ou très fort. Seuils indicatifs de −55 et −3 dB sur 100 et 12 relevés consécutifs du moteur. Aucun échantillon ou niveau enregistré. Une piste muette ou un contexte audio interrompu pendant 2,5 s déclenche l’arrêt de la tentative. Aucune reprise micro automatique.
- Un verrouillage avec plusieurs candidats, une confiance explicite nulle ou invalide ne révèle plus de mot et ne donne aucun crédit. Les événements anciens sans confiance restent acceptés. En examen, la position reconnue reste interne jusqu’au bilan.
- Cache V277, dictionnaire complet et 54 empreintes CSP synchronisées. 596 tests Node et quatre scénarios Chromium ciblés réussis. Événements et entrées simulés, sans mesure de précision acoustique. Retester les seuils avec micro physique et interruptions iOS et Android.

### V278 — Noor AI guidé, ghounna et révisions Hafiz
- V274, compilation et émulateurs réussis. Les quatre workflows déclenchés par V275 ont réussi, dont le scénario Mushaf initialement en échec. V276 et V277 ont compilé sur Android, émulateurs en cours.
- Accès Noor AI depuis la récitation. Quatre questions guidées en cinq langues, dont une méthode adaptée à la priorité du moment, sans conversation sauvegardée. Ghounna du nūn et du mīm avec chadda, articulation et liens vers le lecteur interne pour 114:1 et 78:1. Sources contrôlées et étude des moteurs locaux dans docs/NOOR-COACH-LOCAL.md. Pas de modèle génératif ou d’évaluation automatique du tajwid.
- Échéancier Hafiz sur sept jours civils. Regroupement du retard sur aujourd’hui et préparation du premier verset dû après nouveau contrôle. Calculs détaillés du panneau différés jusqu’à son ouverture. Cache V278.
- 597 tests Node réussis. Une collision de rôles accessibles découverte dans le parcours de révision a été corrigée en conservant une région de réponse annoncée. Six scénarios Chromium ciblés réussis après correction. Essais complets et WebKit mobile en cours.

### V279 — Khatm quotidien, WebKit et bêta privée
- V278 5b915e1, 55 scénarios Chromium de récitation réussis localement. Six workflows verts au premier bilan. Les scénarios Android et accueil étaient encore en cours.
- Le Khatm conserve la quantité à lire fixée avant la première confirmation du jour. Le rythme moyen reste actualisé et le bouton de suggestion disparaît lorsque la cible du jour est atteinte. Doublons ignorés, gestion des erreurs d’écriture et de l’historique illisible. Actualisation à minuit et au changement d’onglet. Détail du stockage local dans docs/PRIVACY-DATA-AUDIT.md.
- Contexte audio préparé au geste de démarrage avant le chargement asynchrone, permission micro seulement après préparation. Version affichée et rapports volontaires synchronisés avec le cache numérique V279. Le test vérifie l’accord entre les deux rapports et la version de l’application.
- WebKit mobile en HTTPS local et configuration Playwright supplémentaire, sans changement des suites existantes. Validation locale sur 600 tests Node, 78 scripts intégrés, 54 empreintes CSP, 9 scénarios de récitation et 7 de lecture ciblés sous Chromium. 15 scénarios WebKit réussis avant ajout du cas de stockage indisponible. Recette et limites de signature dans docs/BETA-ACCEPTANCE.md. Aucune diffusion.

### V280 — concordance réelle du texte et du moteur vocal
- V276, huit workflows réussis. Les compilations Android V277 à V279 ont réussi, les derniers émulateurs restent en cours. Les 16 scénarios WebKit de V279 ont réussi localement.
- Comparaison de l’édition ar.alafasy de l’API utilisée en pratique à la référence Tilawa ref-v2. La basmala préfixée dans 112 sourates et les signes de pause indépendants restent affichés sans créer de fausses positions. Al-Fatiha conserve son premier verset. Trois découpages particuliers sont pris en compte en 2:181, 8:6 et 13:37. Les 6 236 versets reconstruits conservent leur texte après retrait des espaces de bord, avec 77 433 positions et aucun écart de décompte par verset. Ce contrôle ne valide pas les variantes orthographiques. Le cache Hafiz utilise le même découpage. Indexation des mots par verset et masquage en une passe.
- Hors connexion, sur un enregistrement de référence d’Al-Ikhlas, la première position stabilisée arrivait au mot 4 malgré l’alignement exact des mots 1 à 4. Prise en compte du segment initial déclaré par le SDK uniquement à la première acquisition sur le premier verset demandé, référence et schéma connus, candidat unique, confiance 1 et coûts nuls. Aucun remplissage des sauts ultérieurs. Indices et erreurs restent pénalisés. Examen toujours masqué.
- Même entrée PCM, 12/15 avant correction de l’acquisition et 15/15 après. Silence sans note. Départs tronqués et verset initial retiré sans crédit au début. Le retrait du deuxième verset déclenche une omission au premier mot de celui-ci. Essais de laboratoire sur une seule voix, sans passage par un micro de téléphone. 603 tests Node, 78 scripts, 54 empreintes et trois scénarios Chromium ciblés réussis. Aucune modification du moteur tiers ni diffusion de voix ou de poids.


### V280 — validation complémentaire
- V280 cb69abf : huit workflows push réussis, Android 50194556482 réussi après relance de l'installation de l'émulateur. Commit 60da446 : trois workflows déclenchés réussis (récitation 50260219562, régression 50260219589, accueil 50260219497). Les nouveaux tests couvrent la propagation de l'acquisition initiale vers les révisions Hafiz et Noor AI, les indices, les interruptions et les sauts ultérieurs.
- Aucun test physique ni mesure multi-voix supplémentaire. Aucune fusion ni diffusion. Suite : recette acoustique consentie sur appareils réels et amélioration du coach local.
