const {test}=require('@playwright/test');
test('observe application network origins',async({page},testInfo)=>{
 const origins=new Map();
 const failures=new Map();
 page.on('requestfailed',request=>{
  const url=new URL(request.url());
  if(!['https:','http:'].includes(url.protocol)) return;
  failures.set(url.origin,(failures.get(url.origin)||0)+1);
 });
 page.on('request',request=>{
  const url=new URL(request.url());
  if(!['https:','http:','wss:','ws:'].includes(url.protocol)) return;
  const key=url.origin+' '+request.resourceType();
  origins.set(key,(origins.get(key)||0)+1);
 });
 await page.goto('/vision.html');
 await page.waitForLoadState('load');
 await page.waitForTimeout(3000);
 const startup=[...origins].sort();
 const sections={};
 for(const tab of ['prayer','quran','mosques','self-training']){
  origins.clear();
  await page.locator('[data-tab="'+tab+'"]').first().evaluate(button=>button.click());
  await page.waitForTimeout(2000);
  sections[tab]=[...origins].sort();
 }
 const report=JSON.stringify({startup,sections,failedOrigins:[...failures].sort()},null,2);
 console.log('NETWORK_ORIGINS '+report);
 await testInfo.attach('network-origins.json',{body:report,contentType:'application/json'});
});
