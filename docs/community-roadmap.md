# Deen One — Communauté : cahier des charges initial

## Décision du 9 décembre 2026
L'utilisateur valide le principe d'une page de publications des membres. Le développement des actualités et découvertes reste la priorité actuelle ; les duas et invocations restent la prochaine rubrique prévue. La communauté constitue un chantier distinct à planifier ensuite, sans modifier le candidat Coran V53 ni le calendrier des validations en cours.

## Objectif
Un espace de partage et d'entraide, gratuit, sans publicité ni abonnement payant. Design émeraude et or, interface FR/EN/TR/DE/AR, mode sombre et accessibilité RTL. Distinguer visuellement les publications des membres des articles éditoriaux vérifiés par Deen One ; aucun badge de fiabilité religieuse automatique.

## V1 proposée — à valider avant ouverture publique
- Fil chronologique avec publications textuelles et catégories (rappels, questions, entraide, demandes de duas).
- Connexion requise pour publier ou interagir ; profil à pseudonyme, données personnelles non publiques par défaut.
- Création, modification et suppression de ses propres publications, signalement et blocage accessibles.
- Pré-modération initiale ou groupe pilote fermé ; règles communautaires, file de modération, décisions motivées et recours.
- Aucune messagerie privée, géolocalisation publique, collecte de contacts ni compte mineur dans la première expérimentation. Politique d'âge et vérification de conformité à définir avant lancement.
- Photos, vidéos, commentaires, réactions, abonnements aux membres et traduction à développer progressivement après validation des protections. Traduction à la demande, clairement signalée, texte original accessible. Partage de progression religieuse uniquement par choix explicite, sans exporter les clés, l'historique privé ni l'identité des enseignants.

## Architecture envisagée
Étudier le service Supabase et l'authentification existante, sans créer de projet distant, déployer de migration ou exposer de clé privilégiée à ce stade. Tables de profils publics minimaux, publications, signalements, blocages et décisions de modération. Règles d'accès au niveau des lignes (RLS), autorisations serveur, limites de débit et de taille, protection contre XSS, liens malveillants et abus. Médias ultérieurs : stockage contrôlé, suppression des métadonnées sensibles et revue des fichiers. Les notifications devront être facultatives. Ne jamais mettre les données communautaires privées dans le cache statique.

## Critères de recette
Tests d'accès entre comptes, publication et suppression, blocage/signalement, modération, refus des entrées malveillantes, contrôle d'accès anonyme, cinq langues, mobiles et hors ligne (pas de promesse de publication hors connexion). Validation de la politique de confidentialité, des règles de modération, de la protection des mineurs et des obligations applicables avant tout lancement public. Pas de publication automatique sur l'accueil sans choix éditorial.

## Soutenir Deen One — publication officielle et partenariats
- Publication officielle épinglée, distincte du fil des membres, traduite FR/EN/TR/DE/AR : présentation du projet, soutien financier entièrement volontaire et invitation à proposer un partenariat.
- Boutons envisagés « Soutenir Deen One » et « Devenir partenaire », sans obligation, publicité intrusive, privilège payant ni verrouillage de fonctionnalités. Soutien ponctuel ou régulier seulement avec consentement explicite et possibilité d'arrêter.
- Expliquer les besoins réels : développement, hébergement, maintenance, accessibilité, vérification des contenus et sécurité. Publier des bilans transparents des ressources effectivement reçues et utilisées, sans inventer de chiffres.
- Partenariats possibles : mosquées, associations, enseignants, traducteurs, développeurs et organismes partageant les objectifs du projet. Propositions via canal officiel, sans promesse de visibilité commerciale ni influence sur le contenu religieux. Vérification des partenaires, transparence sur les liens financiers, indépendance éditoriale.
- Réserver la publication officielle et les liens de paiement aux administrateurs autorisés ; interdire les collectes impersonnant Deen One. Aucun montant ni lien de paiement fictif. Ne pas confondre soutien au développement et zakat.
- Avant activation : définir le porteur juridique, les conditions de collecte, les obligations fiscales/comptables, le prestataire de paiement, la confidentialité et les modalités de remboursement. Ne pas promettre de réduction fiscale. Aucun paiement ni formulaire externe activé à ce stade.

## Statut
Concept approuvé ; choix techniques et ordre détaillé à valider. Aucun service communautaire activé, aucune publication réelle créée, aucune migration ni collecte de nouvelles données.
