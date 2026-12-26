# Noor Dev AI — point de reprise

Snapshot vérifié le 26 décembre 2026 ; toujours contrôler le HEAD et les workflows réels avant de reprendre. Branche de travail observée : `review/noor-live-mushaf-v315`. Ne pas fusionner main ou publier une version sans autorisation.

## État connu

- Code de référence observé : [0416ea1](https://github.com/demirerol35-max/Denn-one/commit/0416ea1984fee5d16e4d9317ee6058545201bc4d) (audit A4).
- A1–A3 : corrections transport/verrou d'écran implantées dans [fd83c7b](https://github.com/demirerol35-max/Denn-one/commit/fd83c7b97a1fb29478c9a24238ae31391f80e2ca). Bilan incomplet en cas d'échec du drain Web : [94bb029](https://github.com/demirerol35-max/Denn-one/commit/94bb029c3b997bf124e54ce0ba7dd7c785ce0caa).
- A4 : le plein écran attend le micro prêt ; 27 tests locaux ciblés réussis. À l'instant du contrôle, six workflows sur huit du commit 0416ea1 ont réussi, y compris [régression complète](https://github.com/demirerol35-max/Denn-one/actions/runs/51982707292) et [récitation intelligente](https://github.com/demirerol35-max/Denn-one/actions/runs/51982707284). Accueil encore en cours, [Android](https://github.com/demirerol35-max/Denn-one/actions/runs/51982707245) en file d'attente. Actualiser le statut avant toute livraison.
- Aucune validation physique R01–R14 nouvellement constatée. Ne pas annoncer de précision vocale, Warsh qualifié, certification ou version prête à publier.

## Reprendre ici

1. Vérifier les workflows et traiter tout échec éventuel. Comparer les branches si une autre avance en parallèle.
2. **A5 : réseau muet/connexion très faible.** Reproduire une navigation de coquille non versionnée avec réponse réseau suspendue plus de 5 s et cache valide. Corriger le repli borné sans accepter de mélange de révisions ni mettre en cache des données privées. Lire `service-worker.js`, `tests/web-shell-version.test.mjs`, `tests/offline-shell.spec.cjs`. Vérifier réseau lent, hors ligne et mise à jour concurrente.
3. A6 : préférence mode léger mémorisée, portée clairement affichée, mémoire sur appareil à mesurer. A7 : inventaire d'origines CSP puis durcissement avec traces vérifiées. A8 : question micro Noor AI dans les cinq langues, sans toucher aux suites gelées. A9 : éviter double lecture réseau de la référence après vérification d'intégrité.
4. Recette privée physique S25 Ultra, iOS et Android d'entrée de gamme : suivre `docs/recitation-launch-acceptance.md` et `docs/BETA-ACCEPTANCE.md`. Aucune publication avant les conditions satisfaites.

## Localiser rapidement

| Sous-système | Points d'entrée |
|---|---|
| Capture | `recitation-capture.mjs`, `native-recitation.mjs`, bridge Android |
| Mushaf libre | `recitation-live-panel.mjs`, `recitation-live-mushaf.mjs`, contrôleur dans `vision.html` |
| Noor AI et scores | `recitation-core.mjs`, `recitation-i18n.mjs`, tests et références gelées |
| Hors ligne | `service-worker.js`, `recitation-v251-prep.mjs` |
| Audit et recette | `experiments/noor-live-mushaf/README.md`, `docs/recitation-launch-acceptance.md` |

Les règles du projet restent dans `AGENTS.md`. Mettre à jour cette fiche à chaque jalon ou blocage important ; rester bref, indiquer uniquement des résultats vérifiés et l'action suivante.
