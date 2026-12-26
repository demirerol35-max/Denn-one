const {test,expect}=require('@playwright/test');
const {candidateHeader,networkOrigin,createInventory}=require('../scripts/csp-network-policy.cjs');
const APP_ORIGIN='http://127.0.0.1:8765';

test('observe application network origins without collecting user data',async({page,context},testInfo)=>{
 test.setTimeout(90000);
 const inventory=createInventory(APP_ORIGIN),requestPhases=new WeakMap(),visited=[];
 let phase='startup';
 const requestPhase=request=>requestPhases.get(request)||phase;
 context.on('request',request=>{
  const previous=request.redirectedFrom(),section=previous?requestPhase(previous):phase;
  requestPhases.set(request,section);
  inventory.record(section,request.resourceType(),request.url());
 });
 context.on('requestfailed',request=>inventory.record(requestPhase(request),request.resourceType(),request.url(),'failed'));
 context.on('response',response=>{
  if([301,302,303,307,308].includes(response.status())){const request=response.request();inventory.record(requestPhase(request),request.resourceType(),request.url(),'redirect');}
 });
 // No WebSocket frame handlers, request bodies, headers, or response bodies.
 page.on('websocket',socket=>inventory.record(phase,'websocket',socket.url()));
 await page.exposeBinding('__noorTestCspViolation',(_,directive,blocked)=>inventory.violation(phase,directive,blocked));
 await page.addInitScript(()=>{
  sessionStorage.setItem('deen-opening-shown','1');
  document.addEventListener('securitypolicyviolation',event=>{
   void window.__noorTestCspViolation(event.effectiveDirective,event.blockedURI).catch(()=>{});
  });
 });
 try{
  await page.goto('/vision.html');await page.waitForLoadState('load');await page.waitForTimeout(3000);
  for(const tab of ['prayer','quran','mosques','self-training','account','community','duas']){
   phase=tab;await page.locator('[data-tab="'+tab+'"]').first().evaluate(button=>button.click());visited.push(tab);
   if(tab==='quran'){
    // Public, fixed input, not a user's reading history.
    await page.locator('#surah').selectOption('2');
   }
   if(tab==='mosques'){
    // Public synthetic city query. Never request device geolocation.
    await page.locator('#mosque-city').fill('Paris, France');
    await page.locator('#mosque-city-search').click();
   }
   await page.waitForTimeout(tab==='mosques'?10000:3000);
  }
 }finally{
  const report=JSON.stringify({mode:'current-CSP-observation',visited,coverage:{serviceWorkers:false,authenticated:false,microphone:false,realGeolocation:false,mediaPlayback:false},...inventory.report()},null,2);
  console.log('NETWORK_ORIGINS '+report);
  await testInfo.attach('network-origins.json',{body:report,contentType:'application/json'});
 }
});

test('candidate CSP permits reviewed endpoints and blocks unknown HTTPS and WSS origins',async({page,context})=>{
 const allowed='https://api.aladhan.com/__noor_csp_probe__',unknown='https://noor-csp-probe.invalid/blocked',socket='wss://noor-csp-probe.invalid/blocked';
 let allowedRequests=0,unexpectedProbeRequests=0;
 await context.route('**/*',async route=>{
  const url=route.request().url();
  if(networkOrigin(url)===APP_ORIGIN){
   if(route.request().isNavigationRequest()&&new URL(url).pathname==='/vision.html'){
    const response=await route.fetch({maxRedirects:0});
    return route.fulfill({response,headers:{...response.headers(),'content-security-policy':candidateHeader()}});
   }
   return route.continue();
  }
  if(url===allowed){allowedRequests++;return route.fulfill({status:200,body:'candidate-ok',contentType:'text/plain',headers:{'access-control-allow-origin':'*'}});}
  if(url===unknown)unexpectedProbeRequests++;
  // No real remote service is contacted in the enforcement test.
  return route.abort();
 });
 await page.addInitScript(()=>{
  sessionStorage.setItem('deen-opening-shown','1');window.__noorProbeViolations=[];
  document.addEventListener('securitypolicyviolation',event=>{
   if(event.effectiveDirective!=='connect-src')return;
   try{window.__noorProbeViolations.push(new URL(event.blockedURI).origin);}catch{}
  });
 });
 await page.goto('/vision.html');
 expect(await page.evaluate(async url=>(await fetch(url)).text(),allowed)).toBe('candidate-ok');
 expect(allowedRequests).toBe(1);
 expect(await page.evaluate(async()=>{const r=await fetch('./manifest.webmanifest');return r.ok;})).toBe(true);
 expect(await page.evaluate(async url=>{try{await fetch(url);return true;}catch{return false;}},unknown)).toBe(false);
 await page.evaluate(url=>{try{const ws=new WebSocket(url);ws.addEventListener('error',()=>ws.close(),{once:true});}catch{}},socket);
 await expect.poll(()=>page.evaluate(()=>window.__noorProbeViolations)).toEqual(expect.arrayContaining([new URL(unknown).origin,new URL(socket).origin]));
 expect(unexpectedProbeRequests).toBe(0);
});
