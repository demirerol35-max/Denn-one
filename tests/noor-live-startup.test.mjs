import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {RecitationCapture,RecitationEngineKeeper} from '../recitation-capture.mjs';

// Exercise the actual inline start controller with only its model and device
// boundaries mocked. Full DOM/modal behavior is covered in the browser suite.
const html=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
const startMarker="start.addEventListener('click',async()=>{";
const endMarker="stop.addEventListener('click',()=>end());";
const startAt=html.indexOf(startMarker);
const endAt=html.indexOf(endMarker,startAt);
assert.ok(startAt>=0&&endAt>startAt);
const controller=html.slice(startAt,endAt).replace(
 "await import('./vendor/tilawa/v251/tilawa.mjs')","await fixtureImport()");
function fixture(){
 const progress=[],calls=[];
 const model=Promise.withResolvers(),modelEntered=Promise.withResolvers();
 const permission=Promise.withResolvers(),permissionEntered=Promise.withResolvers();
 let click,owner;
 const panel={
  async prepare(signal){calls.push('prepare');return !signal.aborted;},
  async begin(signal,options){calls.push('begin');ctx.immersiveRequested=options?.preferImmersion;return !signal.aborted;}
 };
 const start={disabled:false,dataset:{},addEventListener(_,fn){click=fn;}};
 const engine={
  startFreeRecitation(){calls.push('session');return {subscribe(){return ()=>{};}};}
 };
 const ctx={
  start,stop:{},classicStart:{},classicStop:null,canListen:()=>true,
  capture:null,nextRemoteAssignment:null,loading:false,lastKey:'',stableCount:0,lastPosition:'',lastAdvance:0,
  lockResourceButtons(){},sessionMode:'reading',tilawaMode:{value:'reading'},freeActive:false,freeSelected:()=>true,
  memoryMode:false,examActive:false,cueAyah:null,selector:{},lastInput:{},lockedControls:new Map(),
  confirmedMistakes:new Map(),pronunciationNotes:new Map(),renderPronunciation(){},window:{},mistakePanel:{},mistakeList:{replaceChildren(){}},
  document:{querySelector(){return null;},baseURI:'https://example.test/vision.html'},
  studyAttempt:null,say(key){progress.push(key);},getFreePanel:async()=>panel,
  fixtureImport:async()=>({createTilawa:async()=>{calls.push('model');modelEntered.resolve();await model.promise;return engine;}}),
  URL,refreshRecovery(){},acceptEvent(){calls.push('event');},
  async end(reason){calls.push('end:'+reason);owner?.controller.abort();},
  engineKeeper:{},
  RecitationCapture:class{
   constructor(options){assert.equal(options.engineKeeper,ctx.engineKeeper,'the page keeper must reach each attempt');owner=this;this.controller=new AbortController();this.signal=this.controller.signal;}
   usesNativeInput(){return true;}
   async load(create){this.engine=await create(this.signal);return !this.signal.aborted;}
   async listen(){calls.push('permission');permissionEntered.resolve();const allowed=await permission.promise;if(allowed&&!this.signal.aborted){this.mic={sampleRate:16000};return true;}return false;}
   takeStartupEvents(){return [{type:'position'}];}
  }
 };
 runInNewContext(controller,ctx);
 return {calls,progress,ctx,click,model,modelEntered,permission,permissionEntered,abort:()=>owner.controller.abort()};
}
test('full-screen free Mushaf waits for microphone readiness and keeps setup status visible',async()=>{
 const f=fixture();f.ctx.start.dataset.quickRecite='true';const start=f.click();
 try{
  await f.modelEntered.promise;
  assert.ok(f.progress.includes('loading'));
  assert.equal(f.calls.includes('begin'),false,'must not open the listening view while the model loads');
  f.model.resolve();
  await f.permissionEntered.promise;
  assert.equal(f.progress.at(-1),'permission');
  assert.equal(f.calls.includes('begin'),false,'must not open the listening view before permission');
  assert.equal(f.ctx.stop.disabled,false,'stop remains enabled');
  f.permission.resolve(true);
  await start;
  assert.deepEqual(f.calls,['prepare','model','session','permission','begin','event']);
  assert.equal(f.progress.at(-1),'active');
  assert.equal(f.ctx.immersiveRequested,true);
 }finally{f.model.resolve();f.permission.resolve(false);await start;}
});
test('Android with a stored model: microphone, then listening view, then engine; nothing before permission',async()=>{
 for(const [stored,expected] of [[true,['early','prepare','begin','model','session','permission','event']],[false,['prepare','model','session','permission','begin','event']]]){
  const f=fixture();f.ctx.start.dataset.quickRecite='true';f.ctx.tilawaModelStored=async()=>stored;
  const early=Promise.withResolvers(),earlyEntered=Promise.withResolvers();
  f.ctx.RecitationCapture=class extends f.ctx.RecitationCapture{canListenEarly(){return true;}async listenEarly(){f.calls.push('early');earlyEntered.resolve();await early.promise;this.mic={sampleRate:16000};return true;}};
  f.model.resolve();f.permission.resolve(true);const start=f.click();
  if(stored){await earlyEntered.promise;assert.equal(f.progress.at(-1),'permission');assert.equal(f.calls.includes('begin'),false);early.resolve();}
  await start;assert.deepEqual(f.calls,expected);assert.equal(f.progress.at(-1),'active');
  assert.equal(f.progress.filter(x=>x==='permission').length,1);
 }
});
test('Android opens the microphone on the tap, without waiting for the book to be ready',async()=>{
 const f=fixture(),ready=Promise.withResolvers(),earlyEntered=Promise.withResolvers();
 f.ctx.start.dataset.quickRecite='true';f.ctx.tilawaModelStored=async()=>true;
 const panel=await f.ctx.getFreePanel();panel.prepare=async()=>{f.calls.push('prepare');await ready.promise;return true;};panel.open=()=>{f.calls.push('open');};
 f.ctx.RecitationCapture=class extends f.ctx.RecitationCapture{canListenEarly(){return true;}async listenEarly(){f.calls.push('early');earlyEntered.resolve();this.mic={sampleRate:16000};return true;}};
 f.model.resolve();f.permission.resolve(true);const start=f.click();
 await earlyEntered.promise;await new Promise(ok=>setTimeout(ok,10));
 assert.deepEqual(f.calls,['early','prepare'],'the microphone is open while the book still loads');
 assert.equal(f.progress.includes('active'),false,'nobody is invited to recite before both are ready');
 ready.resolve();await start;
 assert.deepEqual(f.calls,['early','prepare','open','begin','model','session','permission','event']);
});
// A book that never finishes loading, as on a slow phone.
function stuckBook(listenEarly){
 const f=fixture(),loading=Promise.withResolvers(),ends=[];
 f.ctx.start.dataset.quickRecite='true';f.ctx.tilawaModelStored=async()=>true;
 f.ctx.getFreePanel=async()=>({async prepare(signal){f.calls.push('prepare');loading.resolve();
  return new Promise(ok=>{if(signal.aborted)ok(false);signal.addEventListener('abort',()=>ok(false),{once:true});});},
  open(){f.calls.push('open');},async begin(){f.calls.push('begin');return true;}});
 const end=f.ctx.end;f.ctx.end=async(reason,failure)=>{ends.push([reason,failure]);await end(reason);};
 f.ctx.RecitationCapture=class extends f.ctx.RecitationCapture{canListenEarly(){return true;}listenEarly(onInterrupted){f.calls.push('early');return listenEarly.call(this,onInterrupted);}};
 return Object.assign(f,{loading:loading.promise,ends});
}
test('a microphone refused while the book keeps loading ends the attempt at once and only once',async()=>{
 for(const [name,key,expected] of [['NotAllowedError',undefined,'micDenied'],['NotAllowedError','nativeMicPermission','nativeMicPermission'],['NotReadableError','nativeMicBusy','nativeMicBusy'],['OperationError',undefined,'micUnavailable']]){
  const answer=Promise.withResolvers(),f=stuckBook(async function(){await answer.promise;this.failureKey=key;throw new DOMException('no',name);});
  const start=f.click();await f.loading;
  assert.deepEqual(f.ends,[],'nothing ends before the answer');
  answer.resolve();await start; // would never settle if the refusal waited for the book
  assert.deepEqual(f.ends,[['interrupted',expected]]);assert.equal(f.progress.includes('active'),false);
  for(const call of ['open','begin','model'])assert.equal(f.calls.includes(call),false,call);
 }
});
test('a refusal before the book even starts to load does not load it',async()=>{
 const f=stuckBook(async()=>{throw new DOMException('Denied','NotAllowedError');});
 await f.click();assert.deepEqual(f.ends,[['interrupted','micDenied']]);assert.equal(f.calls.includes('begin'),false);
});
test('cancelling while the book loads stops everything, also when the microphone answers later',async()=>{
 for(const late of [true,false]){
  const answer=Promise.withResolvers(),f=stuckBook(async()=>{if(late)await answer.promise;return !late;});
  const start=f.click();await f.loading;f.abort();await start;
  if(late)answer.reject(new DOMException('late','AbortError'));await new Promise(ok=>setTimeout(ok,5));
  assert.deepEqual(f.ends,[],'the cancellation itself is the only ending');
  for(const call of ['open','begin','model'])assert.equal(f.calls.includes(call),false,call);
 }
});
test('cancelled permission request never opens the listening view or replays startup events',async()=>{
 const f=fixture(),start=f.click();
 try{
  await f.modelEntered.promise;
  f.model.resolve();
  await f.permissionEntered.promise;
  f.abort();f.permission.resolve(true);
  await start;
  assert.equal(f.calls.includes('begin'),false);
  assert.equal(f.calls.includes('event'),false);
  assert.equal(f.progress.includes('active'),false);
 }finally{f.model.resolve();f.permission.resolve(false);await start;}
});
test('permission refusal leaves the listening view closed and reports interruption',async()=>{
 const f=fixture(),start=f.click();
 try{
  await f.modelEntered.promise;
  f.model.resolve();
  await f.permissionEntered.promise;
  f.permission.reject(new DOMException('Denied','NotAllowedError'));
  await start;
  assert.equal(f.calls.includes('begin'),false);
  assert.equal(f.calls.includes('end:interrupted'),true);
  assert.equal(f.progress.includes('active'),false);
 }finally{f.model.resolve();f.permission.resolve(false);await start;}
});

test('quick entry selects free reading only on explicit start, and does not create its own capture',()=>{
 const from=html.indexOf("quickStart.addEventListener('click',()=>{");
 const to=html.indexOf("quickStop.addEventListener",from);
 assert.ok(from>=0&&to>from);
 let handler,starts=0,modeChanges=0;
 const focused=[];
 const ctx={
  capture:null,canListen:()=>true,quickMode:'reading',
  document:{getElementById(){return null;}},studyPanel:{open:false},studyHeading:{id:'study'},selector:{id:'surah'},focusQuickTarget(target){focused.push(target.id);},
  quickStart:{addEventListener(_,fn){handler=fn;}},
  start:{disabled:false,dataset:{},click(){
   starts++;assert.equal(this.dataset.quickRecite,'true');
   assert.equal(ctx.tilawaMode.value,'reading');assert.equal(ctx.freeToggle.checked,true);
  }},
  freeToggle:{checked:false},tilawaMode:{value:'memorization',dispatchEvent(e){assert.equal(e.type,'change');modeChanges++;}},
  Event:class{constructor(type){this.type=type;}}
 };
 runInNewContext(html.slice(from,to),ctx);
 assert.equal(starts,0);assert.equal(ctx.freeToggle.checked,false);
 ctx.capture={};handler();assert.equal(starts,0);
 ctx.capture=null;ctx.start.disabled=true;handler();assert.equal(starts,0);
 ctx.start.disabled=false;handler();
 assert.equal(starts,1);assert.equal(modeChanges,1);
 assert.equal(ctx.start.dataset.quickRecite,undefined);assert.equal(ctx.start.dataset.quickSurah,undefined);
 // A chapter is passed on for this one start only.
 let passed;const click=ctx.start.click;ctx.start.click=function(){passed=this.dataset.quickSurah;return click.call(this);};
 ctx.quickStart.dataset={surah:'112'};handler();assert.equal(passed,'112');assert.equal(ctx.start.dataset.quickSurah,undefined);
 ctx.quickStart.dataset={};handler();assert.equal(passed,undefined);starts=1;
 ctx.quickMode='memorization';handler();assert.equal(starts,1);assert.equal(ctx.freeToggle.checked,false);assert.equal(ctx.tilawaMode.value,'memorization');assert.deepEqual(focused,['surah']);
 ctx.quickMode='review';handler();assert.equal(starts,1);assert.equal(ctx.studyPanel.open,true);assert.deepEqual(focused,['surah','study']);
 const plan={open:false,querySelector(){return {id:'plan'};}};ctx.document.getElementById=()=>plan;handler();assert.equal(plan.open,true);assert.equal(starts,1);assert.deepEqual(focused,['surah','study','plan']);
});

test('interruption during an asynchronous drain cannot return the engine after the page becomes visible again',async()=>{
 const endAt=html.indexOf("async function end(reason='stopped',failure=null){");
 const endTo=html.indexOf('function acceptEvent(owner,e)',endAt);
 const interruptAt=html.indexOf('const interrupt=()=>',endTo);
 const interruptTo=html.indexOf('new MutationObserver(',interruptAt);
 assert.ok(endAt>=0&&endTo>endAt&&interruptAt>endTo&&interruptTo>interruptAt);
 for(const mode of ['pagehide-active','pagehide-draining','failed']){
  const gate=Promise.withResolvers();let disposed=0;
  // A pagehide event can precede visibilitychange, or the document can
  // become visible again before the asynchronous microphone drain finishes.
  const engineKeeper=new RecitationEngineKeeper({canKeep:()=>true});
  const capture=new RecitationCapture({engineKeeper,nativeBridge:null});
  await capture.load(async()=>({async dispose(){disposed++;}}));
  capture.session={state:'active',async end(){this.state='ended';},dispose(){}};
  capture.mic={async stop(){await gate.promise;}};
  const ctx={capture,engineKeeper,loading:false,running:true,freeActive:false,studyAttempt:null,examActive:false,memoryMode:false,
    showInputAdvice(){},refreshRecovery(){},stop:{},say(){},clear(){},unlockExamControls(){},start:{},
    lockResourceButtons(){},classicStart:{},classicAvailable:()=>true};
  runInNewContext(html.slice(endAt,endTo)+html.slice(interruptAt,interruptTo),ctx);
  try{
   let ending;
   if(mode==='pagehide-draining'){ending=runInNewContext('end()',ctx);runInNewContext('interrupt()',ctx);}
   else if(mode==='pagehide-active')runInNewContext('interrupt()',ctx);
   else ending=runInNewContext("end('interrupted','micUnavailable')",ctx);
   gate.resolve();
   await (ending??capture.closing);
   assert.equal(engineKeeper.holding,false,mode);
   assert.equal(disposed,1,mode);
  }finally{gate.resolve();await capture.close();await engineKeeper.release();}
 }
});
