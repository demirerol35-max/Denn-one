const {test,expect}=require('@playwright/test');

// Real pinned JS/WASM resources, real CacheStorage and service worker.
// Real models are prepared locally; no real speech or microphone is simulated as successful.
test('prepared Tilawa runtime survives a fresh document with the network disabled',async({page,context})=>{
 test.setTimeout(180000);
 const origin='http://127.0.0.1:8765';
 let networkCut=false;
 const blocked=[];
 await context.route('**/*',route=>{
  if(networkCut){blocked.push(route.request().url());return route.abort('internetdisconnected');}
  if(new URL(route.request().url()).origin===origin)return route.continue();
  return route.abort();
 });
 await context.addInitScript(()=>sessionStorage.setItem('deen-opening-shown','1'));
 await page.goto('/vision.html');
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller),{timeout:20000}).toBe(true);
 const prepared=await page.evaluate(async()=>{
  const {prepareTilawaResources,RUNTIME_CACHE,RUNTIME_RESOURCES,checkTilawaResources}=await import('./recitation-v251-prep.mjs');
  const before=await caches.has(RUNTIME_CACHE);
  const result=await prepareTilawaResources({baseURL:document.baseURI});
  const audit=await checkTilawaResources({baseURL:document.baseURI});
  const cache=await caches.open(RUNTIME_CACHE);
  const keys=(await cache.keys()).map(r=>new URL(r.url).pathname).sort();
  return {before,result,audit,keys,expected:RUNTIME_RESOURCES.map(r=>'/'+r.path).sort()};
 });
 expect(prepared.before).toBe(false);
 expect(prepared.result).toEqual({modelCached:true,runtimeCached:true,bytes:65721577});
 expect(prepared.audit).toEqual({total:6,verified:6,missing:0,invalid:0,bytes:65721577});
 expect(prepared.keys).toEqual(prepared.expected);
 // Close the original document, avoiding a success from the JS module map.
 await page.close();
 networkCut=true;
 await context.setOffline(true);
 const offline=await context.newPage();
 await offline.goto(origin+'/vision.html');
 await expect(offline).toHaveTitle(/Noor Al-Imene/);
 await expect.poll(()=>offline.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 const result=await offline.evaluate(async()=>{
  const {RUNTIME_RESOURCES}=await import('./recitation-v251-prep.mjs');
  const sdk=await import('./vendor/tilawa/v251/tilawa.mjs');
  const loader=await import('./vendor/tilawa/v251/runtime/ort-wasm-simd-threaded.jsep.mjs');
  const wasm=RUNTIME_RESOURCES.find(r=>r.type==='application/wasm');
  const response=await fetch('./'+wasm.path,{cache:'no-store'});
  const type=response.headers.get('content-type');
  const bytes=await response.arrayBuffer();
  const compiled=await WebAssembly.compile(bytes);
  const engine=await sdk.createTilawa({});
  const model=engine.model.id, verifier=engine.model.wordVerifier?.id;
  await engine.dispose();
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  // Chromium's navigator.onLine can stay true with network emulation and
  // intercepted routes. Require a real uncached request to fail instead.
  let networkBlocked=false;
  try{const response=await fetch('./tilawa-offline-network-probe.json?fresh='+Date.now(),{cache:'no-store'});networkBlocked=!response.ok;}catch{networkBlocked=true;}
  let queryBlocked=false;
  try{const invalid=await fetch('./'+wasm.path+'?unprepared=1',{cache:'no-store'});queryBlocked=!invalid.ok;}catch{queryBlocked=true;}
  return {model,verifier,sdk:typeof sdk.createTilawa,loader:typeof loader.default,type,bytes:bytes.byteLength,digest,expected:wasm.sha256,compiled:compiled instanceof WebAssembly.Module,queryBlocked,networkBlocked};
 });
 expect(result).toMatchObject({model:'tilawa-v3-lite-c16-l256-int8',verifier:'tilawa-v5-word-microscope-int8',sdk:'function',loader:'function',type:'application/wasm',bytes:28312028,compiled:true,queryBlocked:true,networkBlocked:true});
 expect(result.digest).toBe(result.expected);
 // The page route must independently block the uncached probe; successful
 // SDK/WASM imports above are served by the active worker, not a live route.
 expect(blocked.some(url=>url.includes('/tilawa-offline-network-probe.json?fresh='))).toBe(true);
});
