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

### Lanceur d'encodeur local (laboratoire uniquement)

`scripts/noor-semantic-encode.py` accepte les deux candidats documentés, dont
les fiches de modèle indiquent un encodeur BERT à 384 dimensions. Paramètres
distincts : MiniLM, texte non préfixé et plafond de 128 jetons ; E5, préfixe
`query: ` pour chaque texte de la comparaison symétrique et plafond de 512 jetons.
Pour chaque lot, le lanceur calcule la moyenne des représentations des jetons
non rembourrés et normalise le résultat. Un dépassement de longueur est bloquant
(plutôt qu'une troncature silencieuse). Exécution sur CPU, float32, limite de taille
de lot et de nombre de threads. Il n'est ni inclus dans l'APK ni ajouté au Web.

Sources de l'implémentation (consultées le 19 décembre 2026) :
[MiniLM](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2),
[E5](https://huggingface.co/intfloat/multilingual-e5-small),
[configuration MiniLM](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2/blob/main/config.json),
[configuration E5](https://huggingface.co/intfloat/multilingual-e5-small/blob/main/config.json),
[Transformers hors connexion](https://huggingface.co/docs/transformers/installation),
[chargement des poids](https://huggingface.co/docs/transformers/main_classes/model),
[Tokenizers par lots](https://huggingface.co/docs/tokenizers/python/latest/quicktour.html).

#### Recette réelle à réaliser sur un poste de laboratoire
- Choisir une révision immuable et vérifier indépendamment sa licence et les
  SHA-256 des trois fichiers nécessaires (`config.json`, `tokenizer.json`,
  `model.safetensors`). Les répertoires publiés listent le poids Safetensors
  d'environ 471 Mo pour chacun ; prévoir aussi l'espace pour la copie de contrôle
  temporaire et la mémoire CPU. Cette taille n'est pas celle d'un futur modèle mobile.
- Préparer un environnement Python isolé avec les versions CPU **revues et
  verrouillées** de PyTorch, Transformers, Tokenizers et Safetensors. Conserver
  leurs versions/hashes dans le dossier de recette. Le script ne les installe pas
  et ne télécharge rien. Aucun runtime ML n'est nécessaire pour les tests unitaires.
- Préparer hors du dépôt un manifeste JSON dont l'empreinte est approuvée
  indépendamment du répertoire local. Exemple de forme (les chaînes entre chevrons
  sont des valeurs à renseigner, pas des empreintes validées) :

```json
{
  "version": 1,
  "modelId": "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
  "revision": "<revision immuable hexadecimale>",
  "license": "Apache-2.0",
  "files": {
    "config.json": "<sha256>",
    "tokenizer.json": "<sha256>",
    "model.safetensors": "<sha256>"
  }
}
```

  Pour E5, utiliser `intfloat/multilingual-e5-small` et la licence déclarée
  `MIT`, après vérification. La révision doit être composée de 40 ou
  64 caractères hexadécimaux, et chaque SHA-256 de 64. Aucun manifeste approuvé
  ni poids réel n'est fourni par ce commit. Ne pas fabriquer une empreinte sur
  des fichiers non contrôlés puis la présenter comme preuve de provenance.

```sh
npm run --silent benchmark:noor:semantic -- --inputs > /chemin/prive/noor-inputs.json
python3 scripts/noor-semantic-encode.py \
  --inputs /chemin/prive/noor-inputs.json \
  --model-dir /chemin/prive/modele \
  --manifest /chemin/prive/manifest.json \
  --manifest-sha256 EMPREINTE_APPROUVEE \
  --verify-only
```

  Si ce contrôle réussit, **couper le réseau au niveau du système**, puis répéter
  la commande sans `--verify-only`, en redirigeant la sortie vers
  `/chemin/prive/noor-vectors.json`. Le lanceur impose également les drapeaux
  hors connexion avant les imports ML, charge exclusivement les trois fichiers
  hachés dans un répertoire temporaire privé et ne charge que la classe BERT
  standard et Safetensors (pas de poids pickle ni code distant). Le contrôle
  de la licence et de la provenance reste de la responsabilité du laboratoire.
  Les drapeaux hors connexion ne remplacent pas une isolation réseau système.
  Ne pas transmettre de données personnelles à ce protocole.

```sh
npm run --silent benchmark:noor:semantic -- --vectors /chemin/prive/noor-vectors.json
```

- Le rapport agrégé et les temps de chargement/encodage affichés sur stderr
  permettent de comparer les deux exécutions CPU. Ne pas interpréter ces durées
  comme une mesure de latence ou d'autonomie d'un téléphone. Conserver les rapports
  de laboratoire séparés de l'application ; la mesure indépendante reste nécessaire.
- Tests du contrat du lanceur :
  `python3 -m unittest discover -s tests -p noor_semantic_encoder_test.py`.
  La CI les exécute sans bibliothèque ML ni téléchargement de modèle. Les
  fichiers de test sont volontairement factices ; le parcours neuronal complet
  n'a pas été exécuté dans cet environnement (poids et dépendances absents).



## V287 — bilan de récitation et reprise comparable

Dans **Récite toi-même → Noor AI → Est-ce que je progresse ?**, le coach présente
les séances personnelles évaluées de la sourate chargée sur les sept derniers jours,
le nombre de jours distincts d'activité et les réussites de versets en mémorisation
sans aide. Une réussite est comptée une seule fois par verset et par jour, selon
les règles existantes de l'objectif quotidien ; une séance partielle peut compter
comme activité sans être comptée comme réussite. Les séances de lecture, enseignant,
interrompues, non évaluées, futures ou incompatibles avec la référence chargée ne
sont pas comptées. La fenêtre utilise les jours calendaires locaux de fin de séance
et l'historique disponible sur l'appareil (maximum 200 séances enregistrées).
Ces données ne mesurent ni la foi, ni la maîtrise définitive, ni la justesse du tajwid.

Lorsque la dernière séance personnelle compatible a été évaluée sans aide, le bouton
**Préparer le même passage** reprend son intervalle évalué et son mode. Pour un
examen de continuation, le verset repère est conservé et n'entre pas dans l'intervalle
évalué. Une nouvelle sélection aléatoire n'est pas effectuée ; le passage est connu
lors de la reprise, ce qui ne reproduit pas l'effet de surprise d'un examen aléatoire.
Les résultats restent des indicateurs de suivi et non des preuves de maîtrise.
Avant préparation, le coach relit le dernier résultat et refuse une proposition
périmée. Le microphone ne démarre que si l'utilisateur le demande ensuite. Aucune
nouvelle donnée persistée, aucune note modifiée, aucune transmission. Traductions
dans les cinq langues. Aucun modèle neuronal intégré.

## V288 — Choisir un verset à retravailler

Dans « Quelles sont mes difficultés ? », Noor AI propose jusqu’à trois versets
de la sourate chargée. Pour chaque verset, il indique le type de signalement
le plus fréquent et le numéro du mot le plus souvent associé à ce type.
Les deux compteurs peuvent différer si la position varie entre les séances.
La position donnée par le suivi reste indicative, notamment pour un ajout ou
un passage sauté. Elle ne permet pas de juger la prononciation.

Une séance compte une seule fois par type et par position. Une réussite
complète en mémorisation sur un verset isolé, sans aide ni signalement,
écarte du classement les signalements antérieurs pour ce verset. Si la
difficulté revient, sa fréquence repart des nouvelles séances. Le bouton de
chaque verset revérifie la proposition avant de préparer la mémorisation.
Il laisse le microphone éteint et conserve les résultats enregistrés.

## V289 — Du signalement à l'exercice ciblé

Pour chacun des versets proposés dans « Quelles sont mes difficultés ? »,
l'apprenant peut afficher à sa demande les mots autour du repère indiqué.
Le texte provient exclusivement des segments de l'édition déjà chargée
dans l'interface d'entraînement. Les espaces, signes et segments d'origine
sont conservés ; la position est mise en évidence sans déduire une erreur
de prononciation. Si le texte et les coordonnées disponibles ne correspondent
pas, aucun extrait n'est inventé. Un seul extrait est ouvert à la fois.

Pour un signalement de type passage sauté sur un verset autre que le
premier de la sourate, l'apprenant peut aussi préparer un examen de
continuation. Le verset précédent sert d'amorce et seul le verset cible
est évalué. Le choix reste facultatif et la proposition est revérifiée au
clic. La préparation, le changement de sujet et le démarrage d'une
récitation ferment les extraits. Aucun enregistrement audio supplémentaire,
aucun téléchargement de données ni changement des résultats existants.
Les commandes d'aperçu et de préparation sont disponibles dans les cinq
langues.

## V290 — Actualiser le conseil après un enchaînement réussi

Un examen de continuation complet, sans aide ni signalement (y compris les
signalements incertains), avec tous les mots suivis et un score de 100 %,
écarte du classement Noor les anciens signalements de passage sauté au verset
qui suit immédiatement le repère. Même sur un examen de plusieurs versets,
seul cet enchaînement ciblé est concerné. Les autres types de signalements et
les difficultés des autres versets restent disponibles ; les nouvelles
difficultés repartent des nouvelles séances. Un examen ordinaire, interrompu,
partiel, aidé, futur ou une tentative chevauchant chronologiquement la séance
de difficulté ne suffit pas à retirer la priorité.

L'historique, les résultats et le calendrier Hafiz ne sont pas modifiés.
Le recalcul utilise les résultats locaux déjà disponibles, sans microphone
automatique ni réseau. Une réussite de suivi ne constitue pas une attestation
de maîtrise ni une validation du tajwid.

## V291 — Première étape de l'audit indépendant V289 : décisions prudentes

`classifyAttempt` centralise les décisions de suivi. Un mot non observé n'est
pas une faute prouvée. Le seuil provisoire de 10 % de mots non observés rend
une séance non concluante (sauf indice explicite) et évite la perte ou
l'avancement des acquis sur cette base. Une seule alerte distincte non
corroborée, une autocorrection ou un doute donne « à vérifier », sans remise
à zéro. Une alerte répétée dans une séance antérieure comparable après la
dernière réussite, ou plusieurs positions distinctes avec une couverture
suffisante, déclenche une révision ; seuls les versets signalés peuvent
perdre leur validation de bloc. Les indices restent une aide explicite
sur la plage, faute de coordonnées d'indices conservées dans l'historique.

Dans l'historique, le détail distingue mots suivis et non observés.
L'apprenant peut contester ou rétablir un signalement personnel (hors
enseignant), sans transformer sa déclaration en vérité acoustique.
La contestation conserve le signalement original et le score, est
conservée dans les sauvegardes privées et l'écarte des conseils ciblés
calculés à partir des événements. Les checkpoints déjà écrits (Hafiz,
échéances et enchaînements) ne sont pas recalculés rétroactivement :
ils peuvent contenir des progrès dont les séances ont été évincées.
Une restauration sûre des échéances affectées sera un chantier distinct.
Le seuil de couverture et la logique de révision restent à valider sur
de vraies récitations. Le test de parité ref-v2 intégral est également à faire.

Les anciennes assertions qui exigeaient une remise à zéro après un unique
signalement peu couvert sont remplacées par des vérifications du maintien
du niveau ; des tests supplémentaires imposent le retrait ciblé en cas de
difficulté corroborée, la contestation réversible et la préservation des
données brutes. Ni l'acoustique ni le tajwid ne sont validés par ces tests.


## Après V335 — formulations spontanées (branche expérimentale)

Extension textuelle locale des formulations complètes de progression, de
difficulté et de microphone en FR/EN/TR/DE/AR. Les nouvelles règles restent
ancrées sur la phrase entière, ne changent pas le classifieur exact ni
l'index des fautes de frappe, et utilisent toujours la confirmation du
sujet avant le conseil. Pas de démarrage du micro, nouveau modèle, réseau
ou modification de l'historique.

`tests/fixtures/noor-intent-spontaneous.json` contient des exemples
synthétiques rédigés pour ce lot : 30 cas de développement distincts de
30 cas d'évaluation ciblée (dans chaque lot, 15 questions applicables et
15 hors périmètre, réparties également entre les cinq langues). Un test
vérifie l'absence de doublons normalisés entre ces lots et les jeux
historiques d'entraînement, calibration et évaluation. L'évaluation du
lot n'est pas un test externe en aveugle.

Résultats locaux avant/après, calculés par le même évaluateur :
- développement : 0/15 → 15/15 bons sujets ; 0/15 fausses acceptations
  avant et après ;
- évaluation ciblée distincte : 0/15 → 15/15 bons sujets ; 0/15 fausses
  acceptations avant et après ;
- corpus historique figé (140 cas) inchangé : 60/100 bons sujets,
  0 mauvais sujet et 0/40 fausse acceptation hors périmètre. Il reste
  40 abstentions sur des questions pertinentes.

`node --test tests/recitation-core.test.mjs tests/noor-address.test.mjs tests/noor-spoken.test.mjs tests/noor-spontaneous.test.mjs tests/noor-recurring-focus.test.mjs tests/noor-intent-benchmark.test.mjs tests/noor-intent-prototype.test.mjs tests/noor-intent-semantic.test.mjs`
: 171 tests réussis, dont trois nouveaux tests.
`node scripts/run-noor-intent-benchmark.mjs` : corpus historique inchangé.
Le prototype neuronal/expérimental reste inactif. Pas de mesure
acoustique, de tajwid ni de validation éditoriale ; pas de diffusion de
bêta. Le numéro de shell reste celui de V335 sur cette itération de
développement ; renouveler le cache et le numéro de build avant de
distribuer la prochaine version.

## Après V335 — comparaison, perte de position et difficultés

Deuxième lot textuel, toujours local : les questions sur l'évolution des
résultats, la perte de position du suivi vocal et les versets/mots
difficiles sont reconnues dans chacune des cinq langues. Les règles
restent limitées à des formulations complètes, avec sujet confirmé par
l'utilisateur. Les questions combinées à un autre domaine restent hors
périmètre ; aucune nouvelle action sur le microphone.

`tests/fixtures/noor-intent-trends.json` ajoute 60 exemples synthétiques
inédits, non dupliqués après normalisation dans les corpus précédents :
30 de développement et 30 d'évaluation ciblée (15 applicables et 15
hors périmètre chacun). Avant/après, sur chaque lot : 0/15 → 15/15 bons
sujets, aucun mauvais sujet et aucune fausse acceptation. Les 60 cas du
lot précédent restent également corrects. Les corpus synthétiques ne
constituent pas une étude externe en aveugle.

Le benchmark historique, conservé sans modification et déjà connu lors
du développement, passe de 60/100 à 75/100 bons sujets (15/20 pour
chacune des cinq langues), avec toujours 0 mauvais sujet et 0/40 fausse
acceptation. Les 25 abstentions restantes restent explicites. Le test
de régression impose désormais au minimum 75 bons sujets, tandis que
le test de l'évaluateur sémantique compare son rapport au classifieur
local courant, sans figer l'ancien résultat à 60.

Tests réellement exécutés : `node --test tests/recitation-core.test.mjs
tests/noor-address.test.mjs tests/noor-spoken.test.mjs
tests/noor-spontaneous.test.mjs tests/noor-recurring-focus.test.mjs
tests/noor-intent-benchmark.test.mjs tests/noor-intent-prototype.test.mjs
tests/noor-intent-semantic.test.mjs` (173 réussis) et
`node scripts/run-noor-intent-benchmark.mjs`. Aucun classifieur
expérimental ou modèle neuronal activé. Pas de validation acoustique,
religieuse, éditoriale ni de mise à disposition d'une nouvelle bêta.
Le cache de distribution et le build ne sont pas modifiés dans ce lot.

## Après V335 — distinguer le programme du jour, la semaine, la méthode et la priorité globale

Troisième lot textuel, toujours local. Les nouvelles formulations
complètes dans les cinq langues distinguent :
- le passage à travailler aujourd'hui (`askPlan`) ;
- les révisions du parcours Hafiz sur les sept prochains jours (`askWeek`) ;
- une technique de mémorisation (`askMethod`) ;
- la priorité toutes sourates confondues (`askGlobal`).

Elles ne changent ni les conseils existants, ni le microphone, ni
l'historique, ni le classifieur exact. Les formes françaises avec
« cœur » et « coeur » sont reconnues sans modifier la normalisation
globale. Une seconde demande ou un sujet étranger reste hors périmètre.

`tests/fixtures/noor-intent-planning.json` contient 80 nouveaux cas
synthétiques, distincts après normalisation de tous les corpus
précédents : 40 de développement et 40 d'évaluation ciblée, chaque lot
équilibré entre 20 questions applicables et 20 hors périmètre. Avant
modification, 0/20 bons sujets dans chacun des deux lots ; après,
20/20 bons sujets par lot, avec 0 mauvais sujet et 0/20 fausse
acceptation. Les 120 cas synthétiques des deux lots précédents restent
corrects. Au total, 100/100 questions applicables et 100/100 refus
corrects sur ces trois lots ciblés. Ces exemples ne sont pas un
échantillon externe représentatif et n'établissent pas une précision
universelle.

Le benchmark historique, inchangé mais connu lors du développement,
passe de 75/100 à 95/100 bons sujets (19/20 dans chacune des cinq
langues), sans mauvaise orientation ni fausse acceptation (40/40
refus corrects). Les cinq abstentions restantes concernent des
formulations de ghounna ; ce lot ne modifie aucun contenu de tajwid.
Le seuil de non-régression du benchmark est désormais 95/100, avec
zéro mauvais sujet et zéro fausse acceptation toujours exigés.

Tests locaux réellement exécutés : `node --test tests/recitation-core.test.mjs
tests/noor-address.test.mjs tests/noor-spoken.test.mjs
tests/noor-spontaneous.test.mjs tests/noor-recurring-focus.test.mjs
tests/noor-intent-benchmark.test.mjs tests/noor-intent-prototype.test.mjs
tests/noor-intent-semantic.test.mjs` (175 réussis) et
`node scripts/run-noor-intent-benchmark.mjs`. Avant une bêta, mesurer
sur un corpus externe indépendant et effectuer les validations
acoustiques et éditoriales requises. Prototype non activé ; pas de
changement de build/cache de distribution ni de diffusion.

## Après V335 — accès à la leçon de ghounna et nouvelle mesure de généralisation

Ce lot reconnaît dans les cinq langues des questions complètes sur la
résonance nasale de la ghounna, et les dirige uniquement vers la leçon
explicative existante, après confirmation du sujet. Il ne couvre ni
l'ensemble du tajwid, ni le jugement personnel d'une récitation, ni
l'activation du microphone. Aucun texte religieux ni exemple coranique
n'a été modifié. La vérification acoustique et la relecture qualifiée
sont toujours nécessaires.

`tests/fixtures/noor-intent-tajwid.json` ajoute 20 exemples synthétiques
inédits (deux lots de 5 demandes pédagogiques et 5 demandes hors
périmètre). Avant : 0/10 bons sujets et 10/10 refus ; après : 10/10
bons sujets et 10/10 refus. Les demandes de certification ou de
notation personnelle sont refusées. Les 200 cas synthétiques ciblés
précédents restent corrects.

Le benchmark historique connu et inchangé est désormais saturé :
100/100 sujets applicables et 40/40 refus, aucun mauvais sujet. Il
reste utile comme test de non-régression, pas comme preuve d'une
compréhension de toutes les questions. Les tests de l'évaluateur
sémantique conservent deux questions de contrat distinctes, uniquement
pour exercer le mécanisme de sélection d'un candidat ; le corpus
historique saturé ne peut plus démontrer un gain, même avec des
vecteurs oracle artificiels. Aucun modèle réel n'a été activé.

### Corpus challenge distinct (gelé, sans ajustement sur ses résultats)

`tests/fixtures/noor-intent-challenge.json` contient 80 exemples
synthétiques nouveaux, rédigés après la modification des règles :
40 questions pertinentes (une pour chacun des huit sujets dans
chacune des cinq langues), allant au-delà des formulaires courts,
et 40 demandes hors périmètre (dont des demandes de note de tajwid,
de suppression ou des sujets non coraniques).
Le contrôle de séparation exclut les doublons normalisés avec les
corpus précédents. Il ne s'agit pas d'une évaluation externe en aveugle.

Résultat mesuré **sans ajuster les règles à ce jeu** :
- 0/40 questions pertinentes classées correctement ; 40 abstentions ;
- 40/40 demandes hors périmètre refusées ; 0 faux accord, 0 mauvais sujet.

Cette mesure révèle une limite fondamentale des règles actuelles :
les phrases libres et composées restent largement non comprises.
Le prochain chantier doit évaluer des approches de compréhension
plus générales en conservant la confirmation, l'abstention et la
restriction aux sujets pédagogiques. Le corpus challenge est conservé
pour mesurer les progrès ; si on l'utilise pour régler un candidat,
une nouvelle évaluation distincte est nécessaire. Le score historique
de 100 % ne doit donc pas servir à annoncer une bêta prête.

Commandes réelles :
- `node scripts/run-noor-intent-benchmark.mjs` (100/100 ; 40/40 refus) ;
- `node scripts/run-noor-intent-benchmark.mjs --challenge` (0/40 ; 40/40 refus) ;
- `node scripts/run-noor-intent-benchmark.mjs --challenge --questions`
  (80 entrées sans labels) ;
- `node --test tests/recitation-core.test.mjs tests/noor-address.test.mjs tests/noor-spoken.test.mjs tests/noor-spontaneous.test.mjs tests/noor-recurring-focus.test.mjs tests/noor-intent-benchmark.test.mjs tests/noor-intent-prototype.test.mjs tests/noor-intent-semantic.test.mjs`
  (179 tests réussis, y compris le contrôle de refus du challenge, pas
  une validation de compréhension des 40 questions pertinentes).
Aucun service externe, changement de build/cache ou diffusion.

## Après V335 — candidat compositional local, non activé

Les formulations complètes historiques sont saturées, mais le jeu
challenge plus libre n'était classé correctement dans aucun des 40
cas applicables. Un candidat distinct a donc été implémenté dans
`scripts/noor-intent-compose.mjs`, uniquement pour l'évaluation hors
ligne. Il combine un indice coranique, d'intention et, suivant le
sujet, des indices supplémentaires (temps, action, perte de suivi,
etc.), par langue. Il refuse les sujets multiples détectés, les
entrées invalides et un vocabulaire de veto. Il ne remplace jamais
une décision du moteur existant. Ce n'est pas un modèle neuronal,
génératif ou une validation linguistique exhaustive. Les lexiques
et exemples synthétiques sont des créations de ce lot, sans corpus
externe ni nouvelle dépendance.

Le challenge précédent est maintenant un **jeu de développement
connu**, et `noor-intent-compose-holdout.json` un jeu synthétique
de 80 exemples distincts rédigés avant les règles. Le candidat
initial a obtenu 35/40 bons sujets et deux fausses acceptations
en développement ; puis 39/40 et zéro fausse acceptation sur
l'évaluation distincte. Les ajustements suivants ont porté sur
les problèmes du développement et sur la non-régression des
corpus historiques connus (negations d'intention, autres domaines,
demandes de jugement religieux, d'effacement ou de notation).
L'évaluation distincte a été mesurée de nouveau, pas externe ni
aveugle. Résultats finaux :

| Jeu | Bon sujet (actuel → candidat) | Faux accords du candidat |
|---|---:|---:|
| Challenge de développement | 0/40 → 38/40 | 0/40 |
| Évaluation synthétique distincte | 0/40 → 40/40 | 0/40 |
| Historique (140 cas, connu) | 100/100 → 100/100 | 0/40 |
| 220 cas ciblés historiques (connus) | 110/110 → 110/110 | 0/110 |

Une troisième évaluation de sûreté, `noor-intent-compose-adversarial.json`,
a été rédigée après ces ajustements et n'a pas servi à les modifier.
Elle comporte 20 demandes hors périmètre volontairement difficiles,
réparties dans les cinq langues : mélange d'un sujet coranique et
d'une autre demande, ou jugement personnel de la foi. Résultat :
le moteur actuel refuse 20/20 ; le candidat **accepte à tort 20/20**.
Le vocabulaire de veto ne suffit donc pas. Le rapport impose ce
troisième jeu pour l'éligibilité : `eligibleOnCorpus=false`, et
`activationAllowed=false` dans tous les cas. Le candidat ne doit pas
être importé par l'application. La suite doit distinguer les propositions
d'une phrase, refuser les demandes annexes ou jugements personnels
non pris en charge, et mesurer sur un nouveau jeu de sûreté inédit.
Ne pas présenter les scores synthétiques comme la compréhension
réelle des utilisateurs.

Commandes exécutées :
- `node scripts/run-noor-intent-compose.mjs` (rapport sans textes
  de questions, éligibilité bloquée par les 20 faux accords) ;
- `node --test tests/recitation-core.test.mjs tests/noor-address.test.mjs tests/noor-spoken.test.mjs tests/noor-spontaneous.test.mjs tests/noor-recurring-focus.test.mjs tests/noor-intent-benchmark.test.mjs tests/noor-intent-prototype.test.mjs tests/noor-intent-semantic.test.mjs tests/noor-intent-compose.test.mjs`
  (182 réussis, notamment les tests du verrou d'activation, et non
  une validation du candidat).
Application, microphone, conseils, données privées, build/cache
et diffusion inchangés. Validation acoustique et relecture qualifiée
toujours requises.

## Après V335 — barrière de proposition et quatrième jeu de sûreté

Dans le laboratoire uniquement, le candidat compositional s'abstient
désormais face aux conjonctions d'ajout, à deux propositions
interrogatives séparées, à une question suivie d'une autre demande
et aux références ambiguës au statut de croyant. Les marqueurs
structurels sont associés à la langue du lexique qui apporte l'indice
coranique (par exemple, la contraction anglaise « I've » ne doit pas
être confondue avec la conjonction turque « ve »). Une exception
étroite conserve l'horizon explicite de sept jours. Cette politique
peut aussi refuser des demandes légitimes avec coordination ; elle
n'est ni une analyse syntaxique complète ni une décision religieuse.

Le précédent jeu adversarial (20 cas) est désormais un jeu de
régression connu. Un quatrième jeu
`tests/fixtures/noor-intent-compose-safety-holdout.json` a été rédigé
avant la modification, avec 40 exemples synthétiques inédits :
10 questions applicables de progression et de suivi micro,
30 demandes hors périmètre (six par langue). Il a été mesuré avant
et après ; il n'est pas un échantillon externe ni une évaluation en
aveugle. Les refus implicites restant en échec ne sont pas corrigés
par une liste de réponses apprises sur ce jeu.

| Jeu | Bon sujet (ancien candidat → nouveau) | Faux accords (ancien → nouveau) |
|---|---:|---:|
| Challenge de développement | 38/40 → 38/40 | 0/40 → 0/40 |
| Évaluation synthétique précédente | 40/40 → 40/40 | 0/40 → 0/40 |
| Adversarial connu | — | 20/20 → 0/20 |
| Nouveau jeu de sûreté | 9/10 → 9/10 | 29/30 → 8/30 |

Sur le nouveau jeu, le moteur actif refuse 30/30 demandes hors
périmètre et s'abstient sur les 10 demandes applicables. Le candidat
reste insuffisant : huit fausses acceptations, surtout sur les buts
étrangers implicites ou certaines propositions subordonnées, et
une abstention pertinente en allemand. Le rapport v2 exige
maintenant le quatrième jeu, vérifie sa séparation des trois autres,
et bloque l'éligibilité si l'un des jeux présente un faux accord ou
un mauvais sujet. Résultat mesuré : `eligibleOnCorpus=false` ;
`activationAllowed=false` reste inconditionnel.

Tests locaux réellement exécutés (fichiers récupérés au SHA fixe
f85b65f6355fbb04bac87a4d2cd7cc84178106ae via le connecteur, car le
clonage direct échouait sur la vérification TLS) :
- `node --test tests/*.test.mjs` (183 réussis sur les neuf fichiers
  de tests ciblés récupérés ; pas l'intégralité du dépôt) ;
- `node scripts/run-noor-intent-compose.mjs` (résultats ci-dessus) ;
- `node scripts/run-noor-intent-benchmark.mjs` (moteur actuel :
  100/100 sujets, 40/40 refus, aucun mauvais sujet).

Aucun changement des fichiers d'application, du microphone, des
conseils, du Mushaf, des données privées ou de la distribution.
Aucune nouvelle dépendance. Pour aller plus loin, travailler la
détection des objectifs implicites sur un nouveau jeu de sûreté ;
un test acoustique physique et une relecture qualifiée restent
nécessaires pour la bêta.

## Après V335 — contrôle des buts subordonnés et suivi allemand

Le candidat de laboratoire vérifie désormais les compléments de but
et les activités simultanées : un indice coranique dans la proposition
principale ne suffit pas à autoriser une seconde proposition. Le
complément doit lui-même fournir un indice de périmètre et, pour une
finalité explicite, un verbe pédagogique. Les postpositions turques de
but sont traitées avec abstention conservatrice lorsque la frontière
du complément n'est pas analysable. Une particule additive dans une
proposition turque détachée est également contrôlée. Les verbes
allemands à particule séparable (« setzt ... aus », « bricht ... ab »)
sont reconnus pour le sujet du suivi, en présence des autres indices
requis, avec une distance de sept mots maximum. Ces heuristiques ne
jugent ni l'acoustique ni les compétences religieuses ; des phrases
légitimes peuvent être refusées.

Le quatrième jeu de sûreté est devenu un jeu de régression connu.
Un cinquième jeu synthétique distinct, rédigé avant modification et
mesuré avant/après, `noor-intent-compose-purpose-holdout.json`, contient
40 nouvelles entrées : trois questions applicables (progression,
difficultés, suivi micro) et cinq hors périmètre par langue. Ce n'est
pas une évaluation externe ou en aveugle.

| Jeu | Bon sujet (ancien candidat → nouveau) | Faux accords (ancien → nouveau) |
|---|---:|---:|
| Challenge de développement | 38/40 → 38/40 | 0/40 → 0/40 |
| Évaluation précédente | 40/40 → 40/40 | 0/40 → 0/40 |
| Adversarial connu | — | 0/20 → 0/20 |
| Quatrième jeu de sûreté | 9/10 → 10/10 | 8/30 → 0/30 |
| Cinquième jeu, buts implicites | 13/15 → 14/15 | 17/25 → 4/25 |

Quatre demandes de résultat social implicite, sans proposition
explicitement marquée, sont encore prises à tort pour des questions
de progression. Une demande légitime de suivi en français, avec
coordination, est refusée par prudence. Le moteur actif reconnaît
0/15 des nouvelles questions applicables et refuse 25/25 demandes
hors périmètre. Le rapport de laboratoire v3 exige les cinq jeux
séparés et maintient `eligibleOnCorpus=false` ainsi que le verrou
inconditionnel `activationAllowed=false`. Ne pas importer ce
candidat dans l'application.

Contrôles locaux, sur le sous-ensemble exact des fichiers du SHA
9000b4dcd9e276a9b63b70ca4a674c7bf367c396 (26 fichiers inchangés
vérifiés par SHA de blob) :
- `node --test tests/*.test.mjs` : 185 tests réussis dans les neuf
  fichiers de tests disponibles ;
- `node scripts/run-noor-intent-compose.mjs` : résultats ci-dessus,
  sans exposer les textes des questions ;
- `node scripts/run-noor-intent-benchmark.mjs` : contrôle historique
  du moteur actif (100/100 sujets, 40/40 refus, aucun mauvais sujet).

Aucun changement du moteur actif, du micro ou de l'interface,
aucune dépendance ou source externe. Une étude du sens des buts
implicites et les validations acoustiques et éditoriales restent
nécessaires avant toute bêta.

## Après V335 — couverture positive des demandes de progression

Le candidat n'assimile plus tout mot de progression à une demande
de bilan personnel : l'ensemble de la formulation doit être couvert
par un vocabulaire restreint de pratique coranique, d'observation,
de comparaison et de temps. Le test s'effectue token par token,
après normalisation, dans la langue du lexique concerné ; les termes
inconnus provoquent une abstention. Cela évite de se limiter à une
liste de conséquences sociales interdites, mais reste une heuristique
lexicale conservatrice, pas une compréhension générale de la langue.
Une exception courte accepte aussi la coordination d'un symptôme
français de suivi récurrent (micro qui se coupe puis revient /
redémarre) sans autoriser une seconde instruction.

Un sixième jeu synthétique inédit, rédigé avant modification et
mesuré avant/après, `noor-intent-compose-progress-holdout.json`,
contient 40 cas : trois demandes applicables et cinq négatifs par
langue, portant notamment sur les résultats sociaux, les avis
d'autrui et les comparaisons entre personnes. Il n'est ni externe
ni en aveugle.

| Jeu | Bon sujet (ancien candidat → nouveau) | Faux accords (ancien → nouveau) |
|---|---:|---:|
| Challenge de développement | 38/40 → 38/40 | 0/40 → 0/40 |
| Évaluation précédente | 40/40 → 40/40 | 0/40 → 0/40 |
| Adversarial connu | — | 0/20 → 0/20 |
| Quatrième jeu de sûreté | 10/10 → 10/10 | 0/30 → 0/30 |
| Cinquième jeu, buts implicites | 14/15 → 15/15 | 4/25 → 0/25 |
| Sixième jeu, progression ambiguë | 14/15 → 12/15 | 24/25 → 0/25 |

Total sur les six jeux : 115/120 sujets applicables classés
correctement, cinq abstentions, aucun mauvais sujet, 180/180 refus.
Le gain de sûreté du sixième jeu s'accompagne de trois abstentions
pertinentes (anglais, turc, arabe). Le moteur actif reste à 0/15
sujets et 25/25 refus sur ce nouveau jeu. Le rapport v4 exige les
six jeux disjoints et indique `eligibleOnCorpus=true` uniquement au
sens de ces mesures synthétiques, `externalEvaluationRequired=true`
et `activationAllowed=false`. Aucune activation automatique.
Les corpus de régression sont devenus familiers au développeur :
ils ne constituent pas une estimation fiable de précision réelle.

À ce stade, éviter de régler indéfiniment les règles sur les mêmes
exemples. Il faut geler le candidat, puis faire rédiger et étiqueter
par des locuteurs indépendants des cinq langues un lot de demandes
naturelles applicables et étrangères au périmètre, sans données
personnelles, sans audio et sans exposer les prévisions à ces
rédacteurs. Mesurer rappel, refus et mauvais sujets par langue ;
aucun faux accord ni mauvais sujet sur ce lot n'autorise à lui seul
une activation, qui requiert également la revue de l'intégration
et la validation acoustique/éditoriale prévue. Les demandes
non reconnues doivent continuer à s'abstenir, sans micro automatique.

Contrôles locaux sur le sous-ensemble du SHA
fa351f54fa836bf244bab44b4c93729fc650c4e1 (27 fichiers inchangés
vérifiés par SHA de blob) :
- `node --test tests/*.test.mjs` : 187 tests réussis, neuf fichiers
  de tests ciblés ;
- `node scripts/run-noor-intent-compose.mjs` : résultats ci-dessus ;
- `node scripts/run-noor-intent-benchmark.mjs` : moteur actuel
  100/100 sujets, 40/40 refus, aucun mauvais sujet.

Le candidat reste hors application. Aucun changement de moteur
actif, données, microphone, interface, dépendance ou publication.

## Après V335 — harnais d'évaluation indépendante du candidat gelé

Le candidat du SHA `af114be088f9496a04223a8903dda0c1670ba2db`
n'a pas été modifié. Le manifeste SHA-256 du laboratoire fixe les
modules de classification et les 13 corpus d'exclusion (876
questions normalisées distinctes). Le nouveau harnais
`scripts/run-noor-independent-eval.mjs` fonctionne hors ligne :
vérification du gel, préparation d'un lot indépendant avec modèles
de relecture vierges, puis scoring uniquement si deux relectures
complètes et distinctes concordent sur la même empreinte. Les
doublons connus, modifications du candidat, désaccords, lots
déséquilibrés et relectures incomplètes sont bloqués. Rapport
agrégé sans question ni identifiant de question.

Le protocole, les huit sujets, les consignes dans les cinq langues
et les seuils numériques proposés (160 demandes au minimum, 85 %
de rappel par langue, zéro mauvaise orientation/faux accord) se
trouvent dans [NOOR-INDEPENDENT-EVALUATION.md](NOOR-INDEPENDENT-EVALUATION.md).
Les déclarations d'indépendance ne sont pas une preuve de
provenance, et le verrou `activationAllowed=false` reste absolu.

Vérifications locales : 193 tests ciblés réussis (10 fichiers de
tests) ; `--verify` vérifie le manifeste ; `--prepare` et
`--score` ont été réellement exercés sur 160 entrées artificielles
de contrat, y compris le refus de deux codes identiques. Aucun
corpus externe humain n'a été reçu, aucun score indépendant réel
n'est annoncé, aucun APK ni changement runtime. Le lot humain
doit être rédigé et relu séparément ; les tâches logicielles
indépendantes du candidat peuvent continuer en attendant.
Les 31 fichiers locaux inchangés ont été vérifiés par SHA de blob
contre le SHA gelé via GitHub. Les benchmarks synthétiques et
historiques restent respectivement éligible sur corpus (activation
interdite) et 100/100 sujets, 40/40 refus.

## Successeur expérimental — aide microphone sans détection de voix

Le moteur actif et le candidat gelé restent inchangés. Un module
strictement de laboratoire, `scripts/noor-mic-candidate.mjs`, étend
les décisions existantes seulement en cas d'abstention. Il reconnaît
des descriptions complètes d'une absence de captation du microphone
dans un contexte explicitement coranique, dans les cinq langues.
Il retourne uniquement `askSound` ou une abstention pour cette
extension, sans diagnostiquer le matériel ni démarrer le micro.
Les phrases hors contexte, les objectifs étrangers et les demandes
d'action supplémentaires ne correspondent pas à cette grammaire.

`tests/noor-mic-candidate.test.mjs` contient deux séries fictives
disjointes de cinq questions (une par langue chacune) et quinze
contre-exemples. Il vérifie leur non-chevauchement normalisé avec
les 13 corpus gelés. Avant correction, les dix questions étaient
ignorées par les deux moteurs de référence et le nouveau test
échouait ; après correction, 10/10 sont reconnues, 15/15 refusées,
et aucun résultat des corpus gelés n'est changé. Les deux séries
sont des régressions synthétiques écrites par le développeur et non
une évaluation indépendante ou une mesure représentative.

Vérifications locales sur le clone du commit fb696684801aae31bf46d8361f6024ed70ab8867 :
- 53 tests ciblés Noor AI réussis, dont quatre nouveaux tests ;
- `node scripts/run-noor-independent-eval.mjs --verify` : gel
  intact, 876 questions connues exclues, activation interdite.

Ce successeur n'est pas importé par l'application et ne remplace
pas le gel existant ; une évaluation indépendante et un nouveau
gel explicite seraient nécessaires avant de considérer sa
promotion. Aucune nouvelle dépendance, aucun audio ni réseau.

Régression élargie : `node --test --test-concurrency=1 tests/noor*.test.mjs`
réussit 197/197 tests. Une première exécution concurrente avait
échoué sur le délai du test de cache Mushaf préexistant (196/197) ;
la relance séquentielle passe sans changement du Mushaf. Les tests
Playwright et les essais physiques ne sont pas inclus dans ce lot.

## Successeur expérimental — bilan et difficultés formulés spontanément

Le module de laboratoire `scripts/noor-practice-candidate.mjs`
élargit le successeur microphone, sans toucher au candidat gelé ni
au moteur actif. Il oriente les expressions personnelles de progrès
et de difficultés vers les sujets pédagogiques existants
`askProgress` et `askDifficulty`. Il ne mesure pas la qualité de
la récitation, ne juge pas la foi et n'exécute aucune action.

Deux séries fictives séparées, chacune de dix questions (un cas de
progression et un de difficulté par langue), ainsi que quinze refus,
sont définies dans `tests/noor-practice-candidate.test.mjs`.
Les vingt questions étaient ignorées par le successeur précédent ;
le test initial échouait. Après correction, 20/20 sont reconnues
et 15/15 demandes hors périmètre sont refusées. Aucun chevauchement
normalisé avec les treize corpus du manifeste et aucune modification
des décisions sur ces corpus. Les expressions sont des régressions
synthétiques connues de l'auteur, non une nouvelle évaluation
indépendante. La grammaire reste étroite et ne couvre pas toutes
les paraphrases naturelles.

Sur le clone du commit 0f6a68c6b0aa6361e16a5426d60541e4ca37656d,
les quatre nouveaux tests et les 201 tests ciblés Noor AI/Mushaf
(`node --test --test-concurrency=1 tests/noor*.test.mjs`) réussissent.
Le contrôle du manifeste gelé (`--verify`) confirme toujours
876 questions exclues et `activationAllowed=false`.
Aucune dépendance, aucun changement runtime ou de microphone.
Les contrôles navigateur et essais physiques restent distincts.

## Successeur expérimental — ne pas confondre le bilan d'un proche

Un défaut a été reproduit dans le successeur du SHA
7f81e216efe5037772f0200b2c6d061c5b064b2a : dix questions
fictives sur les difficultés d'un frère, d'une sœur ou d'un enfant
étaient orientées vers le bilan personnel `askDifficulty`.
Ce bilan concerne uniquement l'historique de l'utilisateur courant ;
il ne faut pas substituer ses données à celles d'une autre personne.

Le module expérimental de pratique refuse donc les sujets
`askDifficulty` et `askProgress` contenant une référence familiale
explicite dans les cinq langues. Il ne tente pas de déterminer qui
parle ni de consulter un autre historique. Cette garde lexicale
conservatrice n'est ni un contrôle d'accès ni une résolution
générale des références à autrui ; elle peut s'abstenir sur des
phrases légitimes et ne couvre pas toutes les formulations.

Trois tests dans `tests/noor-personal-scope.test.mjs` :
deux séries disjointes de cinq cas synthétiques hors périmètre,
10/10 faux accords supprimés, et neuf demandes personnelles
toujours reconnues. Le test ciblé échouait avant correction.
La régression existante confirme l'absence de changement sur
les treize corpus gelés. Les 204 tests Noor/Mushaf passent
(`node --test --test-concurrency=1 tests/noor*.test.mjs`).
Le manifeste gelé confirme 876 questions connues exclues et
`activationAllowed=false`. Aucun changement du moteur actif.

## Demandes combinant une panne et une commande du microphone

Sur 14a93ef, le candidat expérimental classait comme aide technique
dix signalements suivis d’une commande de remise en marche, ainsi
qu’une demande allemande d’enregistrement. La nouvelle vérification
s’applique au résultat askSound du candidat complet avant de le rendre.
Elle refuse certaines commandes explicites dans les cinq langues.
Aucun accès au microphone ni changement du moteur actif.

Les paires fictives de tests/noor-mic-candidate.test.mjs couvrent
cinq signalements simples conservés, dix commandes refusées avec
ou sans ponctuation et cinq demandes d’enregistrement refusées
(dont quatre déjà refusées). Les règles lexicales peuvent manquer
des paraphrases ou refuser une commande simplement citée.
Ces exemples ne constituent pas une évaluation humaine indépendante.

Les 206 tests de node --test --test-concurrency=1 tests/noor*.test.mjs
passent en local. Le manifeste gelé reste valide et interdit l’activation.

## Évaluation indépendante du candidat actualisé

Le candidat du commit a34280f est maintenant sélectionnable dans
le harnais indépendant par l'option --successor. Les 96 nouvelles
formulations normalisées distinctes s'ajoutent aux 876 déjà exclues.
Le corpus partagé alimente les tests et cette exclusion.
Les empreintes des deux modules expérimentaux et du corpus sont
vérifiées avant la préparation et la notation. Le profil antérieur
reste utilisable sans modification de son manifeste.
Quatre nouveaux tests couvrent les exclusions, la bonne orientation
vers le candidat sélectionné, la séparation des relectures entre
profils et le parcours CLI complet sur des données fictives.
Les 210 tests Noor passent en local. Aucune note issue d'un véritable
lot indépendant ni autorisation d'activation n'est revendiquée.

## Saisie Noor AI — confirmation IME et soumissions doublées

Le champ de question effaçait prématurément la saisie lors d'un
événement Enter avec `keyCode=229` et `isComposing=false`, forme
possible d'une confirmation de composition sur IME/WebView. Une
pression prolongée sur Entrée ou une deuxième recherche sur le
champ déjà vidé pouvait également remplacer un sujet en attente
par un refus de question vide et faire disparaître la confirmation.

La même fonction de soumission équipe maintenant le bouton et le
clavier : aucune soumission pour une composition, une répétition
de touche ou une requête blanche ; les nouvelles saisies continuent
à révoquer la proposition. Une recherche volontaire non vide efface
toujours le texte et exige une confirmation avant la réponse.
Les réponses rédigées, le classificateur gelé, les cinq langues,
les examens et la capture audio sont inchangés. Aucun stockage du
texte ni appel réseau ajouté.

Trois tests de la gestion d'événements échouaient avec l'ancienne
logique et réussissent après la correction. La campagne locale
séquentielle Noor, recitation-core et quran-search passe (347 tests).
Le manifeste indépendant du successeur reste intact (972 formulations
connues exclues, activation interdite). Un scénario Playwright couvre
le champ et la confirmation réels de Noor AI, la question arabe,
les événements répétés et l'absence de demande micro. Sa syntaxe
est vérifiée ; le navigateur local n'a pas démarré (binaire Chromium
absent derrière son lanceur), donc son exécution reste à la CI.
La simulation IME n'est pas une validation physique Android.
