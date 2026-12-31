# r85 — Immersive Mushaf

Branch `review/claude-mushaf-immersif`, from r84 `a6d8103`. Not merged, no APK.
Tilawa (`vendor/tilawa`), the Quran reference, recognition thresholds
(`recitation-core.mjs`), stored data, logo and colours are unchanged.

## Why al-Fatiha was first seen at 1:3 (S25 Ultra)

In free recitation the basmala also occurs in 27:30 and 11:41, and
« al-hamdu lillahi rabbi l-alamin » opens or closes other passages. Tilawa keeps
those words as ambiguous or on hold (`spanHold`) and gives its first usable
lock at 1:3:1. This is an engine rule, not a microphone fault. Reproduced with
the pinned tracker and simulated phonemes, not with a real recording.

## Rules

- **Proof** (`recitation-live-mushaf.mjs`). A located word turns green only when
  the recitation continues from it (next words, next chapter) or when the word
  is really recited again. An event received twice, or the same segment sent
  again later (the engine does so on stop), is not proof; a true repetition
  opens a new segment on that word. A step back does not confirm the word left
  behind: while a verse is repeated, Tilawa often announces the next one first.
  Speech the engine gives back to a repeated verse stops colouring the next.
  Consequence: the very last word of a session stays unconfirmed.
  Fit below 0.08 is never proof. Display rule only: engine thresholds unchanged.
- **Live / afterwards / unconfirmed.** Words of the engine's own first span are
  credited afterwards (dotted underline), at most 12 words, fit error ≤ 0.25.
  The basmala is added only if it was heard within 20 s before a span starting
  at 1:2:1. The report gives three separate counts, never a total or a score.
- **Chosen chapter** (home → « Choisir une sourate », 114 chapters). Uses the
  engine's existing declared mode. A held span moves the gold cursor only.
  If another chapter is then confirmed, the few shared words lose their colour.
- **Free recitation stays the main button**, with no question asked first.
- **Book** (`recitation-live-book.mjs`). Opens at the tap; « Récitez maintenant »
  appears only after microphone confirmation. Leaves are whole reference pages.
  A real page is in place before a leaf turns over it, so following never waits.
  Light mode and reduced motion: no turning leaf.

## Evidence

- `tests/recitation-live-book.spec.cjs`: 604 pages / 6,236 verses compared with
  the pinned reference; opening, refusal, leafing, page turn, cursor, chosen
  chapter, restart, five languages at 360×640, both orientations.
- Fitted text: no cut page among 604 (412×891), smallest size 17.9 px; landscape
  leafs only through pages that stay legible.
- Simulated tracker, all 114 chapters with basmala, first four verses: free,
  right choice and wrong choice each followed 114/114, no word coloured
  elsewhere. Chosen chapter: position shown at word 1 or 2 for 114/114.
- CPU ×4 / ×6: 59 / 57 frames/s (r84: 60 / 59); a word appears in 20 / 31 ms
  median (r84: 20 / 27 ms). Desktop Chromium, not a phone.

## Tests changed on purpose

Seven unit assertions and one browser assertion expected green after a single
isolated detection; the approved rule forbids it. The cancelled-start browser
test now expects the book already open, without an invitation to recite.

## Limits

- No real voice, microphone or phone. Simulated phonemes are ideal.
- In free recitation, the first lock on al-Fatiha remains at 1:3; the start is
  credited afterwards. For an immediate start, choose the chapter.
- A chapter recited after a wrong choice may show the gold cursor briefly on the
  chosen one before the engine relocates.
- Android status and navigation bars stay visible (native change, not included).
- New TR/DE/EN/AR sentences need a native reader.

## S25 Ultra checklist

1. Free: al-Fatiha five times, with and without basmala.
2. Chosen: al-Fatiha five times, then 113 and 36.
3. Choose 112 and recite 1: nothing may stay green in 112.
4. Al-Baqara over a page change; go back one page, then « Suivre ma récitation ».
5. Refuse the microphone, cancel during loading, rotate, press Back.
6. Ten minutes without a break: heat, battery, smoothness. Airplane mode once.
