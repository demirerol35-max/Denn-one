# r88 — Plain basmala on Erol's S25 Ultra

Branch `review/claude-basmala-r88`, from `32c4b0b` (signed APK 1001054, run 1054).
Not merged, not signed, no APK. Tilawa, models, thresholds, proof rules
(`recitation-live-mushaf.mjs`), reference, storage and design are unchanged.

## Report from the phone (1 January)

Al-Fatiha recited with its basmala: 1:1 plain, 1:2 green afterwards (dotted),
1:3 to the end green. Three sessions, with and without battery saver, one of them
in aeroplane mode. Battery saver alone is therefore not the cause.

## Two causes reproduced with the real engine

1. **Start.** The microphone opened only after the book was ready (reference of
   8.5 MB) and drawn. Words said before were never recorded. Removing the first
   0.8 to 2.5 s of a recording gives the same picture as the phone: basmala plain
   or nearly, 1:2 credited afterwards, 1:3 direct.
2. **After another passage.** `RecitationRewind` gave up at once if live
   inference took more than half of real time at that very moment. On a CPU slowed
   twice it gave up in 64 ms, and the basmala stayed plain.

Which one applies to each photo is not proven: nothing on the phone measured it.

## What changed

- `vision.html`: on Android with the model stored, the microphone is requested on
  the tap, before the book. « Récitez maintenant » still waits for both. Same
  permission, same owner, same 30 s limit in RAM.
- `recitation-rewind.mjs`: waits for a quieter moment (50 ms steps) and opens the
  second session only then. Gives up after 45 s (20 s before), on stop, or when a
  newer passage needs it. Live audio keeps priority.
- Report, « Diagnostic du suivi », five languages: microphone opening time,
  first audible sound, second readings completed or not. Durations and counts
  only, shown on the phone, never stored or sent.
- Cache `deen-one-shell-v335-r88`.

## Evidence

Whole app, simulated Android microphone, Alafasy, voice 0.3 s after the tap, one
run each. Green words of the basmala, out of 4:

| CPU slowed | fresh start r87 | r88 | after Ayat al-Kursi r87 | r88 |
|---|---|---|---|---|
| ×1 | 4 | 4 | 4 | 4 |
| ×2 | 1 | 4 | 0 | 4 |
| ×3 | 1 | 4 | 0 | 1 |
| ×4 | 0 | 4 | 0 | 0 |

Microphone after the tap: 0.4 to 1.5 s in r87, 0 to 0.1 s in r88 (simulated
bridge, without the recorder's own delay).

One verse left out on purpose (1:1, 1:2 or 1:3), six reciters, 18 runs: no green
word in the missing verse. Proof rules are untouched.

## After ChatGPT's review: early microphone and audio memory

- **Refusal while the book loads**: it used to wait for the book (defect of
  `505aeab`). The attempt now ends as soon as the refusal arrives, once, with its
  own message. Both new refusal tests fail on `505aeab`.
- **Cancel, background, page closed while the book loads**: already correct, now
  tested. The release order leaves in the same task as the event, whether Android
  has answered or not; a late answer revives nothing. By reading only: the Android
  side also releases the recorder by itself in `onPause`, `onDestroy` and when the
  page process is lost (`NativeRecitationBridge.cancel`).
- **45 s limit**: exact for waiting and for starting a new slice. A call already
  under way may still take up to 4 s, then closing the session up to 3 s: about
  52 s at worst.
- **Wiping**: the 30 s memory and the copy used by a reading are zeroed (end,
  limit, replacement, stop). The 100 ms blocks handed to the engine are now zeroed
  too, once used; the engine copies its input. Not covered: the engine's own
  working copies, and live frames already consumed. They are released to the
  browser's memory manager, not overwritten. Nothing is written to disk or sent.

## Limits

- No real phone. The recorder's own opening time is not reduced, so the advice
  stays: wait for « Récitez maintenant ».
- At ×3 after a change, a newer passage replaced the second reading, and 1:2 and
  1:3 stayed plain in that run. At ×4 the phone never becomes quiet enough.
- Losing even 0.3 s of the basmala can leave most of it plain: it is not proven.
- A second reading still pending when listening stops is dropped.

## On the phone

**Passed on 2 January 2027**, ten scenarios out of ten, as reported by Erol:
[VALIDATION-S25-R88.md](VALIDATION-S25-R88.md). Planned list, for the record:

Al-Fatiha five times reciting at once, five times after « Récitez maintenant »,
then Ayat al-Kursi followed by al-Fatiha. Open « Diagnostic du suivi » each time.
