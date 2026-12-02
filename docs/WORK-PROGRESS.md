# Deen One — suivi de développement

## 2 décembre 2026 — reprise accueil V2

Base vérifiée : c5b24549eaa83d37a7079eacca472eb15e43ad63.
Spécification : docs/home-v2-approved.md.

### Constat vérifié
- welcome.js charge home-daily.mjs et affiche la salutation et le vendredi.
- home-daily.mjs contient sept messages par langue, pas encore 365.
- Tests et compilations non vérifiés lors de cette reprise.

### Prochaines étapes
- Vérifier le calendrier hors connexion et les caches.
- Étendre les messages à 365 par langue et tester la rotation locale.
- Compléter vendredi, Ramadan, Aïd, horaires et navigation selon la spécification.
- Vérifier les sept compilations avant fusion et préparation APK.

### Règles de reprise
- Commit publié à chaque étape terminée ; sauvegarde intermédiaire au plus tard après cinq minutes de modifications lorsque possible.
- Mettre à jour ce journal à chaque jalon, avec résultats réels des tests et prochaine étape.
- Ne pas fusionner de modifications non validées.
- Préserver toutes les fonctionnalités existantes, notamment Tilawa, microphone, Mushaf et prières hors connexion.
