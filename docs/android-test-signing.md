# Android: persistent test signing

The V156 and V157 downloaded APKs used distinct Android Debug certificates (SHA-256):
- V156: d72f9845d0055903e948de7ae044ceb240e143cd46319bdb6f25b471f0f055bb
- V157: e7a9e6d3f8ee7ea94776fc7efd7ad39ad7596d9efec5375f7adee00ec844d328

This is consistent with fresh Gradle debug keys on ephemeral CI runners. The installed phone certificate is unknown. A previous private key cannot be recovered from its public APK. Do not uninstall until backup/export and migration have been planned.

## One-time setup (repository administrator)

On a trusted local Linux machine with JDK and authenticated GitHub CLI, run `bash scripts/setup-android-test-signing.sh`. This creates or reuses a local private test key outside the repository, sets the repository Actions secret `NOOR_TEST_KEYSTORE_B64` and the public repository variable `NOOR_TEST_CERT_SHA256`. Keep a secure offline backup of the private keystore. Never commit it, upload it as a build artifact, or paste it into a chat. The script refuses to replace a different pinned identity. Use a separate production signing procedure and key for public releases.

The trusted review-branch push or manual workflow restores the key only if both secret and fingerprint are configured. With neither, CI still runs with an ephemeral debug key and marks the APK as such. Partial or mismatching configuration fails. Pull requests never receive the persistent secret. The APK signature is verified after build and its public digest and signing mode recorded. VersionCode remains increasing with the workflow run number. Media-device tests are separate source builds, not a byte-for-byte test of the distributed APK.

## Migration and validation

An APK can update only an app with the same package and accepted signing certificate and compatible versionCode. Existing ephemeral-key installations may need a single uninstall/reinstall after a verified backup. Before any such action, export supported private data, check what is included and test restoration (some local settings, downloads, histories and widgets may not be backed up). If the original signing key is actually available, prefer retaining it and configuring that exact identity instead. After a successful stable-key install, test an update from a second build with a higher version code and compare public fingerprints. Do not claim compatibility until tested.

Stable test signing is not Play Store signing. Production needs a separate release-key/Play App Signing and migration plan.
