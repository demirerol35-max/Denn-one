# Noor Dev AI — assistance de développement locale

Ensemble de routines de développement, non un agent autonome hébergé. Ne fait pas partie des fonctions utilisateur de l'application ; aucun modèle, appel API ni abonnement ajouté. Le skill de sécurité Cloudflare, épinglé et vérifié, est un outil de travail séparé de l’application.

## Boucle de travail

1. Lire [NEXT.md](NEXT.md) pour retrouver le contexte durable ; vérifier le contexte réel via le dépôt et GitHub.
2. Depuis la racine d'un checkout Git, lancer :
   - `node scripts/noor-dev.mjs` : snapshot compact JSON (branche, HEAD, base, nombres de fichiers modifiés, groupes de tests et vérifications restantes). Par défaut compare le travail courant à HEAD.
   - `node scripts/noor-dev.mjs --base HEAD^` : examiner les changements du dernier commit sur un checkout propre.
   - `node scripts/noor-dev.mjs --run` : exécuter les tests Node ciblés de la première passe ; ajouter `--base REF` pour comparer un autre commit local.
3. Examiner les changements non mappés et les tests manquants. Le code de sortie d'une exécution ciblée est 1 si un test échoue, 2 si le plan de vérification est bloqué ; aucun résultat n'est revendiqué si aucun test ne tourne. Un succès ciblé ne remplace jamais les suites intégrales, navigateur, CI ou appareil requises. Ne pas désactiver de tests.
4. Lire les workflows GitHub pour le SHA exact, traiter les échecs, puis actualiser le point de reprise. Si le checkout local n'est pas disponible, utiliser le connecteur GitHub ; ne pas inventer de résultat.

Le script utilise Git local et Node uniquement. Il ne consulte pas le réseau, ne lit ni ne transmet les contenus utilisateur, ne publie rien et ne lance pas de commande shell construite depuis des chemins. Il ne sort pas les noms arbitraires de fichiers non suivis ; le plan montre seulement les chemins des tests reconnus. Le mode --run peut exécuter des tests du dépôt : revoir le code des tests avant de le lancer sur une branche non approuvée.

## Phase 1 et mesure

Règles initiales : capture audio, Mushaf libre, coquille Web/CSP, logique et langue de récitation, ressources offline, outil de développement. Les autres changements restent à examiner, avec vérification globale explicite. Par exemple, modifier uniquement `recitation-capture.mjs` sélectionne deux fichiers de tests en première passe, plutôt que de lancer d'emblée les 116 fichiers de tests Node existants à la date du snapshot ; les tests complets restent requis ensuite.

Mesurer les temps, nombres de fichiers et vérifications effectuées à partir des sorties réelles. Le nombre de fichiers n'est pas le nombre de tokens économisés. Aucune réduction quantitative de tokens n'est prouvée à ce stade.

Audit de sécurité : voir [SECURITY-AUDIT.md](SECURITY-AUDIT.md). Le workflow Noor security guard vérifie l’intégrité du skill et des tests de sécurité déterministes ; les audits IA restent des tâches explicites dans nos sessions, avec un budget adapté.

Plan IA économique : [PROVIDER-PILOT.md](PROVIDER-PILOT.md), commande `node scripts/noor-provider-plan.mjs` (simulation locale uniquement). Revue indépendante Claude : [CLAUDE-REVIEW.md](CLAUDE-REVIEW.md), sans connexion ou abonnement souscrit par l’agent.

Prochaines extensions : diagnostic compact de CI (lecture seule), extension prudente de la carte de tests aux autres rubriques et vérification des traductions. Pas de nouvel agent, automatisation externe ou service payant par défaut.
