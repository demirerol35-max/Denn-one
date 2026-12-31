# r86 — First words and changes of passage

Corrected by [r87](MUSHAF-CORRECTIONS-R87.md): early buffer, slow start, second reading.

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
  On arrival nothing is credited while the words heard also exist word for word
  elsewhere. One retry of the second reading, 0.7 s later, then no more.
- **Held position** is accepted only for a near-perfect stretch which differs
  from every other place in the reference by a safety margin.
- **Probable opening**: gold position only, when a single engine proposal opens a
  verse. Never green, never counted; a tie (2:255 / 3:2) shows nothing.
- **Alerts** about words ahead of a lost voice wait until the recitation gets
  there and are dropped if it went elsewhere. Skips of up to three verses remain.

These are display rules. Limits such as 0.35, 0.45 or 30 s live in
`recitation-live-mushaf.mjs` and do not alter an engine threshold.

## Evidence (r85 → r86)

Real engine, 288 sessions, six published reciters (everyayah.com, fetched for
local tests only; no recording is in this repository). Chromium on a server.

| Words shown as recognised, verses read in full | total | r85 | r86 |
|---|---|---|---|
| changes of passage | 771 | 635 | 710 |
| other reciters, never used for tuning | 1416 | 1225 | 1370 |
| surah openings, with Yusuf | 330 | 218 | 252 |
| al-Fatiha: noise, low level, cut start | 333 | 317 | 330 |
| Ayat al-Kursi | 222 | 222 | 222 |
| basmala then Ayat al-Kursi | 162 | 150 | 148 |
| passage recited twice | 189 | 180 | 185 |

Totals include the basmala said before a surah other than al-Fatiha. It is a
page heading, not verse 1:1, and stays uncoloured on purpose.

- Green words in a verse never recited: 3 → 0.
- One word left out, simulated phonemes, 114 surahs: 772 trials at a surah
  opening, 9 → 0 false greens; 772 trials after a change of surah, second
  reading included, 2 → 0, with 86 % → 96 % of recited words recognised. With
  6 % phoneme noise, before the last rule: 13 → 1.
- Final reports with an alert: 36 → 11 of 288, six of which are real
  skips. In simulation, real skips of one verse still
  reported: 105 of 111 (r85: 106); one missing word: 97 of 111 in both.
- Probable opening: right 351 times out of 356.
- Live events are identical with and without a second reading. Live delay in
  real time, median / p95 / max: 0 / 54 / 313 ms alone, 0 / 59 / 303 ms with it;
  CPU ×2: 1 / 126 / 808 and 1 / 135 / 788 ms. A 14 s reading took 2.5 s and 5.4 s.
- Comparing a stretch with the whole text: 25 ms at worst.
- Whole app, simulated Android microphone fed in real time, reciter starting
  1.5 s after the tap: microphone after 2 to 4 s in r85, 0.3 s in r86.

The 0.35 / 0.45 margins were chosen on the first three reciters and on simulated
omissions; the last three reciters were added afterwards.

## Limits

- No real phone, voice or room. S25 Ultra speed is unknown.
- Green still needs 5 to 16 s of recitation, as before: words are credited
  afterwards. Ayat al-Kursi has no gold position before its first certain word.
- Some short words stay plain (often `ar-rahim` closing a basmala, `ilaha` in
  2:255), and so do the last word before a change and the last of a session.
- If loading blocks the page for more than 4 s, the first words of that session
  are lost although the microphone was announced. Seen here only on a loaded or
  slowed machine (usual block: 2 s); to be checked on the phone.
- Browsers open the microphone after the engine, as in r85.
- A false `skipped_passage` alert may appear for 3 to 4 s, then disappears.
- Skipping 46:3 is no longer reported in simulation (r85 did).

## S25 Ultra checklist

1. First session after opening the app: al-Fatiha at once, five times. Is the
   basmala coloured? Note `initialAcquisitionMs` (report, technical details).
2. Al-Fatiha, then Ayat al-Kursi, then 112, 113, 114 without stopping.
3. Yusuf 12:1-4.
4. Al-Fatiha without the basmala, then with one word left out: both stay plain.
5. Stop during a change of surah, lock the screen, take a call: the session ends
   and the microphone indicator goes off.
6. Aeroplane mode, then the same al-Fatiha.
7. Fifteen minutes of reading: heat, delay, any « cannot keep up » message.

