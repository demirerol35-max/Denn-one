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
 await testInfo.attach('network-origins.json',{body:JSON.stringify([...origins].sort(),null,2),contentType:'application/json'});
});
