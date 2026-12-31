import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HafsPageIndex,LiveMushaf} from '../experiments/noor-live-mushaf/live-mushaf.mjs';
const meta=JSON.parse(readFileSync(new URL('../experiments/noor-live-mushaf/page-index.json',import.meta.url)));
// Synthetic coordinates only: no Quran text is invented or displayed by the app.
// This keeps ordinary CI independent of the separately packaged model assets.
const fake={version:'ref-v3',profile:{rewaya:'hafs'},ayahs:meta.surahs.flatMap(([s,n])=>Array.from({length:n},(_,i)=>({s,a:i+1,w:['fixtureA','fixtureB','fixtureC','fixtureD']})))};
const idx=new HafsPageIndex(meta,fake);
const ref=(surah,ayah,word=1)=>({surah,ayah,word});
const pos=(word,timeMs,options={})=>({type:'position',v:1,referenceVersion:'ref-v3',state:'locked',observed:[{word,confidence:.85}],timeMs,...options});
const err=(state,timeMs,location=ref(2,255,1),extra={})=>({type:'checker',id:'issue-1',errorClass:'wrong_word',state,timeMs,location,...extra});
test('all 6236 verses are assigned once across 604 canonical page boundaries',()=>{
 assert.equal(idx.byPage.flat().length,6236);assert.ok(idx.byPage.every(p=>p.length>0));assert.equal(new Set(idx.byPage.flat().map(x=>`${x.surah}:${x.ayah}`)).size,6236);
 assert.equal(idx.verse(2,255).page,42);assert.equal(idx.verse(113,1).page,604);assert.equal(idx.verse(1,1).page,1);assert.deepEqual(idx.page(604).map(x=>x.surah).filter((x,i,a)=>i===0||x!==a[i-1]),[112,113,114]);
});
test('instant reference, multilingual page and juz queries, names and Arabic numerals',()=>{
 for(const q of ['2:255','٢:٢٥٥','Ayat al-Kursi','Ayat al Kursi','آية الكرسي','Ayetel Kürsi'])assert.equal(idx.search(q)[0]?.ayah,255,q);
 for(const q of ['page 604','sayfa 604','Seite 604','صفحة ٦٠٤'])assert.equal(idx.search(q)[0]?.page,604,q);
 for(const q of ['juz 30','cüz 30','جزء ٣٠'])assert.equal(idx.search(q)[0]?.surah,78,q);
 assert.equal(idx.search('Al-Fatiha')[0].surah,1);assert.equal(idx.search('الفلق')[0].surah,113);
});
test('invalid reference, page, location and foreign riwaya fail closed',()=>{
 for(const q of ['2:999','0:1','page 0','page 605','juz 31',''])assert.deepEqual(idx.search(q),[],q);
 assert.equal(idx.location(ref(113,6)),null);assert.equal(idx.location(ref(1,1,5)),null);
 assert.throws(()=>new HafsPageIndex(meta,{...fake,profile:{rewaya:'warsh'}}));
 assert.throws(()=>new HafsPageIndex({...meta,pages:[...meta.pages.slice(0,603),[1,1]]},fake));
});
test('single session follows Ayat al-Kursi, Al-Falaq, Al-Fatiha including backwards jump',()=>{
 const m=new LiveMushaf(idx);let callback,subscriptions=0,updates=0;const session={subscribe(fn){subscriptions++;callback=fn;return ()=>{callback=null;};}};
 const unsubscribe=m.subscribe(session,()=>updates++);
 for(const [p,t,page] of [[ref(2,255,1),100,42],[ref(113,1,1),200,604],[ref(1,1,1),300,1]]){callback(pos(p,t));assert.equal(m.page,page);assert.deepEqual(m.position,p);}
 assert.equal(subscriptions,1);assert.equal(updates,3);unsubscribe();assert.equal(callback,null);
});
test('ordinary consecutive verses trigger automatic page change',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,5),100));assert.equal(m.page,2);m.accept(pos(ref(2,6),200));assert.equal(m.page,3);
});
test('manual turns retain live position until follow is restored',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),100));assert.ok(m.turn('next'));assert.equal(m.page,43);assert.equal(m.follow,false);m.accept(pos(ref(113,1),200));assert.equal(m.page,43);m.resumeFollow();assert.equal(m.page,604);assert.equal(m.turn('next'),false);assert.equal(m.browse(0),false);
});
test('uncertain, held, malformed and stale position events cannot jump pages',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),100));m.accept(pos(ref(113,1),200,{state:'lost'}));assert.equal(m.state,'searching');assert.equal(m.position,null);assert.equal(m.page,42);
 for(const e of [pos(ref(113,1),150),pos(ref(1,1),201,{hold:true}),pos(ref(1,1),202,{observed:[{word:ref(1,1),confidence:0}]}),pos(ref(113,6),203),pos(ref(1,1),204,{observed:[{word:ref(1,1),confidence:.9},{word:ref(2,1),confidence:.7}]})]){m.accept(e);assert.equal(m.page,42);}
});
test('confirmed warning is shown immediately; resolution removes it and stale events do not resurrect it',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),100));assert.equal(m.wordState(2,255,1),'current');assert.ok(m.accept(err('confirmed',101)));assert.equal(m.wordState(2,255,1),'review');assert.equal(m.issues().length,1);
 assert.ok(m.accept(err('resolved',103)));assert.equal(m.wordState(2,255,1),'current');assert.equal(m.issues().length,0);assert.equal(m.accept(err('confirmed',102)),false);assert.equal(m.issues().length,0);
});
test('unconfirmed and unrelated checker flags cannot appear as errors',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),100));assert.equal(m.accept(err('uncertain',101)),false);assert.equal(m.accept(err('confirmed',100)),false);assert.equal(m.accept(err('confirmed',102,ref(1,1))),false);assert.equal(m.issues().length,0);
});
test('a checker ID cannot refer to a new word or chapter',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),100));m.accept(err('confirmed',101));m.accept(pos(ref(1,1),200));assert.equal(m.accept(err('resolved',201,ref(1,1))),false);assert.equal(m.issues().length,1);
});
test('relocation withdraws an earlier tracked word in another surah without crediting a skipped span',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),100));m.accept(pos(ref(113,1,3),200,{relocated:true,withdrawn:[ref(2,255)]}));assert.equal(m.wordState(2,255,1),'unseen');assert.equal(m.wordState(113,1,1),'unseen');assert.equal(m.wordState(113,1,3),'current');
});
test('transition is local, previous attempt data is reset at new session',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),100));m.accept(err('confirmed',101));m.reset();assert.equal(m.page,1);assert.equal(m.issues().length,0);assert.equal(m.wordState(2,255,1),'unseen');assert.ok(m.accept(pos(ref(1,1),1)));
});

test('real pinned Hafs reference matches V314 checksum and supports Arabic search',async()=>{
 const {createHash}=await import('node:crypto');
 const bytes=readFileSync(new URL('../vendor/tilawa/v251/assets/reference/ref-v3.json',import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'9e9cdfa8e6cf394306b0980d9a0db33040aa187fbb1ad2c797271eaf555ed077');
 const real=new HafsPageIndex(meta,JSON.parse(bytes));
 const q=real.search('قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ');assert.equal(q[0].surah,113);assert.equal(q[0].page,604);
 assert.equal(real.search('Ayat al-Kursi')[0].page,42);assert.equal(real.search('Al-Fatiha')[0].page,1);
 assert.deepEqual(real.verse(1,1).words,JSON.parse(bytes).ayahs[0].w);
 const live=new LiveMushaf(real);for(const [p,t,page] of [[ref(2,255,1),100,42],[ref(113,1,1),200,604],[ref(1,1,1),300,1]]){assert.ok(live.accept(pos(p,t)));assert.equal(live.page,page);}
});

test('session report only shows accepted chapters in order including a backward jump',()=>{
 const m=new LiveMushaf(idx);
 m.browse(604);assert.deepEqual(m.sessionSummary().runs,[]);
 m.accept(pos(ref(2,255,1),100));m.accept(pos(ref(2,255,2),101));m.accept(pos(ref(2,256,1),102));
 m.accept(pos(ref(112,1),103,{state:'ambiguous'}));m.accept(pos(ref(112,1),104));m.accept(pos(ref(113,1),105));m.accept(pos(ref(1,1),106));
 m.accept(pos(ref(114,1),105));m.accept(pos(ref(113,1),107,{hold:true}));
 assert.deepEqual(m.sessionSummary().runs,[{surah:2,first:255,last:256},{surah:112,first:1,last:1},{surah:113,first:1,last:1},{surah:1,first:1,last:1}]);
 assert.equal(m.sessionSummary().interrupted,false);assert.equal(m.sessionSummary(true).interrupted,true);
});
test('report is a snapshot, not an accuracy score or a raw event/audio trace',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),100));m.accept(err('confirmed',101));
 const summary=m.sessionSummary();assert.deepEqual(Object.keys(summary).sort(),['interrupted','omitted','reviewCount','runs']);
 assert.equal(summary.reviewCount,1);assert.deepEqual(Object.keys(summary.runs[0]).sort(),['first','last','surah']);
 summary.runs[0].surah=99;assert.equal(m.sessionSummary().runs[0].surah,2);
 m.accept(err('resolved',102));assert.equal(m.sessionSummary().reviewCount,0);
 m.reset();assert.deepEqual(m.sessionSummary(),{runs:[],omitted:false,reviewCount:0,interrupted:false});
});
test('session report is bounded by chapter transitions, not the number of callback events',async()=>{
 const {MAX_SESSION_RUNS}=await import('../recitation-live-mushaf.mjs');
 const m=new LiveMushaf(idx);
 for(let i=0;i<MAX_SESSION_RUNS;i++)m.accept(pos(ref(i%2+1,1),100+i));
 const initial=m.sessionSummary();assert.equal(initial.runs.length,MAX_SESSION_RUNS);assert.equal(initial.omitted,false);
 m.accept(pos(ref(3,1),1000));m.accept(pos(ref(3,2),1001));m.accept(pos(ref(2,2),1002));
 assert.deepEqual(m.sessionSummary().runs,initial.runs);assert.equal(m.sessionSummary().omitted,true);
});

test('named and numeric verse references in five UI languages resolve exact verses',()=>{
 for(const q of ['Al-Baqara 255','Al-Baqara:255','sourate 2 verset 255','Surah 2 verse 255','Sure 2 Vers 255','Sure 2 ayet 255','سورة البقرة آية ٢٥٥','2 255','۲:۲۵۵','Bakara 255']){
  const hit=idx.search(q)[0];assert.equal(hit?.surah,2,q);assert.equal(hit?.ayah,255,q);assert.equal(hit?.page,42,q);assert.equal(hit?.kind,'verse');
 }
 for(const q of ['Felak 3','El-Felak 3','surah Al-Falaq 3','سورة الفلق ٣'])assert.deepEqual(idx.search(q).map(r=>[r.surah,r.ayah]),[[113,3]],q);
 for(const q of ['sourate Al-Baqara 999','Al-Ba 255','Felak 6','114:7','page:605','juz:31'])assert.deepEqual(idx.search(q),[],q);
 assert.equal(idx.search('page:42')[0].kind,'page');assert.equal(idx.search('الجزء ٣٠')[0].kind,'juz');
});
test('exact surah names outrank partial names, common spelling and article variants are supported',()=>{
 for(const [q,s] of [['Al-Fath',48],['Fath',48],['Ar-Rahman',55],['Rahman',55],['İhlâs',112],['Al-Ikhlaas',112],['El-Felak',113],['Nas',114],['An-Nas',114],['Yasin',36],['Mülk',67],['سورة الفاتحة',1]]){
  assert.equal(idx.search(q)[0]?.surah,s,q);assert.equal(idx.search(q)[0]?.kind,'surah');
 }
 assert.ok(idx.search('Al-Fa').length>1);
 assert.equal(idx.search('x'.repeat(161)).length,0);
});
test('manual verse selection is separate from tracker, report and corrections',()=>{
 const m=new LiveMushaf(idx);assert.ok(m.browseVerse(2,255));assert.equal(m.page,42);assert.equal(m.follow,false);assert.deepEqual(m.browseTarget,{surah:2,ayah:255});
 assert.equal(m.browseVerse(2,999),false);assert.equal(m.browseVerse('2',255),false);
 assert.deepEqual(m.sessionSummary().runs,[]);m.accept(pos(ref(113,1),100));assert.equal(m.page,42);assert.deepEqual(m.browseTarget,{surah:2,ayah:255});assert.equal(m.wordState(2,255,1),'unseen');
 m.resumeFollow();assert.equal(m.page,604);assert.equal(m.browseTarget,null);assert.equal(m.wordState(113,1,1),'current');
 m.browseVerse(2,255);m.turn('next');assert.equal(m.browseTarget,null);
 m.browseVerse(1,1);m.reset();assert.equal(m.browseTarget,null);
});
test('Arabic search preview uses exact pinned words around a match, not a generated snippet',()=>{
 const real=new HafsPageIndex(meta,JSON.parse(readFileSync(new URL('../vendor/tilawa/v251/assets/reference/ref-v3.json',import.meta.url))));
 const v=real.verse(2,255);const q=v.words.slice(12,14).join(' ');
 const hit=real.search(q,50).find(r=>r.surah===2&&r.ayah===255);
 assert.ok(hit);assert.equal(hit.kind,'text');assert.equal(hit.previewLeading,true);
 assert.ok(hit.preview.length<=8);const start=v.words.findIndex((w,i)=>w===hit.preview[0]&&hit.preview.every((w,j)=>v.words[i+j]===w));assert.ok(start>0);
 assert.ok(hit.preview.join(' ').includes(q));
});

test('review targets are confirmed, deduplicated and pinned; added/skipped flags are verse anchors',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255,1),100));
 m.accept(err('confirmed',101,ref(2,255,2)));
 m.accept(err('confirmed',102,ref(2,255,2),{id:'duplicate'}));
 m.accept(err('confirmed',103,ref(2,255,3),{id:'added',errorClass:'added_word'}));
 m.accept(err('confirmed',104,ref(2,255,4),{id:'skipped',errorClass:'skipped_passage'}));
 m.accept(err('uncertain',105,ref(2,255,1),{id:'uncertain'}));
 const report=m.sessionSummary(),{rows,total}=m.reviewRows();
 assert.equal(report.reviewCount,4);assert.equal(rows.length,3);assert.equal(total,3);
 assert.deepEqual(rows.map(r=>[r.page,r.word,r.referenceWord]),[[42,2,'fixtureB'],[42,null,null],[42,null,null]]);
 m.accept(pos(ref(113,1),106));assert.equal(m.page,604);
 assert.ok(m.browseVerse(rows[0].surah,rows[0].ayah));assert.equal(m.page,42);assert.equal(m.follow,false);
 assert.deepEqual(m.position,ref(113,1));assert.equal(m.issues().length,4);m.resumeFollow();assert.equal(m.page,604);
 m.accept(err('resolved',107,ref(2,255,2)));assert.equal(m.reviewRows().rows.length,3);
 m.accept(err('resolved',108,ref(2,255,2),{id:'duplicate'}));assert.equal(m.reviewRows().rows.length,2);
 assert.equal(m.accept(err('confirmed',107,ref(2,255,2),{id:'duplicate'})),false);
 m.reset();assert.deepEqual(m.reviewRows(),{rows:[],total:0,page:1,pages:1});
});
test('review list has a bounded display without suppressing underlying flags',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,1),100));
 for(let i=1;i<=16;i++)m.accept(err('confirmed',100+i,ref(2,i),{id:'flag'+i}));
 assert.equal(m.reviewRows().rows.length,12);assert.equal(m.reviewRows().total,16);assert.equal(m.reviewRows(2).rows.length,4);
 assert.equal(m.sessionSummary().reviewCount,16);
 m.accept(err('resolved',200,ref(2,1),{id:'flag1'}));
 assert.equal(m.reviewRows().rows.at(-1).ayah,13);assert.equal(m.reviewRows(2).total,15);assert.equal(m.reviewRows(2).rows.length,3);
});
test('all distinct review targets are reachable in bounded groups, and page clamps after withdrawals',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,1),100));
 for(let i=1;i<=29;i++)m.accept(err('confirmed',100+i,ref(2,i),{id:'p'+i}));
 const first=m.reviewRows(-9),second=m.reviewRows(2),last=m.reviewRows(99999);
 assert.deepEqual([first.page,second.page,last.page],[1,2,3]);
 assert.equal(first.pages,3);assert.equal(last.total,29);assert.equal(last.rows.length,5);
 assert.equal(new Set([...first.rows,...second.rows,...last.rows].map(r=>r.id)).size,29);
 assert.deepEqual(m.reviewRows(NaN),first);assert.deepEqual(m.reviewRows('2'),first);
 for(let i=25;i<=29;i++)m.accept(err('resolved',200+i,ref(2,i),{id:'p'+i}));
 assert.equal(m.reviewRows(3).page,2);assert.equal(m.reviewRows(3).rows.length,12);
 assert.equal(m.reviewRows(3).total,24);assert.equal(m.sessionSummary().reviewCount,24);
 assert.deepEqual(m.position,ref(2,1));assert.equal(m.follow,true);
});

test('resume following during acquisition returns to last accepted page without inventing a lock',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),99));m.accept(pos(ref(2,255),100));m.browse(604);
 m.accept(pos(ref(113,1),200,{state:'lost'}));assert.equal(m.position,null);assert.equal(m.page,604);
 m.resumeFollow();assert.equal(m.page,42);assert.equal(m.state,'searching');assert.equal(m.wordState(2,255,1),'tracked');
 assert.equal(m.browseTarget,null);assert.equal(m.follow,true);
 assert.equal(m.accept(pos(ref(1,1),199)),false);assert.equal(m.page,42);
 assert.ok(m.accept(pos(ref(113,1),201)));assert.equal(m.lastDetectedPage,604);assert.equal(m.page,604);
 assert.equal(m.wordState(113,1,1),'current');assert.deepEqual(m.sessionSummary().runs.map(r=>r.surah),[2,113]);
 m.reset();assert.equal(m.lastDetectedPage,null);m.browse(42);m.resumeFollow();assert.equal(m.page,42);
});
test('malformed lock payloads cannot poison the time watermark or throw',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),100));
 for(const observed of [null,[null],{length:1,0:{word:ref(1,1),confidence:.9}},[{word:ref(113,6),confidence:.9}],[{word:ref(1,1),confidence:0}]]){
  assert.equal(m.accept(pos(ref(1,1),9999,{observed})),false);
 }
 assert.equal(m.lastTime,100);assert.equal(m.page,42);assert.equal(m.lastDetectedPage,42);
 assert.ok(m.accept(pos(ref(1,1),101)));assert.equal(m.page,1);
 m.accept(pos(ref(1,1),102,{hold:true}));assert.equal(m.lastTime,102);assert.equal(m.position,null);
 assert.equal(m.accept(pos(ref(2,255),101)),false);
});
test('after listening stops, return to last detected page is manual and does not restore current word',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(113,1),100));m.position=null;m.state='idle';
 const report=m.sessionSummary();m.browse(42);m.resumeFollow();
 assert.equal(m.page,604);assert.equal(m.position,null);assert.equal(m.state,'idle');
 // One isolated detection is reported, but is not proof enough to colour a word.
 assert.equal(m.wordState(113,1,1),'unseen');assert.equal(m.evidenceSummary().unconfirmed,1);assert.deepEqual(m.sessionSummary(),report);
});

test('reviewing observed run endpoints preserves chronological detections, flags and tracker state',()=>{
 const m=new LiveMushaf(idx);
 m.accept(pos(ref(2,256),100));m.accept(pos(ref(2,255),101));m.accept(err('confirmed',102));
 m.accept(pos(ref(113,1),200));m.accept(pos(ref(2,10),300));m.position=null;m.state='idle';
 const report=m.sessionSummary();
 assert.deepEqual(report.runs,[{surah:2,first:256,last:255},{surah:113,first:1,last:1},{surah:2,first:10,last:10}]);
 for(const [run,edge,surah,ayah] of [[0,'first',2,256],[0,'last',2,255],[1,'first',113,1],[2,'last',2,10]]){
   assert.ok(m.browseDetectedRun(run,edge));assert.deepEqual(m.browseTarget,{surah,ayah});
   assert.equal(m.page,idx.verse(surah,ayah).page);assert.equal(m.position,null);assert.equal(m.state,'idle');
 }
 const selected=m.page;
 for(const [run,edge] of [[-1,'first'],[3,'first'],['1','first'],[0,'__proto__'],[0,'middle'],[NaN,'last']]){
   assert.equal(m.browseDetectedRun(run,edge),false);assert.equal(m.page,selected);
 }
 assert.deepEqual(m.sessionSummary(),report);assert.equal(m.issues().length,1);assert.equal(m.follow,false);
 m.resumeFollow();assert.equal(m.page,idx.verse(2,10).page);assert.equal(m.position,null);
 m.reset();assert.equal(m.browseDetectedRun(0),false);
});

test('guided review crosses list pages, skips duplicate flags and never changes the tracker',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),1));
 for(let a=1;a<=12;a++)m.accept(err('confirmed',a+1,ref(2,a,2),{id:'a'+a}));
 m.accept(err('confirmed',14,ref(2,1,2),{id:'duplicate'}));
 m.accept(pos(ref(113,1),15));
 m.accept(err('confirmed',16,ref(113,1),{id:'anchor',errorClass:'added_word'}));
 const report=m.sessionSummary();
 assert.equal(m.browseReview(0).row.word,2);
 assert.equal(m.browseReview(11).row.ayah,12);
 const last=m.browseReview(12);
 assert.equal(last.page,2);assert.equal(last.total,13);assert.equal(last.row.word,null);
 assert.equal(m.page,604);
 for(const offset of [-1,0.5,'1',13,24,NaN])assert.equal(m.browseReview(offset),null);
 assert.deepEqual(m.browseTarget,{surah:113,ayah:1});
 assert.equal(m.browseReview(11).page,1);assert.deepEqual(m.position,ref(113,1));
 assert.deepEqual(m.sessionSummary(),report);
 m.reset();assert.equal(m.browseReview(0),null);
});
test('Noor local free-session coach abstains without a detection and never treats no warnings as a pass',()=>{
 const m=new LiveMushaf(idx);
 assert.deepEqual(m.sessionAdvice(),{kind:'find',target:null,reviewCount:0});
 assert.deepEqual(m.sessionAdvice(true),{kind:'interrupted',target:null,reviewCount:0});
 m.browseVerse(1,1);assert.equal(m.sessionAdvice().target,null);
 m.accept(pos(ref(2,255),100));m.accept(pos(ref(113,1),101));m.accept(pos(ref(1,1),102,{state:'lost'}));
 const report=m.sessionSummary();
 assert.deepEqual(m.sessionAdvice(),{kind:'repeat',target:{kind:'detected',surah:113,ayah:1,word:null},reviewCount:0});
 assert.equal(m.sessionAdvice(true).kind,'interrupted');assert.deepEqual(m.sessionSummary(),report);
});
test('Noor coach uses confirmed distinct reference targets, respects withdrawal and preserves reports',()=>{
 const m=new LiveMushaf(idx);
 m.accept(pos(ref(2,255),100));m.accept(err('confirmed',101,ref(2,255,2)));
 m.accept(err('confirmed',102,ref(2,255,2),{id:'duplicate'}));
 m.accept(err('confirmed',103,ref(2,255,3),{id:'added',errorClass:'added_word'}));
 const report=m.sessionSummary();
 assert.deepEqual(m.sessionAdvice(),{kind:'review',target:{kind:'review',surah:2,ayah:255,word:2,errorClass:'wrong_word'},reviewCount:2});
 assert.equal(m.sessionAdvice(true).kind,'interrupted');
 assert.deepEqual(m.sessionSummary(),report);
 m.accept(err('resolved',104,ref(2,255,2)));m.accept(err('resolved',105,ref(2,255,2),{id:'duplicate'}));
 assert.deepEqual(m.sessionAdvice().target,{kind:'review',surah:2,ayah:255,word:null,errorClass:'added_word'});
 m.accept(err('resolved',106,ref(2,255,3),{id:'added',errorClass:'added_word'}));
 assert.equal(m.sessionAdvice().kind,'repeat');
 m.reset();assert.deepEqual(m.sessionAdvice(),{kind:'find',target:null,reviewCount:0});
});

test('Noor follows the guided cursor across pages without changing the report or tracker',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,1),1));
 for(let a=1;a<=12;a++)m.accept(err('confirmed',a+1,ref(2,a,2),{id:'p'+a}));
 m.accept(err('confirmed',14,ref(2,12,2),{id:'duplicate'}));
 m.accept(pos(ref(113,1),15));
 m.accept(err('confirmed',16,ref(113,1),{id:'span',errorClass:'skipped_passage'}));
 const report=m.sessionSummary();
 const advice=m.sessionAdvice(true,12);
 assert.equal(advice.kind,'interrupted');assert.equal(advice.reviewCount,13);
 assert.deepEqual(advice.target,{kind:'review',surah:113,ayah:1,word:null,errorClass:'skipped_passage'});
 assert.equal(m.sessionAdvice(false,11).target.ayah,12);
 for(const offset of [13,24,-1,NaN,'2'])assert.deepEqual(m.sessionAdvice(false,offset),m.sessionAdvice());
 assert.equal(m.follow,true);assert.equal(m.browseTarget,null);assert.deepEqual(m.sessionSummary(),report);
});

test('a correction received before the first lock blocks stale confirmations only for that target',()=>{
 const m=new LiveMushaf(idx);
 assert.equal(m.accept(err('resolved',110)),false);
 assert.equal(m.attempts.size,0);
 m.accept(pos(ref(2,255),120));
 for(const time of [109,110])assert.equal(m.accept(err('confirmed',time)),false);
 assert.equal(m.reviewRows().total,0);
 assert.equal(m.sessionAdvice().kind,'repeat');
 assert.ok(m.accept(err('confirmed',121)));
 assert.ok(m.accept(err('resolved',122)));
 assert.equal(m.sessionAdvice().reviewCount,0);
 m.reset();m.accept(pos(ref(2,255),1));assert.ok(m.accept(err('confirmed',2)));
});
test('invalid checker payloads cannot reserve an id or throw during a surah change',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),1));
 for(const data of [{state:'invalid'},{errorClass:'bogus'},{errorClass:{toString:null}}])
  assert.equal(m.accept(err('confirmed',2,ref(2,255),data)),false);
 assert.equal(m.errorOwners.size,0);
 m.accept(pos(ref(113,1),3));
 assert.ok(m.accept(err('confirmed',4,ref(113,1))));
 assert.equal(m.sessionAdvice().target.surah,113);
});
test('review follows confirmation order across chapter returns and a reopened flag goes last',()=>{
 const m=new LiveMushaf(idx);
 const route=[ref(2,255),ref(112,1),ref(113,1),ref(1,1),ref(2,256)];
 route.forEach((p,i)=>{m.accept(pos(p,i*10));m.accept(err('confirmed',i*10+1,p,{id:'route'+i}));});
 const order=()=>m.reviewRows().rows.map(r=>[r.surah,r.ayah]);
 assert.deepEqual(order(),route.map(p=>[p.surah,p.ayah]));
 m.accept(err('resolved',50,route[0],{id:'route0'}));
 assert.equal(m.sessionAdvice().target.surah,112);
 m.accept(err('confirmed',51,route[0],{id:'route0'}));
 assert.deepEqual(order(),[...route.slice(1),route[0]].map(p=>[p.surah,p.ayah]));
 assert.equal(m.sessionAdvice(true).target.surah,112);
});
test('Noor can revisit the final accepted verse even when chapter history is full',async()=>{
 const {MAX_SESSION_RUNS}=await import('../recitation-live-mushaf.mjs');
 const m=new LiveMushaf(idx);
 for(let i=0;i<MAX_SESSION_RUNS;i++)m.accept(pos(ref(i%2+1,1),i));
 m.accept(pos(ref(113,1),100));m.accept(pos(ref(113,4),101));
 m.accept(pos(ref(1,1),102,{state:'lost'}));m.browseVerse(1,1);
 assert.equal(m.sessionSummary().runs.length,MAX_SESSION_RUNS);
 assert.deepEqual(m.sessionAdvice().target,{kind:'detected',surah:113,ayah:4,word:null});
 m.reset();assert.equal(m.sessionAdvice().target,null);
});
test('early corrections are bounded and cannot suppress a different word or overwrite newer evidence',()=>{
 const m=new LiveMushaf(idx);
 for(let i=0;i<2010;i++)m.accept(err('uncertain',i,ref(2,255),{id:'early'+i}));
 assert.equal(m.pendingCorrections.size,2000);
 m.accept(err('resolved',20));m.accept(err('uncertain',10));
 m.accept(pos(ref(2,255),21));
 assert.equal(m.accept(err('confirmed',15)),false);
 assert.ok(m.accept(err('confirmed',15,ref(2,255,2))));
 assert.equal(m.sessionAdvice().target.word,2);
 m.reset();assert.equal(m.pendingCorrections.size,0);assert.equal(m.issues().length,0);
});

test('withdrawn sole detection disappears from the chronological summary and revisit list',()=>{
 const m=new LiveMushaf(idx);
 m.accept(pos(ref(2,255),100));
 const before=m.sessionSummary();
 m.accept(pos(ref(113,1),200,{relocated:true,withdrawn:[ref(2,255)]}));
 assert.deepEqual(before.runs,[{surah:2,first:255,last:255}]);
 assert.deepEqual(m.sessionSummary().runs,[{surah:113,first:1,last:1}]);
 assert.equal(m.wordState(2,255,1),'unseen');
 assert.ok(m.browseDetectedRun(0));assert.equal(m.page,604);
 assert.equal(m.browseDetectedRun(1),false);
 assert.deepEqual(m.sessionAdvice().target,{kind:'detected',surah:113,ayah:1,word:null});
});

test('summary endpoints reflect surviving observations in arrival order, including repeated words',()=>{
 const m=new LiveMushaf(idx);
 for(const [p,t] of [[ref(2,255,1),1],[ref(2,256,1),2],[ref(2,257,1),3],[ref(2,256,1),4]])m.accept(pos(p,t));
 assert.deepEqual(m.sessionSummary().runs,[{surah:2,first:255,last:256}]);
 m.accept(pos(ref(113,1),5,{withdrawn:[ref(2,255,1),ref(2,256,1)]}));
 assert.deepEqual(m.sessionSummary().runs,[{surah:2,first:257,last:257},{surah:113,first:1,last:1}]);
 // Announced once, then left backwards: reported, never coloured.
 assert.equal(m.wordState(2,257,1),'unseen');
 assert.equal(m.wordState(2,256,1),'unseen');
});

test('same-frame relocation cannot credit an opening span on a withdrawal',()=>{
 const m=new LiveMushaf(idx);
 m.accept(pos(ref(2,255),100));
 const end=ref(113,1,3);
 m.accept(pos(end,200,{expected:end,withdrawn:[ref(2,255)],observed:[{word:end,confidence:.9,cost:.1,per:.1,span:{start:ref(113,1),end}}]}));
 assert.equal(m.wordState(113,1,1),'unseen');
 assert.equal(m.wordState(113,1,2),'unseen');
 assert.equal(m.wordState(113,1,3),'current');
});

test('withdrawal removes all retained occurrences but a valid re-detection creates a fresh run',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255),b=ref(113,1);
 m.accept(pos(a,1));m.accept(pos(b,2));m.accept(pos(a,3));
 m.accept(pos(a,4,{withdrawn:[a]}));
 assert.deepEqual(m.sessionSummary().runs,[{surah:113,first:1,last:1},{surah:2,first:255,last:255}]);
 assert.equal(m.wordState(2,255,1),'current');assert.equal(m.reportPointCount,2);
 // A different direct word keeps its verse in the run after one withdrawal.
 m.accept(pos(ref(2,255,2),5));m.accept(pos(ref(2,255,3),5.5));m.accept(pos(ref(1,1),6,{withdrawn:[a]}));
 assert.deepEqual(m.sessionSummary().runs,[{surah:113,first:1,last:1},{surah:2,first:255,last:255},{surah:1,first:1,last:1}]);
 assert.equal(m.wordState(2,255,1),'unseen');assert.equal(m.wordState(2,255,2),'tracked');
});

test('stale held or non-V3 callbacks cannot remove accepted report evidence',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255);
 m.accept(pos(a,99));m.accept(pos(a,100));
 assert.equal(m.accept(pos(ref(113,1),90,{withdrawn:[a]})),false);
 m.accept(pos(ref(113,1),101,{hold:true,withdrawn:[a]}));
 m.accept(pos(ref(113,1),102,{v:2,withdrawn:[a]}));
 assert.deepEqual(m.sessionSummary().runs,[{surah:2,first:255,last:255},{surah:113,first:1,last:1}]);
 assert.equal(m.wordState(2,255,1),'tracked');
 assert.equal(m.accept(pos(ref(1,1),103,{referenceVersion:'ref-v2',withdrawn:[a]})),false);
 assert.equal(m.reportPointCount,2);
});

test('report observation storage is bounded and omission never affects live detection or retractions',async()=>{
 const {MAX_SESSION_OBSERVATIONS}=await import('../recitation-live-mushaf.mjs');
 const m=new LiveMushaf(idx);
 let time=0;
 for(const v of idx.ayahs){
  for(let w=1;w<=v.words.length;w++){
   m.accept(pos(ref(v.surah,v.ayah,w),++time));
   if(time===MAX_SESSION_OBSERVATIONS+1)break;
  }
  if(time===MAX_SESSION_OBSERVATIONS+1)break;
 }
 assert.equal(m.reportPointCount,MAX_SESSION_OBSERVATIONS);
 const report=m.sessionSummary();
 assert.equal(report.omitted,true);
 assert.ok(report.runs.every(run=>Object.keys(run).sort().join(',')==='first,last,surah'));
 m.accept(pos(ref(113,1),++time,{withdrawn:[ref(1,1)]}));
 assert.equal(m.reportPointCount,MAX_SESSION_OBSERVATIONS-1);
 assert.equal(m.wordState(1,1,1),'unseen');
 assert.equal(m.wordState(113,1,1),'current');
 assert.deepEqual(m.sessionAdvice().target,{kind:'detected',surah:113,ayah:1,word:null});
 assert.equal(m.sessionSummary().omitted,true);
 m.reset();assert.equal(m.reportPointCount,0);assert.equal(m.sessionSummary().omitted,false);
});

test('long live reading does not scan historical errors for each visible word',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),1));
 for(let i=0;i<240;i++){
  const extra={id:'history-'+i},loc=ref(2,255,2);
  assert.ok(m.accept(err('confirmed',2+i*2,loc,extra)));
  assert.ok(m.accept(err('resolved',3+i*2,loc,extra)));
 }
 assert.ok(m.accept(err('confirmed',500,ref(2,255,3))));
 let scans=0;const errors=m.attempts.get(2).errors,values=errors.values.bind(errors);
 errors.values=()=>{scans++;return values();};
 for(let i=0;i<25;i++){
  assert.equal(m.wordState(2,255,1),'current');
  assert.equal(m.wordState(2,255,2),'unseen');
  assert.equal(m.wordState(2,255,3),'review');
 }
 assert.equal(scans,0,'Rendering must not iterate historical errors');
});

test('review snapshot is reused across position callbacks and unchanged flag membership',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,255),1));
 for(let i=1;i<=24;i++)assert.ok(m.accept(err('confirmed',i+1,ref(2,i,2),{id:'p'+i})));
 let scans=0;const issues=m.issues.bind(m);m.issues=()=>{scans++;return issues();};
 const first=m.reviewRows(1),second=m.reviewRows(2);
 assert.equal(first.total,24);assert.equal(second.rows[0].ayah,13);
 first.rows[0].ayah=99;assert.equal(m.reviewRows(1).rows[0].ayah,1);
 for(let i=0;i<50;i++){
  assert.ok(m.accept(pos(ref(2,255,(i%4)+1),30+i)));
  assert.equal(m.reviewRows(2).rows[0].ayah,13);
  assert.equal(m.wordState(2,1,2),'review');
 }
 assert.ok(m.accept(err('confirmed',100,ref(2,1,2),{id:'p1'})));
 assert.equal(m.reviewRows(1).rows[0].ayah,1);
 assert.equal(scans,1,'One scan per active membership snapshot');
 assert.ok(m.accept(err('resolved',101,ref(2,1,2),{id:'p1'})));
 assert.equal(m.reviewRows(1).total,23);assert.equal(m.reviewRows(1).rows[0].ayah,2);
 assert.equal(scans,2);assert.equal(m.wordState(2,1,2),'unseen');
});

test('indexed word alerts retain duplicate and class semantics through correction, reordering and reset',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255,1),b=ref(2,255,2);
 m.accept(pos(a,1));m.accept(err('confirmed',2,a,{id:'first'}));
 m.accept(err('confirmed',3,b,{id:'second'}));
 m.accept(err('confirmed',4,a,{id:'duplicate'}));
 m.accept(err('confirmed',5,a,{id:'omission',errorClass:'omitted_word'}));
 m.accept(err('confirmed',6,a,{id:'anchor',errorClass:'added_word'}));
 assert.equal(m.wordState(2,255,1),'review');assert.equal(m.reviewRows().total,4);
 m.accept(err('resolved',7,a,{id:'first'}));
 assert.deepEqual(m.reviewRows().rows.map(r=>r.word),[2,1,1,null]);
 m.accept(err('uncertain',8,a,{id:'duplicate'}));
 assert.equal(m.wordState(2,255,1),'review');
 m.accept(err('resolved',9,a,{id:'omission',errorClass:'omitted_word'}));
 assert.equal(m.wordState(2,255,1),'current');
 assert.equal(m.accept(err('confirmed',8,a,{id:'omission',errorClass:'omitted_word'})),false);
 assert.equal(m.wordState(2,255,1),'current');
 m.accept(err('confirmed',10,a,{id:'first'}));
 assert.deepEqual(m.reviewRows().rows.map(r=>r.word),[2,null,1]);
 m.accept(pos(ref(113,1),11));
 assert.equal(m.wordState(113,1,1),'current');assert.equal(m.wordState(2,255,1),'review');
 m.reset();assert.equal(m.reviewRows().total,0);assert.equal(m.wordState(2,255,1),'unseen');
});

test('unconfirmed callbacks after acquisition cannot reserve an id across chapter changes',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255),b=ref(113,1);
 assert.ok(m.accept(pos(a,99)));assert.ok(m.accept(pos(a,100)));
 assert.equal(m.accept(err('uncertain',101,a)),false);
 assert.equal(m.errorOwners.size,0);
 assert.ok(m.accept(pos(b,102)));
 // The incoming flag is a different target; no previously confirmed owner.
 assert.ok(m.accept(err('confirmed',103,b)));
 assert.equal(m.wordState(113,1,1),'review');
 assert.equal(m.wordState(2,255,1),'tracked');
 // Once confirmed, an ID cannot be stolen by a late correction elsewhere.
 assert.equal(m.accept(err('resolved',104,a)),false);
 assert.equal(m.issues().length,1);
 assert.ok(m.accept(err('resolved',105,b)));
 assert.equal(m.wordState(113,1,1),'current');
});

test('early checker withdrawal is target-scoped both before and after the first lock',()=>{
 for(const afterLock of [false,true]){
  const m=new LiveMushaf(idx),a=ref(2,255),b=ref(2,255,2);
  if(afterLock)m.accept(pos(a,1));
  assert.equal(m.accept(err('resolved',20,a)),false);
  assert.equal(m.accept(err('uncertain',10,a)),false);
  if(!afterLock)m.accept(pos(a,21));
  assert.equal(m.accept(err('confirmed',19,a)),false);
  assert.equal(m.accept(err('confirmed',20,a)),false);
  assert.ok(m.accept(err('confirmed',19,b)));
  assert.equal(m.wordState(2,255,1),'current');
  assert.equal(m.wordState(2,255,2),'review');
  assert.equal(m.accept(err('confirmed',22,a)),false);
  assert.ok(m.accept(err('resolved',23,b)));
  assert.equal(m.reviewRows().total,0);
 }
});

test('tentative correction flood does not exhaust confirmed warning capacity in a long session',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255);
 m.accept(pos(a,1));
 for(let i=0;i<10020;i++)assert.equal(m.accept(err('uncertain',i+2,a,{id:'tentative-'+i})),false);
 assert.equal(m.errorOwners.size,0);
 assert.equal(m.pendingCorrections.size,2000);
 assert.equal(m.issues().length,0);
 assert.ok(m.accept(err('confirmed',11000,a,{id:'genuine'})));
 assert.equal(m.errorOwners.size,1);
 assert.equal(m.wordState(2,255,1),'review');
 assert.ok(m.accept(err('resolved',11001,a,{id:'genuine'})));
 assert.equal(m.wordState(2,255,1),'current');
 m.reset();
 assert.equal(m.pendingCorrections.size,0);
 assert.equal(m.errorOwners.size,0);
});

test('a later confirmation of a previously tentative target may reopen it without changing chapter',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255);
 m.accept(pos(a,100));
 assert.equal(m.accept(err('uncertain',110,a)),false);
 assert.equal(m.accept(err('confirmed',110,a)),false);
 assert.equal(m.accept(err('confirmed',109,a)),false);
 assert.ok(m.accept(err('confirmed',111,a)));
 assert.equal(m.errorOwners.size,1);
 assert.equal(m.pendingCorrections.size,0);
 assert.equal(m.wordState(2,255,1),'review');
 assert.ok(m.accept(err('uncertain',112,a)));
 assert.equal(m.wordState(2,255,1),'current');
 assert.equal(m.accept(err('confirmed',112,a)),false);
 assert.ok(m.accept(err('confirmed',113,a)));
 assert.equal(m.wordState(2,255,1),'review');
});

test('initial acquisition guidance requires a sustained explicitly reported audio gap',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255);
 assert.equal(m.trackingAdvice(),null);
 m.accept(pos(a,100,{state:'acquiring'}));assert.equal(m.trackingAdvice(),null);
 m.accept(pos(a,4099,{state:'ambiguous'}));assert.equal(m.trackingAdvice(),null);
 m.accept(pos(a,4100,{state:'acquiring'}));
 assert.deepEqual(m.trackingAdvice(),{kind:'acquiring'});
 assert.equal(m.position,null);assert.equal(m.latestVerse,null);
 assert.deepEqual(m.sessionSummary().runs,[]);assert.equal(m.issues().length,0);
 m.accept(pos(a,4101));assert.equal(m.trackingAdvice(),null);assert.equal(m.wordState(2,255,1),'current');
});

test('sustained loss after a lock gives recovery guidance without advancing or scoring a word',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255),b=ref(113,1);
 m.accept(pos(a,100));m.accept(pos(b,500,{state:'lost'}));
 m.accept(pos(b,1999,{hold:true}));assert.equal(m.trackingAdvice(),null);
 m.accept(pos(b,2000,{spanHold:true}));assert.deepEqual(m.trackingAdvice(),{kind:'recovering'});
 assert.equal(m.page,42);assert.equal(m.position,null);assert.equal(m.wordState(113,1,1),'unseen');
 assert.deepEqual(m.sessionSummary().runs,[{surah:2,first:255,last:255}]);
 m.browse(1);assert.equal(m.trackingAdvice(),null);
 m.resumeFollow();assert.deepEqual(m.trackingAdvice(),{kind:'recovering'});
 m.accept(pos(b,2001));assert.equal(m.trackingAdvice(),null);assert.equal(m.page,604);
 m.accept(pos(a,2010,{state:'ambiguous'}));assert.equal(m.trackingAdvice(),null);
 m.reset();assert.equal(m.trackingAdvice(),null);
});

test('checker timestamps, malformed locks and older uncertainty cannot manufacture recovery duration',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255);
 m.accept(pos(a,100));m.accept(pos(a,200,{state:'lost'}));
 m.accept(err('confirmed',9000,a));assert.equal(m.trackingAdvice(),null);
 assert.equal(m.accept(pos(a,99999,{observed:[]})),false);
 assert.equal(m.accept(pos(a,199,{state:'lost'})),false);
 assert.equal(m.lastTime,200);assert.equal(m.trackingAdvice(),null);
 m.accept(pos(a,1700,{state:'ambiguous'}));assert.deepEqual(m.trackingAdvice(),{kind:'recovering'});
 m.accept(pos(a,1700));assert.equal(m.trackingAdvice(),null);
 m.accept(pos(a,1701,{state:'lost'}));assert.equal(m.trackingAdvice(),null);
});

test('unmeasurable audio times and held locks do not fabricate an acquisition or recovery',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255);
 m.accept(pos(a,1,{state:'acquiring'}));
 m.accept(pos(a,86400001,{state:'lost'}));assert.equal(m.trackingAdvice(),null);
 m.accept(pos(a,86404001,{hold:true}));assert.equal(m.trackingAdvice(),null);
 m.reset();m.accept(pos(a,10,{hold:true}));m.accept(pos(a,4010,{hold:true}));
 assert.deepEqual(m.trackingAdvice(),{kind:'acquiring'});
 assert.equal(m.latestVerse,null);assert.equal(m.position,null);
});

test('discarding an ended listening session preserves the open page but removes all review evidence',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255),b=ref(113,1);
 m.accept(pos(a,100));m.accept(err('confirmed',101,a));
 m.reviewRows(); // Populate the derived review index.
 m.accept(pos(b,200));m.accept(err('uncertain',201,b,{id:'pending'}));
 m.accept(pos(b,202,{state:'lost'}));m.accept(pos(b,1702,{state:'ambiguous'}));
 assert.deepEqual(m.trackingAdvice(),{kind:'recovering'});
 m.browseVerse(1,1);
 m.discardSession();
 assert.equal(m.page,1);assert.equal(m.follow,true);assert.equal(m.browseTarget,null);
 assert.equal(m.position,null);assert.equal(m.latestVerse,null);assert.equal(m.lastDetectedPage,null);
 assert.equal(m.lastTime,-Infinity);assert.equal(m.attempts.size,0);
 assert.equal(m.pendingCorrections.size,0);assert.equal(m.errorOwners.size,0);
 assert.equal(m.reportPointCount,0);assert.equal(m.state,'idle');
 assert.equal(m.trackingAdvice(),null);assert.equal(m.reviewRows().total,0);
 assert.equal(m.wordState(2,255,1),'unseen');assert.equal(m.wordState(113,1,1),'unseen');
 assert.deepEqual(m.sessionSummary(),{runs:[],omitted:false,reviewCount:0,interrupted:false});
 assert.deepEqual(m.sessionAdvice(),{kind:'find',target:null,reviewCount:0});
 assert.ok(m.browse(604));m.discardSession();assert.equal(m.page,604);
 assert.ok(m.accept(pos(b,1)));assert.ok(m.accept(err('confirmed',2,b)));
 assert.equal(m.wordState(113,1,1),'review');assert.equal(m.reviewRows().total,1);
});

test('discarding twice never creates a recognition event or changes the page index',()=>{
 const m=new LiveMushaf(idx);m.browse(42);
 for(let i=0;i<2;i++)m.discardSession();
 assert.equal(m.page,42);assert.equal(m.index,idx);assert.equal(m.attempts.size,0);
 assert.equal(m.reportOrder,0);assert.equal(m.lastDetectedPage,null);
 assert.equal(m.browseDetectedRun(0),false);assert.equal(m.browseReview(0),null);
});

test('technical beta summary counts accepted callbacks and measured audio gaps, not Quran content',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255),b=ref(112,1),c=ref(113,1);
 m.accept(pos(a,100,{state:'acquiring'}));m.accept(pos(a,4100));
 m.accept(pos(a,4101)); // repeated locked callback, not a second unique word
 m.accept(pos(b,4200,{state:'lost'}));m.accept(pos(b,5700,{state:'ambiguous'}));
 m.accept(pos(b,5701));
 m.accept(pos(c,5800,{withdrawn:[b]}));
 assert.equal(m.accept(pos(a,5799)),false);
 assert.equal(m.accept(pos(a,99999,{observed:[]})),false);
 m.accept(err('confirmed',10000,c));
 assert.deepEqual(m.technicalSummary(),{lockedEvents:4,uncertainEvents:3,chapterChanges:2,withdrawnPositions:1,recoveries:1,longestRecoveryMs:1501,initialAcquisitionMs:4000,capped:false});
 const snapshot=m.technicalSummary();snapshot.lockedEvents=99;
 assert.equal(m.technicalSummary().lockedEvents,4);
 assert.ok(Object.values(m.technicalSummary()).every(v=>v===null||typeof v==='number'||typeof v==='boolean'));
});

test('technical timing abstains when no complete explicitly measured audio gap exists',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255);
 m.accept(pos(a,100));assert.equal(m.technicalSummary().initialAcquisitionMs,null);
 m.accept(pos(a,200,{state:'lost'}));
 m.accept(pos(a,400)); // brief gap, under recovery threshold
 m.accept(pos(a,500,{state:'lost'}));m.accept(pos(a,2000,{state:'ambiguous'}));
 assert.equal(m.technicalSummary().recoveries,0);
 assert.equal(m.technicalSummary().longestRecoveryMs,null);
 m.accept(pos(a,86400001)); // beyond bounded audio duration
 assert.equal(m.technicalSummary().recoveries,0);
 m.discardSession();
 assert.deepEqual(m.technicalSummary(),{lockedEvents:0,uncertainEvents:0,chapterChanges:0,withdrawnPositions:0,recoveries:0,longestRecoveryMs:null,initialAcquisitionMs:null,capped:false});
});

test('technical counter is bounded and explicitly marks saturation without blocking tracking',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255);
 for(let i=0;i<100001;i++)m.accept(pos(a,i,{state:'acquiring'}));
 assert.equal(m.technicalSummary().uncertainEvents,100000);
 assert.equal(m.technicalSummary().capped,true);
 assert.ok(m.accept(pos(a,100001)));
 assert.equal(m.technicalSummary().lockedEvents,1);
 assert.equal(m.technicalSummary().initialAcquisitionMs,100001);
 assert.equal(m.wordState(2,255,1),'current');
});

test('measured acquisition ends at the actual lock, not the earlier guidance threshold',()=>{
 const m=new LiveMushaf(idx),a=ref(112,1);
 m.accept(pos(a,10,{state:'acquiring'}));m.accept(pos(a,4009,{state:'ambiguous'}));
 assert.equal(m.trackingAdvice(),null);assert.equal(m.technicalSummary().initialAcquisitionMs,null);
 m.accept(pos(a,4010,{state:'acquiring'}));
 assert.deepEqual(m.trackingAdvice(),{kind:'acquiring'});
 assert.equal(m.technicalSummary().initialAcquisitionMs,null);
 m.accept(pos(a,4011));
 assert.equal(m.trackingAdvice(),null);assert.equal(m.technicalSummary().initialAcquisitionMs,4001);
});

test('mixed four-surah route keeps a genuine Al-Ikhlas detection after transient coordinate withdrawal',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255),ikhlas=ref(112,1,2),falaq=ref(113,1),transient=ref(112,1),fatiha=ref(1,1);
 for(const [word,time] of [[a,100],[ikhlas,180],[ikhlas,181],[falaq,200],[transient,260]])assert.ok(m.accept(pos(word,time)));
 assert.ok(m.accept(pos(fatiha,300,{relocated:true,withdrawn:[transient]})));
 assert.deepEqual(m.sessionSummary().runs,[{surah:2,first:255,last:255},{surah:112,first:1,last:1},{surah:113,first:1,last:1},{surah:1,first:1,last:1}]);
 assert.equal(m.wordState(112,1,1),'unseen');assert.equal(m.wordState(112,1,2),'tracked');
 assert.equal(m.wordState(1,1,1),'current');assert.equal(m.technicalSummary().chapterChanges,4);
 assert.equal(m.technicalSummary().withdrawnPositions,1);
});

test('review outcome separates open, resolved and uncertain targets without double counting duplicates',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255,1),b=ref(2,255,2),c=ref(2,255,3);
 m.accept(pos(a,1));
 for(const [id,p] of [['a',a],['a-duplicate',a],['b',b],['b-duplicate',b],['c',c]])assert.ok(m.accept(err('confirmed',2,p,{id})));
 m.accept(err('resolved',3,a,{id:'a'})); // open duplicate takes precedence
 m.accept(err('resolved',3,b,{id:'b'}));
 m.accept(err('uncertain',3,b,{id:'b-duplicate'})); // uncertainty takes precedence
 m.accept(err('resolved',3,c,{id:'c'}));
 assert.deepEqual(m.reviewOutcome(),{remaining:1,resolved:1,uncertain:1,limited:false});
 assert.equal(m.reviewRows().total,1);
 m.accept(err('resolved',4,a,{id:'a-duplicate'}));
 m.accept(err('resolved',4,b,{id:'b-duplicate'}));
 assert.deepEqual(m.reviewOutcome(),{remaining:0,resolved:3,uncertain:0,limited:false});
});

test('outcome groups added/skipped alerts by reference verse and class, not an asserted exact word',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255),b=ref(2,255,2);
 m.accept(pos(a,1));
 for(const [id,p,errorClass] of [['add-a',a,'added_word'],['add-b',b,'added_word'],['skip',a,'skipped_passage'],['wrong',a,'wrong_word']]){
  assert.ok(m.accept(err('confirmed',2,p,{id,errorClass})));
  assert.ok(m.accept(err('resolved',3,p,{id,errorClass})));
 }
 assert.deepEqual(m.reviewOutcome(),{remaining:0,resolved:3,uncertain:0,limited:false});
});

test('tentative callbacks alone do not count as outcomes; latest accepted state and chapter are respected',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255),b=ref(113,1);
 m.accept(err('uncertain',1,a,{id:'tentative'}));m.accept(err('resolved',2,a,{id:'unseen'}));
 assert.deepEqual(m.reviewOutcome(),{remaining:0,resolved:0,uncertain:0,limited:false});
 m.accept(pos(a,3));m.accept(err('confirmed',4,a,{id:'a'}));m.accept(err('resolved',5,a,{id:'a'}));
 assert.equal(m.accept(err('confirmed',4,a,{id:'a'})),false);
 m.accept(pos(b,6));m.accept(err('confirmed',7,b,{id:'b'}));m.accept(err('uncertain',8,b,{id:'b'}));
 assert.deepEqual(m.reviewOutcome(),{remaining:0,resolved:1,uncertain:1,limited:false});
 m.accept(err('confirmed',9,b,{id:'b'}));
 m.accept(err('confirmed',10,a,{id:'a'}));
 assert.deepEqual(m.reviewOutcome(),{remaining:2,resolved:0,uncertain:0,limited:false});
 const outcome=m.reviewOutcome();outcome.remaining=99;assert.equal(m.reviewOutcome().remaining,2);
 m.discardSession();
 assert.deepEqual(m.reviewOutcome(),{remaining:0,resolved:0,uncertain:0,limited:false});
});

test('outcome discloses omitted confirmations at the session cap without preventing resolution of accepted alerts',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255),b=ref(2,255,2);
 m.accept(pos(a,1));
 for(let i=0;i<10000;i++)assert.ok(m.accept(err('confirmed',i+2,a,{id:'cap-'+i})));
 assert.deepEqual(m.reviewOutcome(),{remaining:1,resolved:0,uncertain:0,limited:false});
 assert.equal(m.accept(err('confirmed',10002,b,{id:'extra'})),false);
 assert.deepEqual(m.reviewOutcome(),{remaining:1,resolved:0,uncertain:0,limited:true});
 for(let i=0;i<10000;i++)assert.ok(m.accept(err('resolved',10003+i,a,{id:'cap-'+i})));
 assert.deepEqual(m.reviewOutcome(),{remaining:0,resolved:1,uncertain:0,limited:true});
 assert.equal(m.reviewRows().total,0);
 m.reset();assert.equal(m.reviewOutcome().limited,false);
});

function openingLock(end,timeMs,extra={}){
 const start=ref(end.surah,end.ayah,1);
 return pos(end,timeMs,{expected:end,observed:[{word:end,confidence:.92,cost:.1,per:.1,span:{start,end}}],...extra});
}
test('a new chapter during one listening session cannot replay opening credit',()=>{
 const m=new LiveMushaf(idx);
 assert.ok(m.accept(pos(ref(2,255),100)));
 for(const [i,s] of [112,113,1].entries()){
  const end=ref(s,1,3),event=openingLock(end,200+i);
  assert.ok(m.accept(event));
  assert.equal(m.wordState(s,1,1),'unseen');
  assert.equal(m.wordState(s,1,2),'unseen');
  assert.equal(m.wordState(s,1,3),'current');
  assert.deepEqual(event.observed[0].span.start,ref(s,1,1));
 }
 assert.deepEqual(m.sessionSummary().runs.map(r=>r.surah),[2,112,113,1]);
 assert.equal(m.technicalSummary().chapterChanges,3);
});
test('a loss and complete withdrawal do not reset opening credit, a fresh session does',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255),b=ref(112,1),c=ref(113,1,3);
 m.accept(pos(a,1));m.accept(pos(b,2,{withdrawn:[a]}));
 m.accept(pos(b,3,{state:'lost'}));m.browse(1);
 assert.ok(m.accept(openingLock(c,4)));
 assert.equal(m.wordState(113,1,1),'unseen');
 assert.equal(m.page,1);m.resumeFollow();assert.equal(m.page,604);
 m.discardSession();
 assert.ok(m.accept(openingLock(c,5,{hold:true})));
 assert.equal(m.accept(pos(c,6,{observed:[]})),false);
 assert.ok(m.accept(openingLock(c,7)));
 assert.equal(m.wordState(113,1,1),'unseen');
 assert.equal(m.wordState(113,1,3),'current');
 // The next word confirms the whole opening; its first words stay distinct.
 m.accept(pos(ref(113,1,4),8));
 assert.equal(m.wordState(113,1,1),'retro');
 assert.equal(m.wordState(113,1,2),'retro');
 assert.equal(m.wordState(113,1,3),'tracked');
});
test('opening evidence stays bounded even when the first event lacks a reference version',()=>{
 const m=new LiveMushaf(idx);
 assert.ok(m.accept(pos(ref(1,1),1,{referenceVersion:undefined})));
 assert.ok(m.accept(openingLock(ref(1,2,3),2)));
 assert.equal(m.wordState(1,2,1),'unseen');
 assert.equal(m.wordState(1,2,3),'current');
});

test('recovery bookmark requires an unresolved measured loss after a direct lock',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255,3),b=ref(113,1,2);
 m.accept(pos(a,0,{state:'acquiring'}));m.accept(pos(a,4100,{state:'lost'}));
 assert.equal(m.recoveryBookmark(),null);
 m.accept(pos(a,4200));m.accept(pos(b,4300,{state:'lost'}));
 m.accept(pos(b,5799,{hold:true}));assert.equal(m.recoveryBookmark(),null);
 m.accept(pos(b,5800,{state:'ambiguous'}));
 assert.deepEqual(m.recoveryBookmark(),a);
 m.accept(pos(b,5801));assert.equal(m.recoveryBookmark(),null);
});
test('recovery bookmark follows a mixed route and survives manual navigation without inventing a lock',()=>{
 const m=new LiveMushaf(idx),last=ref(1,1,3);
 [ref(2,255),ref(112,1),ref(113,1),last].forEach((p,i)=>m.accept(pos(p,i+1)));
 m.accept(pos(last,10,{state:'lost'}));m.browse(42);
 m.accept(pos(ref(112,1),1510,{spanHold:true}));
 m.accept(err('confirmed',1400,ref(112,1,2))); // before the voice was lost for good
 const snapshot=m.recoveryBookmark();assert.deepEqual(snapshot,last);
 snapshot.word=99;assert.deepEqual(m.recoveryBookmark(),last);
 assert.equal(m.page,42);assert.equal(m.position,null);assert.equal(m.trackingAdvice(),null);
 assert.equal(m.sessionAdvice(true).target.surah,112);
 assert.equal(m.technicalSummary().recoveries,0);
 m.discardSession();assert.equal(m.recoveryBookmark(),null);
});
test('stale and withdrawn positions cannot replace the last usable recovery bookmark',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255,2),b=ref(113,1,3);
 m.accept(pos(a,10));m.accept(pos(b,20,{withdrawn:[a],relocated:true}));
 m.accept(pos(a,21,{state:'lost'}));m.accept(pos(a,1521,{state:'lost'}));
 assert.equal(m.accept(pos(a,19)),false);assert.equal(m.accept(pos(a,2000,{observed:[]})),false);
 assert.deepEqual(m.recoveryBookmark(),b);
 m.accept(pos(a,86400001,{state:'lost'}));assert.equal(m.recoveryBookmark(),null);
});

test('withdrawn word no longer drives coach review or counts as a successful correction',()=>{
 const m=new LiveMushaf(idx),a=ref(112,1),b=ref(1,1);
 m.accept(pos(a,10));m.accept(err('confirmed',11,a));
 m.accept(err('confirmed',12,a,{id:'duplicate'}));
 assert.equal(m.reviewRows().total,1);
 m.accept(pos(b,20,{relocated:true,withdrawn:[a]}));
 assert.equal(m.wordState(112,1,1),'unseen');
 assert.equal(m.sessionSummary().reviewCount,0);
 assert.equal(m.sessionAdvice().target.surah,1);
 assert.deepEqual(m.reviewOutcome(),{remaining:0,resolved:0,uncertain:1,limited:false});
 assert.equal(m.attempts.get(112).errors.get('issue-1').state,'confirmed');
 for(const id of ['issue-1','late'])for(const t of [19,20])assert.equal(m.accept(err('confirmed',t,a,{id})),false);
 assert.equal(m.reviewRows().total,0);
 assert.ok(m.accept(err('confirmed',21,a)));assert.equal(m.reviewRows().total,1);
 assert.ok(m.accept(err('resolved',22,a)));assert.equal(m.reviewOutcome().uncertain,1);
 assert.ok(m.accept(err('resolved',23,a,{id:'duplicate'})));assert.equal(m.reviewOutcome().resolved,1);
});
test('withdrawal affects only an acknowledged exact wrong-word target and preserves later evidence',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255),b=ref(2,255,2),c=ref(2,255,3);
 m.accept(pos(a,10));
 for(const [id,p,errorClass,t] of [['old',a,'wrong_word',11],['new',a,'wrong_word',31],['other',b,'wrong_word',11],['missing',a,'omitted_word',12],['extra',a,'added_word',13],['skip',a,'skipped_passage',14]]){
  assert.ok(m.accept(err('confirmed',t,p,{id,errorClass})));
 }
 m.accept(pos(c,20,{hold:true,withdrawn:[a]}));assert.equal(m.issues().length,6);
 m.accept(pos(c,30,{withdrawn:[a,b]}));
 assert.deepEqual(m.issues().map(e=>e.id),['new','other','missing','extra','skip']);
 assert.equal(m.reviewOutcome().remaining,5);
 assert.equal(m.wordState(2,255,2),'review');
});
test('same-session re-detection needs fresh warning evidence and reset clears withdrawal times',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255),b=ref(2,256);
 m.accept(pos(a,1));m.accept(pos(b,10,{withdrawn:[a]}));
 assert.equal(m.accept(err('confirmed',9,a)),false);
 m.accept(pos(a,11));assert.equal(m.wordState(2,255,1),'current');
 assert.ok(m.accept(err('confirmed',12,a)));assert.equal(m.wordState(2,255,1),'review');
 m.discardSession();m.accept(pos(a,1));assert.ok(m.accept(err('confirmed',2,a)));
});

test('direct review selection uses the same deduplicated order as the coach on later pages',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,1),1));
 for(let a=1;a<=13;a++)m.accept(err('confirmed',a+1,ref(2,a,2),{id:'p'+a}));
 m.accept(err('confirmed',16,ref(2,13,2),{id:'duplicate'}));
 m.accept(err('confirmed',17,ref(2,13,2),{id:'omission',errorClass:'omitted_word'}));
 const [wrong,missing]=m.reviewRows(2).rows;
 assert.equal(m.reviewOffset(wrong.id,2),12);
 assert.equal(m.reviewOffset(missing.id,2),13);
 assert.equal(m.reviewOffset(missing.id,1),null);
 assert.equal(m.follow,true);
 const hit=m.browseReview(m.reviewOffset(missing.id,2));
 assert.equal(hit.row.id,missing.id);
 assert.equal(m.sessionAdvice(false,13).target.errorClass,'omitted_word');
 assert.equal(m.sessionAdvice(false,12).target.errorClass,'wrong_word');
});
test('review selection rechecks identity when rows shift, disappear or move between pages',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(2,1),1));
 for(let a=1;a<=13;a++)m.accept(err('confirmed',a+1,ref(2,a,1),{id:'p'+a}));
 const first=m.reviewRows().rows[0],last=m.reviewRows(2).rows[0];
 m.accept(err('resolved',20,ref(2,1,1),{id:'p1'}));
 assert.equal(m.reviewOffset(first.id,1),null);
 assert.equal(m.reviewOffset(last.id,2),null);
 assert.equal(m.reviewOffset(last.id,1),11);
 for(const page of [0,-1,'1',NaN,1.3,999])assert.equal(m.reviewOffset(last.id,page),null);
 m.discardSession();assert.equal(m.reviewOffset(last.id,1),null);
});

test('explicit chapter and verse labels accept ordinary punctuation in all five languages',()=>{
 const labels=[
  ['Sourate','verset'],['Surah','verse'],['Sure','Vers'],
  ['Sure','ayet'],['سورة','آية']
 ];
 for(const [chapter,verse] of labels){
  const n=chapter==='سورة'?'٢':'2',a=chapter==='سورة'?'٢٥٥':'255',comma=chapter==='سورة'?'،':',';
  for(const q of [
   chapter+':'+n+' '+verse+':'+a,
   chapter+' '+n+comma+' '+verse+' '+a,
   chapter+' '+n+comma+verse+':'+a
  ]){
   assert.deepEqual(idx.search(q).map(hit=>[hit.surah,hit.ayah,hit.page,hit.kind]),[[2,255,42,'verse']],q);
  }
  assert.deepEqual(idx.search(chapter+':'+n).map(hit=>[hit.surah,hit.ayah,hit.kind]),[[2,1,'surah']]);
 }
 for(const q of ['Sourate Al-Baqara, verset:255','سورة البقرة، آية:٢٥٥','Sure Bakara, ayet:255']){
  assert.deepEqual(idx.search(q).map(hit=>[hit.surah,hit.ayah]),[[2,255]],q);
 }
 for(const q of ['Sourate:0','Surah:115','Sure 2, Vers 999','Sure 2, ayet:0','سورة ٢، آية:٠','Sourate Al-Ba, verset:255','Sourate 2, 255','Sourate:2 verset:255 et 256']){
  assert.deepEqual(idx.search(q),[],q);
 }
});

test('common Turkish and Latin transliterations of Ayat al-Kursi use the exact verse',()=>{
 for(const q of ['Ayetül Kürsi','Ayet-ül Kürsi','Ayat al Kursiy','Âyetü’l Kürsî']){
  assert.deepEqual(idx.search(q).map(hit=>[hit.surah,hit.ayah,hit.page]),[[2,255,42]],q);
 }
 assert.deepEqual(idx.search('Ayetül Kürsi 256'),[]);
});

test('a later coordinate withdrawal makes an earlier resolved wrong-word flag uncertain',()=>{
 const m=new LiveMushaf(idx),a=ref(2,255,1),b=ref(113,1,1);
 assert.ok(m.accept(pos(a,10)));
 assert.ok(m.accept(err('confirmed',11,a,{id:'wrong'})));
 assert.ok(m.accept(err('resolved',12,a,{id:'wrong'})));
 // Non-word warnings retain their own lifecycle; withdrawing one
 // position is not evidence about the extent of an omission/addition.
 assert.ok(m.accept(err('confirmed',11,a,{id:'omission',errorClass:'omitted_word'})));
 assert.ok(m.accept(err('resolved',12,a,{id:'omission',errorClass:'omitted_word'})));
 assert.deepEqual(m.reviewOutcome(),{remaining:0,resolved:2,uncertain:0,limited:false});
 assert.ok(m.accept(pos(b,20,{relocated:true,withdrawn:[a]})));
 assert.deepEqual(m.reviewOutcome(),{remaining:0,resolved:1,uncertain:1,limited:false});
 assert.equal(m.wordState(2,255,1),'unseen');
 assert.equal(m.reviewRows().total,0);
 assert.equal(m.sessionAdvice().target.surah,113);
});

test('same-frame or delayed stale resolution cannot make withdrawn evidence a resolved review outcome',()=>{
 for(const t of [19,20]){
  const m=new LiveMushaf(idx),a=ref(112,1),b=ref(1,1);
  m.accept(pos(a,10));m.accept(err('confirmed',11,a));
  m.accept(pos(b,20,{relocated:true,withdrawn:[a]}));
  assert.deepEqual(m.reviewOutcome(),{remaining:0,resolved:0,uncertain:1,limited:false});
  assert.ok(m.accept(err('resolved',t,a)));
  assert.deepEqual(m.reviewOutcome(),{remaining:0,resolved:0,uncertain:1,limited:false});
  // A genuinely newer lifecycle event remains eligible, without
  // claiming any acoustic or religious correctness.
  assert.ok(m.accept(err('confirmed',21,a)));
  assert.ok(m.accept(err('resolved',22,a)));
  assert.deepEqual(m.reviewOutcome(),{remaining:0,resolved:1,uncertain:0,limited:false});
 }
});

test('Arabic repeated letters stay distinct in name matching and common words reach text search',()=>{
 const real=new HafsPageIndex(meta,JSON.parse(readFileSync(new URL('../vendor/tilawa/v251/assets/reference/ref-v3.json',import.meta.url))));
 // The old article stripping + repeated-letter normalization turned الله
 // into a one-letter prefix matching Al-Humaza, instead of searching text.
 for(const q of ['الله','اللّه','اللهم']){
  const hits=real.search(q);
  assert.ok(hits.length>0,q);
  assert.ok(hits.every(hit=>hit.kind==='text'),q);
  assert.deepEqual(real.findSurahs(q),[],q);
 }
 assert.equal(real.search('الله')[0].surah,1);
 assert.equal(real.search('الله')[0].ayah,1);
 // Retain genuine Arabic exact/prefix names and doubled Latin spelling.
 for(const [q,s] of [['الفلق',113],['سورة الفل',113],['Al-Faatiha',1],['Fatiha',1]]){
  assert.equal(real.search(q)[0]?.surah,s,q);
  assert.equal(real.search(q)[0]?.kind,'surah',q);
 }
});

const span=(from,word,timeMs,extra={})=>pos(word,timeMs,{expected:word,observed:[{word,confidence:.9,cost:0,per:0,span:{start:from,end:word}}],...extra});
const heard=(words,timeMs)=>pos(ref(1,1),timeMs,{state:'ambiguous',observed:[ref(1,1,words),ref(27,30,4)].map(word=>({word,confidence:.5,cost:0,per:0,span:{start:{...word,word:1},end:word}}))});
test('a word is coloured only once the recitation continues from it',()=>{
 const m=new LiveMushaf(idx);
 m.accept(pos(ref(112,1,1),1));m.accept(pos(ref(112,1,2),2));
 assert.equal(m.wordState(112,1,1),'tracked');assert.equal(m.wordState(112,1,2),'current');
 // Skipped words stay plain; a long jump does not support the word it left.
 m.accept(pos(ref(112,1,4),3));assert.equal(m.wordState(112,1,3),'unseen');
 m.accept(pos(ref(2,255,1),4));assert.equal(m.wordState(112,1,4),'unseen');
 assert.deepEqual(m.evidenceSummary(),{direct:2,retro:0,unconfirmed:2,verses:[]});
});
test('a wrong first word abandoned by the engine is never coloured, even through a zero-fit word',()=>{
 const m=new LiveMushaf(idx);m.declare(1);
 for(const [word,time,confidence] of [[ref(1,1,4),1,.9],[ref(1,2,1),2,.71],[ref(1,2,2),3,.004],[ref(112,2,2),4,.9],[ref(112,3,1),5,.9]])
  m.accept(pos(word,time,{observed:[{word,confidence}]}));
 // The other chapter is confirmed: the few shared words lose their colour too.
 assert.equal(m.wordState(1,1,4),'unseen');assert.equal(m.wordState(1,2,1),'unseen');assert.equal(m.wordState(1,2,2),'unseen');assert.equal(m.wordState(112,2,2),'tracked');
});
test('the last word of a chapter is confirmed by the opening of another one',()=>{
 const m=new LiveMushaf(idx);m.accept(pos(ref(112,4,4),1));m.accept(pos(ref(113,1,3),2));
 assert.equal(m.wordState(112,4,4),'tracked');
});
test('al-Fatiha: the basmala is credited afterwards, only with every piece of evidence',()=>{
 const run=(steps,m=new LiveMushaf(idx))=>{for(const e of steps)m.accept(e);return m;},basmala=m=>[1,2,3,4].map(w=>m.wordState(1,1,w)).join();
 const relocated={from:ref(1,2),to:ref(1,2)};
 // The engine measures its alignment while it holds the position, then
 // announces the settled one without any measure: that alone proves nothing.
 const m=run([heard(3,1000),heard(4,2000),span(ref(1,2),ref(1,2,4),7000,{spanHold:true}),span(ref(1,2),ref(1,3),7500,{spanHold:true}),span(ref(1,2),ref(1,3),8000,{relocated})]);
 assert.equal(basmala(m),'unseen,unseen,unseen,unseen');
 m.accept(pos(ref(1,3,2),9000));
 assert.equal(basmala(m),'retro,retro,retro,retro');assert.equal(m.wordState(1,2,4),'retro');assert.equal(m.wordState(1,3,1),'tracked');
 assert.deepEqual(m.evidenceSummary(),{direct:1,retro:8,unconfirmed:1,verses:[{surah:1,ayah:1},{surah:1,ayah:2}]});
 const none='unseen,unseen,unseen,unseen';
 for(const steps of [
  // Half a basmala does not lead to the next verse: something is missing.
  [heard(2,1000),span(ref(1,2),ref(1,3),8000),pos(ref(1,3,2),9000)],
  [span(ref(1,2),ref(1,3),8000),pos(ref(1,3,2),9000)],
  [heard(4,1000),span(ref(112,1),ref(112,1,3),8000),pos(ref(112,1,4),9000),pos(ref(1,2),10000),pos(ref(1,2,2),11000)],
  [heard(4,1000),span(ref(1,2),ref(1,3),32000),pos(ref(1,3,2),33000)],
  [heard(4,1000),span(ref(1,3),ref(1,3,2),8000),pos(ref(1,3,3),9000)]])assert.equal(basmala(run(steps)),none);
});
test('opening words need a good fit, an exact span and no withdrawal',()=>{
 for(const change of [e=>{e.observed[0].per=.3;},e=>{delete e.observed[0].per;},e=>{e.observed[0].span.end=ref(113,1,4);},e=>{e.withdrawn=[ref(113,1)];},e=>{e.relocated={from:ref(113,1),to:ref(2,1)};}]){
  const m=new LiveMushaf(idx),e=span(ref(113,1),ref(113,1,3),1);change(e);m.accept(e);m.accept(pos(ref(113,1,4),2));
  assert.equal(m.wordState(113,1,1),'unseen');assert.equal(m.wordState(113,1,3),'tracked');
 }
});
test('a chosen chapter opens its page without claiming any detection, and never replaces one',()=>{
 for(let surah=1;surah<=114;surah++){
  const m=new LiveMushaf(idx);assert.ok(m.declare(surah));assert.equal(m.page,idx.verse(surah,1).page);
  assert.equal(m.wordState(surah,1,1),'unseen');assert.equal(m.position,null);assert.equal(m.latestVerse,null);assert.deepEqual(m.sessionSummary().runs,[]);
 }
 const m=new LiveMushaf(idx);for(const bad of [0,115,1.5,'1',null])assert.equal(m.declare(bad),false);
 m.accept(pos(ref(113,1),1));assert.equal(m.declare(1),false);assert.equal(m.page,604);
 m.reset();assert.equal(m.declared,null);
});
test('a chosen chapter is followed from the first word as a position, green only after the lock',()=>{
 const m=new LiveMushaf(idx),held=(word,timeMs,extra={})=>span(ref(113,1),word,timeMs,{spanHold:true,...extra});
 m.declare(113);
 m.accept(held(ref(113,1,1),1));assert.equal(m.wordState(113,1,1),'current');
 m.accept(held(ref(113,1,2),2));assert.equal(m.wordState(113,1,2),'current');assert.equal(m.wordState(113,1,1),'unseen');
 assert.equal(m.latestVerse,null);assert.deepEqual(m.sessionSummary().runs,[]);assert.deepEqual(m.evidenceSummary(),{direct:0,retro:0,unconfirmed:0,verses:[]});
 m.accept(held(ref(112,1,2),3));assert.equal(m.provisional,null);
 m.accept(held(ref(113,1,3),4,{hold:true}));assert.equal(m.provisional,null);
 m.accept(held(ref(113,1,3),5));assert.deepEqual(m.provisional,ref(113,1,3));
 m.accept(span(ref(113,1),ref(113,1,4),6));m.accept(pos(ref(113,2,1),7));
 assert.equal(m.provisional,null);assert.deepEqual([1,2,3,4].map(w=>m.wordState(113,1,w)),['retro','retro','retro','tracked']);
});
test('a chosen chapter that was really recited keeps its words when another follows',()=>{
 const m=new LiveMushaf(idx);m.declare(112);let t=0;
 for(const [ayah,verse] of [1,2,3,4].entries())for(let w=1;w<=idx.verse(112,verse).words.length;w++)m.accept(pos(ref(112,ayah+1,w),++t));
 for(let w=1;w<=4;w++)m.accept(pos(ref(113,1,w),++t));
 assert.equal(m.wordState(112,1,1),'tracked');assert.equal(m.wordState(112,4,4),'tracked');assert.equal(m.wordState(113,1,1),'tracked');
});
test('leafing visits real right-hand pages, and a low landscape spread keeps to legible ones',async()=>{
 const {leafedPage,spreadTurn}=await import('../recitation-live-book.mjs');const seen=new Set();
 for(let turn=0;turn<302;turn++){const n=leafedPage(turn);assert.ok(n%2===1&&n>=1&&n<604);seen.add(n);}
 assert.equal(seen.size,302);
 const words=n=>idx.page(n).reduce((sum,v)=>sum+v.words.length,0);
 for(let turn=0;turn<302;turn++){const n=leafedPage(spreadTurn(idx,turn));assert.ok(words(n)<=125&&words(n+1)<=125);}
});
test('an event received again is never proof, a word really recited twice is',()=>{
 const opening=ref(113,1),state=m=>m.wordState(113,1,3),leave=m=>{m.accept(pos(ref(2,255),900));return m;};
 const once=()=>{const m=new LiveMushaf(idx);m.accept(span(opening,ref(113,1,3),100));return m;};
 // Strictly identical event, once or many times: neither the word nor the
 // opening words held with it are credited.
 const same=once(),before=same.evidenceSummary();
 for(let i=0;i<5;i++)same.accept(span(opening,ref(113,1,3),100));
 assert.deepEqual(same.evidenceSummary(),before);assert.deepEqual(before,{direct:0,retro:0,unconfirmed:1,verses:[]});
 // Same without a segment, and the same segment sent again later (on stop).
 const bare=new LiveMushaf(idx);for(let i=0;i<3;i++)bare.accept(pos(ref(113,1,3),100));assert.equal(state(leave(bare)),'unseen');
 const flush=once();flush.accept(span(opening,ref(113,1,3),700));assert.equal(state(leave(flush)),'unseen');
 // Two words replayed alternately at one instant prove nothing either.
 const swap=new LiveMushaf(idx);for(let i=0;i<3;i++)for(const w of [2,3])swap.accept(pos(ref(113,1,w),100));
 assert.equal(leave(swap).evidenceSummary().direct,0);
 // A duplicate does not lose the words waiting for proof.
 same.accept(span(opening,ref(113,1,4),200));
 assert.equal(state(same),'tracked');assert.equal(same.wordState(113,1,1),'retro');
 // A deliberate repetition opens a segment on the word itself.
 const again=once();again.accept(span(ref(113,1,3),ref(113,1,3),700));assert.equal(state(leave(again)),'tracked');
});
test('repeating a verse colours what was recited, never the next verse the engine announced',()=>{
 const m=new LiveMushaf(idx);let t=0;
 for(let w=1;w<=3;w++)m.accept(span(ref(1,3),ref(1,4,w),++t));
 m.accept(span(ref(1,3),ref(1,5),++t));
 for(let w=1;w<=3;w++)m.accept(span(ref(1,4),ref(1,4,w),++t));
 assert.equal(m.wordState(1,5,1),'unseen');assert.equal(m.wordState(1,4,1),'tracked');assert.equal(m.wordState(1,4,2),'tracked');
 m.accept(span(ref(1,4),ref(1,5),++t));m.accept(span(ref(1,4),ref(1,5,2),++t));
 assert.equal(m.wordState(1,4,3),'tracked');assert.equal(m.wordState(1,5,1),'tracked');
});
test('verses that begin alike: speech given back to the repeated verse no longer colours the next one',()=>{
 const m=new LiveMushaf(idx);let t=0;
 for(let w=1;w<=4;w++)m.accept(span(ref(82,1),ref(82,2,w>3?3:w),++t));
 m.accept(span(ref(82,1),ref(82,3,1),++t));m.accept(span(ref(82,1),ref(82,3,2),++t));
 assert.equal(m.wordState(82,3,1),'tracked');
 m.accept(span(ref(82,2),ref(82,2,2),++t));
 assert.equal(m.wordState(82,3,1),'unseen');assert.equal(m.wordState(82,3,2),'unseen');assert.equal(m.wordState(82,2,1),'tracked');
 // Words already proved by an earlier recitation stay proved.
 for(const w of [[2,3],[3,1],[3,2],[3,3]])m.accept(span(ref(82,2),ref(82,...w),++t));
 m.accept(span(ref(82,2),ref(82,2,1),++t));m.accept(span(ref(82,2),ref(82,2,2),++t));m.accept(span(ref(82,2),ref(82,3,1),++t));m.accept(span(ref(82,2),ref(82,3,2),++t));
 m.accept(span(ref(82,2,1),ref(82,2,2),++t));
 assert.equal(m.wordState(82,3,1),'tracked');
});
// Real sound lengths are needed below: a missing word costs its own sounds.
const spokenIdx=new HafsPageIndex(meta,JSON.parse(readFileSync(new URL('../vendor/tilawa/v251/assets/reference/ref-v3.json',import.meta.url))));
const states=(m,s,a)=>spokenIdx.verse(s,a).words.map((_,i)=>({tracked:'D',retro:'R',current:'>',review:'!',unseen:'.'})[m.wordState(s,a,i+1)]).join('');
const fit=(from,word,timeMs,per=0,extra={})=>span(from,word,timeMs,{...extra,observed:[{word,confidence:.9,cost:0,per,span:{start:from,end:word}}]});
test('the opening words are credited at every new passage of one session, not only the first',()=>{
 const m=new LiveMushaf(spokenIdx);
 m.accept(fit(ref(112,1),ref(112,1,3),1000));m.accept(fit(ref(112,1),ref(112,1,4),2000));
 assert.equal(states(m,112,1),'RRD>');
 // Another chapter, then another verse of that same chapter.
 m.accept(fit(ref(2,255),ref(2,255,9),12000));m.accept(fit(ref(2,255),ref(2,255,10),13000));
 assert.equal(states(m,2,255).slice(0,10),'RRRRRRRRD>');
 m.accept(fit(ref(2,285),ref(2,285,4),22000));m.accept(fit(ref(2,285),ref(2,285,5),23000));
 assert.equal(states(m,2,285).slice(0,5),'RRRD>');
 assert.equal(m.evidenceSummary().retro,13);
});
test('a mismatch large enough to hide a word leaves that word plain',()=>{
 // Two mismatched sounds in 2:255:1-9: the longest words still fit, the
 // two-sound ones may be missing altogether.
 const total=spokenIdx.soundsBetween(spokenIdx.ordinal(ref(2,255)),spokenIdx.ordinal(ref(2,255,9)));
 const m=new LiveMushaf(spokenIdx);m.accept(fit(ref(2,255),ref(2,255,9),1000,2/total));m.accept(fit(ref(2,255),ref(2,255,10),2000,2/total));
 const shown=states(m,2,255).slice(0,8);assert.ok(shown.includes('.')&&shown.includes('R'),shown);
 for(let w=2;w<=8;w++){const n=spokenIdx.ordinal(ref(2,255,w));if(spokenIdx.soundsBetween(n,n)<=4)assert.equal(shown[w-1],'.',`word ${w}`);}
});
test('a passage opened inside a verse claims neither its first, partly heard word nor anything before it',()=>{
 const m=new LiveMushaf(spokenIdx);m.accept(fit(ref(2,255,20),ref(2,255,23),1000));m.accept(fit(ref(2,255,20),ref(2,255,24),2000));
 assert.equal(states(m,2,255).slice(0,24),'.'.repeat(20)+'RRD>');
});
test('what precedes a passage counts only if it was complete before the rest began',()=>{
 const said=(from,to,t)=>pos(to,t,{state:'ambiguous',expected:null,observed:[{word:to,confidence:.5,cost:0,per:0,span:{start:from,end:to}}]});
 const end=m=>{m.accept(fit(ref(101,2),ref(101,3,1),3000));m.accept(fit(ref(101,2),ref(101,3,2),4000));return states(m,101,1);};
 const before=new LiveMushaf(spokenIdx);before.accept(said(ref(101,1),ref(101,1),1000));before.accept(said(ref(101,2),ref(101,2,2),2000));assert.equal(end(before),'R');
 // One and the same sound read two ways is not two recited words.
 const same=new LiveMushaf(spokenIdx);same.accept(said(ref(101,1),ref(101,1),2000));same.accept(said(ref(101,2),ref(101,2,2),2000));assert.equal(end(same),'.');
});
test('Yusuf 12:1-2 is followed although the engine withholds it to the end, ambiguous or doubtful holds are not',()=>{
 const held=(from,word,t,per=0,extra={})=>fit(from,word,t,per,{spanHold:true,...extra});
 const run=steps=>{const m=new LiveMushaf(spokenIdx);for(const e of steps)m.accept(e);return m;};
 const yusuf=per=>[held(ref(12,1),ref(12,1,5),1000,per),...[1,2,3,4,5,6].map(w=>held(ref(12,1),ref(12,2,w),1000+w*1000,per))];
 const m=run(yusuf(0));assert.equal(states(m,12,1)+' '+states(m,12,2),'.RRRR DDDDD>');assert.deepEqual(m.latestVerse,{surah:12,ayah:2});
 // Its first four words also open Yunus and al-Hijr: no claim yet.
 assert.equal(run([held(ref(12,1),ref(12,1,3),1000),held(ref(12,1),ref(12,1,4),2000)]).latestVerse,null);
 // A poor match, an explicit hold or a shared stretch stay withheld.
 assert.equal(run(yusuf(.1)).latestVerse,null);
 assert.equal(run(yusuf(0).map(e=>({...e,hold:'start'}))).latestVerse,null);
 assert.equal(run([held(ref(1,2),ref(1,2,3),1000),held(ref(1,2),ref(1,2,4),2000)]).latestVerse,null);
});
test('leaving a passage raises no alert about words never reached, a real skip is still reported',()=>{
 const read=(m,s,a,t)=>{for(let w=1;w<=spokenIdx.verse(s,a).words.length;w++)m.accept(fit(ref(s,a),ref(s,a,w),t+=300));return t;};
 const flag=(errorClass,t,word)=>err('confirmed',t,word,{id:errorClass+t,errorClass});
 const start=()=>{const m=new LiveMushaf(spokenIdx);return [m,read(m,2,255,0)];};
 // Al-Fatiha follows: the engine compared it with 2:256 and beyond.
 let [m,t]=start();m.accept(flag('wrong_word',t+100,ref(2,256,2)));m.accept(flag('wrong_word',t+4000,ref(2,261,6)));m.accept(flag('skipped_passage',t+4000,ref(2,256,1)));
 m.accept(fit(ref(1,2),ref(1,3,1),t+9000));m.accept(flag('omitted_word',t+9000,ref(1,2)));m.accept(fit(ref(1,2),ref(1,3,2),t+9500));
 assert.deepEqual(m.issues(),[]);assert.equal(m.wordState(2,256,2),'unseen');
 // A mistake made in the new passage itself is reported as before.
 m.accept(flag('wrong_word',t+9600,ref(1,3,2)));assert.equal(m.wordState(1,3,2),'review');
 // Two verses skipped, then the reading goes on: that alert stays.
 [m,t]=start();m.accept(flag('skipped_passage',t+4000,ref(2,256,1)));assert.equal(m.issues().length,0);
 m.accept(fit(ref(2,258),ref(2,258,3),t+5000));assert.deepEqual(m.issues().map(x=>x.errorClass),['skipped_passage']);
});
test('free recitation: a probable opening is only a gold position, and a tie shows nothing',()=>{
 const said=(list,t)=>pos(ref(1,1),t,{state:'ambiguous',expected:null,observed:list.map(([from,word])=>({word,confidence:.5,cost:0,per:0,span:{start:from,end:word}}))});
 const m=new LiveMushaf(spokenIdx);
 m.accept(said([[ref(1,1),ref(1,1,2)],[ref(11,41,4),ref(11,41,5)],[ref(27,30,5),ref(27,30,6)]],1500));
 assert.equal(m.wordState(1,1,2),'current');assert.equal(m.wordState(1,1,1),'unseen');assert.equal(m.page,1);
 assert.equal(m.latestVerse,null);assert.deepEqual(m.sessionSummary().runs,[]);assert.deepEqual(m.evidenceSummary(),{direct:0,retro:0,unconfirmed:0,verses:[]});
 // Ayat al-Kursi and 3:2 share their first seven words.
 const tie=new LiveMushaf(spokenIdx);tie.accept(said([[ref(2,255),ref(2,255,3)],[ref(3,2),ref(3,2,3)]],1500));
 assert.equal(tie.provisional,null);assert.equal(tie.probable,null);assert.equal(tie.page,1);
 // Too many readings: one of them opening a verse says nothing.
 const vague=new LiveMushaf(spokenIdx);vague.accept(said([[ref(1,1),ref(1,1)],...[2,3,4,5,6,7].map(a=>[ref(2,a,2),ref(2,a,2)])],1000));assert.equal(vague.provisional,null);
 m.accept(fit(ref(112,1),ref(112,1,3),7000));assert.equal(m.probable,null);assert.equal(m.page,604);assert.equal(m.wordState(1,1,2),'unseen');
});
test('a second reading fills only words it proves by itself, before the lock, never artificially',()=>{
 // Al-Fatiha opened after another surah: its beginning was never proven live.
 const start=()=>{const m=new LiveMushaf(spokenIdx);
  for(let w=1;w<=4;w++)m.accept(fit(ref(112,1),ref(112,1,w),w*400));
  m.accept(fit(ref(1,2,3),ref(1,3,1),12000,.2));m.accept(fit(ref(1,2,3),ref(1,3,2),12600,.2));
  return [m,m.takeRewind()];};
 const replay=()=>[[1,1],[1,2],[1,3],[1,4],[2,1],[2,2],[2,3],[2,4],[3,1],[3,2]].map(([a,w],i)=>fit(ref(1,1),ref(1,a,w),500+i*500));
 let [m,request]=start();
 assert.deepEqual([request.surah,request.fromAyah,request.toAyah,request.fromMs],[1,1,3,1600]);assert.equal(m.takeRewind(),null,'asked once');
 assert.equal(states(m,1,1),'....');
 m.acceptRewind(request,replay());assert.equal(states(m,1,1)+' '+states(m,1,2),'RRRR RRRR');
 // The basmala was not said: the engine starts later and nothing is claimed.
 [m,request]=start();m.acceptRewind(request,replay().slice(4).map(e=>({...e,observed:[{...e.observed[0],span:{start:ref(1,2),end:e.observed[0].word}}]})));
 assert.equal(states(m,1,1),'....');assert.equal(states(m,1,2),'RRRR');
 // A reading that never reaches the confirmed place proves nothing at all.
 [m,request]=start();assert.equal(m.acceptRewind(request,replay().slice(0,4)),0);assert.equal(states(m,1,1),'....');
 // A word the engine doubts, or a poor match, stays plain.
 [m,request]=start();m.acceptRewind(request,[...replay(),err('confirmed',4000,ref(1,1,3))]);assert.equal(states(m,1,1),'RR.R');
 [m,request]=start();assert.equal(m.acceptRewind(request,replay().map(e=>({...e,observed:[{...e.observed[0],per:.3}]}))),0);
 // Words read again are recognised, never counted as followed live; no alert is added.
 assert.deepEqual(m.issues(),[]);
 // One second try, a little later, only while something is still missing.
 [m,request]=start();m.acceptRewind(request,replay().slice(4).map(e=>({...e,observed:[{...e.observed[0],span:{start:ref(1,2),end:e.observed[0].word}}]})));
 const again=m.retryRewind(request);assert.deepEqual([again.fromMs-request.fromMs,again.to],[700,request.to]);
 m.acceptRewind(again,replay());assert.equal(states(m,1,1),'RRRR');assert.equal(m.retryRewind(again),null);
 [m,request]=start();m.acceptRewind(request,replay());assert.equal(m.retryRewind(request),null,'nothing left to look for');
 [m,request]=start();m.discardSession();assert.equal(m.takeRewind(),null);
});
test('a basmala taken by the engine for the next verse does not colour that verse',()=>{
 // 56:4 was read, then a basmala: "wa-bussati" fits only in part.
 const m=new LiveMushaf(spokenIdx),n=spokenIdx.verse(56,4).words.length,at=(p,edits,t)=>{const a=spokenIdx.ordinal(ref(56,1)),b=spokenIdx.ordinal(p);return fit(ref(56,1),p,t,edits/spokenIdx.soundsBetween(a,b));};
 for(let w=1;w<=n;w++)m.accept(at(ref(56,4,w),0,w*400));
 m.accept(at(ref(56,5,1),4,3000));m.accept(at(ref(56,5,2),9,3600));m.accept(at(ref(56,5,3),12,4200));
 assert.equal(states(m,56,4),'DDD'.padStart(n,'D'));assert.equal(m.wordState(56,5,1),'unseen');
 const clean=new LiveMushaf(spokenIdx);
 for(let w=1;w<=n;w++)clean.accept(at(ref(56,4,w),0,w*400));
 for(let w=1;w<=3;w++)clean.accept(at(ref(56,5,w),w>1?1:0,2000+w*500));
 assert.equal(clean.wordState(56,5,1),'tracked');
});
test('opening letters are never credited by the span alone: the engine includes them even when left out',()=>{
 for(const s of [2,7,19,36,68]){
  const m=new LiveMushaf(spokenIdx),a=spokenIdx.verse(s,1).words.length>1?1:2,n=spokenIdx.verse(s,a).words.length;
  for(let w=2;w<=Math.min(n,5);w++)m.accept(fit(ref(s,1),ref(s,a,w),4000+w*400));
  m.accept(fit(ref(s,1),ref(s,a+1,1),8000));
  assert.equal(m.wordState(s,1,1),'unseen');
  // Read again, the engine stops on the letters themselves: that is a proof.
  const request=m.takeRewind();assert.ok(request,String(s));
  m.acceptRewind(request,[fit(ref(s,1),ref(s,1,1),900),...Array.from({length:Math.min(n,5)-1},(_,i)=>fit(ref(s,1),ref(s,a,i+2),1300+i*400))]);
  assert.equal(m.wordState(s,1,1),a===1?'retro':m.wordState(s,1,1));
 }
});
test('arriving on words found word for word elsewhere colours nothing until the place is the only one',()=>{
 // The end of 12:1 and start of 12:2 also read as 10:2-3: the engine chose that.
 const m=new LiveMushaf(spokenIdx);m.accept(fit(ref(10,2,26),ref(10,2,26),1000));m.accept(fit(ref(10,2,26),ref(10,3,1),1600));m.accept(fit(ref(10,2,26),ref(10,3,1),2200));
 assert.equal(m.wordState(10,2,26),'unseen');
 m.accept(fit(ref(12,1,5),ref(12,2,3),5000));m.accept(fit(ref(12,1,5),ref(12,2,4),5600));m.accept(fit(ref(12,1,5),ref(12,2,5),6200));
 assert.equal(m.wordState(10,2,26),'unseen');assert.equal(m.wordState(12,2,4),'tracked');
 // Really reading 10:3 settles it at the first word that exists only there.
 const real=new LiveMushaf(spokenIdx);real.accept(fit(ref(10,2,26),ref(10,2,26),1000));
 for(let w=1;w<=4;w++)real.accept(fit(ref(10,2,26),ref(10,3,w),1000+w*600));
 assert.equal(real.wordState(10,3,3),'tracked');
});
test('a word the engine gave up on stays plain even when it is announced one word further',()=>{
 // Real engine figures: 102:4 recited without its first word, with noise.
 const run=per=>{
  const m=new LiveMushaf(spokenIdx),at=(from,w,t,p)=>m.accept(fit(from,w,t,p));
  at(ref(102,1),ref(102,1,2),6000,.19);at(ref(102,1),ref(102,2),6720,.18);at(ref(102,1),ref(102,2,2),7200,.14);at(ref(102,1),ref(102,2,3),8040,.11);
  at(ref(102,1),ref(102,3),9600,.08);at(ref(102,1),ref(102,3,2),10080,.07);at(ref(102,1),ref(102,3,3),10680,.07);
  at(ref(102,1),ref(102,4),12240,per);at(ref(102,4,2),ref(102,4,3),12840,.17);at(ref(102,4,2),ref(102,4,4),13320,.1);return m;
 };
 assert.equal(run(.09).wordState(102,4,1),'unseen');assert.equal(run(.09).wordState(102,3,3),'tracked');
 // Same path with a clean match: the word was said, and still counts.
 assert.equal(run(.066).wordState(102,4,1),'tracked');
});
test('a next word that mostly does not fit, or a restart that could hide the word, proves nothing',()=>{
 // Real engine figures, with noise: 97:2 without "laylatu", 53:3 without "wa-ma".
 const total=(from,w,edits,t)=>fit(from,w,t,edits/spokenIdx.soundsBetween(spokenIdx.ordinal(from),spokenIdx.ordinal(w)));
 const qadr=edits=>{const m=new LiveMushaf(spokenIdx),o=ref(97,1);
  [[1,1,0],[1,2,0],[1,4,1.1],[1,5,1.2],[2,1,3.3],[2,2,3.5],[2,3,3.1],[2,4,3.4],[2,5,edits]].forEach(([a,w,e],i)=>m.accept(total(o,ref(97,a,w),e,4000+i*600)));return m;};
 assert.equal(qadr(7.6).wordState(97,2,4),'unseen');assert.equal(qadr(7.6).wordState(97,2,3),'tracked');assert.equal(qadr(3.5).wordState(97,2,4),'tracked');
 const najm=edits=>{const m=new LiveMushaf(spokenIdx);
  [[1,2,0],[2,1,1.1],[2,2,1.2],[2,3,2.7],[2,4,3.3],[2,5,5],[3,1,6.5]].forEach(([a,w,e],i)=>m.accept(total(ref(53,1),ref(53,a,w),e,5000+i*600)));
  m.accept(total(ref(53,3),ref(53,3,2),edits,10080));m.accept(total(ref(53,3),ref(53,3,3),edits,10560));return m;};
 assert.equal(najm(2.8).wordState(53,3,1),'unseen');assert.equal(najm(2.8).wordState(53,3,2),'tracked');assert.equal(najm(.5).wordState(53,3,1),'tracked');
});
