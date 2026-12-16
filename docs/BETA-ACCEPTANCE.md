# Noor Al-Imene — recette de la bêta privée 1.0

## Candidat de référence
- V219, commit `0d09c4eee81bcd0e9ae817e6a33248b9657d3f72`, branche review/duas-audio-v86.
- 8/8 workflows GitHub réussis : Home 49677181325, Android 49677181315, Mushaf éditions 49677181206, dépendances 49677181215, régression 49677181190, récitation 49677181224, Mushaf navigateur 49677181331, offline 49677181185.
- [APK Android signé pour les essais privés](https://github.com/demirerol35-max/Denn-one/actions/runs/49677181315/artifacts/16944169297), archive deen-one-android-tested, non expirée lors du contrôle, environ 6,75 Mo. Les étapes de vérification de signature persistante, manifeste et préservation de l'archive ont réussi ; tests d'émulateur API 35 et 36 réussis.
- Extraire app-debug.apk et vérifier SHA256SUMS, validation.json, apk-signature.txt et build-info.txt. Comparer le certificat à l'installation actuelle et conserver une sauvegarde vérifiée. Aucune migration physique constatée. Ne pas utiliser noor-android-ci-only ni le bundle release non signé pour installer la bêta.
- La V219 inclut les révisions personnalisées, examens surprises, bilan autonome, objectifs quotidiens et suivi sur sept jours. Le logo d'ouverture approuvé reste à déposer et la communauté n'est pas activée en production. La distribution reste un essai privé, pas une publication publique.

## Avant de distribuer une bêta
1. Conserver la clé persistante configurée selon android-test-signing.md, hors du dépôt, sur un poste administrateur de confiance. La CI V219 a vérifié la signature de test persistante. Comparer les empreintes des deux prochains APK, les codes version, effectuer une vraie mise à jour sans perte. La clé de développement antérieure ne peut pas être récupérée depuis son APK.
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
