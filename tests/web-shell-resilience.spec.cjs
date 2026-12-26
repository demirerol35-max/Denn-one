const {test,expect}=require('@playwright/test');
const {createServer}=require('node:http');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');

// Exercise the real service-worker lifecycle on a synthetic static shell.
// No Quran reference, models, personal data or production network involved.
test('installed shell reloads offline; a new worker waits until old tabs close',async({browser})=>{
 test.setTimeout(60000);
 const worker=readFileSync(join(__dirname,'..','service-worker.js'),'utf8');
 const name=worker.match(/const CACHE = '([^']+)';/)[1];
 const previous=name.replace(/-r\d+$/,'')+'-r0';
 expect(previous).not.toBe(name);
 let label='A',generation=previous,navigations=0;
 const server=createServer((request,response)=>{
  const path=new URL(request.url,'http://localhost').pathname;
  let kind='application/octet-stream',body='synthetic asset';
  if(path==='/noor/service-worker.js'){
   kind='application/javascript';body=worker.replace(name,generation);
  }else if(['/noor/','/noor/index.html','/noor/vision.html'].includes(path)){
   navigations++;kind='text/html';body='<!doctype html><title>Noor fixture '+label+'</title><body>snapshot '+label+'</body>';
  }else if(path==='/probe.html'){
   kind='text/html';body='<!doctype html><title>uncontrolled probe</title>';
  }
  response.writeHead(200,{'Content-Type':kind,'Cache-Control':'no-store'});
  response.end(body);
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const base='http://127.0.0.1:'+server.address().port;
 const context=await browser.newContext({serviceWorkers:'allow'});
 try{
  const first=await context.newPage();
  await first.goto(base+'/noor/vision.html');
  await first.evaluate(async()=>{await navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'});await navigator.serviceWorker.ready;});
  await expect.poll(()=>first.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await expect(first).toHaveTitle('Noor fixture A');
  const before=navigations;
  await first.reload();await expect(first).toHaveTitle('Noor fixture A');expect(navigations).toBe(before);
  await context.setOffline(true);
  await first.reload();await expect(first).toHaveTitle('Noor fixture A');
  await context.setOffline(false);
  const second=await context.newPage();await second.goto(base+'/noor/vision.html');await expect(second).toHaveTitle('Noor fixture A');
  // New generation is installed but cannot replace the two active clients.
  label='B';generation=name;
  await first.evaluate(async()=>{const registration=await navigator.serviceWorker.getRegistration();await registration.update();});
  await expect.poll(()=>first.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting),{timeout:20000}).toBe(true);
  expect(await first.evaluate(async([oldName,newName])=>{const keys=await caches.keys();return keys.includes(oldName)&&keys.includes(newName);},[previous,name])).toBe(true);
  await first.reload();await expect(first).toHaveTitle('Noor fixture A');
  await second.reload();await expect(second).toHaveTitle('Noor fixture A');
  // The probe is same-origin but outside the worker scope, so cannot keep A alive.
  const probe=await context.newPage();await probe.goto(base+'/probe.html');
  expect(await probe.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(false);
  await first.close();await second.close();
  await expect.poll(()=>probe.evaluate(async([oldName,newName])=>{
   const registration=await navigator.serviceWorker.getRegistration('/noor/');
   const keys=await caches.keys();
   return registration?.active?.state==='activated'&&!registration.waiting&&!keys.includes(oldName)&&keys.includes(newName);
  },[previous,name]),{timeout:20000}).toBe(true);
  const next=await context.newPage();await next.goto(base+'/noor/vision.html');await expect(next).toHaveTitle('Noor fixture B');
 }finally{
  await context.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
});
