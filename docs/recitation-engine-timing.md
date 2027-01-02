# Engine startup: paired measurements (developer review only)

C2 base: [4027e85](https://github.com/demirerol35-max/Denn-one/commit/4027e8578ae8914a808ffdc8f13bb10ce5b32646). This measurement branch changes no application code, model, UI, public version, cache, threshold or signing configuration.

## Synthetic engine startup

Run on a trusted local machine with the complete pinned checkout and Node:

```sh
node scripts/run-recitation-engine-timing.mjs
```

The runner validates the vendor inventory, uses only its local pinned files (no HTTP fetch), and models CacheStorage in memory. It runs the actual pinned Tilawa WASM models, one new instance and then one new session on that same retained instance, repeated three times. Each session processes the same one-second synthetic, non-speech samples **after** the timed startup. It checks engine identity, distinct session ownership and that session creation fails after disposal. Failed, incomplete or invalidly timed runs produce no successful report. There is no microphone, audio recording, user data or persistent cache.

The two measures are elapsed time from before `RecitationCapture.load()` to:

- **model load:** successful return of `load()`;
- **session ready:** return of `startFreeRecitation()` with the new session, before any audio input.

Report all three pairs, median and range, and median of paired differences (fresh minus retained). Negative savings are allowed. There is no timing pass/fail threshold. **Fresh instance is not cold network download:** module, runtime and asset caches may be warm. Node file/cache adaptation and desktop CI are not Android/iOS WebView. A time rounded to 0 ms means below reporting resolution, not literally instantaneous.

A browser test in `tests/tilawa-runtime-offline.spec.cjs` repeats the same probe with the real local SDK, ordinary and candidate CSP. It writes only a finite aggregate JSON report prefixed `NOOR_ENGINE_TIMING` into the test log. Run with `npx playwright test --config playwright.quran.config.cjs --grep "measure three fresh"`. The existing independent synthetic event-equality test remains enabled.

## Phone protocol (S25 Ultra, then entry-level Android and iPhone)

Do **not** use the Node or browser figures to claim device latency or recognition accuracy. On a user-authorized private test build that includes C2:

1. Record the test APK/build and device/OS class manually; prepare the pinned resources once, verify storage, and grant the mic permission separately. Keep the same quiet setting, microphone, volume/distance, no Bluetooth, and power state. Do not clear the app's data or uninstall it.
2. Use the same guided passage, for example Al-Ikhlas (112), first verse, in memorization mode. The free whole-Quran and exams paths are not eligible for the existing one-attempt diagnostic.
3. For each of three pairs: stop and restart the app (fresh engine, prepared assets). Navigate to the practice screen, open **Diagnostic détaillé d’une séance**, select **Activer pour une seule séance**, start and recite the same passage. Stop normally. Use **Préparer le rapport** and inspect the timing fields locally. Without changing section, hiding the page, preparing/checking cached resources, or waiting two minutes, enable the diagnostic again and repeat the same passage (retained engine candidate).
4. Note `transport.modelReadyMs` and `transport.inputReadyMs` for each attempt, if present and ordered. The diagnostic uses a rounded monotonic clock and includes host setup, not just model creation. For first-target-word follow-up, distinguish the first accepted locked **endpoint** from the first accepted endpoint at the expected verse/word. If its `hostElapsedMs` is present and at or after `inputReadyMs`, record their difference as **host time from input-ready to accepted endpoint**. This includes the human's delay starting to speak, delivery and buffering; it is not acoustic processing latency. A first locked endpoint on a later word does NOT prove that the first word was missed: the current V335 trace does not include initial span coverage, and the tracker can credit several earlier words together. Record interruption, missing timestamp, non-target endpoint or incomplete trace explicitly; do not turn it into zero or discard the failure silently.
5. Record whether the second attempt was eligible for retention. The diagnostic does not establish engine identity; the separate synthetic test verifies that identity. Compare complete fresh/retained pairs; report failures and missing times alongside the observed values. Do not send full traces or raw audio to CI or put them in Git. Sharing a report is voluntary; copy only the needed numerical durations and condition notes after review. Clear diagnostic afterwards.
6. Repeat in airplane mode after preparation and on lower-end hardware. Test changing section, stopping immediately, permission refusal and returning from background; verify the microphone stops and no stale session is reused. Report results separately by platform and conditions. Use teacher-annotated held-out audio only in a separate approved accuracy study.

## Private paired trace summary

On a trusted local workstation, use the existing optional diagnostics only. Never copy a manifest with raw reports to this repository. A blank local manifest for the three planned pairs looks like this (all attempts are missing evidence, not successful tests):

```json
{
  "version": 1,
  "source": "operator_declared_device_trace",
  "voicePermission": "own_voice",
  "expected": {"build": "V335", "surah": 112, "from": 1, "to": 1, "mode": "memorization"},
  "pairs": [
    {"fresh": {"eligible": false, "outcome": "missing_trace"}, "retainedCandidate": {"eligible": false, "outcome": "missing_trace"}},
    {"fresh": {"eligible": false, "outcome": "missing_trace"}, "retainedCandidate": {"eligible": false, "outcome": "missing_trace"}},
    {"fresh": {"eligible": false, "outcome": "missing_trace"}, "retainedCandidate": {"eligible": false, "outcome": "missing_trace"}}
  ]
}
```

For each completed attempt, set `outcome` to `trace` and attach the locally reviewed V2 diagnostic JSON object as the `trace` field. Set `eligible` true only if the corresponding declared fresh-start or retention conditions were observed. On an unsuccessful attempt, use `interrupted`, `permission_denied`, `model_unavailable` or `missing_trace` with no trace field. Do not retry until you get a favorable number while omitting prior failures.

```sh
node scripts/run-recitation-device-timing.mjs /private/local/timing-study.json
```

Since r96 the manifest also needs `"voicePermission"`: `"own_voice"` or `"written_permission"`.

The CLI rejects input inside the checkout, oversized or malformed manifests, and contradictory declarations. Mismatched build/passage or malformed trace timing are explicitly marked invalid for the affected attempt. It emits only redacted per-attempt statuses, relative times and paired aggregate statistics (no event lists, locations, identifiers, path or notes), without writing anything or using a network. If the reported sample rates differ the pair is not compared; missing rates are labeled unknown. Missing or ineligible pairs appear in every metric's denominator. A median of no samples is null. A trace with omitted/untimed callbacks can still report valid setup durations, but its first endpoint is unknown. A callback replayed during startup has no measured host timing; a later repetition must not be used to replace it. The tool does not verify physical device identity, engine identity, acoustic latency, recognition accuracy or initial span coverage. Share only anonymized aggregate values voluntarily, if useful for the test.

No release, APK signature or fusion follows from this benchmark alone.
