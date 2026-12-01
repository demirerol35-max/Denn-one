# Récitation, mémorisation et examens

Le moteur reste `@tilawa/core@1.0.0-rc.1`, avec le même microphone, le même modèle lite et le même fournisseur WASM. La page conserve le Mushaf émeraude, or et papier. Le microphone classique, la transcription, les pages, le plein écran et la détection de sourate restent disponibles.

## Parcours

- **Mémorisation** : le texte est masqué au départ. Seul un mot effectivement reconnu à la position attendue apparaît. Les états ambigus, les attentes du moteur et les positions hors passage sont ignorés. Un indice révèle un mot sans le compter comme récité.
- **Lecture guidée** : le texte est visible et la position reconnue est surlignée.
- **Examen autonome** et **avec enseignant** : choix du passage, départ au début, après un verset donné, ou à un endroit aléatoire. La préparation fige le départ. Le texte évalué reste masqué pendant l’examen ; les indices sont enregistrés.
- **Arrêt** : le microphone et la séance Tilawa sont arrêtés avant de figer le bilan, pour conserver leurs derniers événements. Une navigation, un passage en arrière-plan ou un chargement annulé ne doit pas laisser un ancien moteur modifier une nouvelle séance.
- **Bilan** : score indicatif, passage complet ou incomplet, indices, erreurs actives, autocorrections et signalements retirés. Une séance silencieuse n’obtient pas de score. Ce contrôle ne juge pas le tajwid.
- **Progression** : 200 dernières séances locales, objectif quotidien en mots, moyenne, série de jours, erreurs récurrentes et reprise d’un passage. La note de l’enseignant est distincte du score automatique.
- **Partage** : texte lisible, partage système et export texte. Un champ à copier reste disponible si le partage n’est pas pris en charge. L’APK utilise le sélecteur de partage Android ; aucune messagerie n’est ouverte sans action sur le bouton.

## Examen à distance, en différé

1. L’enseignant choisit la sourate, les versets et éventuellement la consigne « continue » ou « aléatoire », puis crée une consigne dans « Examens à distance ».
2. Il affiche et partage son code `DEEN1.…` avec l’élève par la messagerie de son choix.
3. L’élève colle le code, l’ouvre, choisit « Passer cet examen » et lance le microphone.
4. Après l’arrêt, il partage le code de son bilan.
5. L’enseignant ouvre ce retour sur l’appareil qui a créé la consigne, ajoute son commentaire et son évaluation, puis renvoie le code de l’évaluation.
6. L’élève ouvre le retour sur son appareil. L’évaluation rejoint son historique sans créer de séance en double.

Les codes relient chaque retour à une consigne et à une tentative. Un code incomplet, trop grand, portant sur un autre passage ou modifiant une tentative déjà enregistrée est refusé. Réimporter un bilan ne supprime pas une évaluation existante. Les résultats d’élèves restent séparés des statistiques personnelles de l’enseignant.

Ce parcours ne comporte ni appel en direct, ni transmission audio, ni authentification de l’identité de l’élève. Les données échangées sont déclaratives, pas des résultats certifiés. L’enseignant conserve son contrôle pédagogique. Les codes contiennent le bilan et les commentaires : les partager est une action explicite.

## Validation

`npm test` exécute les tests unitaires existants et les tests de récitation. `npm run test:browser` exécute tous les scénarios navigateur : récitation, deux appareils isolés pour les examens à distance, cinq langues, Mushaf, lecture hors connexion, prières, pont Android et cache de l’application. `npm run test:all` combine les deux.

Les tests de récitation rejouent les événements publics de Tilawa ; ils ne mesurent pas la précision acoustique du modèle. La validation sur téléphone réel porte notamment sur les permissions, le micro, la reconnaissance de la voix, l’arrêt et le partage système.

La compilation Android effectue les tests Kotlin, lint et la création de l’APK. Le numéro de version augmente à chaque compilation. La clé de développement est conservée dans le cache GitHub Actions tant que ce cache est disponible ; elle ne remplace pas une future clé de publication sauvegardée durablement. Une installation issue d’une ancienne clé de développement peut rester incompatible avec une mise à jour directe.
