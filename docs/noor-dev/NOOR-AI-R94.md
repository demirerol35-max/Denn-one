# Noor AI, fondations et prototype Al-Fatiha, r94

Branche `review/claude-noor-ai-r94`, base exacte r93 `7ccceef`. Ni fusion, ni signature, ni APK. Aucun modèle, aucune API, aucune clé. FSRS, Hafiz, Khatm et moteur de récitation inchangés.

## Ce que fait le prototype

Dans la page Coran, le panneau « Comprendre Al-Fatiha » s'ouvre aussi depuis le bouton « Comprendre » de chaque verset de la sourate 1. Il affiche des blocs séparés et nommés :

1. **Texte du Coran** : la référence Hafs de l'application, inchangée.
2. **Traduction du sens** : avec ses notes, son auteur et sa version. Absente en arabe.
3. **Commentaire (tafsir)** : Al-Mukhtasar en français ou en arabe.
4. **Prononciation** : mots du verset et écoute du verset entier.
5. **Demander à Noor**.

Tout est lisible hors connexion, sauf l'écoute. Rien n'est enregistré. Aucun contenu n'est demandé à un autre site.

| Langue | Traduction | Commentaire |
|---|---|---|
| Français | Rachid Maach 1.0.6 | Al-Mukhtasar 1.0.0 |
| Arabe | – | Al-Mukhtasar 1.0.0 |
| Turc | Rowwad 1.0.4 | existe chez QuranEnc (1.1.0), à ajouter |
| Anglais | Rowwad 1.0.22 | non trouvé chez QuranEnc |
| Allemand | Rowwad 1.0.16 | non trouvé chez QuranEnc |

Quand le commentaire manque, l'app le dit et propose le français ou l'arabe. Elle ne traduit jamais seule.

## Comment Noor répond

Règles écrites en code, sans modèle, dans cet ordre (`noor-answers.mjs`) :

1. détresse : numéro d'urgence et personne de confiance ;
2. permis, interdit, obligatoire, divorce, héritage : **pas de fatwa**, orientation vers un savant ;
3. autre sourate, verset inexistant : refus ;
4. numéro de verset : ouverture du verset ;
5. mots : seuls les versets dont la source contient **tous** les mots importants ; sinon refus.

Noor n'écrit aucune phrase religieuse. Il dit « ces passages contiennent tes mots », pas « voici la réponse ».

## Conditions officielles, lues le 2 janvier 2027

**QuranEnc** ([conditions](https://quranenc.com/en/home/about)) : téléchargement et republication permis si le contenu n'est pas modifié, si l'éditeur, la source et la version sont cités, si les remarques sont signalées, si la dernière version est suivie et sans publicité inappropriée. Les pages des sept éditions retenues ou prévues affichent ces conditions.

- Respect : texte copié tel quel, empreinte SHA-256 vérifiée avant affichage, crédit sous chaque bloc.
- Mise à jour : `node scripts/build-noor-packs.mjs --check-updates`, à lancer avant chaque livraison. Toutes les éditions étaient à jour.
- L'accord écrit du Tafsir Center reste souhaitable : voir les [courriers](NOOR-AI-COURRIERS.md).

**Quran Foundation** ([conditions du 28 décembre 2026, article 3.1](https://api-docs.quran.foundation/legal/developer-terms/), [FAQ](https://api-docs.quran.foundation/docs/tutorials/faq/)) : l'audio mot par mot **peut être gardé hors connexion, sans limite de durée**, si l'utilisateur demande le téléchargement, si les fichiers restent privés, si Quran Foundation et le récitant sont crédités et si la suppression est possible. Interdits : copie dans l'APK, le dépôt public ou notre serveur.

- Conséquence : l'écoute hors connexion demandera un premier téléchargement par l'utilisateur.
- Utiliser ces fichiers revient à accepter un contrat (droit de New York, indemnisation). C'est la décision d'Erol. Le code prévoit la place, sans adresse ni activation.

**À régler, travaux passés** : la FAQ indique que Quran Foundation exploite EveryAyah. Ses contenus ne peuvent pas servir à **évaluer** une IA. Or les mesures du moteur de r86 à r88 ont utilisé des récitations d'EveryAyah, et deux marges du suivi (0,35 et 0,45) ont été choisies avec trois de ces récitants ([MUSHAF-DEBUT-R86.md](MUSHAF-DEBUT-R86.md)). Aucun modèle n'a été entraîné, aucun son n'a été mis dans le dépôt et les copies de travail sont supprimées. Ne plus les utiliser pour des mesures ; question posée dans le courrier.

## Gemini Nano sur le S25 Ultra

- Le S25 Ultra figure dans la [liste officielle](https://developers.google.com/ml-kit/genai) (Gemini Nano 4), selon la mémoire, Android et AICore.
- Fonctionne sur l'appareil, sans coût serveur. Environ 4 000 jetons par échange et un quota par app ([guide](https://developers.google.com/ml-kit/genai/prompt/android/get-started)).
- **Obstacle** : les [conditions](https://developers.google.com/ml-kit/genai-terms) interdisent une app destinée aux moins de 18 ans **ou susceptible d'être utilisée par eux**. Noor Al-Imene est familiale.
- Qualité en arabe et en turc : rien trouvé dans la documentation lue.

Recommandation : ne pas l'intégrer. Un modèle ouvert, facultatif, reste possible plus tard. Aucun essai n'a été fait sur téléphone.

## Arabe et Tajwid, parcours préparé

| Niveau | Arabe | Tajwid |
|---|---|---|
| 1 | lettres, formes, points | articulation des lettres |
| 2 | voyelles, soukoun, chadda | ghounna, qalqala |
| 3 | syllabes, prolongations | madd naturel |
| 4 | mots d'Al-Fatiha | règles présentes dans Al-Fatiha |
| 5 | mots fréquents, petites phrases | noun sakina, mim sakina, arrêts |

Chaque leçon : règle, source, exemple, écoute, exercice. Textes rédigés par nous, **relus par un enseignant avant affichage**. Progression séparée de FSRS Hafiz, avec sa propre clé. Jamais de certification de la prononciation. Aucune leçon n'est encore écrite.

## Étendre à tout le Coran

Le format accepte les 114 sourates. Il restera à produire les paquets, à gérer les versets regroupés et à charger chaque édition à la demande (1 à 2 Mo estimés). Une relecture religieuse doit précéder l'ouverture.

## Points pour la relecture

- **Verset 7** : le commentaire français et arabe cite les juifs et les chrétiens comme exemples. C'est le texte de l'éditeur, qu'on ne peut pas modifier. À faire valider par une personne qualifiée avant toute diffusion.
- **79:21** : le Mukhtasar français écrit « Moïse » à la place de « Pharaon ». Vérifié sur QuranEnc et comparé à l'arabe. À signaler avant d'étendre.
- Les mots-clés ne comprennent pas toutes les tournures. Une question mal comprise est refusée, sauf si tous ses mots sont dans un passage.
- Textes turcs, allemands, anglais et arabes de l'interface : relecture par des natifs nécessaire.
- Les versions en cache des anciens navigateurs et le téléphone réel n'ont pas été essayés.
