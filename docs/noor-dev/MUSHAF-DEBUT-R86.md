# r86 — First words and changes of passage

Branch `review/claude-mushaf-debut-r86`, from r85 `97a7e20`. Not merged, no APK.
Tilawa (`vendor/tilawa`), its models, the recognition thresholds
(`recitation-core.mjs`), the Quran reference, stored data, texts in five
languages, logo and design are unchanged. Two capture files changed with Erol's
explicit agreement: `recitation-capture.mjs`, `native-recitation.mjs`.

## Causes (real engine on published recitations)

1. The book opened at the tap, the microphone only after the engine had loaded
   (about 2 s here). Words said meanwhile were lost: al-Fatiha then had no
   basmala and was first seen at 1:3, as on the S25 Ultra.
2. r85 credited opening words once per session, not at later passages.
3. The engine names a passage only after several words: 2:255 and 3:2 share
   seven words, so nothing certain exists before the eighth.
4. Yusuf 12:1-2: each verse end exists elsewhere, so the engine held its
   position to the end although the whole stretch exists only there.
5. While the reader moves on, the engine still compares with the old passage and
   reported mistakes in words never reached.

## Rules

- **Early microphone** (Android, model already stored). Opened before the engine
  loads; at most 20 s wait in RAM, in order. « Récitez maintenant » still appears
  only once the microphone is active. If loading blocks the page for more than
  4 s the recorder overflows: it is reopened once and that page then loads the
  engine first. Browsers, and a first use without the model, keep the old order.
- **Second reading** (`recitation-rewind.mjs`, free recitation). At most 30 s in
  RAM (about 1 MB): no file, no upload, no log. When a passage is confirmed and
  earlier words are unproven, the same engine reads those seconds again in
  100 ms slices, only while no live audio waits; it gives up above 50 % live
  load, after 20 s, or when a newer passage needs it. Wiped first thing on stop
  or interruption; an engine still busy is never reused.
- **Proof.** A word is credited after the fact only when its own part of the
  measured fit is good enough (stricter for the first word). Being told where to
  look is not proof. Never credited: a word the engine doubts, the partial first
  word of a span, an identical neighbouring word that did not match cleanly, the
  opening letters of 29 surahs without the engine's own position on them.
- **Held position** is accepted only for a near-perfect stretch which differs
  from every other place in the reference by a safety margin.
- **Probable opening**: gold position only, when a single engine proposal opens a
  verse. Never green, never counted; a tie (2:255 / 3:2) shows nothing.
- **Alerts** about words ahead of a lost voice wait until the recitation gets
  there and are dropped if it went elsewhere. Skips of up to three verses remain.

These are display rules. Limits such as 0.35, 0.45 or 30 s live in
`recitation-live-mushaf.mjs` and do not alter an engine threshold.
@@EVIDENCE@@
