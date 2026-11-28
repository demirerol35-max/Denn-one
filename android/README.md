# Deen One — Android prayer reminders

The `android/` directory is a buildable Kotlin/Gradle WebView application. It targets SDK 35 (minimum SDK 26), uses Java 17 and currently reports version `0.1.2-dev` (version code 3).

## Build and validation

[Android build and tests](../.github/workflows/android-ci.yml) installs SDK 35, uses Gradle 8.9, runs JVM unit tests and Android lint, and builds `:app:assembleDebug`. Successful runs publish the `deen-one-android-debug` artifact containing `app-debug.apk`, plus unit-test and lint reports.

With Java 17, Android SDK 35 and Gradle 8.9 installed:

```sh
cd android
gradle --no-daemon :app:testDebugUnitTest :app:lintDebug :app:assembleDebug
```

Automated compilation and JVM tests do not verify delivery on a physical phone. See the [device acceptance checklist](../ANDROID_RELEASE_CHECKLIST.md).

## How reminders work

- The WebView loads the published `https://demirerol35-max.github.io/Denn-one/vision.html`. An APK built from a pull request still loads that published web version; web changes on an unpublished branch are not automatically included in the APK.
- Only main-frame messages from the trusted origin and exact application path may control `DeenOneAndroid`.
- `schedule` stores a validated day; `scheduleWeek` stores up to seven consecutive days. The coordinator verifies real dates, time zones and all five prayer times before replacing the previous schedule. An unchanged daily refresh preserves a matching week.
- Opening Home renews the downloaded week for the saved manual city or an already authorized GPS fix. Failed future-day downloads are retried while the app is visible. GPS coordinates stay in memory.
- `enable` opens an explicit native consent flow and requests Android notification permission when needed. Reminders are disabled by default. `disable` cancels native alarms; storing times alone does not enable notifications.
- `AlarmManager` delivers native reminders outside the WebView. Exact-alarm access is checked; without it, the fallback can be delayed. Native preferences retain the schedule, and receivers restore it after reboot, an app update, time/time-zone changes or exact-alarm permission changes.
- Notification delivery checks that the broadcast still matches the stored prayer and time, checks permission, and suppresses repeated delivery of that instant. Native notification text is available in French, English, Turkish, German and Arabic.
- Bridge acknowledgements include `type`, `ok`, `enabled`, `hasSchedule`, `notificationPermissionGranted` and `exactAlarmsAllowed`. `hasSchedule` means future prayer times are stored, not proof of successful delivery on the device.

## Remaining device checks and limits

The downloaded horizon is at most seven days. There is no native network worker to renew it while the app stays closed indefinitely. Reopen the app with a connection to renew it; if the week cannot be fetched, only previously stored valid times remain available. Force-stopping the app prevents scheduled delivery until it is reopened.

Physical tests are still required for background delivery, screen lock, reboot, battery restrictions, permissions, sound/vibration, notification taps and upgrading an existing APK. These results must be recorded before the Android release gate is cleared. Full Adhan audio is not implemented by the native notification channel.
