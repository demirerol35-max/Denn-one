import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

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
  async begin(signal){calls.push('begin');return !signal.aborted;}
 };
 const start={disabled:false,addEventListener(_,fn){click=fn;}};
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
  RecitationCapture:class{
   constructor(){owner=this;this.controller=new AbortController();this.signal=this.controller.signal;}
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
 const f=fixture(),start=f.click();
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
 }finally{f.model.resolve();f.permission.resolve(false);await start;}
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
