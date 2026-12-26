# Strict CSP maintenance

The application authorizes inline scripts by SHA-256 rather than unsafe-inline.
After any reviewed change to inline JavaScript in vision.html, run:

    node scripts/csp-apply-hashes.mjs --write
    node scripts/csp-apply-hashes.mjs --check
    npm test
    npm run test:recitation

Review the script diff before regenerating hashes. Do not automatically approve unreviewed content.
Keep script-src-attr and object-src disabled.

## Remaining network policy review

Inventory actual requests from prayer calculations, geocoding, mosque providers, account authentication and synchronization, Quran data, audio, push and Tilawa model loading.
Include redirects, worker requests and configured backend origins. Test browser and Android separately.
Do not replace the current connect-src HTTPS/WSS permissions until the required origins are confirmed.
The simulated recitation suite does not establish real microphone or model initialization compatibility.

A7 tooling: see `docs/csp-network-inventory.md`, `scripts/csp-network-policy.cjs` and the Network origin observation workflow. The candidate is test-only until the documented release gates pass. Do not interpret a successful negative canary as authenticated/device compatibility.
