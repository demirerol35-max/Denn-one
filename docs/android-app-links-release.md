# Verified Android OAuth links

The existing deenone://auth/callback route remains active with PKCE and strict callback validation. Custom schemes can be claimed by other apps; PKCE mitigates code theft but does not establish exclusive routing.

Before migrating:
- Confirm the production application ID and SHA-256 signing certificate fingerprint (not a private key).
- Choose an HTTPS host under project control that can serve /.well-known/assetlinks.json directly over HTTPS without redirects. A GitHub Pages project subpath alone is insufficient.
- Publish Digital Asset Links for the actual signing certificate, including Play App Signing if used.
- Register the exact HTTPS callback in Supabase redirect allowlist.
- Add an autoVerify Android intent filter restricted to that host and callback path.
- Verify with adb shell pm verify-app-links --re-verify and adb shell pm get-app-links for the application ID.
- Test cold/warm starts, cancellation, Google sign-in, PKCE exchange and session persistence on a signed APK.
- Switch the web client redirect only after verification, then retire the custom scheme.

Do not publish guessed fingerprints or change the live redirect before these prerequisites are met.
