# Khatm, cohérence des restaurations, r92

Branche `review/claude-khatm-r92`, base exacte r91 `e857828`. Ni fusion, ni signature, ni APK. FSRS, Hafiz, moteur de récitation : aucun fichier modifié.

## Défauts reproduits avant correction

1. (ChatGPT) Sauvegarde r90 restaurée par-dessus une lecture du jour : l'ancien journal restait et l'annulation retirait des pages restaurées.
2. (ChatGPT) Sauvegarde restaurée sur un appareil vierge : la part du jour repartait de zéro.
3. (trouvé en reproduisant le 1) Avec la même date de départ, les 100 pages restaurées étaient comptées comme lues aujourd'hui.
4. Fermeture brutale entre deux écritures : pages enregistrées sans journal (ou programme modifié à moitié).
5. Plafond de 20 % arrondi vers le haut : une page par jour devenait deux (+100 %).

Tests rouges dans le premier commit de la branche : `tests/khatm-restore.test.mjs`.

## Corrections

- **Journal lié aux pages.** La version 2 de `deen-khatm-log-v1` contient l'empreinte des pages décrites, le début du Khatm et du programme en cours. Si les pages viennent d'ailleurs, ni annulation ni compte du jour n'en sont tirés. Un journal r91 est relié par l'ordre des confirmations.
- **Référence du jour.** Absente ou périmée, elle est recalculée depuis le journal. Elle n'a pas besoin d'entrer dans la sauvegarde.
- **Restauration.** Pages, dates, archives, réglages et journal changent ensemble. Si les pages changent sans journal lisible dans la sauvegarde, l'ancien journal et la référence du jour sont retirés. Une sauvegarde sans aucune page n'efface pas celles de l'appareil.
- **Écritures multiples.** L'intention complète est écrite d'abord, en une fois (`deen-khatm-write-v1`), puis appliquée et retirée. Après une coupure, elle est terminée à la lecture suivante, seulement si chaque valeur est encore l'ancienne ou la nouvelle. L'archivage d'un Khatm garde son propre journal.
- **Plafond.** Arrondi vers le bas, avec une page au minimum : 1→1, 4→4, 5→6, 10→12.

## Limites

- Sous 5 pages par jour, le plafond adaptatif ne laisse aucune hausse : la date recule jusqu'à ce que la personne lise davantage d'elle-même.
- La fermeture est simulée après chaque écriture, et vérifiée dans le navigateur avec une écriture interrompue. Aucune coupure réelle sur téléphone. Android peut aussi perdre les toutes dernières secondes : on retrouve alors l'état précédent.
- Un appareil sur lequel la r91 a déjà annulé des pages restaurées ne les retrouve pas seul : restaurer de nouveau la sauvegarde.
- Une r91 ignore le journal version 2 (pas d'annulation ni de rythme), sans bloquer la restauration des pages.
- Les réglages personnels de l'appareil restent si la sauvegarde n'en contient pas.
