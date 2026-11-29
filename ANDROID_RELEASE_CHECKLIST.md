# Deen One — Android release and prayer notification checklist

Status: **Android native source and a user-supplied debug APK identified; one prayer notification reported on the device; sound still absent and full device matrix incomplete**. The repository includes an `android/` Kotlin/Gradle application targeting SDK 35 (`0.1.3-dev`). The uploaded `app-debug.apk` contains `PrayerScheduleCoordinator`, `PrayerRescheduleReceiver`, and `DeenOneAndroid` classes. Do not treat green browser tests as proof that prayer alarms work after the app is closed.

## Current web implementation
- `service-worker.js` receives **push events**, validates prayer names and a limited delivery window, suppresses duplicate notifications, and routes notification clicks to `vision.html#prayer`.
- The service worker **does not schedule** future prayers or create push subscriptions. It cannot, by itself, wake an Android device at a locally scheduled prayer time.
- The web manifest uses an SVG icon. Native Android notification small icons require a suitable monochrome Android drawable and should be tested on a device.

## Confirmed Android delivery path
The APK uses native `AlarmManager` alarms, `PrayerAlarmReceiver`, and persisted schedules restored by `PrayerRescheduleReceiver`. `MainActivity` handles explicit notification consent and exact-alarm settings. Web Push is a separate web capability, not the source of reminders in this APK.

The WebView loads the published Pages site, including when the APK is built from a PR. The web Home renewal fix is delivered separately in [PR #9](https://github.com/demirerol35-max/Denn-one/pull/9), so an existing compatible APK can receive it after web deployment. A branch-only web correction cannot be tested simply by downloading that branch's APK.

The native schedule covers at most seven downloaded days. There is no network renewal while the app stays closed indefinitely. Reopen online to renew; test actual alarm delivery independently of the web schedule bridge.

## Device report — 29 November 2026
The user reports that a prayer notification arrives on the Samsung phone with the 28 November test APK, but without sound. This confirms one delivery only: the prayer, application state, restart/Doze behavior and phone sound settings were not specified. Do not mark the full acceptance matrix complete.

Version `0.1.3-dev` adds a user-triggered notification on the same prayer channel, channel sound settings, and read-only checks for a muted channel, silent/vibrate phone mode, notification volume and Do Not Disturb. Test notifications do not change saved schedules, enable reminders or consume prayer delivery markers. Existing channel preferences are preserved; this does not implement full background Adhan playback.

## Device acceptance checklist
- [x] Locate Android source: `android/app/build.gradle.kts` and `android/app/src/main/java/com/deenone/prayers/` (version `0.1.2-dev`). Uploaded debug APK inspected; Gradle plugin metadata reports 8.7.3.
- [x] Identify the exact GitHub Actions APK workflow and verify its current build output: `.github/workflows/android-ci.yml`, successful [run 45675096180](https://github.com/demirerol35-max/Denn-one/actions/runs/45675096180), including JVM tests, lint, `assembleDebug` and APK artifact upload.
- [ ] Install a fresh APK and upgrade an existing APK without losing settings.
- [ ] Confirm notification permission prompt and settings on Android 13+.
- [ ] Verify all five prayers, local time zone, daylight-saving changes and manual/GPS location.
- [ ] Confirm one notification per prayer; no duplicate after reopen, refresh, or reboot.
- [ ] Test app in foreground, background, swiped away, and after device reboot.
- [ ] Test battery restrictions/Doze; document Android's force-stop limitation (force-stopped apps cannot generally receive scheduled background delivery until reopened).
- [ ] Verify notification tap opens Prayer, correct logo/small icon, vibration/sound preferences and silent mode.
- [ ] Verify the Quran remains available offline after an app update.
- [ ] Check sign-in persistence separately in browser and installed APK.

## Release gate
Keep the PR in draft until the Android build source is identified, the device tests are performed, and the push/local alarm delivery mechanism is confirmed. Green web CI alone is not a release gate for native Android.
