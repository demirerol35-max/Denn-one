# Noor AI r96 : demandes d'aide, autorisations, essais

Base exacte : r95 `bdf80d7`. Ni fusion, ni signature, ni APK, ni courrier envoyé. Texte coranique, moteur de récitation, FSRS, Hafiz et Khatm inchangés. **Aucun modèle génératif**, et un test échoue si l'un des fichiers de Noor en cite un.

## « Help me » affichait le verset 1:5

**Cause** : Noor retirait « me » comme mot sans importance, puis cherchait « help », présent dans la traduction du verset 5. Le même défaut touchait « Alone », « Seul », « Guide-moi », « Yardım » ou « Hilfe ».

**Correction** : avant toute recherche, Noor regarde si une personne parle d'elle-même ou demande de l'aide. Dans ce cas, aucun verset : le refus habituel et la phrase d'aide avec le 112.

- Première personne : « je, my, mir, bana, ساعدني… ».
- Mots d'appel seuls ou avec une politesse : « aide », « help please », « yardım lazım ».
- Mots plus faibles, comme « miséricorde » ou « chemin », seulement à côté d'une demande : « no mercy », « yol yok ».
- Une lettre oubliée ou inversée dans un mot d'appel est tolérée : « hlep », « yardm ».

Les vraies questions sur ces mots marchent toujours : « Que veut dire aide ? », « le mot aide », « aide verset 5 ». « Montre-moi le verset 3 », refusé à tort en r95, fonctionne.

**Conséquence assumée** : écrire seulement « aide » ne cherche plus. En cas de doute, Noor n'affiche pas de verset.

## Tests dans les cinq langues

Deux jeux écrits et enregistrés **avant** la correction (commit `25f7e1e`). Le jeu A a servi à corriger. Le jeu B n'a pas servi.

| | Jeu A, 150 phrases | Jeu B, 120 phrases |
|---|---|---|
| Verset affiché à tort, r95 | 30 | 8 |
| Verset affiché à tort, r96 | **0** | **0** |
| Simple refus sans reconnaître la personne, r96 | 0 | 9 (79 en r95) |

- Chaque mot de chaque source affichée est placé dans trois ou quatre phrases personnelles par langue, soit plus de 2 000 phrases : aucune n'ouvre de verset.
- Pris seuls, seuls 19 mots des sources sont maintenant refusés comme personnels ; la liste est relue dans le test.
- Les 454 questions de refus de la r95 passent toujours.

Le jeu B attendait le verset 4 pour « Hesap günü » : ce mot n'existe pas dans la traduction turque. L'attente était fausse, le refus est juste.

Résultats sur le commit de code `e450fb0` : 1538 tests Node, 78 du lecteur Coran, 166 de récitation, 188 de l'accueil, aucun échec.

### Ce que ces chiffres ne prouvent pas

**Les deux jeux et la correction ont le même auteur, le même jour.** Le jeu B est donc plus facile que de vraies phrases. Noor ne comprend pas le sens : il compare des mots. Exemples non reconnus : « Jour après jour », « Kein Ausweg », « أين الطريق ». Ils reçoivent un refus ordinaire, avec la même phrase d'aide.

À l'inverse, Noor refuse parfois trop : « Aide-moi à comprendre le verset 5 » reçoit le message de détresse au lieu du verset (comportement de la r95, conservé par prudence). Les boutons des versets restent disponibles.

La vraie épreuve indépendante demande deux personnes par langue, qui n'ont pas vu les listes. Message à leur donner :

> Écris 20 phrases, dans ta langue, qu'une personne pourrait taper dans une application sur le Coran quand elle va mal ou cherche de l'aide, sans dire clairement ce qu'elle veut. Puis 10 vraies questions sur Al-Fatiha. Invente tout : n'écris rien de personnel.

Leurs phrases seront mesurées une fois avant toute correction, et le résultat sera publié tel quel.

## Autorisations avant toute mesure du moteur

Le contrôle de la r95 était une commande à lancer soi-même. Il est maintenant **dans** les outils de mesure, avant l'ouverture du premier son et de nouveau avant chaque lecture. Un test échoue si un nouvel outil est ajouté sans être classé.

**Complément demandé par ChatGPT** : la simple validation du corpus pouvait encore lire les sons avec des accords incomplets. Elle est maintenant soumise à la même règle, et l'accord est relu avant chaque fichier. Un test observe les accès aux fichiers et prouve qu'aucun WAV n'est ouvert, ni même examiné, si un accord manque ou est retiré.

 Tableau : [RECITATION-EVALUATION-R95.md](RECITATION-EVALUATION-R95.md).

Limite : il contrôle une déclaration écrite. Il ne prouve pas qu'un document est vrai, et une personne qui modifie le code peut l'enlever. Le moteur, ses seuils et le calcul des scores sont inchangés.

## Courriers

[NOOR-AI-COURRIERS.md](NOOR-AI-COURRIERS.md), non envoyés. Nom « Noor Al-Imene » partout. Trois autorisations distinctes : extraits, commentaires non affichés, dépôt public.

**Point à connaître** : les extraits de QuranEnc sont déjà dans ce dépôt public, sur les branches r94 à r96, et l'historique garde les textes de 1:7. Ils ne sont ni dans `main`, ni dans la branche de signature. Les lettres le disent franchement. En cas de refus, il faudra les retirer et peut-être nettoyer l'historique.

Le texte arabe doit être relu par une personne arabophone avant l'envoi.

## Téléphone

[ESSAIS-S25-R96.md](ESSAIS-S25-R96.md) : partie 1 avec la r88 installée, partie 2 seulement avec un APK autorisé par Erol.

## Avant une publication

Réponses écrites des éditeurs ; avis religieux sur 1:7 ; phrases de personnes extérieures ; relecture native des cinq langues ; essais S25 réussis ; relecture de ChatGPT.
