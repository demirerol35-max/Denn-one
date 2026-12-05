# Coran — refonte validée le 5 décembre 2026

- Accueil V3 inchangé.
- Priorité aux versets : choix de sourate compact en haut, recherche et paramètres accessibles sans empiler les panneaux.
- Mini-lecteur audio permanent en bas de la rubrique : lecture/pause, arrêt, précédent/suivant, sourate et verset courant ; options avancées dépliables (répétitions, pause, saut de verset). Réutiliser le moteur et les commandes existantes, sans créer une seconde lecture audio.
- Préserver traduction, translittération, taille du texte, favoris, reprise, téléchargement hors connexion, bibliothèque Mushaf et choix d’édition. Ne pas activer Warsh sans sources validées.
- Design sobre émeraude/or, thèmes existants, cinq langues, RTL, accessibilité et espace réservé au mini-lecteur pour ne masquer aucun verset.
- Tests : défilement d’une longue sourate, pause/arrêt accessibles en bas, annulation des répétitions et timers, changement de sourate, navigation, hors connexion, non-régression Tilawa/Mushaf et accueil. Vérifier CSP et CI avant fusion.

## Avancement
Branche créée et spécification enregistrée. Aucun changement fonctionnel ni test exécuté à ce stade. Prochaine étape : intégrer le mini-lecteur en réutilisant les contrôles existants.


## Android media playback (approved 2026-12-05)
- Add native media session and foreground media playback service, with notification and lock-screen controls (play/pause, previous/next verse, stop).
- Synchronize surah, reciter and verse metadata with the existing reader; avoid duplicate playback and preserve repeat settings.
- Validate background playback, screen lock, Bluetooth and Wear OS media controls on physical devices; do not claim support before validation.
- Preserve prayer notifications, Tilawa microphone and offline reading.

## Progress
- Fixed offline browser tests for collapsed reading preferences (25c9ee5); four triggered workflows passed.
- Next: compact advanced Quran controls and implement Android media integration.

## Extension du périmètre — 5 décembre 2026
Objectif : rubrique Coran complète avant passage à une autre rubrique. Revoir la lecture immersive et le mode livre, accès direct aux réglages de texte, traduction et translittération indépendantes, navigation sourate/verset/page/Juz/Hizb, recherche, favoris, historique, objectifs, thèmes et stockage hors connexion. Préserver les fonctions existantes et la récitation intelligente. Vérifier le lecteur natif, notification, commandes écran verrouillé, Bluetooth, Wear OS, interruptions et reprise. Hafs et Warsh uniquement avec sources vérifiées ; ne pas déclarer une édition disponible avant validation. Cinq langues, gratuit sans abonnement. Ce périmètre constitue des objectifs à vérifier et non des fonctions déjà livrées. Tests CI et physiques requis avant fusion.
