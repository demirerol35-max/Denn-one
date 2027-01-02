# Khatm, mêmes pages d'un autre cycle, r93

Branche `review/claude-khatm-r93`, base exacte r92 `095f79f`. Ni fusion, ni signature, ni APK. FSRS, Hafiz et moteur de récitation inchangés.

## Défaut (ChatGPT)

La r92 ne retirait le journal local que si les pages changeaient. Une sauvegarde r90 avec les mêmes pages, mais un autre départ ou d'autres archives, gardait donc le journal local : l'annulation retirait toutes les pages restaurées. Même effet avec un journal endommagé dans la sauvegarde, ou une durée différente. Reproduit dans le premier commit de la branche.

## Règle

Le journal local et la référence du jour ne sont gardés que si **tout le Khatm est identique** : pages, date de départ, durée et archives. Une valeur absente de la sauvegarde compte comme différente si l'appareil en a une.

| Sauvegarde sans journal lisible | Journal local |
|---|---|
| Khatm identique | gardé : il décrit bien ces pages |
| au moins une différence | retiré, aucune annulation |
| sans aucune page | gardé : les pages de l'appareil ne changent pas |

Un journal explicitement endommagé est donc traité comme un journal absent. Sur un Khatm identique, il ne détruit pas le journal local valide ; sur un appareil vierge, aucune annulation n'est proposée.

## Limites

- Changer seulement la durée entre la sauvegarde et la restauration suffit à perdre le rythme et l'annulation locaux. Les pages ne sont jamais touchées. C'est le choix prudent.
- Aucun essai sur téléphone réel.
