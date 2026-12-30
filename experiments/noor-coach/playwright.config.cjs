const executablePath=process.env.MUSHAF_BROWSER_EXECUTABLE||undefined;
module.exports={testDir:'../../tests',testMatch:'noor-coach-prototype.spec.cjs',timeout:30000,reporter:'line',
 use:{baseURL:'http://127.0.0.1:8792',viewport:{width:412,height:891},launchOptions:executablePath?{executablePath}:{}},
 webServer:{command:'python3 -m http.server 8792 --bind 127.0.0.1',cwd:'../..',url:'http://127.0.0.1:8792/experiments/noor-coach/index.html',reuseExistingServer:false}};
