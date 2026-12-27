# Claude Code / GitHub — installation préparée, non activée

## Ce que l'intégration officielle permet

[Documentation Claude Code GitHub Actions](https://code.claude.com/docs/en/github-actions) : l'action officielle permet d'authentifier les exécutions par un jeton OAuth d'un abonnement Pro, Max ou autre abonnement éligible. Elle ne crée pas de quota supplémentaire : les exécutions consomment les limites du compte Claude et potentiellement les minutes GitHub Actions. Ne pas configurer de clé API Console si l'objectif est de n'utiliser que l'abonnement. Vérifier également que les crédits d’usage additionnels ne sont pas activés.

L’intégration peut ensuite recevoir des missions via un commentaire `@claude`, après configuration et validation. Aucune connexion ni autorisation Claude n'a été créée lors de cette phase.

## Étapes administrateur (Erol)

1. Activer Claude Pro mensuel si souhaité. Connecter Claude Code avec le compte Claude, sur un poste de confiance (voir [installation officielle](https://code.claude.com/docs/en/setup)). Ne transmettre ni mot de passe ni code de connexion dans le chat.
2. Sur ce poste, exécuter `claude setup-token` et suivre l'authentification officielle. C'est le jeton OAuth d'abonnement, pas une provision de tokens supplémentaire. Le garder confidentiel.
3. Ajouter le jeton directement dans [GitHub Actions secrets du dépôt](https://github.com/demirerol35-max/Denn-one/settings/secrets/actions), sous le nom `CLAUDE_CODE_OAUTH_TOKEN`, uniquement après validation du workflow et de ses droits. Ne jamais le commettre dans un fichier ni le coller dans le chat.
4. Si nécessaire pour le mode choisi, installer l'[application GitHub Claude officielle](https://github.com/apps/claude) **uniquement sur Denn-one**, après examen et approbation des permissions demandées. Ce GitHub App demande notamment des droits d'écriture sur contenus, issues et pull requests ; ne pas lui donner accès à tous les dépôts. Ne pas augmenter automatiquement les permissions si le pilote échoue.
5. Le brouillon [claude-public-ideas.yml](templates/claude-public-ideas.yml) n'est pas un workflow actif. Il épingle l'action officielle à `bbf0250c9672175517039bce8e01e0ec1dfc7b23` (tag v1 vérifié le 27 décembre 2026), ne référence que le secret OAuth, prévoit quatre tours maximum, un seul job à la fois, huit minutes maximum, un jeton GitHub en lecture seule et une demande fixe non sensible. La compatibilité de l'action avec ces droits doit être vérifiée par un premier essai. L'analyse de l'action amont et de ses dépendances reste à compléter avant toute exécution avec un secret. Les instructions et restrictions d'outils ne constituent pas une garantie de confinement de code externe.
6. GitHub exige la présence de la définition sur la branche par défaut pour `workflow_dispatch` et `issue_comment`. La branche par défaut est actuellement `main` ; aucune modification de cette branche sans approbation explicite. Après revue, l'installation du workflow sur `main` constitue un changement de configuration CI distinct de la publication d'une version. Le propriétaire doit valider et définir `NOOR_CLAUDE_PILOT_ENABLED=true` dans les Variables Actions seulement pour le test.
7. Le premier essai est un lancement **manuel, par le propriétaire** pour un sujet public sans risque, puis vérifier résultat, quota, coût et absence de modification de code. Après succès, étudier un déclencheur `@claude` réservé à une identité de mainteneur vérifiée, une mission distincte et une limite de fréquence. Ne pas autoriser tous les bots, tous les commentaires ou les PR de forks.

## Confidentialité et arrêt

Le dépôt Denn-one est public au contrôle du 27 décembre 2026. Les issues, commentaires et logs d'Actions publics ne sont pas adaptés aux rapports de vulnérabilité, à l'historique coranique, aux données utilisateur, aux secrets et aux documents privés. Les idées publiques de performance peuvent être traitées via le pilote ; toute revue sensible doit rester dans un canal privé autorisé.

Après l'essai, désactiver la variable et supprimer le secret ou révoquer le jeton si l'abonnement est interrompu. Ne jamais ouvrir l'accès à une nouvelle application pour contourner les quotas. Garder la branche de référence et les règles de recette intactes.
