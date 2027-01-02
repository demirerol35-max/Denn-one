# Recitation quality benchmark — V244
This developer-only module evaluates annotated word-error events, not audio itself.
Use the same held-out, consented recitations for each engine; separate Hafs and Warsh, recording conditions, age groups and proficiency. Qualified annotators must agree on error category, word coordinates and timestamp; adjudicate disagreements. Freeze the corpus and time window before comparison. Do not retain names, raw audio or transcripts in Git. Synthetic fixtures are not a measure of recognition accuracy.
For each case, expected contains human-confirmed labels; detected contains user-visible confirmed alerts and uncertain alerts. Supply one record per displayed alert (not raw repeated SDK callbacks). Each event contains surah, ayah, word, errorClass and timeMs relative to the same recording origin. Detected events also have state confirmed or uncertain. Use separate case IDs per recording and engine; compare reports computed on the same recordings. An uncertain alert is counted separately and cannot match a confirmed error.
The evaluator matches exact error class and Quran word coordinates, one-to-one, within the configured -300/+2000 ms window. Report TP/FP/FN, precision, recall, F1, signed p50/p95 detection latency and breakdowns by edition and error class. Null means no denominator/evidence, not perfection. Include correct recitations to expose false alarms. Also report the count of sessions with false alerts and audio duration separately when running a real study. This module does not measure Tajwid, validate Quran text, capture audio, improve the acoustic model or establish superiority over another application.


## V267 — paired study and false-alert exposure
Run locally: `npm run benchmark:recitation -- /path/to/private-study.json`. **Since r96 a `rights.json` file is required in the same folder and every recording needs its `speaker`: see `docs/noor-dev/RECITATION-EVALUATION-R95.md`. The same file is required beside `manifest.json` before any replay.** Keep the annotation file and recordings outside the repository. The optional ignored local directory `private-recitation-study/` is not a security boundary; do not commit sensitive files elsewhere. The report contains aggregate metrics and pseudonymous corpus/engine IDs only. Use separate copies of the same recording for all engines, fixed conditions and the same annotation reference; never omit a difficult recording from only one engine. A failed/incomplete run is not an empty detection list: fix the run or report that the comparison is incomplete.

Input structure (synthetic example, not measured audio):
```json
{
  "version": 1,
  "source": "synthetic",
  "corpusId": "fixture-v1",
  "recordings": [
    {"id":"r01","edition":"hafs","condition":"quiet","durationMs":60000,"expected":[]}
  ],
  "engines": [
    {"id":"noor-candidate","results":[{"recordingId":"r01","detected":[]}]}
  ]
}
```
For consented, human-annotated real recordings use source "annotated_audio"; this is a declaration, not proof of acoustic validation. Conditions are quiet, background_noise or other. All events must fit the recording duration. Each engine must include every recording once. Expected/detected formats and one-to-one matching follow V244. In addition to original metrics, report false alerts per hour, percentage of sessions with false alerts, clean-session exposure and false alerts per clean hour, and separate reports by edition and recording condition. Empty denominators remain null. No superiority threshold, statistical confidence or Tajwid certification is inferred. A real study still requires permission, reliable human labels, a frozen holdout, representative voices, recording/playback setup and independent review. This tool evaluates event labels only; it does not run either acoustic engine.

## V268 — rapport bêta distinct du benchmark
The optional in-app report uses final saved flag states and aggregate tracking counts. It contains a self-reported issue and recording condition, but no detailed timing stream or independent annotation. It is not a valid detected-event list for the paired benchmark; do not convert it into one or calculate accuracy from these reports. Use feedback to identify scenarios for a separately consented and annotated real-audio study.

## V270 — opt-in temporary trace
A separate one-session in-memory trace records accepted position/checker changes with audio-relative timestamps (max 500 entries, first 10 minutes). It does not record audio and excludes exams. It is not a complete list of user-visible alerts or human annotations; omitted/untimed counters may be nonzero. Use it for debugging, never as direct benchmark input. Review and manually copy before sharing. Real audio study remains unperformed.

## V293 — private corpus preflight (Claude protocol, design phase)

Developer tool only; the installed application, microphone and model are
unchanged. This is the first step of the measurement programme, not an
acoustic benchmark. Before collecting real voices, have the teacher approve
the exact Hafs passages, the annotation process and consent documents. The
list of Tajwid rules and mobile model assessment are separate research tasks.

The draft corpus format is JSON rather than YAML to avoid a new parser and
dependency. Use a private, access-controlled folder **outside** this repo:

```
/private/noor-corpus-v1/
  manifest.json
  recordings/R0001.wav
  recordings/R0002.wav
  ...
```

Record only consented adults for v1. Keep consent records separately; never
put names, email, voices, identifiable notes, or private manifests in Git.
Pseudonyms (S001, R0001) are not anonymization. Obtain appropriate review
before any real recording or distribution. Do not mix Hafs and Warsh.

Minimal manifest shape (illustrative, not a collected recording; replace
the placeholder SHA with the actual SHA-256 of your WAV):

```json
{
  "version": 1,
  "corpusId": "noor-pilot-v1",
  "source": "synthetic",
  "edition": "hafs",
  "passages": [{"surah": 112, "from": 1, "to": 2}],
  "approvals": {"passages": false, "consent": false, "labels": false, "kappa": null},
  "recordings": [{
    "id": "R0001", "speaker": "S001", "split": "dev",
    "sha256": "<64 lowercase hexadecimal characters>",
    "edition": "hafs", "level": "beginner", "mode": "scripted",
    "recitationMode": "read", "motherLanguage": "fr", "gender": "withheld",
    "device": "s25u", "environment": "quiet", "expectedDurationMs": 90000,
    "distanceCm": 20, "snrDb": null, "adult": true,
    "consentVersion": "C1", "consentConfirmed": true, "labelsReviewed": false,
    "passage": {"surah": 112, "from": 1, "to": 2},
    "expected": [{"surah": 112, "ayah": 1, "word": 2, "errorClass": "omitted_word", "timeMs": 8120}],
    "eventsOther": [{"type": "hesitation", "ayah": 2, "word": 1, "timeMs": 12400}]
  }]
}
```

Set `source` to `annotated_audio` only for real, consented, human-annotated
recordings. `mode`: clean/scripted/spontaneous; `split`: dev/test;
`level`: beginner/intermediate/hafiz; `recitationMode`: read/memory.
`device`: s25u/android_entry/iphone/other; `environment`:
quiet/home/outdoor/vehicle/synthetic_noise. Synthetic noisy copies are
reported separately and block freeze of the primary corpus until a separate
variant study with provenance is defined. Languages ar/tr/fr/de/en/other/
withheld, gender female/male/other/withheld. Metadata is collected only for
approved study purposes; avoid direct identifiers. All error timestamps
refer to audio time, not wall time. Non-error events can be hesitation,
repetition, restart, self_correction. The expected error classes are the
existing four classes. Clean files must have no error labels.

Run in an authorized private environment:

```sh
npm run validate:recitation-corpus -- /private/noor-corpus-v1
npm run validate:recitation-corpus -- --freeze /private/noor-corpus-v1
```

The preflight verifies SHA-256 of each strictly bounded RIFF WAV (PCM16
mono 16 kHz), duplicate audio/recording IDs, speaker-disjoint splits,
consistent demographic tags, adult consent declarations, approved passage
membership, coordinates, unique labels and timestamps. Word coordinates
are bounded but **full ref-v2 parity remains a separate required check**.
The quality report marks clipped samples >0.5%, RMS below -45 dBFS,
or measured duration differing by >20% from the intended duration. SNR
is provided by the operator, not inferred by this validator. Rejected
recordings remain in the totals and block freeze; they aren't silently
omitted to improve performance. Max ten minutes per file, 1,000 per study.
The command neither writes files nor publishes recordings.

The freeze flag exits nonzero unless: human approvals are declared,
kappa >= 0.8 is declared, all labels marked reviewed, at least 30 adults
and ten per level, dev/test by speaker at approximately 30/70 (25–35%
dev accepted), clean exposure and all four error classes in both splits,
six clean and six scripted and a spontaneous recording per participant,
and WAV quality checks pass. The 40-person/6 h clean/6 h scripted/240
scripted errors per class targets are reported, not substituted for the
actual corpus. This checks declarations, not the truth of consent,
teacher agreement, licensing or passage approval. Do not freeze before
independent review. Save only a reviewed aggregate commitment digest
(whole manifest bytes, which include all audio hashes), never the private
manifest or individual recording labels. A changed manifest or changed WAV
invalidates a previous commitment. Sign/record the commitment independently
before exposing the frozen test set to the engine team.

Next: implement the isolated file-to-microphone replay adapter using the
same capture contract (avoid any production debug microphone hook), test
it with synthetic audio, then run C0 on real consented recordings when
the teacher and collection are ready. No real voices or models were run
by the preflight tests, and no accuracy or superiority claim is supported.

## V294 — isolated file-as-input transport

The developer adapter is not loaded by the application; it lives in
`scripts/recitation-replay.mjs`. It accepts a frozen-format PCM16 mono 16 kHz
WAV as bytes, a fresh `RecitationCapture` with a loaded engine and a prepared,
subscribed session. It creates a private Web Audio `MediaStreamDestination`
and passes that stream through the existing `capture.listen()` contract, not
through a replacement of the production microphone UI or SDK. It starts
playback only after listen succeeds, does not connect to speakers, waits for
source end, uses a fixed 250 ms trailing interval by default and drains and
closes the capture. Interruption, timeouts and incomplete drains reject the
replay, rather than counting a failed run as a clean session. No real
microphone permission, audio persistence, server transfer or model is added.

The transport result includes input duration, rate, actual AudioContext
rate, scheduled context start and trailing interval. Web Audio may resample;
this is a timed transport path, not bit-identical model input. The scheduled
context start is **not** a model-event timestamp. A future benchmark runner
must calibrate the offset from session-relative events to recording-relative
time, validate the fixed timing policy across platforms, use the same
checker/decision events as the production UI and pair the results with the
frozen corpus. Do not use the transport result itself as a detection list.

`tests/recitation-replay.test.mjs` exercises the format, ownership, cancellation,
timeout and drain contract with a fake SDK. A Chromium regression sends a
synthetic tone through an actual Web Audio MediaStream and verifies received
signal, no microphone request and cleanup. It does not initialize Tilawa,
measure word recognition or validate mobile browsers. Never load private
recordings into a published developer page or serve a private corpus via the
repository's static server. Continue with event-clock alignment, reference
parity, a local-only operator runner and teacher-approved real audio.

## V295 — callback delivery timing and accepted checker transitions

The developer-only `scripts/recitation-measured-replay.mjs` starts the
engine's memorization session using the supplied passage and a fresh
production `RecitationAttempt`. The latter applies the same checker
validation as the application (coordinates, error classes, ID reuse,
withdrawal precedence and stale timestamps). Only transitions to a visible
confirmed flag are benchmark detections; packets repeating a continuously
visible flag are deduplicated and a later reconfirmation after resolution or
uncertainty is a new alert. Accepted withdrawals are counted separately;
raw tentative/unseen flags are not presented as user-visible errors.

Use a new loaded `RecitationCapture` per recording, no existing session,
then call `runMeasuredReplay({capture, passage: {surah, counts, from, to},
bytes})` in a private environment from a user gesture. The subscriber stays
attached through the same bounded drain used by the app. A failed clock,
transport or drain throws rather than returning an empty detection list.
No code is imported by the production UI or service worker. This harness
models the decision callback in memory mode, not the DOM painting latency,
actual speech recognition or proven reference parity.

The `timeMs` of each detection is **host monotonic time since the scheduled
Web Audio playback origin**, sampled as the accepted checker callback is
received. The engine's raw audio-relative times are kept separately in
`sdkAudioMs` (null if absent) for diagnosis, never substituted to make a
late result look early. The probe records elapsed host and audio-context
clocks at source end. A fixed provisional 250 ms mismatch limit checks
both against WAV duration and against each other; greater drift invalidates
the entire run. This does not independently calibrate the actual sample
onset, worklet buffering, model timestamp origin or screen render time.
Those still require empirical calibration per device/engine. No acoustic
accuracy or cross-device comparability is claimed.

For paired evaluation, set `postAudioMs: 4500` on the study (fixed for all
engines/recordings, defaults to 0 for earlier studies). Only displayed
confirmation delivery is permitted after the WAV's end; reference labels
must remain inside the actual WAV. The 250 ms replay tail and drain may
produce legitimate callbacks after EOF. The evaluator preserves these
callback times, including missed/out-of-window detections, and **never adds
tail/drain time to the recorded audio exposure**. Fractional milliseconds
of WAV duration are retained. The matching window remains independently
configured (default -300/+2000 ms). Report decisions that arrived too late
as such, not as successful matches. If the measured adapter rejects a run,
retain that failure as incomplete and do not silently omit the recording.

Tests use artificial events and synthetic WAV samples. The browser test
uses a synthetic tone with a fake checker to validate delivery-clock and
closing behavior. It does not initialize Tilawa or validate Tajwid. Keep
measurement details and labels private; Git receives only test fixtures
and source code. Before running a real study, build a protected local
operator runner, verify the full Hafs word-reference parity, calibrate
sample timing/SDK timestamps, collect and freeze independently reviewed
consented recordings, and then compare engines under the same conditions.


## V296 — private committed replay plan and completeness gate

The Node-side `prepareRecitationReplayStudy(directory, {split, manifestSha256})`
in `scripts/recitation-corpus.mjs` now connects the private corpus preflight to
the paired evaluator. Obtain the manifest commitment from the preflight, record
it independently, and select exactly one of `dev` or `test`. Never mix
development and held-out speakers in a score. A different manifest, rejected
WAV quality, empty split, or real-audio corpus that has not passed the declared
freeze checks blocks preparation. Synthetic fixtures remain explicitly synthetic.

In a private, local Node operator process:

```js
import {prepareRecitationReplayStudy} from './scripts/recitation-corpus.mjs';
const study = await prepareRecitationReplayStudy('/private/noor-corpus-v1', {
  split: 'test',
  manifestSha256: approvedManifestDigest
});
// The plan excludes annotations, speaker IDs and demographic/consent fields.
const input = study.plan.inputs[0];
const wav = await study.readAudio(input.recordingId);
```

The plan's per-recording metadata includes only a pseudonymous recording ID,
committed WAV SHA-256, actual duration and passage coordinates. The operator
must keep it private as well. Each explicit audio read checks the committed
hash again; no private paths, raw audio, or references are included in a
report. The plan is private, not a file to publish or an HTTP endpoint.
The Node wrapper does not load a model or bridge WAV contents into a browser.
Use the isolated V295 adapter in a separately protected local environment
with verified reference counts, from a user gesture. The engine receives
no expected labels. Do not copy private audio into the app's public folders.

Collect one result for every input per candidate. For each successful replay
use its V295 `measurement.detected` array (not the raw SDK events); if any
stage fails, record a failed outcome with no `detected` property:

```js
const entries = [{
  id: 'candidate-a', split: study.plan.split,
  manifestSha256: study.plan.manifestSha256,
  results: [
    {recordingId: input.recordingId, audioSha256: input.audioSha256,
      status: 'complete', detected: measurement.detected}
    // include all other selected inputs exactly once
  ]
}];
const result = study.evaluate(entries);
```

An explicit `failed` result or a missing recording prevents **all** scores
from being computed until the comparison is complete. Aggregate completion
counts still distinguish completed, failed and missing runs per engine.
Duplicate, unknown, wrong-split or wrong-hash entries and invalid confirmed
alerts are rejected even in an incomplete run. Delivery retains the fixed
4500 ms post-audio allowance; audio exposure is still the measured WAV
duration. The resulting aggregate report does not disclose recording IDs
or expected labels. Condition is quiet, synthetic background noise, or
other; outdoor/vehicle/home are not automatically assumed noisy.

The operator's declared result/hash is not proof of actual model execution;
reference parity, human approvals and acoustic accuracy remain explicitly
unverified. Do not use a result from a different WAV or convert a capture
failure into an empty successful list. The preflight still checks only
bounded word coordinates, not full reference parity. Next: independently
verify the exact pinned ref-v2 and practice edition, and implement a
protected local user-gesture runner and clock calibration. Tests here use
synthetic WAVs and fake event results; no real collection has begun.


## V297 — exact reference pin and verse-coordinate audit

The pinned Tilawa runtime generates its word indices from `asset.ayahs`,
using each row's `s`, `a` and `w` array. The reference is **not** the older
`tilawa-assets/zipformer_quran.json` or `tilawa-assets/quran.json` file.
`scripts/recitation-reference-audit.mjs` verifies the exact byte length and
SHA-256 of `reference/ref-v2.json` against the application's
`MODEL_RESOURCES` before accepting it. It then checks all 114 surahs and
6,236 verses in canonical order and compares the word count of every verse
to the production `practiceVerse()` splitter for the app's `ar.alafasy`
edition. The known pinned reference has 77,433 word positions. Equal total
counts alone are insufficient; any per-verse count or text reconstruction
mismatch prevents a trusted coordinate audit.

Obtain the exact pinned reference and a locally preserved, source-reviewed
snapshot of the Hafs practice edition. This utility intentionally does not
download any files: use either a full successful `/quran/ar.alafasy` API
response or a JSON array containing all 114 successful
`/surah/N/ar.alafasy` responses in order, as used in production. Preserve
the original Arabic text; never edit a verse to make this audit pass.

```sh
npm run audit:recitation-reference -- /local/ref-v2.json /local/ar.alafasy.json
```

The report exposes aggregate counts, bounded mismatch examples (coordinates
and counts only), a conservative lexical diagnostic across aligned words,
and both SHA-256 commitments. A nonzero exit indicates invalid data or
failed coordinate parity. The lexical diagnostic ignores marks and
formatting but not spelling differences. It cannot certify authenticity,
reading tradition, orthographic equivalence, phonetic correctness or
Tajwid; a matching count does not prove that the correct words appear.
The declared edition identifier and locally committed snapshot also do not
prove the source. Independent source and qualified-teacher review remain
required.

A real replay study now additionally requires the trusted **in-memory**
audit created by the exact production pin. A JSON report, forged boolean,
older model reference or synthetic fixture cannot unlock it. In the private
local operator process:

```js
import {readFile} from 'node:fs/promises';
import {verifyPinnedReferenceCoordinates} from './scripts/recitation-reference-audit.mjs';
import {prepareRecitationReplayStudy} from './scripts/recitation-corpus.mjs';
const coordinateAudit = verifyPinnedReferenceCoordinates(
  await readFile('/local/ref-v2.json'),
  await readFile('/local/ar.alafasy.json')
);
const study = await prepareRecitationReplayStudy('/private/noor-corpus-v1', {
  split: 'test',
  manifestSha256: approvedManifestDigest,
  coordinateAudit
});
// For each engine result envelope, include the identical
// referenceCommitment: study.plan.referenceCommitment.
```

When the structural audit passes, the plan provides full pinned surah
word-count arrays in each `input.passage.counts` for direct use by the V295
adapter. All reference and auxiliary annotations in the corpus are bounded
to those actual per-verse counts, and all confirmed engine alerts must obey
the same bounds. The digests of the reference and practice edition accompany
each engine's result envelope. Synthetic structural tests may still work
without an audit but are explicitly unverified. No private WAV or label data
is written or transmitted by this gate.

The reported `wordCoordinateParityVerified` is strictly a count/order/
reconstruction assertion for the supplied snapshot and exact pin. The
broader `referenceParityVerified`, textual authenticity, human approvals
and acoustic accuracy are not certified by this tool. V297 tests exercise
the production splitter on generated structural fixtures across all
6,236 verse slots and reject tampered or incomplete data; they do not
include the actual pinned reference or a downloaded live edition. Before
any genuine study, run the audit against approved exact files, review
the lexical differences, then implement the protected local user-gesture
runner and perform device timing calibration. No real voices or models
were evaluated by these tests.


## V298 — protected local single-candidate operator

The local CLI now connects the V297 audited plan to the V295 measured
replay adapter for the **pinned Tilawa lite model**, using Chromium with the
production WASM provider and one thread. It does not publish an application
page or change any production application script. It does not implement a
second speech engine, mobile-device calibration or a live test corpus.

On an authorized, trusted **offline local development machine**, prepare
the dependency/browser installation beforehand (the repository's existing
Playwright version and Chromium), the independently committed and
teacher-reviewed private corpus, the exact reference and model assets,
and the reviewed Hafs edition snapshot. Run from the repository root:

```sh
npm run benchmark:recitation:local -- /private/corpus /local/ref-v2.json /local/ar.alafasy.json /local/model.onnx <manifest-sha256> dev
```

Use the independently frozen manifest digest, and replace `dev` with
`test` only for the held-out study after development/calibration. Do not
put any private audio or annotations in Git, a developer site, a public
static server or browser artifacts. Do not enable protocol debug logs,
tracing, recording, HAR or screenshots. The CLI rejects common debug
environment variables and logs only an aggregate report or a generic failure.

There is **no listening HTTP server**: the nonpersistent browser context
blocks service workers and Playwright intercepts requests to a reserved
synthetic HTTPS origin. It fulfils only exact GET requests for the fixed
developer page modules and pinned model/runtime bytes. Unknown paths,
origins, methods, query strings and WebSockets are blocked. A restrictive
page policy additionally prohibits real microphone, camera and geolocation
access. All model/reference/runtime sizes and SHA-256 digests are checked
before the browser receives them. A short in-memory SDK cache contains
public assets only. Never rely on request routing as a security boundary
against browser or dependency vulnerabilities; disconnect the authorized
test machine from networks as a defence-in-depth step.

Each recording uses a fresh page/capture/model instance. Node checks the
frozen WAV hash again, sends the bytes directly over the local automation
connection in bounded chunks (not over an HTTP resource), and the page
checks SHA-256 before enabling replay. Playwright sends a trusted click
that starts Web Audio and the measured memorization adapter. Only confirmed
accepted alert coordinates and delivery times return to the local evaluator.
The page and Node clear their WAV buffers best-effort; neither claims secure
memory erasure, since browser/automation copies may exist. The page closes
after each recording. The runner does not print individual alerts, labels,
recording IDs or audio. Do not use shared or remote browser sessions.

Execution is sequential with no automatic retries or selective omission.
A failed setup, invalid measurement, timeout, invalid alert or cancellation
is not an empty successful session. Attempted failures are kept; unvisited
recordings are missing. The existing completeness gate excludes all scores
for incomplete runs; the CLI then exits nonzero. Even for a complete run,
sample onset, model clock, microphone-path comparability and acoustic
accuracy remain unverified. A report from this single candidate is not a
league table or a comparison with another app. Full paired comparisons
still need another candidate adapter and the same frozen inputs/policy.

Tests cover routing/asset boundaries, failure accounting, cancellation,
bounded delivery and metadata stripping. A Chromium regression uses a
synthetic tone and fake checker under the isolated operator page; it
checks that the real Web Audio transport produces accepted callbacks and
that tampered data and unknown network/file requests fail. Neither these
fixtures nor the local Node tests run a true acoustic model. The real
asset bundle and consented recordings were unavailable during this
implementation, so the complete real-model CLI remains to be validated
in a protected environment before study use.


## V299 — synthetic stream-clock preflight

The isolated operator now has a standalone synthetic timing probe. It does
not accept any user recording or load any speech engine. It generates an exact
one-second 16 kHz PCM16 mono WAV with three 440 Hz, 80 ms bursts starting at
160, 480 and 800 ms. The existing replay transport delivers it into a
MediaStreamDestination and a MediaStreamSource in the same AudioContext.
A developer-only AudioWorklet detects threshold crossings after a 30 ms
silence hold, and posts **only** the first render frame of each pulse and
the context sample rate. Its output is muted. No microphone, waveform
retention, external server or new production hook is involved.

Run on the same authorized offline machine and Chromium installation
as the local operator. No corpus/reference/model is required for this step:

```sh
npm run calibrate:recitation:transport
```

The V298 real-study CLI also runs this preflight automatically **before
preparing the private corpus or sending any private WAV to its browser**.
Each attempt uses a new page and AudioContext and a trusted button click.
Three out of three must pass; a missing, invalid, timed-out or extra marker
never counts as success. A cancellation or failure prints an incomplete
preflight report and exits nonzero before starting the study.

For each synthetic burst, compare the detected audio-context render frame
with its expected offset from the scheduling origin. Separately sample the
host monotonic clock when the worklet message arrives. The difference
between host arrival elapsed time and context-relative render time includes
clock-origin mismatch and callback delivery; it is **not** an independent
measurement of hardware capture latency. Also check the end-of-source
host/context duration against the exact 1,000 ms WAV. The provisional,
fixed transport acceptance limits are:

- Absolute onset render offset at most 160 ms; spread of three offsets
  at most 80 ms in a trial.
- Host elapsed minus render time between -80 and +250 ms.
- Host duration, context duration and their mutual difference within
  the existing 250 ms replay tolerance.
- Exact marker count, strictly increasing frames, nondecreasing host
  arrivals and the declared context sample rate.

These deliberately conservative thresholds are engineering checks, not
calibrated clinical/acoustic limits or a comparison with another app. The
aggregate preflight retains successful, failed and missing trial counts,
worst observed drift/spread/delivery ranges across successful trials, and
whether all trials passed. No absolute host timestamps, raw frames or
audio are included in the aggregate. Do not retry selectively or adjust
the reported detection times using the offsets. The actual engine's
resampler, phonetic model timestamp origin, microphone path, UI painting
and per-recording processing are still uncalibrated; all corresponding
verification flags remain false. The preflight does not certify acoustic
accuracy even when green.

The regression uses a genuine browser AudioWorklet with only a synthetic
tone; Node tests cover the deterministic WAV, clock tolerance, missing
or malformed pulses, jitter, delayed callbacks and interrupted aggregate
runs. The local execution environment lacks an executable Chromium, so
the new live-browser scenario is for CI to verify. No actual model or
consented human recordings were evaluated. Next: use the measurement
on real Android/iOS device test setups, collect qualified/consented audio,
and measure actual delivered errors, not just synthetic transport.


## V300 — controlled checker-policy comparison

The production app still uses the pinned Tilawa lite model with the
SDK's existing default memorization policy. The three candidates below
are **developer-only hypotheses**, not improved recognition models or
new production settings:

| Candidate | Confirmation delay | Minimum confidence | Count self-corrections |
| --- | ---: | ---: | --- |
| `baseline` | 2,500 ms | 0.60 | false |
| `faster` | 1,250 ms | 0.60 | false |
| `conservative` | 2,500 ms | 0.75 | false |

The baseline calls the SDK's original one-argument `startMemorization`
overload (no policy supplied). Each alternative changes exactly one
existing SDK policy control via its supported second argument; all other
defaults remain unchanged. The delay is a checker setting, **not** a
measured end-to-end response time or a guarantee of how every error class
is confirmed. Increasing minimum confidence may reduce false alerts,
increase missed errors or delay confirmation. Earlier confirmation may
increase false alerts or reduce tolerance for self-correction. Only real
measurements can determine the trade-off.

After the V297 exact reference audit and V299 transport preflight, use
the same authorized private offline operator environment and frozen
manifest:

```sh
npm run benchmark:recitation:local -- /private/corpus /local/ref-v2.json /local/ar.alafasy.json /local/model.onnx <manifest-sha256> dev --compare
```

The optional comparison flag is accepted **only** on the development
split. Do not select or tune a policy on the held-out speakers. The
existing command without this flag still runs only the unchanged baseline
on either split. A future confirmatory study should freeze the chosen
policy, acceptance criteria and analysis before using the held-out set.

For every development recording, the local runner rechecks and rereads
the same committed WAV independently for all three candidates. The fixed
execution order rotates by recording (ABC, BCA, CAB) to distribute ordinal
positions; there is never a random retry or selective omission. Each
candidate run uses a fresh page, verified assets, the same model/reference,
passage, WASM provider, capture/drain and actual host-time measurement.
Only the explicitly selected profile reaches the page/SDK; the returned
profile ID and duration must match the requested run. These are three
checker policies on one model, not three separate acoustic architectures.

Every candidate must complete every recording for the existing paired
evaluator to compute any scores. Failed candidates remain failed,
cancellation leaves explicit missing counts, and incomplete comparisons
have no benchmark scores. A complete report uses the common matching
window and includes the three per-candidate precision, recall, F1,
false-alert exposure and delivery latency metrics, plus the fixed profile
definitions, model digest, manifest/edition/reference commitments and
rotation policy. No automated winner or production-policy change is
authorized by this report. Keep all private results local; no recordings,
individual labels or participant IDs enter the aggregate report.

Node tests cover one-variable policy changes, the exact production
overload, candidate identity, balanced order, lack of retries, bounds,
cancellation, held-out restrictions and completeness. The browser test
forwards all three policies to a synthetic checker fixture and verifies
distinct fixture callbacks. This is a wiring test, not a real recognition
comparison. The real model/corpus were not available during this
implementation, so no precision, speed or superiority claim is made.
