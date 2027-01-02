# r97 : prochaine version privée, candidat

Base exacte : r96 corrigée `a464d73`. Code du candidat : `899f2bc`. **Ni signé, ni publié, ni fusionné.** Référence de non-régression : [r88](VALIDATION-S25-R88.md).

## Ce qu'apporte la r97 par rapport à la r88

- Khatm personnel : objectifs, jours de repos, rattrapage, annulation (r91 à r93).
- Mémoire Hafiz adaptative, au choix. Le calendrier classique reste actif par défaut (r89, r90).
- Sauvegarde et restauration plus sûres.

Inchangés : moteur de récitation, seuils, basmala, microphone, code Android et texte coranique.

## Contenus religieux et sons

| Contenu | État dans la r97 |
|---|---|
| Panneau « Comprendre Al-Fatiha » (traductions et commentaires de QuranEnc) | **Fermé. Textes absents du paquet.** |
| Leçons d'arabe et de Tajwid | Absentes, en attente des enseignants |
| Récitations | Aucun fichier ajouté. L'écoute en ligne reste celle de la r88 ; la question à Islamic Network reste ouverte |
| Sons pour mesurer le moteur | Aucun |

**Pourquoi fermer le panneau** : aucun éditeur n'a encore répondu, et une absence de réponse n'est pas un accord. De plus, le dépôt est public : chaque build Android interne peut être téléchargé par une personne connectée à GitHub, même sans signature d'Erol.

Le panneau s'ouvrira quand `NOOR_AUTHORISATIONS`, dans `noor-sources.mjs`, contiendra une réponse écrite pour chaque édition et pour les trois usages : extraits, textes non affichés, dépôt public. Les fichiers devront alors revenir dans `data/` et dans les deux listes du service worker ; un test l'exige. Il faudra aussi remettre l'essai du panneau hors connexion, remplacé ici par celui de l'application sans panneau.

Les textes restent dans `tests/fixtures/noor-packs/` pour les tests. Ils sont donc toujours dans le dépôt public : les courriers posent la question.

## Installation par-dessus la r88

| Point | Résultat |
|---|---|
| Identifiant, versions d'Android acceptées, code natif | Identiques à la r88 |
| Numéro de version | Augmente à chaque build : plus grand que 1001057 |
| Données | `scripts/check-data-upgrade.mjs` : 18 valeurs comparées, 6 séances, 120 pages de Khatm, **aucune perte** ; ouverture hors connexion réussie. Une perte provoquée exprès est détectée |
| Installation réelle dans un émulateur Android 16 | **Réussie** : build 1001057 (r88) remplacé par 1001066 (r97) sans désinstaller, fichier privé conservé, application ouverte 25 secondes sans plantage ([exécution](https://github.com/demirerol35-max/Denn-one/actions/runs/53326241487)) |
| Paquet Android | Aucun texte de QuranEnc ; mêmes fichiers audio que la r88 |

L'APK final devra porter **le même certificat que la r88**. La chaîne de signature le contrôle déjà ; rien n'y a été changé.

Tests sur le code `899f2bc` : 1541 tests Node, 78 du lecteur Coran, 166 de récitation, 188 de l'accueil, tous les contrôles GitHub verts, Android 15 et 16 compris.

## Limites

- L'émulateur a utilisé une signature jetable, la même pour les deux versions. Le vrai certificat n'a pas été testé.
- Données inventées, navigateur et émulateur : ce n'est pas le téléphone d'Erol.
- Revenir ensuite à la r88 demanderait une désinstallation, qui efface les données. **Faire une sauvegarde privée avant la mise à jour.**
- Les domaines validés en r88 sont à refaire : partie 2 du [protocole](ESSAIS-S25-R96.md).

## Avant toute signature

1. Relecture de ChatGPT.
2. Accord d'Erol nommant le commit exact, car il faudra déplacer la branche de signature.
