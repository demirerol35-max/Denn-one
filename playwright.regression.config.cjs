const {defineConfig}=require('@playwright/test');
const launchOptions=process.env.MUSHAF_BROWSER_EXECUTABLE?{executablePath:process.env.MUSHAF_BROWSER_EXECUTABLE}:{};
module.exports=defineConfig({
 testDir:'./tests',timeout:45000,workers:1,reporter:'line',
 webServer:{command:'python3 -m http.server 8765 --bind 127.0.0.1',url:'http://127.0.0.1:8765/vision.html',reuseExistingServer:!process.env.CI},
 use:{baseURL:'http://127.0.0.1:8765',launchOptions,screenshot:'only-on-failure',trace:'retain-on-failure'},
 projects:[
  {name:'recitation',testMatch:'recitation.spec.cjs',use:{locale:'fr-FR',viewport:{width:390,height:844},serviceWorkers:'block'}},
  {name:'mushaf',testMatch:'mushaf-book.spec.cjs',use:{locale:'en-US',viewport:{width:1280,height:900},serviceWorkers:'block'}},
  {name:'quran-offline',testMatch:'quran-offline.spec.cjs',use:{locale:'en-US',viewport:{width:390,height:844},serviceWorkers:'allow'}},
  {name:'prayers-and-shell',testMatch:['android-reminders.spec.cjs','prayer-location.spec.cjs','offline-shell.spec.cjs'],use:{viewport:{width:390,height:844},serviceWorkers:'allow'}}
 ]
});
