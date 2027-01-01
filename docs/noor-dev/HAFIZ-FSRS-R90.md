# Annotations rétroactives et mémoire FSRS, r90

Branche `review/claude-hafiz-r90`, base exacte r89 [80532a0](https://github.com/demirerol35-max/Denn-one/commit/80532a0b16394b5381be646cbf5f90bd26272cdf). Ni fusion, ni signature, ni publication. Calendrier classique toujours actif par défaut.

Non modifiés : `recitation-core.mjs`, moteur Tilawa, modèles, seuils, basmala, capture, protections du microphone, historique enregistré.

## Cause

`deen-hafiz-memory-v1` enregistrait l'estimation **finale** de chaque verset. `verseMemory` ne recalculait que le dernier jour enregistré. Une contestation, son annulation ou un commentaire sur un jour plus ancien étaient donc ignorés (29,547 jours au lieu de 5,161 dans le cas de ChatGPT).

Deux défauts voisins de même origine : une première tentative échouée puis contestée restait comptée comme un oubli ; un choix de calendrier illisible bloquait toute la sauvegarde.

## Correction

- L'estimation finale n'est plus enregistrée. Toutes les tentatives encore dans l'historique sont rejouées à chaque lecture.
- Seul l'**état laissé par les tentatives sorties de l'historique** (au-delà de 200) est enregistré. Il est avancé au moment exact de l'éviction, avec l'historique d'avant la sauvegarde.
- Si un jour est coupé par l'éviction, l'état d'avant ce jour est gardé : la partie conservée reste corrigeable.
- Une erreur répétée au même endroit reste une répétition après l'éviction de la première.
- L'état enregistré nomme la tentative conservée la plus ancienne. S'il ne correspond pas (autre historique, éviction manquée), il est ignoré et l'on repart du calendrier classique.
- Ce départ du calendrier classique ne sert que pour des tentatives réellement perdues, jamais pour celles que l'historique explique encore.
- Sauvegarde et restauration : choix ou estimations illisibles sont laissés de côté. Les vraies données de progression restent contrôlées comme avant.

Le format interne passe en version 2. Les estimations r89, jamais distribuées, sont reconstruites.

## Limites

- Une tentative sortie de l'historique ne peut plus être annotée : son dernier état est définitif.
- Estimations perdues avec un historique plein : on retrouve au mieux les acquis du calendrier classique, pas la valeur exacte.
- Le calendrier classique garde son comportement existant : une contestation ne réécrit pas ses dates passées.
- Tests simulés seulement, aucun essai sur un vrai téléphone.
