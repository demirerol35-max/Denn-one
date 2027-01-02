const {defineConfig}=require('@playwright/test');
const candidate=process.env.NOOR_TEST_NETWORK_CSP==='1';
const baseURL=candidate?'http://127.0.0.1:8766':'http://127.0.0.1:8765';
module.exports=defineConfig({
 testDir:'./tests',testMatch:candidate?['tilawa-runtime-offline.spec.cjs','csp-media-offline.spec.cjs']:['quran-offline.spec.cjs','quran-reader.spec.cjs','noor-tafsir.spec.cjs','tilawa-runtime-offline.spec.cjs','web-shell-resilience.spec.cjs'],timeout:30000,workers:1,reporter:'line',
 webServer:{command:candidate?'python3 scripts/csp-candidate-server.py --port 8766':'python3 -m http.server 8765 --bind 127.0.0.1',url:baseURL+'/vision.html',reuseExistingServer:!candidate},
 use:{baseURL,locale:'en-US',viewport:{width:390,height:844},serviceWorkers:'allow',screenshot:'only-on-failure',trace:'retain-on-failure',launchOptions:process.env.MUSHAF_BROWSER_EXECUTABLE?{executablePath:process.env.MUSHAF_BROWSER_EXECUTABLE}:{}}
});
