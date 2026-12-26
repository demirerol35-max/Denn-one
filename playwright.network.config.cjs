const {defineConfig}=require('@playwright/test');
module.exports=defineConfig({
 testDir:'./tests',
 testMatch:['csp-network-observation.spec.cjs','csp-authenticated.spec.cjs'],
 reporter:[['list'],['html',{outputFolder:'network-observation-report',open:'never'}]],
 use:{baseURL:'http://127.0.0.1:8765',browserName:'chromium',serviceWorkers:'block'},
 webServer:{command:'python3 -m http.server 8765 --bind 127.0.0.1',url:'http://127.0.0.1:8765/vision.html',reuseExistingServer:false}
});
