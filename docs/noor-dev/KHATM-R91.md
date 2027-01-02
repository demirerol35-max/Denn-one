# Khatm intelligent, r91

Branche `review/claude-khatm-r91`, base exacte r90 `8fd12b2`. Ni fusion, ni signature, ni APK. FSRS, moteur de récitation, basmala et microphone : aucun fichier modifié.

## Audit de l'existant (avant modification)

Déjà présent et conservé : programme 7/15/30/60 jours ou date de fin, pages Hafs (604) confirmées une par une, partage égal des pages restantes, part du jour stable, ouverture de la page suivante, archives et reprise après interruption.

Manques constatés :

- aucune date pour les pages confirmées : ni rythme réel, ni jour manqué identifiable ;
- pas de jour de repos, de maximum quotidien, ni d'objectif en pages par jour ;
- date dépassée : « Objectif dépassé », sans suite proposée ;
- pas de plage de pages, de lecture de la veille, ni d'annulation d'une erreur ;
- aucun lien visible avec les révisions Hafiz ou Noor.

## Ce qui change

- **Objectif** : finir à une date, ou lire un nombre de pages par jour prévu. Jours sans lecture et maximum quotidien facultatifs.
- **Jours manqués** : par défaut, répartition jusqu'à la date. Au choix, rattrapage plus rapide (écart résorbé sur environ 7 jours). En « pages par jour », la date recule, sans dette.
- **Adaptation automatique** (désactivée par défaut) : à partir de 3 jours de lecture connus, la part du jour ne dépasse pas de plus de 20 % le rythme des jours lus (28 derniers jours). Au-delà, la date affichée recule ; elle se rapproche si la lecture reprend. La date choisie reste enregistrée.
- **Date réaliste proposée** selon le rythme réel, appliquée seulement par un appui.
- **Confirmation** : plage de pages, « hier » en cas d'oubli, annulation de la dernière confirmation (aujourd'hui ou hier).

Les 20 %, 7 jours et 28 jours sont des choix de prudence, pas des résultats scientifiques. Sans réglage personnel, les propositions sont celles de la r90.

## Khatm, Hafiz et Noor

| | Khatm | Hafiz | Noor |
|---|---|---|---|
| Mesure | pages lues, confirmées à la main | versets récités de mémoire, évalués | conseils à partir des deux |
| Écrit dans | ses propres clés | historique et FSRS | rien |

Le programme de lecture affiche les révisions Hafiz dues et celles situées dans les pages du jour, et conseille de commencer par elles si le temps manque : une révision dépend de sa date, une lecture se répartit. Noor rappelle la lecture du jour sur une ligne séparée. Écarté volontairement : compter une page lue comme révision, confirmer une page par la récitation, ou additionner les deux en un score. Un test vérifie que confirmer des pages ne modifie aucune donnée Hafiz.

## Données

`deen-khatm-goal-v1` (réglages) et `deen-khatm-log-v1` (jours et pages confirmées, 120 jours, 1 500 entrées au plus), sur l'appareil. Incluses dans la sauvegarde privée chiffrée et l'effacement. Endommagées, elles sont ignorées sans bloquer les pages. L'écriture est complète ou annulée.

## Limites

- L'écart et les jours manqués ne portent que sur les jours suivis depuis la r91. Un programme commencé avant n'affiche pas d'écart.
- Une sauvegarde faite avec la r91 et contenant ces réglages est refusée par une version antérieure (liste stricte de clés). Comportement existant, comme en r89.
- Le rythme dépend de ce que la personne confirme. Numérotation Hafs 604 pages seulement.
- Aucun essai sur téléphone réel. Textes EN, TR, DE, AR sans relecture native.
