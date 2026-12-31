# Noor Al-Imene — centre d'administration et versions DEV

**Feuille de route approuvée le 31 décembre 2026 ; conception uniquement.**
Base documentaire : r87 candidate [5353f82](https://github.com/demirerol35-max/Denn-one/commit/5353f82ff2f914d3211ee9c24552693dede03f40). La récitation intelligente, Noor AI local et Hafiz restent prioritaires. Ce chantier est à préparer avant le lancement public, sans retarder la validation physique de la r87. Aucune collecte, migration, modification des comptes, création de secret, fusion, signature ni publication n'est autorisée par ce document.

## Objectifs

- Un espace Noor Al-Imene Admin, utilisable sur téléphone et ordinateur, distinct de l'interface destinée aux fidèles.
- Comprendre l'adoption, repérer les problèmes techniques et administrer les comptes et la communauté avec les seules informations nécessaires.
- Maintenir une application intégralement gratuite, sans publicité ciblée, vente de données ni suivi religieux individuel.
- Permettre le développement simultané Android/iOS après publication, sans perturber les utilisateurs de la version stable.

## 1. État de départ et limites

Le code de la r85/r87 configure Supabase Auth pour les comptes facultatifs (connexion e-mail et Google) et synchronise notamment un profil d'affichage. Supabase permet aux administrateurs autorisés de consulter les comptes, dates d'inscription, dernières authentifications et journaux de sécurité. Ce n'est pas une mesure de présence en direct, ni une liste des visiteurs anonymes. Le code de localisation sert aux fonctions de prière, qibla et mosquées ; il ne constitue pas un système de géolocalisation administrative.

La configuration et les données de production de Supabase n'ont pas été auditées dans ce chantier. Les statistiques réelles ne doivent pas être inventées. Les maquettes sont explicitement fictives ; en absence de donnée, afficher « non disponible », pas zéro. Un utilisateur peut utiliser l'application hors connexion ou sans créer de compte.

## 2. Rôles et autorisation

| Capacité | Fondateur | Cofondatrice | Modérateur | Utilisateur |
| --- | --- | --- | --- | --- |
| Tableau de bord agrégé | Oui | Oui | Non | Non |
| Comptes et état de sécurité pour le support | Oui | Oui, selon nécessité | Non | Son propre compte |
| Modération : contenu et signalements | Oui | Oui | Oui, périmètre attribué | Signaler |
| Attribution/révocation des rôles privilégiés | Oui, action renforcée et journalisée | Sur délégation explicite | Non | Non |
| Configuration de production et opérations destructives | Autorisation distincte, confirmation et sauvegarde | Autorisation distincte | Non | Non |
| Préférences et progression privées d'un utilisateur | Non par défaut | Non par défaut | Non | Ses propres données |

- Aucun compte partagé ; identité nominative vérifiée par identifiant serveur stable, jamais un nom, une adresse e-mail affichée ou une valeur modifiable côté client.
- MFA obligatoire au lancement pour les rôles privilégiés ; prévoir récupération, révocation, expiration de session et journal d'actions administratives.
- Vérification serveur sur chaque lecture/mutation/export. Politique refus par défaut ; RLS et fonctions serveur minimales ; ne jamais exposer clé service-role, jeton, secret ou API admin au client. Les contrôles d'interface ne remplacent pas les contrôles d'accès.
- Séparer l'administration des comptes de la modération. Limiter les informations nominatives au support nécessaire ; protéger et journaliser les accès privilégiés sans recopier les données sensibles dans les journaux. Pas de suppression en masse sans confirmation distincte. Prévoir procédure de gestion d'incident et retrait immédiat d'accès.

## 3. Indicateurs et minimisation

| Indicateur souhaité | Définition / source candidate |
| --- | --- |
| Comptes inscrits et nouveaux comptes | Agrégats des comptes Supabase, période explicite. |
| Dernière connexion | Date d'authentification ; ne signifie pas que l'application est ouverte. Accès nominatif réservé au support autorisé. |
| Actifs récents (« en direct » approximatif) | Nombre de sessions au premier plan sur une fenêtre proposée de 5 min ; hors ligne non observables. Pilote volontaire, arrêt dès fermeture/arrière-plan ou choix de refus. Pas de liste publique, pas de suivi nominatif permanent. |
| Usage par jour/semaine/mois | Agrégation à fenêtre documentée ; distinguer sessions, comptes et appareils, éviter les doubles comptes. |
| Pays, langue, plateforme et version | Pays déclaré facultativement ou indicateur approximatif validé ; jamais de GPS, adresse ou trajet. Agréger et masquer les petites cohortes ; inconnus conservés en catégorie séparée. Ne pas recouper avec des identités. |
| Diagnostics | Compteurs de plantages/erreurs catégorisés, version et plateforme, sans contenu utilisateur ; rapport volontaire et prévisualisable si nécessaire. |
| Fréquentation des grandes rubriques | Envisager seulement des comptages agrégés non identifiants, après examen de sensibilité ; aucun historique individuel de prière, récitation ou lecture du Coran. Exclu du MVP tant que la justification n'est pas validée. |

Garde-fous de conception : collecte facultative et proportionnée pour les mesures non essentielles, refus sans perte des fonctions de base, aucun SDK publicitaire ni outil externe ajouté par défaut. Ne pas réutiliser les permissions GPS/microphone pour l'administration, ne collecter ni PCM, ni transcriptions, versets récités, scores de récitation, position précise, identifiants publicitaires, empreintes d'appareil, e-mails dans les événements de mesure, ni contenu des messages. Ne pas enrichir des utilisateurs avec des croyances supposées. Préférer calculs et suppression des données transitoires côté serveur ; ne pas conserver d'IP pour les statistiques. Les journaux d'authentification nécessaires à la sécurité sont distincts et soumis à leurs propres accès et limites.

Proposition à réexaminer avant pilote : présence expirant après 5 min ; suppression automatique des données transitoires nécessaires à la mesure (objectif maximum 24 h, plus court si possible) ; agrégats journaliers conservés 90 jours avec réévaluation. Ces durées, le seuil minimal de cohorte (proposition ≥ 10 observations distinctes), les bases légales et les définitions doivent être validés spécifiquement avant activation. Durant un petit cercle de bêta, certains graphiques géographiques peuvent donc rester indisponibles. Adapter l'information de confidentialité, le choix/retour du consentement lorsque requis, les droits et la suppression de compte avant le déploiement. Aucun suivi des enfants par défaut. Vérifier les règles applicables avec une personne qualifiée.

Sources : [Supabase — gestion des utilisateurs](https://supabase.com/docs/guides/auth/managing-user-data), [journaux d'authentification](https://supabase.com/docs/guides/auth/audit-logs), [CNIL — géolocalisation et applications mobiles](https://www.cnil.fr/fr/geolocalisation-applications-mobiles-quelles-regles), [CNIL — données sensibles](https://www.cnil.fr/fr/definition/donnee-sensible).

## 4. Environnements DEV et production, Android et iOS

| | Production | DEV |
| --- | --- | --- |
| Identité application | Identifiants Android/iOS officiels | Identifiants DEV distincts, à valider avant adoption ; installation simultanée |
| Design | Logo officiel, émeraude/or, cinq langues FR/AR/TR/EN/DE, RTL | Logo officiel inchangé + marquage DEV nettement visible |
| Données | Comptes et contenu réels | Backend de test isolé, données fictives ou comptes test volontaires ; pas de mélange ni copie de production |
| Distribution | Canal officiel après validation | Android APK de test signé distribué en privé ; iOS TestFlight ou canal autorisé, selon configuration et disponibilité |
| Diagnostics | Strictement nécessaires, respect des choix utilisateur | Diagnostic technique renforcé avec données synthétiques, sans secrets ni données religieuses privées |
| Publication | Promotion d'un commit exact approuvé | Branches de travail et bêta restreinte ; jamais de publication automatique |

Avant adoption : conserver le certificat existant pour les mises à jour de la version de test actuelle, vérifier les conséquences des nouveaux identifiants sur l'installation, les données, la connexion Google/deep links, les notifications, l'audio, le cache et le backend. Pour DEV distinct, la séparation des données est volontaire ; ne promettre aucun transfert automatique. Pas de changement de certificat, de cible iOS, de compte Play/Apple ou de dépôt sans autorisation explicite. Aucun secret prod dans la configuration DEV ; protection serveur qui refuse les appels DEV sur les données prod.

## 5. Étapes de réalisation

- [ ] **A0 — cadrage** : valider les objectifs, définitions, architecture de permissions, revue confidentialité, configuration Supabase existante en lecture seule et coûts éventuels ; déterminer le périmètre d'accès de chaque rôle et l'identité de récupération des comptes administratifs.
- [ ] **A1 — prototype isolé** : interface admin responsive, données de démonstration explicites ; cartes comptes, activité approximative, plateforme/version/langues/pays, diagnostic, modération. Filtrage temporel, états vides/erreurs, accessibilité et cinq langues.
- [ ] **A2 — accès sécurisé et comptes** : règles serveur/RLS et tests sur backend de développement uniquement ; écrans de consultation minimaux, MFA, audit administratif, révocation. Aucune migration prod.
- [ ] **A3 — mesures facultatives** : proposer schéma, agrégation, rétention/purge, maîtrise du débit et confidentialité ; demande d'accord distinct avant toute collecte, même de bêta ; test opt-in/opt-out, absence de collecte et de fuite par défaut, pas de collecte arrière-plan.
- [ ] **A4 — DEV Android/iOS** : configurations d'identité distinctes, isolation backend/cache/stockage, marquage clair et diagnostics, test physique S25 Ultra et iPhone. Vérifier préservation de la version stable et tests d'installation/mise à jour.
- [ ] **A5 — préparation lancement** : revue indépendante sécurité/confidentialité et validation des critères, tests de charge bornés sur environnement test, finaliser politique de confidentialité et procédure support. Promotion en production et distribution uniquement avec accord des fondateurs.

## 6. Critères d'acceptation avant production

1. Un utilisateur non authentifié ou ordinaire ne lit aucun écran/API administratif ; un modérateur ne peut pas accéder à la liste des comptes, changer de rôle ni exporter des données.
2. Un rôle révoqué perd l'accès rapidement y compris avec une session existante ; les actions administratives sensibles nécessitent contrôle serveur, authentification renforcée si applicable et traçabilité.
3. Aucune collecte non essentielle avant activation volontaire et autorisation distincte du projet ; refus, déconnexion, fermeture et suppression de compte testés ; pas de reprise cachée, de télémétrie de microphone/GPS ou de pratique religieuse individuelle.
4. Les agrégats excluent les données personnelles directes, gèrent inconnus, petits effectifs, absence de réseau, doublons et écarts de temps ; labels expliquent ce que les chiffres mesurent.
5. Les comptes DEV et les données de test ne traversent jamais la frontière production ; les deux apps peuvent coexister sans écraser données ni notifications.
6. Tests négatifs API/RLS, MFA/révocation, exports/erreurs et limites, purge et rétention ; tests end-to-end sur environnement de test, rapport de données réellement circulantes et relecture indépendante. Aucun test destructif contre la production.
7. Aucun changement de Tilawa, du corpus coranique, du traitement audio local, des seuils, du design officiel ou de la gratuité. Contrôles de non-régression web/Android/iOS et test physique avant promotion.

**Prochaine action** : une fois la r87 validée sur téléphone, démarrer A0 puis A1 sur une branche dédiée, en parallèle de la préparation DEV Android/iOS. Donner les liens de commit, preuves, CI et limites à chaque jalon. Ne mettre en œuvre aucun suivi, accès privilégié ni opération de production sur la seule base de ce document.
