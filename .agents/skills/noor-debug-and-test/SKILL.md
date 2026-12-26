---
name: noor-debug-and-test
description: Diagnose and fix Noor Al-Imene regressions with reproducible tests; use for microphone failures, interrupted recitation, UI defects, build failures, or incorrect Noor AI results.
---

# Diagnose, reproduce, repair

1. Inspect the active branch and failing check. Locate the smallest affected subsystem; preserve safe evidence without recording voice, credentials or user content.
2. Reproduce in a focused test with the repository's existing fixtures. Exercise normal, delayed, cancelled, and repeated operations for asynchronous capture. Confirm the new test fails for the expected reason on the unchanged code.
3. Make the smallest corrective change. For recitation, inspect `recitation-capture.mjs`, `native-recitation.mjs`, `vision.html`, and the Android bridge only as relevant. Do not alter the pinned Tilawa bundle, scoring thresholds, or language dictionary to conceal failures.
4. Run the focused Node tests (for capture: `node --test tests/recitation-capture.test.mjs tests/native-recitation.test.mjs`), then the applicable broader suite (`npm test`, `npm run test:recitation`, or Android Gradle checks as defined in CI). Record blocked checks and their cause rather than treating them as passed.
5. For microphone/latency changes, require device evidence on the S25 Ultra plus iOS and a lower-end Android before calling the issue fully resolved. Synthetic PCM tests verify transport behavior, not recognition quality.
6. Review the diff for unexpected scope, release errors, incomplete results, and resource leaks. Verify the pushed commit and report the exact CI result.
