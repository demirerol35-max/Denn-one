# Noor AI et l’apprentissage de la récitation

## Ce que propose la V278

Ouvrir **Récite toi-même → Noor AI**. Le coach s'appuie sur le passage chargé, les séances personnelles compatibles, les priorités de révision et le ressenti. Les quatre questions permettent de consulter le travail du jour, une méthode d’entraînement, l’aide au suivi du micro et une leçon de prononciation. Le choix reste en mémoire pendant la consultation. Le programme utilise des règles et des phrases rédigées en français, anglais, turc, allemand et arabe. Aucun modèle génératif n’est chargé.

L'exercice proposé est vérifié de nouveau lors de sa préparation. Le microphone reste éteint jusqu'à la demande de l’utilisateur. Les conseils pédagogiques ne modifient ni les notes ni le calendrier. Les indicateurs acoustiques décrivent le signal du micro, sans établir la justesse religieuse de la récitation.

## Références de la leçon sur la ghounna

Vérification documentaire du 18 décembre 2026. La leçon concerne le nūn et le mīm portant une chadda. Les deux exemples sont des extraits. Les boutons ouvrent les versets entiers par le lecteur de l’application, qui requiert le texte disponible sur l’appareil ou sa récupération habituelle.

| Point enseigné | Source contrôlée |
| --- | --- |
| Résonance nasale des deux lettres avec chadda | Al-Jamzūrī, Tuḥfat al-aṭfāl, section حكم النون والميم المشددتين, [texte arabe](https://www.islam.ms/ar/تحفة-أطفال-تجويد-قرآن) |
| Deux temps et exemples | [Quranpedia, chapitre sur le nūn et le mīm géminés, p. 97](https://quranpedia.net/book-attachment/20821/78803#page=97) |
| Pointe de la langue, lèvres et résonance nasale | [Quranpedia, articulation des lettres, p. 39 et suivantes](https://quranpedia.net/book-attachment/18310/76812#page=39) et [Muʿallim al-tajwīd, p. 83](https://quranpedia.net/book/279/1/83) |
| Mots en contexte | [An-Nās 114, verset 1](https://quran.com/114/1) et [An-Nabaʾ 78, verset 1](https://quran.com/78/1) |

Le temps s’apprend avec un enseignant en fonction du rythme de récitation. Aucune durée fixe en millisecondes n'est appliquée à la voix. Faire relire les explications et les cinq traductions par un enseignant qualifié avant diffusion pédagogique à grande échelle.

## Étude d'une conversation locale facultative

Les pistes ci-dessous ont été examinées sur documentation. Aucun modèle, poids, SDK ou service payant supplémentaire n'est intégré.

| Piste | Utilisation envisageable | Points à vérifier |
| --- | --- | --- |
| [LiteRT-LM](https://developers.google.com/edge/litert-lm/overview) | Prototype Android autonome, même jeu de questions pour évaluer ensuite Web et iOS | Licence séparée des poids, prise en charge des cinq langues par le modèle retenu, espace, mémoire et énergie sur téléphone |
| [ML Kit Prompt API](https://developers.google.com/ml-kit/genai/prompt/android) | Comparer un modèle fourni par le système Android sur les appareils compatibles | Vérifier la disponibilité au moment de la demande, le téléchargement préalable et la couverture par langue |
| [Foundation Models](https://developer.apple.com/documentation/foundationmodels/detecting-available-apple-foundation-models) | Étude d’un client Apple natif avec modèle local disponible | Nécessite une intégration native et des contrôles de disponibilité. La PWA actuelle garde son parcours guidé. |

### Prototype recommandé

1. Conserver les quatre questions et les réponses locales comme base accessible à tous. Tester d’abord la classification d’une question libre dans un petit ensemble d’intentions, dont « hors périmètre ». Permettre à l’utilisateur de confirmer le sujet reconnu.
2. Fournir au modèle uniquement la question saisie volontairement. Le code de l’application conserve le choix des versets, les références, les priorités, les notes et les citations. Aucun accès du modèle aux enregistrements, au compte, aux fichiers de sauvegarde ou aux notes d’enseignant.
3. Rejeter toute sortie hors liste. Les questions juridiques ou religieuses non couvertes sont renvoyées vers un enseignant. Garder les formulations et exemples validés dans l’application. Un échec, un appareil incompatible ou une langue indisponible ramènent aux questions guidées sans basculement réseau.
4. Si un modèle doit être distribué, valider sa licence et son empreinte avant installation volontaire, afficher la taille, permettre l’annulation et l’effacement. Ne pas le garder chargé pendant Tilawa. Vérifier en mode avion après redémarrage.
5. Mesurer par langue le taux de classement correct et les réponses hors périmètre, la latence à froid et à chaud, la mémoire maximale et l’impact sur la récitation. Comparer avec le parcours guidé sur les mêmes questions et appareils. Documenter les résultats avant toute activation.


## V282 — saisie facultative d'une question courte
Le champ local rapproche une formulation entière (variantes explicites en FR/EN/TR/DE/AR, accents et vocalisation normalisés) de l'un des quatre sujets guidés. Le sujet est affiché avant confirmation ; seule cette confirmation ou le choix direct d'une question ouvre la réponse rédigée. Les questions inconnues, composites ou hors périmètre n'obtiennent pas de réponse inventée. Le texte est effacé après recherche et lors de la fermeture ou de la reconstruction du panneau ; aucune sauvegarde, transmission, demande micro ou moteur génératif. Une question libre arbitraire reste hors périmètre. Ce premier prototype déterministe sert de référence pour une éventuelle classification par modèle local.


## V284 — progression et difficultés personnelles
Deux nouveaux sujets guidés et saisis dans les cinq langues. La progression compte uniquement les tentatives personnelles évaluées compatibles avec le passage de la sourate chargée et compare les scores des séances comparables, sans transformer le score en preuve de maîtrise. La difficulté confirmée reste consultable même si une autre priorité (révision due) est proposée en premier. Une réussite ciblée propre ultérieure désactive ce signalement historique ; une nouvelle difficulté peut le réactiver. Le bouton de reprise relit le résultat courant avant de préparer le verset en mémorisation, sans ouvrir le micro. Aucune saisie conservée ni note modifiée. Les six questions restent déterministes et ne constituent pas une conversation générative.


## V285 — calendrier Hafiz et priorité globale
Deux questions supplémentaires mettent en relation Noor AI, les échéances Hafiz et le programme des sourates. Le résumé des sept jours distingue les révisions connues dues (y compris les retards) des échéances futures, sans avancer le calendrier ni annoncer une couverture complète des références. Seule la première révision due est proposée à la préparation. La priorité globale utilise le programme existant et signale les références manquantes ; une autre sourate est ouverte sur action explicite, puis le texte doit être chargé avant la préparation. La date et l'exercice sont revérifiés au clic. Aucune activation du microphone, modification des scores, nouvelle donnée enregistrée ou transmission. Huit sujets déterministes sont disponibles.


## V286 — formulations polies et fautes de frappe
Les phrases exactes restent le socle. Le champ accepte quelques marqueurs de politesse explicites en début/fin de question dans les cinq langues. Un seul mot substantiel (au moins cinq lettres dans les deux formes, même script latin ou arabe) d'une phrase entière peut comporter une insertion, suppression, substitution ou transposition adjacente. Seules les questions à sujet unique sont proposées ; une approximation ambiguë, une question composite, une faute sur un mot court ou un sujet inconnu ne déclenche pas de réponse. Le libellé « sujet probable » demande une confirmation, révoquée dès nouvelle saisie. Aucune conversation générative, conservation de texte ou requête réseau. Les questions libres sur des sujets non couverts restent hors périmètre.


## Évaluation comparative locale — 19 décembre 2026 (laboratoire, application V286 inchangée)

### Corpus et reproductibilité
- `npm run benchmark:noor` : 140 questions synthétiques rédigées pour le projet, 28 par langue, réparties en 40 libellés guidés, 20 variantes, 40 reformulations inédites et 40 questions hors sujet. Huit intentions autorisées. Le corpus est public et non représentatif d'un usage réel ; remplacer/compléter par une recette indépendante consentie avant déploiement.
- `npm run benchmark:noor -- --questions` : exporter les questions avec identifiants neutres, sans famille ni étiquette attendue. Ne fournir au modèle ni le fichier d'évaluation étiqueté, ni les réponses attendues. `npm run benchmark:noor -- --predictions /chemin/prive/predictions.json` : tableau d'objets `{id,topic}`, topic = identifiant autorisé ou null pour l'abstention. Rejette les identifiants manquants, réutilisés, étrangers et les sorties libres. Les rapports n'incluent pas le texte.
- `npm run benchmark:noor:prototype` : expérimentation en Node sans dépendance, modèle de plus proches voisins (caractères et mots pondérés). 191 exemples d'entraînement synthétiques issus des formulations V286 et négatifs distincts ; seuils calibrés sur 65 autres questions, puis mesure sur le corpus figé de 140. Aucun contenu, modèle ou appel réseau ajouté au client.

| Mesure (corpus synthétique figé) | Règles V286 | Prototype local (non activé) |
| --- | ---: | ---: |
| Intentions correctement reconnues, sur 100 questions pertinentes | 60 | 63 |
| Reformulations inédites reconnues, sur 40 | 0 | 3 |
| Mauvais sujet, sur 100 | 0 | 0 |
| Questions hors sujet acceptées à tort, sur 40 | 0 | 7 |
| Questions hors sujet correctement refusées, sur 40 | 40 | 33 |

Le seuil (similarité 0,45, marge 0,30) a été retenu sur le corpus de développement distinct avec 3/40 questions pertinentes reconnues et 0/25 hors sujet acceptées. L'évaluation figée révèle ensuite les sept faux rapprochements. **Prototype refusé pour production ; aucune activation.** Ne pas recalibrer sur ce corpus puis réutiliser ses mesures comme évaluation indépendante. Ce résultat porte uniquement sur l'intention textuelle et ne démontre ni précision acoustique, ni validité religieuse, ni performance sur téléphone.

### Prochaine expérimentation : représentations sémantiques multilingues locales
Sources techniques consultées le 19 décembre 2026 :
- [paraphrase-multilingual-MiniLM-L12-v2, fiche du modèle](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) : candidat de représentation sémantique multilingue ; licence Apache-2.0 affichée. [Fichiers ONNX](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2/tree/main/onnx) : une variante quantifiée ARM64 est listée à environ 118 MB pour les poids seuls. Vérifier opérateurs, taille complète, provenance et licence de la révision retenue ; ne pas présumer compatibilité Android/iOS ou qualité dans les cinq langues.
- [multilingual-e5-small, fiche du modèle](https://huggingface.co/intfloat/multilingual-e5-small) : candidat alternatif, vecteurs de taille 384 et licence MIT affichée. [Répertoire ONNX](https://huggingface.co/intfloat/multilingual-e5-small/tree/main/onnx) : un fichier int8 prévu pour AVX512 est listé ; ne pas l'assimiler à un fichier mobile ARM compatible.
- [ONNX Runtime Mobile](https://onnxruntime.ai/docs/get-started/with-mobile.html) : piste client natif Android et iOS. [Transformers.js, ressources locales](https://huggingface.co/docs/transformers.js/custom_usage) : piste Web, configuration explicite sans récupération distante des modèles et avec fichiers WASM locaux.

Ne pas télécharger ni intégrer les poids avant vérification de leur empreinte, de la licence, des dépendances et d'une installation volontaire. Le modèle proposé ne doit retourner qu'une intention parmi huit ou l'abstention ; toute réponse reste sourcée et confirmée par l'utilisateur. Mesurer les faux rapprochements sur un nouveau corpus indépendant, la mémoire, la latence et le fonctionnement en mode avion sur les appareils physiques. Aucun poids téléchargé ni modèle neuronal exécuté ici, aucun service payant ni recours réseau introduit dans l'application.


### Banc d'évaluation des vecteurs sémantiques (application V286 inchangée)

Le laboratoire dispose maintenant d'un protocole indépendant de l'encodeur choisi :

1. `npm run --silent benchmark:noor:semantic -- --inputs > /chemin/prive/noor-inputs.json`
   produit les 396 textes synthétiques (191 entraînement, 65 calibration, 140 évaluation), des identifiants neutres et une empreinte SHA-256 du paquet. Aucune étiquette, aucun découpage ni aucune réponse attendue dans l'export.
2. Exécuter un encodeur local **préalablement audité**, en mode hors connexion, sur ces textes seulement ; ne pas lui fournir les fichiers étiquetés. Utiliser une configuration identique pour tous les textes, et conserver la révision, la licence, les empreintes des fichiers réellement utilisés et la méthode d'encodage. Formater sa sortie comme ci-dessous. Le champ `artifactSha256` est une déclaration de provenance, non une vérification automatique des poids.
3. `npm run --silent benchmark:noor:semantic -- --vectors /chemin/prive/noor-vectors.json`
   normalise les vecteurs, compare leurs similarités cosinus avec les exemples d'entraînement et conserve les règles V286 prioritaires. Une classe négative est en concurrence avec les huit intentions ; en cas de doute, l'outil s'abstient. Le seuil et la marge sont choisis uniquement sur la calibration, sans adapter les seuils à l'évaluation figée.

Format d'échange (exemple de structure incomplet : un seul vecteur sur les 396 attendus, empreintes fictives) :

```json
{
  "version": 1,
  "inputSha256": "empreinte exacte indiquée dans noor-inputs.json",
  "model": {
    "id": "organisation/nom-du-modele",
    "revision": "revision hexadecimale immuable de 40 ou 64 caracteres",
    "artifactSha256": "SHA-256 hexadecimale du manifeste ou de l'artefact audite",
    "encoder": "identifiant-de-la-configuration-d-encodage",
    "dimension": 3
  },
  "vectors": [
    { "id": "x00001", "vector": [0.12, -0.43, 0.81] }
  ]
}
```

Entrée bornée à 32 Mio, dimension comprise entre 2 et 2048, couverture exacte des identifiants, vecteurs finis non nuls, empreinte du corpus correspondante. Le rapport contient des mesures par langue et par famille, sans question recopiée. La candidature ne passe le filtre du corpus que si elle améliore les règles sans aucune erreur de sujet ni acceptation hors périmètre sur les deux ensembles. Même en cas de réussite, `activationAllowed` reste faux. Exiger une recette sur d'autres questions inédites (sans réoptimiser sur le holdout), la vérification des licences et un essai physique avant une intégration.

Les tests emploient des vecteurs synthétiques artificiels, dont des cas parfaits fabriqués à partir des étiquettes, **uniquement pour vérifier le calcul et la logique de rejet**. Ils ne constituent pas une mesure de la qualité d'un modèle neuronal. Aucun encodeur neuronal ni ses poids n'ont été exécutés ou intégrés dans cette étape. Il reste à obtenir les vecteurs d'un candidat réel, à les évaluer, puis à mesurer le coût sur Android et iOS.
