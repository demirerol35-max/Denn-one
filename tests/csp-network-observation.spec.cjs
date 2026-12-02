const {test}=require('@playwright/test');
test('observe application network origins',async({page},testInfo)=>{
 const origins=new Map();
 page.on('request',request=>{
  const url=new URL(request.url());
  if(!['https:','http:','wss:','ws:'].includes(url.protocol)) return;
  const key=url.origin+' '+request.resourceType();
  origins.set(key,(origins.get(key)||0)+1);
 });
 await page.goto('/vision.html');
 await page.waitForLoadState('load');
 await page.waitForTimeout(3000);
 const report=JSON.stringify([...origins].sort(),null,2);
 console.log('NETWORK_ORIGINS '+report);
 await testInfo.attach('network-origins.json',{body:report,contentType:'application/json'});
});
