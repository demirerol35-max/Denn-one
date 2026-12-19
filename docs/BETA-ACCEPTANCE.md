# Noor Al-Imene — recette de la bêta privée 1.0

## Préparation privée V279 du 18 décembre 2026

Branche `review/recitation-intelligence-v261`. La compilation et les tests Android s’exécutent sur cette branche. La signature de test persistante reste réservée à `review/duas-audio-v86`. Ne pas distribuer l’artefact interne `noor-android-ci-only` et ne pas désinstaller une version existante pour le tester. Le dossier V231 ci-dessous est historique. L’adresse de support reste à vérifier.

### Contrôles reproductibles

Après `npm ci`, lancer `npm test`, `node scripts/check-prayer-week.mjs`, `node scripts/csp-apply-hashes.mjs --check` et les suites Chromium existantes. Pour le complément WebKit, installer le navigateur avec `npx playwright install --with-deps webkit` puis lancer `npx playwright test --config playwright.mobile-webkit.config.cjs`. Python 3 et OpenSSL fournissent le serveur HTTPS temporaire sur l’interface locale. La confiance accordée à son certificat de test est limitée au contexte de test. L’application garde sa politique de sécurité. Le profil de taille iPhone et le micro simulé ne remplacent pas une recette physique.

| Essai à effectuer sur Galaxy et iPhone | Résultat attendu |
| --- | --- |
| Ouvrir Ma progression spirituelle, changer de jour et de langue, passer en paysage | Chiffres distincts, navigation vers chaque rubrique, aucun micro activé |
| Confirmer deux fois la même page, fermer et reprendre, franchir minuit | Une seule confirmation, fin de la proposition du jour puis nouveau calcul local |
| Essayer un passage court et un long, au calme puis avec bruit, avec accord des lecteurs | Relever les décalages et faux signalements, ne pas déduire une erreur de tajwid d’une perte de suivi |
| Refuser le micro, réessayer puis interrompre par un appel | Arrêt du micro, aucun redémarrage automatique au retour |
| Préparer le modèle et une sourate, actualiser hors réseau puis redémarrer | Vérifier le chargement réel, le suivi des mots et l’absence de requête audio distante |
| Consulter Noor AI, puis les deux exemples de ghounna | Références 114:1 et 78:1, aucune ouverture automatique du micro |
| Examiner un rapport volontaire de bêta | Version d’export visible, absence de voix, identifiants, horodatage absolu ou envoi automatique |

Les versions des rapports correspondent au logiciel qui les exporte. Une séance sauvegardée peut être plus ancienne. Pour un essai comparable, créer une nouvelle séance dans la version testée.

### Diagnostic volontaire V301 (rapport de trace v2)

Sur Galaxy et iPhone, activer le diagnostic avant une séance personnelle, lancer Récite intelligente, arrêter, puis examiner le rapport temporaire. Comparer les essais à froid (modèle non préparé) et à chaud, avec accord du lecteur. `transport.modelReadyMs` et `transport.inputReadyMs` indiquent le temps écoulé depuis la création de la séance jusqu’au modèle chargé puis au retour du listener prêt (permission micro comprise). `sampleRateHz` indique la fréquence de l’AudioContext, pas celle du modèle. `hostElapsedMs` indique la réception d’un changement accepté sur cette même horloge; `audioMs` vient du SDK. Horloge hôte arrondie à 50 ms, limitée à dix minutes; champs absents si indisponibles. **Ne pas soustraire les deux horloges pour annoncer une latence acoustique** : leurs origines ne sont pas synchronisées. Ce rapport n’est ni une mesure de prononciation ni un corpus de référence. Vérifier l’effacement au retrait du consentement, à l’interruption, au passage en arrière-plan, au changement de rubrique ou à la prochaine séance; aucun enregistrement vocal, examen ni stockage ajouté.

### V302 — acquisition initiale lente
Si le SDK émet explicitement des états incertains pendant au moins quatre secondes audio avant le premier mot reconnu, une invitation neutre apparaît, sans navigation ni réponse, y compris en examen. La première reconnaissance valide efface l’invitation; une absence de callbacks, une pause ou un temps de chargement ne la déclenche pas à eux seuls. Les quatre secondes sont un seuil d’interface conservateur à vérifier avec de vraies récitations, pas une mesure de précision. Aucun changement de note, de reprises de suivi comptées ou d’enregistrement des données. Refaire le scénario en lecture, mémorisation, examen et plusieurs langues sur appareils physiques.

### V303 — contrôle cache vocal en lecture seule
Dans Récite intelligente, « Vérifier les ressources hors ligne » compare les cinq ressources épinglées (modèle, référence et runtime) présentes dans les deux caches nommés au manifeste de taille et SHA-256. Aucun téléchargement, création de cache, suppression, démarrage du micro ni session d’apprentissage. Les ressources absentes/invalides sont comptées et le bouton de préparation reste le moyen explicite de réparer avec Internet. Annulation par Arrêter ou sortie de la rubrique. Tester cache vide, incomplet et complet sur appareil ; même 5/5 n’atteste ni la disponibilité de la sourate, ni la prise en charge du runtime par le service worker, ni le fonctionnement effectif de la récitation en mode avion.

### V304 — candidat Android et Web synchronisés
Le workflow Web dépose une archive statique ZIP de la même révision Git avec inventaire, empreintes SHA-256 et fichier source-provenance.json. Ce n’est pas un hébergement ni un contrôle d’accès privé. Les fichiers d’administration, serveur, tests, données audio de recherche et anciens modèles sont exclus ; les licences fournies avec les composants restent incluses. Le job Android vérifie avant signature le même inventaire et les mêmes octets du shell commun (les fichiers Tilawa lourds restent préparés sur le Web ou dans le cache). Comparer les commits et les résultats CI avant toute livraison. Ne pas utiliser noor-android-ci-only ; seule la branche de confiance et le certificat de test persistant peuvent produire l’APK de mise à jour. La branche main (GitHub Pages publique) demeure inchangée jusqu’à décision de déploiement. Tester le candidat statique via HTTPS sur iPhone, puis Android signé : sauvegarde, mise à jour, première récitation, mode avion, langues, micro et retour système. Pas de publication en boutique.

### V305 — démarrage du moteur coranique
Samsung physique V304 : autorisation micro accordée, message générique « Microphone indisponible » au lancement du moteur ; mode classique affichant 2/15 mots reconnus. La cause exacte n’est pas démontrée. Ajouter le tap AudioWorklet local identique au SDK épinglé (Android natif prioritaire, repli sur le mécanisme Blob ; Web inverse), sans transmission audio supplémentaire ni modification de la CSP. Repli unique vers les contraintes micro par défaut uniquement si les contraintes sont refusées. Distinguer refus, micro occupé, absence d’entrée, AUDIO-02 (initialisation audio) et AUDIO-03 (processeur audio). Vérifier sur le même Samsung après mise à jour sans désinstallation : ouverture, premier mot reconnu, arrêt/réouverture, autorisation refusée, hors ligne après préparation. Le retour physique reste bloquant pour la bêta ; la vidéo sans audio ne démontre pas l’exactitude acoustique.

### V306 — comparaison orthographique du mode classique
Retour Samsung : Al-Fatiha entièrement récitée selon le testeur, mais mots incertains/non reconnus. Le comparateur supprimait notamment le petit alif du texte uthmani (ex. ٱلْعَٰلَمِينَ, مَٰلِكِ, ٱلصِّرَٰطَ), alors que la dictée peut produire l’orthographe habituelle. Ajouter une variante textuelle dérivée exclusivement du signe effectivement présent ; ne pas modifier le texte affiché, inventer de mot entendu, relâcher le moteur coranique ni transformer la dictée en verdict de prononciation. Prioriser un mot attendu reconnu plutôt qu’un motif répété ultérieur ; appliquer les mêmes formes au suivi, aux alternatives et au bilan indicatif. Cas simulés : Al-Fatiha 29/29 sur transcription complète, omissions non validées, substitutions refusées, résultats intermédiaires non comptés. Retester vocalement après mise à jour, sans enregistrement d’écran concurrent. Le moteur Tilawa V305 reste soumis à validation sur Samsung.

### V307 — cohérence du site Web après déploiement
Site GitHub Pages V306 : l'ancien cache HTTP a servi un module recitation-core dépourvu des exports récents, faisant échouer le lecteur, les examens, la progression et le module design (dont « Récite toi-même » sur l'accueil). Versionner ensemble les scripts, styles et imports publics de l'application par le numéro de shell ; conserver les URLs épinglées du moteur Tilawa et ses ressources. Installer les assets en contournant le cache HTTP, lire les ressources versionnées uniquement dans le cache actif ; ne jamais supprimer les données privées ou les caches vocaux. À chaque révision : exécuter `node scripts/stamp-web-shell.mjs --write`, puis `node scripts/csp-apply-hashes.mjs --write`. Tester une ancienne réponse de core non versionnée, les cinq langues, les raccourcis d'accueil, l'accès récitation et le fonctionnement hors ligne. Vérifier également l'URL Pages après déploiement, sans effacement du stockage utilisateur.

### V308 — validation de la révision du shell
Échecs CI V307 : le contrôleur de scripts essayait de compiler la carte d'imports JSON comme JavaScript, et deux assertions de marque exigeaient des URLs non versionnées. Le contrôle doit valider la carte JSON complète contre la liste du shell, conserver les vérifications syntaxiques JavaScript et les tests du pont Android des prières, et exiger les URLs exactes de la révision pour les deux scripts de marque, en conservant tous les contrôles d'assets et d'identité. Aucun changement de fonctionnalité ni suppression de test. L'accueil Web V307 et l'accès direct à la récitation ont été vérifiés en ligne ; tests navigateurs V307 réussis. Recompiler et vérifier V308 sur les plateformes.

## Candidat de référence — V231 (16 décembre 2026)
- Commit `862bc9c98add922fbc357517af1a20f74ada7111`, branche review/duas-audio-v86.
- 8/8 workflows push réussis : Android 49777369706, Home 49777369748, Mushaf éditions 49777369480, dépendances 49777369707, régression 49777369423, récitation 49777369490, Mushaf navigateur 49777369561, offline 49777369636.
- [APK Android signé V231 pour essais privés](https://github.com/demirerol35-max/Denn-one/actions/runs/49777369706/artifacts/16990000900), archive deen-one-android-tested, 6 920 073 octets, non expirée au contrôle. Les cinq jobs Android, signature, émulateurs API 35/36 et tested-apk réussissent. Extraire app-debug.apk et vérifier SHA256SUMS, validation.json, apk-signature.txt et build-info.txt ; la signature physique et la conservation des données restent à vérifier.
- V227 et V228 refusées visuellement ; V229 préserve les proportions des ornements et adapte la zone du verset. V230/V231 masquent le retour de la barre des rubriques uniquement sur Android natif et corrigent les trois échecs Chromium. Rendu réel de V231 et geste système à vérifier. Communauté réelle désactivée ; bêta privée uniquement ; aucune fusion ni publication.

## Recette visuelle de V231 sur Samsung — à effectuer
| ID | Scénario | Résultat attendu | État |
|---|---|---|---|
| A15 | Démarrage à froid après arrêt forcé, FR puis AR | Aucun flash noir ; écran système Android suivi du visuel approuvé, Iqra lisible, passage fluide | À faire |
| A16 | Démarrage à froid sans réseau, ouverture puis Passer | Illustration embarquée, pas de blocage, accès à l'accueil | À faire |
| A17 | Portrait et paysage, grande police système | Visuel non déformé, traduction et bouton visibles | À faire |
| A18 | Accueil, horloge mixte/analogique/numérique | Cadran agrandi, carte compacte, dates lisibles, préférence conservée | À faire |
| A19 | Accueil, prochaine prière et changement de langue | Titre distinct, décompte cohérent, aucun doublon ni mélange de langues | À faire |
| A20 | Icônes Communauté, navigation, retour | Icône personnes, accès au pilote non activé sans promesse de publications réelles | À faire |
| A21 | Démarrage à froid par le lanceur, écran Samsung grand format | Décor jusqu'aux bords sans bandes unies, logo et Iqra non déformés, aucun défilement | À faire |
| A22 | Passer, disparition automatique, sortie vers écran d'accueil Android pendant l'ouverture | Barres système rétablies, délai de secours maximal de 4,5 s si le pont échoue | À faire |
| A23 | Lancement par notification Coran ou rappel, retour OAuth | Aucun mode immersif forcé ; destination et navigation préservées | À faire |
| A24 | Démarrage plein écran sur Samsung | Un seul arc et une seule rosace, aucun effet miroir, logo et Iqra intacts, continuité des bords | À faire |
| A25 | Navigation Android avec geste/bouton système, FR et AR, Coran et autres rubriques | Bouton Retour supérieur absent, titre visible, menus fermés en premier, retour à la rubrique précédente puis Accueil | À faire |
| A26 | Web mobile et iPhone | Bouton Retour visible et fonctionnel ; aucune dépendance au geste Android | À faire |

## Avant de distribuer une bêta
1. Conserver la clé persistante configurée selon android-test-signing.md, hors du dépôt, sur un poste administrateur de confiance. La CI V222 a vérifié la signature de test persistante. Comparer les empreintes des deux prochains APK, les codes version, effectuer une vraie mise à jour sans perte. La clé de développement antérieure ne peut pas être récupérée depuis son APK.
2. Exporter une sauvegarde privée chiffrée. À partir de V162, utiliser « Vérifier sans restaurer » sur le fichier réellement enregistré ; le contrôle déchiffre et valide les entrées sans écriture. Vérifier aussi la restauration dans un environnement de test séparé, car cette vérification n'en garantit pas le succès. Les sauvegardes V161 couvrent les clés explicitement autorisées (Coran, favoris de duas, récitation et page/taille du livre). Ne pas promettre la récupération du carnet, des téléchargements, des comptes, des réglages système ou de toutes les préférences.
3. Ne pas distribuer comme version de production un APK debug, même validé sur émulateur.

## Recette sur appareils physiques — à réaliser
| ID | Appareil / scénario | Résultat attendu | État |
|---|---|---|---|
| A01 | Samsung, installation puis mise à jour signée identiquement | Pas de désinstallation, données conservées | À faire |
| A02 | Samsung, sauvegarde puis restauration | Coran, favoris, page/taille Adam restaurés ; mot de passe incorrect refusé | À faire |
| A03 | Samsung, récitation en arrière-plan, écran éteint sur plusieurs versets | Continuité, notification, commandes verrouillées | À faire |
| A04 | Ray-Ban Meta / Bluetooth voiture, pause puis reprise et changement de verset | Commandes cohérentes, aucun redémarrage involontaire | À faire |
| A05 | Samsung, appel entrant et reprise selon préférence | Audio focus correct | À faire |
| A06 | Samsung, mode avion après téléchargements explicites | Mushaf, audios téléchargés, livre Adam et favoris disponibles | À faire |
| A07 | Samsung, permission notification et alarmes, prière programmée | Notification attendue selon réglages ; aucun contournement du système | À faire |
| A08 | Samsung, sept widgets, redimensionnement et écran verrouillé si compatible | Lisibilité et données actuelles | À faire |
| A09 | Samsung, Qibla extérieur, calibration et permission refusée | Orientation cohérente, état de précision et mode manuel | À faire |
| A10 | Samsung, langue arabe et français, thèmes et grandes polices | RTL, aucun texte tronqué, navigation | À faire |
| A11 | Samsung, Tilawa, microphone accordé/refusé | Fonctionnement contrôlé, aucun enregistrement non sollicité | À faire |
| A12 | Samsung, livre Adam, six chapitres, images, références, quiz | Reprise après fermeture et mode avion | À faire |
| A13 | Xiaomi Wear OS, cadran et commandes | Valider séparément sur matériel | À faire |
| A14 | iPhone, prototype web, puis build natif réel | Tester selon disponibilité ; ne pas assimiler PWA et application App Store | À faire |

Pour chaque essai, noter version, appareil, OS, étapes, résultat observé, capture si nécessaire, sans identifiant personnel ni jeton. Un échec bloquant doit être corrigé et retesté. Aucun résultat matériel n'est prérempli comme réussi.

## Contenu et publication
- Adam seul au lancement ; TikTok, YouTube et autres récits après publication.
- Relecture religieuse indépendante : Coran Hafs/Warsh, invocations et variantes, Qudsi (39 textes arabes sur 40, résumé et avertissement pour le dernier), prière, écoles, Adam, 99 noms. Écoute humaine et droits audio, Adhan Al-Qatami non autorisé tant que licence non établie.
- Validation visuelle réelle et accessibilité des écrans et illustrations. Vérifier la politique de confidentialité et les déclarations de collecte sur la base de l'implémentation réelle.
- Publication : vérifier nom et droits, signer la version de production séparément, produire bundle Android, vérifier les exigences de la plateforme au moment de déposer. iOS est un chantier distinct. Gratuité et absence de publicité intégrée.
- Aucun passage en production tant que les blocages pertinents restent ouverts.


## Migration SDK V163
- Cible Android 16 (API 36), CI instrumentation API 35 et 36 ; statut en attente. Tester A01–A12 de nouveau, en particulier barres système, encoche, clavier, orientation, retour et paramètres widgets. Le bundle release non signé est un contrôle de compilation, pas un artefact publiable. Voir GOOGLE-PLAY-PREPARATION.md.


## Contact de lancement V165
- Préparer les comptes dédiés à la fin du développement selon GOOGLE-PLAY-PREPARATION.md. Avant distribution publique, migrer le contact, vérifier la réception et les liens réellement déployés, puis exécuter `npm run check:support-release`. Tant que le statut est provisoire, ce contrôle échoue intentionnellement. Aucun compte n'a été créé et aucune adresse n'a été changée.


## Fiches Google Play V167
- Cinq brouillons localisés versionnés et contrôle `npm run check:play-listing`. Vérifier les traductions et fonctions réellement disponibles avant diffusion. Captures authentiques et autres visuels : PLAY-ASSETS-CHECKLIST.md. Pas de soumission effectuée.


## Contact V178
- Boîte dédiée créée et confirmée par le propriétaire : alimenenoor@gmail.com. Migration des liens dans le code ; vérifier réception, réponse et composeur réel avant de passer le contrôle de publication au statut verified-dedicated.


## Communauté — contrôle de lancement distinct
La demande du 14 décembre ajoute publications de membres, réactions et commentaires au périmètre planifié (community-roadmap.md). Ne pas activer ce module avant vérification des autorisations serveur entre comptes, modération et signalement, blocage, suppression, règles et protection des mineurs, cinq langues, réseau et confidentialité. Pilote fermé adulte proposé ; communauté fonctionnelle et modérée obligatoire avant lancement public selon décision du propriétaire. Si elle n'est pas prête, pas de publication publique. Aucun résultat de test communautaire présumé.

## Conditions complémentaires obligatoires de première publication — 14 décembre
- C01 : fil, publication, modification/suppression, J’aime et commentaires réels testés entre deux comptes de test distincts ; accès direct depuis le menu.
- C02 : autorisations serveur, pré-modération, signalement, blocage, recours, suppression de compte, règles et protection des mineurs vérifiés ; opérateurs de modération désignés. Pilote avant ouverture publique. État C01–C02 : à faire.
- D01 : espace de soutien sur l'accueil en cinq langues, facultatif, sans privilège, sans publicité ni accès payant. D02 : destination réelle, porteur juridique, règles des boutiques, transparence, sécurité du paiement et test effectif validés avant collecte. Pas de lien fictif, ni de déclaration de déductibilité fiscale. État D01–D02 : à faire. Si l'encaissement ne peut être légalement activé, obtenir décision explicite du propriétaire sur la présentation informative non collectante avant lancement ; ne pas assimiler cette présentation à un don fonctionnel.
- Audit de bout en bout de chaque rubrique et de ses accès menu, cinq langues, sécurité, contenu et appareils physiques. Ne pas promettre que toutes les fonctions de toutes les applications tierces existent déjà.


## Récite toi-même — condition bloquante de première publication
Décision du propriétaire du 14 décembre : module de récitation intelligent entièrement fonctionnel dans le périmètre annoncé, prioritaire avant publication. Voir recitation-launch-acceptance.md (R01–R14). Les tests CI avec événements simulés ne valent pas validation acoustique. Vérifier voix humaines, micro réel, exactitude indicative, lecture et mémorisation, examens, bilan, interruptions, réseau et confidentialité. Accès gratuit sans compte aux fonctions locales ; connexion requise pour interactions communautaires et synchronisation distante. Hors connexion Internet : ne promettre que les ressources et moteurs effectivement disponibles après préparation. Aucun lancement public tant que les anomalies bloquantes de récitation restent ouvertes.
