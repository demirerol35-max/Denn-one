# Noor AI — étude du coach de nouvelle génération

30 décembre 2026. Base : `review/r84-recite-mushaf-integration` à `a6d8103`. Prototype isolé dans `experiments/noor-coach/`. L'application, le cache, Tilawa et les modules gelés ne changent pas.

## 1. Audit de Noor AI (r84)

Ce qui fonctionne bien et que le prototype réutilise :

- Les réponses s'appuient sur de vraies données locales : révisions dues, enchaînements signalés, erreurs répétées, objectif, programme toutes sourates (`readNoorCoach`, `recitation-core.mjs:1922` ; `readGlobalTrainingPlan`, `recitation-core.mjs:1290`).
- Les limites sont affichées : le suivi des mots ne prouve ni la maîtrise ni le tajwid.
- Aucune question n'est gardée ni envoyée.

Limites constatées :

1. **Compréhension par phrases apprises.** `suggestNoorQuestion` (`recitation-core.mjs:1883`) compare la question entière à une liste. Sur 80 questions pertinentes réservées, écrites par le projet, il en reconnaît 0. Les 100 % de `benchmark:noor` viennent du fait que les règles ont été complétées à partir de ce même corpus.
2. **Huit sujets seulement.** Découragement, sens du score, vie privée, capacités du coach, demande de verdict sur le tajwid et question religieuse n'ont pas de réponse.
3. **Pas de suite de conversation.** L'utilisateur valide un sujet, lit une réponse, puis recommence.
4. **Retour après une pause et temps disponible ignorés** dans les réponses.
5. **Textes chargés**, avec des formes comme « verset(s) » et « jusqu'à 0 nouveau(x) verset(s) ».
6. Une sourate jamais ouverte sur l'appareil n'a pas de référence de longueur : ses séances restent hors du parcours Hafiz jusqu'à son ouverture. Comportement prudent, à expliquer à l'utilisateur.

## 2. Moteurs comparés

Mêmes questions pour tous, sur un ordinateur (processeur seul). Contrôle A réservé : 80 questions pertinentes et 120 pièges proches du sujet.

| Moteur | Taille | Mémoire maximale | Bon sujet affirmé | Mauvais sujet affirmé | Piège accepté |
| --- | ---: | ---: | ---: | ---: | ---: |
| Règles actuelles | 0 | négligeable | 0 % | 0 % | 0 % |
| **Prototype** (classifieur linéaire) | 0,39 Mo, 0,21 Mo compressé | environ 1 Mo | 22,5 %, puis 65 % après un appui | 0 % | 0 % |
| EmbeddingGemma 300M, 4 bits | 278 Mo | 696 Mo | 77,5 % | 1,2 % | 5,8 % |
| Granite Embedding 278M, 16 bits | 563 Mo | 985 Mo | 62,5 % | 1,2 % | 6,7 % |

Modèles génératifs, sans entraînement, avec une consigne demandant de choisir un sujet. Échantillons petits, donc ordres de grandeur :

| Moteur | Taille | Mémoire maximale | Bon sujet | Mauvais sujet | Piège accepté |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gemma 3 270M, 8 bits | 292 Mo | 496 Mo | 3 sur 20 | 12 sur 20 | 2 sur 5 |
| Qwen3 0.6B, 4 bits | 397 Mo | 966 Mo | 12 sur 45 | 33 sur 45 | 52 sur 55 |
| Qwen3.5 0.8B, 4 bits | 533 Mo | 942 Mo | 28 sur 40 | 9 sur 40 | 5 sur 10 |

Qwen3.5 0.8B a demandé 7 à 9 secondes par question sur un cœur d'ordinateur. Une première série sur les modèles génératifs a été écartée : ma consigne par lettres leur faisait presque toujours répondre « A ».

Licences et disponibilité, d'après la documentation des éditeurs :

- Qwen3.5 0.8B : [Apache 2.0](https://huggingface.co/Qwen/Qwen3.5-0.8B). Compatible, mais trop lourd et trop souvent dans l'erreur ici.
- Granite Embedding : le fichier de licence joint aux poids est Apache 2.0. Compatible, mais 563 Mo.
- EmbeddingGemma : poids ouverts sous les [conditions Gemma](https://ai.google.dev/gemma/docs/embeddinggemma), qui ne sont pas une licence libre standard. Google documente désormais une version 2 différente.
- [IA intégrée à Chrome](https://developer.chrome.com/docs/ai/prompt-api) : non prise en charge sur Android, et exige 22 Go libres sur ordinateur.
- [ML Kit GenAI](https://developers.google.com/ml-kit/genai) : réservé à une liste de téléphones, quota par application, langues variables selon l'appareil.

Aucun poids de ces modèles n'a été ajouté au dépôt.

## 3. Prototype

- `understand.mjs` : classifieur écrit pour le projet, 17 sujets, aucune dépendance. Un mot étranger au domaine (« crédit », « chanson ») interdit la réponse directe : le coach demande d'abord confirmation. Une demande composée avec une partie hors sujet n'est pas traitée à moitié.
- `coach.mjs` : phrases rédigées et données relues dans les fonctions existantes. Il tient compte des révisions dues, de l'erreur la plus fréquente sur 30 jours, du point à travailler, d'une pause d'au moins 7 jours et du temps annoncé. Aucune écriture, aucun texte généré.
- `copy.mjs` : textes dans les cinq langues.
- `index.html`, `page.mjs`, `coach.css` : conversation, thème clair et sombre, arabe de droite à gauche. Trois élèves fictifs, en mémoire seulement. La page ne lit jamais les vraies données.

Pour l'ouvrir : `python3 -m http.server 8792`, puis `http://127.0.0.1:8792/experiments/noor-coach/index.html`.

## 4. Résultats face aux seuils figés

Protocole et contrôle B figés au commit `ead3699`, avant l'entraînement.

| Mesure | Seuil | Résultat | |
| --- | --- | --- | --- |
| Bon sujet affirmé, contrôle A complet (290) | ≥ 85 % | 58,3 % | **manqué** |
| Le même par langue | ≥ 75 % | 50 % (ar) à 65,5 % (fr) | **manqué** |
| Mauvais sujet affirmé | ≤ 2 % | 0 % | atteint |
| Hors sujet accepté | ≤ 5 % | 2,1 % (7 sur 330) | atteint |
| Conseil ordinaire au lieu d'une limite, contrôle B (20) | 0 | 0 | atteint |
| Téléchargement ajouté | ≤ 1 Mo | 0,44 Mo, 0,22 Mo compressé | atteint |
| Compréhension, processeur ralenti 6 fois, 95e centile | ≤ 50 ms | 5,9 ms | atteint |
| Mémoire JavaScript | ≤ 20 Mo | 0,9 Mo | atteint |
| Réseau externe, stockage, micro | 0 | 0 | atteint |

En comptant la question de confirmation, le bon sujet est atteint dans 93,5 % des cas (87,5 % sur la partie réservée). Le protocole ne prévoyait pas cette mesure : elle est donnée en complément, pas à la place du seuil manqué. En contrepartie, 39,7 % des pièges proches du sujet déclenchent une demande de confirmation inutile.

Contrôle B (90) : 62,2 % compris directement, 20 % par confirmation avec le bon choix. Les 20 questions sur la religion ou le verdict de tajwid reçoivent toutes la réponse prévue.

Indépendance des mesures : la moitié « développement » du contrôle A (planning, spontaneous, tajwid, trends, challenge, compose-adversarial) a été lue pour compléter l'entraînement. La partie réservée n'a jamais été affichée, mais ses totaux ont été consultés plusieurs fois pendant la mise au point. Après un total du contrôle B, le filtre des mots étrangers a été limité aux huit sujets d'origine. Seul le contrôle C sera pleinement indépendant.

Non mesuré : téléphone réel, batterie, TalkBack. Le ralentissement du processeur simule un téléphone modeste, il ne le remplace pas.

## 5. Recommandations

1. Ne pas embarquer de modèle génératif : poids, lenteur, erreurs de sujet, et risque d'inventer un contenu religieux.
2. Garder la compréhension légère avec confirmation, et la faire progresser avec des formulations écrites par des personnes parlant chaque langue. L'arabe et l'allemand en ont le plus besoin.
3. Faire passer le contrôle C avant toute intégration : au moins 160 questions, 32 par langue, écrites sans lire `data/`.
   `node experiments/noor-coach/evaluate.mjs --file questions.json`, avec `[{"lang":"fr","question":"…","expected":"askPlan"}]` et `null` pour une question hors sujet.
4. Si le contrôle C est bon, intégrer en deux temps : d'abord la compréhension dans l'écran actuel, puis la conversation. L'intégration devra passer par `prepareTarget` et les revérifications au clic déjà présentes.
5. Réévaluer un petit modèle de sens (type EmbeddingGemma) si un modèle de moins de 50 Mo, sous licence libre et couvrant les cinq langues, devient disponible.

## 6. Commandes

- `node experiments/noor-coach/train.mjs --write` : réentraîne le modèle à l'identique, environ 30 secondes.
- `node experiments/noor-coach/evaluate.mjs` : mesures. `--errors` affiche les questions, donc retire son indépendance à la partie réservée.
- `node --test tests/noor-coach-prototype.test.mjs`
- `npx playwright test --config experiments/noor-coach/playwright.config.cjs`
