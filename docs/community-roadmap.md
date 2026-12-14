# Noor Al-Imene — Communauté : cahier des charges

## Décision du 9 décembre 2026
L'utilisateur valide le principe d'une page de publications des membres. Le développement des actualités et découvertes reste la priorité actuelle ; les duas et invocations restent la prochaine rubrique prévue. La communauté constitue un chantier distinct à planifier ensuite, sans modifier le candidat Coran V53 ni le calendrier des validations en cours.

## Objectif
Un espace de partage et d'entraide, gratuit, sans publicité ni abonnement payant. Design émeraude et or, interface FR/EN/TR/DE/AR, mode sombre et accessibilité RTL. Distinguer visuellement les publications des membres des articles éditoriaux vérifiés par Noor Al-Imene ; aucun badge de fiabilité religieuse automatique.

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

## Soutenir Noor Al-Imene — publication officielle et partenariats
- Publication officielle épinglée, distincte du fil des membres, traduite FR/EN/TR/DE/AR : présentation du projet, soutien financier entièrement volontaire et invitation à proposer un partenariat.
- Boutons envisagés « Soutenir Noor Al-Imene » et « Devenir partenaire », sans obligation, publicité intrusive, privilège payant ni verrouillage de fonctionnalités. Soutien ponctuel ou régulier seulement avec consentement explicite et possibilité d'arrêter.
- Expliquer les besoins réels : développement, hébergement, maintenance, accessibilité, vérification des contenus et sécurité. Publier des bilans transparents des ressources effectivement reçues et utilisées, sans inventer de chiffres.
- Partenariats possibles : mosquées, associations, enseignants, traducteurs, développeurs et organismes partageant les objectifs du projet. Propositions via canal officiel, sans promesse de visibilité commerciale ni influence sur le contenu religieux. Vérification des partenaires, transparence sur les liens financiers, indépendance éditoriale.
- Réserver la publication officielle et les liens de paiement aux administrateurs autorisés ; interdire les collectes impersonnant Noor Al-Imene. Aucun montant ni lien de paiement fictif. Ne pas confondre soutien au développement et zakat.
- Avant activation : définir le porteur juridique, les conditions de collecte, les obligations fiscales/comptables, le prestataire de paiement, la confidentialité et les modalités de remboursement. Ne pas promettre de réduction fiscale. Aucun paiement ni formulaire externe activé à ce stade.

## Statut
Concept approuvé ; choix techniques et ordre détaillé à valider. Aucun service communautaire activé, aucune publication réelle créée, aucune migration ni collecte de nouvelles données.


## Décision du 14 décembre 2026 — publications, réactions et commentaires
Le propriétaire demande un espace de publication pour les membres avec conditions, réactions « J’aime » et commentaires. Le projet a déjà été annoncé publiquement par son épouse ; ne pas assimiler l'intérêt exprimé à une date de lancement ou à des inscriptions vérifiées.

### Périmètre du premier pilote
- Entrée « Communauté » autonome dans le menu général, avec titre distinct des actualités éditoriales et des articles de connaissance vérifiés.
- Fil chronologique (pas de classement par engagement, ni de défilement infini imposé), filtres rappels, questions, entraide, demandes de duas. Affichage du pseudonyme, catégorie, date, texte original et état de modération pour l'auteur uniquement. L'utilisateur choisit un pseudonyme public distinct du profil privé ; ne jamais afficher e-mail, identifiant technique, position, historique de prière ou d'apprentissage.
- Création, modification, suppression de ses propres publications textuelles ; aperçu avant envoi et acceptation versionnée des règles. Publication et commentaires en attente d'approbation pendant le pilote. Relecture des modifications avant remise en ligne. État visible : brouillon, en attente, publié, refusé ; raison et recours pour refus. Aucun affichage public avant approbation.
- « J’aime » / retrait du « J’aime » : une réaction par compte et publication, idempotence serveur ; nombres calculés côté serveur. Commentaires textuels sur une publication approuvée, suppression et modification de ses propres commentaires, pré-modération initiale. Aucun compteur de mérite religieux ni classement des membres.
- Signaler une publication, un commentaire ou un compte, bloquer un auteur (effet également sur commentaires et interactions) ; modération accessible à une équipe autorisée, historique des décisions avec accès restreint, traitement et recours. Notifications d'interaction facultatives et désactivables ; contenu sensible exclu de l'écran verrouillé.
- Consultation de contenus approuvés selon la politique de visibilité définie au pilote ; écriture et interactions uniquement avec compte authentifié et éligible. Pilote fermé réservé aux adultes, sans accès communautaire aux comptes enfants. Cette restriction concerne la communauté, pas les autres rubriques gratuites de l'application.
- V1 texte uniquement : photos et vidéos reportées jusqu'à la disponibilité d'un stockage sécurisé, contrôle des droits et moyens de modération. Pas de messagerie privée, collecte de contacts, géolocalisation publique, collecte d'argent entre membres, publicité ou vente dans le pilote.

### Projet de règles communautaires à valider avec le propriétaire
1. Respect et bienveillance : pas d'insultes, harcèlement, haine, menaces, contenu sexuel explicite, violence glorifiée ou incitation à la violence ; aucune attaque contre une personne ou une école de jurisprudence. Les échanges respectueux et questions sincères restent permis.
2. Respect des sources : distinguer avis personnels, versets, hadiths et opinions de savants. Demander référence et vérification pour les citations religieuses ; pas de fausse attribution ou usurpation d'autorité. Ne pas prétendre que le contenu communautaire est validé religieusement par l'application.
3. Protéger autrui : pas de publication de données privées, images d'enfants, coordonnées, identifiants, captures privées ou contenus sans autorisation. Pas de spam, escroquerie, collecte non autorisée ni promotion commerciale.
4. Signaler plutôt que provoquer des conflits ; décisions proportionnées (avertissement, retrait, restriction temporaire, exclusion en cas de gravité ou récidive) avec recours. Modération multilingue et distinction entre désaccord licite et abus. Les règles définitives, les catégories de contenu et les délais de traitement devront être validés avant accès public.

### Séquencement technique et portes de sortie
A. Rédiger modèle de données et contrat API, règles RLS et tests locaux sans déploiement distant : profils publics minimaux, consentement aux règles, publications, réactions (contrainte unique compte/publication), commentaires, signalements, blocages, rôles modération et journal. Autorisation et limites serveur non contournables côté client ; interdire aux membres de modifier statut, auteur, rôle, compteurs ou décisions. Les états non approuvés ne sont lisibles que par leur auteur et les modérateurs autorisés. Échapper le texte, limiter tailles/fréquence, contrôle de liens ; traiter les requêtes concurrentes et suppressions. Ne jamais exposer de clé privilégiée dans le client.
B. Construire l'écran et parcours avec environnement de test, cinq langues, RTL, thèmes, accessibilité et retour système. Pas de publications fictives présentées comme réelles, pas de mise en cache des contenus privés, pas de publication hors connexion promise ; erreurs réseau et reprise sans doublon.
C. Valider le dispositif avec au moins deux comptes de test distincts, un compte modérateur et un visiteur non connecté. Tester lecture d'une publication en attente, tentative de changement d'auteur/statut/rôle/compteur, J’aime répété/concurrent, commentaires sur publication supprimée, signalement, blocage dans les deux sens, suppression de compte et données, export et durée de conservation. Aucun changement de profil ou de données religieuses privées existantes.
D. Avant pilote réel : autorisation explicite du propriétaire pour toute migration serveur ; définir responsables, capacité de modération et traitement des abus, politique d'âge, conditions communautaires, politique de confidentialité et suppression, obligations des plateformes et droit applicable à vérifier à la date d'ouverture. Pas de données réelles tant que l'environnement n'est pas isolé et les contrôles validés.
E. Après recette : pilote volontaire restreint, suivi des incidents et retours, ouverture publique seulement après validation technique, éditoriale et opérationnelle. Décision explicite du propriétaire du 14 décembre : la communauté fonctionnelle et modérée est une condition de la première publication générale. Si un contrôle bloquant échoue, reporter la publication publique (les builds de test privés restent autorisés). Ne pas contourner cette exigence par un bouton inactif ou une promesse de mise à jour.

**Statut au 14 décembre : périmètre et exigences planifiés, aucune fonctionnalité communautaire activée, aucun déploiement Supabase, aucune collecte ni publication réelle. Les conditions détaillées et le moment d'ouverture restent à valider.**

## Décision de lancement confirmée — 14 décembre 2026
Le propriétaire exige que la communauté soit prête avant la première publication publique, avec publications des membres, J’aime et commentaires opérationnels. Le pilote privé et les validations serveur/modération précèdent cette publication. Les photos/vidéos et messagerie ne sont pas promises dans le périmètre initial. La gratuité complète, sans publicité intégrée ni avantage payant, demeure non négociable. Espace de soutien volontaire sur l'accueil : voir support-and-donations.md. Aucun déploiement réel effectué.
