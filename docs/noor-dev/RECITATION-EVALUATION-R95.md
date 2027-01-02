# Nouvelle évaluation du moteur de récitation, protocole

Préparation seulement : aucun son collecté, aucune mesure, moteur et seuils inchangés. Le corpus et ses règles existent déjà (`scripts/recitation-corpus.mjs`) ; ce document ajoute les **autorisations**.

## Sons autorisés

**Retenu : des adultes volontaires qui s'enregistrent pour Noor**, avec un accord écrit. Objectif déjà fixé par le contrôle existant : au moins 30 personnes, 10 par niveau, 30 % pour la mise au point et le reste pour la mesure finale, deux relecteurs qualifiés des erreurs.

Exclus : EveryAyah, Quran Foundation, Islamic Network, MP3Quran, YouTube, et tout jeu qui les recopie. Une licence affichée par quelqu'un qui n'est pas titulaire des droits ne suffit pas.

| Jeu public examiné | Ce qui est annoncé | Décision |
|---|---|---|
| [quran-recitation-events](https://huggingface.co/datasets/nurlingo/quran-recitation-events) | CC BY 4.0 ; audio de deux récitants, auteurs de l'étude, qui ont chacun accepté la publication | Meilleur candidat pour un **essai technique**. Deux voix ne mesurent pas la justesse générale. Écrire aux auteurs d'abord. |
| [Quranic Audio Dataset](https://huggingface.co/datasets/RetaSy/quranic_audio_dataset) | CC BY 4.0 ; environ 7 000 récitations de 1 287 volontaires | Demander aux auteurs le texte de l'accord et l'âge des personnes : l'âge est parfois « inconnu ». |
| [quran-audio](https://huggingface.co/datasets/quranlab/quran-audio) | liens vers EveryAyah et MP3Quran | Exclu. |
| [quran-recitation-errors](https://huggingface.co/datasets/sobolev210/quran-recitation-errors) | MIT, sans explication sur l'origine | Exclu. |

## Accord du volontaire (modèle à faire relire par un juriste)

> Je suis majeur. J'accepte que Noor Al-Imene utilise mes enregistrements **pour mesurer son moteur de récitation**.
>
> - Ils ne servent pas à entraîner un modèle. Ils ne sont ni publiés ni vendus.
> - Ils sont gardés sur un support privé chiffré, sous un numéro et non sous mon nom, jusqu'au [date].
> - Je peux retirer mon accord à tout moment auprès de [contact]. Mes sons seront supprimés ; seuls des chiffres globaux resteront.
> - Ma voix permet de me reconnaître et ma récitation peut révéler ma religion : j'accepte expressément cet usage.
>
> Nom, date, signature. ☐ J'accepte aussi une réécoute par un enseignant de Tajwid.

Dans l'Union européenne, ces données sont sensibles. Un avis juridique est nécessaire avant la collecte.

## Contrôle avant toute mesure

`node scripts/verify-recitation-rights.mjs <dossier privé>` exige, pour chaque son, un document signé qui nomme l'évaluation d'une IA, valable, non retiré, d'un adulte, lu par Erol. Il bloque les sources exclues. Il contrôle une **déclaration** : il ne prouve pas qu'un document est authentique.

`rights.json`, à côté de `manifest.json`, hors du dépôt :

```json
{"version":1,"corpusId":"noor-1","documents":[{"id":"D1","kind":"volunteer","origin":"recorded for Noor Al-Imene","sha256":"…","signed":"2027-02-01","expires":null,"withdrawn":false,"adult":true,"readBy":"owner","speakers":["S001"],"uses":["ai_evaluation"]}],"recordings":{"R0001":"D1"}}
```

**Depuis la r96, ce contrôle est obligatoire et automatique.** Les outils de mesure l'appellent eux-mêmes et s'arrêtent avant d'ouvrir un seul son ; aucune option ne le désactive.

| Outil | Contrôle |
|---|---|
| Étude complète du moteur (`benchmark:recitation:local`) | avant la préparation, puis de nouveau avant chaque lecture : un accord retiré arrête l'étude |
| Calcul des scores (`benchmark:recitation`) | `rights.json` dans le même dossier ; chaque enregistrement indique son `speaker` |
| Validation du corpus (`validate:recitation-corpus`) | avant d'ouvrir un seul son, puis de nouveau avant chaque fichier : s'arrête et affiche ce qui manque |
| Délais sur téléphone | `voicePermission` : `own_voice` ou `written_permission` |
| Sons calculés (calibration, vitesse du moteur) | aucun enregistrement accepté, donc rien à autoriser |

Un son fabriqué par ordinateur a aussi besoin d'un document, `kind: "generated"`, qui dit comment il a été fait. Une vraie voix ne peut donc pas passer pour un son artificiel sans une fausse déclaration écrite.

## Mesures

1. **Mots verts à tort** sur une récitation fausse, un silence, du bruit, un autre passage. C'est la mesure prioritaire.
2. Mots justes non reconnus, basmala comprise.
3. Erreurs volontaires détectées, par type.
4. Délai, mémoire et chaleur sur le S25.

Chaque résultat est donné par niveau, langue maternelle et appareil, avec une marge d'incertitude calculée par personne. Objectifs fixés **avant** la mesure, puis corpus gelé. Le groupe final n'est mesuré qu'une fois.

Les réglages 0,35 et 0,45 ont été choisis avec des sons EveryAyah. Cette évaluation devra les confirmer ou les remettre en cause. Aucun changement sans accord d'Erol.
