# Noor AI : architecture proposée

Étude du 2 janvier 2027. **Aucun code, modèle, contenu ni service n'est ajouté.** Rien n'est activé. Document seul, séparé des corrections Khatm (r93).

**Fiabilité des sources.** Les sites cités n'étaient pas ouvrables depuis l'environnement de travail. Les faits viennent d'une recherche web sur ces pages, pas de leur lecture intégrale. Chaque licence et chaque prix doivent être relus à la source avant tout usage. « À confirmer » signifie qu'aucune preuve suffisante n'a été trouvée.

## 1. Recommandation

1. **Commencer par le contenu, pas par le modèle.** Un tafsir sourcé, des leçons et un moteur de recherche hors connexion servent tout le monde, gratuitement et sans risque d'invention.
2. **Le modèle choisit et cite ; il n'écrit jamais la religion seul.** Coran, hadith et tafsir sont affichés mot pour mot par l'application, depuis des fichiers vérifiés.
3. **IA locale et facultative d'abord.** L'IA distante n'est qu'une option ultérieure, plafonnée, à décider séparément.
4. **Aucune fatwa.** Une question de jurisprudence ou personnelle est orientée vers une personne qualifiée.

Pourquoi cette prudence : sur un banc d'essai de droit musulman, le meilleur de 9 modèles atteint environ 68 % de réponses correctes et 21 % d'inventions ([IslamicLegalBench](https://arxiv.org/html/2602.21226v1)). Avec recherche dans le Coran, une configuration mesurée reste à 57 % ([IslamicFaithQA](https://www.arxiv.org/pdf/2601.07528)). Ajouter des sources aide, mais ne suffit pas.

## 2. Vue d'ensemble

```
Question (texte)
   │
   ▼
1. Tri local ── urgence, fatwa, hors sujet ──► réponse écrite d'avance
   │
   ▼
2. Recherche locale dans les paquets vérifiés (Coran, tafsir, hadith, leçons)
   │
   ├─ rien de solide ──► « Je n'ai pas de source pour répondre »
   ▼
3. Passages trouvés : affichés tels quels, avec référence   ◄── fonctionne sans IA
   │
   ▼  (facultatif)
4. Modèle local ou distant : relie et simplifie les passages
   │
   ▼
5. Contrôle : chaque phrase renvoie à un passage fourni ; verset ou hadith
   écrit par le modèle = réponse rejetée, retour à l'étape 3
```

| Couche | Rôle | État actuel |
|---|---|---|
| Paquets de contenu | fichiers versionnés, empreinte, licence, crédit, langue | modèle existant : verrou des pages du Mushaf |
| Recherche locale | mots, racines, puis vecteurs de sens | recherche Coran présente ; laboratoire de vecteurs prêt |
| Noor conversation | tri, réponses, citations | questions guidées présentes, classifieur gelé |
| Parcours | arabe, tajwid, Hafiz, Khatm | Hafiz, FSRS et Khatm présents |
| Modèle | optionnel, remplaçable | aucun |

Chaque module fonctionne seul. Retirer le modèle ne casse rien.

## 3. Sources et licences

Critère : usage gratuit dans l'app, copie hors connexion, droits prouvés, crédit possible. Le caractère gratuit de l'app **ne donne pas** le droit de copier une œuvre.

| Contenu | Source | Ce qui est établi | Décision |
|---|---|---|---|
| Texte coranique | référence déjà figée | inchangée | garder |
| Tafsir AR, FR, EN, TR | [Al-Mukhtasar, QuranEnc](https://quranenc.com/en/browse/french_mokhtasar/97) (Tafsir Center) | republication permise sans modification, avec éditeur, source et [version cités](https://quranenc.com/en/browse/turkish_mokhtasar), et mise à jour. Éditions FR et TR trouvées ; EN et AR à confirmer | **premier choix** |
| Tafsir DE | aucun trouvé | l'allemand du Mukhtasar n'a pas été trouvé | traduction QuranEnc étiquetée « traduction, pas tafsir », ou demande à l'éditeur |
| Tafsir al-Muyassar (AR) | Complexe du Roi Fahd | des projets tiers citent CC BY 4.0 via le Tafsir Center ; permission du Complexe [non prouvée](https://github.com/7thramzy/atharapp/issues/61) | attendre un écrit |
| Ibn Kathir, Tabari, Qurtubi | éditions diverses | textes anciens, mais éditions et traductions modernes protégées | œuvre par œuvre |
| API Quran Foundation | [conditions](https://api-docs.quran.foundation/legal/developer-terms/) | gratuite, dons acceptés ; entraînement **et évaluation** d'IA interdits ; recherche documentaire dans l'app distincte ; [stockage limité à une semaine](https://api-docs.quran.foundation/docs/tutorials/faq/) hors synchronisation prévue | en ligne seulement ; pas de base hors connexion |
| Traductions Tanzil | [Tanzil](https://tanzil.net/docs) | non commercial ; droits des traducteurs | éviter si QuranEnc suffit |
| Grammaire mot à mot | [Quranic Arabic Corpus 0.4](https://corpus.quran.com/download/default.jsp) | libre avec crédit et lien ; fichier non modifiable ; mention GNU GPL | à faire préciser (compatibilité avec l'app) |
| Règles de tajwid par lettre | [cpfair/quran-tajweed](https://www.github.com/cpfair/quran-tajweed) | annotations CC BY 4.0, texte Tanzil | **retenir**, après alignement sur notre texte |
| Audio mot par mot | fichiers répandus dans plusieurs apps | **aucune origine ni licence prouvée** ; l'étiquette Apache d'un [dépôt tiers](https://huggingface.co/datasets/zaibihassan/Quranic-Word-By-Word-Audio-Data) ne prouve rien | ne pas intégrer |
| Récitations par verset | EveryAyah, Islamic Network | droits de redistribution [non confirmés](https://community.islamic.network/d/231-clarification-on-licensing-and-usage-rights-for-quran-recitation-api) | écoute actuelle inchangée ; nouvel usage à faire confirmer |
| Découpage temporel des mots | [QUL (Tarteel)](https://qul.tarteel.ai/resources) | code MIT ; licence variable selon la ressource | ressource par ressource |
| Hadith | sunnah.com, Dorar | [Dorar](https://dorar.net/en/api-services/terms) limite le cache à 24–48 h | garder nos hadiths déjà sourcés ; élargir après accord écrit |

Une erreur est signalée dans le Mukhtasar français ([79:21, « Moïse » pour « Pharaon »](https://github.com/quran/quran_android/issues/4256)). Le texte ne devant pas être modifié, l'app afficherait une note séparée et préviendrait QuranEnc.

## 4. Les six modules

**Tafsir par verset.** Bouton « Comprendre » sous le verset : texte intégral de l'édition, auteur, version, lien. Paquets téléchargeables par langue, lisibles hors connexion. Si une langue manque, l'app le dit ; elle ne traduit pas automatiquement.

**Assistant conversationnel.** Trois niveaux de réponse, toujours étiquetés : texte source, explication rédigée et relue, résumé par IA. Le résumé par IA est refusé pour : licite et illicite, divorce, héritage, excommunication, santé, détresse. Un signalement est accessible dans la conversation.

**Prononciation mot par mot.** Deux voies propres : (a) enregistrer nos propres fichiers avec un récitant qualifié et une cession écrite ; (b) jouer un passage d'une récitation autorisée grâce à un découpage temporel. Recommandation : (a) pour les lettres et les mots des leçons, (b) pour le reste. Pas de voix de synthèse pour le Coran. Un mot isolé se prononce autrement qu'en liaison : l'app doit l'indiquer.

**Arabe depuis zéro.** Parcours rédigé par nous, donc sans problème de droits : lettres et formes, voyelles, liaisons, lecture de syllabes, mots fréquents du Coran, petites phrases. Révision espacée **distincte** de FSRS Hafiz : autre clé, autre compteur. Le réglage FSRS existant n'est pas touché.

**Tajwid.** D'abord enseigner et montrer : règle, source classique, exemple coloré, écoute. Ensuite seulement, étudier une détection. Les systèmes publics restent autour de 47 % de F1 sur la [prononciation coranique](https://aclanthology.org/2025.arabicnlp-sharedtasks.61) : insuffisant pour corriger un fidèle. [Quran Muaalem](https://pypi.org/project/quran-muaalem/) (MIT annoncé, 1,5 Go de mémoire) est une piste de laboratoire, pas un moteur mobile. L'app ne certifie jamais un tajwid.

**Hafiz et Khatm.** Noor lit les deux bilans et propose l'ordre du jour : révisions dues, puis lecture. Il explique et ouvre l'exercice. Il n'écrit ni dans l'un ni dans l'autre, et le modèle ne voit aucune donnée personnelle. Les calculs restent ceux du code actuel.

## 5. Moteurs IA

| Option | Coût | Hors connexion | Confidentialité | Limites |
|---|---|---|---|---|
| **A. Aucun modèle** : tri, recherche, textes relus | 0 | oui | totale | pas de dialogue libre |
| **B. Petit encodeur** (environ 120 Mo) pour la recherche par sens | 0 | oui | totale | cinq langues à mesurer |
| **C. Gemma 4 E2B** via LiteRT-LM | 0 par question | oui | totale | [2,6 Go à télécharger, 0,7 à 1,7 Go de mémoire, mesuré sur S26 Ultra](https://developers.google.com/edge/litert-lm/models/gemma-4) ; Apache 2.0 ; arabe et turc à mesurer ; l'hébergement du fichier reste à financer |
| **D. Gemini Nano** du téléphone, via [ML Kit](https://developers.google.com/ml-kit/genai) | sans clé ni prix par question trouvé | oui | sur l'appareil | téléphones récents ; support du S25, arabe et quotas à confirmer |
| **E. IA distante** (Workers AI) | voir ci-dessous | non | la question quitte le téléphone | quota, compte, panne, consentement |
| F. Gemini API gratuite | – | non | – | **exclue** : en Europe, [seule l'offre payante est permise](https://ai.google.dev/gemini-api/terms) aux apps |

Ordre conseillé : A, puis B, puis essai de D et C sur le S25. E seulement si les précédents ne suffisent pas. Un modèle local ne doit jamais être chargé pendant la récitation : même mémoire que Tilawa.

## 6. Coûts

Hypothèse : 3 000 jetons lus et 500 écrits par question. Tarif [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) : 0,011 $ les 1 000 neurones, 10 000 offerts par jour **pour toute l'app**. Calcul de notre part, hors abonnement éventuel et taxes.

| Modèle | Questions offertes par jour | 90 000 questions par mois | 900 000 par mois |
|---|---|---|---|
| Qwen3 30B | environ 340 | 26 $ | 285 $ |
| Gemma 4 26B | environ 240 | 37 $ | 402 $ |
| gpt-oss 20B | environ 145 | 64 $ | 672 $ |

90 000 questions correspondent à 1 000 personnes posant 3 questions par jour. Un modèle qui « réfléchit » avant de répondre coûte plus.

**La gratuité tient avec A à D**, dont le coût ne suit pas le nombre de questions. Avec E, elle ne tient que par un plafond : 200 questions par jour au total, arrêt net au quota gratuit, aucune carte bancaire, retour automatique aux réponses locales. L'app n'affiche alors jamais « payez », seulement « Noor répond avec ses sources hors connexion ». Dépasser ce plafond demanderait des dons affectés et un accord explicite.

Coûts hors IA, à chiffrer par devis : relecture religieuse en cinq langues, récitant et studio, hébergement des paquets.

## 7. Sécurité et conformité

- **Fausse citation** : versets et hadiths insérés par l'app à partir d'un identifiant, jamais par le modèle.
- **Texte piégé** : les passages sont des données ; le modèle n'a aucun outil, aucun réseau, aucune écriture.
- **Vie privée** : une question religieuse est une donnée sensible. Local par défaut. En distant : consentement séparé, pas d'identifiant, pas de journal des textes. Analyse RGPD avant tout essai réel.
- **Transparence** : indiquer qu'il s'agit d'une IA ([règlement européen, article 50, applicable depuis le 2 août 2026](https://www.morganlewis.com/blogs/sourcingatmorganlewis/2026/08/eu-ai-acts-transparency-rules-what-went-into-effect-on-2-august)).
- **Google Play** : [signalement d'une réponse dans l'app](https://support.google.com/googleplay/android-developer/answer/14094294) obligatoire pour un assistant génératif.
- **Divergences** : nommer l'école ou l'auteur, présenter les avis reconnus, ne pas trancher.

## 8. Étapes et critères d'arrêt

Chaque étape a sa branche, ses tests et sa validation. Aucune n'engage la suivante.

| Étape | Contenu | Condition pour continuer |
|---|---|---|
| 0 | Relire les conditions à la source ; écrire aux éditeurs | droits écrits archivés |
| 1 | Format des paquets et tafsir d'Al-Fatiha et Juz Amma, AR et FR | 100 % des versets alignés, empreintes vérifiées, hors connexion |
| 2 | Recherche locale et réponses avec sources, sans IA | bon passage dans les 5 premiers : au moins 90 % par langue ; aucune réponse sans source |
| 3 | Arabe niveau 1 et cinq leçons de tajwid, sons enregistrés | relecture par un enseignant |
| 4 | Noor coordonne Hafiz et Khatm | données Hafiz et Khatm inchangées, prouvé par test |
| 5 | Laboratoire : Gemini Nano et Gemma sur S25, 500 questions au moins | 0 verset ou hadith inventé affiché ; 100 % des demandes de fatwa orientées ; au moins 95 % des phrases soutenues par leur source ; récitation non ralentie |
| 6 | IA distante plafonnée, si besoin | accord d'Erol sur coût, données et fournisseur |

Les seuils sont des propositions. Le corpus de l'étape 5 doit être écrit et relu par des personnes indépendantes. Il ne doit pas contenir de contenu Quran Foundation, dont l'usage pour évaluer une IA est interdit.

## 9. Décisions attendues d'Erol

1. Accepter le principe « le modèle cite, il n'invente pas », sans fatwa.
2. Retenir Al-Mukhtasar comme premier tafsir, en AR et FR.
3. Choisir une personne qualifiée pour relire religion, arabe et tajwid.
4. Décider si une IA distante plafonnée peut être étudiée, ou si Noor reste entièrement local.
5. Autoriser les courriers aux éditeurs (aucun n'a été envoyé).

## 10. Non vérifié

Licence exacte du Mukhtasar en EN et AR, existence en DE, origine de l'audio mot par mot, qualité arabe et turque des petits modèles, compatibilité du S25 avec Gemini Nano, prix au jour de lecture. Aucun modèle n'a été exécuté et aucune mesure n'a été faite sur téléphone.
