# Noor Al-Imene — isolated live Mushaf experiment (V314 base)

This is an experimental browser entry point, not the published app or an APK. Serve the checked-out project root over HTTPS or loopback HTTP, then open `/experiments/noor-live-mushaf/`. No change to `vision.html`, the service worker, logo, native bridge, existing practice/exam engine or current production release. The prototype is free and does not send audio to a server. Android WebView native permissions and iOS are not qualified here. The standalone page intentionally uses browser capture, not the Android trusted-page bridge.

## What is new

- A whole-Quran Hafs index from the already pinned Tilawa `ref-v3` and the existing Tanzil metadata source. Search by `2:255`, Arabic words, surah name, `page 604`, `juz 30` (localized page/Juz prefixes). Supports Arabic digits and ignores vowel marks for matching only.
- 604 canonical page boundaries, with a text layout (not a graphical Mushaf facsimile), right-to-left touch navigation, reduced-motion-aware page transition and manual navigation without reopening the audio session. Follow resumes at the current confirmed location.
- One free-recitation subscription can follow locks across surahs, while preserving the original per-surah validation and checker lifecycle. Confirmed wrong/missed-word flags are prompts, not verdicts; corrections remove the flag, uncertainty and stale events cannot resurrect it. No invented full-Quran score. V5 pronunciation verification is requested by the existing SDK option; the separate detailed pronunciation/Tajweed UI and exam/Noor AI integration remain out of scope.
- Existing pinned SDK `@tilawa/core@2.5.1`, V3 lite, V5 verifier and resource integrity checks reused. Same-origin-only CSP limits the experimental page. The current native Android PCM transport is unchanged. The UI strings cover French, Arabic, Turkish, English and German; this needs native-speaker review.

## Evidence and source attribution

`page-index.json` is derived from Tanzil Quran Metadata v1.0, copyright (C) 2008-2009 Tanzil.info, CC BY. Source: https://tanzil.net/docs/quran_metadata ; the same mirror and blob as production `data/quran-divisions.json`: https://github.com/myquranapp/quran-data/blob/master/quran-data.xml, Git blob `ef53c5df61d52b565e5a952316209971e67bb191` (verified against the original XML bytes). The file contains the original ordered surah IDs, verse counts, Arabic/transliterated names, 604 page starts and 30 juz starts, converted from XML to JSON. Quran word tokens are read from the pinned unmodified Tilawa/Tanzil reference, never generated. This layout is not a replacement for the existing verified graphical Hafs or Warsh Mushaf. Hafs only; no Warsh fallback or inference.

Tilawa by yazinsai: https://tilawa.dev/ and https://github.com/yazinsai/tilawa. Existing vendored `vendor/tilawa/v251/licenses/node_modules/@tilawa/core/LICENSE` and `NOTICE.md` cover the SDK and V3/V5 MIT weights; earlier weights and third-party data have separate terms. The source reference is derived from Tanzil and quran-transcript; keep the notices, verbatim reference data and attribution. No new model weights or third-party interface artwork copied.

## Qualification

- `node --test tests/noor-live-mushaf.test.mjs`: tests indexed page boundaries, real pinned reference SHA-256, searches, simulated positions (2:255 → 113:1 → 1:1), automatic transitions, browsing, uncertain/stale events, cross-surah withdrawal, and confirmed/resolved errors. Simulated events test presentation, not acoustic accuracy.
- `npm run test:recitation`: includes browser navigation/translation smoke test using the pinned reference and a mobile viewport. Needs Playwright Chromium.
- Remaining: real microphone recognition and correction on Samsung, false warnings/latency, SDK start and resource availability in the standalone browser, native bridge and offline app packaging qualification, official graphical Mushaf/word-coordinate mapping and accessibility. Do not promote branch until independently qualified.
