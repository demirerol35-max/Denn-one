# Noor Al-Imene — recette de lancement Récite toi-même

## Décision du propriétaire (14 décembre 2026)
Récite toi-même est une fonctionnalité phare. La publication publique exige un parcours fonctionnel complet dans le périmètre annoncé, sans abonnement ni paiement. Toute anomalie bloquante empêche la publication. Le module communautaire reste également obligatoire avant lancement. La bêta privée reste autorisée pour effectuer la recette.

## État constaté dans le dépôt
- Candidat logiciel V182 1ae91b97bdb103cc69a22a9818e86191a925259f : 8/8 workflows verts, dont Intelligent recitation regression 49316359382 et Android 49316359340.
- recitation-core.mjs : lecture, mémorisation, examen et enseignant ; classes wrong_word, omitted_word, skipped_passage, added_word ; validation de positions, historique, bilan, progression, échanges d'examen et protection optionnelle par clé.
- vision.html : interface Tilawa, suivi des mots, révélation progressive, panneau des erreurs, sélection de sourate et verset, microphone classique en alternative. Modèles ONNX et ressources Tilawa versionnés ; tests de runtime local et d'intégrité présents. Le fait qu'ils soient dans le dépôt ne prouve pas qu'ils sont disponibles hors connexion sur le téléphone.
- tests/fixtures/tilawa.cjs rejoue des événements simulés et précise explicitement ne pas mesurer la précision de la reconnaissance vocale. Les tests navigateur vérifient l'intégration et l'affichage, pas l'analyse acoustique réelle. Aucun résultat physique acquis ici.
- Hafs et Warsh sont distincts dans le lecteur Coran ; vérifier explicitement les éditions et variantes prises en charge par le moteur de récitation. Ne pas annoncer une reconnaissance Warsh sans validation séparée et ne pas comparer une récitation Warsh au texte Hafs par défaut.

## Accès et connectivité
- Sans compte : fonctions de récitation locale, apprentissage et historique local accessibles gratuitement ; aucune obligation de connexion Google pour un exercice personnel. Connexion authentifiée réservée aux fonctionnalités distantes qui la nécessitent, notamment communauté et synchronisation. Les échanges d'examen chiffrés par fichier peuvent rester locaux selon leur fonctionnement existant ; ne pas exiger de compte inutilement.
- Sans Internet : ressources déjà accessibles localement, Coran téléchargé, historique, entraînements compatibles. Prévoir une préparation explicite du modèle vocal et des textes nécessaires avec espace disponible, progression, annulation et reprise si techniquement réalisables. Ne pas afficher « prêt hors ligne » avant un contrôle réel des ressources. Si le moteur ne fonctionne pas, message traduit et alternative honnête. Ne pas envoyer l'audio vers un service distant sans information et choix explicite. Le micro classique dépend du navigateur/OS et n'est pas garanti local.

## Recette bloquante
| ID | Essai | Résultat attendu | État |
|---|---|---|---|
| R01 | Ouvrir sans compte, choisir une sourate courte puis longue | Rubrique accessible, texte et plage corrects ; vérifier catalogue des 114 sourates et éditions prises en charge | À faire |
| R02 | Premier chargement du modèle ; réseau interrompu, manque d'espace, reprise | Etat clair, pas de blocage permanent ni fausse disponibilité | À faire |
| R03 | Micro réel autorisé, refusé, révoqué ; interruption | Démarrage uniquement volontaire, arrêt effectif et nouvelle tentative possible | À faire |
| R04 | Plusieurs lecteurs volontaires, voix et rythmes différents, silence et bruit | Suivi indicatif des mots ; pas de progression fictive ; noter les limites et faux positifs | À faire |
| R05 | Mot erroné, mot omis, ajout, saut et autocorrection | Signaler uniquement les différences confirmées, distinguer incertitude et erreur, ne pas inventer d'évaluation | À faire |
| R06 | Lecture guidée et suivi sur plusieurs pages | Correspondance mot/verset, défilement stable, navigation manuelle et reprise cohérentes | À faire |
| R07 | Mémorisation, révélation progressive et passage choisi | Ne révéler que les mots reconnus, conserver plage, masquer correctement ; ne pas compter les indices comme récités | À faire |
| R08 | Examen commence/continue/aléatoire | Consigne correcte, plage bornée, pas de révélation ou score artificiel, bilan exploitable | À faire |
| R09 | Bilan et historique | Mots/versets à revoir, aucune note maximale sur silence ou passage incomplet ; sauvegarde unique et reprise locale | À faire |
| R10 | Rotation, arrière-plan, appel, retour, autre rubrique, relance | Arrêt du micro hors exercice, aucune session concurrente, état explicite ; pas d'écoute involontaire | À faire |
| R11 | Après préparation, mode avion et redémarrage | Tester moteur réel et textes, distinguer ressources manquantes de panne micro ; ne pas promettre fonctionnement non constaté | À faire |
| R12 | Cinq langues, RTL, gros caractères, portrait/paysage | Boutons, erreurs, aide, contraste et versets lisibles ; aucun mélange de langues non intentionnel | À faire |
| R13 | Échange d'examen et sauvegarde privée, deux appareils | Résultat correspondant à la consigne, mauvaise clé refusée, clé non sauvegardée ; pas de promesse anti-triche | À faire |
| R14 | Audit réseau et confidentialité ; comparaison Hafs/Warsh | Vérifier les flux audio/texte réels, droits des modèles, exactitude des variantes et notices ; pas de certification tajwid | À faire |

## Validation
Utiliser des appareils et comptes de test, notamment Samsung Galaxy S25 Ultra et iPhone selon capacité réellement disponible. Échantillons vocaux de volontaires consentants, ne pas stocker ni publier les enregistrements sans autorisation. Documenter version, appareil, langue, édition, sourate/plage, résultat attendu et observé. Fixer un corpus de passages et critères mesurables avec le propriétaire et un relecteur compétent ; publier les limites constatées, pas de pourcentage de précision inventé. Aucune note automatique ne remplace un enseignant qualifié. Les tests de régression existants restent obligatoires ; ajouter des tests ciblés pour chaque correction. Pas de suppression de tests ni de publication avant clôture des défauts bloquants.

## Couverture automatisée ajoutée en V187

Les essais R02, R03, R05, R09 et R10 restent à réaliser sur appareil. Les tests de capture modélisent la réponse tardive du moteur, de la permission et de l’écoute. Les scénarios navigateur rejouent les événements du moteur et simulent les pistes audio. Ils couvrent notamment Retour, l’arrêt suivi d’une nouvelle tentative, la correction d’un mot en fin de séance, le silence et une écriture refusée. Aucun enregistrement vocal réel n’est utilisé.

Pour la recette sur téléphone, quitter la rubrique pendant le chargement, puis pendant la demande d’accès et enfin pendant la récitation. Vérifier la disparition de l’indicateur micro du système et l’absence de reprise au retour. Comparer les derniers mots avec le bilan unique enregistré. Répéter avec le microphone classique lorsqu’il est disponible et contrôler le comportement après révocation de la permission.

## V210 — préparation du modèle et du runtime
Délai d'inactivité réseau de 30 secondes par fichier (pas de limite globale si les données progressent), annulation propagée au téléchargement et au lecteur de flux. Les fichiers partiels ne sont pas enregistrés ; les fichiers complets vérifiés par SHA-256 sont conservés et réutilisés à la prochaine tentative. Deux tests Node simulent une réponse bloquée avant les en-têtes ou au milieu du flux, l'annulation et la reprise. La disponibilité réelle sur appareil et les essais R02/R11 restent à constater.

## V211 — cohérence des corrections
Les événements confirmés, résolus et incertains restent distingués. Une confirmation explicitement horodatée à l'instant de la résolution ou plus ancienne ne réactive pas une erreur corrigée ; une confirmation ultérieure peut la réouvrir. Les événements sans horodatage conservent leur ordre d'arrivée. Une erreur réouverte n'est plus comptée comme autocorrigée ; une résolution seule ne compte pas comme un mot reconnu. Tests Node sur les quatre classes d'erreur et scénario Chromium avec surlignage puis bilan. La précision acoustique et les essais R04/R05/R09 sur matériel restent à vérifier.

## V212 — intégrité du bilan et des statistiques
Le stockage et la restauration refusent une note non entière, supérieure à la couverture reconnue, ou un nombre d'indices supérieur au nombre de mots. Les statistiques dédupliquent les tentatives par identifiant et comptent la récurrence d'une erreur de mot/classe une fois par séance, en conservant la date la plus récente. Les erreurs individuelles du bilan ne sont pas supprimées. Tests Node et restauration de sauvegarde. Ces contrôles ne prouvent pas la qualité acoustique ni l'authenticité d'une note importée ; R04/R05/R09/R13 restent à réaliser physiquement.

## V214 — révision personnalisée
La liste des versets à revoir regroupe les points confirmés de l'historique local par sourate/verset et classe selon la récurrence maximale d'un point, puis le nombre de points et la date. La sélection prépare un seul verset en mémorisation si la sourate est déjà chargée et aucune séance en cours ; elle ne démarre pas le micro. Cinq langues. Ne pas interpréter la liste comme un diagnostic de tajwid actuel. Tests de regroupement et de préparation navigateur ; recette réelle toujours nécessaire.

## V215 — suivi des révisions
Une priorité historique peut être différée après une séance de mémorisation strictement ultérieure, limitée au verset, complète (tous les mots reconnus), note 100, sans indice, sans événement d'écart et sans interruption. Un nouvel écart confirmé réactive le verset ; l'historique et ses compteurs restent intacts. Ni lecture guidée, ni séance partielle, ni examen, ni résultat incertain ne lèvent cette priorité. Le suivi indicatif ne certifie pas le tajwid. Deux tests couvrent la règle et le parcours simulé. La reconnaissance acoustique reste à vérifier sur appareil.

## V216 — examen surprise ciblé
Dans la liste de révision, un bouton choisit aléatoirement un verset prioritaire valide de la sourate chargée. Il prépare un examen autonome limité à ce verset, sans démarrer le micro. Le mode examen masque les réponses pendant la récitation et le bilan conserve le passage réellement évalué. Les autres sourates et les coordonnées invalides sont exclues ; aucun résultat n'est créé si la sélection échoue. Tests Node et navigateur. Le tirage n'est pas un dispositif anti-triche et l'évaluation acoustique reste à tester.

## V217 — bilan autonome distinct
Le panneau de révision distingue les examens autonomes des entraînements et des examens avec enseignant. Les tentatives interrompues et non évaluées restent comptées séparément, sans entrer dans la moyenne. Les résultats sont dédupliqués ; le dernier score est déterminé par la date de fin, pas par l'ordre du stockage. Le compteur de séances complètes sans écart signalé exige tous les mots reconnus, aucun indice ni événement d'écart. Aucun résultat n'est assimilé à une certification de tajwid. Cinq langues, tests Node et navigateur. Recette réelle encore nécessaire.

## V218 — objectif quotidien de mémorisation
Objectif local réglable de 1 à 10 versets (3 par défaut). Le compteur déduplique sourate/verset et ne compte que les séances ciblées de mémorisation achevées le jour local courant, tous mots reconnus, sans indice ni événement d'écart, sans interruption. Réinitialisation à minuit local, sans effacer l'historique. Préférence locale non synchronisée, cinq langues, tests Node et navigateur. Cette mesure indicative ne certifie pas le tajwid. Recette réelle nécessaire.

## V219 — calendrier des sept derniers jours
Le panneau d'objectif affiche sept dates calendaires locales, aujourd'hui inclus, avec nombres de versets travaillés, barres de progression et jours actifs/objectif atteint. Les règles de V218 sont communes au compteur quotidien et hebdomadaire ; un verset ne compte qu'une fois par jour mais peut être retravaillé un autre jour. Comparaison explicite avec le réglage actuel, pas un historique des anciens objectifs ni un total de versets mémorisés à vie. Navigation de dates sans soustraction fixe de 24 h. Cinq langues, tests Node et navigateur. Recette réelle nécessaire.

## Candidat de recette V219
Les huit workflows du commit 0d09c4eee81bcd0e9ae817e6a33248b9657d3f72 ont réussi. L'archive Android signée pour les essais est disponible dans le run 49677181315, artefact 16944169297. Tous les états matériels R01–R14 restent à faire. Pour la première séance de recette : vérifier l'accès sans compte, choisir Al-Ikhlâs, tester une lecture correcte puis une omission, répéter en mémorisation ciblée, vérifier le bilan et le calendrier. Tester séparément l'examen masqué, l'arrêt du micro et le fonctionnement en mode avion après préparation. Ne pas confondre les événements simulés de CI avec une mesure de la précision vocale.

## V232 — accessibilité du suivi local
Le panneau d'objectif et de révision préserve le focus lors des actualisations, y compris les changements de langue et de stockage, et utilise les libellés historiques des cinq langues pour suivre les enregistrements locaux. Test navigateur ciblé. Aucun résultat acoustique ou matériel présumé ; R09/R12 restent à constater sur appareil.

## V233 — révisions par sourate
Le panneau peut filtrer les priorités sur la sourate sélectionnée ou toutes les sourates. Le tirage d'examen surprise est limité à la sourate chargée, après filtrage avant la limite de classement. Le filtre ne modifie ni l'historique ni les statistiques et ne démarre pas le micro. Tests unitaires et navigateur ; R08/R09 restent à confirmer sur matériel.

## V234 — prochain verset de l'objectif quotidien
Le bouton propose le premier verset non compté aujourd'hui dans la sourate chargée, selon les règles de mémorisation ciblée de V218, et prépare un exercice borné. Aucun démarrage automatique du micro ; les ressources sont contrôlées au clic. Tous les versets déjà comptés : message invitant à choisir une autre sourate ou à réviser librement. Tests Node et navigateur, cinq langues. Ce suivi ne certifie pas la mémorisation ni le tajwid. R07/R09 restent à confirmer sur matériel.

## V235 — progression quotidienne de la sourate chargée
Le compteur spécifique à la sourate et la suggestion suivante partagent les mêmes critères que l'objectif quotidien. Les commandes de préparation n'altèrent pas une séance active ; le test Chromium vérifie la stabilité du passage et l'absence de nouvelle demande micro. La progression ne signifie pas une mémorisation définitive. R07/R09/R10 restent à vérifier physiquement.

## Recette privée — parcours de récitation mixte et critères de remise

L'expérimentation `review/noor-live-mushaf-v315` reste distincte
de la branche de développement `review/recitation-intelligence-v261`.
La recette ci-dessous complète R03–R06 et R09–R12, sans passer
ces contrôles matériels au vert par anticipation. Elle reproduit
le parcours signalé par Erol et utilise le volet local « Diagnostic
du suivi » du Mushaf libre, qui ne conserve ni enregistrement vocal
ni coordonnées coraniques dans ses agrégats.

| Essai prioritaire | Manipulation sur le téléphone | Attendu observable |
|---|---|---|
| B01 — accès et acquisition | Ouvrir Récite intelligente sans compte, activer Mushaf libre et démarrer volontairement | Un seul indicateur micro, texte de référence Hafs ; acquisition sans fausse note |
| B02 — changements spontanés | Réciter Ayat al-Kursi (2:255), puis Al-Ikhlas (112), Al-Falaq (113), enfin Al-Fatiha (1), sans changer de sélection ni relancer de session | Le mot ou passage détecté suit les références réellement prononcées ; le retour vers la page 1 fonctionne |
| B03 — hésitation | Marquer une pause à son rythme, reprendre un court verset connu | Si le moteur signale une perte prolongée, aide de reprise ; aucun mot actuel fictif ni erreur supposée sur le seul silence |
| B04 — consultation manuelle | Pendant l'écoute, tourner une page ou rechercher un verset, puis choisir « Suivre ma récitation » | Navigation non forcée, retour au dernier repère réel, une capture unique |
| B05 — rotation et interruption | Tester portrait/paysage, puis aller en arrière-plan et revenir, interrompre et recommencer volontairement | Pas de redémarrage involontaire de l'écoute, pas de capture concurrente ; noter tout retour inattendu à l'ouverture |
| B06 — bilan et diagnostic | Arrêter, ouvrir le bilan puis le volet diagnostic, masquer/effacer et revenir au texte | Ordre des détections retenues, alertes indicatives, compteurs techniques sans score ; effacement sans toucher à l'historique ciblé |
| B07 — hors connexion | Préparer toutes les ressources, fermer/réouvrir en mode avion, répéter B01–B03 | Disponibilité réellement constatée ou erreur claire et récupérable ; ne pas supposer que la préparation suffit |
| B08 — cinq langues et contrôle de séparation | Vérifier les libellés, le RTL, puis ouvrir le mode mémorisation/examen ciblé | Lecture et navigation lisibles ; aucune marque ou note du mode libre injectée dans les examens |

Pour chaque essai noter la révision installée, le modèle et la
version du système, la langue, le mode de connexion, le résultat
observé et les anomalies ; si utile, relever les valeurs du
diagnostic sans partager d'audio ni de contenu personnel. Une
transition signalée n'est pas nécessairement correcte, et une
pause sans callback ne constitue pas un délai mesuré. Les résultats
de R01–R14 et B01–B08 restent à relever sur appareil.

Avant toute remise d'une bêta privée :

- Verrouiller le SHA candidat, vérifier les workflows de ce SHA
  et la parité des sources Android/web. Une branche verte n'est
  pas une preuve de précision acoustique.
- Vérifier le pipeline de distribution autorisé. Au SHA
  `1da9888b3749096ab16f0f76b4fff3a68477b611`, le workflow Android
  50874289804 a réussi compilation, lint, parité, build interne
  et émulateurs API 35/36, mais les jobs `signing-settings` et
  `tested-apk` ont été ignorés : le workflow de cette révision
  les limite à `review/duas-audio-v86`. L'artefact interne
  `noor-android-ci-only` n'est pas un APK de bêta validé pour
  diffusion. Ne pas élargir les règles de signature ni déplacer
  les branches de distribution dans ce lot expérimental.
- Toute remise ultérieure doit utiliser le processus de signature
  autorisé, vérifier la provenance et le SHA du binaire exact,
  puis contrôler installation/mise à jour et stabilité physique.
- Noor AI conversationnel reste soumis à son évaluation humaine
  indépendante gelée ; un diagnostic local ou un test d'interface
  ne remplace ni cette évaluation ni les essais acoustiques.
- Pas de distribution intermédiaire ni de publication publique
  au cours de cette correction. Les anomalies bloquantes, les
  résultats physiques et les validations éditoriales non constatées
  restent explicitement à faire.

### B07 — stockage bloqué, annulation et contrôle d'intégrité

La préparation explicite Tilawa 2.5.1 et l'audit en lecture seule
bornent l'ouverture, les recherches, lectures, suppressions et
écritures du cache, l'estimation du quota et la vérification SHA-256.
Le délai par opération est de 30 secondes par défaut ; pour les
lectures en flux, il est renouvelé uniquement à réception d'octets
supplémentaires. Il ne limite pas la durée totale d'un téléchargement
lent qui progresse. Les entrées en cache sont lues à taille bornée,
avec les tailles, empreintes et URL épinglées inchangées.

Une réponse corrompue est réparable pendant la préparation ; un
stockage bloqué interrompt l'opération sans le déclarer simplement
absent ou invalide. L'audit n'ouvre ni ne modifie les caches et
n'accède pas au réseau. Une annulation arrête les mises à jour de
progression et interdit un résultat de succès ; une écriture
navigateur non coopérative déjà engagée peut toutefois se terminer
ultérieurement (seuls des octets entièrement vérifiés lui sont confiés).

Les trois scénarios de stockage bloqué sur l'ancien module
reproduisent le dépassement du délai de test. Après correction,
14 nouveaux tests synthétiques et 276 tests locaux ciblés au total
réussissent, y compris le routage exact du service worker. Le manifeste
du candidat Noor AI gelé reste vérifié. Les tests navigateur complets,
le stockage du WebView Android réel, le redémarrage hors connexion
et la reconnaissance vocale physique restent à qualifier. Aucun
nouvel APK de diffusion ni changement des règles de signature.

### B07 — ouverture du Mushaf libre et page graphique facultative

Le contrôle SHA-256 de l'index et du texte de référence est désormais
annulable côté interface et borné par le délai de 30 s par défaut.
Une lecture qui renvoie 32 blocs vides consécutifs (aucun progrès)
est refusée. Une vérification annulée ne peut ni publier un résultat
tardif ni déclencher la récupération réseau de secours. Les tailles,
empreintes, sources et limites de pagination Hafs sont inchangées.

Le manifeste graphique, la page vérifiée puis le décodage de l'image
ont chacun un délai borné. En cas d'échec, le panneau revient à l'état
graphique indisponible, laisse le texte de suivi utilisable et permet
une nouvelle demande explicite ; l'URL de l'image précédente est
libérée. Une navigation ou la fermeture du panneau annule la demande
en cours sans attendre un navigateur non coopératif. Aucun changement
du micro, de la reconnaissance acoustique, du score des examens ou du
contenu du Coran. Une opération navigateur déjà initiée peut se
terminer en arrière-plan, mais son résultat obsolète est ignoré.

Deux scénarios graphiques restent en attente indéfinie avec le
module précédent. Après correction, 8 nouveaux tests synthétiques
et 284 tests locaux ciblés au total réussissent ; les 6 tests
graphiques existants indépendants de la référence réelle passent
également. Le manifeste du candidat Noor AI gelé reste vérifié.
Les essais avec la référence complète, le WebView, un microphone
physique et le renouvellement des ressources hors ligne restent
soumis à la recette et aux workflows de la révision exacte.

### B06 — bilan des changements d'alertes du moteur

À la fin d'une écoute libre, le bilan peut désormais afficher le nombre
de points dont les alertes ont été levées et le nombre de points
devenus incertains. Le nombre de points encore à relire reste celui du
parcours guidé. Le calcul ne retient que des alertes ayant réellement
été confirmées par le moteur puis la dernière transition acceptée de
chaque identifiant, sans compter les annulations d'alertes inconnues.
Les doublons sont regroupés par mot et classe pour les écarts de mots,
par verset repère et classe pour les ajouts/sauts. Une confirmation
encore active prévaut sur l'incertitude, qui prévaut sur la résolution.
Les points incertains ne deviennent pas des erreurs confirmées et
les alertes levées ne constituent pas une certification de la lecture
ou une mesure d'autocorrection acoustique.

Les deux compteurs additionnels sont calculés une seule fois après
l'arrêt, en mémoire, dans les cinq langues. Ils disparaissent lors du
masquage, de l'effacement ou de la nouvelle écoute. Si le plafond
existant des confirmations acceptées est dépassé, le bilan signale
qu'il est partiel ; les alertes déjà acceptées peuvent toujours être
résolues. Aucun nouvel historique, enregistrement vocal, score,
donnée de compte ou appel réseau. Aucun changement de modèle, seuil
acoustique, examen ciblé ou du candidat indépendant Noor AI.

Quatre nouveaux tests unitaires couvrent la priorité des états et
leurs doublons, les repères de versets, les callbacks hors ordre et
l'effacement, ainsi que l'indication de la limite. 288 tests locaux
ciblés réussissent. Le scénario navigateur étendu vérifie, sur le
parcours mixte, deux points restant à relire, quatorze points dont
les alertes sont levées et un devenu incertain, les cinq langues et
l'absence de report sur l'écoute suivante. Syntaxe vérifiée ; exécution
complète à la CI. Le manifeste indépendant reste vérifié. La précision
acoustique du moteur ne peut être déduite de ce bilan simulé.

### B02 et B06 — retrait d'une position et alerte sur le mot

Dans le Mushaf libre, si le moteur retire effectivement une position
suivie, les alertes « mot à vérifier » de cette position antérieures
ou simultanées au retrait passent en incertitude dans le bilan local.
Une confirmation tardive de la même période est ignorée, même avec
un autre identifiant. Une nouvelle confirmation plus récente peut
rétablir le point à relire. Les omissions, ajouts et sauts de passage
restent indépendants. L'historique brut du vérificateur reste intact.
Les instants de retrait restent en mémoire pour la séance uniquement.

Le scénario simulé B02 inclut maintenant une alerte sur le premier
mot d'Al-Ikhlas, suivie d'un retrait lors du retour à Al-Fatiha
puis d'une confirmation ancienne reçue en retard. Le deuxième mot
d'Al-Ikhlas reste suivi. Le bilan attendu pour cette variante est
de deux points à relire, quatorze levés et deux incertains.
La vérification au microphone sur téléphone reste à effectuer.
