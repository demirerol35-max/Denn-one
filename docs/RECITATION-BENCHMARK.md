# Recitation quality benchmark — V244
This developer-only module evaluates annotated word-error events, not audio itself.
Use the same held-out, consented recitations for each engine; separate Hafs and Warsh, recording conditions, age groups and proficiency. Qualified annotators must agree on error category, word coordinates and timestamp; adjudicate disagreements. Freeze the corpus and time window before comparison. Do not retain names, raw audio or transcripts in Git. Synthetic fixtures are not a measure of recognition accuracy.
For each case, expected contains human-confirmed labels; detected contains user-visible confirmed alerts and uncertain alerts. Supply one record per displayed alert (not raw repeated SDK callbacks). Each event contains surah, ayah, word, errorClass and timeMs relative to the same recording origin. Detected events also have state confirmed or uncertain. Use separate case IDs per recording and engine; compare reports computed on the same recordings. An uncertain alert is counted separately and cannot match a confirmed error.
The evaluator matches exact error class and Quran word coordinates, one-to-one, within the configured -300/+2000 ms window. Report TP/FP/FN, precision, recall, F1, signed p50/p95 detection latency and breakdowns by edition and error class. Null means no denominator/evidence, not perfection. Include correct recitations to expose false alarms. Also report the count of sessions with false alerts and audio duration separately when running a real study. This module does not measure Tajwid, validate Quran text, capture audio, improve the acoustic model or establish superiority over another application.


## V267 — paired study and false-alert exposure
Run locally: `npm run benchmark:recitation -- /path/to/private-study.json`. Keep the annotation file and recordings outside the repository. The optional ignored local directory `private-recitation-study/` is not a security boundary; do not commit sensitive files elsewhere. The report contains aggregate metrics and pseudonymous corpus/engine IDs only. Use separate copies of the same recording for all engines, fixed conditions and the same annotation reference; never omit a difficult recording from only one engine. A failed/incomplete run is not an empty detection list: fix the run or report that the comparison is incomplete.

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
