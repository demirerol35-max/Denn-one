# Noor Al-Imene — experimental free Hafs Mushaf (V316)

The V315 standalone browser prototype remains available at `/experiments/noor-live-mushaf/` (serve repository root on HTTPS or loopback). V316 also adds a **Mushaf libre — tout le Coran (test)** checkbox in the existing Récite intelligente reading mode in `vision.html`. Opt-in only. Search or browse a page first, then use the existing Start/Stop buttons. One existing capture owner and native Android PCM bridge; no extra audio session or new microphone permissions. The old guided, memorization and exam modes remain intact. Manual navigation pauses automatic follow, not the microphone; Follow returns to the current confirmed location. Free reading never creates a scored practice/history record or consumes a consented passage trace. Detailed Tajweed feedback and verified graphical coordinates are not part of this pilot.

## Data, privacy and attribution

The new in-app index is `data/recitation-live-page-index.json`, derived from Tanzil Quran Metadata v1.0, copyright (C) 2008-2009 Tanzil.info, CC BY. Source: https://tanzil.net/docs/quran_metadata ; same mirror and blob as production `data/quran-divisions.json`: https://github.com/myquranapp/quran-data/blob/master/quran-data.xml, Git blob `ef53c5df61d52b565e5a952316209971e67bb191` (verified against original XML bytes). The JSON records ordered surah IDs, verse counts, Arabic/transliterated names, 604 page starts and 30 juz starts. Both the index and the exact `ref-v3` model reference are SHA-256 verified before use, including a reference retrieved from the existing prepared offline cache. The words are read from the pinned unmodified Tilawa/Tanzil reference, never generated. This is pagination of reference text, not a facsimile or verified graphical layout. Hafs only; no Warsh fallback or inference.

Tilawa by yazinsai: https://tilawa.dev/ and https://github.com/yazinsai/tilawa. Existing vendored `vendor/tilawa/v251/licenses/node_modules/@tilawa/core/LICENSE` and `NOTICE.md` cover the SDK and V3/V5 MIT weights; earlier weights and third-party data have separate terms. The source reference is derived from Tanzil and quran-transcript; keep notices, verbatim reference data and attribution. No new weights or third-party interface artwork copied. Existing pinned SDK `@tilawa/core@2.5.1`, V3 lite, V5 verifier and resource integrity checks reused. No audio sent to a server. Alerts for wrong or missed words are review prompts, not verdicts.

## Qualification

- `node --test tests/noor-live-mushaf.test.mjs tests/noor-live-panel.test.mjs`: tests indexed page boundaries, real pinned reference SHA-256, searches, simulated positions (2:255 → 113:1 → 1:1), automatic transitions, browsing, uncertain/stale events, cross-surah withdrawal, confirmed/resolved errors, cache integrity, and trace isolation.
- `npm run test:recitation`: includes standalone browser navigation and an in-app simulated PCM transport with the real reference. Checks a single native start, live page switching, a correction and its resolution, manual navigation/resume, no browser-mic request, and isolation from scored modes. These do not measure acoustic accuracy.
- Remaining: real microphone recognition on Samsung, false warnings/latency, offline device qualification, Android APK build and signed delivery, traditional graphical layout and verified word-coordinate map, accessibility/native-speaker review. Do not promote the experimental branch until these checks are complete.

## V317 — guarded graphical view

Optional **Page graphique (si validée)** inside the V316 panel. It uses the original Hafs image loader and its bounded, SHA-256 verified offline cache. The existing text and word-level corrections stay visible below the graphic. Search, RTL turns, manual browsing and recognized position all share the same page number. Image changes never restart or stop the microphone. Each navigation cancels pending requests, discards late results, revokes old blob URLs and waits for image decoding before showing the page. A missing, incompatible, invalid or corrupt graphic disables only the graphical option; reselect it to retry. All new labels and status messages are localized in the five app languages.

The published Hafs manifest must be editorially reviewed **and** contain an additional `recitationPageIndexSha256` attestation equal to the exact live page index SHA-256 (`6fb95dd3f1efac75cb188a95ceb8cc41629a2e91c60d6ff6791e49dd4c7c0b65`). This field means that reviewers verified both the graphical edition and its page boundaries against the pinned text index. Do not generate it automatically from a file hash. Older reviewed manifests remain usable in the ordinary reader but are not automatically compatible with this view. The existing `scripts/prepare-mushaf.mjs` generates unreviewed artifacts and is unchanged. No graphic edition has been activated by V317. No word positions are inferred on the graphical page; the separate text remains the accessible correction surface. Synthetic browser image fixtures are not Quran pages.

Additional unit tests cover compatibility, cancellation during loading and decoding, URL lifetimes, failed decode and retry. Browser scenarios exercise synchronized image changes alongside simulated native PCM and a fallback on missing compatibility or corrupt bytes. The real graphical pages still require documented editorial review, rights and attribution. Real microphone accuracy and Samsung device behavior still require qualification.

## V318 — local listening summary

After stopping a free Mushaf session, the panel shows the sequence of chapter detections accepted from the engine (first and last detected verse within each consecutive chapter), remaining confirmed review prompts and interrupted status. Entries are not assertions of what was actually recited; an earlier engine detection may later be corrected. No score, timing/latency claim, raw SDK event, audio, transcript, search text, identifiers, permanent storage, network analytics or export are added. The report is limited to 40 chapter transitions and explicitly marks truncation. It can be hidden, disappears when leaving free mode and is reset at the next session. All five UI languages are supported.

Unit tests exercise ordered chapter transitions, ambiguous/held/stale events, manual browsing, snapshots, resolution, bounded memory and reset. The browser test checks the report after the same simulated single native PCM session, verifies no change to scored history, and checks hiding the report.

### Real-phone pilot protocol (not an acoustic result)

1. Update using the persistently signed APK from the existing test-signing branch; do not uninstall the previous application.
2. Open Récite intelligente → reading mode → Mushaf libre — tout le Coran (test). Do not select or search a passage during this session.
3. Start once. Recite Ayat al-Kursi (2:255), then Al-Ikhlas (112), Al-Falaq (113), and Al-Fatiha (1), with ordinary pauses. Stop once.
4. Compare the detected sequence with the intended one. Note any wrong location, missed transition, delayed recognition, false warning or unresolved correction. Do not treat absence of an alert as evidence of correct tajweed.
5. The V318 report can be viewed or deliberately shared by the tester as a screenshot; it is not automatically sent anywhere. Record device and app version separately if reporting a defect.
6. Repeat in airplane mode only after preparation of the required offline model/reference assets. If data are not prepared, report the actual unavailable state. This is a separate qualification, not evidence that the whole app works offline.
7. Actual audio quality, time to recognize each passage, false positives and pronunciation evaluation require real-device tests. Do not promote this experiment to the public branch until independently qualified.

## V319 — exact verse search and faster navigation

The local Hafs index now accepts numeric references and exact chapter-name + verse combinations (e.g. `2:255`, `Al-Baqara 255`, `sourate 2 verset 255`, `Surah 2 verse 255`, `Sure 2 Vers 255`, `Sure 2 ayet 255`, `سورة البقرة آية ٢٥٥`). Common transliteration/article variants and a small set of Turkish aliases such as `Felak 3` and `İhlâs` are search-only. Exact chapter matches take precedence over prefix matches. Explicit verse searches require an exact chapter name/alias, never guess a partial name, and reject out-of-range references. Page and juz lookups accept an optional colon. The search uses the same pinned local Arabic text and metadata; it does not search translated verses or generate a new Quran text.

In-app result buttons include a short excerpt of the original reference words (centered near the match for Arabic text searches). Selecting a result moves to its page and marks the precise verse independently of recognized-word state. Page-only searches, page turns, resume-follow and new sessions clear this manual target. Enter selects the first visible result, arrow keys navigate the result list, and Escape closes it. Explicit selection focuses the target; live position events never move focus or scroll the interface. All search stays local; it does not restart the engine, score a word, change the listening summary or request another microphone. Existing five UI languages are preserved; the added aliases are deliberately not a comprehensive transliteration dictionary.

Added local tests cover the five-language reference forms, exact-vs-prefix ranking, aliases, range rejection, unchanged real Arabic previews and separation of manual search targets from tracking/reporting. The browser test checks exact same-page re-selection, keyboard navigation, page-only selection and clearing the target at session start. Acoustic accuracy still requires real-phone validation; no graphics have been editorially activated.

## V320 — directly navigable review prompts

Confirmed engine alerts now appear as local, localized review buttons, not definitive errors or a tajwid diagnosis. Each button navigates to the reference verse and focuses the exact pinned reference word for wrong/omitted-word flags. Added-word and skipped-passage alerts only navigate to a verse anchor; no extra or skipped text is inferred. Duplicate flags share one display target by class/location; the existing underlying alert count is preserved. The first 12 distinct targets are displayed with an additional-count notice. Resolved or uncertain alerts leave the list, with unchanged buttons retained across callbacks. A manual selection pauses page following without interrupting the microphone, changing recognition or correcting the engine's result; resume-follow returns to the current accepted location. No report persistence or new microphone path is added.

Unit tests exercise confirmed-only, duplicate and resolved flags, bounded rows, pinned reference text and manual-vs-live navigation. Browser fixtures exercise cross-page review navigation, exact-word focus, return to follow and withdrawal. Actual acoustic detection remains unqualified.

## V321 — every distinct review target is accessible

The review list is paginated in groups of at most 12 unique reference targets, with a localized range/total and previous/next controls. All accepted unresolved targets can be revisited rather than only the first 12. The list clamps to its last valid group when the engine withdraws flags, and a new session returns to group one. The range counts distinct display targets, not a score; the existing listening-summary count still counts raw confirmed flags. Navigating these groups does not move the Mushaf, alter engine state or restart the microphone. Only selecting an explicit reference target moves the Mushaf. Test fixtures cover 29 targets, invalid page requests, withdrawal/clamping, and selection beyond the first group during a single simulated capture.

## V322 — resume following during tracking loss

Keep the last accepted page number independently of the current tracker lock. When the learner returns from manual browsing during acquisition/loss or after stop, the control returns to that page (localized "last detected page"), with no synthesized current word or new chapter detection. A subsequent accepted position still takes precedence; a new session clears the fallback. Returning after a stop preserves the stopped/interrupted status instead of displaying readiness. With no accepted detection, follow can be re-enabled without jumping. Valid held/lost events advance the ordering watermark; malformed locked payloads, including null candidates and non-arrays, do not advance it or throw. The existing scored passage engine is not changed. Added tests cover return during tracking loss, post-stop navigation, malformed events, stale events, and real-shaped simulated browser events. No acoustic accuracy or Tajweed claims are made.

## V323 — revisit the session's detected references

The stopped-session summary includes localized review links for each accepted chapter run. A single observed verse gets one button; different first/last detections get separate buttons for the two exact reference endpoints. This is arrival order, not evidence that intervening verses were recited or correctly pronounced; a backward jump remains valid. Selecting a summary reference performs the same manual browse/focus as search, without restoring a current tracker lock, scoring, starting another microphone, changing alert counts or persisting the summary. Invalid indices/edges and stale UI snapshots are rejected. Added tests cover backward/returned chapter runs, exact endpoint navigation, unchanged in-memory report, invalid references, session reset and a simulated browser session. All five UI languages are preserved.

## V324 — native recorder interruptions

The Android PCM transport now treats an unsolicited native end-of-stream as an interruption instead of silently ending its consumer loop. A user-requested stop (or abort) still drains normally; a rejected stop acknowledgement cannot be reported as a successful flush. Both paths reuse the existing controller's bounded cleanup and cancel/release the bridge without automatically restarting or requesting another microphone. Free Mushaf displays the existing interrupted-session summary with only accepted references; scored passage behavior and the pinned recognition model are unchanged. Tests cover real-shaped synthetic PCM, unexpected EOF with one notification, failed stop acknowledgement, and a simulated in-app partial session with an interrupted report and released bridge. Real audio-route interruption and recovery still require device testing.

## V325 — Noor AI guides the free session

The existing local coaching concept extends to the ephemeral free-Mushaf summary. Four deterministic outcomes are distinguished: interrupted, no accepted detection, unresolved review prompts, or repeat a detected verse. The review method depends on the reported flag class and does not infer a pronunciation mistake or missing text from an anchor. The single next-step button focuses the exact reference word where justified, the reference verse otherwise, or the search field if nothing was accepted. An interrupted session keeps its partial summary and review references; a normal session with no alerts explicitly does not establish correctness. The user must initiate the next microphone session. Advice is authored in five UI languages, calculated locally from accepted in-memory events, and removed with the summary. No new history, grade, network request, model, or religious answer is created. This is a rule-based extension of Noor AI, not a generative model or an acoustically validated tajwid assessment.

## V326 — guided review with local advice

The first review action opens the first distinct prompt. Previous, current and next keep the local method and verse aligned across list pages, including after an interrupted recording. Added words and skipped passages remain verse anchors. Closing the summary clears the cursor and advice. Navigation never starts the microphone or marks a correction as successful.

## Après V335 — bilan corrigé par les retraits explicites du moteur

Un défaut reproductible du Mushaf libre conservait, dans le bilan
chronologique, une sourate dont l'unique détection avait été retirée
par le moteur V3. Les références de début et de fin pouvaient aussi
rester périmées après un retrait. En outre, le wrapper appelait le
moteur existant avec `withdrawn: []` pour la nouvelle sourate :
cela neutralisait sa protection contre le crédit d'un début de span
lors d'un retrait, et pouvait surligner des mots non établis.

Le nouveau traitement transmet au moteur existant le champ de retrait
original et groupe les retraits des autres sourates par propriétaire.
Le bilan ne modifie ses références qu'après les suppressions
effectivement acceptées par le moteur, jamais d'après un événement
ambigu, tenu, ancien ou invalide. Chaque plage conserve uniquement
les coordonnées distinctes directement observées et leur premier/
dernier ordre d'arrivée en mémoire de session (pas l'audio, les
horodatages ou les événements SDK). Un retrait efface cette
coordonnée dans toutes les occurrences retenues, car le moteur ne
précise pas l'occurrence ; les observations restantes déterminent
les bornes, et une plage vide disparaît. Une nouvelle détection
valide peut créer une nouvelle plage. Les alertes du checker restent
indépendantes et ne disparaissent que selon leur propre résolution.

La mémoire reste bornée à 40 plages et 8192 couples distincts
(plage, coordonnée) sur l’ensemble de la session. Au-delà, le bilan n'ajoute plus de
nouvelles plages ou coordonnées ; il indique les détections non
affichées (cinq langues), tandis que le suivi en direct, les
corrections de bilan existantes et la dernière référence restent
actifs. Rien de cette mémoire n'est persisté ou transmis ; le
rapport ne contient que les bornes, non l'ordre par mot. Le moteur
actif, les examens, la capture et le candidat Noor AI gelé ne sont
pas modifiés.

Qualification locale : trois nouveaux tests démontraient les
défauts avant correction, puis réussissent après. Trois autres
couvrent les répétitions/re-détections, événements non recevables,
et le plafond mémoire. Les 40 tests locaux du Mushaf libre à données
synthétiques et les 193 tests ciblés existants (233 au total) ont
réussi. Les deux tests nécessitant le fichier de référence épinglé
de 8,5 Mo et le fichier de tests du panneau qui dépend du même actif
ne sont pas exécutés dans cette copie partielle ; ils restent dans
la CI GitHub. Le scénario navigateur existant simule maintenant
une sourate transitoire retirée avant l'arrêt et conserve une seule
capture native ; son code est vérifié syntaxiquement, mais le
scénario Playwright complet doit tourner dans GitHub. Le manifeste
du candidat Noor AI gelé est toujours vérifié par `--verify`.
Aucune validation acoustique physique, graphique ou éditoriale,
aucun changement de build/cache et aucune distribution.

## Suivi en direct — index de relecture réutilisable

Le panneau reconstruisait à chaque position détectée l'ensemble des
alertes actives et les regroupait de nouveau pour la pagination.
De son côté, `wordState` parcourait aussi les anciens flags résolus.
Le Mushaf partage désormais un index privé des mots à relire et des
cibles dédupliquées, recalculé seulement quand un identifiant entre
dans les alertes actives ou en sort. Une confirmation répétée du
même identifiant ne modifie ni son emplacement ni son ordre.
Toute sortie invalide l'index, y compris si un doublon reste actif :
l'ordre de première confirmation des alertes restantes est préservé.
La pagination ne copie que les douze cibles visibles ; le retour de
`reviewRows` reste indépendant de l'index.
Les alertes de mot confirmé ont toujours priorité sur le surlignage
courant ; les ajouts/sauts restent des ancres de verset. La résolution
d'une alerte ne masque pas un autre signal encore actif sur le mot.
La réinitialisation efface aussi cet index dérivé, uniquement en
mémoire, borné par les alertes actives existantes.

Deux tests échouaient avant modification : 75 parcours de
l'historique pour 75 demandes de surlignage, et 54 reconstructions
pour une liste inchangée. Après correction : zéro parcours
historique et une construction de liste jusqu'au prochain changement
d'adhésion. Un troisième test confirme les doublons, classes,
retraits, réouvertures, changements de sourate et réinitialisation.
Il s'agit de comptages déterministes d'opérations, pas d'une mesure
de latence ou d'autonomie sur téléphone.

Les 236 tests locaux ciblés réussissent (43 tests Mushaf synthétiques
et 193 autres) ; les deux cas avec la référence réelle épinglée et
le fichier de tests panneau dépendant du même actif restent à la CI.
Syntaxe des deux modules modifiés et manifeste du candidat Noor AI
gelé vérifiés. Aucun changement de modèle, d'examen, de langue,
d'audio, de capture, d'interface graphique ou de distribution.

## Corrections anticipées — identifiants et transitions

Une correction ou une incertitude peut arriver avant sa confirmation,
y compris après un premier verrouillage sur une sourate. Avant ce
correctif, le wrapper réservait immédiatement l'identifiant au
premier événement provisoire après acquisition, même si le moteur
n'avait enregistré aucune erreur. Cela pouvait masquer une alerte
valide sur une autre cible, et remplir le plafond des propriétaires
confirmés avec 10 000 événements non confirmés.

Les corrections/annulations d'identifiants encore inconnus passent
désormais par le même filigrane temporaire avant et après le premier
verrouillage, limité à 2 000 entrées sur la session et indexé par
coordonnée, classe et identifiant. Une confirmation ancienne ou
simultanée sur cette cible reste rejetée ; une confirmation plus
récente reste possible. Une confirmation acceptée seule attribue
un propriétaire au flag. Après cette attribution, les règles
existantes du moteur continuent à rejeter les changements de cible,
les confirmations tardives et les résolutions incohérentes. Les
10 000 places existantes restent réservées aux identifiants ayant
été confirmés ; aucune nouvelle persistance ni donnée audio.

Trois régressions reproduites et corrigées : identifiant réservé
sur une sourate avant confirmation sur une autre, retrait anticipé
bloquant une autre cible de la même sourate, saturation par 10 020
événements provisoires. Un quatrième test maintient la protection
contre la réapparition d'une alerte au même instant après son retrait
et autorise une confirmation réellement plus récente. Le scénario
navigateur existant inclut maintenant un retrait provisoire avant la
confirmation d'une autre cible. Le code du scénario est validé
syntaxiquement ; l'exécution Playwright reste à la CI.

240 tests locaux ciblés réussissent (47 tests Mushaf synthétiques
et 193 autres), manifeste du candidat Noor AI gelé vérifié.
Les deux tests à référence réelle et le fichier de tests panneau
nécessitant l'actif épinglé restent à la CI. Aucun changement de
modèle acoustique, d'examen, de capture, d'interface ou de build ;
aucune validation de prononciation ou distribution.

## Défilement automatique optionnel du texte

Le lecteur intégré propose une case « Défilement automatique du
texte », désactivée par défaut, traduite en français, anglais,
turc, allemand et arabe. Elle crée une zone de lecture défilante
limitée à 60 % de la hauteur de l'écran (maximum 30 rem), dans la
palette existante. Lorsque l'écoute est active, le suivi automatique
est enclenché et le moteur a une position verrouillée, le mot suivi
hors de la zone visible est ramené dans cette zone. Le défilement
reste interne au texte : pas d'appel à `focus` ou à
`scrollIntoView` pour ce suivi automatique, pas de déplacement
volontaire de la page principale, pas d'animation de page dans ce
mode. Les mots déjà visibles et les callbacks répétés sur le même
élément ne déplacent pas la lecture. Les actions explicites de
navigation et de localisation conservent leurs effets habituels.
Une perte de verrouillage, une navigation manuelle, la fin de
session, un panneau masqué ou la désactivation de la case arrête
le défilement automatique. La reprise du suivi autorise à nouveau
le repositionnement. Le texte reste navigable au clavier via le
conteneur défilant. La case ne persiste pas au-delà du panneau
courant ; aucun changement de la capture, des références, des
examens, du modèle ou de l'image graphique validée.

Quatre nouveaux tests unitaires avec géométrie synthétique
couvrent le mouvement borné, les mots visibles et callbacks
répétés, les états interdisant le défilement, et le conteneur
masqué ou déconnecté. Le scénario navigateur existant vérifie
désormais l'activation optionnelle, le focus et la position
extérieure inchangés, la répétition puis l'hésitation, et les
cinq libellés. Syntaxe de ce scénario vérifiée ; son exécution
intégrale reste à la CI. 244 tests locaux ciblés réussissent
(47 tests Mushaf synthétiques, 4 tests défilement et 193 autres).
Les deux tests à référence épinglée et le fichier de tests panneau
qui dépend de cette référence réelle restent à la CI. Le manifeste
du candidat Noor AI gelé est toujours vérifié. Pas de validation
visuelle physique sur Samsung/iOS ni de distribution.

## Chargement résilient de la référence Hafs

Le chargement du Mushaf intégré pouvait rester indéfiniment en
attente d'une réponse réseau ou d'un corps incomplet. Les ressources
de texte épinglées sont maintenant lues en flux, dans un tampon
limité à leur taille déclarée (9 078 octets pour l'index,
8 517 268 pour la référence). Une longueur incorrecte, un
dépassement, une réponse redirigée ou non valide sont rejetés.
L'empreinte SHA-256 exacte reste obligatoire avant tout décodage
JSON ; ni une donnée corrompue ni une autre édition ne servent
de remplacement.

Une attente réseau, une recherche en cache ou une lecture de
bloc sans réponse a un délai de 30 secondes par opération (donc
pas de durée totale imposée à un transfert qui progresse).
L'annulation est répercutée au contrôleur réseau et au lecteur,
même si une promesse ne coopère pas. Les échecs du cache préparé
peuvent toujours conduire à la source statique de même origine
et intégrité, sauf annulation explicite. Pas d'enregistrement
supplémentaire ni de changement des ressources de reconnaissance.
Le retrait du panneau annule le chargement en cours ; une
réouverture démarre une nouvelle requête. Une annulation de
démarrage d'écoute ne crée pas de session, même si le texte
est encore en cours de chargement. Le contrôle réessayer reste
disponible après une erreur réelle, sans afficher une erreur
issue d'une requête abandonnée.

Deux cas reproduits avant correction bloquaient les tests
(réseau ignorant l'annulation, réponse de taille excessive
non terminée). Les six nouveaux tests locaux couvrent le délai,
le dépassement, les données trop courtes, l'annulation de flux,
le cache bloqué/fallback et l'annulation en attente du cache.
Un nouveau scénario navigateur simule la fermeture/réouverture,
la réponse tardive et l'annulation d'un démarrage sans micro.
Sa syntaxe est vérifiée ; son exécution reste à la CI.

250 tests locaux ciblés réussissent (47 tests Mushaf synthétiques,
4 tests défilement, 6 tests chargement et 193 autres). Deux cas
et le fichier de tests panneau dépendant de l'actif de référence
réel restent à la CI. Le manifeste du candidat Noor AI gelé est
vérifié. Le fonctionnement hors connexion sur téléphone dépend
encore de la préparation complète des ressources et de la recette
en mode avion ; aucune validation matérielle ou distribution ici.

## Aide locale à la reprise pendant l'écoute

Le Mushaf libre indique déjà la recherche du passage et permet
de retrouver le dernier verset détecté. Il ajoute maintenant
une aide courte, dans les cinq langues, quand le moteur signale
explicitement une incertitude prolongée. Avant toute première
détection, le seuil est de 4 000 ms d'audio ; après une
détection, il est de 1 500 ms. Ces seuils reprennent ceux de
l'aide existante des exercices ciblés, mais s'appliquent aux
événements globaux du mode libre. La première incertitude est
seulement une borne de départ : un nouvel événement recevable
doit confirmer la durée. Les événements checker, les positions
anciennes ou invalides, une horloge système ou un intervalle sans
callback ne peuvent pas déclencher cette aide. Les horodatages
supérieurs à 24 heures n'établissent aucune durée mesurée.

L'aide d'acquisition invite à essayer un verset court et connu ;
l'aide de récupération propose de reprendre le dernier verset
détecté ou de continuer à son rythme. Elle ne diagnostique pas le
microphone, la prononciation ou le tajwid, ne produit pas d'alerte
d'erreur et ne déplace ni le texte ni le curseur. L'utilisateur
choisit entièrement s'il veut reprendre. Une position recevable
réinitialise la durée ; l'aide est masquée en navigation manuelle,
hors écoute ou panneau masqué. Revenir volontairement au suivi
peut afficher de nouveau l'aide encore pertinente. Le seul
horodatage supplémentaire est temporaire, en mémoire de session ;
aucune exportation, historique ou audio supplémentaire. Les textes
sont statiques, pas issus d'une nouvelle inférence Noor AI.

Quatre nouveaux tests couvrent les deux seuils exacts, la
réacquisition, la navigation manuelle, les événements anciens,
invalides ou checker, et les durées non mesurables. Le parcours
navigateur existant étend la seconde écoute simulée avec
acquisition, perte, navigation, reprise et EOF natif ; sa syntaxe
est vérifiée et l'exécution reste à la CI. 254 tests locaux ciblés
réussissent (51 tests Mushaf synthétiques, 4 tests défilement,
6 tests chargement et 193 autres). Les cas et le fichier de
tests panneau dépendant de l'actif épinglé restent à la CI.
Manifeste du candidat Noor AI gelé vérifié. Aucun changement de
modèle, d'examen, de capture ou de distribution ; aucune mesure
acoustique physique.

## Effacement volontaire d'une écoute terminée

Le bilan du Mushaf libre est éphémère, mais masquer ce bilan
ne supprimait pas les marques du texte et alertes de relecture.
Une nouvelle commande « Effacer cette écoute », traduite dans
les cinq langues, apparaît seulement après l'arrêt de l'écoute,
même si le bilan a été masqué. C'est une action différente de
« Masquer le bilan » : elle efface les observations, le curseur,
les alertes confirmées/provisoires, leur index dérivé, le repère
de recherche, la liste chronologique, le conseil local et son
curseur. Le texte vérifié, la page ouverte et les préférences
d'affichage restent. La recherche reprend le focus après
l'action volontaire ; l'état redevient « Prêt à réciter ».
Aucun démarrage, arrêt forcé du microphone, modification du
modèle ou effacement de l'historique des exercices ciblés.

La désactivation explicite du mode libre ou le passage au mode
ciblé efface également la session libre terminée, au lieu de
laisser des marques anciennes sans bilan lors de sa réouverture.
Si un arrêt arrive alors que le panneau est masqué, aucun bilan
périmé n'est réintroduit. Une simple navigation au sein du
Mushaf ou l'affichage/masquage du bilan seul conserve les marques
pour permettre une relecture. Aucun stockage supplémentaire.

Deux tests unitaires couvrent la suppression de l'état complet,
la conservation de la page, l'idempotence et une nouvelle
séance aux timestamps et identifiants réinitialisés. Le scénario
navigateur existant vérifie aussi la séparation bilan masqué /
effacement lors de la sortie du mode, puis l'effacement volontaire
après une écoute interrompue, sans nouvelle capture ni changement
d'historique. Sa syntaxe est vérifiée ; exécution à la CI.
256 tests locaux ciblés réussissent (53 tests Mushaf synthétiques,
4 tests défilement, 6 tests chargement et 193 autres). Les cas et
le fichier de tests panneau dépendant de l'actif épinglé restent
à la CI. Le manifeste du candidat Noor AI gelé est vérifié.
Aucune distribution ou mesure acoustique/matérielle.

## Diagnostic technique pour la recette privée

Après un arrêt normal ou interrompu, le bilan libre propose un
volet « Diagnostic du suivi » replié par défaut dans les cinq
langues. Il peut être consulté volontairement pour noter les
résultats d'un test physique. Sept mesures y apparaissent :
nombre de callbacks verrouillés et incertains recevables,
changements de sourate signalés (y compris les transitions
provisoires ultérieurement retirées), positions effectivement
retirées par le moteur, délai d'acquisition initiale mesurable,
nombre de récupérations mesurées et plus longue récupération.
Les répétitions de callbacks sont comptées comme événements,
pas comme mots différents ou mots correctement récités.
Une récupération exige une incertitude explicitement signalée
suivie d'un verrouillage recevable au moins 1 500 ms d'audio
plus tard. L'acquisition initiale mesure uniquement la durée
entre la première incertitude recevable et la première
détection, pas le temps de démarrage de l'application ou du
microphone. Une valeur non mesurable est indiquée par un tiret ;
une perte non suivie d'un verrouillage n'est pas une récupération.
Les limites temporelles de l'aide locale restent appliquées.
Les compteurs sont saturés à 100 000 avec indication lorsqu'un
plafond est dépassé.

Aucune coordonnée de verset, aucun texte, nom, identifiant,
horodatage absolu, audio ni donnée personnelle dans ce
diagnostic agrégé. Il n'est ni enregistré ni envoyé ; le
testeur choisit s'il souhaite noter ou photographier ce volet.
Il disparaît quand le bilan est masqué, quand une nouvelle
écoute commence ou lors de l'effacement. Aucun pourcentage de
précision, aucun score et aucun diagnostic de tajwid. Pour
qualifier le logiciel sur Samsung puis iOS, comparer séparément
les observations du testeur aux surlignages vus et à ces
mesures, par scénario (acquisition, changements spontanés,
longue hésitation, reprise, mode avion). Les événements
simulés n'établissent pas l'exactitude acoustique.

Trois tests unitaires couvrent les comptages et le retrait,
les durées mesurables/non mesurables, la saturation et la
réinitialisation. Le scénario navigateur vérifie la présentation
du volet, les bilans de deux écoutes de test et sa
disparition à l'effacement. Syntaxe vérifiée ; exécution à la
CI. 259 tests locaux ciblés réussissent (56 tests Mushaf
synthétiques, 4 tests défilement, 6 tests chargement et 193
autres). Cas réels épinglés et fichier de tests panneau
à la CI. Le manifeste du candidat Noor AI gelé reste vérifié.
Aucun modèle acoustique, examen, capture ou distribution modifié.

## Correction de la qualification du diagnostic

Les workflows Intelligent recitation regression (50874289708) et
Full regression and recitation (50874289249) du commit
`1da9888b3749096ab16f0f76b4fff3a68477b611` ont échoué sur la
même assertion navigateur : l'aide d'acquisition apparaissait
au seuil de 4 000 ms, mais le verrouillage simulé se produisait
à t=4011 après une première incertitude à t=10. Le diagnostic
affichait correctement 4 001 ms ; le test attendait 4 000 ms.
L'assertion est corrigée pour vérifier exactement la valeur
localisée de 4 001 ms. Un test unitaire distinct démontre que
l'aide au seuil ne fixe pas prématurément le délai mesuré.
Aucune modification de la mesure applicative.

Le scénario navigateur renforce également le parcours reproduisant
la récitation mixte rapportée par le testeur : Ayat al-Kursi,
Al-Ikhlas, Al-Falaq, Al-Fatiha avec un seul micro. Une détection
sur Al-Ikhlas est d'abord retenue ; une autre coordonnée transitoire
de cette même sourate est ensuite retirée. Le bilan conserve
la détection valide et exclut la transitoire, avec quatre
changements de sourate signalés (incluant le retour transitoire)
et un retrait. Un deuxième test unitaire couvre ce cas.
261 tests locaux ciblés réussissent (58 Mushaf synthétiques,
4 défilement, 6 chargement, 193 autres) ; syntaxe du scénario
vérifiée. Les deux tests et le fichier panneau dépendant de
l'actif réel épinglé, ainsi que l'exécution navigateur intégrale,
restent à la CI. Le manifeste du candidat Noor AI gelé est
vérifié. Aucun changement de fonctionnalité, modèle, capture
ou distribution.

## Recherche par référence avec ponctuation

Les références explicites telles que « Sourate:2 verset:255 »,
« Surah 2, verse 255 », « Sure 2, Vers 255 », « Sure 2, ayet 255 »
et « سورة ٢، آية ٢٥٥ » n'étaient pas toutes reconnues. Deux
changements localisés dans l'analyse de la requête permettent
les deux-points sans espace après un libellé et la virgule,
y compris la virgule arabe, avant le libellé de verset.
Les noms complets, les limites réelles des versets et les
coordonnées du Mushaf demeurent requis. Les deux nombres séparés
uniquement par une virgule restent sans interprétation.
Les alias « Ayetül Kürsi » et « Ayat al Kursiy » dirigent
maintenant vers la même référence épinglée 2:255, page 42.
Aucun texte coranique, coordonnée ou actif éditorial modifié.

Les deux nouveaux tests échouaient avant correction. Ils passent
ainsi que les 77 tests du module Mushaf. La campagne locale
séquentielle `node --test --test-concurrency=1 tests/noor*.test.mjs`
passe 212/212. Les 163 tests complémentaires (quran-search,
recitation-core, recitation-capture, native-recitation) passent
également. Le manifeste indépendant du successeur Noor AI reste
valide, activation interdite. Les validations navigateur à la CI
et les essais physiques et éditoriaux restent distincts.

## Bilan des alertes après retrait d'une détection

Un cas limite existait dans le bilan local : si un mot avait
déclenché une alerte puis une résolution, le retrait ultérieur
de sa coordonnée n'annulait pas le classement « alerte levée ».
Une résolution retardée, datée d'avant ou du même instant que
le retrait, produisait le même résultat.

Lorsqu'un retrait d'une coordonnée est effectivement accepté par
le moteur, le bilan traite désormais comme incertain tout état
wrong_word daté au plus tard à cet instant. Les événements
ultérieurs recevables gardent leur cycle de vie normal.
La liste des alertes ouvertes et l'historique interne du moteur
restent inchangés. Cette règle ne déduit rien sur les omissions
ou les passages à partir d'un retrait de mot. Elle ne constitue
ni une certification de la correction ni une mesure du tajwid.

Deux tests locaux reproduisaient le défaut avant correction et
réussissent après, y compris les retraits entre sourates et une
nouvelle résolution recevable. Le scénario navigateur mixte
Ayat al-Kursi, Al-Ikhlas, Al-Falaq, Al-Fatiha comporte maintenant
une résolution retardée et vérifie que le bilan affiche toujours
le point transitoire comme incertain. Sa syntaxe a été vérifiée.
341 tests locaux réussissent dans la campagne séquentielle
Noor, recitation-core et quran-search. Le gel du successeur
Noor AI est intact. L'exécution du scénario navigateur reste
à la CI, et la qualification acoustique et éditoriale reste à
effectuer. Aucun changement de capture, d'examen ou de texte.

### Recherche arabe et sélection explicite d'un résultat

Défaut reproduit sur les données Hafs épinglées : `الله`, `اللّه`
et `اللهم` étaient interprétés comme un préfixe de nom de sourate
et ouvraient une suggestion Al-Humaza, au lieu de rechercher
les occurrences du texte. La normalisation des doubles lettres,
prévue pour les translittérations latines, supprimait aussi des
lettres arabes distinctives. Elle est désormais réservée aux
caractères latins ; le texte source n'est jamais modifié.
Les noms de sourate exacts et les préfixes réels restent accessibles.

La recherche du Mushaf libre, également accessible depuis le conseil
local Noor AI, ne sélectionne plus le premier résultat arbitrairement
avec Entrée lorsque plusieurs correspondances sont affichées. Elle
place le focus sur la première proposition, avec navigation par
flèches et sélection explicite. Une correspondance unique conserve
le raccourci direct. Les touches de composition IME ne déclenchent
ni navigation ni effacement de la requête.

Trois tests de régression échouaient avant leurs correctifs respectifs
et réussissent après. La suite locale séquentielle Noor,
recitation-core et quran-search réussit (344 tests) ; le gel du
successeur Noor AI reste vérifié (972 questions connues exclues,
activation interdite). Le scénario Playwright couvre les résultats
arabes, une véritable ambiguïté latine et la navigation clavier ;
sa syntaxe est vérifiée localement, son exécution reste à la CI.
Aucun changement du moteur, du microphone, des examens, des sources
coraniques, de l'identité visuelle ou de la confidentialité.

### Livre immersif pendant la récitation (prototype visuel)

Dans le Mushaf libre, l'option « Ouvrir le livre en plein écran pendant
l'écoute » ouvre le lecteur existant dans un dialogue natif lors du début
de la séance. Elle reste volontaire sur cette branche expérimentale.
Le livre stylisé feuillette des feuilles vierges pendant l'acquisition ;
aucune page ou référence fictive n'est affichée. Une première observation
acceptée par le moteur révèle la vraie page du texte Hafs épinglé, puis
les changements de page suivent les détections. La perte du suivi conserve
la dernière page réellement détectée ; le mot courant garde sa distinction
et le texte défile dans son propre espace. Le rendu réduit les animations
si demandé dans les préférences système ou de l'application.

Le dialogue déplace le même lecteur sans dupliquer l'état ni le microphone.
« Réduire le livre » revient aux commandes ordinaires sans interrompre
l'écoute ; « Arrêter l'écoute » délègue à l'unique propriétaire existant.
Le dialogue se ferme à l'arrêt, à la disparition du panneau ou par Échap.
Les examens et le moteur acoustique ne sont pas modifiés. Les pages
illustrées restent soumises à l'attestation éditoriale existante ; le livre
animé ne constitue pas un fac-similé du Coran.

Deux tests locaux couvrent le premier verrouillage, la perte de suivi, les
changements de sourate et le déplacement/restauration du même lecteur,
y compris le repli si le dialogue n'est pas disponible. La suite locale Noor,
recitation-core et quran-search passe (349 tests) et le successeur Noor AI
reste gelé avec 972 questions connues exclues. Un scénario Playwright
couvre le mode immersif, la réduction des animations, le paysage,
la réduction sans arrêt et l'arrêt via l'unique capture simulée. La syntaxe
est vérifiée ; l'exécution navigateur et la recette visuelle physique
restent à valider. Aucun APK ni publication.

Les deux régressions navigateur du commit 699d496 échouaient sur un
sélecteur de test `#noor-typed-search` inexistant (89 autres scénarios
réussis dans Intelligent recitation regression). Le scénario Noor AI
utilise maintenant le véritable attribut `data-review-focus="noor-typed-search"`.
Ce correctif ne modifie pas la logique de saisie ; sa validation reste à la CI.

### Synchronisation de la politique CSP du prototype immersif

Après bb1127a, les workflows Android et Intelligent recitation regression
échouaient respectivement sur `csp-apply-hashes.mjs --check` et
`csp-script-policy.test.mjs`. Le changement de liaison du bouton Arrêter
avait modifié un script inline sans synchroniser son empreinte dans
`vision.html`. Le générateur existant remplace exactement l'ancienne
empreinte par la nouvelle : aucune source autorisée ajoutée ou politique
assouplie. L'intégralité du HTML hors directive script-src est identique.

Les deux contrôles reproduits localement réussissent après correction :
55 empreintes CSP synchronisées, 79 scripts inline analysés, contrôles du
pont de prière réussis. La suite intégrale `npm test` passe (945/945).
Le manifeste indépendant Noor AI reste inchangé et l'activation interdite.
Aucun changement du moteur, du design immersif ou de la distribution.
Les scénarios navigateur et le build Android restent à valider sur la CI.

### Mode léger pour appareils moins puissants

L'option volontaire « Mode léger — verset seul, sans images ni animations »
est disponible dans les cinq langues. Pendant le suivi automatique d'une
séance, le lecteur ne construit que les mots du verset directement détecté,
au lieu de toute la page ; avant la première détection, aucun texte n'est
présenté comme celui de la récitation. Si le suivi se perd, le dernier
verset détecté reste affiché sans curseur actuel. Les transitions entre
versets ou sourates d'une même page ont leur propre clé de rendu.
La recherche, la navigation manuelle et la relecture du bilan conservent
l'accès aux pages entières.

Activer le mode léger annule et libère la page graphique en cours,
désactive le livre immersif et les animations de navigation, sans modifier
le moteur, les seuils, la session de capture ni les indicateurs de suivi.
Désactiver le mode léger rend de nouveau accessibles les options avancées
sans les réactiver automatiquement. Le choix reste local à la vue ; aucun
profilage de l'appareil, stockage de données ou appel réseau ajouté.
Cette optimisation réduit les éléments à rendre et les ressources visuelles,
mais ne constitue pas une mesure de RAM, de batterie ou de vitesse sur un
smartphone réel, ni un modèle acoustique plus petit.

Deux tests locaux couvrent le verset unique, les changements de sourate
sur une même page, l'incertitude, la navigation manuelle et le refus
d'une position incohérente. La suite intégrale `npm test` passe (947 tests),
les contrôles CSP et du pont de prière aussi. Le successeur Noor AI reste
gelé (972 questions connues exclues, activation interdite). Le scénario
Playwright vérifie les choix exclusifs, la suppression d'image, l'absence
de nouvelles requêtes graphiques, la reprise manuelle, les changements de
mode sans redémarrage de capture et la fin de séance sur un microphone
simulé. Sa syntaxe a été vérifiée ; exécution CI et essai réel à confirmer.

### Revenir au plein écran sans interrompre la récitation

Avec 786a3d1, sélectionner le livre immersif pendant une écoute déjà
active ne faisait rien : le choix n'était lu qu'au démarrage. Après avoir
réduit le dialogue, il fallait également terminer la séance pour le
rouvrir. Le défaut a été reproduit dans le test local de câblage des
commandes, qui échouait avant l'ajout du gestionnaire de changement.

La case immersive ouvre maintenant immédiatement le livre lorsqu'une
écoute existe, et le bouton « Rouvrir le livre » est visible après une
réduction tant que l'option reste sélectionnée. L'ouverture revient au
suivi réel, même si le lecteur avait parcouru manuellement une autre page.
Sans détection, le livre reste en recherche ; après une perte de suivi, il
montre la dernière page réellement détectée sans curseur inventé. Le mode
léger continue de désactiver le dialogue, ainsi que l'animation et les
images ; le choix reste volontaire. Les cinq langues sont prises en compte.
Aucun redémarrage de capture, moteur, note ou transmission ajouté.

Le nouveau test local passe et la suite intégrale `npm test` réussit
(948 tests). Les contrôles CSP et du pont de prière sont valides ; le
manifeste indépendant Noor AI est intact et l'activation reste interdite.
Les deux scénarios Playwright existants vérifient désormais la réouverture
après navigation manuelle et le passage du mode léger à l'immersion
pendant la même capture simulée. La syntaxe est vérifiée ; la nouvelle
exécution navigateur et la recette physique restent à effectuer.
Les workflows de régression et d'accueil du commit 786a3d1 étaient verts
avant cette modification ; son build Android restait en file d'attente.

## Audit indépendant Claude — correctifs A1 à A3 (base f7d79b9, 26 décembre 2026)

- **A1** : verrou d'écran Web/iOS demandé uniquement après l'ouverture effective du micro, sans bloquer la capture s'il est refusé/non disponible ; libération à l'arrêt, même si l'autorisation arrive tard. Android natif : `FLAG_KEEP_SCREEN_ON` à l'ouverture réelle, retrait à l'arrêt, annulation, pause, fin/erreur, avec garde d'identité du recorder. Aucun micro en arrière-plan.
- **A2** : le test d'un calcul restant en attente pendant 1,45 s après l'arrêt échouait à 1,3 s. L'arrêt du recorder est demandé immédiatement, le drain natif borné passe à 6 s ; une seule lecture peut chevaucher une seule inférence (pas de file JS croissante). La file native reste à 40 trames de 100 ms et un dépassement, y compris sur la dernière trame, rend le résultat incomplet. Diagnostic explicite dans les cinq langues. Le débit réel d'inférence demeure à mesurer : aucun tampon ne peut corriger durablement un moteur plus lent que le temps réel.
- **A3** : sept secondes d'audio soumises à un moteur Web factice bloqué étaient toutes acceptées. Le même objet session est maintenant protégé par une limite de quatre secondes d'audio non résolu (et 1024 tâches), arrêt immédiat des pistes au dépassement, notification unique et résultat incomplet. Le drain autorise un délai adapté au retard mesuré, plafonné à 6 s. Le SDK et ses empreintes restent inchangés.
- Contrairement à l'hypothèse A2, `DEFAULTS.vad` est `false` dans le SDK épinglé et l'appel Web n'active pas l'option ; pas de suppression de silence non validée. Les modèles, examens et leur logique de reconnaissance restent identiques. La traduction du diagnostic de transport est isolée des fichiers gelés du candidat Noor AI.
- À valider physiquement : 3 min sans interaction sur S25, iPhone et Android d'entrée de gamme ; 10 min d'écoute (mesure CPU, retard, RAM) ; arrêt, verrouillage manuel, changement d'application et reprise volontaire. A4–A9 restent ouverts et non traités par ce commit. Le mode léger reste un mode d'affichage, pas un modèle acoustique plus petit.


## Audit indépendant Claude — correctif A4 (26 décembre 2026)

- Le texte vérifié est préparé avant le chargement du moteur, sans ouvrir l'écoute immersive. Les indications de chargement, de permission et le bouton Arrêter restent accessibles. Le livre ne passe en recherche qu'après la confirmation du micro ; les événements de démarrage restent bornés et sont rejoués une seule fois après activation. Aucun résultat n'est affiché après une permission refusée ou annulée.
- Un ancien panneau Web en cache sans la méthode de préparation ne peut pas ouvrir l'écoute avant la confirmation du micro ; le tampon de démarrage et les contrôles d'annulation restent actifs. Révision du moteur et fichiers candidats Noor AI gelés inchangés. Les empreintes CSP ont été recalculées.
- Deux tests de reproduction échouaient avant modification. 27 tests Node ciblés passent après correction, incluant la permission refusée, les ressources, le défilement, CSP et les versions du shell. Le test Playwright de l'immersion retient désormais le chargement du moteur et la réponse du pont natif, puis vérifie la visibilité de l'état et du bouton Arrêter avant l'ouverture. Exécution navigateur en CI et recette sur téléphone à confirmer. A5–A9 restent ouverts.


## Audit indépendant Claude — correctif A5 (26 décembre 2026)

- Reproduction : une navigation sans paramètre de version attendait une
  réponse réseau malgré la présence de la coquille installée. Les fichiers
  explicitement autorisés sont désormais servis depuis le cache de la
  génération active, sans attendre le réseau. En cas d'absence, le délai
  d'attente des en-têtes réseau est limité à trois secondes, même si
  l'annulation est ignorée ; les données reçues tardivement ne modifient
  pas le cache installé. Les téléchargements partiels (Range) ne sont pas
  interceptés. La première installation exige toujours un réseau valide ;
  le délai ne borne pas le transfert complet d'une réponse en streaming.
- Nouvelle génération de stockage `deen-one-shell-v335-r2`, sans changer
  l'estampille publique V335 ni le moteur gelé. Les outils de préparation
  et d'archivage Web reconnaissent la révision de stockage. Ne pas réutiliser
  cette génération pour un autre instantané de fichiers. Le nouveau worker
  n'active plus de force la mise à jour : les pages encore contrôlées
  conservent leur instantané et le nouveau cache prend le relais lorsqu'elles
  sont fermées. Les caches non concernés sont conservés.
- Cinq tests de reproduction ajoutés ; 49 tests Node ciblés et 4 tests Python
  de préparation d'archive réussis. Vérification des estampilles et syntaxe
  réussies. Un scénario Playwright couvre le démarrage hors ligne et
  l'installation simultanée de deux générations avec deux onglets anciens ;
  Chromium local est absent, donc l'exécution navigateur reste à confirmer
  dans le workflow Coran hors ligne. Aucune recette physique réalisée.
- A6–A9 restent ouverts.

### A5 — contrôle CI et compatibilité des numéros de version

Sur [9b1cdf6](https://github.com/demirerol35-max/Denn-one/commit/9b1cdf6a3b826ddf485fae19cdb3f6653d57fe93),
les deux suites Node globales ont échoué sur les mêmes deux assertions
(973/975) : les tests d'ouverture et de feedback bêta lisaient encore le
nom du cache avec une expression régulière limitée à `vNNN`. Ils utilisent
maintenant le parseur partagé `shellStamp`, compatible avec la génération
de stockage `vNNN-rN`. Les seuils de version et l'égalité avec
`RECITATION_BUILD` sont conservés. Le plan de tests Noor Dev AI inclut
désormais ces vérifications lors d'une modification du shell, ainsi qu'un
test sur les formats valides et invalides.

Reproduction locale : 125/127 avant correction ; 178/178 après, sur les
neuf fichiers de tests ciblés. Le [workflow Coran hors ligne](https://github.com/demirerol35-max/Denn-one/actions/runs/51986325004)
a réussi ses 39 scénarios Chromium, dont celui de mise à jour A5 avec
deux anciens onglets. La recette physique reste ouverte. Relancer les
workflows après le correctif des tests ; aucune modification du moteur,
du cache actif, du modèle ou des références.


## Audit indépendant Claude — correctif A6 (26 décembre 2026)

- Le mode léger reste volontaire et ne change que la présentation du Mushaf.
  Le choix activé/désactivé est conservé dans un unique réglage local
  `noor-live-mushaf-lightweight-v1`, sans enregistrement de voix, de session
  ni de données personnelles. Lecture et écriture sont protégées contre un
  stockage bloqué, avec fonctionnement en mémoire dans la session.
  Aucune écriture au montage ; valeur absente ou invalide = mode normal.
- La préférence est appliquée avant le chargement du lecteur, et les
  options image et immersion restent désactivées en mode léger, y compris
  après remontage. Les cinq langues distinguent le verset seul pendant
  le suivi automatique et la page complète pendant la navigation ou le
  bilan. Le même moteur de reconnaissance, les mêmes ressources et le
  même microphone sont utilisés ; aucune réduction de mémoire du modèle
  acoustique n'est revendiquée. Mesures RAM/CPU sur téléphone à prévoir.
- La révision de stockage passe à `deen-one-shell-v335-r3` pour séparer
  les instantanés du shell, sans modifier la version publique V335.
  Les trois workflows du précédent commit [b4b1794](https://github.com/demirerol35-max/Denn-one/commit/b4b17949c7deae4f3212363de5646edbb9cd43ad)
  sont verts. Les trois tests de préférence échouaient avant implémentation ;
  205 tests Node ciblés et 4 tests Python réussissent après modification.
  Le nouveau scénario Playwright vérifie les deux choix après rechargement,
  l'accessibilité de l'explication, l'absence de requêtes graphiques et
  la disponibilité des options en mode normal ; syntaxe validée, exécution
  navigateur en CI à confirmer. Le test complet avec la référence réelle
  de 8,5 Mo nécessite le dépôt complet ; aucune mesure sur appareil effectuée.
- A7–A9 restent ouverts.


## Audit indépendant Claude — A7, première phase (26 décembre 2026)

- Inventaire statique actualisé des connexions du shell, séparation des
  usages médias/navigation/connexions, préparation d'une politique
  `connect-src` candidate avec origines exactes (aucun HTTPS/WSS global).
  V251 utilise les ressources locales ; les clés de cache synthétiques ne
  sont pas des hôtes autorisés. La politique de production reste inchangée,
  conformément à la procédure de validation réseau/Android.
- Collecteur de diagnostic limité aux origines normalisées, catégories,
  comptes et directives CSP ; ni URL complète, ni en-têtes, ni données,
  ni trames WebSocket. Observation Chromium sous politique actuelle et
  scénario séparé sous en-tête candidat avec API simulée et connexions
  HTTPS/WSS interdites. Aucun nouvel accès réseau ou service dans l'app.
- Quatre tests de politique échouaient avant implémentation ; 43 tests
  Node ciblés passent après. Vérification des hashes CSP et syntaxe du
  scénario réussies. Le workflow réseau doit désormais établir les traces
  et la réelle application de la politique candidate ; exécution Chromium
  locale et recette physique non effectuées. Vérifier les origines manquantes
  puis les usages authentifiés, les travailleurs, médias et WebView
  avant de modifier la politique du produit.
- Sur [b7a69fe](https://github.com/demirerol35-max/Denn-one/commit/b7a69fe46616dac496458e7280b66d58f562edc6),
  six workflows étaient verts au contrôle : régression complète,
  récitation intelligente, Coran hors ligne, navigateur Mushaf,
  édition Mushaf et dépendances externes. Accueil et Android à confirmer.


### Validation A7 et compatibilité Android du cache (26 décembre 2026)

- Les quatre workflows du commit [d5510c6](https://github.com/demirerol35-max/Denn-one/commit/d5510c6c18193b2d4b5aa2be77a27a94382101f0)
  sont verts. Le [contrôle réseau](https://github.com/demirerol35-max/Denn-one/actions/runs/51989403220)
  confirme zéro origine candidate manquante, zéro violation CSP pendant
  l'observation anonyme, et le blocage des deux connexions interdites
  sous l'en-tête candidat. Pas de changement de la politique de production :
  les tests authentifiés, les travailleurs, le moteur réel, les médias et
  les appareils restent requis.
- Le build Android A6 compile et réussit les tests unitaires, mais les
  émulateurs API 35 et 36 échouent chacun sur
  `BundledRecitationAssetsTest.reviewedRecitationModulesAndEntryArePackaged`
  (« Missing shell revision »). Voir [workflow Android A6](https://github.com/demirerol35-max/Denn-one/actions/runs/51988303596).
  La regex Kotlin n'acceptait pas encore le suffixe de stockage `-rN`.
  Elle accepte désormais uniquement les formes valides legacy ou révisées
  et conserve toutes les vérifications de cohérence version/SDK/fichiers.
  Le nouveau test Android vérifie les cas valides et invalides.
- Deux tests Node de prévalidation croisée utilisant la regex effective
  Kotlin échouaient avant réparation (0/2). Après correction, 192 tests Node
  ciblés et 4 Python réussissent ; vérifications des estampilles et hashes
  CSP réussies. Le plan Noor Dev AI et le workflow Android déclenchent
  maintenant ce précontrôle avant compilation et émulateurs. Aucun
  changement du code applicatif, du modèle, des références ou du cache.
  L'exécution du test instrumenté sur API 35/36 reste à confirmer dans la
  nouvelle CI ; aucune recette physique.


## Audit indépendant Claude — correctif A8 (26 décembre 2026)

- Les huit workflows du commit [c41a39f](https://github.com/demirerol35-max/Denn-one/commit/c41a39fa0412b638201ab640a54dde21b0d793cf)
  ont réussi, y compris les émulateurs API 35 et 36 dans le
  [workflow Android](https://github.com/demirerol35-max/Denn-one/actions/runs/51993242877).
  Le job d'APK de test signé a été ignoré ; ne pas annoncer un APK livré
  ni une recette physique.
- A8 concerne les questions **écrites sur le micro** dans Noor AI.
  Le panneau propose maintenant un exemple cliquable par langue et
  reconnaît dix formulations complètes connues de signalement d'un micro
  qui ne suit pas la récitation (deux par langue). La correspondance est
  limitée à ces expressions normalisées, après le routeur de base ; la
  proposition du sujet existant `askSound` nécessite toujours une
  confirmation explicite. Les demandes supplémentaires de démarrage,
  d'enregistrement ou de contexte sans rapport ne sont pas reconnues
  par ce nouveau raccourci. Aucune capture vocale ni connexion supplémentaire.
- L'aide confirmée propose trois vérifications traduites (permission,
  autres applications/accessoires audio, essai manuel au calme), même
  sans historique accessible. Elle ne prétend ni diagnostiquer le matériel
  ni certifier la récitation. Le texte saisi est effacé comme auparavant.
  Les modules candidats de laboratoire, références, corpus et manifestes
  gelés ne sont ni importés dans l'app, ni modifiés, ni activés.
  Il s'agit de raccourcis explicites sur des formulations déjà connues,
  pas d'une nouvelle mesure indépendante ou d'une compréhension libre.
- Quatre tests de prévalidation A8 échouaient avant implémentation ;
  222 tests Node ciblés et 4 Python réussissent maintenant. Les deux CLI
  de vérification des candidats gelés confirment les empreintes intactes et
  `activationAllowed:false`. Syntaxe et hashes CSP/estampilles vérifiés.
  Un scénario Chromium dans les cinq langues vérifie la confirmation,
  l'absence de démarrage micro, les refus des commandes ajoutées et le
  non-enregistrement du texte ; exécution CI à confirmer.
- Le stockage de la coquille passe à `deen-one-shell-v335-r4`, sans
  modification de V335, du moteur coranique ni de sa logique de notation.
  A9 reste ouvert ; A7 attend encore les vérifications authentifiées et
  physiques avant durcissement de la politique réseau de production.


## Audit indépendant Claude — correctif A9 (26 décembre 2026)

- Base vérifiée : [69df93a](https://github.com/demirerol35-max/Denn-one/commit/69df93ad45eaa3186157c6026f263384c44b5415),
  huit workflows réussis. Le lecteur libre pouvait télécharger puis jeter
  les 8 517 268 octets de la référence Hafs alors que le moteur et la
  préparation hors ligne utilisent le cache modèle existant.
- Le lecteur conserve maintenant les octets originaux dans
  `noor-tilawa-v251-models`, à la clé
  `https://tilawa.models/reference/ref-v3.json`, uniquement après vérification
  de la taille, de SHA-256 et construction valide de l'index Hafs. La
  préparation et le contrôle hors ligne revérifient l'entrée comme avant.
  Une référence invalide ou partielle ne peut pas être écrite. Une entrée
  valide déjà présente n'est pas réécrite. Aucune modification du SDK,
  des fichiers du Coran, des seuils, du micro ou des candidats Noor AI.
- Le cache reste facultatif : ouverture et écriture sont chacune limitées
  à une seconde maximum, et un refus de stockage/quota ne bloque pas la
  lecture validée. L'annulation empêche la publication de l'index et un
  put après une ouverture tardive ; un put déjà lancé par le navigateur
  peut se terminer tardivement, mais contient uniquement les octets publics
  vérifiés. Pas de garantie de déduplication entre deux demandes simultanées
  ou en cas de stockage indisponible. Le gain potentiel est un transfert
  de 8 517 268 octets évité lors d'une réutilisation séquentielle du cache,
  pas une mesure de latence ou d'autonomie.
- Préparation locale : 31/31 tests ciblés, puis 250/253 tests Node réussis
  sur la copie partielle (trois échecs ENOENT : ref-v3.json, ancien tilawa.mjs,
  SHA256SUMS). Quatre tests Python et contrôles CSP/estampilles/candidats
  gelés réussis. Les deux tests supplémentaires de refus d'écriture sur
  des données invalides ont réussi. Huit scénarios sur la vraie référence
  ajoutés : réutilisation et audit de cache, réparation, corruption réseau,
  stockage refusé, ouverture/écriture bloquées, annulation aux deux phases.
  Ils n'ont pas tourné localement faute de la vraie référence ; la CI doit
  les exécuter. Ne pas remplacer le fichier absent par une référence factice.
- Génération de stockage `deen-one-shell-v335-r5`, version publique
  V335 inchangée. À suivre : résultats CI, mesure sur appareils, recette
  physique R01–R14 et vérifications restantes d'A7. Pas d'APK livré.
