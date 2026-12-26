const {test,expect}=require('@playwright/test');
const {candidateHeader,networkOrigin}=require('../scripts/csp-network-policy.cjs');
const {silentAudio,audioResponse}=require('./fixtures/csp-silent-audio.cjs');
const QURAN='https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3';
const DUA='https://audio.opendua.org/hisn/v0.0.3/OD-001.mp3';
const AZAN='https://commons.wikimedia.org/wiki/Special:Redirect/file/Azan.ogg';

// The exact product URLs receive locally generated silence. No real recording,
// microphone, account, remote request, or successful decoding is mocked.
async function isolate(context,baseURL){
 const origin=new URL(baseURL).origin;
 const observed={quran:{fetch:0,media:0},dua:{fetch:0,media:0},adhan:{fetch:0,media:0}};
 let offline=false,offlineMediaRequests=0;
 const known=new Map([[QURAN,'quran'],[DUA,'dua'],[AZAN,'adhan']]);
 await context.route('**/*',async route=>{
  const request=route.request(),url=request.url(),kind=known.get(url);
  if(kind&&offline){offlineMediaRequests++;return route.abort('internetdisconnected');}
  if(networkOrigin(url)===origin)return offline?route.abort('internetdisconnected'):route.continue();
  if(!kind)return route.abort();
  if(request.method()==='OPTIONS')return route.fulfill({status:204,headers:{
   'access-control-allow-origin':'*','access-control-allow-methods':'GET, OPTIONS','access-control-allow-headers':'range'
  }});
  const type=request.resourceType();if(type==='fetch'||type==='media')observed[kind][type]++;
  return route.fulfill(audioResponse(request.headers().range));
 });
 await context.addInitScript(()=>{
  sessionStorage.setItem('deen-opening-seen','1');sessionStorage.setItem('deen-opening-shown','1');
  localStorage.setItem('deen-app-language','fr');
  window.__noorMediaViolations=[];
  document.addEventListener('securitypolicyviolation',event=>{
   if(!['connect-src','media-src'].includes(event.effectiveDirective))return;
   let origin='non-network';try{origin=new URL(event.blockedURI).origin;}catch{}
   window.__noorMediaViolations.push([event.effectiveDirective,origin]);
  });
 });
 return {observed,cut:()=>{offline=true;},offlineRequests:()=>offlineMediaRequests};
}
async function openCandidate(page,baseURL){
 const response=await page.goto(new URL('/vision.html',baseURL).href);
 expect(response.headers()['content-security-policy']).toBe(candidateHeader());
 await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller)),{timeout:20000}).toBe(true);
}
// Exercise production download/cache and player modules. The button supplies an
// actual browser user gesture; Audio.play and the MP3 decoder remain native.
async function installProbe(page){
 await page.evaluate(async({quranURL,duaURL})=>{
  const q=await import('./quran-audio.mjs'),d=await import('./duas-audio.mjs');
  const ref='bukhari:6325-wake';
  if(d.duaRecording(ref).url!==duaURL)throw Error('Dua source changed');
  const queue={surah:1,title:'Synthetic silent transport probe',reciter:'ar.alafasy',tracks:[{verse:1,url:quranURL}]};
  const realAudio=()=>{const audio=new Audio();audio.muted=true;return audio;};
  const player=new q.WebQuranPlayer({audioFactory:realAudio});
  let dua=null,blobURL=null;
  function stop(){
   player.stop();
   if(dua){dua.pause();dua.removeAttribute('src');dua.load();dua=null;}
   if(blobURL){URL.revokeObjectURL(blobURL);blobURL=null;}
  }
  async function start(mode){
   stop();
   if(mode==='quran'){await player.load(queue);return;}
   const blob=await d.savedDuaAudio(ref);
   if(mode==='dua-offline'&&!blob)throw Error('Missing local dua audio');
   if(blob)blobURL=URL.createObjectURL(blob);
   dua=realAudio();dua.src=blobURL||duaURL;await dua.play();
  }
  const probe={mode:'quran',pending:null,stop,
   state(){const audio=probe.mode==='quran'?player.audio:dua;return audio?{
    paused:audio.paused,position:audio.currentTime,protocol:new URL(audio.src).protocol,error:audio.error?.code||null
   }:null;},
   async download(){
    await q.downloadAudio(queue);const blob=await d.downloadDuaAudio(ref);
    const cache=await caches.open(q.AUDIO_CACHE),entry=await cache.match(quranURL);
    return {quran:(await entry.arrayBuffer()).byteLength,dua:blob.size};
   }
  };
  window.__noorMediaProbe=probe;
  const button=document.createElement('button');button.id='noor-csp-media-probe';button.type='button';
  button.textContent='Test silent media';button.style.cssText='position:fixed;top:8px;left:8px;z-index:2147483647';
  button.addEventListener('click',()=>{probe.pending=start(probe.mode).then(()=>true,()=>false);});
  document.body.append(button);
 },{quranURL:QURAN,duaURL:DUA});
}
async function play(page,mode,protocol){
 await page.evaluate(mode=>{window.__noorMediaProbe.mode=mode;},mode);
 await page.locator('#noor-csp-media-probe').click();
 expect(await page.evaluate(()=>window.__noorMediaProbe.pending)).toBe(true);
 await expect.poll(()=>page.evaluate(()=>window.__noorMediaProbe.state()),{timeout:10000}).toMatchObject({
  paused:false,position:expect.any(Number),protocol,error:null
 });
 await expect.poll(()=>page.evaluate(()=>window.__noorMediaProbe.state()?.position||0),{timeout:10000}).toBeGreaterThan(.1);
 await page.evaluate(()=>window.__noorMediaProbe.stop());
}

test('candidate permits real silent Quran and dua media, explicit downloads and fresh offline blob playback',async({page,context,baseURL})=>{
 test.setTimeout(90000);
 const network=await isolate(context,baseURL);
 await openCandidate(page,baseURL);
 await installProbe(page);
 await play(page,'quran','https:');await play(page,'dua','https:');
 expect(network.observed.quran.media).toBeGreaterThan(0);
 expect(network.observed.dua.media).toBeGreaterThan(0);
 expect(await page.evaluate(()=>window.__noorMediaProbe.download())).toEqual({quran:silentAudio.length,dua:silentAudio.length});
 expect(network.observed.quran.fetch).toBe(1);expect(network.observed.dua.fetch).toBe(1);
 expect(await page.evaluate(()=>window.__noorMediaViolations)).toEqual([]);
 await page.close();
 network.cut();await context.setOffline(true);
 const offline=await context.newPage();await openCandidate(offline,baseURL);await installProbe(offline);
 await play(offline,'quran','blob:');await play(offline,'dua-offline','blob:');
 expect(network.offlineRequests()).toBe(0);
 expect(await offline.evaluate(()=>window.__noorMediaViolations)).toEqual([]);
});

test('Adhan preview uses native media without adding Wikimedia to connect-src',async({page,context,baseURL})=>{
 test.setTimeout(60000);
 const network=await isolate(context,baseURL);
 // Observe native play calls without replacing their result or media state.
 await context.addInitScript(()=>{
  const play=HTMLMediaElement.prototype.play;
  window.__noorPlayed=[];
  HTMLMediaElement.prototype.play=function(...args){window.__noorPlayed.push(this);return play.apply(this,args);};
 });
 await openCandidate(page,baseURL);
 await page.locator('[data-tab="settings"]').first().evaluate(button=>button.click());
 await page.locator('#adhan-voice-choice').selectOption('voice-azan');
 const button=page.locator('#adhan-test-sound');
 await button.click();
 await expect.poll(()=>page.evaluate(url=>window.__noorPlayed.find(audio=>audio.src===url)?.currentTime||0,AZAN),{timeout:10000}).toBeGreaterThan(.1);
 expect(network.observed.adhan.media).toBeGreaterThan(0);
 expect(network.observed.adhan.fetch).toBe(0);
 await button.click();
 await expect.poll(()=>page.evaluate(()=>window.__noorPlayed.every(audio=>audio.paused))).toBe(true);
 expect(await page.evaluate(()=>window.__noorMediaViolations)).toEqual([]);
});
