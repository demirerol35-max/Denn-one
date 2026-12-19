import test from 'node:test';
import assert from 'node:assert/strict';
import {HAFIZ_VERSE_TOTALS} from '../recitation-core.mjs';
import {MODEL_RESOURCES} from '../recitation-model-prep.mjs';
import {inspectReferenceCoordinates,verifyPinnedReferenceCoordinates,referenceCountsFor} from '../scripts/recitation-reference-audit.mjs';

function fixture(){
 const reference={version:'ref-v2',ayahs:[]};
 const snapshot={code:200,data:{edition:{identifier:'ar.alafasy'},surahs:[]}};
 let absolute=0;
 for(const [si,total] of HAFIZ_VERSE_TOTALS.entries()){
  const surah={number:si+1,ayahs:[]};snapshot.data.surahs.push(surah);
  for(let ai=0;ai<total;ai++){
   reference.ayahs.push({s:si+1,a:ai+1,w:['قُلْ']});
   surah.ayahs.push({number:++absolute,numberInSurah:ai+1,text:'قُلْ'});
  }
 }
 const set=(s,a,words,text)=>{
  reference.ayahs.find(y=>y.s===s&&y.a===a).w=words;
  snapshot.data.surahs[s-1].ayahs[a-1].text=text;
 };
 return {reference,snapshot,set};
}
test('audit traverses every verse with the production word splitter, not a naive whitespace count',()=>{
 const f=fixture();
 f.set(1,1,['بسم','الله','الرحمن','الرحيم'],'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ');
 f.set(112,1,['قل','هو','ٱلله','أحد'],'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ قُلْ هُوَ ٱللَّهُ أَحَدٌ ۚ');
 f.set(2,181,['فمن','بدله','بعد','ما'],'فَمَنۢ بَدَّلَهُۥ بَعْدَمَا');
 const audit=inspectReferenceCoordinates(f.reference,f.snapshot);
 assert.equal(audit.surahs,114);assert.equal(audit.verses,6236);
 assert.equal(audit.referenceWords,6245);assert.equal(audit.practiceWords,6245);
 assert.equal(audit.countMismatchVerses,0);assert.equal(audit.reconstructionMismatchVerses,0);
 assert.equal(audit.coordinateCountsMatch,true);
 assert.equal(audit.wordCoordinateParityVerified,false);assert.equal(audit.pinnedReferenceVerified,false);
 assert.equal(audit.textAuthenticityVerified,false);assert.equal(audit.acousticAccuracyVerified,false);
 assert.equal(referenceCountsFor(audit,112),null);
 assert.equal(referenceCountsFor({...audit,wordCoordinateParityVerified:true,pinnedReferenceVerified:true},112),null);
});
test('equal total words cannot hide per-verse coordinate errors',()=>{
 const f=fixture();
 f.set(112,1,['قل','هو'],'قُلْ');
 f.set(112,2,['الله'],'ٱللَّهُ ٱلصَّمَدُ');
 const audit=inspectReferenceCoordinates(f.reference,f.snapshot);
 assert.equal(audit.referenceWords,audit.practiceWords);
 assert.equal(audit.coordinateCountsMatch,false);
 assert.equal(audit.countMismatchVerses,2);
 assert.deepEqual(audit.mismatches.map(({surah,ayah,referenceCount,practiceCount})=>[surah,ayah,referenceCount,practiceCount]),
  [[112,1,2,1],[112,2,1,2]]);
 assert.doesNotMatch(JSON.stringify(audit),/[\u0600-\u06ff]/u);
});
test('lexical diagnostic cannot confer textual authenticity even with equal coordinates',()=>{
 const f=fixture();
 f.set(112,1,['قُلْ'],'مَالِكِ');
 const audit=inspectReferenceCoordinates(f.reference,f.snapshot);
 assert.equal(audit.coordinateCountsMatch,true);assert.equal(audit.diagnosticComparedWords,6236);
 assert.equal(audit.diagnosticDifferentWords,1);assert.equal(audit.textAuthenticityVerified,false);
});
test('full corpus shape rejects missing or misordered verses, wrong edition and legacy assets',()=>{
 const cases=[
  f=>f.reference.ayahs.pop(),
  f=>f.reference.ayahs[1].a=1,
  f=>f.reference.ayahs[0].w=[],
  f=>f.reference.version=2,
  f=>f.snapshot.data.edition.identifier='ar.warsh',
  f=>f.snapshot.data.surahs[0].number=2,
  f=>f.snapshot.data.surahs[1].ayahs[0].numberInSurah=2,
  f=>f.snapshot.data.surahs[1].ayahs[0].number=1,
  f=>f.snapshot.data.surahs[0].ayahs.pop()
 ];
 for(const change of cases){
  const f=fixture();change(f);
  assert.throws(()=>inspectReferenceCoordinates(f.reference,f.snapshot),/invalid/);
 }
});
test('raw responses from all 114 production surah endpoints are also accepted in order',()=>{
 const f=fixture();
 const responses=f.snapshot.data.surahs.map(s=>({code:200,data:{...s,edition:{identifier:'ar.alafasy'}}}));
 assert.equal(inspectReferenceCoordinates(f.reference,responses).coordinateCountsMatch,true);
 responses[113].data.edition.identifier='ar.warsh';
 assert.throws(()=>inspectReferenceCoordinates(f.reference,responses),/edition/);
});
test('mismatch examples are bounded without losing the aggregate count',()=>{
 const f=fixture();
 for(let i=0;i<80;i++)f.reference.ayahs[i].w.push('هو');
 const audit=inspectReferenceCoordinates(f.reference,f.snapshot);
 assert.equal(audit.countMismatchVerses,80);assert.equal(audit.mismatches.length,50);
});
test('matching shape or even exact pinned byte length cannot forge the production digest',()=>{
 const f=fixture(),pin=MODEL_RESOURCES.find(r=>r.path==='reference/ref-v2.json');
 const ref=Buffer.from(JSON.stringify(f.reference)),edition=Buffer.from(JSON.stringify(f.snapshot));
 assert.throws(()=>verifyPinnedReferenceCoordinates(ref,edition),/pinned reference integrity mismatch/);
 assert.throws(()=>verifyPinnedReferenceCoordinates(Buffer.alloc(pin.bytes),edition),/pinned reference integrity mismatch/);
 assert.equal(referenceCountsFor({wordCoordinateParityVerified:true,referenceSha256:pin.sha256},1),null);
});

test('local CLI returns an error for an invalid pin without exposing file paths',async()=>{
 const {mkdtemp,writeFile,rm}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const {spawnSync}=await import('node:child_process');
 const {fileURLToPath}=await import('node:url');
 const root=await mkdtemp(join(tmpdir(),'noor-ref-audit-'));
 try{
  const a=join(root,'reference.json'),b=join(root,'practice.json');
  await writeFile(a,'{}');await writeFile(b,'{}');
  const cli=fileURLToPath(new URL('../scripts/run-recitation-reference-audit.mjs',import.meta.url));
  const result=spawnSync(process.execPath,[cli,a,b],{encoding:'utf8'});
  assert.equal(result.status,1);assert.equal(result.stdout,'');
  assert.match(result.stderr,/pinned reference integrity mismatch/);
  assert.ok(!result.stderr.includes(root));
 }finally{await rm(root,{recursive:true,force:true})}
});
