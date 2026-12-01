# Deen One

Application islamique éducative entièrement gratuite, sans abonnement Premium ni publicité.

## État du projet — bêta en développement

- Web/PWA et Android : code disponible ; validation de chaque version sur appareil nécessaire.
- Coran Hafs : lecture par verset ; Mushaf paginé et Warsh à finaliser.
- Récitation : moteur Tilawa intégré, suivi des mots et modes de mémorisation/examen ; ne constitue pas une évaluation du tajwid.
- Comptes : intégration Supabase/Google présente ; configuration et validation de bout en bout nécessaires.
- Examens avec enseignant : évaluation locale ; suivi partagé et examens à distance à développer.
- iOS, Wear OS, espace enfants et Ramadan : à finaliser avant de les annoncer comme disponibles.

## Licence et financement

Tilawa et ses dérivés sont soumis à la [Quran-Lab NPL-1.2](tilawa-assets/NPL-1.2.txt). Conserver la licence lors de la distribution et respecter ses conditions de partage à l'identique. Aucun paiement, abonnement ou publicité ne doit être associé à une fonctionnalité propulsée par Tilawa. Ne pas activer de collecte de dons avant clarification écrite des conditions applicables et revue juridique. La gratuité reste indépendante de tout don.

## Déploiement

GitHub Pages : branche `main`, dossier `/(root)`.

https://demirerol35-max.github.io/Denn-one/

Ne pas publier de données personnelles d'élèves, de mots de passe ou de clés privées dans ce dépôt public.

## Validation

Installer les dépendances avec `npm ci` si le fichier de verrouillage est présent, puis exécuter `npm test` et `npm run test:recitation` après installation des navigateurs Playwright. Vérifier également les workflows Android et tester l'APK sur appareil réel. Un test automatisé réussi ne suffit pas à déclarer une fonctionnalité opérationnelle en production.
