# Audit éditorial et technique — V107 (11 décembre 2026)

## État de référence
V106, 99ef76f : 8/8 workflows réussis. 211 identifiants de fiches : 40 coraniques (30 dans duas-quran.mjs, 5 complémentaires dans duas-view.mjs, 5 historiques dans l'accueil de la rubrique) et 171 fiches issues de hadiths. Les 171 fiches correspondent à 146 identifiants de source de hadith distincts, pas à 171 hadiths indépendants. Les tests de CI valident la technique, pas l'authenticité religieuse.

## Recoupements
Comparaison automatisée des 171 textes arabes du catalogue quotidien, sans diacritiques, ponctuation, espaces, et avec normalisation des variantes d'alif et ya. Deux paires identiques :
- bukhari:5376-meal / muslim:2018a-home : Bismillah, repas / entrée au domicile. [Muslim 2018a](https://sunnah.com/muslim:2018a) rapporte la mention du nom d'Allah dans les deux circonstances.
- muslim:2734a-meal / bukhari:6224-sneeze : Alhamdulillah, repas / éternuement. [Muslim 2734a](https://sunnah.com/muslim:2734a) confirme la louange pour le repas et la boisson.

Ces cartes restent séparées pour la recherche par situation et la compatibilité des favoris. Elles ne constituent pas quatre textes différents. Toute nouvelle paire identique doit faire l'objet d'une décision éditoriale explicite. Six relations d'inclusion textuelle (minimum 25 caractères normalisés) à revoir dans leur contexte :
- bukhari:1154-nightwake / bukhari:6403-tahlil
- bukhari:6330-gifts / bukhari:6403-tahlil
- bukhari:6330-gifts / muslim:593a-gifts
- muslim:477-rising / muslim:593a-gifts
- bukhari:6403-tahlil / muslim:594a-exclusive
- bukhari:6403-tahlil / bukhari:6385-return

Le recoupement ne constitue pas automatiquement une erreur : le contexte, la longueur et la pratique peuvent différer. Ce contrôle n'est pas un audit sémantique exhaustif. Les dix fiches coraniques historiques/complementaires ne faisaient pas partie de cette comparaison initiale. La vérification indépendante des contenus, références, traductions et translittérations reste à faire.

## Qualification des hadiths
L'ancien libellé générique indiquait « Sahih hadis » en turc et « حديث صحيح » en arabe, même lorsque la source affichait hasan. Le libellé est désormais neutre dans les cinq langues ; le degré précis et son évaluateur restent affichés via dailyDuaSourceLabel.
Contrôle ponctuel de références :
- [Tirmidhi 3501](https://sunnah.com/tirmidhi:3501) : Hasan (Darussalam).
- [Tirmidhi 3502](https://sunnah.com/tirmidhi:3502) : Sahih (Darussalam) ; le texte du recueil rapporte également l'appréciation hasan gharib d'At-Tirmidhi.
- [Abou Dawoud 4859](https://sunnah.com/abudawud:4859) : Hasan Sahih (Al-Albani).
- [Abou Dawoud 5068](https://sunnah.com/abudawud:5068) : Sahih (Al-Albani) ; libellés matin et soir conformes à cette édition.
- [Tirmidhi 3513](https://sunnah.com/tirmidhi:3513) : Sahih (Darussalam), variante karīm signalée dans la traduction de l'édition.
- [Bukhari 6336](https://sunnah.com/bukhari:6336) et [6397](https://sunnah.com/bukhari:6397) : contexte historique confirmé.
- [Muslim 593a](https://sunnah.com/muslim:593a) : rappel après le salut, non confondu avec la formule après l'inclinaison.

## Audio
20 associations directes dans duas-audio.mjs, soit 9,5 % des 211 fiches. 191 sans enregistrement dédié ; les passages coraniques peuvent aussi utiliser le lecteur du Coran (verset complet parfois plus long). 18 hadiths et 2 références coraniques ont une association directe. Le registre de vérification historique décrit des tests de fichiers et indique que l'écoute humaine est encore à effectuer. Le contrôle V107 ne retélécharge pas les fichiers. Les 18 associations de hadith concordent avec les textes présents selon la normalisation stricte de l'audio ; les deux références coraniques sont couvertes par les tests existants. Le nouveau test contrôle la concordance entre registre, catalogue et références.
Licence du fournisseur [OpenDua](https://opendua.org/licence/audio) consultée : CC BY 4.0, crédit « Recitation by Muhammad Jumah for OpenDua. », licence et lien, aucune présentation impliquant une approbation par le fournisseur. Pas de nouvel enregistrement intégré sans contrôle de concordance exacte, téléchargement et décodage. Aucun enregistrement inventé.

## Suite
Relecture religieuse indépendante, couverture audio avec vérifications réelles, présentation éventuellement groupée des textes longs, puis 99 noms et 40 hadiths Qudsi. Aucun retrait de fiche ni migration de favoris. Aucun test local via le connecteur. CI V107 à confirmer ; aucune fusion.
