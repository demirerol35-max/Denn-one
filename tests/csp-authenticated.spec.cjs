const {test,expect}=require('@playwright/test');
const {candidateHeader,networkOrigin}=require('../scripts/csp-network-policy.cjs');
const {ORIGIN,USER,PASSWORD,KEY,createAuthBackend}=require('./fixtures/csp-auth-backend.cjs');
const APP_ORIGIN='http://127.0.0.1:8765';

test('real vendored Supabase SDK: account isolation under candidate CSP, synthetic HTTP only',async({page,context},testInfo)=>{
 test.setTimeout(90000);
 const backend=createAuthBackend(),violations=[];
 let held=null;
 // Nothing except the loopback static server may leave the test browser.
 await context.routeWebSocket('**/*',socket=>socket.close());
 await context.route('**/*',async route=>{
  const request=route.request(),url=request.url(),origin=networkOrigin(url);
  if(origin===APP_ORIGIN){
   if(request.isNavigationRequest()&&new URL(url).pathname==='/vision.html'){
    const response=await route.fetch({maxRedirects:0});
    return route.fulfill({response,headers:{...response.headers(),'content-security-policy':candidateHeader()}});
   }
   return route.continue();
  }
  if(origin===ORIGIN){
   let body;try{body=request.postDataJSON()}catch{}
   const result=await backend.handle({url,method:request.method(),headers:await request.allHeaders(),body});
   if(result)return route.fulfill(result);
  }
  return route.abort();
 });
 // Only count connect-src violations of the backend origin; do not capture URLs or credentials.
 await page.exposeBinding('__noorAuthCspViolation',()=>{violations.push('backend-connect-src');});
 await page.addInitScript(origin=>{
  localStorage.setItem('deen-app-language','fr');
  sessionStorage.setItem('deen-opening-shown','1');
  sessionStorage.setItem('deen-opening-seen','1');
  document.addEventListener('securitypolicyviolation',event=>{
   if(event.effectiveDirective!=='connect-src')return;
   try{if(new URL(event.blockedURI).origin===origin)void window.__noorAuthCspViolation().catch(()=>{});}catch{}
  });
 },ORIGIN);
 const openAccount=async()=>{await page.locator('[data-tab="account"]').first().evaluate(button=>button.click());};
 const connected=()=>page.locator('#deen-account-shortcut');
 const signIn=async()=>{
  await page.locator('#deen-account-email').fill(USER.email);
  await page.locator('#deen-account-password').fill(PASSWORD);
  await page.locator('#deen-account-signin').click();
  await expect(connected()).toHaveAttribute('data-connected','true');
 };
 const signOut=async()=>{
  await page.locator('#deen-account-signout').click();
  await expect(connected()).toHaveAttribute('data-connected','false');
 };
 const write=value=>page.evaluate(({key,value})=>window.deenCloud.saveProgress(key,value),{key:KEY,value});
 const read=()=>page.evaluate(key=>window.deenCloud.loadProgress(key),KEY);
 try{
  const response=await page.goto('/vision.html');
  expect(response.headers()['content-security-policy']).toBe(candidateHeader());
  await openAccount();
  await expect(page.locator('#deen-account-status')).toContainText('NON CONNECTÉ');
  await signIn();
  expect(await write(42)).toBe(true);
  expect(await read()).toBe(42);
  await page.reload();
  await openAccount();
  await expect(connected()).toHaveAttribute('data-connected','true');
  await expect.poll(()=>backend.counts().restore).toBeGreaterThan(0);
  expect(await read()).toBe(42);
  const readsBeforeHold=backend.counts().read;
  held=backend.deferRead();
  await page.evaluate(key=>{window.__noorOldRead=window.deenCloud.loadProgress(key);},KEY);
  await expect.poll(()=>backend.counts().read).toBeGreaterThan(readsBeforeHold);
  await held.entered;
  await signOut();
  const before=backend.counts();
  expect(await write(99)).toBe(false);
  expect(await read()).toBeNull();
  expect(backend.counts().write).toBe(before.write);
  expect(backend.counts().read).toBe(before.read);
  await signIn();
  expect(await write(false)).toBe(true);
  held.release();held=null;
  expect(await page.evaluate(()=>window.__noorOldRead)).toBeNull();
  expect(await read()).toBe(false);
  await signOut();
  await page.reload();
  await openAccount();
  await expect(page.locator('#deen-account-status')).toContainText('NON CONNECTÉ');
  expect(await read()).toBeNull();
  expect(backend.counts()).toMatchObject({login:2,logout:2,write:2});
  expect(violations).toEqual([]);
 }finally{
  held?.release();
  await testInfo.attach('synthetic-auth-counts.json',{body:JSON.stringify({counts:backend.counts(),backendCspViolations:violations.length,realBackend:false}),contentType:'application/json'});
 }
});
