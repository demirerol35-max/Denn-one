# Noor Al-Imene — organisation des rubriques, V168

Constat : captures Samsung du 14 décembre et inspection du code V167. Ne pas confondre rubrique et fonctionnalité, éviter les doublons.

## Première réorganisation implémentée
- **Prières** : horaires et statut en premier, source et copie, Qibla, réglages de localisation/calcul/rappels repliés, carnet de prières conservé.
- **Apprendre** : titre général, alphabet/lecture arabe et exercices repliables, leçons illustrées de prière/ablutions, comparaison des écoles, quiz de prière, livre d'Adam. Un seul emplacement pour chaque leçon ; suppression des anciens raccourcis qui renvoyaient à Prières. Les 28 boutons de lettres sont effectivement rendus.
- Garder les cinq onglets du bas, les IDs et routes existants et l'accueil approuvé. Ne pas changer le moteur Coran, Tilawa, audio ou notifications.

## Organisation cible à auditer et valider avant d'autres déplacements
- Accueil : aperçu, prochaine prière, verset/pensée, accès rapide aux univers ; pas de long réglage.
- Coran : lecture, recherche, écoute, favoris, mémorisation/évaluations ; vérifier les parcours existants avant déplacement.
- Menu : regrouper invocations et dhikr, calendrier/événements, mosquées, routine, solidarité, compte et paramètres, par catégories lisibles ; aucun nouveau menu annoncé comme implémenté.
- Paramètres : profil, langue, apparence, confidentialité et support, réglages transversaux. Conserver les réglages contextuels utiles.
- Adam seul au lancement, autres prophètes et contenus vidéo plus tard.

## Recette
Ouvrir Prières : vérifier horaires sans défilement excessif, Qibla accessible, réglages et carnet atteignables. Ouvrir Apprendre : vérifier alphabet complet, sélection, exercices, leçons, écoles, quiz, Adam, références internes. Tester FR/AR, grandes polices et écran Samsung. Contrôler absence de doublons et arrêt de l'audio quand on quitte Apprendre. Aucun résultat matériel déclaré avant essai réel.


## V169 — retour cohérent
- Fermer d'abord les dialogues et menus visibles, sortir des modes de lecture plein écran/épurée, puis revenir à la rubrique précédente. Sur lien direct sans historique, retour Accueil. Sur Accueil sans panneau, comportement système Android normal. Flèche et libellé Retour en cinq langues dans le bandeau existant ; pas de doublon avec l'onglet Accueil du bas. Tester bouton et geste retour, clavier, menus, lecteur et historique sur Samsung. Aucune recette physique prétendue.


## V170 — regroupement du menu
- L’essentiel : Accueil, Prières, Coran, Apprendre.
- Récitation et mémorisation : Récite toi-même, Mémorisation, Verset suivant.
- Spiritualité au quotidien : Invocations, Dhikr, Ma routine.
- Calendrier et communauté : Calendrier, Événements, Mosquées proches, Solidarité.
- Mon espace : Mon compte, Paramètres.
- Même classement depuis l'accueil et les rubriques, sans supprimer les raccourcis principaux. Cinq langues. Test de retour depuis Paramètres, fermeture du menu et route active. Validation sur téléphone encore requise.


## V171 — régression Retour et rotation
- Rétablir le bandeau normal du Coran ; vérifier le mode immersif et le retour depuis celui-ci, puis le passage à une autre rubrique. Un écran d'ouverture déjà fermé ne doit pas intercepter Retour.
- Samsung : ouvrir Prières, Coran (sourate/verset et écoute), Apprendre et un menu ; tourner portrait/paysage/portrait. La rubrique, le lecteur, la position et les saisies doivent rester en place, sans relancer l'ouverture. Vérifier également clavier, marges et navigation système. La CI automatisée ne remplace pas cette recette.


## V172 — cohérence du menu et tests paysage
- Une seule entrée Menu en bas, barre Retour visible en lecture normale, barre masquée en immersion uniquement. Restaurer le focus sur le bouton Menu réellement visible lorsque le tiroir est fermé sans navigation.
- Tests navigateur des seize routes en portrait/paysage/portrait, état de navigation et débordement horizontal. Toute anomalie signalée reste à corriger, sans désactiver les tests.
