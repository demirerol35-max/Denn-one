# Network CSP inventory — preliminary

Static review of vision.html, account.js, mosques.js, quran-offline.mjs, service-worker.js and the Tilawa entry module.

| Origin | Candidate purpose |
| --- | --- |
| api.aladhan.com | Prayer times |
| api.alquran.cloud | Quran data |
| api.bigdatacloud.net | Reverse geocoding |
| geocoding-api.open-meteo.com | City search |
| geodb-free-service.wirefreethought.com | City search |
| commons.wikimedia.org | Audio source; redirects need review |
| tilawa.dev | Tilawa reference; model requests need separate review |
| kyvgbbmngslofnkzkzru.supabase.co | Account and progress |
| nominatim.openstreetmap.org | Geocoding |
| overpass-api.de | Mosque search |
| overpass.kumi.systems | Mosque search fallback |
| overpass.private.coffee | Mosque search fallback |
| www.google.com | Map link; not necessarily a fetch |
| www.openstreetmap.org | Map link; not necessarily a fetch |

local.invalid is a placeholder, not an approved remote origin.

This is not a complete allowlist. Inspect bundled model loaders, runtime configuration, OAuth redirects, audio redirects, worker requests and optional providers. Distinguish navigation, media and connect-src requests. Verify actual network traffic before enforcement. Keep existing connect-src unchanged until validated on web and Android.

## Tilawa bundle inspection

The vendored Tilawa module declares assetBase https://tilawa.dev/v1/ for model and reference downloads. Its https://tilawa.models/ URLs are synthetic Cache API keys, not a remote service. Localizing the JS and WASM does not localize model downloads. Retain tilawa.dev connectivity pending a real model initialization and redirect trace. Do not allow tilawa.models as a remote origin.
