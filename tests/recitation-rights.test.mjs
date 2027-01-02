import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {rightsProblems,EXCLUDED_SOURCES} from '../scripts/verify-recitation-rights.mjs';

const manifest={corpusId:'noor-1',recordings:[{id:'R0001',speaker:'S001'},{id:'R0002',speaker:'S002'}]};
const doc=(n,extra={})=>({id:'D'+n,kind:'volunteer',origin:'recorded for Noor Al-Imene',sha256:String(n).repeat(64),signed:'2026-06-01',expires:null,withdrawn:false,adult:true,readBy:'owner',speakers:['S00'+n],uses:['ai_evaluation'],...extra});
const rights=(extra={},more={})=>({version:1,corpusId:'noor-1',documents:[doc(1,extra),doc(2)],recordings:{R0001:'D1',R0002:'D2'},...more}),today='2027-03-01';
test('a complete set of permissions is accepted',()=>assert.deepEqual(rightsProblems(manifest,rights(),today),[]));
test('any missing, limited, withdrawn or expired permission blocks the evaluation',()=>{
 for(const [extra,why] of [[{uses:['publication']},'evaluation-not-permitted'],[{withdrawn:true},'permission-withdrawn'],[{withdrawn:'2027-02-02'},'permission-withdrawn'],[{expires:'2027-02-28'},'permission-expired'],[{expires:undefined},'permission-expired'],[{adult:false},'adult-not-confirmed'],[{readBy:''},'document-not-read-by-owner'],[{kind:'dataset'},'unknown-permission-kind'],[{speakers:['S009']},'permission-of-another-speaker'],[{origin:'everyayah.com'},'excluded-or-unknown-source'],[{origin:''},'excluded-or-unknown-source']])assert.deepEqual(rightsProblems(manifest,rights(extra),today),[why]);
 assert.deepEqual(rightsProblems(manifest,rights({},{recordings:{R0001:'D1'}}),today),['recording-without-permission']);
 assert.ok(rightsProblems(manifest,rights({signed:'2027-04-01'}),today).includes('invalid-document'));
 assert.deepEqual(rightsProblems(manifest,rights({},{corpusId:'other'}),today),['invalid-rights-file']);assert.deepEqual(rightsProblems({corpusId:'noor-1',recordings:[]},rights(),today),['no-recordings']);
 for(const x of ['EveryAyah','Quran Foundation','audio.qurancdn.com','cdn.islamic.network'])assert.match(x,EXCLUDED_SOURCES);
});
test('the command stops on a problem and prints no identifier or path',()=>{
 const folder=mkdtempSync(join(tmpdir(),'noor-rights-'));
 try{
  const run=()=>spawnSync(process.execPath,[new URL('../scripts/verify-recitation-rights.mjs',import.meta.url).pathname,folder],{encoding:'utf8'});
  assert.equal(run().status,1);
  writeFileSync(join(folder,'manifest.json'),JSON.stringify(manifest));writeFileSync(join(folder,'rights.json'),JSON.stringify(rights({uses:[]})));
  const got=run();assert.equal(got.status,1);assert.match(got.stderr,/evaluation-not-permitted/);assert.doesNotMatch(got.stdout+got.stderr,/R0001|S001|noor-rights/);
  assert.equal(spawnSync(process.execPath,[new URL('../scripts/verify-recitation-rights.mjs',import.meta.url).pathname,'.'],{encoding:'utf8',cwd:new URL('../',import.meta.url).pathname}).status,1);
 }finally{rmSync(folder,{recursive:true,force:true})}
});
