const {test,expect}=require('@playwright/test');
const {candidateHeader}=require('../scripts/csp-network-policy.cjs');

// Real pinned JS/WASM resources, real CacheStorage and service worker.
// Real models are prepared locally; no real speech or microphone is simulated as successful.
test('prepared Tilawa runtime survives a fresh document with the network disabled',async({page,context,baseURL})=>{
 test.setTimeout(180000);
 const origin=new URL(baseURL).origin;
 const candidate=process.env.NOOR_TEST_NETWORK_CSP==='1';
 let referenceRequests=0;
 context.on('request',request=>{
  const url=new URL(request.url());
  if(url.origin===origin&&url.pathname==='/vendor/tilawa/v251/assets/reference/ref-v3.json')referenceRequests++;
 });
 let networkCut=false;
 const blocked=[];
 await context.route('**/*',route=>{
  if(networkCut){blocked.push(route.request().url());return route.abort('internetdisconnected');}
  if(new URL(route.request().url()).origin===origin)return route.continue();
  return route.abort();
 });
 await context.addInitScript(()=>{
  sessionStorage.setItem('deen-opening-shown','1');
  window.__noorConnectViolations=[];
  document.addEventListener('securitypolicyviolation',event=>{
   if(event.effectiveDirective!=='connect-src')return;
   // Keep origins only, never raw URLs, paths or query strings.
   try{window.__noorConnectViolations.push(new URL(event.blockedURI).origin);}
   catch{window.__noorConnectViolations.push('non-network');}
  });
 });
 const firstResponse=await page.goto('/vision.html');
 if(candidate)expect(firstResponse.headers()['content-security-policy']).toBe(candidateHeader());
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller),{timeout:20000}).toBe(true);
 if(candidate){
  const workerHeader=await page.evaluate(async()=>{
   const response=await fetch('./service-worker.js',{cache:'no-store'});
   return response.headers.get('content-security-policy');
  });
  expect(workerHeader).toBe(candidateHeader());
 }
 const baseline=await page.evaluate(async()=>{
  const {RUNTIME_CACHE,checkTilawaResources}=await import('./recitation-v251-prep.mjs');
  const before=await caches.has(RUNTIME_CACHE);
  const {loadLiveHafsIndex}=await import('./recitation-live-panel.mjs');
  const index=await loadLiveHafsIndex({baseURL:document.baseURI});
  const referenceAudit=await checkTilawaResources({baseURL:document.baseURI});
  return {before,referenceAudit,versePage:index.verse(2,255).page};
 });
 // Real second document on the same origin. Hold the first real download
 // just long enough to prove the other tab's preparation is queued.
 const peer=await context.newPage();
 await peer.goto(origin+'/privacy-policy.html');
 let prepared;
 try{
  await page.evaluate(async()=>{
   const {prepareTilawaResources}=await import('./recitation-v251-prep.mjs');
   const gate=new Promise(resolve=>{window.__noorReleasePreparation=resolve;});
   window.__noorPreparationFetches=0;
   window.__noorPreparation=prepareTilawaResources({baseURL:document.baseURI,fetchImpl:async(...args)=>{
    window.__noorPreparationFetches++;
    if(window.__noorPreparationFetches===1)await gate;
    return fetch(...args);
   }}).catch(()=>({failed:true}));
  });
  await expect.poll(()=>page.evaluate(()=>window.__noorPreparationFetches),{timeout:10000}).toBe(1);
  await peer.evaluate(async()=>{
   const {prepareTilawaResources}=await import('./recitation-v251-prep.mjs');
   window.__noorPeerFetches=0;
   window.__noorPeerPreparation=prepareTilawaResources({baseURL:document.baseURI,fetchImpl:()=>{
    window.__noorPeerFetches++;
    throw Error('duplicate download');
   }}).catch(()=>({failed:true}));
  });
  await expect.poll(()=>page.evaluate(async()=>{
   const {PREPARATION_LOCK}=await import('./recitation-v251-prep.mjs');
   const state=await navigator.locks.query();
   return state.held.some(lock=>lock.name===PREPARATION_LOCK)&&state.pending.some(lock=>lock.name===PREPARATION_LOCK);
  }),{timeout:10000}).toBe(true);
  await page.evaluate(()=>window.__noorReleasePreparation());
  const [result,peerResult]=await Promise.all([page.evaluate(()=>window.__noorPreparation),peer.evaluate(()=>window.__noorPeerPreparation)]);
  expect(result).toEqual({modelCached:true,runtimeCached:true,bytes:65721577});
  expect(peerResult).toEqual(result);
  expect(await page.evaluate(()=>window.__noorPreparationFetches)).toBe(5);
  expect(await peer.evaluate(()=>window.__noorPeerFetches)).toBe(0);
  prepared={...baseline,...await page.evaluate(async()=>{
   const {RUNTIME_CACHE,RUNTIME_RESOURCES,checkTilawaResources}=await import('./recitation-v251-prep.mjs');
   const audit=await checkTilawaResources({baseURL:document.baseURI});
   const cache=await caches.open(RUNTIME_CACHE);
   const keys=(await cache.keys()).map(r=>new URL(r.url).pathname).sort();
   return {audit,keys,expected:RUNTIME_RESOURCES.map(r=>'/'+r.path).sort()};
  }),result};
 }finally{
  await page.evaluate(()=>window.__noorReleasePreparation?.()).catch(()=>{});
  await peer.close();
 }
 expect(prepared.before).toBe(false);
 expect(prepared.versePage).toBe(42);
 expect(prepared.referenceAudit).toEqual({total:6,verified:1,missing:5,invalid:0,bytes:8517268});
 expect(referenceRequests).toBe(1);
 if(candidate)expect(await page.evaluate(()=>window.__noorConnectViolations)).toEqual([]);
 expect(prepared.result).toEqual({modelCached:true,runtimeCached:true,bytes:65721577});
 expect(prepared.audit).toEqual({total:6,verified:6,missing:0,invalid:0,bytes:65721577});
 expect(prepared.keys).toEqual(prepared.expected);
 // A device can report online although a request never completes. Simulate
 // a non-cooperative API bridge while retaining the actual prepared cache.
 await page.locator('.noor-quick button').first().click();
 await expect(page.locator('#self-training')).toBeVisible();
 await page.locator('#recite-go-memorize').click();
 await page.evaluate(()=>{
  const original=window.fetch;
  window.__noorRestoreApiFetch=()=>{window.fetch=original;};
  window.__noorHungPractice={called:0,aborted:0};
  window.fetch=(input,options)=>{
   if(String(input).endsWith('/v1/surah/113/ar.alafasy')){
    window.__noorHungPractice.called++;
    options?.signal?.addEventListener('abort',()=>window.__noorHungPractice.aborted++,{once:true});
    return new Promise(()=>{});
   }
   return original(input,options);
  };
 });
 try{
  await page.locator('#practice-surah').selectOption('113');
  await expect(page.locator('#practice-status')).toContainText(/Hafs/,{timeout:20000});
  await expect(page.locator('#practice-jump-verse')).toHaveAttribute('max','5');
  expect(await page.evaluate(()=>window.__noorHungPractice)).toEqual({called:1,aborted:1});
  expect(await page.evaluate(()=>localStorage.getItem('deen-practice-surah-113'))).toBeNull();
  expect(referenceRequests).toBe(1);
 }finally{await page.evaluate(()=>window.__noorRestoreApiFetch());}
 // Close the original document, avoiding a success from the JS module map.
 await page.close();
 networkCut=true;
 await context.setOffline(true);
 const offline=await context.newPage();
 const offlineResponse=await offline.goto(origin+'/vision.html');
 if(candidate)expect(offlineResponse.headers()['content-security-policy']).toBe(candidateHeader());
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
 // This surah has never been fetched from the external practice API.
 // The actual practice UI should use the pinned, prepared Hafs reference.
 await offline.locator('.noor-quick button').first().click();
 await expect(offline.locator('#self-training')).toBeVisible();
 await offline.locator('#recite-go-memorize').click();
 expect(await offline.evaluate(()=>localStorage.getItem('deen-practice-surah-114'))).toBeNull();
 await offline.locator('#practice-surah').selectOption('114');
 await expect(offline.locator('#practice-status')).toContainText(/Hafs/,{timeout:15000});
 await expect(offline.locator('#practice-jump-verse')).toHaveAttribute('max','6');
 await expect(offline.locator('#practice-page-count')).toContainText('604 / 604');
 expect(await offline.evaluate(()=>Array.from({length:6},(_,i)=>window.deenTilawaWordCount(114,i+1)))).toEqual([4,2,2,4,5,3]);
 expect(await offline.evaluate(()=>localStorage.getItem('deen-practice-surah-114'))).toBeNull();
 expect(referenceRequests).toBe(1);
 if(candidate)expect(await offline.evaluate(()=>window.__noorConnectViolations)).toEqual([]);
 // The page route must independently block the uncached probe; successful
 // SDK/WASM imports above are served by the active worker, not a live route.
 expect(blocked.some(url=>url.includes('/tilawa-offline-network-probe.json?fresh='))).toBe(true);
});

// Real pinned WASM and models; synthetic sound, so no recognition claim. A
// reused engine must behave exactly like a fresh one: no carried-over state.
test('the real engine gives identical events when reused after another session',async({page})=>{
 test.setTimeout(120000);
 await page.addInitScript(()=>sessionStorage.setItem('deen-opening-shown','1'));
 await page.goto('/vision.html');
 const result=await page.evaluate(async()=>{
  const {createTilawa}=await import('./vendor/tilawa/v251/tilawa.mjs');
  const {RecitationCapture,RecitationEngineKeeper}=await import('./recitation-capture.mjs');
  const keeper=new RecitationEngineKeeper();let created=0,noise=1;
  const sound=(f0,seconds)=>Float32Array.from({length:16000*seconds},(_,i)=>{
   const t=i/16000;noise=noise*16807%2147483647;let v=0;
   for(let h=1;h<24;h++){const f=h*f0,formant=500+300*Math.sin(2*Math.PI*1.5*t);v+=Math.sin(2*Math.PI*f*t)*Math.exp(-(((f-formant)/400)**2))+.4*Math.sin(2*Math.PI*f*t)*Math.exp(-(((f-1500)/300)**2));}
   return .15*v*(Math.sin(2*Math.PI*3*t)>-.6?1:0)+.01*(noise/2147483647-.5);
  });
  const probe=sound(130,6),other=sound(210,4);
  const attempt=async(own,samples)=>{
   const capture=new RecitationCapture({engineKeeper:own,nativeBridge:null}),events=[];
   await capture.load(signal=>{created++;return createTilawa({signal});});
   const engine=capture.engine,session=capture.session=engine.startFreeRecitation({pronunciation:true});
   capture.unsubscribe=session.subscribe(e=>events.push(e));
   for(let i=0;i<samples.length;i+=1600)await session.pushAudio(samples.slice(i,i+1600),16000);
   await capture.close();
   return {events:JSON.stringify(events),count:events.length,engine,state:session.state};
  };
  const fresh=await attempt(keeper,probe),between=await attempt(keeper,other),reused=await attempt(keeper,probe);
  const holding=keeper.holding;await keeper.release();
  let refused=false;try{reused.engine.startFreeRecitation();}catch{refused=true;}
  return {created,holding,after:keeper.holding,refused,same:fresh.events===reused.events,differs:between.events!==fresh.events,count:fresh.count,
   sameEngine:fresh.engine===reused.engine,states:[fresh.state,between.state,reused.state]};
 });
 expect(result).toMatchObject({created:1,holding:true,after:false,refused:true,same:true,differs:true,sameEngine:true,states:['disposed','disposed','disposed']});
 expect(result.count).toBeGreaterThan(1);
});

// Compare instance creation vs retained-instance startup without a mic.
// No performance assertion: CI machine scheduling is not phone evidence.
test('measure three fresh and retained real engine startup pairs',async({page,context,baseURL})=>{
 test.setTimeout(180000);
 const origin=new URL(baseURL).origin;
 await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 await page.goto('/privacy-policy.html');
 const report=await page.evaluate(async()=>{
  const {createTilawa}=await import('./vendor/tilawa/v251/tilawa.mjs');
  const {runEngineTimingProbe}=await import('./scripts/recitation-engine-timing.mjs');
  return runEngineTimingProbe({createEngine:signal=>createTilawa({signal})});
 });
 expect(report).toMatchObject({version:1,source:'synthetic_model_session_startup',coldNetworkDownloadMeasured:false,
  microphoneMeasured:false,physicalDeviceMeasured:false,acousticAccuracyVerified:false});
 expect(report.trials).toHaveLength(3);
 console.log('NOOR_ENGINE_TIMING '+JSON.stringify(report));
});
