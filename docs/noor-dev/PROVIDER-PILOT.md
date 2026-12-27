# Plan IA économique — préparation sans API active

L'annuaire [awesome-freellm-apis](https://github.com/open-free-llm-api/awesome-freellm-apis) est une piste de découverte, pas une liste de fournisseurs autorisés. Les quotas, modèles, régions et conditions évoluent. Pas de téléchargement de code tiers, aucun routage automatique ni usage de clés du catalogue.

## Candidats au 27 décembre 2026

| Fournisseur | Modèle exact candidat | Documentation officielle |
|---|---|---|
| Groq | openai/gpt-oss-120b | [modèle](https://console.groq.com/docs/model/openai/gpt-oss-120b), [quotas](https://console.groq.com/docs/rate-limits), [données](https://console.groq.com/docs/your-data) |
| OpenRouter | google/gemma-4-26b-a4b-it:free | [modèle](https://openrouter.ai/google/gemma-4-26b-a4b-it:free), [quotas](https://openrouter.ai/docs/api_reference/limits) |
| Google | gemini-3.5-flash-lite | [tarifs](https://ai.google.dev/gemini-api/docs/pricing), [conditions](https://ai.google.dev/gemini-api/terms) |

Le modèle et le coût doivent être revérifiés dans le compte autorisé avant un essai. Les plans gratuits ne sont ni illimités ni garantis dans le temps. Pas de routeur dynamique de modèles ou de basculement payant. La déclaration opérateur d'un quota gratuit ne prouve pas sa disponibilité réelle.

## Fonctionnement actuel (étape 1)

`node scripts/noor-provider-plan.mjs` affiche le catalogue et le choix local par défaut. `planModelPilot()` est un planificateur pur, sans accès réseau, qui refuse tout ce qui n'est pas explicitement classé **synthétique-public** et ne permet que trois types d'essais de développement : tests fictifs, traduction d'exemples synthétiques, résumé synthétique. Il peut seulement proposer un modèle épinglé, si l'opérateur a confirmé le consentement, les politiques de données, un quota gratuit disponible et une vérification de moins de 24 h. Limites du pilote : une requête future par proposition, au plus 2 000 tokens d'entrée et 1 000 de sortie. L'ordre des candidats est une hypothèse à évaluer, pas un classement de performance mesurée.

Aucun modèle n'est actuellement activé. Aucun transport HTTP, clé, SDK, endpoint d’application, stockage de prompt ou changement de V335 n'a été introduit. Aucune économie mesurée. Le planificateur ne reçoit pas de texte et ne peut pas vérifier seul si une donnée a été correctement classée. L'utilisation de comptes personnels, de code du dépôt privé, de voix, de données utilisateur ou d'historique coranique est exclue de ce pilote, ainsi que l'audit de sécurité et la modération réelle.

## Étape suivante (avec accord et accès)

Choisir **un seul** fournisseur et obtenir un compte dédié à budget nul via le site officiel. Confirmer les conditions et le mécanisme de non-facturation (pas de carte/forfait payant par défaut), le traitement des données et la disponibilité régionale. Tester une poignée de données synthétiques, mesurer latence, qualité et erreurs/quotas. Les résultats restent des hypothèses jusqu'à mesure. Une éventuelle connexion serveur d'application nécessitera une autorisation séparée, une mise en place de clés côté serveur et des plafonds/arrêts effectifs. Les clés ne vont jamais dans GitHub en clair, le navigateur, l'APK ni le chat.

Pour la lecture et la correction coranique, conserver l'inférence locale et le moteur épinglé qualifié ; une API LLM généraliste n'est pas un validateur de tajwid.
