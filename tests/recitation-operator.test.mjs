import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {OPERATOR_ORIGIN,installOperatorRoutes,buildOperatorPageResources,buildOperatorResources,calibrateOperatorContext,executeOperatorStudy,executePolicyComparison} from '../scripts/recitation-operator.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
test('intercept only exact local allowlisted GET routes and close every websocket',async()=>{
 let http,websocket;
 const context={async route(pattern,fn){assert.equal(pattern,'**/*');http=fn},async routeWebSocket(pattern,fn){assert.equal(pattern,'**/*');websocket=fn}};
 await installOperatorRoutes(context,new Map([['/',{body:'hello',contentType:'text/html'}]]));
 async function request(url,method='GET'){
  let result;
  await http({request:()=>({url:()=>url,method:()=>method}),abort:async code=>{result={code}},
   fulfill:async response=>{result=response}});
  return result;
 }
 const response=await request(OPERATOR_ORIGIN+'/');
 assert.equal(response.status,200);assert.equal(response.body,'hello');
 assert.match(response.headers['permissions-policy'],/microphone=\(\)/);
 assert.match(response.headers['content-security-policy'],/connect-src 'self'/);
 assert.equal(response.headers['cache-control'],'no-store');
 for(const url of ['https://outside.invalid/',OPERATOR_ORIGIN+'/?q=1',OPERATOR_ORIGIN+'/recordings/R0001.wav',
  OPERATOR_ORIGIN+'/manifest.json',OPERATOR_ORIGIN+'/../.git/config',OPERATOR_ORIGIN+':1234/'])
  assert.deepEqual(await request(url),{code:'blockedbyclient'});
 assert.deepEqual(await request(OPERATOR_ORIGIN+'/','POST'),{code:'blockedbyclient'});
 let closed=false;websocket({close(){closed=true}});assert.equal(closed,true);
});
test('page resource map is finite and model resources cannot bypass their pinned hash',async()=>{
 const root=await mkdtemp(join(tmpdir(),'noor-operator-test-'));
 try{
  const paths=['recitation-core.mjs','recitation-capture.mjs','native-recitation.mjs','recitation-model-prep.mjs',
   'scripts/recitation-replay.mjs','scripts/recitation-measured-replay.mjs','scripts/recitation-operator-page.mjs',
   'scripts/recitation-transport-calibration.mjs','scripts/recitation-calibration-page.mjs','scripts/recitation-checker-candidates.mjs','vendor/tilawa/tilawa.mjs'];
  for(const path of [...paths,'recordings/R0001.wav','manifest.json']){
   await mkdir(dirname(join(root,path)),{recursive:true});await writeFile(join(root,path),'fixture');
  }
  const url=pathToFileURL(root+'/'),resources=await buildOperatorPageResources(url);
  assert.equal(resources.size,12);assert.ok(resources.has('/calibration'));assert.ok(resources.has('/native-recitation.mjs'));
  assert.ok(!resources.has('/manifest.json'));assert.ok(!resources.has('/recordings/R0001.wav'));
  await assert.rejects(buildOperatorResources({root:url,modelBytes:Buffer.alloc(1),referenceBytes:Buffer.alloc(1)}),/asset integrity mismatch/);
 }finally{await rm(root,{recursive:true,force:true})}
});
function mockStudy(){
 const originals=[Buffer.from('fixture-1'),Buffer.from('fixture-2'),Buffer.from('fixture-3')],buffers=[],passes=[];
 const inputs=originals.map((bytes,i)=>({recordingId:'R'+i,audioSha256:hash(bytes),durationMs:100,
  passage:{surah:112,from:1,to:1,counts:[4]}}));
 const referenceCommitment={referenceSha256:'r',editionSha256:'e'};
 let envelopes;
 const study={plan:{permissionsChecked:true,wordCoordinateParityVerified:true,manifestSha256:'m',referenceCommitment,split:'dev',postAudioMs:4500,inputs},
  async readAudio(id){const i=inputs.findIndex(r=>r.recordingId===id);passes.push(id);const fresh=Buffer.from(originals[i]);buffers.push(fresh);return fresh},
  evaluate(entries){envelopes=entries;const complete=entries.every(e=>e.results.length===inputs.length&&e.results.every(r=>r.status==='complete'));return {complete,benchmark:complete?{}:null}}};
 return {study,buffers,passes,envelope:()=>envelopes[0],envelopes:()=>envelopes};
}
const complete=(profileId='baseline')=>({profileId,audioDurationMs:100,timing:{audioDurationMs:100},detected:[{state:'confirmed',surah:112,ayah:1,word:2,errorClass:'wrong_word',timeMs:120,privateId:'discard'}]});
test('operator plays all rows in fixed order, never retries failures, erases buffers and strips callback metadata',async()=>{
 const f=mockStudy(),called=[];
 const report=await executeOperatorStudy({study:f.study,replay:async (input,bytes)=>{
  assert.equal(hash(bytes),input.audioSha256);called.push(input.recordingId);
  if(input.recordingId==='R1')throw Error('private path or model error');
  return complete();
 }});
 assert.equal(report.complete,false);assert.deepEqual(called,['R0','R1','R2']);assert.deepEqual(f.passes,called);
 assert.ok(f.buffers.every(b=>b.every(x=>x===0)));
 const envelope=f.envelope();
 assert.deepEqual(envelope.results.map(r=>r.status),['complete','failed','complete']);
 assert.equal(envelope.results[1].detected,undefined);
 assert.strictEqual(envelope.referenceCommitment,f.study.plan.referenceCommitment);
 assert.doesNotMatch(JSON.stringify(envelope),/privateId|discard|private path/);
});
test('invalid measurement or impossible word bounds are failed, not counted as clean',async()=>{
 const f=mockStudy();
 await executeOperatorStudy({study:f.study,replay:async input=>{
  const result=complete();
  if(input.recordingId==='R0')result.timing.audioDurationMs=101;
  if(input.recordingId==='R1')result.detected[0].word=5;
  if(input.recordingId==='R2')result.detected[0].timeMs=4601;
  return result;
 }});
 assert.ok(f.envelope().results.every(r=>r.status==='failed'&&!('detected' in r)));
});
test('cancellation marks an active replay failed and leaves unvisited recordings missing',async()=>{
 const f=mockStudy(),controller=new AbortController();
 const result=await executeOperatorStudy({study:f.study,signal:controller.signal,replay:async()=>{controller.abort();return complete()}});
 assert.equal(result.complete,false);
 assert.deepEqual(f.passes,['R0']);
 assert.equal(f.envelope().results.length,1);assert.equal(f.envelope().results[0].status,'failed');
 assert.ok(f.buffers[0].every(x=>x===0));
 const unaudited=mockStudy();unaudited.study.plan.wordCoordinateParityVerified=false;
 await assert.rejects(executeOperatorStudy({study:unaudited.study,replay:async()=>complete()}),/audited replay study required/);
});

test('operator calibration uses a fresh page per trial and preserves failed/missing attempts on cancellation',async()=>{
 let pages=0,closed=0;
 const controller=new AbortController();
 const good={source:'synthetic_stream_worklet',passed:true,maxAbsoluteRenderOffsetMs:10,renderSpreadMs:2,minHostMinusRenderMs:1,maxHostMinusRenderMs:10,durationErrorMs:2};
 const context={async newPage(){
  const index=++pages;
  return {async goto(url){assert.equal(url,OPERATOR_ORIGIN+'/calibration')},async waitForFunction(){},
   locator(){return {async click(){}}},async evaluate(){
    if(index===2){controller.abort();throw Error('interrupted')}
    return good;
   },async close(){closed++}};
 }};
 const result=await calibrateOperatorContext(context,{signal:controller.signal});
 assert.equal(pages,2);assert.ok(closed>=2);
 assert.equal(result.passedTrials,1);assert.equal(result.failedTrials,1);assert.equal(result.missingTrials,1);
 assert.equal(result.transportProbePassed,false);
});

test('checker comparison rotates fixed candidate order, rereads identical audio, and scores only after all nine runs',async()=>{
 const f=mockStudy(),calls=[];
 const report=await executePolicyComparison({study:f.study,replay:async (input,bytes,{profileId})=>{
  calls.push([input.recordingId,profileId]);assert.equal(hash(bytes),input.audioSha256);
  return complete(profileId);
 }});
 assert.deepEqual(calls,[
  ['R0','baseline'],['R0','faster'],['R0','conservative'],
  ['R1','faster'],['R1','conservative'],['R1','baseline'],
  ['R2','conservative'],['R2','baseline'],['R2','faster']
 ]);
 assert.ok(f.buffers.every(b=>b.every(x=>x===0)));assert.equal(f.buffers.length,9);
 assert.equal(report.complete,true);assert.equal(report.checkerComparison.productionPolicyChanged,false);
 assert.equal(report.checkerComparison.automaticWinnerSelected,false);assert.equal(report.acousticAccuracyVerified,false);
 const envelopes=f.envelopes();
 assert.deepEqual(envelopes.map(e=>e.id),['tilawa-lite-baseline','tilawa-lite-faster','tilawa-lite-conservative']);
 for(const e of envelopes){
  assert.deepEqual(e.results.map(r=>r.recordingId),['R0','R1','R2']);
  assert.ok(e.results.every(r=>r.status==='complete'));
  assert.equal(e.split,'dev');assert.equal(e.manifestSha256,'m');
 }
});
test('incorrect candidate identity or failure cannot masquerade as another policy or yield partial scores',async()=>{
 const f=mockStudy(),calls=[];
 const report=await executePolicyComparison({study:f.study,replay:async (input,bytes,{profileId})=>{
  calls.push(profileId);
  if(input.recordingId==='R0'&&profileId==='faster')return complete('baseline');
  if(input.recordingId==='R1'&&profileId==='conservative')throw Error('private');
  return complete(profileId);
 }});
 assert.equal(calls.length,9);assert.equal(report.complete,false);assert.equal(report.benchmark,null);
 assert.equal(f.envelopes()[1].results[0].status,'failed');
 assert.equal(f.envelopes()[2].results[1].status,'failed');
 assert.ok(f.envelopes()[0].results.every(r=>r.status==='complete'));
});
test('comparison cannot tune the held-out split; abort preserves failures and all missing candidate rows',async()=>{
 const held=mockStudy();held.study.plan.split='test';
 await assert.rejects(executePolicyComparison({study:held.study,replay:async()=>complete()}),/development split/);
 assert.equal(held.passes.length,0);
 const f=mockStudy(),controller=new AbortController();
 const report=await executePolicyComparison({study:f.study,signal:controller.signal,replay:async (input,bytes,{profileId})=>{
  if(profileId==='faster')controller.abort();
  return complete(profileId);
 }});
 assert.equal(report.complete,false);assert.equal(report.benchmark,null);
 assert.deepEqual(f.envelopes().map(e=>e.results.map(r=>r.status)),[['complete'],['failed'],[]]);
 assert.equal(f.passes.length,2);
});
