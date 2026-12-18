// Additional mobile checks on WebKit. Real iOS microphone, Safari and PWA
// installation tests remain part of the private beta device matrix.
const {defineConfig,devices,webkit}=require('@playwright/test');
module.exports=defineConfig({
 testDir:'./tests',timeout:45000,workers:1,reporter:'line',
 webServer:{command:'python3 scripts/mobile-webkit-server.py',url:'https://127.0.0.1:8775/vision.html',ignoreHTTPSErrors:true,reuseExistingServer:false},
 use:{...devices['iPhone 13'],browserName:'webkit',baseURL:'https://127.0.0.1:8775',locale:'fr-FR',
  ignoreHTTPSErrors:true,timezoneId:'Europe/Paris',serviceWorkers:'block',screenshot:'only-on-failure',trace:'retain-on-failure',
  launchOptions:{executablePath:webkit.executablePath()}},
 projects:[
  {name:'progress',testMatch:'home-v2.spec.cjs',grep:/spiritual progress|Noor daily checklist/},
  {name:'practice',testMatch:'recitation.spec.cjs',grep:/opening acquisition|signal guidance|exam position callbacks|Noor guided|Hafiz week|permission denied, retry|silence leaves no grade|personal review prepares/},
  {name:'reading',testMatch:'quran-reader.spec.cjs',grep:/Khatm|Hafs reading plan|daily reading goals/}
 ]
});
