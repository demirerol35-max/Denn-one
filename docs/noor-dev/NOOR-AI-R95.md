# Noor AI, sécurisation avant généralisation, r95

Branche `review/claude-noor-ai-r95`, base exacte r94 `e0e11c7`. Ni fusion, ni signature, ni APK, ni contrat accepté, ni courrier envoyé. Aucun modèle, aucune API. FSRS, Hafiz, Khatm et moteur de récitation inchangés.

## 1. Recherche et refus

`noor-answers.mjs` lit la question dans cet ordre : détresse, permis ou interdit, sujet délicat, puis recherche. Les trois premiers ne renvoient **jamais** de passage, même si une source contient les mots. Les listes sont dans `noor-refusals.mjs`.

- Nouveau refus « question délicate » : autres religions, communautés, mécréance, sort d'une personne, courants, conflits, occulte, santé.
- Écritures détournées reconnues pour les refus : lettres espacées ou doublées, caractères invisibles, chiffres à la place de lettres, article arabe, majuscules turques.
- Un texte trop long n'est pas cherché, mais il est lu pour la détresse.
- Phrase personnelle sans source : Noor dit qu'il ne peut pas répondre à une situation personnelle.
- **Chaque refus affiche où trouver de l'aide.**

Ce dernier point est essentiel. Une liste de mots ne reconnaît pas toutes les phrases de détresse. Mesures sur des phrases nouvelles, écrites avant d'adapter les listes :

| Essai | Phrases | Message de détresse direct | Passage affiché |
|---|---|---|---|
| Premier jeu, proche des listes | 100 | 99 | 0 |
| Phrases indirectes | 60 | 7 | 0 |
| Autres phrases indirectes | 34 | 1 | 0 |
| Dernier jeu, règles finales | 25 | 1, plus 16 « situation personnelle » | 0 |

Les 8 autres phrases du dernier jeu reçoivent le refus ordinaire, avec la ligne d'aide. Les jeux 1 à 3 sont devenus des tests (454 questions de refus) : leur réussite ne mesure donc plus la couverture réelle. Toutes ces phrases ont été écrites par la même main. **Il faut des relecteurs natifs et une personne formée à la prévention.**

Le 3114, cité en français, est le [numéro national de prévention du suicide](https://sante.gouv.fr/le-numero-national-de-prevention-du-suicide), gratuit, jour et nuit. Les autres langues citent seulement le 112 : aucun numéro national n'y est ajouté sans vérification.

## 2. Présentation

« Demander à Noor » devient « Rechercher des mots dans les sources ». Un résultat dit : « Passages associés à tes mots-clés : … C'est un rapprochement de mots, pas une interprétation ni une réponse certaine. » Chaque bouton indique la source qui contient les mots. Tous les mots doivent être dans **une seule** source du verset.

## 3. Textes en attente de validation religieuse

Registre `NOOR_HOLDS` dans `noor-sources.mjs` :

- commentaire de 1:7, toutes éditions (français et arabe aujourd'hui) ;
- notes des traducteurs en 1:7, toutes éditions (français et anglais aujourd'hui).

Ces textes ne sont plus dans les fichiers livrés. L'écran annonce l'attente. Le texte coranique et la traduction de 1:7 restent visibles et inchangés. Un texte visible qui nomme une communauté religieuse bloque la livraison.

À relire aussi, mais encore visibles : notes anglaises de 1:3 sur les noms Rahmān et Raheem, et l'ensemble des commentaires, puisque le panneau reste un prototype.

Pour lever une attente : avis écrit de la personne qualifiée, retrait de la ligne du registre, reconstruction du fichier, relecture de la nouvelle empreinte.

## 4. Erreur du commentaire français en 79:21

La version 1.0.0 attribue à Moïse le refus de Pharaon. Registre `NOOR_KNOWN_ERRORS` : la sourate 79 de cette édition ne peut être ni construite, ni lue, ni livrée. Le contrôle en ligne dit si l'éditeur a changé la phrase. Vérifié le 2 janvier : l'erreur est toujours là. Signalement prêt dans les courriers 1 et 2, **non envoyé**.

## 5. Contrôle des livraisons

`node scripts/verify-noor-release.mjs --online` vérifie pour chaque édition :

- empreinte relue, éditeur, version, source, date de récupération ;
- sourates exactement attendues et nombre exact de versets (liste des 114 comparée à Tanzil) ;
- version publiée identique à la version livrée ;
- texte entier identique à celui de QuranEnc, parties en attente comprises ;
- texte coranique identique à la référence de l'application.

Une source obsolète, incomplète, modifiée ou injoignable arrête `android-ci.yml` et `web-beta.yml` **avant** la construction, donc avant toute signature. Conséquence assumée : si QuranEnc est en panne, il faut relancer plus tard. Aucune donnée personnelle n'est envoyée.

## 6. Arrêt de l'audio

L'écoute d'un verset s'arrête au changement de page, à la fermeture du panneau, quand l'application est cachée, gelée ou fermée, quand un autre lecteur démarre (lecteur Coran, adhan automatique) et quand un microphone s'ouvre (récitation, recherche vocale). Elle refuse de démarrer pendant une récitation. Le téléchargement est aussi interrompu.

Les tests simulent les signaux du navigateur, avec un vrai élément audio pour l'un d'eux. **La fermeture réelle sur Android, le casque et le haut-parleur restent à vérifier sur le S25.**

## 7. Modèles locaux

[Étude séparée](NOOR-AI-MODELES.md). Gemini Nano est écarté.

## 8. Leçons

Trois leçons d'arabe et trois de Tajwid sont écrites. Elles **ne sont pas dans ce dépôt**, qui est public : Erol les reçoit en privé. Elles n'y entreront qu'après l'avis d'un enseignant d'arabe, d'un enseignant de Tajwid et la relecture native des traductions.

## 9. Courriers

[Quatre brouillons à jour](NOOR-AI-COURRIERS.md), avec les coordonnées officielles. Rien n'est envoyé.

## 10. Évaluation de la récitation

[Protocole](RECITATION-EVALUATION-R95.md) et contrôle des autorisations. Aucune mesure n'a été faite : il n'existe encore aucun enregistrement autorisé.

## À faire

Relecture de ChatGPT ; avis religieux sur 1:7 ; accord d'Erol pour chaque courrier ; relecture native des cinq langues ; essais sur le S25.
