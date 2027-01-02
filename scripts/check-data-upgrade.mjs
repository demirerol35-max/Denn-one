// Opens an older copy of the application, stores the data a user would have, then
// serves the new one at the same address in the same browser profile and compares.
//   node scripts/check-data-upgrade.mjs <folder of the older version> [folder of the new one]
// Invented data only, local pages only. It does not replace an installation on a phone.
import http from 'node:http';
import {createReadStream,statSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,join,extname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('@playwright/test');
const [older,newer=fileURLToPath(new URL('../',import.meta.url))]=process.argv.slice(2).map(x=>resolve(x));
if(!older)throw Error('Folder of the older version expected');
const TYPES={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.wasm':'application/wasm','.webmanifest':'application/manifest+json'};
let root=older;
const server=http.createServer((req,res)=>{
 const file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));
 try{if(!file.startsWith(root)||!statSync(file).isFile())throw 0;res.writeHead(200,{'content-type':TYPES[extname(file)]??'application/octet-stream','cache-control':'no-store'});createReadStream(file).pipe(res)}catch{res.writeHead(404).end()}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port,profile=mkdtempSync(join(tmpdir(),'noor-upgrade-'));
const launch=()=>chromium.launchPersistentContext(profile,{executablePath:process.env.MUSHAF_BROWSER_EXECUTABLE,viewport:{width:390,height:844},args:['--disable-background-networking']});
let context=await launch(),page;
const problems=[],errors=[];
try{
 const start=async()=>{
  await context.addInitScript(()=>{sessionStorage.setItem('deen-opening-seen','1');sessionStorage.setItem('deen-opening-shown','1')});
  page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.route(u=>u.origin!==origin,r=>r.abort());
 };
 // The new version takes over once the application has really been closed.
 const restart=async()=>{await context.close();context=await launch();await start();await ready()};
 await start();
 const ready=async()=>{await page.goto(origin+'/vision.html');await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await page.waitForTimeout(1500)};
 const shell=()=>page.evaluate(async()=>(await caches.keys()).filter(k=>k.startsWith('deen-one-shell-')));
 const all=()=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
 await ready();
 await page.evaluate(async()=>{
  const day=n=>{const d=new Date(Date.now()-n*864e5);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
  const set=(k,v)=>localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));
  const core=await import('./recitation-core.mjs'),store=await import('./hafiz-history-storage.mjs');
  for(let n=6;n>=1;n--){
   const now=Date.now()-n*864e5,a=new core.RecitationAttempt({surah:112,counts:[4,2,4,5],mode:'memorization',now,id:'upgrade-'+n});
   for(const [ayah,count] of [[1,4],[2,2],[3,4],[4,5]])for(let word=1;word<=count;word++){const ref={surah:112,ayah,word};a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]})}
   if(!store.saveResult(localStorage,a.finish('completed',now+60000)))throw Error('sample recitation refused');
  }
  set('deen-quran-plan-pages',Array.from({length:120},(_,i)=>i+1));set('deen-quran-plan-start',day(12));set('deen-quran-reading-plan','30');
  set('deen-quran-khatm-history',[{started:day(80),completed:day(50),pages:604}]);
  set('deen-prayer-journal-v1',{[day(1)]:['fajr','isha'],[day(2)]:['dhuhr']});
  set('deen-quran-favorites',[{s:1,a:2}]);set('deen-quran-goal-history',{[day(1)]:5});set('deen-quran-view-position',{s:18,a:3});
  set('deen-prophet-adam-page-v1','4');set('deen-app-language','tr');set('deen-quran-speed','1.25');set('deen-recite-repeat','3');set('noor-recite-mic-v1','1');
  await new Promise((ok,no)=>{const r=indexedDB.open('deen-adhan-audio',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.length)r.result.createObjectStore('audio')};r.onsuccess=()=>{r.result.close();ok()};r.onerror=no});
 });
 await ready();
 const before=await all(),oldShell=await shell();
 const count=()=>page.evaluate(async()=>(await import('./recitation-core.mjs')).readHistory(localStorage).length);
 const sessions=await count();
 root=newer;
 await ready();await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});await page.waitForTimeout(4000);await restart();await restart();
 const after=await all(),newShell=await shell();
 // Only then visit the pages: nothing but the reading position may follow the visit.
 for(const tab of ['quran','home']){const b=page.locator('[data-tab="'+tab+'"]').first();if(await b.count())await b.evaluate(el=>el.click());await page.waitForTimeout(700)}
 const visited=await all();for(const k of Object.keys(before))if(k!=='deen-quran-view-position'&&after[k]===before[k]&&visited[k]!==before[k])after[k]=visited[k];
 for(const [k,v] of Object.entries(before))if(after[k]!==v)problems.push(k+' : '+(after[k]===undefined?'disparu':'modifié')+'\n   avant '+v.slice(0,160)+'\n   après '+String(after[k]).slice(0,160));
 if(await count()!==sessions||sessions!==6)problems.push('séances de récitation : '+sessions+' puis '+await count());
 if(newShell.length!==1||newShell[0]===oldShell[0])problems.push('ancienne version encore en cache : '+newShell);
 const pages=await page.evaluate(async()=>(await import('./khatm-progress.mjs')).readKhatmPages(localStorage)?.length);if(pages!==120)problems.push('pages du Khatm lues : '+pages);
 const calendar=await page.evaluate(async()=>{const m=await import('./hafiz-memory.mjs').catch(()=>null);return m?localStorage.getItem(m.SCHEDULE_KEY):null});if(calendar!==null)problems.push('calendrier classique non conservé : '+calendar);
 if(!(await context.storageState({indexedDB:true})).origins.some(o=>o.indexedDB?.some(d=>d.name==='deen-adhan-audio')))problems.push('base du son d’adhan disparue');
 await context.setOffline(true);await page.reload();await page.waitForTimeout(1000);
 const title=await page.evaluate(()=>!!document.querySelector('[data-tab="quran"]'));if(!title)problems.push('ne s’ouvre pas hors connexion après la mise à jour');
 const added=Object.keys(after).filter(k=>!(k in before));
 console.log(oldShell.join()+' → '+newShell.join()+'\n'+Object.keys(before).length+' valeurs comparées, '+sessions+' séances, '+pages+' pages de Khatm. Nouvelles valeurs : '+(added.join(', ')||'aucune'));
 const own=errors.filter(x=>!/fetch|network|load failed/i.test(x));if(own.length)problems.push('erreurs de page : '+[...new Set(own)].join(' | '));
}finally{await context.close();server.closeAllConnections();server.close();rmSync(profile,{recursive:true,force:true})}
if(problems.length){for(const p of problems)console.error('✗ '+p);process.exitCode=1}else console.log('Aucune donnée perdue.');
