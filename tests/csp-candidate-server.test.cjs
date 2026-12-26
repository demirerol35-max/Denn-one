const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {candidateHeader}=require('../scripts/csp-network-policy.cjs');

test('candidate server preserves app bytes and applies the same test-only CSP to HTML, workers and errors',async t=>{
 const root=resolve(__dirname,'..');
 const child=spawn('python3',['scripts/csp-candidate-server.py','--port','0'],{cwd:root,stdio:['ignore','pipe','pipe']});
 t.after(async()=>{if(child.exitCode===null&&child.signalCode===null){child.kill();await once(child,'exit');}});
 const port=await new Promise((ok,fail)=>{
  let data='';
  const timer=setTimeout(()=>fail(Error('Candidate server startup timeout')),5000);
  const done=(cb,arg)=>{clearTimeout(timer);cb(arg);};
  child.once('error',error=>done(fail,error));
  child.once('exit',code=>done(fail,Error('Candidate server exited: '+code)));
  child.stdout.on('data',chunk=>{
   data+=chunk.toString();
   const match=data.match(/^NOOR_CANDIDATE_PORT=(\d+)\r?\n/);
   if(match)done(ok,Number(match[1]));
  });
 });
 const base='http://127.0.0.1:'+port;
 for(const path of ['/vision.html','/service-worker.js','/recitation-v251-prep.mjs']){
  const response=await fetch(base+path);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('content-security-policy'),candidateHeader());
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),readFileSync(root+path));
 }
 const head=await fetch(base+'/service-worker.js',{method:'HEAD'});
 assert.equal(head.status,200);assert.equal(head.headers.get('content-security-policy'),candidateHeader());
 const missing=await fetch(base+'/__synthetic_missing_noor__.js');
 assert.equal(missing.status,404);assert.equal(missing.headers.get('content-security-policy'),candidateHeader());
});
