import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadLiveHafsIndex} from '../recitation-live-panel.mjs';
const meta=readFileSync(new URL('../data/recitation-live-page-index.json',import.meta.url));
const ref=readFileSync(new URL('../vendor/tilawa/v251/assets/reference/ref-v3.json',import.meta.url));
const options={baseURL:'https://example.test/vision.html',cacheStorage:null};
const fake=(metaBytes=meta,refBytes=ref)=>{const calls=[];return {calls,fetcher:async url=>{calls.push(url.href);return new Response(url.pathname.endsWith('.json')&&url.pathname.includes('page-index')?metaBytes:refBytes);}};};
test('verified real index and reference loaded from same-origin pinned paths',async()=>{const f=fake();const index=await loadLiveHafsIndex({...options,fetcher:f.fetcher});assert.equal(index.verse(2,255).page,42);assert.equal(index.verse(113,1).page,604);assert.deepEqual(f.calls,['https://example.test/data/recitation-live-page-index.json','https://example.test/vendor/tilawa/v251/assets/reference/ref-v3.json']);});
test('offline prepared model cache is verified and reused without a model fetch',async()=>{const f=fake();const cacheStorage={match:async(url,opt)=>{assert.equal(url,'https://tilawa.models/reference/ref-v3.json');assert.equal(opt.cacheName,'noor-tilawa-v251-models');return new Response(ref);}};assert.equal((await loadLiveHafsIndex({...options,fetcher:f.fetcher,cacheStorage})).verse(1,1).page,1);assert.equal(f.calls.length,1);});
test('corrupt page index or reference is rejected, never rendered',async()=>{const corruptMeta=Buffer.from(meta);corruptMeta[120]^=1;const corruptRef=Buffer.from(ref);corruptRef[120]^=1;await assert.rejects(loadLiveHafsIndex({...options,...fake(corruptMeta)}),/integrity/);await assert.rejects(loadLiveHafsIndex({...options,...fake(meta,corruptRef)}),/integrity/);});
test('bad cached reference falls back only to a newly verified same-origin reference',async()=>{const f=fake();const index=await loadLiveHafsIndex({...options,fetcher:f.fetcher,cacheStorage:{match:async()=>new Response('invalid')}});assert.equal(f.calls.length,2);assert.equal(index.page(604).at(-1).surah,114);});
test('an already-aborted load never requests data',async()=>{const f=fake();const controller=new AbortController();controller.abort();await assert.rejects(loadLiveHafsIndex({...options,...f,signal:controller.signal}),{name:'AbortError'});assert.equal(f.calls.length,0);});
test('free navigation does not consume an armed consented passage trace',async()=>{
 const {armBetaTrace,betaTraceStatus,clearBetaTrace,readBetaTrace}=await import('../recitation-core.mjs');const {LiveMushaf}=await import('../recitation-live-mushaf.mjs');const f=fake();const index=await loadLiveHafsIndex({...options,fetcher:f.fetcher});const live=new LiveMushaf(index);
 try{armBetaTrace();assert.equal(betaTraceStatus(),'armed');assert.equal(live.accept({type:'position',v:1,referenceVersion:'ref-v3',timeMs:1,state:'locked',observed:[{word:{surah:1,ayah:1,word:1},confidence:.9}]}),true);assert.equal(betaTraceStatus(),'armed');assert.equal(readBetaTrace(),null);}finally{clearBetaTrace();}
});

const {loadLiveGraphicManifest,createLiveGraphicReader}=await import('../recitation-live-panel.mjs');
const INDEX='6fb95dd3f1efac75cb188a95ceb8cc41629a2e91c60d6ff6791e49dd4c7c0b65';
const graphicManifest=(fields={})=>({version:1,edition:'hafs',source:'Synthetic test fixture (not Quran)',license:'Test only',reviewed:true,recitationPageIndexSha256:INDEX,pages:Array.from({length:604},(_,i)=>({number:i+1,image:'mushaf-assets/hafs/'+(i+1)+'.png',sha256:'a'.repeat(64)})),...fields});
const fromManifest=manifest=>({cacheStorage:null,fetcher:async()=>new Response(JSON.stringify(manifest))});
test('graphic reader requires reviewed Hafs AND an attestation for the exact text index',async()=>{
 for(const bad of [{reviewed:false},{edition:'warsh'},{recitationPageIndexSha256:undefined},{recitationPageIndexSha256:'b'.repeat(64)},{recitationPageIndexSha256:'invalid'}]){
  await assert.rejects(loadLiveGraphicManifest(fromManifest(graphicManifest(bad))));
 }
 const manifest=await loadLiveGraphicManifest(fromManifest(graphicManifest()));
 assert.equal(manifest.recitationPageIndexSha256,INDEX);assert.equal(manifest.pages[41].number,42);
});
test('ordinary graphic reader remains compatible with its existing manifest schema',async()=>{
 const {validateMushafManifest}=await import('../mushaf.mjs');
 const manifest=validateMushafManifest(graphicManifest({recitationPageIndexSha256:undefined}),'hafs');
 assert.equal(Object.hasOwn(manifest,'recitationPageIndexSha256'),false);
});
function graphicFixture(options={}){
 const states=[],revoked=[],loaded=[];let id=0;
 const reader=createLiveGraphicReader({loadManifest:async()=>graphicManifest(),
  loadPage:async(entry,signal)=>{loaded.push({entry,signal});return {bytes:new Uint8Array([entry.number%256]).buffer};},
  createURL:()=>String(++id),revokeURL:u=>revoked.push(u),decodeImage:async url=>({url}),
  onState:s=>states.push(s),...options});
 return {reader,states,revoked,loaded};
}
test('same page does not load twice; page turn releases the old image, close releases the new one',async()=>{
 const {reader,states,revoked,loaded}=graphicFixture();
 await reader.show(42);await reader.show(42);await reader.show(604);
 assert.deepEqual(loaded.map(x=>x.entry.number),[42,604]);assert.deepEqual(revoked,['1']);
 assert.deepEqual(states.filter(x=>x.state==='ready').map(x=>x.number),[42,604]);
 reader.clear();assert.deepEqual(revoked,['1','2']);assert.equal(states.at(-1).state,'idle');
});
test('late result from cancelled page cannot replace newer page or clear its URL',async()=>{
 let resolveOld,started;
 const oldStarted=new Promise(r=>started=r);
 const f=graphicFixture({decodeImage:url=>url==='1'?new Promise(r=>{resolveOld=r;started();}):Promise.resolve({url})});
 const old=f.reader.show(42);await oldStarted;await f.reader.show(604);
 assert.deepEqual(f.revoked,['1']);resolveOld({url:'1'});await old;
 assert.deepEqual(f.states.filter(x=>x.state==='ready').map(x=>x.number),[604]);assert.deepEqual(f.revoked,['1']);
 f.reader.clear();assert.deepEqual(f.revoked,['1','2']);
});
test('hidden panel cancels outstanding page even if network ignores abort',async()=>{
 let resolvePage,started;const pageStarted=new Promise(r=>started=r);
 const f=graphicFixture({loadPage:(_,signal)=>new Promise(r=>{resolvePage=()=>{assert.equal(signal.aborted,true);r({bytes:new ArrayBuffer(1)});};started();})});
 const pending=f.reader.show(42);await pageStarted;f.reader.clear();resolvePage();await pending;
 assert.deepEqual(f.states.map(s=>s.state),['loading','idle']);assert.deepEqual(f.revoked,[]);
});
test('failure to load or decode leaves no visible image; an explicit retry can recover',async()=>{
 let fail=true;
 const f=graphicFixture({decodeImage:async url=>{if(fail)throw Error('decode failed');return {url};}});
 await f.reader.show(42);assert.equal(f.states.at(-1).state,'unavailable');assert.deepEqual(f.revoked,['1']);
 fail=false;await f.reader.show(42);assert.equal(f.states.at(-1).state,'ready');f.reader.clear();assert.deepEqual(f.revoked,['1','2']);
 const unavailable=graphicFixture({loadManifest:async()=>{throw Error('not reviewed');}});
 await unavailable.reader.show(42);assert.equal(unavailable.states.at(-1).state,'unavailable');assert.equal(unavailable.loaded.length,0);
});

const {handleLiveSearchKeys}=await import('../recitation-live-panel.mjs');
function searchKeysFixture(count,{hidden=false}={}){
 const calls=[];
 const buttons=Array.from({length:count},(_,i)=>({click:()=>calls.push('select:'+i),focus:()=>calls.push('focus:'+i)}));
 const results={hidden,querySelector:()=>buttons[0]??null,querySelectorAll:()=>buttons};
 const press=(key,extra={})=>handleLiveSearchKeys({key,preventDefault:()=>calls.push('prevent'),...extra},results,()=>calls.push('close'));
 return {calls,press};
}
test('Enter on ambiguous search focuses a choice, not an arbitrary verse; exact search still opens',()=>{
 const ambiguous=searchKeysFixture(5);ambiguous.press('Enter');assert.deepEqual(ambiguous.calls,['prevent','focus:0']);
 const exact=searchKeysFixture(1);exact.press('Enter');assert.deepEqual(exact.calls,['prevent','select:0']);
 const empty=searchKeysFixture(0);empty.press('Enter');assert.deepEqual(empty.calls,[]);
 const hidden=searchKeysFixture(1,{hidden:true});hidden.press('Enter');assert.deepEqual(hidden.calls,[]);
 const arrow=searchKeysFixture(2);arrow.press('ArrowDown');arrow.press('Escape');assert.deepEqual(arrow.calls,['prevent','focus:0','prevent','close']);
});
test('composing text with an IME does not navigate or clear an unfinished search',()=>{
 const f=searchKeysFixture(1);
 for(const key of ['Enter','Escape','ArrowDown'])f.press(key,{isComposing:true});
 f.press('Enter',{keyCode:229});
 assert.deepEqual(f.calls,[]);
});

const {createLiveImmersiveDialog,liveImmersiveStage}=await import('../recitation-live-panel.mjs');
test('immersive opening never presents an undetected page, and lost tracking keeps the real last page',async()=>{
 const {LiveMushaf}=await import('../recitation-live-mushaf.mjs');
 const index=await loadLiveHafsIndex({...options,...fake()}),m=new LiveMushaf(index);
 m.browse(604);m.discardSession();
 const stage=()=>liveImmersiveStage(true,true,m.latestVerse);
 assert.equal(stage(),'searching');
 const position=(surah,ayah,timeMs,state='locked')=>({type:'position',v:1,referenceVersion:'ref-v3',timeMs,state,observed:[{word:{surah,ayah,word:1},confidence:.9}]});
 m.accept(position(1,1,1,'lost'));assert.equal(stage(),'searching');
 m.accept(position(2,255,2));assert.equal(stage(),'reading');assert.equal(m.page,42);
 m.accept(position(112,1,3,'ambiguous'));assert.equal(stage(),'reading');assert.equal(m.page,42);
 m.accept(position(112,1,4));assert.equal(m.page,604);
 assert.equal(liveImmersiveStage(false,true,m.latestVerse),null);assert.equal(liveImmersiveStage(true,false,m.latestVerse),null);
 m.discardSession();assert.equal(stage(),'searching');
});
test('immersive dialog uses the same root, cleans up and falls back when modal is unsupported',()=>{
 const parent={},root={parentNode:parent},calls=[];
 const dialog={open:false,append(node){assert.equal(node,root);root.parentNode=this;calls.push('move');},
  before(node){assert.equal(node,root);root.parentNode=parent;calls.push('restore');},
  showModal(){this.open=true;calls.push('open');},close(){this.open=false;calls.push('close');}};
 const view=createLiveImmersiveDialog(dialog,root);
 assert.equal(view.open(),true);assert.equal(view.open(),true);assert.equal(root.parentNode,dialog);assert.equal(view.isOpen(),true);
 view.close();view.close();assert.equal(root.parentNode,parent);assert.deepEqual(calls,['move','open','close','restore']);
 dialog.showModal=()=>{throw Error('not supported');};assert.equal(view.open(),false);assert.equal(root.parentNode,parent);assert.equal(view.isOpen(),false);
 dialog.showModal=undefined;assert.equal(view.open(),false);assert.equal(root.parentNode,parent);
});

const {liveTextScope}=await import('../recitation-live-panel.mjs');
test('lightweight following renders only the accepted verse, even across a same-page chapter change',async()=>{
 const {LiveMushaf}=await import('../recitation-live-mushaf.mjs');
 const index=await loadLiveHafsIndex({...options,...fake()}),m=new LiveMushaf(index);
 const scope=(extra={})=>liveTextScope(index,{lightweight:true,active:true,following:m.follow,page:m.page,latestVerse:m.latestVerse,...extra});
 const event=(surah,ayah,timeMs,state='locked')=>({type:'position',v:1,referenceVersion:'ref-v3',timeMs,state,observed:[{word:{surah,ayah,word:1},confidence:.9}]});
 m.browse(604);m.discardSession();assert.deepEqual(scope(),{kind:'waiting',key:'waiting',verses:[]});
 m.accept(event(1,1,1,'lost'));assert.equal(scope().kind,'waiting');
 m.accept(event(2,255,2));let view=scope();assert.equal(view.kind,'verse');assert.deepEqual(view.verses,[index.verse(2,255)]);
 assert.ok(view.verses.flatMap(v=>v.words).length<index.page(42).flatMap(v=>v.words).length);
 m.accept(event(112,1,3));assert.equal(scope().key,'verse:112:1');assert.equal(m.page,604);
 m.accept(event(113,1,4));assert.equal(scope().key,'verse:113:1');assert.equal(m.page,604);assert.deepEqual(scope().verses,[index.verse(113,1)]);
 m.accept(event(1,1,5,'lost'));assert.equal(scope().key,'verse:113:1');assert.equal(m.position,null);
 m.browseVerse(2,255);assert.equal(scope().kind,'page');assert.deepEqual(scope().verses,index.page(42));
 m.resumeFollow();assert.equal(scope().key,'verse:113:1');assert.deepEqual(scope({active:false}).verses,index.page(604));
 assert.deepEqual(scope({lightweight:false}).verses,index.page(604));
 m.accept(event(1,1,6));assert.equal(scope().key,'verse:1:1');assert.deepEqual(scope().verses,[index.verse(1,1)]);
 m.discardSession();assert.equal(scope().kind,'waiting');
});
test('lightweight scope fails closed if a retained detection is unavailable or inconsistent with the followed page',async()=>{
 const index=await loadLiveHafsIndex({...options,...fake()});
 for(const latestVerse of [null,{surah:113,ayah:6},{surah:2,ayah:255}]){
  assert.deepEqual(liveTextScope(index,{lightweight:true,active:true,following:true,page:604,latestVerse}),{kind:'waiting',key:'waiting',verses:[]});
 }
});

const {wireLiveImmersionControls}=await import('../recitation-live-panel.mjs');
test('selecting immersive while already listening opens immediately; minimize keeps preference and expand reopens',()=>{
 const toggle=new EventTarget(),expand=new EventTarget(),minimize=new EventTarget();let active=true,opened=false;const actions=[];
 toggle.checked=false;
 wireLiveImmersionControls({toggle,expand,minimize,onEnter:()=>{if(!active)return false;opened=true;actions.push('open');return true;},onLeave:restore=>{opened=false;actions.push(restore?'minimize':'close');},onChange:()=>actions.push('render')});
 toggle.checked=true;toggle.dispatchEvent(new Event('change'));assert.equal(opened,true);
 minimize.dispatchEvent(new Event('click'));assert.equal(opened,false);assert.equal(toggle.checked,true);
 expand.dispatchEvent(new Event('click'));assert.equal(opened,true);
 toggle.checked=false;toggle.dispatchEvent(new Event('change'));assert.equal(opened,false);
 expand.dispatchEvent(new Event('click'));assert.equal(opened,false);
 active=false;toggle.checked=true;toggle.dispatchEvent(new Event('change'));assert.equal(opened,false);
 assert.deepEqual(actions,['open','minimize','open','close','render','render']);
});

// Exercise only the actual pinned reference, not a manufactured Quran fixture.
const REF_KEY='https://tilawa.models/reference/ref-v3.json',REF_CACHE='noor-tilawa-v251-models';
function modelCache({initial,open,put}={}){
 let bytes=initial,opens=0,writes=0;
 const cache={
  match:async key=>{assert.equal(key,REF_KEY);return bytes?new Response(bytes):undefined;},
  put:async(key,response)=>{assert.equal(key,REF_KEY);writes++;assert.equal(response.headers.get('content-length'),String(ref.length));if(put)await put();bytes=Buffer.from(await response.arrayBuffer());}
 };
 const storage={
  match:async(key,{cacheName})=>{assert.equal(cacheName,REF_CACHE);return cache.match(key);},
  open:async name=>{assert.equal(name,REF_CACHE);opens++;if(open)await open();return cache;}
 };
 return {storage,cache,counts:()=>({opens,writes}),bytes:()=>bytes};
}
test('first verified live read populates the exact model cache; a second read transfers only metadata',async()=>{
 const cache=modelCache(),f=fake();
 const opts={...options,fetcher:f.fetcher,cacheStorage:cache.storage};
 assert.equal((await loadLiveHafsIndex(opts)).verse(2,255).page,42);
 assert.deepEqual(cache.counts(),{opens:1,writes:1});
 assert.deepEqual(cache.bytes(),ref);
 // The resource audit revalidates the same entry under the exact shared key.
 const {checkTilawaResources}=await import('../recitation-v251-prep.mjs');
 const audit=await checkTilawaResources({baseURL:options.baseURL,cacheStorage:{
  match:(key,config)=>key===REF_KEY?cache.storage.match(key,config):undefined
 }});
 assert.equal(audit.verified,1);assert.equal(audit.bytes,ref.length);
 assert.equal((await loadLiveHafsIndex(opts)).verse(113,1).page,604);
 assert.equal(f.calls.filter(url=>url.endsWith('/ref-v3.json')).length,1);
 assert.deepEqual(cache.counts(),{opens:1,writes:1});
});
test('a corrupt cached reference is repaired only with the verified original bytes',async()=>{
 const invalid=Buffer.from(ref);invalid[120]^=1;
 const cache=modelCache({initial:invalid}),f=fake();
 await loadLiveHafsIndex({...options,...f,cacheStorage:cache.storage});
 assert.deepEqual(cache.bytes(),ref);assert.deepEqual(cache.counts(),{opens:1,writes:1});
});
test('a corrupt network reference never opens or changes the model cache',async()=>{
 const corrupt=Buffer.from(ref);corrupt[120]^=1;
 const cache=modelCache(),f=fake(meta,corrupt);
 await assert.rejects(loadLiveHafsIndex({...options,...f,cacheStorage:cache.storage}),/integrity/);
 assert.deepEqual(cache.counts(),{opens:0,writes:0});
});
test('unavailable storage and quota failures do not prevent the verified index from opening',async()=>{
 for(const failures of [{open:()=>{throw Error('Storage unavailable');}},{put:()=>{throw new DOMException('Full','QuotaExceededError');}}]){
  const cache=modelCache(failures),f=fake();
  assert.equal((await loadLiveHafsIndex({...options,...f,cacheStorage:cache.storage})).verse(2,255).page,42);
 }
});
test('a stalled model cache open cannot subsequently publish after the bounded wait',async()=>{
 let release;
 const cache=modelCache({open:()=>new Promise(r=>{release=r;})}),f=fake();
 const index=await loadLiveHafsIndex({...options,...f,cacheStorage:cache.storage,idleTimeoutMs:1000});
 assert.equal(index.verse(2,255).page,42);assert.equal(cache.counts().opens,1);
 release();await new Promise(r=>setImmediate(r));
 assert.equal(cache.counts().writes,0);
});
test('cancellation while opening the cache prevents publication and a late cache write',async()=>{
 const controller=new AbortController(),entered=Promise.withResolvers();let release;
 const cache=modelCache({open:()=>{entered.resolve();return new Promise(r=>{release=r;});}}),f=fake();
 const pending=loadLiveHafsIndex({...options,...f,cacheStorage:cache.storage,signal:controller.signal});
 await entered.promise;controller.abort();
 await assert.rejects(pending,{name:'AbortError'});
 release();await new Promise(r=>setImmediate(r));
 assert.deepEqual(cache.counts(),{opens:1,writes:0});
});
test('a stalled cache write returns the usable verified index; late writes contain only verified bytes',async()=>{
 let release;
 const cache=modelCache({put:()=>new Promise(r=>{release=r;})}),f=fake();
 const index=await loadLiveHafsIndex({...options,...f,cacheStorage:cache.storage,idleTimeoutMs:1000});
 assert.equal(index.verse(2,255).page,42);assert.deepEqual(cache.counts(),{opens:1,writes:1});
 release();await new Promise(r=>setImmediate(r));assert.deepEqual(cache.bytes(),ref);
});
test('abort during an already-started cache put prevents index publication',async()=>{
 const controller=new AbortController(),entered=Promise.withResolvers();let release;
 const cache=modelCache({put:()=>{entered.resolve();return new Promise(r=>{release=r;});}}),f=fake();
 const pending=loadLiveHafsIndex({...options,...f,cacheStorage:cache.storage,signal:controller.signal});
 await entered.promise;controller.abort();
 await assert.rejects(pending,{name:'AbortError'});
 release();await new Promise(r=>setImmediate(r));
 assert.deepEqual(cache.bytes(),ref);assert.deepEqual(cache.counts(),{opens:1,writes:1});
});
