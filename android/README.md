# Deen One — Android application

The Android Gradle application wraps the Deen One web interface and provides native prayer reminders, audio playback and widgets. It is a development build, not a certified production release.

## Build

- Application ID: `com.deenone.prayers`.
- Minimum SDK 26; compile and target SDK 35; Java/Kotlin 17.
- Build from the Android Gradle project using `gradle :app:assembleDebug` (or its Gradle wrapper when available).
- Run `gradle :app:testDebugUnitTest` for local Android unit tests.
- Run `gradle :app:connectedDebugAndroidTest` on an API 35 device/emulator for the real WebView → Media3 notification and screen-off playback tests.
- Use a consistent signing key and increasing versionCode for in-place APK updates.

## Native integration

The manifest declares microphone, location, notification and exact-alarm permissions, a native prayer receiver, a rescheduling receiver, four prayer widgets and an Adhan media playback service. The rescheduling receiver restores saved alarms after boot, app updates, clock/timezone changes and exact-alarm permission changes.

The WebView bridge uses `window.DeenOneAndroid.postMessage` for schedule and disable messages. Keep the trusted origin restriction and validate all messages. Do not send authentication tokens through arbitrary bridge messages.

The Quran reader uses a separate `DeenOneMedia` channel, restricted to the same trusted origin and application path. It starts `QuranPlaybackService` with an entire native playlist. The service explicitly registers its Media3 session before preparing playback; this is required because the WebView does not bind a MediaController. Media3 owns the foreground notification and session controls. Ordinary verse transitions are automatic in ExoPlayer; repetition gaps remain native.

The APK embeds its own reviewed web shell under the existing HTTPS origin. It includes the compact player module and keeps the existing OAuth/storage identity. Downloaded Quran audio is stored privately and is reusable without the network. Tilawa models retain their existing download/cache mechanism.

See [physical media acceptance](../docs/quran-media-device-qa.md) for S25 Ultra, Bluetooth, car and Wear OS checks. An emulator result does not establish physical-device compatibility.

## Release verification checklist

- Verify runtime notification and microphone permissions, including denial and revocation.
- Verify exact-alarm special access on Android 12+; respect denial and do not claim exact timing when using an inexact fallback. Keep `SCHEDULE_EXACT_ALARM` subject to platform and store requirements; do not switch to `USE_EXACT_ALARM` without eligibility review.
- Test prayer delivery on a physical device with screen locked, battery saver, reboot, timezone change and app update. Force-stop can prevent delivery until reopening.
- Verify next-day refresh, all four widgets, Adhan playback and the five languages.
- Verify OAuth PKCE and migrate the custom `deenone://auth/callback` scheme to verified HTTPS App Links only after configuring the domain, signing certificate and authentication redirect allowlist.
- Verify first launch without connectivity: the bundled shell is available, while Quran text/audio and Tilawa models still require their explicit prior downloads.
- Verify signed APK upgrade without uninstalling and preservation of local progress.

Passing CI is necessary but does not establish physical-device reliability or store compliance.
