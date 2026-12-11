# Prochaines étapes religieuses — reprise du 11 décembre 2026

Ce document prépare le travail restant ; il ne signifie pas que les rubriques ci-dessous sont livrées. Priorités utilisateur : 200+ invocations, 99 noms avec explications, 40 hadiths Qudsi, apprentissage de la prière, puis widgets et personnalisation. Conserver gratuité, cinq langues, lecture interne, arabe sourcé et fonctionnement hors connexion.

## Catalogue d’invocations

État développé : 100 cartes (40 coraniques, 60 issues de Bukhari/Muslim), dont 20 associations audio. Trente nouvelles références coraniques vérifiées sont dans `duas-quran.mjs` et leur preuve dans `tests/fixtures/duas-quran-sources.json`. Un contexte différent peut justifier une carte distincte, mais ne doit pas être présenté comme un nouveau texte unique. Ne pas multiplier artificiellement les variantes pour atteindre le seuil.

Continuer par lots cohérents, avec texte arabe comparé à la référence précise, résumé clairement distingué d’une traduction intégrale, contexte, éventuelles répétitions attestées et titres FR/EN/TR/DE/AR. Les nouvelles sources autres que Bukhari/Muslim nécessiteront une désignation correcte du recueil dans l’interface et la validation des identifiants de sauvegarde : ne pas les faire passer pour Sahih Muslim.

Audio : `docs/duas-audio-verification.json` trace les vingt fichiers réellement téléchargés et décodés. Les associations utilisent une seule récitation et un texte concordant. Licence CC BY 4.0 et crédit visibles. Une vérification informatique de fichier ne prouve pas une écoute humaine ni une certification de tajwid.

## 99 noms d’Allah

Sources consultées le 11 décembre :
- [Bukhari 7392](https://sunnah.com/bukhari:7392) pour le hadith relatif aux quatre-vingt-dix-neuf noms ; ce texte ne fournit pas une liste de noms.
- [Tirmidhi 3507](https://sunnah.com/tirmidhi:3507) donne une énumération, mais la page indique le classement « Da’if (Darussalam) ». Ne pas attribuer toute cette liste au Prophète comme si cette transmission était unanimement authentifiée.
- [Coran 59:22](https://quran.com/59/22), [59:23](https://quran.com/59/23), [59:24](https://quran.com/59/24) donnent des noms explicitement présents dans le texte coranique.

Décision technique pour la suite : chaque fiche devra avoir un identifiant stable, l’arabe, une aide latine, une explication originale dans les cinq langues, un ou plusieurs passages probants et un statut éditorial. Distinguer une liste pédagogique d’une énumération prophétique attestée. Ne pas attacher automatiquement un bénéfice, un nombre de répétitions ou une promesse à un nom. Le premier lot peut partir des noms explicites de 59:22–24, avec ouverture des versets dans Deen One. Aucun nom nouvellement intégré à ce stade.

## 40 hadiths Qudsi

Point de départ consulté : [recueil des quarante](https://sunnah.com/qudsi40). Cette compilation numérote les textes, elle ne remplace pas leur référence dans le recueil d’origine. Exemple de rapprochement à contrôler mot pour mot : [Qudsi 1](https://sunnah.com/qudsi40:1) et [Muslim 2751a](https://sunnah.com/muslim:2751a) sur la miséricorde.

Pour chacun des 40 : numéro dans la compilation, texte arabe exact de la variante retenue, narrateur, recueil/numéro d’origine, appréciation d’authenticité attribuée et variantes éventuelles. Respecter les droits des traductions modernes ; rédiger des résumés originaux distinctement étiquetés ou obtenir une traduction autorisée. Une simple liste de liens ne remplit pas le besoin de lecture interne. Ne pas compter un résumé comme traduction intégrale. Aucun des quarante n’a encore été ajouté à l’application.

## Parcours de prière

Sources primaires de départ consultées : [Coran 5:6](https://quran.com/5/6), [Bukhari 159](https://sunnah.com/bukhari:159), [Bukhari 631](https://sunnah.com/bukhari:631). Elles ne suffisent pas à documenter à elles seules toutes les divergences juridiques.

Prévoir une fiche par étape avec illustration originale, texte accessible hors connexion, alternative textuelle, arabe, sens et audio autorisé. Séparer clairement obligations, pratiques recommandées et variations d’écoles ; rechercher une référence juridique attribuée pour chaque divergence plutôt que fabriquer une règle universelle. L’intention reste celle du cœur ; aucune formule verbale obligatoire à inventer. Les parcours enfant et débutant doivent utiliser le même contenu vérifié avec une présentation adaptée.

## Design approuvé à conserver

Émeraude et or, quatre widgets existants conservés, lisibilité avant décoration, réglages facultatifs de fonds/transparence, pas de permission excessive. Les possibilités d’écran verrouillé doivent être confirmées dans les API actuelles Android/Samsung/iOS avant d’annoncer une fonctionnalité. Les captures d’inspiration ne sont pas des assets autorisés à recopier. Voir `ROADMAP-2026-12-10.md` pour les choix utilisateur déjà approuvés.
