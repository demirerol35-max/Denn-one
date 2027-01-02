import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,writeFile,mkdir,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {inspectCorpusWav,validateRecitationCorpus,prepareRecitationReplayStudy} from '../scripts/recitation-corpus.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
function wave({rate=16000,samples=1600,signal=1000,variant=0}={}){
 const b=Buffer.alloc(44+samples*2);
 b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);
 b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);
 b.write('data',36);b.writeUInt32LE(samples*2,40);
 for(let i=0;i<samples;i++)b.writeInt16LE(i===0?variant:signal*(i%2?-1:1),44+i*2);
 return b;
}
const passage={surah:112,from:1,to:2};
const entry=(n,split='dev',speaker='S001')=>({
 id:'R'+String(n).padStart(4,'0'),speaker,split,level:'beginner',mode:'scripted',edition:'hafs',
 environment:'quiet',device:'s25u',motherLanguage:'fr',gender:'withheld',recitationMode:'read',
 expectedDurationMs:100,distanceCm:20,snrDb:null,consentVersion:'C1',adult:true,consentConfirmed:true,
 labelsReviewed:false,passage,expected:[{surah:112,ayah:1,word:2,errorClass:'omitted_word',timeMs:20}],eventsOther:[],
 sha256:hash(wave({variant:n}))
});
const rightsFor=(manifest,extra={})=>({version:1,corpusId:manifest.corpusId,documents:[{id:'D1',kind:manifest.source==='synthetic'?'generated':'volunteer',
 origin:'test fixture computed by this test',sha256:'1'.repeat(64),signed:'2026-01-01',expires:null,withdrawn:false,adult:true,readBy:'owner',
 speakers:[...new Set(manifest.recordings.map(r=>r.speaker))],uses:['ai_evaluation'],...extra}],recordings:Object.fromEntries(manifest.recordings.map(r=>[r.id,'D1']))});
async function withCorpus(fn){
 const directory=await mkdtemp(join(tmpdir(),'noor-corpus-test-'));
 try{
  await mkdir(join(directory,'recordings'));
  const manifest={version:1,corpusId:'synthetic-fixture',edition:'hafs',source:'synthetic',passages:[passage],
   recordings:[entry(1),{...entry(2,'test','S002'),mode:'clean',expected:[]}]};
  const save=async()=>{await writeFile(join(directory,'rights.json'),JSON.stringify(rightsFor(manifest)));await writeFile(join(directory,'manifest.json'),JSON.stringify(manifest))};
  for(let n=1;n<=2;n++)await writeFile(join(directory,'recordings',entry(n).id+'.wav'),wave({variant:n}));
  await save();
  await fn({directory,manifest,save});
 }finally{await rm(directory,{recursive:true,force:true})}
}
test('PCM WAV inspection validates actual duration, amplitude, clipping and silence',()=>{
 const result=inspectCorpusWav(wave());
 assert.equal(result.durationMs,100);assert.ok(result.rmsDbfs > -45);assert.equal(result.clippedFraction,0);
 assert.equal(inspectCorpusWav(wave({signal:0})).rmsDbfs,null);
 assert.ok(inspectCorpusWav(wave({signal:32767})).clippedFraction>.005);
 assert.throws(()=>inspectCorpusWav(wave({rate:44100})),/PCM16 mono 16 kHz/);
 const broken=wave();broken.writeUInt32LE(0xFFFFFF,40);
 assert.throws(()=>inspectCorpusWav(broken),/truncated/);
});
test('pilot validates private WAV digests and summarizes only aggregate information',async()=>{
 await withCorpus(async({directory,manifest,save})=>{
  const report=await validateRecitationCorpus(directory);
  assert.equal(report.audioFilesHashVerified,2);assert.equal(report.summary.speakers,2);
  assert.equal(report.summary.byClass.omitted_word,1);assert.equal(report.bySplit.test.cleanDurationMs,100);
  assert.equal(report.quality.rejectedRecordings,0);assert.equal(report.freezeChecksPassed,false);
  assert.ok(report.blockers.includes('real-annotated-audio-required'));
  assert.ok(report.blockers.includes('teacher-passage-review-required'));
  assert.equal(report.acousticAccuracyVerified,false);
  assert.equal(report.humanApprovalsIndependentlyVerified,false);
  assert.doesNotMatch(JSON.stringify(report),/R000[12]|S00[12]|\.wav|omitted_word","timeMs/);
  const old=report.manifestSha256;
  manifest.approvals={passages:true,consent:true,labels:true,kappa:.85};await save();
  const changed=await validateRecitationCorpus(directory);
  assert.notEqual(changed.manifestSha256,old);assert.equal(changed.freezeChecksPassed,false);
 });
});
test('no speaker may cross splits; duplicate files are not independent samples',async()=>{
 await withCorpus(async({directory,manifest,save})=>{
  manifest.recordings[1].speaker='S001';await save();
  await assert.rejects(validateRecitationCorpus(directory),/speaker leakage/);
  manifest.recordings[1].speaker='S002';manifest.recordings[1].sha256=manifest.recordings[0].sha256;await save();
  await assert.rejects(validateRecitationCorpus(directory),/invalid metadata/);
 });
});
test('changed WAV bytes or invalid time and passage labels are rejected',async()=>{
 await withCorpus(async({directory,manifest,save})=>{
  const path=join(directory,'recordings','R0001.wav');
  await writeFile(path,wave({variant:20}));await assert.rejects(validateRecitationCorpus(directory),/SHA-256 mismatch/);
  await writeFile(path,wave({variant:1}));manifest.recordings[0].expected[0].timeMs=200;await save();
  await assert.rejects(validateRecitationCorpus(directory),/invalid annotation/);
  manifest.recordings[0].expected[0].timeMs=20;manifest.recordings[0].expected[0].ayah=3;await save();
  await assert.rejects(validateRecitationCorpus(directory),/invalid annotation/);
 });
});
test('privacy and edition controls reject minors, missing consent, unapproved passages and mixed readings',async()=>{
 await withCorpus(async({directory,manifest,save})=>{
  const row=manifest.recordings[0],original={...row};
  for(const change of [{adult:false},{consentConfirmed:false},{edition:'warsh'},{passage:{surah:112,from:1,to:3}},{id:'../../out'}]){
   manifest.recordings[0]={...original,...change};await save();
   await assert.rejects(validateRecitationCorpus(directory),/invalid metadata/);
  }
  manifest.recordings[0]=original;await save();
  await assert.rejects(validateRecitationCorpus(directory,{repositoryRoot:directory}),/outside the repository/);
 });
});
test('weak, clipped or wrong-duration audio is recorded as rejected without silently removing it',async()=>{
 await withCorpus(async({directory,manifest,save})=>{
  const low=wave({signal:0,variant:1}),high=wave({signal:32767,variant:2});
  for(const [i,b] of [low,high].entries()){
   const row=manifest.recordings[i];row.sha256=hash(b);
   await writeFile(join(directory,'recordings',row.id+'.wav'),b);
  }
  manifest.recordings[0].expectedDurationMs=200;await save();
  const report=await validateRecitationCorpus(directory);
  assert.equal(report.quality.lowLevel,1);assert.equal(report.quality.clipping,1);assert.equal(report.quality.duration,1);
  assert.equal(report.quality.rejectedRecordings,2);assert.equal(report.summary.recordings,2);
  assert.ok(report.blockers.includes('wav-quality-rejections'));
 });
});
test('symlinked files are not ingested and error does not expose private paths',async()=>{
 await withCorpus(async({directory})=>{
  const path=join(directory,'recordings','R0001.wav'),other=join(directory,'other.wav');
  await writeFile(other,wave({variant:1}));await rm(path);await symlink(other,path);
  await assert.rejects(validateRecitationCorpus(directory),e=>e.message==='recording #1: invalid private file');
 });
});
test('clean recording with an error annotation cannot inflate clean exposure',async()=>{
 await withCorpus(async({directory,manifest,save})=>{
  manifest.recordings[0].mode='clean';await save();
  await assert.rejects(validateRecitationCorpus(directory),/clean recording has error labels/);
 });
});
test('duplicate annotations and synthetic-noise copies cannot silently count toward the primary freeze',async()=>{
 await withCorpus(async({directory,manifest,save})=>{
  const row=manifest.recordings[0];row.expected.push({...row.expected[0]});await save();
  await assert.rejects(validateRecitationCorpus(directory),/duplicate error annotation/);
  row.expected.pop();row.environment='synthetic_noise';await save();
  const report=await validateRecitationCorpus(directory);
  assert.equal(report.primarySummary.recordings,1);assert.equal(report.syntheticNoiseSummary.recordings,1);
  assert.ok(report.blockers.includes('synthetic-noise-variants-require-separate-study'));
 });
});
test('CLI reports a pilot and rejects an unfrozen fixture with a nonzero exit',async()=>{
 const {spawnSync}=await import('node:child_process');
 const {fileURLToPath}=await import('node:url');
 await withCorpus(async({directory})=>{
  const cli=fileURLToPath(new URL('../scripts/run-recitation-corpus.mjs',import.meta.url));
  const pilot=spawnSync(process.execPath,[cli,directory],{encoding:'utf8'});
  assert.equal(pilot.status,0);assert.equal(JSON.parse(pilot.stdout).audioFilesHashVerified,2);
  const freeze=spawnSync(process.execPath,[cli,'--freeze',directory],{encoding:'utf8'});
  assert.equal(freeze.status,1);assert.equal(JSON.parse(freeze.stdout).freezeChecksPassed,false);
  assert.doesNotMatch(freeze.stdout+freeze.stderr,/R000[12]|S00[12]|\.wav/);
 });
});
test('a structurally complete simulated corpus still cannot freeze as real audio',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'noor-corpus-complete-fixture-'));
 try{
  await mkdir(join(directory,'recordings'));
  const manifest={version:1,corpusId:'synthetic-structure',edition:'hafs',source:'synthetic',passages:[passage],
   approvals:{passages:true,consent:true,labels:true,kappa:.9},recordings:[]};
  const files=[];
  const classes=['wrong_word','omitted_word','added_word','skipped_passage'];
  for(let i=0;i<30;i++)for(let j=0;j<13;j++){
   const n=i*13+j+1,row=entry(n,i<9?'dev':'test','S'+String(i+1).padStart(3,'0'));
   row.level=['beginner','intermediate','hafiz'][i%3];
   row.mode=j<6?'clean':j<12?'scripted':'spontaneous';
   row.expected=j>=6&&j<12?[{...row.expected[0],errorClass:classes[(j-6)%4]}]:[];
   row.labelsReviewed=true;
   manifest.recordings.push(row);
   files.push(writeFile(join(directory,'recordings',row.id+'.wav'),wave({variant:n})));
  }
  await Promise.all(files);
  await writeFile(join(directory,'rights.json'),JSON.stringify(rightsFor(manifest)));
  await writeFile(join(directory,'manifest.json'),JSON.stringify(manifest));
  const result=await validateRecitationCorpus(directory);
  assert.equal(result.audioFilesHashVerified,390);
  assert.equal(result.summary.speakers,30);
  assert.deepEqual(result.blockers,['real-annotated-audio-required']);
  assert.equal(result.freezeChecksPassed,false);
  // Synthetic PCM and fake declarations only: the structure alone must not
  // open the real-study path without the independently pinned reference.
  manifest.source='annotated_audio';
  await writeFile(join(directory,'rights.json'),JSON.stringify(rightsFor(manifest)));
  await writeFile(join(directory,'manifest.json'),JSON.stringify(manifest));
  const declared=await validateRecitationCorpus(directory);
  assert.equal(declared.freezeChecksPassed,true);
  await assert.rejects(prepareRecitationReplayStudy(directory,{split:'test',manifestSha256:declared.manifestSha256}),/verified pinned word-coordinate audit required/);
 }finally{await rm(directory,{recursive:true,force:true})}
});

async function prepared(directory,split='dev'){
 const {manifestSha256}=await validateRecitationCorpus(directory);
 return prepareRecitationReplayStudy(directory,{split,manifestSha256});
}
function engine(plan,results,id='candidate'){
 return {id,split:plan.split,manifestSha256:plan.manifestSha256,results};
}
function outcome(input,detected=[]){
 return {recordingId:input.recordingId,audioSha256:input.audioSha256,status:'complete',detected};
}
test('local replay plan exposes only committed inputs for the explicitly selected split',async()=>{
 await withCorpus(async({directory,manifest,save})=>{
  const study=await prepared(directory);
  assert.equal(study.plan.inputs.length,1);assert.equal(study.plan.split,'dev');
  assert.equal(study.plan.inputs[0].recordingId,'R0001');
  assert.equal(study.plan.inputs[0].durationMs,100);
  assert.equal(study.plan.postAudioMs,4500);
  assert.doesNotMatch(JSON.stringify(study.plan),/speaker|S001|S002|expected|consent|labelsReviewed|R0002|\.wav/);
  assert.equal(hash(await study.readAudio('R0001')),study.plan.inputs[0].audioSha256);
  await assert.rejects(study.readAudio('R0002'),/selected split/);
  await assert.rejects(study.readAudio('../manifest.json'),/selected split/);
  await writeFile(join(directory,'recordings','R0001.wav'),wave({variant:23}));
  await assert.rejects(study.readAudio('R0001'),/SHA-256 mismatch/);
  await writeFile(join(directory,'recordings','R0001.wav'),wave({variant:1}));
  manifest.approvals={passages:true};await save();
  await assert.rejects(prepareRecitationReplayStudy(directory,{split:'dev',manifestSha256:study.plan.manifestSha256}),/commitment mismatch/);
  await assert.rejects(prepareRecitationReplayStudy(directory,{}),/explicit split/);
 });
});
test('paired replay retains EOF callback latency and excludes all incomplete engine scores',async()=>{
 await withCorpus(async({directory})=>{
  const study=await prepared(directory),p=study.plan,input=p.inputs[0];
  const detection={surah:112,ayah:1,word:2,errorClass:'omitted_word',state:'confirmed',timeMs:140,privateMetadata:'never expose'};
  const ok=engine(p,[outcome(input,[detection])]);
  const incomplete=study.evaluate([ok,engine(p,[],'missing')]);
  assert.equal(incomplete.complete,false);assert.equal(incomplete.benchmark,null);
  assert.deepEqual(incomplete.completion,[{id:'candidate',completed:1,failed:0,missing:0},{id:'missing',completed:0,failed:0,missing:1}]);
  const failed=study.evaluate([ok,engine(p,[{recordingId:input.recordingId,audioSha256:input.audioSha256,status:'failed'}],'broken')]);
  assert.equal(failed.complete,false);assert.equal(failed.completion[1].failed,1);assert.equal(failed.benchmark,null);
  const completed=study.evaluate([ok,engine(p,[outcome(input)],'silent')]);
  assert.equal(completed.complete,true);assert.equal(completed.benchmark.reports[0].overall.tp,1);
  assert.equal(completed.benchmark.reports[0].overall.latencyMs.p95,120);
  assert.equal(completed.benchmark.reports[0].overall.durationMs,100);
  assert.equal(completed.benchmark.reports[1].overall.fn,1);
  assert.equal(completed.referenceParityVerified,false);assert.equal(completed.acousticAccuracyVerified,false);
  assert.doesNotMatch(JSON.stringify(completed),/R0001|S001|privateMetadata|never expose/);
 });
});
test('result commitment, audio hash, split, passage and bounded alerts are mandatory',async()=>{
 await withCorpus(async({directory})=>{
  const study=await prepared(directory),p=study.plan,input=p.inputs[0];
  const row=outcome(input);
  const alert={surah:112,ayah:1,word:2,errorClass:'omitted_word',state:'confirmed',timeMs:50};
  const rejects=[
   {...engine(p,[row]),manifestSha256:'0'.repeat(64)},
   {...engine(p,[row]),split:'test'},
   engine(p,[{...row,audioSha256:'0'.repeat(64)}]),
   engine(p,[{...row,recordingId:'R0002'}]),
   engine(p,[{...row,status:'failed'}]),
   engine(p,[{...row,status:'unknown'}]),
   ...[{ayah:3},{surah:113},{timeMs:4601},{state:'uncertain'},{word:0}].map(change=>engine(p,[outcome(input,[{...alert,...change}])]))
  ];
  for(const entry of rejects)assert.throws(()=>study.evaluate([entry]),/invalid replay study/);
  assert.throws(()=>study.evaluate([engine(p,[row]),engine(p,[row])]),/invalid replay study/);
 });
});
test('real audio declarations cannot bypass freeze gates and rejected audio cannot be replayed as pilot',async()=>{
 await withCorpus(async({directory,manifest,save})=>{
  manifest.source='annotated_audio';await save();
  await assert.rejects(prepared(directory),/not ready to freeze/);
  manifest.source='synthetic';
  const low=wave({signal:0,variant:1});
  manifest.recordings[0].sha256=hash(low);await writeFile(join(directory,'recordings','R0001.wav'),low);await save();
  await assert.rejects(prepared(directory),/accepted WAV quality/);
 });
});

test('synthetic study does not claim coordinate verification and counterfeit proof is rejected',async()=>{
 await withCorpus(async({directory})=>{
  const study=await prepared(directory);
  assert.equal(study.plan.wordCoordinateParityVerified,false);
  assert.equal(study.plan.referenceCommitment,null);
  await assert.rejects(prepareRecitationReplayStudy(directory,{split:study.plan.split,
   manifestSha256:study.plan.manifestSha256,coordinateAudit:{pinnedReferenceVerified:true,wordCoordinateParityVerified:true}}),
   /verified pinned word-coordinate audit required/);
  const completed=study.evaluate([engine(study.plan,[outcome(study.plan.inputs[0])])]);
  assert.equal(completed.wordCoordinateParityVerified,false);
 });
});

test('no measurement starts without the written permission of every speaker, whatever the declared source',async()=>{
 await withCorpus(async({directory,manifest,save})=>{
  const path=join(directory,'rights.json'),measure=async()=>{const {manifestSha256}=await validateRecitationCorpus(directory);return prepareRecitationReplayStudy(directory,{split:'dev',manifestSha256})};
  const refused=async(rights,why)=>{rights===null?await rm(path,{force:true}):await writeFile(path,typeof rights==='string'?rights:JSON.stringify(rights));
   await assert.rejects(measure(),error=>{assert.match(error.message,/^recording permissions incomplete: /);assert.match(error.message,why);assert.doesNotMatch(error.message,/R000|S00|noor-corpus/);return true})};
  await refused(null,/invalid-rights-file/);await refused('{',/invalid-rights-file/);
  for(const [extra,why] of [[{uses:['publication']},/evaluation-not-permitted/],[{withdrawn:'2026-02-02'},/permission-withdrawn/],[{expires:'2026-02-02'},/permission-expired/],[{origin:'everyayah.com'},/excluded/],
   [{speakers:['S001']},/another-speaker/],[{kind:'volunteer'},/source-and-permission-disagree/],[{readBy:'nobody'},/not-read/]])await refused(rightsFor(manifest,extra),why);
  await save();assert.equal((await measure()).plan.permissionsChecked,true);
  // Real voices are held to the same rule before any other gate.
  manifest.source='annotated_audio';await save();await refused(rightsFor(manifest,{kind:'generated'}),/source-and-permission-disagree/);
 });
});
test('a permission withdrawn during the study stops the next playback',async()=>{
 await withCorpus(async({directory,manifest})=>{
  const study=await prepared(directory);await study.readAudio('R0001');
  await writeFile(join(directory,'rights.json'),JSON.stringify(rightsFor(manifest,{withdrawn:'2026-03-03'})));
  await assert.rejects(study.readAudio('R0001'),/permission-withdrawn/);
 });
});
test('no recording is opened without complete permissions, and each file is checked again, validation included',async()=>{
 const fs=(await import('node:fs/promises')).default,{syncBuiltinESMExports}=await import('node:module'),names=['readFile','open','lstat','stat','realpath'],real=Object.fromEntries(names.map(n=>[n,fs[n]]));
 // Every access to a WAV through the file functions is recorded, even a look at its size.
 let opened=[],afterRead=null;
 for(const name of names)fs[name]=async(...args)=>{const wav=/R\d+\.wav$/.exec(String(args[0]))?.[0];if(wav)opened.push(wav);const result=await real[name](...args);if(wav&&name==='readFile')await afterRead?.(wav);return result};
 syncBuiltinESMExports();
 try{
  for(const source of ['synthetic','annotated_audio'])await withCorpus(async({directory,manifest,save})=>{
   manifest.source=source;await save();
   const path=join(directory,'rights.json'),complete=JSON.stringify(rightsFor(manifest));
   const one=rightsFor(manifest);delete one.recordings.R0002;
   const incomplete=[[null,/invalid-rights-file/],['{',/invalid-rights-file/],[one,/recording-without-permission/],
    ...[[{withdrawn:'2026-02-02'},/permission-withdrawn/],[{expires:'2026-02-02'},/permission-expired/],[{uses:['publication']},/evaluation-not-permitted/],[{speakers:['S001']},/another-speaker/],[{origin:'everyayah.com'},/excluded/]].map(([extra,why])=>[rightsFor(manifest,extra),why])];
   const {manifestSha256}=await validateRecitationCorpus(directory);
   assert.deepEqual([...new Set(opened)],['R0001.wav','R0002.wav'],'the recorder sees real reads');
   for(const [rights,why] of incomplete){
    await rm(path,{force:true});if(rights!==null)await writeFile(path,typeof rights==='string'?rights:JSON.stringify(rights));
    for(const use of [()=>validateRecitationCorpus(directory),()=>prepareRecitationReplayStudy(directory,{split:'dev',manifestSha256})]){opened=[];await assert.rejects(use(),why);assert.deepEqual(opened,[],String(why))}
   }
   // Withdrawn while the first file is being read: the second one stays closed.
   for(const use of [()=>validateRecitationCorpus(directory),()=>prepareRecitationReplayStudy(directory,{split:'dev',manifestSha256})]){
    await writeFile(path,complete);opened=[];afterRead=()=>writeFile(path,JSON.stringify(rightsFor(manifest,{withdrawn:'2026-03-03'})));
    await assert.rejects(use(),/^Error: recording #2: recording permissions incomplete: permission-withdrawn$/);afterRead=null;
    assert.deepEqual([...new Set(opened)],['R0001.wav']);
   }
   // Withdrawn after the preparation of a study: its playback opens nothing either.
   if(source==='synthetic'){await writeFile(path,complete);const study=await prepareRecitationReplayStudy(directory,{split:'dev',manifestSha256});await rm(path);opened=[];await assert.rejects(study.readAudio('R0001'),/permissions incomplete/);assert.deepEqual(opened,[])}
   opened=[];
  });
 }finally{Object.assign(fs,real);syncBuiltinESMExports()}
});
