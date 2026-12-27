# Mission indépendante Claude Code — essai d'un mois

**But :** un regard indépendant sur Noor Al-Imene, pas deux agents qui modifient simultanément la même branche. Erol décide de l’abonnement et de l'accès au dépôt. Aucune connexion Claude n'a été créée par l'intégration.

## Première mission à transmettre

> Tu es l'auditeur indépendant de Noor Al-Imene. Lis CLAUDE.md, AGENTS.md et docs/noor-dev/NEXT.md. Vérifie le SHA réel de review/noor-live-mushaf-v315 et indique-le dans ton rapport. En lecture seule, examine uniquement native-recitation.mjs, recitation-capture.mjs, leurs tests et la logique de démarrage/arrêt de vision.html. Focus : indépendance des tentatives, libération du micro, délai de première acquisition, files audio bornées, interruptions et bilans incomplets. Rechercher jusqu'à trois problèmes concrets non déjà corrigés par A30–A33. Pour chacun : fichier/ligne, preuve du chemin de défaillance, priorité, test minimal et recommandation. Si aucune preuve, l'indiquer. Ne change aucun fichier, ne fusionne aucune branche et n'effectue aucun appel backend, aucune collecte audio ni installation. Ne conclus pas à une reconnaissance plus précise sans données mesurées.

Référence contrôlée avant cet ajout : A34 `048f79886470f34dfa1bc7114d27ee871b5f7722`, quatre workflows verts. Cette référence n’est pas une garantie que la branche n’a pas avancé.

## Organisation

- ChatGPT/Codex : intégration, correction des constats reproduits, tests et CI sur la branche de référence.
- Claude : revue indépendante avec sessions courtes (une mission précise à la fois). Ensuite, sur autorisation explicite, possibilité de proposer un correctif isolé dans `review/claude-<topic>`.
- Erol : valide les accès, transmet les constats et décide de l’abonnement. Aucun secret, audio réel, export de données ou compte de production transmis.
- Avant la bêta : revue des autorisations serveur (RLS, admin, communauté, sauvegardes), provenance/signature, puis vérifier les corrections. Pas de preuve de sécurité de production sans une recette autorisée.

Si Claude propose un patch, demander le SHA, les chemins modifiés et le lien de la branche. Relecture indépendante et CI verte avant toute intégration. Ne pas le laisser pousser sur la branche de référence ni sur `main`.

Claude Pro inclut Claude Code mais pas de crédits API Claude Console : c’est un abonnement utilisateur séparé, avec limites de session et hebdomadaires. Vérifier le prix local et désactiver les crédits d’usage supplémentaires si l'objectif est de respecter un plafond mensuel. Ne pas utiliser les identifiants de Claude Code dans un serveur de l'application.

Installation GitHub Actions conditionnelle : [CLAUDE-GITHUB.md](CLAUDE-GITHUB.md). Ne pas assimiler l'accès à un quota Claude supplémentaire ni publier des constats sensibles sur le dépôt public.
