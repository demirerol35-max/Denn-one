import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {practiceVerse} from '../recitation-core.mjs';
import {classicReferenceForms,classicReferenceMatches,classicWords,alignClassicTranscript,classicPassageTranscript} from '../recitation-classic-match.mjs';

const forms=raw=>raw.split(/\s+/).map(classicReferenceForms);
test('ordinary Arabic transcription aligns with the explicit Uthmani superscript alif in Al-Fatiha',()=>{
 const ref=forms('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ مَٰلِكِ يَوْمِ ٱلدِّينِ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ');
 const heard=classicWords('بسم الله الرحمن الرحيم الحمد لله رب العالمين الرحمن الرحيم مالك يوم الدين إياك نعبد وإياك نستعين اهدنا الصراط المستقيم صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين');
 const out=alignClassicTranscript(ref,heard,heard.length);
 assert.equal(out.matched,29);assert.equal(out.uncertain,0);
 assert.ok(out.state.every(state=>state==='recognized'));
});
test('only explicit reference orthography supplies an alternate alif form',()=>{
 assert.equal(classicReferenceMatches(classicReferenceForms('مَٰلِكِ'),'مالك'),true);
 assert.equal(classicReferenceMatches(classicReferenceForms('مَلِكِ'),'مالك'),false);
 assert.equal(classicReferenceMatches(classicReferenceForms('ٱلْعَٰلَمِينَ'),'الظالمين'),false);
 assert.equal(classicReferenceMatches(classicReferenceForms('صِرَٰطَ'),'طريق'),false);
});
test('expected repeated word wins over a later two-word anchor',()=>{
 const out=alignClassicTranscript(forms('الله الرحيم الله الرحمن'),classicWords('الله الرحمن'),2);
 assert.equal(out.state[0],'recognized');assert.equal(out.state[2],'pending');
 assert.equal(out.matched,2);
});
test('skipped words are not validated; interim words are not counted',()=>{
 const ref=forms('بسم الله الرحمن الرحيم الحمد لله');
 const out=alignClassicTranscript(ref,classicWords('الحمد لله'),2);
 assert.equal(out.matched,2);assert.equal(out.uncertain,4);
 assert.ok(out.state.slice(0,4).every(s=>s==='uncertain'));
 const interim=alignClassicTranscript(ref,classicWords('بسم الله'),1);
 assert.equal(interim.matched,1);assert.equal(interim.state[1],'interim');
});

const opening=classicWords('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ');
const pinnedRows=JSON.parse(readFileSync(new URL('../tilawa-assets/quran.json',import.meta.url),'utf8'));
const referenceFor=(surah,from=1)=>pinnedRows.filter(r=>r.surah===surah&&r.ayah>=from)
 .flatMap(r=>practiceVerse(r.surah,r.ayah,r.text_uthmani).words.map(classicReferenceForms));
const perfect=ref=>ref.map(form=>form[0]);

test('optional opening basmala does not change alignment in all 112 applicable pinned surahs',()=>{
 const affected=[];
 for(let surah=2;surah<=114;surah++){
  if(surah===9)continue;
  const ref=referenceFor(surah),heard=perfect(ref),context={surah,from:1};
  const baseline=alignClassicTranscript(ref,heard,heard.length);
  const withOpening=alignClassicTranscript(ref,[...opening,...heard],heard.length+4,0,context);
  assert.equal(baseline.matched,ref.length,'perfect synthetic reference '+surah);
  assert.deepEqual(alignClassicTranscript(ref,heard,heard.length,0,context),baseline,'no opening '+surah);
  if(JSON.stringify(withOpening)!==JSON.stringify(baseline))affected.push({surah,expected:baseline.matched,actual:withOpening.matched,uncertain:withOpening.uncertain});
 }
 assert.deepEqual(affected,[],'no loss or false uncertainty after the optional opening');
});
for(const surah of [112,110,58,49])test('confirmed opening preserves all reference coordinates in surah '+surah,()=>{
 const ref=referenceFor(surah),heard=perfect(ref);
 const result=alignClassicTranscript(ref,[...opening,...heard],heard.length+4,0,{surah,from:1});
 assert.equal(result.matched,ref.length);assert.equal(result.uncertain,0);
 assert.ok(result.state.every(s=>s==='recognized'));
});
test('Al-Fatiha, At-Tawbah and a later starting verse retain ordinary comparison semantics',()=>{
 const fatiha=referenceFor(1),fatihaText=perfect(fatiha);
 assert.deepEqual(fatihaText.slice(0,4),opening);
 assert.equal(alignClassicTranscript(fatiha,fatihaText,fatihaText.length,0,{surah:1,from:1}).matched,fatiha.length);
 for(const [surah,from] of [[9,1],[112,2]]){
  const ref=referenceFor(surah,from),heard=[...opening,...perfect(ref)];
  assert.deepEqual(alignClassicTranscript(ref,heard,heard.length,0,{surah,from}),alignClassicTranscript(ref,heard,heard.length));
 }
});
test('partial opening does not highlight later words, and interim words after a complete opening stay interim',()=>{
 const ref=referenceFor(112),heard=perfect(ref),ctx={surah:112,from:1};
 for(let length=1;length<4;length++){
  for(const confirmedCount of [0,length]){
   assert.deepEqual(alignClassicTranscript(ref,opening.slice(0,length),confirmedCount,0,ctx),alignClassicTranscript(ref,[],0),'partial opening '+length);
  }
 }
 for(let count=0;count<=6;count++){
  const first=heard.slice(0,2);
  assert.deepEqual(alignClassicTranscript(ref,[...opening,...first],count,0,ctx),alignClassicTranscript(ref,first,Math.max(0,count-4)),'confirmed count '+count);
 }
});
test('only one exact initial opening may be excluded; a different or internal phrase is not normalized away',()=>{
 const ref=referenceFor(112),heard=perfect(ref),ctx={surah:112,from:1};
 for(const text of [[...opening.slice(0,3),'مختلف',...heard],[...heard.slice(0,4),...opening,...heard.slice(4)]]){
  assert.deepEqual(alignClassicTranscript(ref,text,text.length,0,ctx),alignClassicTranscript(ref,text,text.length));
 }
 const repeated=[...opening,...opening,...heard];
 assert.deepEqual(alignClassicTranscript(ref,repeated,repeated.length,0,ctx),alignClassicTranscript(ref,repeated.slice(4),repeated.length-4));
});

// Exercise the actual classic compare-button handler; this is separate from
// the incremental word highlighter and must apply the same opening rule.
test('detailed classic comparison excludes only the optional opening and leaves the transcript intact',()=>{
 const html=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
 const start=html.indexOf("document.getElementById('practice-compare').onclick=");
 const end=html.indexOf(';function interruptClassic()',start);
 assert.ok(start>=0&&end>start,'classic compare handler found');
 const code=html.slice(start,end);
 const compare=(surah,from,text)=>{
  const items=referenceFor(surah,from).map(forms=>({verse:from,forms}));
  const output={textContent:'',replaceChildren(){this.textContent=''},append(p){this.textContent=p.textContent}};
  const button={};const transcript={value:text};
  runInNewContext(code,{document:{getElementById:()=>button,createElement:()=>({})},items,
   practiceStartVerse:from,loadedPracticeSurah:String(surah),transcript,results:output,words:classicWords,
   comparable:classicReferenceMatches,classicPassageTranscript,localStorage:{getItem:()=>null}});
  button.onclick();assert.equal(transcript.value,text);
  return output.textContent;
 };
 const verseText=perfect(referenceFor(112)).join(' ');
 assert.match(compare(112,1,verseText),/texte : 0\./);
 assert.match(compare(112,1,opening.join(' ')+' '+verseText),/texte : 0\./);
 assert.match(compare(112,1,[...opening,...opening,verseText].join(' ')),/texte : 4\./);
 const fatiha=perfect(referenceFor(1));
 assert.match(compare(1,1,fatiha.join(' ')),/texte : 0\./);
 assert.match(compare(1,1,fatiha.slice(4).join(' ')),/texte : 4\./);
 const later=perfect(referenceFor(112,2)).join(' ');
 assert.match(compare(112,2,opening.join(' ')+' '+later),/texte : 4\./);
});

test('An-Naml 27:30 preserves the internal basmala as four recognized Quran words',()=>{
 const rows=pinnedRows.filter(r=>r.surah===27);
 const before=rows.filter(r=>r.ayah<30).reduce((n,r)=>n+practiceVerse(27,r.ayah,r.text_uthmani).words.length,0);
 const verse30=practiceVerse(27,30,rows.find(r=>r.ayah===30).text_uthmani).words.map(classicReferenceForms);
 assert.equal(verse30.length,8);
 const inner=perfect(verse30);
 assert.deepEqual(inner.slice(-4),opening);
 const ref=referenceFor(27),heard=perfect(ref),context={surah:27,from:1};
 assert.deepEqual(heard.slice(before+4,before+8),opening);
 for(const text of [heard,[...opening,...heard]]){
  const prepared=classicPassageTranscript(text,text.length,context);
  assert.deepEqual(prepared.heard,heard);
  const out=alignClassicTranscript(ref,text,text.length,0,context);
  assert.equal(out.matched,ref.length);assert.equal(out.uncertain,0);
  assert.deepEqual(out.state.slice(before+4,before+8),Array(4).fill('recognized'));
 }
 // A later starting verse must preserve even an exact opening in the input.
 const later=Object.freeze([...opening,...inner]);
 for(const surah of [27,112]){
  const unchanged=classicPassageTranscript(later,later.length,{surah,from:30});
  assert.equal(unchanged.heard,later);assert.equal(unchanged.confirmedCount,later.length);
 }
});

test('classic live paint holds the first verse while the opening is interim, then confirms only real verse words',()=>{
 const html=readFileSync(new URL('../vision.html',import.meta.url),'utf8');
 const start=html.indexOf('function paint(){if(!verses.length)');
 const end=html.indexOf('window.deenTilawaMemorize',start);
 assert.ok(start>=0&&end>start,'classic paint handler found');
 const code=html.slice(start,end);
 const rows=pinnedRows.filter(r=>r.surah===112);
 const items=rows.flatMap(r=>practiceVerse(112,r.ayah,r.text_uthmani).words.map(word=>({
  forms:classicReferenceForms(word),verse:r.ayah,page:r.ayah===1?0:1,
  el:{className:'',getBoundingClientRect:()=>({top:300,bottom:350}),scrollIntoView(){scrolls++}}
 })));
 let scrolls=0;const pageChanges=[],elements=new Map();
 const get=id=>{if(!elements.has(id))elements.set(id,{textContent:'',style:{},setAttribute(key,value){this[key]=value}});return elements.get(id)};
 const ctx={items,verses:rows,active:true,words:classicWords,alignClassicTranscript,loadedPracticeSurah:'112',
  practiceStartVerse:1,selectedVerse:0,transcript:{value:''},confirmedText:'',progress:get('progress'),
  document:{getElementById:get},window:{innerHeight:800},noorCopy:k=>k,mode:()=> 'visible',
  follow:{checked:true},currentPage:0,lastFollowed:-1,showPage(n){pageChanges.push(n);ctx.currentPage=n}};
 runInNewContext(code,ctx);
 const first=items[0].forms[0],prefix=opening.join(' ');
 for(const [text,confirmed,matched,interim] of [
  ['بسم الله','',0,0],['بسم الله','بسم الله',0,0],
  [prefix,'',0,0],[prefix,'بسم الله',0,0],
  [prefix+' '+first,'',0,1],[prefix+' '+first,prefix,0,1],
  [prefix+' '+first,prefix+' '+first,1,0]
 ]){
  ctx.transcript.value=text;ctx.confirmedText=confirmed;
  const raw=Object.freeze(classicWords(text));
  const prepared=classicPassageTranscript(raw,classicWords(confirmed).length,{surah:112,from:1});
  assert.ok(prepared.confirmedCount>=0);
  runInNewContext('paint()',ctx);
  assert.equal(ctx.progress.textContent,matched+' / 15 mots reconnus (depuis le verset 1)');
  assert.equal(get('practice-current-verse').textContent,'verse 1 / 4');
  assert.equal(items.filter(x=>x.el.className.includes('is-recognized')).length,matched);
  assert.equal(items.filter(x=>x.el.className.includes('is-interim')).length,interim);
  assert.equal(items.filter(x=>x.el.className.includes('is-uncertain')).length,0);
  assert.equal(items[0].el.className.includes('is-interim'),interim===1);
  assert.equal(ctx.transcript.value,text);
 }
 assert.deepEqual(pageChanges,[]);assert.equal(scrolls,0);
 const complete=prefix+' '+perfect(items.map(x=>x.forms)).join(' ');
 ctx.transcript.value=ctx.confirmedText=complete;
 runInNewContext('paint()',ctx);
 assert.equal(ctx.progress.textContent,'15 / 15 mots reconnus (depuis le verset 1)');
 assert.equal(get('practice-meter')['aria-valuenow'],'100');
});
