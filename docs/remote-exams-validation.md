# Deen One — Recette de validation Coran / récitation V53

## Version à tester
- Branche : review/remote-exams-v1.
- Révision applicative : 7d5e2666a97746a491b15412ab1e4bd59ab01e20.
- Build Android : https://github.com/demirerol35-max/Denn-one/actions/runs/48361483428
- Artefact ZIP : deen-one-android-debug (16312382034), disponible jusqu'au 9 mars 2027 selon GitHub.
- Révision de référence avant recette : 2cf4adc276aadc09dbef298ec3cf946344f4bd42.
- Les huit workflows de d1fcfcb, les trois de ca1ab25, les six du cache V53 et la régression de 2cf4adc sont réussis. La relance Android du cache V52 est également réussie.
- APK debug de test, pas une publication Play Store. L'installation et les essais sur appareils physiques restent à faire.

## Avant installation
Exporter la sauvegarde privée de l'application existante et conserver son mot de passe séparément. Ne pas désinstaller l'application si la mise à jour est refusée avant d'avoir vérifié la sauvegarde et accepté la perte éventuelle des autres données locales. L'archive privée ne sauvegarde pas la clé d'échange des examens.

## Recette fonctionnelle (à cocher seulement après essai réel)
- [ ] Samsung Galaxy S25 Ultra : ouvrir l'application, changer de langue et revenir à l'accueil.
- [ ] Mushaf Hafs/Warsh : ouvrir une sourate, parcourir les pages, reprendre la position.
- [ ] Coran audio : lecture/pause, passage au verset suivant, écran verrouillé, notification et Bluetooth.
- [ ] Récitation : microphone Tilawa, suivi des mots reconnus, erreurs et bilan.
- [ ] Mémorisation : mots masqués, révélation progressive, reprise.
- [ ] Examens autonomes : commence/continue/aléatoire, aucune révélation pendant l'examen.
- [ ] Examens à distance : créer une consigne sur un appareil, générer une clé, transmettre la clé séparément, importer la consigne sur un second appareil après sélection de la même sourate.
- [ ] Effectuer l'examen, exporter le bilan depuis l'historique, le consulter sur le premier appareil.
- [ ] Vérifier que le bilan protégé ne peut pas être partagé en clair quand la clé manque ; une mauvaise clé doit être refusée.
- [ ] Conserver volontairement la consigne, fermer puis rouvrir l'application, reprendre la consigne ; vérifier que la clé n'a pas été conservée.
- [ ] Exporter une sauvegarde privée, tester la restauration sur un appareil de test et vérifier l'historique ainsi que les notes ; vérifier l'absence de clés d'échange.
- [ ] Après préchargement nécessaire, vérifier la lecture et les fonctions d'examens hors connexion ; distinguer la disponibilité du moteur/modèle Tilawa de celle de l'interface.
- [ ] Vérifier les notifications de prière et d'événements sans doublon.
- [ ] Vérifier FR, EN, TR, DE, AR, direction RTL et affichage mobile.

## Limites et critères de fusion
Échange asynchrone de texte, pas de visioconférence ni compte enseignant authentifié. AES-GCM protège les messages lorsque la clé est utilisée, mais n'établit pas l'identité ni une preuve anti-triche. La conservation locale des consignes est facultative et en clair ; les notes libres peuvent contenir des données personnelles. Les validations de navigateur utilisent des événements Tilawa simulés. Ne pas présenter ces tests comme une certification de la reconnaissance réelle. Aucun résultat de recette physique n'est encore acquis.

Fusion uniquement après contrôle des régressions et accord sur la recette physique. Préserver le moteur, le microphone, Media3 et les widgets.
