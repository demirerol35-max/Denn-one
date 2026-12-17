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
