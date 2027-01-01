# Parcours Hafiz et mémoire FSRS, r89 (1er janvier 2027)

> Défaut trouvé par ChatGPT sur les annotations anciennes : corrigé en r90, voir [HAFIZ-FSRS-R90.md](HAFIZ-FSRS-R90.md). Les passages ci-dessous sur les estimations enregistrées y sont mis à jour.

Branche `review/claude-hafiz-r89`, base exacte r88 [1858b11](https://github.com/demirerol35-max/Denn-one/commit/1858b11b3fdfda63294687649ca27dd2495f4d76). Ni fusion, ni signature, ni publication.

Non modifiés : `recitation-core.mjs`, moteur et modèles Tilawa, seuils, basmala, capture et protections du microphone de la r88, logo, design, historique enregistré.

## Constat de départ

L'application n'utilisait pas FSRS. Le calendrier existant est une suite fixe (1, 3, 7, 14, 30 jours) : un succès avance d'un cran, une erreur ramène au début. Il ne tient pas compte du retard réel, de la difficulté du verset, ni des récitations de plusieurs versets.

## Ce qui est ajouté

| Élément | Fichier | Rôle |
| --- | --- | --- |
| Formules | `hafiz-fsrs.mjs` | FSRS-6, paramètres publiés par défaut, en jours entiers, sans hasard |
| Mémoire | `hafiz-memory.mjs` | état par verset, calendrier au choix |
| Plan | `hafiz-memory-plan.mjs` | tableau, prévision, rattrapage, passages, consolidation |
| Affichage | `hafiz-memory-ui.mjs` | « Ma mémoire, verset par verset », cinq langues |

- **Calendrier au choix, classique par défaut.** Adaptatif vise 90 % de souvenir estimé, Adaptatif renforcé 95 %. Le choix est réversible : les dates adaptatives sont calculées à part, l'historique n'est jamais réécrit.
- **Un seul point d'application** : `checkedSnapshot` dans `hafiz-review-availability.mjs`. Semaine, séance du jour, toutes sourates, Noor, tableau de bord et rappels lisent donc les mêmes dates.
- **Passages** (adaptatif seulement) : les versets dus d'un même groupe de cinq se récitent d'une traite, sans glisser de verset jamais appris.
- **Rattrapage** : les plus fragiles d'abord, date estimée selon 5, 10, 20 ou 40 versets par jour. Aucune date n'est déplacée.
- **Consolidation** : pour une sourate achevée, reprise des groupes contenant les versets fragiles.

## Règles de notation

- Seuls comptent les résultats que les règles existantes jugent propres ou à refaire. Un résultat douteux ou non évalué ne change rien.
- À refaire = « Again » ; réussi = « Good » ; réussi mais déclaré difficile par l'élève = « Hard ». « Easy » n'est jamais attribué.
- Un jour compte une fois, avec son résultat le plus faible : répéter dix fois le même jour n'éloigne pas la révision.
- Après un échec non rattrapé, le verset reste dû le jour même.
- Un passage réussi renouvelle les versets déjà suivis. Une aide demandée dans un passage n'accuse aucun verset.
- Plafond de 60 jours entre deux révisions. C'est notre choix de prudence, pas une règle FSRS.
- À la première utilisation, les intervalles déjà gagnés dans le calendrier classique sont repris.

## Données

Deux clés locales nouvelles : `deen-hafiz-memory-v1` (estimations) et `deen-hafiz-schedule-v1` (choix). Elles suivent l'effacement de « Mes données » et la sauvegarde privée. Des estimations abîmées ou d'un autre historique sont ignorées et reconstruites ; elles ne bloquent ni une séance, ni une sauvegarde. Aucun envoi réseau.

## Preuves

- 540 révisions comparées à l'implémentation publique ts-fsrs 5.4.2 (licence MIT, données dans `tests/fixtures/fsrs-6-reference.json`) : mêmes valeurs à 1e-5 près, mêmes intervalles.
- Histoires aléatoires, historique plein (200 séances), contestation, retour à l'ancien calendrier, quota dépassé, sauvegarde, usage hors connexion après rechargement.

Simulation (`node scripts/hafiz-schedule-simulation.mjs`, 2 000 versets, un an) :

| Élève simulé | Calendrier | Révisions par verset | Échecs | Souvenir moyen |
| --- | --- | --- | --- | --- |
| oublie deux fois plus vite | classique | 16,7 | 6,0 % | 98,1 % |
| | adaptatif 90 | 11,7 | 10,0 % | 96,8 % |
| | adaptatif 95 | 15,2 | 5,9 % | 98,2 % |
| comme le modèle | classique | 16,0 | 4,2 % | 98,6 % |
| | adaptatif 90 | 10,1 | 7,7 % | 97,4 % |
| | adaptatif 95 | 13,4 | 4,7 % | 98,4 % |
| oublie deux fois moins vite | classique | 15,3 | 2,4 % | 99,1 % |
| | adaptatif 90 | 9,0 | 5,6 % | 97,9 % |
| | adaptatif 95 | 11,5 | 3,1 % | 98,7 % |

L'adaptatif demande moins de révisions, au prix d'un peu plus d'oublis au moment de réviser. Il ne fait pas « mieux mémoriser » à lui seul.

## Limites

- Ces élèves simulés suivent les formules du calendrier lui-même : la comparaison lui est favorable et ne prouve rien sur de vraies personnes.
- Les paramètres viennent de cartes de révision générales, pas de la récitation du Coran. L'affichage le dit dans les cinq langues.
- Une erreur du moteur de reconnaissance peut rapprocher une révision à tort ; contester l'erreur corrige l'estimation tant que la séance est dans l'historique (200 dernières séances, depuis la r90).
- Textes en turc, allemand et arabe à relire par des locuteurs natifs.
- Aucun essai sur un vrai téléphone.

## Décision pour Erol

Garder « classique » par défaut, et n'envisager l'adaptatif renforcé par défaut qu'après quelques semaines d'usage réel.
