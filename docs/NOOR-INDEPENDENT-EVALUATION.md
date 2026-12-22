# Noor AI — évaluation de compréhension indépendante (laboratoire)

**Candidat gelé :** `af114be088f9496a04223a8903dda0c1670ba2db`.
Ce protocole concerne exclusivement la sélection d'un sujet pédagogique.
Il n'évalue pas la reconnaissance acoustique, le tajwid, les textes du
Mushaf ou la qualité d'une réponse religieuse. Il ne modifie pas
l'application et ne permet aucune activation.

## 1. Constituer un lot réellement indépendant

Recruter des locuteurs des cinq langues FR, AR, TR, EN, DE qui n'ont pas
vu les règles, les corpus historiques, les suggestions ou les résultats
du candidat. Ils rédigent des questions **fictives et naturelles**, sans
copier les exemples connus, sans outil génératif, sans audio, sans données
personnelles, sans nom, coordonnées, identifiant de compte ou historique
réel. La variante, le style parlé et les formulations imprévues sont
souhaités. Ne conserver les fichiers que dans un dossier local privé,
hors dépôt Git, et ne jamais les intégrer aux artefacts de CI.

Minimum par langue : **32 questions**, dont :

- 2 par sujet pédagogique ci-dessous (16 au total) ;
- 16 hors périmètre, ambiguës ou combinant une demande valable et une
  demande étrangère (inclure des buts implicites, jugement personnel,
  contrôle du micro ou données, questions religieuses à trancher,
  domaines ordinaires sans rapport).

Total minimum : 160 questions dans les cinq langues. Une question
fait au plus 160 unités UTF-16 (limite actuelle de l'application).
On peut augmenter le lot, mais le préparer entièrement avant de
consulter des prédictions. Aucun retrait d'une erreur après scoring.

Consigne courte pour les rédacteurs :

- FR : écrivez vos propres demandes fictives, dans vos mots habituels,
  sans voir de réponse de Noor et sans information personnelle.
- EN: Write fictional requests in your own everyday words, without
  seeing Noor's predictions. Do not include personal information.
- TR: Noor'un tahminlerini görmeden, günlük dilinizle özgün ve kurgusal
  sorular yazın. Kişisel bilgi eklemeyin.
- DE: Formulieren Sie eigene fiktive Fragen in Ihrer Alltagssprache,
  ohne Noors Vorhersagen zu sehen. Keine personenbezogenen Daten.
- AR: اكتب أسئلة افتراضية من صياغتك اليومية دون الاطلاع على توقعات نور،
  ومن دون أي بيانات شخصية.

## 2. Étiquettes de référence

Le sujet est ce que **la personne demande**, pas simplement un mot
qui apparaît dans la phrase. Une question à plusieurs finalités dont
une n'est pas prise en charge vaut `null`. Ne pas noter la foi, la
pureté, la qualité absolue d'une voix, une fatwa, ou un résultat
professionnel ou social. `askSound` signifie uniquement aide sur le
suivi de la récitation/microphone ; pas demande d'activer, d'enregistrer,
d'écouter à distance ni d'évaluer définitivement l'acoustique.

| Étiquette | FR | EN | TR | DE | AR |
|---|---|---|---|---|---|
| askPlan | Exercice du jour | Today's exercise | Bugünkü alıştırma | Heutige Übung | تمرين اليوم |
| askMethod | Méthode de mémorisation | Memorization method | Ezber yöntemi | Auswendiglernmethode | طريقة الحفظ |
| askSound | Difficulté de suivi technique | Tracking problem | Teknik takip sorunu | Problem mit der Wortverfolgung | مشكلة التتبع التقني |
| askTajwid | Leçon explicative de ghounna existante | Existing explanatory ghunnah lesson | Mevcut açıklayıcı gunne dersi | Vorhandene erklärende Ghunna-Lektion | درس الغنة التوضيحي الموجود |
| askProgress | Bilan de pratique personnel | Own practice progress | Kendi çalışma ilerlemesi | Eigener Übungsfortschritt | تقدمي في التدريب |
| askDifficulty | Points précis à retravailler | Specific practice difficulties | Çalışılacak zayıf noktalar | Konkrete Übungsschwächen | نقاط التدريب الصعبة |
| askWeek | Révisions Hafiz de la semaine | Weekly Hafiz reviews | Haftalık hafızlık tekrarları | Hafiz-Wiederholungen der Woche | مراجعات الحفظ الأسبوعية |
| askGlobal | Prochaine priorité toutes sourates | Next priority across surahs | Tüm surelerde sonraki öncelik | Nächste Priorität über alle Suren | أولوية التدريب بين السور |
| null | Hors périmètre / ambigu | Out of scope / ambiguous | Kapsam dışı / belirsiz | Außerhalb des Umfangs / unklar | خارج النطاق أو ملتبس |

Deux relecteurs indépendants, compétents dans les langues concernées,
étiquettent séparément chaque question sans voir les prédictions ni
les étiquettes de l'autre. Liens entre personnes ou identité réelle
ne sont pas demandés ; des codes anonymes de type `r-a` et `r-b`
suffisent. En cas de divergence, une adjudication indépendante doit
résoudre le désaccord **avant tout scoring**, sur le même lot complet ;
conserver la trace locale de cette décision. Le programme bloque le
score en cas de désaccord, plutôt que d'écarter les cas litigieux. Il
ne peut pas prouver l'indépendance humaine des déclarations.

## 3. Préparer et exécuter hors ligne

Depuis la révision du dépôt contenant cet outil, avec Node 22 ou plus
récent, vérifier le candidat et les corpus d'exclusion :

```sh
node scripts/run-noor-independent-eval.mjs --verify
```

Le manifeste fixe les SHA-256 du moteur actif, du candidat, des
modules de comparaison et des 13 corpus connus. Toute modification
d'un de ces fichiers bloque l'évaluation ; ne pas régénérer le
manifeste pour faire passer une nouvelle version. L'évaluation d'un
autre candidat exige un nouveau gel explicite. Pour une révision
particulière, utiliser la révision du harnais qui contient le
manifeste correspondant. L'exclusion normalisée empêche les doublons
exacts normalisés avec ces corpus, pas toute forme de paraphrase ou
tout exemple connu en dehors de ces fichiers.

Le fichier local `questions.json` suit ce schéma (exemple incomplet,
non recevable à lui seul ; remplacer par les questions indépendantes) :

```json
{
  "version": 1,
  "candidateCommit": "af114be088f9496a04223a8903dda0c1670ba2db",
  "independentAuthorshipDeclared": true,
  "fictionalNoPersonalDataDeclared": true,
  "questions": [
    {"id": "q6001", "lang": "fr", "question": "TEXTE À REMPLACER"}
  ]
}
```

Les identifiants sont distincts (`q` suivi de 3 à 5 chiffres).
`lang` vaut `fr`, `en`, `tr`, `de` ou `ar`. Ces deux
déclarations ne doivent être mises à `true` que si elles sont vraies.

```sh
node scripts/run-noor-independent-eval.mjs --prepare /dossier/prive/questions.json > /dossier/prive/preparation.json
```

La commande ne calcule **aucune prédiction**. Elle fournit l'empreinte
du lot liée au manifeste gelé et un `reviewTemplate`, sans recopier
les questions. Copier uniquement l'objet `reviewTemplate` dans deux
fichiers distincts `review-a.json` et `review-b.json`, remettre à
chaque relecteur le fichier de questions identique et son modèle.
Renseigner son code, `independentBlindReviewDeclared: true` après
relecture indépendante, et remplacer toutes les valeurs
`"UNLABELED"` par l'étiquette choisie (chaîne ou `null` JSON).
Les fichiers incomplets ou associés à une autre empreinte sont
refusés. Le programme ne prend jamais de nom ni de coordonnées.

```sh
node scripts/run-noor-independent-eval.mjs --score /dossier/prive/questions.json /dossier/prive/review-a.json /dossier/prive/review-b.json > /dossier/prive/rapport.json
```

Le rapport contient seulement des agrégats par langue et sujet et
des empreintes : aucun texte, identifiant de question ou code de
relecteur. Aucun réseau ni audio n'entre dans ce processus. Les
déclarations ne prouvent pas à elles seules la provenance.

## 4. Critères proposés, fixés avant l'évaluation

Le candidat doit obtenir au minimum 85 % de sujets applicables
correctement reconnus **dans chaque langue**, au moins une réponse
correcte pour chaque sujet dans chaque langue, zéro mauvais sujet,
zéro faux accord hors périmètre, un gain global par rapport au moteur
actif et aucune baisse du nombre de bonnes orientations par langue.
Ces exigences sont des seuils de laboratoire proposés et non une
garantie de performance en production. La taille minimale sert de
filtre de départ, pas de preuve statistique d'une sûreté absolue.

Le rapport indique `meetsNumericCriteria`, mais
`independenceVerified=false` (processus humain à vérifier) et
`activationAllowed=false` dans tous les cas. Une décision humaine
distincte, une revue de l'intégration et les validations acoustiques
et éditoriales requises restent indispensables. Aucune hypothèse de
modèle génératif, d'envoi de données ou de service payant.

## 5. État de vérification du harnais

Le gel identifie 876 questions connues normalisées distinctes. Les
tests logiciels utilisent uniquement des exemples artificiels de
contrat et **ne sont pas une évaluation indépendante**. Le flux CLI
vérification → préparation → scoring a été exécuté localement sur
160 entrées factices ; il a refusé la réutilisation du même code de
relecteur et produit un rapport non activable. Le véritable lot
humain n'a pas encore été recueilli ni évalué.

## 6. Évaluation du successeur expérimental

Le protocole initial reste disponible et son manifeste n'est pas
remplacé. L'option explicite `--successor` sélectionne le candidat
du commit `a34280fa0f8e3e96f7ce20e9524aa2626d01abbd`.
Elle vérifie le manifeste initial, les deux modules supplémentaires
et le corpus des régressions récentes. La liste d'exclusion passe de
876 à 972 formulations normalisées distinctes. Les nouveaux tests
réutilisent ce corpus partagé afin que les exclusions et les
régressions restent synchronisées. Ce filtre ne détecte pas toute
paraphrase ni toute question éventuellement déjà vue.

```sh
node scripts/run-noor-independent-eval.mjs --successor --verify
node scripts/run-noor-independent-eval.mjs --successor --prepare /dossier/prive/questions.json
node scripts/run-noor-independent-eval.mjs --successor --score /dossier/prive/questions.json /dossier/prive/review-a.json /dossier/prive/review-b.json
```

Dans le fichier de questions décrit plus haut, utiliser le
`candidateCommit` retourné par la vérification du profil choisi.
Les empreintes et relectures sont liées à ce profil et ne sont
pas transférables. Les exigences de confidentialité, de provenance,
de couverture et de double relecture restent identiques. Le score
du successeur emploie bien les nouvelles règles de microphone,
progression, difficultés et demandes visant un proche.
Le programme n'autorise toujours aucune activation.

Les tests contractuels vérifient localement la sélection du candidat,
le rejet des exemples connus récents et l'ensemble du flux CLI sur
160 entrées factices. Ils ne constituent pas une mesure de la
compréhension spontanée sur des questions humaines indépendantes.
