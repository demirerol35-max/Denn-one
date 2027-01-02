import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {NOOR_EDITIONS,NOOR_AUTHORISATIONS,NOOR_USES,noorMayOpen} from '../noor-sources.mjs';
import {offlineProblems,onlineProblems} from '../scripts/verify-noor-release.mjs';
import {sha256,sourceFingerprint} from '../scripts/build-noor-packs.mjs';

const real=path=>readFileSync(new URL('../'+path.replace(/^data\/noor-/,'tests/fixtures/noor-packs/noor-'),import.meta.url)),entry=NOOR_EDITIONS.find(e=>e.key==='turkish_rwwad');
// A pack changed together with its reviewed fingerprint: the other checks must still hold.
const changed=(change,e=entry)=>{const pack=JSON.parse(real(e.path));change(pack);const bytes=Buffer.from(JSON.stringify(pack)),edition={...e,sha256:sha256(bytes)};
 return {editions:NOOR_EDITIONS.map(x=>x.key===e.key?edition:x),read:path=>path===e.path?bytes:real(path)}};
test('the packaged sources are complete and unchanged',()=>assert.deepEqual(offlineProblems(),[]));
test('a doubtful package stops the delivery without any network',()=>{
 for(const [name,change,why] of [
  ['missing verse',p=>p.surahs[1].pop(),/Incomplete/],['extra verse',p=>p.surahs[1].push({aya:8,text:'x'}),/Incomplete/],['extra surah',p=>{p.surahs[2]=p.surahs[1]},/Incomplete/],['empty text',p=>{p.surahs[1][2].text=' '},/Incomplete/],
  ['old version',p=>{p.version='1.0.3'},/Unexpected/],['no provenance',p=>{delete p.provenance},/provenance/],['no date',p=>{p.provenance.retrieved='hier'},/provenance/],['other address',p=>{p.provenance.source='https://example.org/'},/provenance/],
  ['community named',p=>{p.surahs[1][1].notes='like the Jews'},/attente de relecture/]
 ]){const got=offlineProblems(changed(change));assert.equal(got.length,1,name);assert.match(got[0],why,name)}
 assert.match(offlineProblems({read:p=>p===entry.path?Buffer.concat([real(p),Buffer.from(' ')]):real(p)})[0],/empreinte/);
 assert.match(offlineProblems({names:['noor-inconnu.json']})[0],/fichiers livrés/);
 const quran=NOOR_EDITIONS.find(e=>e.kind==='quran');assert.equal(offlineProblems(changed(p=>{p.surahs[1][0].text+='ـ'},quran)).length,1);
});
// A stand-in for QuranEnc: one edition, texts taken from the package.
function publisher({version=entry.version,status=200,edit=r=>r}={}){
 const pack=JSON.parse(real(entry.path)),rows=edit(pack.surahs[1].map(v=>({sura:'1',aya:String(v.aya),translation:v.text,footnotes:v.notes??''}))),calls=[];
 return {calls,fetcher:async url=>{calls.push(String(url));return {ok:status===200,status,json:async()=>String(url).includes('/updates')?{version}:{result:rows}}},editions:[entry],tries:2,wait:0};
}
test('online, an outdated, changed, incomplete or unreachable source stops the delivery',async()=>{
 const good=publisher();assert.deepEqual((await onlineProblems(good)).problems,[]);
 assert.ok(good.calls.every(u=>/^https:\/\/quranenc\.com\/api\/v1\/(?:translations\/updates\?key=[a-z_]+|translation\/sura\/[a-z_]+\/\d+)$/.test(u)));
 for(const [options,why] of [[{version:'1.0.5'},/obsolète/],[{version:null},/illisible/],[{status:503},/injoignable/],[{edit:r=>r.slice(1)},/Wrong number/],[{edit:r=>r.map((x,i)=>i?x:{...x,translation:x.translation+'.'})},/différent/],[{edit:r=>r.map((x,i)=>i!==6?x:{...x,footnotes:'new note'})},/différent/],[{edit:()=>null},/Wrong number/]]){
  const {problems}=await onlineProblems(publisher(options));assert.equal(problems.length,1);assert.match(problems[0],why);
 }
 assert.equal(sourceFingerprint([{sura:1,aya:1,translation:'a',footnotes:null}]),sourceFingerprint([{sura:'1',aya:'1',translation:'a',footnotes:''}]));
});
test('both delivery workflows run the online gate before they package anything',()=>{
 const gate='scripts/verify-noor-release.mjs --online';
 for(const [flow,before] of [['android-ci.yml','Set up Gradle'],['web-beta.yml','Package exact static web revision']]){
  const text=real('.github/workflows/'+flow).toString();assert.ok(text.indexOf(gate)>0,flow);assert.ok(text.indexOf(gate)<text.indexOf(before),flow);
  const step=text.slice(text.lastIndexOf('      - name:',text.indexOf(gate)),text.indexOf(gate));assert.doesNotMatch(step,/continue-on-error|\n        if:/,flow);
 }
});

const answers=(change={})=>[{editions:NOOR_EDITIONS.map(e=>e.key),uses:[...NOOR_USES],answered:'2027-02-01',document:'a'.repeat(64),...change}];
test('the panel opens only with a complete written answer for every edition and every use',()=>{
 assert.equal(noorMayOpen(answers()),true);
 for(const list of [[],answers({uses:['extracts','withholding']}),answers({uses:['public_repository']}),answers({editions:['french_rashid']}),answers({answered:''}),answers({document:'oui'}),answers({editions:null}),[null]])assert.equal(noorMayOpen(list),false,JSON.stringify(list));
 // Two publishers may answer separately.
 const keys=NOOR_EDITIONS.map(e=>e.key);assert.equal(noorMayOpen([...answers({editions:keys.slice(0,4)}),...answers({editions:keys.slice(4)})]),true);
});
test('no text without a written answer is delivered, nor any recitation file',()=>{
 const packs=readdirSync(new URL('../data/',import.meta.url)).filter(n=>n.startsWith('noor-')),worker=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
 if(!noorMayOpen()){assert.deepEqual(packs,[]);assert.doesNotMatch(worker,/data\/noor-/)}
 else for(const e of NOOR_EDITIONS.filter(e=>e.status==='ready'))assert.equal(worker.split("'./"+e.path+"'").length,3,e.key);
 // A pack put back by mistake stops the delivery; with the answers it is expected.
 assert.match(offlineProblems({names:['noor-french_rashid.json'],answers:[]})[0],/fichiers livrés/);
 assert.deepEqual(offlineProblems({names:NOOR_EDITIONS.filter(e=>e.status==='ready').map(e=>e.path.slice(5)),answers:answers()}),[]);
 assert.ok(Array.isArray(NOOR_AUTHORISATIONS));
});
