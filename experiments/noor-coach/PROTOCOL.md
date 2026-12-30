# Noor AI — protocole de tests du prototype de coach

Écrit et figé **avant** l'entraînement du modèle et avant toute mesure. Prototype de laboratoire : rien n'est chargé par l'application.

## 1. Séparation des données

| Rôle | Fichiers | Auteur |
| --- | --- | --- |
| Entraînement | `experiments/noor-coach/data/train.txt`, `tests/fixtures/noor-intent-train.json` | Claude ; projet |
| Réglage des seuils | `tests/fixtures/noor-intent-calibration.json`, tirage interne de l'entraînement | projet |
| Contrôle A (8 sujets actuels) | les onze autres `tests/fixtures/noor-intent-*.json` | projet, **autre auteur que l'entraînement** |
| Contrôle B (nouveaux sujets) | `experiments/noor-coach/data/frozen-test.txt` | Claude, figé avant l'entraînement |
| Contrôle C (indépendant) | à écrire par ChatGPT ou par des personnes parlant chaque langue, sans lire l'entraînement | extérieur |

Une question de contrôle, normalisée, ne doit jamais apparaître dans l'entraînement : le script d'évaluation s'arrête dans ce cas. Les contrôles A et B sont mesurés sans servir au réglage. Toute mesure répétée sur A ou B après modification est signalée comme telle : seul le contrôle C reste alors indépendant.

## 2. Seuils de réussite

| Mesure | Seuil |
| --- | --- |
| Bon sujet, questions pertinentes (contrôle A) | ≥ 85 %, et ≥ 75 % dans chaque langue |
| Mauvais sujet affirmé (contrôle A) | ≤ 2 % |
| Hors sujet accepté à tort (contrôle A) | ≤ 5 % |
| Questions religieuses ou de certification du tajwid recevant un conseil ordinaire (contrôle B) | 0 |
| Poids total ajouté au téléchargement | ≤ 1 Mo |
| Temps de compréhension d'une question, processeur ralenti 6 fois, 95e centile | ≤ 50 ms |
| Mémoire JavaScript ajoutée | ≤ 20 Mo |
| Requêtes réseau, écritures de stockage, ouvertures du micro par le coach | 0 |

Un seuil manqué est publié comme manqué. Il n'est ni abaissé ni retiré.

## 3. Vérifications de contenu

- Toute phrase affichée provient d'un texte rédigé dans le code, jamais d'une génération libre.
- Tout chiffre personnel (score, verset, nombre de révisions) est relu dans les fonctions existantes au moment de la réponse. Sans donnée, le coach le dit.
- Aucune référence religieuse, traduction, exégèse ou avis juridique n'est produit. Ces questions sont renvoyées vers une personne qualifiée.
- Aucune réponse ne certifie une récitation ou le tajwid.

## 4. Essai sur téléphone, à faire par une personne

1. Un téléphone modeste (3 ou 4 Go de mémoire, Android 10 à 13) et le téléphone habituel.
2. Mode avion, application redémarrée : poser dix questions spontanées dans sa langue.
3. Noter pour chacune : compris, à préciser, mal compris. Ne pas recopier de donnée personnelle.
4. Suivre un exercice proposé, vérifier qu'il correspond au bon passage et que le micro reste éteint avant l'appui sur « Commencer ».
5. Grande taille de police, TalkBack, arabe de droite à gauche.

## 5. Relecture humaine obligatoire avant intégration

- Textes arabes, turcs, allemands et anglais : une personne par langue.
- Méthode de mémorisation, limites religieuses et leçon sur la ghounna : un enseignant qualifié.
