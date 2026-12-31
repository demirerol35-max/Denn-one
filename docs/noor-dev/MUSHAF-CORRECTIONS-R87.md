# r87 — Corrections after ChatGPT's review of r86

Branch `review/claude-mushaf-corrections-r87`, from r86 `feba65e`. Not merged, no
APK. Tilawa, its models, its thresholds, the Quran reference and the design are
unchanged. This page replaces what `MUSHAF-DEBUT-R86.md` says about the 20 s
early buffer and about reopening the microphone.

## What changed

1. **Start of a recitation** (`EarlyNativeAudio`). r86 kept the latest 20 s and
   dropped the rest in silence. Now up to 30 s wait and all of it reaches the
   engine. Beyond that, or if the recorder overflowed while the engine loaded,
   the session stops with « Le début de ta récitation n'a pas pu être entendu »
   (five languages); the next attempt on that page loads the engine first.
   Stopping while words still wait is reported as interrupted.
2. **Second reading** (`RecitationRewind`). One copy of the audio at most, as
   16-bit samples; a waiting request holds none; a replaced request is answered
   and wiped at once; the engine only receives 100 ms blocks. An engine call has
   4 s to answer, 1.5 s once stopped or replaced. After that nothing more is
   asked of that engine. Worst case held: 1.9 MB at 16 kHz.
   Closing is one step: `end()` once, then `dispose()` once. If either fails or
   hangs, or if the session still says it is active, the reading returns null.
3. **Engine reuse** (`RecitationCapture`). The engine is kept only if every
   second session ended and was disposed without failure, and says it is ended.
4. **Slow start** (`NativeFrameQueue`, Android). Loading blocks the page in one
   piece inside the model runtime (0.8 s of 0.95 s here), so a slow phone could
   not empty the 4 s recorder queue. That queue now holds 30 s (960 KB) while the
   engine loads, then returns to 4 s once the page reads in real time. **Needs a
   new APK**; with an older one the message of point 1 appears instead.
5. **False green words with noise.** A pending word is no longer confirmed when
   the engine restarts just after it with a poor match, when over 60 % of the
   next word does not fit, or when a restart on it leaves enough mismatch to hide
   its absence (102:4:1, 97:2:4, 53:3:1).

## Evidence

Reproduction tests fail on r86 and pass here. One word left out of the first
verses of 114 surahs, 772 trials each, simulated phonemes, real engine logic:

| Trial | false greens r85 | r87 | words recognised r85 | r87 |
|---|---|---|---|---|
| surah opening, no noise | 9 | 0 | .966 | .938 |
| surah opening, 6 % noise, draws 0 / 1 | 13 / 17 | 0 / 0 | .906 | .847 |
| surah opening, 6 % noise, draws 2 / 3, never used for tuning | 11 / 14 | 0 / 0 | .907 | .850 |
| surah opening, 10 % noise | 14 | 1 | .791 | .709 |
| change of surah, no noise, without second reading | 2 | 0 | .850 | .895 |
| change of surah, 6 % noise, without second reading | 3 | 0 | .793 | .804 |
| change of surah, 6 % noise, with second reading | 2 | 0 | .802 | .892 |

r86 with 6 % noise: 1 at a surah opening and 1 after a change (102:4:1), and 2
more on draw 1 found while preparing r87.

288 sessions of published recitations: same totals as r86 except one word (709
against 710 after changes of passage); no green word outside the recitation.
Live events identical with and without the second reading.

Whole app, simulated Android microphone, Yusuf after a basmala:

| CPU slowed | r86 | r87 |
|---|---|---|
| ×3 | overflow, basmala lost, « Séance terminée » | nothing lost, limit back to 4 s |
| ×4 | overflow, basmala and 12:1 lost, « Séance terminée » | nothing lost |
| ×4.5, older APK | – | stops with the new message |

## Candidate for a private signed APK

- Source: this branch, a direct descendant of `review/duas-audio-v86` (r85
  `97a7e20`). Only that branch can sign (`android-ci.yml`, job `tested-apk`),
  after both emulators and without running repository code.
- Steps, only once Erol agrees: check that `review/duas-audio-v86` is still
  `97a7e20`, move it forward to the approved commit without a merge commit, wait
  for the workflow, take the artifact `deen-one-android-tested`, compare
  `validation.json` (commit, `persistent-test`, version code above 1001043) and
  `SHA256SUMS`. It installs over the version in place and keeps its data.
- The repository is public, so its workflow artifacts are too: any signed-in GitHub
  user can download them for 90 days. "Private" describes the signing key, not access.
- `review/android-notifications-r85` is not included.

## Limits

- Already present in r85: `recitation.spec.cjs:249` fails now and then because the test
  clicks before the surah is loaded; the app answers with its usual message.

- No real phone. At ×6 the engine itself cannot follow; the session does not
  finish cleanly and says so.
- With 10 % noise one false green remains (53:2:4, `wa-ma`).
- Being strict costs words when noise is high: they stay plain, not wrong.
- `review/android-notifications-r85` already uses the cache name
  `deen-one-shell-v335-r86`, as r86 does with other content. Whoever joins the
  two must choose a new name (this branch uses `v335-r87`).

The S25 Ultra checklist of `MUSHAF-DEBUT-R86.md` still applies. Add: recite
within a second of the tap right after a cold start, five times.
