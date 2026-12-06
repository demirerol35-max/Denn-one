# Lecteur Coran Android — validation du 6 décembre 2026

Branche : `review/quran-reader-v1`. Aucune fusion avant confirmation sur le S25 Ultra.

## Correction et preuves

Le service était démarré par un intent du bridge WebView sans connexion de MediaController. La session créée n'était donc pas ajoutée au MediaSessionService : pas d'observation native par le gestionnaire de notification/premier plan. La session est désormais ajoutée explicitement au démarrage.

En écoute ordinaire, ExoPlayer enchaîne directement les éléments de sa timeline. Les pauses de fin de verset sont réservées aux répétitions et aux intervalles configurés. La file, le wake lock et le cache audio restent natifs ; le passage au verset suivant ne dépend pas du JavaScript.

Le test instrumenté API 35 utilise le WebView embarqué, le bridge réel et ExoPlayer avec quatre fichiers PCM synthétiques locaux, sans réseau. Il vérifie la notification avant toute connexion d'un contrôleur externe, le passage de plusieurs éléments écran éteint, les métadonnées et le transport via une session Android, ainsi que l'interruption des répétitions. Ce test n'établit pas à lui seul la compatibilité des accessoires physiques.

## Vérification utilisateur encore nécessaire

1. Ouvrir Coran, sélectionner une sourate assez longue, lancer la lecture. Vérifier la notification Deen One avec sourate, récitateur et verset.
2. Revenir à l'accueil du téléphone, éteindre l'écran pendant cinq minutes. Confirmer le passage d'au moins cinq versets et l'absence de coupure.
3. Depuis l'écran verrouillé : pause, reprise, verset suivant et précédent. Revenir dans Deen One et vérifier le même verset et la même position.
4. Depuis un casque Bluetooth puis la voiture : pause/reprise et changement de verset. Après déconnexion du casque, le son doit se mettre en pause.
5. Depuis les commandes multimédias de la Xiaomi Watch 2 Pro : pause/reprise et changement de verset. La navigation catalogue Android Auto et une application autonome pour la montre ne font pas partie de cette correction.
6. Vérifier pause à l'ouverture du microphone Tilawa, lors d'un appel et au démarrage de l'Adhan ; vérifier ensuite la reprise manuelle.
7. Avec une sourate préalablement téléchargée, activer le mode avion et répéter le test écran éteint. Tester une répétition avec pause, une minuterie, la vitesse et la barre de progression.
8. Confirmer les libellés FR/EN/TR/DE/AR, la présentation repliée/dépliée, l'icône et la conservation des progrès.

État physique : **non vérifié à ce stade**. Ne pas fusionner sur la seule base des workflows.

## Retour physique du 6 décembre

Samsung Galaxy S25 Ultra : notification et commandes écran verrouillé visibles, passage du verset 3 au 4 constaté. Xiaomi Watch 2 Pro : pause et reprise confirmées par l'utilisateur. Ray-Ban Meta : audio et pause fonctionnels, reprise depuis les lunettes non fonctionnelle. Durée prolongée, voiture et autres scénarios restent à vérifier. Ne pas considérer la reprise Bluetooth comme validée.
