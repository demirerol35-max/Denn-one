import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {QURAN_API,QURAN_TEXT_CACHE,MAX_SAVED_SURAHS,TRANSLATIONS,validateQuranEdition,validateQuranCatalogue,fetchQuranJSON,createSavedSurah,saveSurahOffline,readSurahOffline,listSavedSurahs,deleteSurahOffline} from '../quran-offline.mjs';

function storage() {
 const data=new Map(),cache={
  async put(key,response){data.set(new URL(key.url||key,'https://example.org/Denn-one/').href,response.clone())},
  async match(key){return data.get(new URL(key.url||key,'https://example.org/Denn-one/').href)?.clone()},
  async delete(key){return data.delete(new URL(key.url||key,'https://example.org/Denn-one/').href)},
  async keys(){return [...data.keys()].map(url=>({url}))}
 };
 return {cache,data,async open(){return cache}};
}
const edition=(surah,identifier,count=4)=>({number:surah,numberOfAyahs:count,englishName:'Test fixture',edition:{identifier,englishName:'Fixture author'},ayahs:Array.from({length:count},(_,i)=>({numberInSurah:i+1,text:'Fixture only — '+identifier+' '+i,audio:'https://cdn.islamic.network/quran/audio/128/ar.alafasy/'+(i+1)+'.mp3'}))});
const record=(surah=112,language='fr')=>createSavedSurah({surah,language,arabic:edition(surah,'ar.alafasy'),transliteration:edition(surah,'en.transliteration'),translation:edition(surah,TRANSLATIONS[language])});

test('explicit save restores exact text and source attribution without downloading audio',async()=>{
 const cacheStorage=storage(),original=record();original.arabic.ayahs[0].text='  نصٌّ تجريبيٌّ  ';
 assert.equal(await readSurahOffline(112,'fr',{cacheStorage}),null);
 await saveSurahOffline(original,{cacheStorage});
 const copy=await readSurahOffline(112,'fr',{cacheStorage});
 assert.deepEqual(copy.record,original);assert.ok(copy.bytes>0);
 assert.equal(copy.record.translation.edition.englishName,'Fixture author');
 assert.equal((await listSavedSurahs({cacheStorage})).length,1);
 assert.equal(cacheStorage.data.size,1,'Only one JSON copy, no audio assets');
});

test('surahs and translation languages remain separate; deleting one preserves the others',async()=>{
 const cacheStorage=storage();
 for(const [n,lang] of [[112,'fr'],[112,'tr'],[113,'fr']])await saveSurahOffline(record(n,lang),{cacheStorage});
 assert.equal((await readSurahOffline(112,'tr',{cacheStorage})).record.translation.edition.identifier,'tr.diyanet');
 assert.equal(await readSurahOffline(112,'de',{cacheStorage}),null);
 await deleteSurahOffline(112,'fr',{cacheStorage});
 assert.equal(await readSurahOffline(112,'fr',{cacheStorage}),null);
 assert.equal((await listSavedSurahs({cacheStorage})).length,2);
});

test('rejects partial, reordered, wrong-surah or wrong-language responses before saving',async()=>{
 const cases=[d=>d.ayahs.pop(),d=>d.ayahs.reverse(),d=>d.number=113,d=>d.numberOfAyahs=7,d=>d.edition.identifier='en.sahih',d=>d.ayahs[0].text=''];
 for(const mutate of cases){const input=record();mutate(input.translation);assert.throws(()=>createSavedSurah(input))}
 const input=record();input.arabic.edition.identifier='ar.warsh';assert.throws(()=>createSavedSurah(input));
 for(const surah of [0,115,1.5,'112'])assert.throws(()=>record(surah));
 for(const language of ['ar','__proto__','constructor'])assert.throws(()=>record(112,language));
});

test('cached corruption and a validly hashed but unsupported record are never displayed',async()=>{
 const cacheStorage=storage(),destination='./quran-offline/surah-112-fr.json';
 await saveSurahOffline(record(),{cacheStorage});
 const envelope=await (await cacheStorage.cache.match(destination)).json();
 envelope.payload=envelope.payload.replace('Fixture only','Changed text');
 await cacheStorage.cache.put(destination,Response.json(envelope));
 assert.equal(await readSurahOffline(112,'fr',{cacheStorage}),null);
 assert.equal((await listSavedSurahs({cacheStorage}))[0].valid,false);
 for(const extra of [{version:2},{source:'https://other.example'},{surah:113},{language:'tr'}]){
  const payload=JSON.stringify({...record(),...extra});
  await cacheStorage.cache.put(destination,Response.json({payload,sha256:createHash('sha256').update(payload).digest('hex')}));
  assert.equal(await readSurahOffline(112,'fr',{cacheStorage}),null);
 }
 await deleteSurahOffline(112,'fr',{cacheStorage});assert.equal(cacheStorage.data.size,0);
});

test('a full library never silently evicts a saved surah, but permits replacing one',async()=>{
 const cacheStorage=storage();
 await Promise.all(Array.from({length:MAX_SAVED_SURAHS},(_,i)=>saveSurahOffline(record(i+1),{cacheStorage})));
 await assert.rejects(saveSurahOffline(record(30),{cacheStorage}),/limit/);
 const updated=record(1);updated.arabic.ayahs[0].text='Updated fixture';
 await saveSurahOffline(updated,{cacheStorage});
 assert.equal((await readSurahOffline(1,'fr',{cacheStorage})).record.arabic.ayahs[0].text,'Updated fixture');
 assert.equal((await listSavedSurahs({cacheStorage})).length,MAX_SAVED_SURAHS);
});

test('a failed write preserves the previous copy and subsequent writes can recover',async()=>{
 const cacheStorage=storage();await saveSurahOffline(record(),{cacheStorage});
 const put=cacheStorage.cache.put;cacheStorage.cache.put=async()=>{throw new DOMException('Full','QuotaExceededError')};
 await assert.rejects(saveSurahOffline(record(),{cacheStorage}),{name:'QuotaExceededError'});
 assert.ok(await readSurahOffline(112,'fr',{cacheStorage}));
 cacheStorage.cache.put=put;await deleteSurahOffline(112,'fr',{cacheStorage});await saveSurahOffline(record(),{cacheStorage});
 assert.ok(await readSurahOffline(112,'fr',{cacheStorage}));
});

test('unavailable storage returns no offline copy and reports save/list failures',async()=>{
 const cacheStorage={async open(){throw Error('Storage blocked')}};
 assert.equal(await readSurahOffline(112,'fr',{cacheStorage}),null);
 await assert.rejects(saveSurahOffline(record(),{cacheStorage}));
 await assert.rejects(listSavedSurahs({cacheStorage}));
});

test('does not retain unexpected fields or unsafe audio URLs',()=>{
 const input=edition(112,'ar.alafasy');input.secret='private';
 for(const audio of ['javascript:alert(1)','http://cdn.islamic.network/test','https://user:pass@cdn.islamic.network/test','https://other.example/test']){
  input.ayahs[0].audio=audio;const clean=validateQuranEdition(input,112,'ar.alafasy');
  assert.equal(clean.ayahs[0].audio,undefined);assert.equal(clean.secret,undefined);
 }
});

test('API requests include the response-body timeout and propagate cancellation',async()=>{
 const fetcher=async(url,{signal})=>({ok:true,json:()=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))});
 await assert.rejects(fetchQuranJSON('/meta',{fetcher,timeoutMs:10}),{name:'TimeoutError'});
 const controller=new AbortController();controller.abort();let fetched=false;
 await assert.rejects(fetchQuranJSON('/meta',{signal:controller.signal,fetcher:async()=>{fetched=true}}),{name:'AbortError'});
 assert.equal(fetched,false);
 assert.deepEqual(await fetchQuranJSON('/meta',{fetcher:async url=>{assert.equal(url,QURAN_API+'/meta');return Response.json({code:200,data:{ok:true}})}}),{ok:true});
});

test('catalogue accepts only the complete sequential list and ignores extra fields',()=>{
 const list=Array.from({length:114},(_,i)=>({number:i+1,englishName:'Fixture',name:'اختبار',secret:'ignored'}));
 assert.equal(validateQuranCatalogue(list)[0].secret,undefined);
 assert.throws(()=>validateQuranCatalogue(list.slice(1)));
 list[1].number=1;assert.throws(()=>validateQuranCatalogue(list));
});


test('API path guard permits only supported surahs and text editions',async()=>{
 const calls=[];
 const fetcher=async url=>{calls.push(url);return Response.json({code:200,data:{ok:true}})};
 for(const path of ['/surah/1/ar.alafasy','/surah/114/en.transliteration','/surah/112/fr.hamidullah','/surah/2/tr.diyanet']){
  assert.deepEqual(await fetchQuranJSON(path,{fetcher}),{ok:true});
 }
 assert.equal(calls.length,4);
 for(const path of ['/surah/0/ar.alafasy','/surah/115/ar.alafasy','/surah/1/evil.edition','/surah/1/ar.warsh','/surah/1/fr.hamidullah?extra=1','/surah/001/fr.hamidullah']){
  await assert.rejects(fetchQuranJSON(path,{fetcher}),/Invalid API path/);
 }
 assert.equal(calls.length,4,'Rejected paths must never reach the network');
});


test('deadline rejects stalled fetch adapters and JSON parsers that ignore abort',async()=>{
 const never=()=>new Promise(()=>{});
 await assert.rejects(fetchQuranJSON('/meta',{fetcher:never,timeoutMs:15}),{name:'TimeoutError'});
 await assert.rejects(fetchQuranJSON('/meta',{fetcher:async()=>({ok:true,json:never}),timeoutMs:15}),{name:'TimeoutError'});
});


test('manual cancellation settles even when the fetch adapter ignores AbortSignal',async()=>{
 const controller=new AbortController();
 const pending=fetchQuranJSON('/meta',{fetcher:()=>new Promise(()=>{}),signal:controller.signal,timeoutMs:1000});
 controller.abort();
 await assert.rejects(pending,{name:'AbortError'});
});

test('invalid request timeouts are rejected before any network activity',async()=>{
 let calls=0;
 for(const timeoutMs of [0,-1,NaN,Infinity,1.5,60001]){
  await assert.rejects(fetchQuranJSON('/meta',{timeoutMs,fetcher:()=>{calls++;throw Error('Unexpected network call')}}),/Invalid timeout/);
 }
 assert.equal(calls,0);
});


test('service worker activation preserves offline Quran text caches',async()=>{
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 assert.match(worker,/key\.startsWith\('deen-one-shell-'\)/);
 assert.doesNotMatch(worker,/key\.startsWith\('deen-one-'\)/);
 assert.equal(QURAN_TEXT_CACHE,'deen-quran-text-v1');
 assert.equal(QURAN_TEXT_CACHE.startsWith('deen-one-shell-'),false);
});


test('service worker activation deletes old shells but retains saved Quran and unrelated caches',async()=>{
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 const currentShell=worker.match(/const CACHE = '([^']+)'/)[1];
 const names=['deen-one-shell-legacy',currentShell,QURAN_TEXT_CACHE,'other-app-cache'];
 const removed=[];
 const handlers={};
 let claimed=false;
 const self={
  registration:{scope:'https://example.org/Denn-one/'},
  location:{origin:'https://example.org'},
  clients:{claim:async()=>{claimed=true;}},
  addEventListener:(name,handler)=>{handlers[name]=handler;}
 };
 const caches={keys:async()=>names,delete:async(name)=>{removed.push(name);return true;}};
 runInNewContext(worker,{self,caches,URL,Request,Response,console,Date,Set,Promise});
 let completion;
 handlers.activate({waitUntil:(promise)=>{completion=promise;}});
 await completion;
 assert.deepEqual(removed,['deen-one-shell-legacy']);
 assert.equal(claimed,true);
});


test('prayer push accepts only timely known prayers and suppresses duplicate alerts',async()=>{
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 const handlers={};
 const shown=[];
 const now=Date.now();
 const self={
  registration:{scope:'https://example.org/Denn-one/',getNotifications:async()=>shown.map(n=>({tag:n.options.tag})).filter(n=>n.tag===currentTag),showNotification:async(title,options)=>shown.push({title,options})},
  location:{origin:'https://example.org'},
  clients:{claim:async()=>{}},
  addEventListener:(name,handler)=>{handlers[name]=handler;}
 };
 const caches={keys:async()=>[],delete:async()=>true};
 runInNewContext(worker,{self,caches,URL,Request,Response,console,Date,Set,Promise});
 let currentTag='';
 async function send(payload){
  currentTag='deen-one-prayer-'+payload.prayer+'-'+payload.scheduledAt;
  let done;
  handlers.push({data:{json:()=>payload},waitUntil:p=>{done=p;}});
  await done;
 }
 await send({type:'prayer',prayer:'Fajr',lang:'fr',scheduledAt:now-1000});
 assert.equal(shown.length,1);
 assert.match(shown[0].title,/Fajr/);
 await send({type:'prayer',prayer:'Fajr',lang:'fr',scheduledAt:now-1000});
 assert.equal(shown.length,1);
 await send({type:'prayer',prayer:'Fajr',scheduledAt:now-11*60*1000});
 await send({type:'prayer',prayer:'Fajr',scheduledAt:now+60*1000});
 await send({type:'prayer',prayer:'Unknown',scheduledAt:now});
 await send({type:'other',prayer:'Isha',scheduledAt:now});
 assert.equal(shown.length,1);
});


test('notification tap opens prayer screen, never an untrusted payload URL',async()=>{
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 const handlers={};
 const opened=[];
 const self={
  registration:{scope:'https://example.org/Denn-one/'},
  location:{origin:'https://example.org'},
  clients:{claim:async()=>{},matchAll:async()=>[],openWindow:async url=>{opened.push(url);}},
  addEventListener:(name,handler)=>{handlers[name]=handler;}
 };
 runInNewContext(worker,{self,caches:{keys:async()=>[]},URL,Request,Response,console,Date,Set,Promise});
 async function click(notification){
  let closed=false,done;
  handlers.notificationclick({notification:{...notification,close:()=>{closed=true;}},waitUntil:p=>{done=p;}});
  await done;
  assert.equal(closed,true);
 }
 await click({tag:'deen-one-prayer-Isha-123',data:{kind:'prayer',url:'https://attacker.example/'}});
 assert.equal(opened[0],'https://example.org/Denn-one/vision.html#prayer');
 await click({tag:'unrelated-alert',data:{url:'https://attacker.example/'}});
 assert.equal(opened[1],'https://example.org/Denn-one/vision.html#home');
});


test('notification tap reuses an open Deen One window and navigates to prayer',async()=>{
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 const handlers={};
 let navigated='',focused=0,opened=0;
 const existing={url:'https://example.org/Denn-one/vision.html#home',navigate:async url=>{navigated=url;return {focus:async()=>{focused++;}};},focus:async()=>{focused++;}};
 const self={registration:{scope:'https://example.org/Denn-one/'},location:{origin:'https://example.org'},clients:{claim:async()=>{},matchAll:async()=>[existing],openWindow:async()=>{opened++;}},addEventListener:(name,handler)=>{handlers[name]=handler;}};
 runInNewContext(worker,{self,caches:{keys:async()=>[]},URL,Request,Response,console,Date,Set,Promise});
 let done;
 handlers.notificationclick({notification:{tag:'deen-one-prayer-Fajr-123',data:{kind:'prayer'},close:()=>{}},waitUntil:p=>{done=p;}});
 await done;
 assert.equal(navigated,'https://example.org/Denn-one/vision.html#prayer');
 assert.equal(focused,1);
 assert.equal(opened,0);
});


test('simultaneous duplicate prayer pushes display only one alert',async()=>{
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 const handlers={};
 let displays=0;
 let release;
 const gate=new Promise(resolve=>{release=resolve;});
 const self={registration:{scope:'https://example.org/Denn-one/',getNotifications:async()=>[],showNotification:async()=>{displays++;await gate;}},location:{origin:'https://example.org'},clients:{claim:async()=>{}},addEventListener:(name,handler)=>{handlers[name]=handler;}};
 runInNewContext(worker,{self,caches:{keys:async()=>[]},URL,Request,Response,console,Date,Set,Promise});
 const data={type:'prayer',prayer:'Isha',lang:'en',scheduledAt:Date.now()-1000};
 function send(){let done;handlers.push({data:{json:()=>data},waitUntil:p=>{done=p;}});return done;}
 const first=send(),second=send();
 release();
 await Promise.all([first,second]);
 assert.equal(displays,1);
});


test('failed notification display releases duplicate guard for retry',async()=>{
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 const handlers={};
 let attempts=0;
 const self={registration:{scope:'https://example.org/Denn-one/',getNotifications:async()=>[],showNotification:async()=>{attempts++;if(attempts===1)throw Error('Temporary notification failure');}},location:{origin:'https://example.org'},clients:{claim:async()=>{}},addEventListener:(name,handler)=>{handlers[name]=handler;}};
 runInNewContext(worker,{self,caches:{keys:async()=>[]},URL,Request,Response,console,Date,Set,Promise});
 const payload={type:'prayer',prayer:'Asr',lang:'fr',scheduledAt:Date.now()-1000};
 function send(){let pending;handlers.push({data:{json:()=>payload},waitUntil:p=>{pending=p;}});return pending;}
 await assert.rejects(send(),/Temporary notification failure/);
 await send();
 assert.equal(attempts,2,'A failed display must not block a later delivery');
});
