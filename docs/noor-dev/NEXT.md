# Noor Dev AI — point de reprise

Snapshot vérifié le 26 décembre 2026 ; toujours contrôler le HEAD et les workflows réels avant de reprendre. Branche de travail observée : `review/noor-live-mushaf-v315`. Ne pas fusionner main ou publier une version sans autorisation.

## État connu

- Base : [9b1cdf6](https://github.com/demirerol35-max/Denn-one/commit/9b1cdf6a3b826ddf485fae19cdb3f6653d57fe93) (A5). Coran hors ligne : 39 scénarios Chromium réussis, dont le nouveau test de mise à jour. Régression complète et récitation intelligente : 973/975, mêmes deux assertions obsolètes de format du cache. Correction ci-dessous.
- A1–A3 : corrections transport/verrou d'écran implantées dans [fd83c7b](https://github.com/demirerol35-max/Denn-one/commit/fd83c7b97a1fb29478c9a24238ae31391f80e2ca). Bilan incomplet en cas d'échec du drain Web : [94bb029](https://github.com/demirerol35-max/Denn-one/commit/94bb029c3b997bf124e54ce0ba7dd7c785ce0caa).
- A4 : le plein écran attend le micro prêt ; 27 tests locaux ciblés réussis et les huit workflows du commit 0416ea1 ont réussi.
- A5 : cache de coquille immuable, priorité aux fichiers installés, délai de 3 s pour les en-têtes réseau en cas de manque, activation différée jusqu'à la fermeture des anciennes pages. Génération de stockage `deen-one-shell-v335-r2`, version publique V335 et candidat gelé inchangés. 49 tests Node et 4 tests Python initiaux réussis. Les deux tests de version obsolètes utilisent désormais `shellStamp`, sans modifier les seuils ni le moteur ; ces tests sont intégrés au plan Dev AI. Reproduction 125/127, puis 178/178 tests Node ciblés. Vérifier la nouvelle CI et la recette physique.
- Aucune validation physique R01–R14 nouvellement constatée. Ne pas annoncer de précision vocale, Warsh qualifié, certification ou version prête à publier.

## Reprendre ici

1. Vérifier les workflows et traiter tout échec éventuel. Comparer les branches si une autre avance en parallèle.
2. **A6 :** préférence mode léger mémorisée, portée clairement affichée, mémoire sur appareil à mesurer. A7 : inventaire d'origines CSP puis durcissement avec traces vérifiées. A8 : question micro Noor AI dans les cinq langues, sans toucher aux suites gelées. A9 : éviter double lecture réseau de la référence après vérification d'intégrité.
3. Recette privée physique S25 Ultra, iOS et Android d'entrée de gamme : suivre `docs/recitation-launch-acceptance.md` et `docs/BETA-ACCEPTANCE.md`. Aucune publication avant les conditions satisfaites.

## Localiser rapidement

| Sous-système | Points d'entrée |
|---|---|
| Capture | `recitation-capture.mjs`, `native-recitation.mjs`, bridge Android |
| Mushaf libre | `recitation-live-panel.mjs`, `recitation-live-mushaf.mjs`, contrôleur dans `vision.html` |
| Noor AI et scores | `recitation-core.mjs`, `recitation-i18n.mjs`, tests et références gelées |
| Hors ligne | `service-worker.js`, `recitation-v251-prep.mjs` |
| Audit et recette | `experiments/noor-live-mushaf/README.md`, `docs/recitation-launch-acceptance.md` |

Les règles du projet restent dans `AGENTS.md`. Mettre à jour cette fiche à chaque jalon ou blocage important ; rester bref, indiquer uniquement des résultats vérifiés et l'action suivante.
