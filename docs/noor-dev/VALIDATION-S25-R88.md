# r88 : campagne physique terminée sur le Samsung Galaxy S25 Ultra

**23 essais réussis sur 23, aucun échec signalé. Campagne close par Erol.**

La r88 est la référence physique de non-régression pour ces 23 scénarios, et pour eux seuls.

| | |
|---|---|
| Version | r88, commit `1858b11`, APK privé n° 1057 |
| Téléphone | Samsung Galaxy S25 Ultra |
| Essais faits par | Erol, sur son téléphone |
| Premier résultat | 2 janvier 2027 : 10 sur 10 |
| Résultat final reçu | 2 janvier 2027 : **23 sur 23**, en cinq séries |

## Domaines validés

- Récitation intelligente et basmala
- Gestion du microphone
- Fonctionnement hors connexion
- Stabilité et navigation
- Lecteur Coran et Bluetooth
- Notifications des prières après redémarrage

## Les dix premiers scénarios, nommés un par un

| N° | Scénario | Ligne du [protocole](ESSAIS-S25-R96.md) | Résultat |
|---|---|---|---|
| 1 | Basmala | A1 | Réussi |
| 2 | Silence | A2 | Réussi |
| 3 | Mots sautés | A4 | Réussi |
| 4 | Mauvaise sourate | A3 | Réussi |
| 5 | Enchaînement des sourates | A7 | Réussi |
| 6 | Appels | B3 | Réussi |
| 7 | Écran éteint | B1 | Réussi |
| 8 | Microphone | A10 | Réussi |
| 9 | Mode avion | C1 | Réussi |
| 10 | Stabilité pendant 15 minutes | C2 | Réussi |

Le lien avec les lignes du protocole est fait d'après le nom des scénarios. Le défaut constaté avec la version précédente, une basmala jamais verte, n'est plus observé.

Les treize suivants ont été transmis par domaine, sans liste détaillée. Le nom et le contenu exact de chaque série restent à ajouter si Erol les communique ; ils ne sont pas devinés ici.

## Portée

- Ce sont les constats d'Erol. Aucun son, aucune capture et aucun chiffre n'ont été transmis. Non précisés : nombre de répétitions, version d'Android et de One UI, batterie, chaleur, délais.
- Une personne et un téléphone. Cela ne mesure pas la justesse du moteur pour d'autres voix, et n'est pas une validation de Tajwid.
- **Ces résultats ne valident aucune version plus récente**, r96 et r97 comprises : elles n'ont jamais été installées sur ce téléphone.

## Utilisation comme référence

- Tout futur APK refait ces scénarios et est comparé à la r88. Un scénario réussi ici et raté ensuite est une régression, qui bloque la livraison.
- L'APK n° 1057 et le commit `1858b11` sont à conserver. Le moteur de récitation et ses seuils ne changent pas.
- Cette validation n'autorise ni signature, ni fusion, ni publication.
