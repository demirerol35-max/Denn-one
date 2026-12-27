# Cloudflare Security Audit — intégration Noor Al-Imene

## Version et périmètre

- Source : [Cloudflare security-audit-skill](https://github.com/cloudflare/security-audit-skill/tree/ff8913ca900023b4b50b7d0db54fb9c321d7d29f), licence MIT.
- Installation projet : `.agents/skills/security-audit/` contient la distribution complète du skill au commit indiqué, avec le README et la licence d'origine. Le fichier `.agents/security-audit.lock.json` enregistre les chemins, tailles, modes, SHA Git et SHA-256. Aucun exécutable amont lancé lors de l’installation ; pas de mise à jour automatique.
- Outil des développeurs, pas une fonctionnalité de l’application. Aucun changement de cache, V335, APK, modèle, réseau, compte, données utilisateur ou backend.

## À chaque changement sensible

1. Vérifier `node scripts/verify-security-audit-skill.mjs` depuis un checkout de confiance avant tout usage. Une modification de la distribution ou du lock exige une revue explicite de la nouvelle source : les deux fichiers peuvent être modifiés dans un même commit, donc l’intégrité ne prouve pas à elle seule la confiance.
2. Lire `.agents/skills/noor-security-review/SKILL.md`, puis les sections pertinentes du skill officiel (`SKILL.md`, `DIFF-REVIEW.md` et les classes concernées). Le mode diff examine un changement, sans exécuter le code cible ; une session de développement déjà autorisée peut effectuer la revue de source. Toujours distinguer les défauts nouveaux des constats connus. Pas de rapport de vulnérabilité publié dans GitHub.
3. Vérifier les chemins d'entrée et les contrôles côté serveur ; une assertion côté client n’est jamais une preuve d’autorisation. Reproduire les constats uniquement dans des fixtures isolées ; ne pas utiliser de données ou services réels. Un point impossible à vérifier reste à valider.
4. Si un checkout complet et un environnement de revue sont disponibles, utiliser le générateur/gate du skill selon `DIFF-REVIEW.md` après inspection et contrôle d'intégrité. Ne pas lancer le modèle sans les droits, le budget et les outils de lecture seule requis. Aucun paquet de code ni résultat ne doit être transmis à un nouveau service sans accord.
5. Le workflow `Noor security guard` se déclenche sur push, pull request et manuellement : vérification des empreintes et tests ciblés comptes, session/OAuth, CSP, communauté, modération simulée, sauvegardes chiffrées et capture micro. Il n'exécute pas les scripts Cloudflare et ne fait aucun appel IA. Échec du job = candidat à ne pas promouvoir. Une règle de branche obligatoire n'est pas configurée par ce changement, et la CI complète reste nécessaire.

## Priorités de contrôle

| Zone | Contrôles à confirmer |
|---|---|
| Comptes et données | Isolation des utilisateurs, RLS effective en environnement privé, restauration/révocation de session, export et suppression |
| Communauté et administration | Rôles côté serveur, accès à la modération, validation des URL et médias, limites de débit |
| Dons | Fonds, montant, événements signés, idempotence et rapprochement côté serveur si intégration de paiement |
| Noor AI et récitation | Pas d'exfiltration de PCM, garde-fous de capture, ressources bornées, appels IA contrôlés, réponses non certifiées |
| Dépendances et livraison | Origine et verrouillage des sources, clés privées absentes, CSP, allowlists Android/Web, provenance des APK |

Ces lignes sont des objectifs de vérification, pas des failles constatées. Les mesures réelles de production, de paiement, de configuration des règles RLS et de comptes ne sont pas prouvées par les tests simulés.

## Audit complet avant la bêta privée

Le skill prévoit un audit de référence, puis des audits incrémentaux réutilisant cette référence. Le premier peut demander de nombreux agents et davantage de tokens. Préparer le périmètre, le budget, l'environnement isolé et un modèle de menaces validé ; recueillir les approbations requises par le skill, notamment pour l'envoi d'inventaires de dépendances. Aucun audit complet n’a été exécuté par cette installation. Ne pas stocker les rapports détaillés ou les secrets dans GitHub ; ne pas confondre l’intégrité de l’outil et la sécurité vérifiée du produit.
