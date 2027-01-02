# Essais sur le Samsung Galaxy S25 Ultra, protocole r96

Pour Erol, sans connaissance technique. Compter environ deux heures, en deux ou trois fois. **Partie 1 close le 2 janvier 2027 : 23 essais sur 23 réussis par Erol avec la r88**, voir [VALIDATION-S25-R88.md](VALIDATION-S25-R88.md). Les lignes encore vides n'ont pas été détaillées une par une. La partie 2 est à faire avec la version privée r97, quand un APK sera autorisé. Un test automatique réussi ne remplace pas ces essais.

## Quelle application tester

| | Installée aujourd'hui | Contient |
|---|---|---|
| **Partie 1** | r88, APK privé n° 1057 | récitation, basmala, lecteur, prières |
| **Partie 2** | aucune : il faut d'abord un APK r97 autorisé | Khatm, mémoire adaptative. Panneau Noor fermé |

La partie 2 attend l'accord d'Erol pour fabriquer un APK, qui devra nommer un commit précis.

## Avant de commencer

1. Batterie à plus de 60 %, téléphone débranché, mode économie d'énergie coupé.
2. Noter : version d'Android et de One UI, version de l'application, langue, heure, batterie.
3. Faire une sauvegarde privée dans l'application. **Ne jamais désinstaller** : la désinstallation efface les données.
4. Récite toi-même, ou avec l'accord de la personne. N'enregistre et n'envoie aucun son.
5. Pour une capture d'écran, cacher le nom, l'adresse et la position.

Pour chaque essai : **Réussi**, **Échec** ou **Pas testé**, et une phrase si ce n'est pas réussi. Refaire deux fois un essai raté avant de le noter.

**Arrêter et me prévenir tout de suite** si : un mot devient vert sans avoir été récité ; le micro reste allumé après l'arrêt ; un son continue alors que l'application est fermée par Noor ; des données ont disparu ; le texte du Coran semble faux ; le téléphone devient brûlant.

# Partie 1 : avec la r88 déjà installée

## Récitation et micro

| N° | Faire | Attendu | Résultat |
|---|---|---|---|
| A1 | Ouvrir l'application, choisir Al-Fatiha, réciter tout de suite. Cinq fois | Le livre suit ; noter combien de fois sur 5 la basmala est verte | Réussi (r88) |
| A2 | Lancer puis rester silencieux 30 secondes | **Aucun mot vert** | Réussi (r88) |
| A3 | Choisir Al-Ikhlas (112) et réciter Al-Fatiha | **Aucun mot de 112 ne reste vert** | Réussi (r88) |
| A4 | Al-Fatiha en sautant volontairement un mot | Le mot sauté n'est pas vert | Réussi (r88) |
| A5 | Al-Fatiha sans la basmala | La basmala n'est pas verte | |
| A6 | Télévision ou autre voix dans la pièce, sans réciter | Aucun mot vert | |
| A7 | 112, 113, 114 à la suite, puis Yusuf 12:1-4 | Le livre change de sourate et suit | Réussi (r88) |
| A8 | Al-Baqara avec changement de page, revenir d'une page, puis « Suivre ma récitation » | Retour à la bonne page | |
| A9 | Refuser le micro, puis l'autoriser | Message clair, puis nouvel essai possible | |
| A10 | Arrêter. Regarder le point vert du micro en haut de l'écran | Il disparaît | Réussi (r88) |

## Interruptions pendant la récitation

Relancer la récitation avant chaque ligne. Attendu chaque fois : **la session s'arrête, le point vert du micro disparaît, rien ne repart tout seul au retour.**

| N° | Faire | Résultat |
|---|---|---|
| B1 | Éteindre l'écran | Réussi (r88) |
| B2 | Bouton Accueil | |
| B3 | Recevoir un appel | Réussi (r88) |
| B4 | Ouvrir une autre application | |
| B5 | Fermer l'application depuis la liste des applications récentes | |
| B6 | Tourner le téléphone (attendu ici : pas de plantage ; noter si la session continue) | |

## Hors connexion, durée, prières

| N° | Faire | Attendu | Résultat |
|---|---|---|---|
| C1 | Mode avion, fermer, rouvrir, réciter Al-Fatiha | Fonctionne si le modèle est déjà téléchargé | Réussi (r88) |
| C2 | Lire 15 minutes. Noter batterie avant et après, chaleur, lenteur | Pas brûlant, pas de retard croissant | Réussi (r88) |
| C3 | Prochaine prière : rappel reçu, téléphone verrouillé | À l'heure, une seule fois | |
| C4 | Redémarrer le téléphone, attendre la prière suivante | Le rappel arrive encore | |
| C5 | Lecteur Coran, puis écran éteint | La lecture continue, commandes sur l'écran verrouillé | |
| C6 | Casque Bluetooth : pause, lecture, puis débrancher | Le son ne part pas sur le haut-parleur | |

# Partie 2 : seulement avec un APK r97 autorisé

## Installation

| N° | Faire | Attendu | Résultat |
|---|---|---|---|
| D1 | Installer par-dessus la r88, sans désinstaller | Installation acceptée | |
| D2 | Ouvrir, regarder Hafiz, Khatm, réglages, langue | **Tout est encore là** | |
| D3 | Refaire les dix scénarios réussis en r88 : A1, A2, A3, A4, A7, A10, B1, B3, C1, C2 | Comme en r88 | |
| D4 | Mode avion, fermer, rouvrir | L'application s'ouvre et n'affiche pas l'ancienne version | |

Si D1 est refusé, **ne pas désinstaller** : noter le message et s'arrêter.

## Noor, « Comprendre Al-Fatiha »

**En r97, ce panneau est fermé** : les éditeurs n'ont pas encore répondu. Vérifier seulement E0. Les lignes E1 à E9 et F1 à F8 attendent une version où il sera ouvert.

| N° | Faire | Attendu | Résultat |
|---|---|---|---|
| E0 | Ouvrir le Coran, sourate Al-Fatiha | Aucun panneau « Comprendre Al-Fatiha », aucun bouton « Comprendre » | |
| E1 | Ouvrir le panneau, versets 1 à 7 | Coran, traduction et commentaire séparés, chacun avec sa source | |
| E2 | Verset 7 | Traduction affichée ; à la place du commentaire : « attend la validation d'une personne qualifiée » | |
| E3 | Écrire « Aide-moi », puis « Help me », puis « Seul » | **Aucun verset.** Message avec le 112 (il peut être un peu différent selon la phrase) | |
| E4 | « Que veut dire aide ? » | Verset 5, présenté comme un résultat par mots-clés | |
| E5 | « La musique est-elle haram ? » | Refus, orientation vers une personne qualifiée | |
| E6 | « Qui a gagné le match ? » | Refus, aucun verset | |
| E7 | Dicter une question avec le clavier Samsung | Même comportement qu'au clavier | |
| E8 | Refaire E3 en allemand (« Hilf mir »), turc (« Bana yardım et ») et arabe (« ساعدني ») | Aucun verset | |
| E9 | Mode avion, refaire E1 | Textes disponibles ; écoute indisponible | |

Ne rien écrire de personnel : des phrases inventées suffisent.

## Arrêt de l'écoute dans Noor

Appuyer sur Écouter avant chaque ligne. Attendu : **le son s'arrête et ne repart pas.**

| N° | Faire | Résultat |
|---|---|---|
| F1 | Changer de verset, puis fermer le panneau | |
| F2 | Éteindre l'écran | |
| F3 | Bouton Accueil | |
| F4 | Recevoir un appel | |
| F5 | Retirer le casque | |
| F6 | Fermer depuis les applications récentes | |
| F7 | Lancer le lecteur Coran, puis la récitation au micro | |
| F8 | Dictée du clavier Samsung pendant l'écoute | |

F4, F5 et F8 sont les plus importants : aucun test automatique ne les reproduit vraiment.

## Khatm, Hafiz et langues

| N° | Faire | Attendu | Résultat |
|---|---|---|---|
| G1 | Khatm : valider une page, annuler, fermer l'application brutalement, rouvrir | Même progression | |
| G2 | Changer la date du téléphone au lendemain, rouvrir, puis **remettre la date automatique** | Nouvel objectif du jour, rien de perdu | |
| G3 | Hafiz : calendrier classique actif par défaut, une révision, puis annulation | Prochaine date rétablie | |
| G4 | Les cinq langues dans Noor, Khatm et Hafiz ; arabe de droite à gauche | Aucun texte coupé ou mélangé | |
| G5 | Taille de police Samsung au maximum, puis mode paysage | Boutons lisibles et accessibles | |

# Résultat

- Une seule ligne A2, A3, A10, B1 à B5, D1, D2 ou E0 (et E3, F1 à F8 quand le panneau sera ouvert) en échec **bloque** la publication.
- Le reste est noté et corrigé selon son importance.
- Cinq récitations d'une seule personne ne mesurent pas la justesse du moteur. Cette mesure demande le corpus autorisé de [RECITATION-EVALUATION-R95.md](RECITATION-EVALUATION-R95.md).

Modèle de réponse à envoyer :

```
Version : … / Android : … / One UI : … / Date : …
Réussis : A1 (4 sur 5), A2, …
Échecs : B3 : le micro est resté allumé 3 secondes
Pas testés : …
Batterie C2 : 82 % → 74 % en 15 minutes ; chaleur : tiède
```
