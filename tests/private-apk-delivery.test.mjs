import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
// A local stand-in for GitHub runs the real workflow commands. It cannot prove
// how GitHub behaves: the workflow proves that itself, on a witness file.
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const flow=read('.github/workflows/android-ci.yml'),REPO='demirerol35-max/Denn-one',RUN='77';
const jobs=Object.fromEntries(flow.slice(flow.indexOf('\njobs:\n')+7).split(/^(?=  [a-z][a-z-]*:\n)/m).filter(x=>/^  [a-z]/.test(x)).map(x=>[x.match(/^  ([a-z-]+):/)[1],x]));
const steps=job=>jobs[job].slice(jobs[job].indexOf('\n    steps:\n')).split(/^(?=      - )/m).slice(1);
const step=(job,name)=>{const s=steps(job).find(x=>x.includes('- name: '+name+'\n'));assert.ok(s,name);return s;};
const script=(job,name)=>step(job,name).split(/^        run: \|\n/m)[1].replace(/^ {10}/gm,'');
const WRITE='write-token',READ='read-token',READER='reader-token';

const APPROVAL={state:'approved',user:{login:'Demirerol35-Max'},environments:[{name:'noor-apk-prive'}]};
async function github(options={}){
 const o={public:false,releases:new Map(),calls:[],next:100,approvals:[],...options};
 const server=http.createServer(async(q,r)=>{
  const chunks=[];for await(const c of q)chunks.push(c);const body=Buffer.concat(chunks),url=new URL(q.url,'http://x'),token=(q.headers.authorization||'').replace('Bearer ','');
  const who={[WRITE]:'write',[READ]:'workflow',[READER]:'reader','':'anonymous'}[token]??'invalid',path=url.pathname;
  o.calls.push(`${who} ${q.method} ${path}`);
  const send=(code,data='',headers={})=>{r.writeHead(code,headers);r.end(typeof data==='string'||Buffer.isBuffer(data)?data:JSON.stringify(data));};
  const special=o.answer?.({who,path,method:q.method,accept:q.headers.accept});if(special)return send(...special);
  const api='/api/repos/'+REPO,base=`http://127.0.0.1:${server.address().port}`;
  const view=x=>({...x,html_url:`${base}/web/${REPO}/releases/tag/untagged-${x.id}`,assets:x.assets.map(a=>({id:a.id,name:a.name,browser_download_url:`${base}/web/${REPO}/releases/download/untagged-${x.id}/${a.name}`}))});
  const sees=x=>x&&(!x.draft||who==='write'),all=[...o.releases.values()];
  if(who==='invalid')return send(401);
  if(path===api){const push=who==='write'||(who==='reader'&&o.readerPush===true);
   return send(200,{private:false,...(who==='anonymous'?{}:{permissions:{pull:true,push,triage:push,maintain:false,admin:false}})},who==='reader'&&o.scopes!==null?{'X-OAuth-Scopes':o.scopes??''}:{});}
  if(path==='/api/user')return send(200,{login:o.login??'lecteur-test'});
  if(path===api+'/releases'&&q.method==='POST'){if(who!=='write')return send(403);const x={id:o.next++,assets:[],...JSON.parse(body)};if(o.ignoresDraft)x.draft=false;o.releases.set(x.id,x);return send(201,view(x));}
  if(path===api+'/releases')return send(200,all.filter(sees).map(view));
  if(path===api+'/actions/runs/900/approvals')return send(200,o.approvals);
  let m;
  if(m=path.match(/^\/uploads\/repos\/[^/]+\/[^/]+\/releases\/(\d+)\/assets$/)){const x=o.releases.get(+m[1]);if(who!=='write'||!x)return send(404);if(o.uploadFails?.(url.searchParams.get('name')))return send(502);
   const a={id:o.next++,name:url.searchParams.get('name'),body};x.assets.push(a);o.uploaded?.(x,a);return send(201,{id:a.id});}
  if(m=path.match(/\/api\/repos\/[^/]+\/[^/]+\/releases\/assets\/(\d+)$/)){const x=all.find(x=>x.assets.some(a=>a.id===+m[1])),a=x?.assets.find(a=>a.id===+m[1]);return sees(x)?send(200,q.headers.accept==='application/octet-stream'?a.body:{id:a.id}):send(404);}
  if(m=path.match(/\/api\/repos\/[^/]+\/[^/]+\/releases\/(\d+)(\/assets)?$/)){const x=o.releases.get(+m[1]);if(!sees(x))return send(404);
   if(q.method==='DELETE'){if(who!=='write')return send(403);if(!o.keeps)o.releases.delete(x.id);return send(204);}return send(200,m[2]?view(x).assets:view(x));}
  if(path==='/web/'+REPO)return send(200,'page');
  return send(404);
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base=`http://127.0.0.1:${server.address().port}`;
 const dir=mkdtempSync(join(tmpdir(),'noor-draft-'));let n=0;
 const run=(code,env={},cwd=dir)=>new Promise(ok=>{
  const out=join(dir,'out'+n++),summary=join(dir,'summary');writeFileSync(out,'');
  const p=spawn('bash',['-e','-o','pipefail','-c',code],{cwd,env:{PATH:process.env.PATH,HOME:dir,RUNNER_TEMP:dir,GITHUB_REPOSITORY:REPO,GITHUB_REPOSITORY_OWNER:'demirerol35-max',GITHUB_RUN_ID:'900',GITHUB_RUN_NUMBER:RUN,GITHUB_RUN_ATTEMPT:'1',GITHUB_SHA:'a'.repeat(40),GITHUB_OUTPUT:out,GITHUB_STEP_SUMMARY:summary,
   API:base+'/api',UPLOADS:base+'/uploads',WEB:base+'/web',ROUNDS:'1',PAUSE:'0',TRIES:'2',WAIT:'0',...env}});
  let log='';p.stdout.on('data',d=>log+=d);p.stderr.on('data',d=>log+=d);
  p.on('close',status=>ok({status,log,out:Object.fromEntries(readFileSync(out,'utf8').split('\n').filter(Boolean).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]))}));
 });
 const create=()=>run(script('private-draft','Create the draft with a witness file only'),{DRAFT_TOKEN:WRITE,TAG:`noor-prive-${RUN}-1`});
 const check=(draft,files=draft.witness,env={})=>run(read('scripts/check-private-draft.sh'),{REPO,RELEASE_ID:draft.release_id,DRAFT_URL:draft.draft_url,DRAFT_ATTEMPT:draft.attempt,ASSETS:files,READ_TOKEN:READ,READER_TOKEN:READER,...env});
 const withdraw=(id,attempt=1)=>run(script('withdraw','Delete the draft of this attempt'),{DRAFT_TOKEN:WRITE,RELEASE_ID:id,TAG:`noor-prive-${RUN}-${attempt}`,ROUNDS:'8'});
 const confirm=(draft,env={},given=[APPROVAL])=>{o.approvals.push(...given);return run(script('tested-apk','Confirm the owner\'s approval and the unchanged draft'),{DRAFT_TOKEN:WRITE,RELEASE_ID:draft.release_id,WITNESS:draft.witness,WITNESS_SHA:draft.witness_sha,DRAFT_ATTEMPT:draft.attempt,APPROVALS:draft.approvals,...env});};
 const deliver=draft=>{const t=join(dir,'tested-apk');rmSync(t,{recursive:true,force:true});mkdirSync(t);
  for(const f of ['build-info.txt','apk-signature.txt','validation.json'])writeFileSync(join(t,f),f);const apk=Buffer.from('signed apk '.repeat(500));writeFileSync(join(t,'app-debug.apk'),apk);
  writeFileSync(join(t,'SHA256SUMS'),createHash('sha256').update(apk).digest('hex')+'  app-debug.apk\n');
  return run(script('tested-apk','Deliver into the private draft'),{DRAFT_TOKEN:WRITE,RELEASE_ID:draft.release_id,WITNESS_SHA:draft.witness_sha});};
 const prove=(draft,done,env={})=>run(script('delivery-proof','Prove that the checked files are still in the private draft'),{DRAFT_TOKEN:WRITE,DRAFT_ATTEMPT:draft.attempt,DRAFT_URL:draft.draft_url,RELEASE_ID:draft.release_id,FILES:done.files,HASHES:done.hashes,...env});
 return {o,run,create,check,confirm,deliver,prove,withdraw,close:()=>{server.closeAllConnections();server.close();rmSync(dir,{recursive:true,force:true});}};
}
const using=async(options,body)=>{const g=await github(options);try{return await body(g);}finally{g.close();}};

test('a private draft goes through the whole chain; every identity is refused on the direct link and the API',()=>using({},async g=>{
 const made=await g.create();assert.equal(made.status,0,made.log);const draft=made.out,release=g.o.releases.get(+draft.release_id);
 assert.equal(release.draft,true);assert.deepEqual(release.assets.map(a=>a.name),['temoin.txt']);
 g.o.calls.length=0;let r=await g.check(draft);assert.equal(r.status,0,r.log);
 const id=JSON.parse(draft.witness)[0].id;
 for(const who of ['anonymous','workflow','reader'])for(const path of [`/web/${REPO}/releases/download/untagged-${release.id}/temoin.txt`,`/web/${REPO}/releases/tag/untagged-${release.id}`,`/api/repos/${REPO}/releases/assets/${id}`,`/api/repos/${REPO}/releases/${release.id}`,`/api/repos/${REPO}/releases/${release.id}/assets`,`/api/repos/${REPO}/releases`])
  assert.ok(g.o.calls.includes(`${who} GET ${path}`),who+' '+path);
 assert.ok(g.o.calls.every(c=>/ GET /.test(c)&&!c.startsWith('write')),'the check only reads, without the write token');
 r=await g.confirm(draft);assert.equal(r.status,0,r.log);r=await g.deliver(draft);assert.equal(r.status,0,r.log);
 assert.deepEqual(JSON.parse(r.out.files).map(f=>f.name),['temoin.txt','provenance.zip','app-debug.apk']);
 const last=await g.check(draft,r.out.files);assert.equal(last.status,0,last.log);assert.equal(release.draft,true);
 assert.ok(!/demonstrated/.test(last.log),'the negative proof alone never claims success');
 g.o.calls.length=0;const proof=await g.prove(draft,r.out);assert.equal(proof.status,0,proof.log);assert.match(proof.log,/Confidentiality and delivery demonstrated/);
 assert.ok(g.o.calls.every(c=>c.startsWith('write GET ')),'the positive proof only reads');
 for(const x of [made,r,last,proof])for(const secret of [WRITE,READ,READER])assert.ok(!x.log.includes(secret));
}));
test('any possible reading, by anyone and by any route, stops the chain',async()=>{
 const routes={'direct link':p=>p.includes('/download/'),'draft page':p=>p.includes('/web/')&&p.includes('/tag/'),'API file':p=>p.includes('/releases/assets/'),'API release':p=>/\/api\/.*\/releases\/\d+$/.test(p)};
 for(const who of ['anonymous','workflow','reader'])for(const [name,match] of Object.entries(routes))for(const code of [200,302]){
  await using({answer:q=>q.who===who&&match(q.path)?[code,'x',{location:'http://127.0.0.1:1/'}]:null},async g=>{const d=await g.create();assert.equal(d.status,0);const r=await g.check(d.out);assert.notEqual(r.status,0,`${who} ${name} ${code}`);assert.match(r.log,/not demonstrated/);});
 }
 // Only the download form of the API leaks.
 await using({answer:q=>q.who==='reader'&&q.accept==='application/octet-stream'?[302,'',{location:'http://127.0.0.1:1/'}]:null},async g=>{const r=await g.check((await g.create()).out);assert.notEqual(r.status,0);});
 await using({answer:q=>q.who==='reader'&&q.path.endsWith('/releases')?[200,[{id:1,draft:true}]]:null},async g=>{const r=await g.check((await g.create()).out);assert.match(r.log,/sees the draft in the list/);});
});
test('no proof is a refusal: silence, limits, errors, missing or unsuitable accounts',async()=>{
 for(const code of [401,403,429,500,503])await using({answer:q=>q.who!=='write'&&q.path.includes('/download/')?[code]:null},async g=>{const r=await g.check((await g.create()).out);assert.notEqual(r.status,0,String(code));});
 for(const [options,env] of [[{},{READER_TOKEN:''}],[{},{READ_TOKEN:''}],[{},{READER_TOKEN:'expired'}],[{},{READ_TOKEN:WRITE}],[{},{WEB:'http://127.0.0.1:1'}],[{},{API:'http://127.0.0.1:1'}],
  [{readerPush:true},{}],[{login:'Demirerol35-Max'},{}],[{scopes:'repo'},{}],[{scopes:null},{}],[{},{ASSETS:'[]'}],[{},{ASSETS:''}]])
  await using(options,async g=>{const d=(await g.create()).out,r=await g.check(d,env.ASSETS??d.witness,env);assert.notEqual(r.status,0,JSON.stringify([options,env]));});
 // A passing limit is waited for, then the real answer counts.
 let n=0;await using({answer:q=>q.who==='anonymous'&&q.path.includes('/download/')&&!n++?[429]:null},async g=>{const r=await g.check((await g.create()).out);assert.equal(r.status,0,r.log);});
});
test('the missing-permission answer of GitHub counts for the workflow token only, and only in its exact form',async()=>{
 const message='Resource not accessible by integration',quota={'x-ratelimit-remaining':'4900'};
 const trial=(who,data,headers,match=p=>/\/api\/.*\/releases\/(\d+|assets\/)/.test(p))=>using({answer:q=>q.who===who&&match(q.path)?[403,data,headers]:null},async g=>g.check((await g.create()).out));
 // What the first real run met.
 let r=await trial('workflow',{message},quota);assert.equal(r.status,0,r.log);assert.match(r.log,/refused  workflow  temoin\.txt, API download \(HTTP 403\)/);
 for(const [who,data,headers,match] of [['anonymous',{message},quota],['reader',{message},quota],['workflow',{message:'API rate limit exceeded'},quota],['workflow',{message:message+'.'},quota],['workflow','',quota],['workflow','{',quota],
  ['workflow',{message},{}],['workflow',{message},{'x-ratelimit-remaining':'0'}],['workflow',{message},{...quota,'retry-after':'60'}],['workflow',{message},quota,p=>p.includes('/web/')&&p.includes('/releases/')]]){
  r=await trial(who,data,headers,match);assert.notEqual(r.status,0,JSON.stringify([who,data,headers]));assert.match(r.log,/not demonstrated/);}
 // One inconclusive answer does not hide the others.
 r=await using({answer:q=>q.who==='anonymous'&&q.path.includes('/download/')?[500]:q.who==='reader'&&q.path.includes('/assets/')?[200,'x']:null},async g=>g.check((await g.create()).out));
 assert.notEqual(r.status,0);assert.match(r.log,/NOT PROVEN anonymous got HTTP 500/);assert.match(r.log,/NOT PROVEN reader got HTTP 200/);
});
test('nothing is delivered into a release that is public or was changed, and a failed creation leaves nothing',async()=>{
 await using({ignoresDraft:true},async g=>{assert.notEqual((await g.create()).status,0);assert.equal(g.o.releases.size,0);});
 await using({uploadFails:()=>true},async g=>{assert.notEqual((await g.create()).status,0);assert.equal(g.o.releases.size,0);});
 for(const change of [x=>{x.draft=false;},x=>{x.assets[0].body=Buffer.from('other');},x=>{x.assets.push({id:9,name:'extra',body:Buffer.from('')});}])
  await using({},async g=>{const d=(await g.create()).out;change(g.o.releases.get(+d.release_id));assert.notEqual((await g.confirm(d)).status,0);});
 await using({uploaded:(x,a)=>{if(a.name==='provenance.zip')x.draft=false;}},async g=>{const d=(await g.create()).out;assert.notEqual((await g.deliver(d)).status,0);assert.ok(!g.o.releases.get(+d.release_id).assets.some(a=>a.name==='app-debug.apk'));});
});
test('withdrawal deletes the draft of this exact attempt only, and confirms it',()=>using({},async g=>{
 const d=(await g.create()).out,add=(id,tag_name)=>g.o.releases.set(id,{id,tag_name,draft:true,assets:[]});
 add(5,'noor-prive-76-1');add(6,`noor-prive-${RUN}-2`);add(7,`noor-prive-${RUN}-11`);
 assert.notEqual((await g.withdraw('5')).status,0,'another run');assert.notEqual((await g.withdraw('6')).status,0,'another attempt');assert.equal(g.o.releases.size,4);
 let r=await g.withdraw(d.release_id);assert.equal(r.status,0,r.log);assert.deepEqual([...g.o.releases.keys()].sort(),[5,6,7]);
 assert.equal((await g.withdraw(d.release_id)).status,0,'already gone');assert.deepEqual([...g.o.releases.keys()].sort(),[5,6,7]);
 assert.ok(!g.o.calls.some(c=>/DELETE .*(artifacts|\/[567]$)/.test(c)));
}));
test('a creation cut off before its number was recorded is still withdrawn, even if listed late',async()=>{
 let lists=0;await using({answer:q=>q.who==='write'&&q.method==='GET'&&q.path.endsWith('/releases')&&++lists===2?[200,[]]:null},async g=>{await g.create();lists=1;const r=await g.withdraw('');assert.equal(r.status,0,r.log);assert.equal(g.o.releases.size,0);});
 await using({},async g=>{const r=await g.withdraw('');assert.equal(r.status,0,r.log);assert.ok(!g.o.calls.some(c=>c.includes('DELETE')));});
});
test('a withdrawal that is not confirmed raises an alert',async()=>{
 const alert=async(options,prepare=()=>{},id)=>using(options,async g=>{const d=(await g.create()).out;prepare(g,d);const r=await g.withdraw(id??d.release_id);assert.notEqual(r.status,0,r.log);assert.match(r.log,/::error title=Brouillon/);assert.ok(!r.log.includes(WRITE));});
 await alert({keeps:true});
 await alert({},(g,d)=>{g.o.releases.get(+d.release_id).draft=false;});
 await alert({},g=>{g.o.releases.set(5,{id:5,tag_name:`noor-prive-${RUN}-1`,draft:true,assets:[]});});
 await alert({},g=>{g.o.releases.set(5,{id:5,tag_name:`noor-prive-${RUN}-1`,draft:true,assets:[]});},'');
 for(const code of [403,500])await alert({},g=>{g.o.answer=()=>[code];});
 const r=await using({},async g=>{const x=await g.run(script('withdraw-alert','Warn that a draft may remain'),{TAG:'noor-prive-77-1'});assert.notEqual(x.status,0);assert.match(x.log,/noor-prive-77-1/);});
});
test('a draft of another attempt proves nothing and is never signed into',()=>using({},async g=>{
 const d=(await g.create()).out;assert.equal(d.attempt,'1');assert.equal((await g.withdraw(d.release_id)).status,0);
 for(const env of [{GITHUB_RUN_ATTEMPT:'2'},{DRAFT_ATTEMPT:''}]){const r=await g.check(d,d.witness,env);assert.notEqual(r.status,0);assert.match(r.log,/another attempt/);}
 const again=(await g.create()).out;assert.equal((await g.confirm(again)).status,0);assert.notEqual((await g.confirm(again,{GITHUB_RUN_ATTEMPT:'2'})).status,0);
}));
test('signing needs a new approval by the owner, given during this attempt',async()=>{
 const other={...APPROVAL,user:{login:'other'}},rejected={...APPROVAL,state:'rejected'},elsewhere={...APPROVAL,environments:[{name:'github-pages'}]};
 // GitHub keeps the earlier attempts in the history: none of them may count.
 for(const earlier of [[],[APPROVAL],[rejected],[APPROVAL,other]]){
  for(const given of [[],[rejected],[other],[elsewhere],[APPROVAL,other],[APPROVAL,rejected],[APPROVAL,APPROVAL]])
   await using({approvals:[...earlier]},async g=>{const d=(await g.create()).out,r=await g.confirm(d,{},given);assert.notEqual(r.status,0,JSON.stringify([earlier,given]));assert.match(r.log,/No new approval/);});
  await using({approvals:[...earlier]},async g=>{const d=(await g.create()).out,r=await g.confirm(d);assert.equal(r.status,0,r.log);});
 }
 await using({approvals:[APPROVAL]},async g=>{const d=(await g.create()).out;for(const APPROVALS of ['','[0]','null'])assert.notEqual((await g.confirm(d,{APPROVALS})).status,0);});
 await using({answer:q=>q.path.endsWith('/approvals')?[500]:null},async g=>{assert.notEqual((await g.create()).status,0);assert.equal(g.o.releases.size,0);});
});
test('a draft deleted or changed after the delivery is never a success, although everything is refused',async()=>{
 const after=async(change,{refused=true,env}={})=>using({},async g=>{
  const d=(await g.create()).out;assert.equal((await g.check(d)).status,0);assert.equal((await g.confirm(d)).status,0);const done=await g.deliver(d);assert.equal(done.status,0,done.log);
  change?.(g.o,g.o.releases.get(+d.release_id));const negative=await g.check(d,done.out.files);
  if(refused){assert.equal(negative.status,0,negative.log);assert.ok(!/demonstrated/.test(negative.log));}
  const r=await g.prove(d,done.out,env);assert.notEqual(r.status,0,String(change));assert.match(r.log,/::error::Delivery not proven/);assert.ok(!/demonstrated/.test(r.log)&&!r.log.includes(WRITE));
  const w=await g.withdraw(d.release_id);return w;});
 const file=(x,name)=>x.assets.find(a=>a.name===name);
 assert.equal((await after((o,x)=>o.releases.delete(x.id))).status,0,'the withdrawal then confirms the absence');
 for(const name of ['app-debug.apk','provenance.zip','temoin.txt']){
  await after((o,x)=>{x.assets=x.assets.filter(a=>a.name!==name);});
  await after((o,x)=>{file(x,name).body=Buffer.from('other');});
  await after((o,x)=>{file(x,name).id=o.next++;});
 }
 await after((o,x)=>{x.assets.push({id:o.next++,name:'extra',body:Buffer.from('x')});});
 await after((o,x)=>{x.tag_name='noor-prive-77-2';});
 await after((o,x)=>{o.releases.delete(x.id);o.releases.set(o.next,{...x,id:o.next++});});
 await after((o,x)=>{x.draft=false;},{refused:false});
 for(const env of [{GITHUB_RUN_ATTEMPT:'2'},{DRAFT_ATTEMPT:''},{FILES:'[]'},{FILES:''},{HASHES:'{}'},{HASHES:''},{RELEASE_ID:''},{DRAFT_TOKEN:READ}])await after(null,{env});
});
test('the workflow order, permissions and gates cannot be bypassed',()=>{
 const branch="github.event_name != 'pull_request' && github.ref == 'refs/heads/review/duas-audio-v86'",needs=j=>jobs[j].match(/^    needs: (.*)$/m)[1];
 assert.match(jobs['private-draft'],new RegExp(('if: '+branch).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));assert.ok(jobs['tested-apk'].includes('if: '+branch));
 assert.match(needs('witness-check'),/private-draft/);assert.match(needs('tested-apk'),/private-draft, witness-check/);assert.match(needs('private-check'),/tested-apk/);assert.match(needs('delivery-proof'),/private-check/);
 for(const j of ['witness-check','private-check'])assert.match(jobs[j],/^    permissions:\n      contents: read\n    steps:/m,j);
 assert.ok(!/uses:|DELETE|POST|PATCH|--data|secrets\./.test(jobs['delivery-proof']));
 assert.match(jobs['tested-apk'],/^    environment: noor-apk-prive$/m);
 for(const j of ['private-draft','witness-check','tested-apk','private-check','delivery-proof'])assert.ok(!/always\(\)|continue-on-error|\|\| true/.test(jobs[j]),j);
 const failed="if: always() && needs.private-draft.result != 'skipped' && needs.delivery-proof.result != 'success'";
 assert.ok(jobs.withdraw.includes(failed+'\n'));assert.ok(jobs['withdraw-alert'].includes(failed+" && needs.withdraw.result != 'success'\n"));
 const exact='TAG: noor-prive-${{ github.run_number }}-${{ needs.private-draft.outputs.attempt || github.run_attempt }}\n';assert.ok(jobs.withdraw.includes(exact)&&jobs['withdraw-alert'].includes(exact));
 // Every action of the jobs that hold a token or the key is pinned to a commit.
 for(const j of ['private-draft','witness-check','tested-apk','private-check','delivery-proof','withdraw','withdraw-alert'])for(const [,ref] of jobs[j].matchAll(/uses: [^@\s]+@(\S+)/g))assert.match(ref,/^[0-9a-f]{40}$/,j);
 assert.deepEqual([...jobs['tested-apk'].matchAll(/uses: (\S+)/g)].map(m=>m[1]),['actions/download-artifact@d3f86a106a0bac45b974a628896c90dbdf5c8093','actions/download-artifact@d3f86a106a0bac45b974a628896c90dbdf5c8093','actions/setup-java@cf277c60eb25467037889841efdb72551f06f6c3']);
 // Write permission: only the jobs that touch the draft.
 const writers=Object.keys(jobs).filter(j=>/: write/.test(jobs[j]));assert.deepEqual(writers,['private-draft','tested-apk','delivery-proof','withdraw']);
 for(const j of Object.keys(jobs))assert.match(jobs[j],/^    permissions:/m,j);
 for(const j of writers){assert.ok(!jobs[j].includes('actions/checkout'),j);assert.match(jobs[j],/permissions:\n      contents: write\n(?!      (?!actions: read\n))/);}
 assert.deepEqual(steps('tested-apk').filter(s=>s.includes('github.token')).map(s=>s.match(/name: (.*)/)[1]),['Confirm the owner\'s approval and the unchanged draft','Deliver into the private draft']);
 assert.ok(!steps('tested-apk').some(s=>s.includes('github.token')&&s.includes('KEYSTORE')));assert.match(step('tested-apk','Set up signing tools'),/token: ''/);
 // The checks use GitHub itself: the test addresses are never set.
 assert.ok(!/^\s+(API|WEB|UPLOADS|ROUNDS|PAUSE|TRIES|WAIT):/m.test(flow));
});
test('no workflow publishes a release, uploads the signed APK as an artifact or deletes an artifact',()=>{
 const dir=new URL('.github/workflows/',root);
 for(const f of readdirSync(dir)){const text=read('.github/workflows/'+f);
  assert.ok(!/gh release|action-gh-release|create-release|draft["']?\s*[:=]\s*["']?false|make_latest|-X PATCH[^\n]*releases/i.test(text),f);
  assert.ok(!/DELETE[^\n]*artifacts|delete-artifact/i.test(text),f);}
 assert.ok(!jobs['tested-apk'].includes('upload-artifact'));assert.equal((flow.match(/draft:true/g)||[]).length,1);
});
test('the signing step is byte for byte the one that signed the installed version',()=>{
 const sha=createHash('sha256').update(step('tested-apk','Verify APK signing and certificate continuity')).digest('hex');
 assert.equal(sha,'e471aab8fc28279f58af5ef600b8ae909649adc5765c266639688c3d5a9fb5f8');
});
test('signing does not start unless the owner alone approves, for the signing branch alone',()=>using({},async g=>{
 const code=script('signing-settings','Check delivery prerequisites'),bin=mkdtempSync(join(tmpdir(),'noor-gh-'));
 const user=login=>({type:'User',reviewer:{login}}),env=(reviewers=[user('Demirerol35-Max')],more={},self=false)=>({can_admins_bypass:false,deployment_branch_policy:{protected_branches:false,custom_branch_policies:true},protection_rules:[{type:'required_reviewers',prevent_self_review:self,reviewers},{type:'branch_policy'}],...more});
 const branches=(...names)=>({total_count:names.length,branch_policies:names.map(n=>typeof n==='string'?{name:n,type:'branch'}:n)}),signing='review/duas-audio-v86';
 const settings=(e,b,vars={})=>{writeFileSync(join(bin,'env.json'),JSON.stringify(e));writeFileSync(join(bin,'branches.json'),JSON.stringify(b));
  writeFileSync(join(bin,'gh'),`#!/bin/sh\ncase "$2" in\n */noor-apk-prive) f=env.json;; */deployment-branch-policies*) f=branches.json;; *) exit 9;;\nesac\n[ "$(cat "${bin}/$f")" != null ] && cat "${bin}/$f"\n`,{mode:0o755});
  return g.run(code,{PATH:bin+':'+process.env.PATH,HAS_KEY:'true',HAS_PIN:'true',HAS_READER:'true',...vars});};
 let r=await settings(env(),branches(signing));assert.equal(r.status,0,r.log);assert.equal(r.out.enabled,'true');
 const silent=env();delete silent.can_admins_bypass;r=await settings(silent,branches(signing));assert.equal(r.status,0,r.log);assert.match(r.log,/::warning::.*bypass/);
 const bad={'no environment':[null,branches(signing)],'no rule':[env([],{protection_rules:[]}),branches(signing)],'no approver':[env([]),branches(signing)],'other approver':[env([user('other')]),branches(signing)],'second approver':[env([user('demirerol35-max'),user('other')]),branches(signing)],
  'team':[env([{type:'Team',reviewer:{slug:'demirerol35-max'}}]),branches(signing)],'self-review blocked':[env(undefined,{},true),branches(signing)],'admin bypass':[env(undefined,{can_admins_bypass:true}),branches(signing)],'any branch':[env(undefined,{deployment_branch_policy:null}),branches(signing)],
  'protected branches':[env(undefined,{deployment_branch_policy:{protected_branches:true,custom_branch_policies:false}}),branches(signing)],'unreadable branches':[env(),null],'no branch':[env(),branches()],'pattern':[env(),branches('review/*')],'second branch':[env(),branches(signing,'main')],'tag':[env(),branches({name:signing,type:'tag'})]};
 for(const [name,[e,b]] of Object.entries(bad)){r=await settings(e,b);assert.notEqual(r.status,0,name);assert.match(r.log,/::error::Environment/,name);assert.equal(r.out.enabled,undefined,name);}
 for(const vars of [{HAS_READER:'false'},{HAS_PIN:'false'}]){r=await settings(env(),branches(signing),vars);assert.notEqual(r.status,0);assert.equal(r.out.enabled,undefined);}
 r=await settings(null,null,{HAS_KEY:'false',HAS_PIN:'false'});assert.equal(r.status,0);assert.equal(r.out.enabled,undefined,'without a key nothing is signed');
 rmSync(bin,{recursive:true,force:true});
}));
