# Noor Al-Imene — audit initial des flux et autorisations, V166

Périmètre : lecture ciblée du code de la branche review/duas-audio-v86, base V165 486e4ef. Aucun trafic d'un téléphone réel capturé, aucune vérification administrateur de Supabase, aucune attestation de conformité. Les domaines cités peuvent être de simples liens ou des requêtes conditionnelles ; distinguer ces cas.

| Fonction | Constat vérifié dans le code | Vérification restante |
|---|---|---|
| Permissions Android | Manifest : INTERNET, RECORD_AUDIO, ACCESS_NETWORK_STATE, ACCESS_FINE_LOCATION/COARSE, POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM, RECEIVE_BOOT_COMPLETED, FOREGROUND_SERVICE/MEDIA_PLAYBACK, WAKE_LOCK. Pas de permission ACCESS_BACKGROUND_LOCATION déclarée. | Refus/révocation, choix localisation approximative, notifications et alarmes réelles. |
| WebView | MainActivity : accès fichier/contenu désactivé, mixed content interdit, cookies tiers refusés, micro autorisé seulement à l'origine HTTPS attendue et sur vision.html, exclusivement AUDIO_CAPTURE. GPS demande fine/coarse, autorisation non mémorisée par WebView. Annulation des callbacks à la navigation ; V166 réserve le dialogue OS jusqu'à sa réponse. | Test sur appareils, origine/path et iframe, rotation, demande annulée, permissions simultanées. Vérifier également les protections du serveur web. |
| GPS horaires | vision.html : sélection ville manuelle ou coordonnées GPS, requêtes AlAdhan avec ville/pays ou latitude/longitude, résolution BigDataCloud avec latitude/longitude, recherche villes GeoDB/Open-Meteo. GPS accueil conditionné par mode auto. | Paramètres exacts, durée/stockage des coordonnées, trafic mode manuel vs auto, renouvellement natif après fermeture. |
| Mosquées | mosques.js : Nominatim, Overpass (kumi.systems, overpass-api.de, overpass.private.coffee), liens OpenStreetMap/Google Maps. GOOGLE_PLACES_ENDPOINT vide, donc branche Google Places non activée à cette base. Suggestions peuvent être envoyées volontairement à Supabase. | Vérifier trafic réel, fallback, contribution et suppression associée. |
| Récitation intelligente | vision.html : clic start, sonde getUserMedia audio, tracks de sonde arrêtées dans finally, chargement de vendor/tilawa/tilawa.mjs, createTilawa WASM, engine.listen, arrêt sur visibilitychange/pagehide. | Inspecter bibliothèque et modèles, éventuels appels réseau/télémétrie, gestion du micro après interruption ; ne pas affirmer l'absence de transmission sans preuve. |
| Récitation classique | vision.html : window.SpeechRecognition ou webkitSpeechRecognition. Traitement selon navigateur/OS ; l'application ne démontre pas qu'il est entièrement local. | Tester appareil et fournisseur, vérifier documentation et afficher information appropriée avant utilisation. |
| Compte | account.js : Supabase Auth, Google OAuth facultatif, profil, user_progress, mosque_suggestions. | RLS déployées, séparation des comptes, stockage, suppression, sécurité de session ; éviter d'affirmer que toute progression reste locale. |
| Sauvegarde privée | privacy/progress-backup.mjs et quran-progress.mjs : chiffrement AES-GCM/PBKDF2, clés autorisées, export local. V162 vérification sans écriture. | Recette physique, limites de récupération, mot de passe incorrect. |
| Médias et contenu | duas-audio.mjs : audio.opendua.org ; discover-live.mjs : youtube-nocookie ; discover-photos.mjs : Wikimedia Commons et Cleveland Art ; discover-content.mjs contient des liens de source. | Distinguer affichage interne, téléchargement, lien externe, IP et éventuel suivi ; examiner licences et politique Families. |

## Protocole avant dépôt
- Sur un appareil de recette, utiliser des données fictives et des permissions contrôlées. Observer uniquement le trafic de test autorisé, sans publier coordonnées, audio, jetons ou identifiants.
- Comparer lancement sans compte, mode avion, ville manuelle, GPS, recherche mosquées, lecture, Tilawa, reconnaissance classique, sauvegarde et compte de test.
- Pour chaque appel, relever domaine, fonction, catégories de données, nécessité, rétention documentée, sécurité du transport et possibilité de refus. Inspecter le code des SDK et les services déployés.
- Mettre à jour la politique et le formulaire Google Play uniquement à partir des flux vérifiés. Ne pas assimiler absence de publicité intégrée à absence de traitement par un service externe.
- Ne pas déclarer une suppression de compte opérationnelle sans preuve de traitement et contrôle des données associées.

État : audit initial statique, non exhaustif. V166 ne change pas les données collectées ni les services utilisés.

- Rappel de mémorisation V263 : `deen-recitation-reminder-v1` contient uniquement activation, heure locale et jour de masquage. Préférence propre à l'appareil, exclue de l'export de progression. Rappel visuel lorsque l'application est ouverte; aucun envoi réseau ni ordonnanceur natif ajouté.

- V264 : préférence Android privée `deen_training_reminders` (activation, heure, langue et jour envoyé); canal de notification séparé, rappel générique sans accès à l'historique, audio, compte ou réseau. Hors export de progression. Pont réservé à l'origine HTTPS et au chemin de confiance.

- V265 : deux agrégats facultatifs de diagnostic du suivi (nombre de reprises après incertitude signalée, durée maximale) dans la séance locale existante; export privé validé, pas de trace temporelle détaillée ni audio, pas de partage dans le bilan enseignant. Ne mesure pas la fluidité humaine ou le tajwid.

- V268 : aperçu facultatif d'un rapport de séance personnelle déjà stockée; export manuel vers presse-papiers seulement après action explicite. Passage, catégories et positions restent potentiellement sensibles; pas de promesse d'anonymat absolu. Aucun nouvel enregistrement, audio, identité, identifiant stable, date absolue ni transmission automatique. Exclut enseignant.

- V270 : trace de diagnostic armée explicitement pour une seule séance personnelle de lecture/mémorisation, mémoire volatile, jusqu'à 500 changements avec temps audio relatifs et coordonnées. Pas d'enregistrement audio additionnel, d'identifiants, de date absolue, de stockage, de réseau ni d'export automatique. Aperçu et copie explicites; abandon/interruption/arrière-plan/départ/nouvelle tentative effacent la trace. Les coordonnées restent potentiellement sensibles.

- V272 : autoévaluation facultative à trois niveaux du dernier exercice personnel ciblé, stockée dans l'historique local existant et sauvegarde privée validée. Effaçable; ne change ni score ni acquis; aucune transmission ou nouvelle donnée audio.

## Progression, capture et bêta V276 à V279

Le tableau de bord calcule ses indicateurs à l’ouverture. Aucun score spirituel et aucun envoi supplémentaire. Le carnet de prières ne rejoint pas la sauvegarde Coran. Les niveaux du micro restent dans les callbacks du moteur déjà lancé. Seul un conseil transitoire est affiché. Les questions guidées utilisent des choix prédéfinis.

La clé locale `deen-khatm-day-v1` conserve le jour civil, le début, la durée et les pages déjà confirmées avant la première confirmation du jour pour stabiliser la proposition. Elle est remplacée au prochain jour actif et supprimée au redémarrage du Khatm. Elle ne figure pas dans la liste des données exportées par la sauvegarde Coran. Les confirmations restent dans leur clé existante. Les rapports volontaires indiquent la version de l’exporteur et ne contiennent ni niveau sonore ni données du tableau de bord.

r91 : `deen-khatm-goal-v1` (réglages du programme) et `deen-khatm-log-v1` (jours et pages confirmées, 120 jours au plus) restent sur l'appareil. Elles suivent la sauvegarde Coran chiffrée et l'effacement. Aucune transmission automatique.

r92 : `deen-khatm-write-v1` contient, pendant une écriture seulement, les nouvelles valeurs du Khatm. Elle est retirée aussitôt, ou à la lecture suivante après une fermeture brutale. Jamais sauvegardée ni transmise.


### V301 — diagnostic volontaire de Récite intelligente
Le rapport temporaire de trace v2 ajoute des durées monotones relatives, arrondies à 50 ms et bornées à dix minutes, ainsi que la fréquence d’échantillonnage de l’AudioContext si valide. Ces données ne sont recueillies que pour la séance personnelle explicitement armée; aucun identifiant, date absolue, audio, valeur RMS, stockage persistant ni transmission automatique n’est ajouté. Examiner avant copie volontaire. Les horloges SDK et hôte ne sont pas synchronisées; aucune mesure de latence acoustique n’est déduite. La recette appareil reste nécessaire.
