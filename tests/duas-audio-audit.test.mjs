import test from 'node:test';
import assert from 'node:assert/strict';
import {findCandidates,findEditorialCandidates,REVIEWED_AUDIO_CHOICES,preflightEditorial} from '../scripts/audit-dua-audio.mjs';
const a='رَبِّ اغْفِرْ لِي', b='رَبِّ ارْحَمْنِي';
const url='https://audio.opendua.org/hisn/v0.0.3/OD-001.mp3';
const make=(arabic=a,options={})=>({id:'entry-000001',slug:'test-entry',variations:[{steps:[{type:'recitation',items:[{dua:{arabic,...(options.placeholder?{placeholders:[{}]}:{})},...(options.times?{times:options.times}:{})},...(options.multiple?[{dua:{arabic:b}}]:[])],recordings:[{url:options.url??url,reciterId:options.reciter??'reciter-0001',durationSeconds:5}]}]}]});
const catalogue=(entries)=>({dataVersion:'0.0.5',defaultReciterId:'reciter-0001',entries});
const cards=[{ref:'a',arabic:a},{ref:'b',arabic:b}];
test('audio candidates use the app strict normalization and reject partial matches',()=>{
 const r=findCandidates(catalogue([make('رب اغفر لي')]),cards);
 assert.equal(r.candidates.length,1);assert.equal(r.candidates[0].ref,'a');assert.deepEqual(r.unmatched,['b']);
 assert.equal(findCandidates(catalogue([make(a+' '+b)]),cards).candidates.length,0);
 assert.equal(findCandidates(catalogue([make()]),cards,{a:{}}).candidates.length,0);
});
test('audio audit rejects unsafe, multi-item, placeholder and repeated steps',()=>{
 for(const option of [{url:'https://evil.example/OD-001.mp3'},{url:'https://audio.opendua.org/hisn/v0.0.2/OD-001.mp3'},{reciter:'unknown'},{multiple:true},{placeholder:true},{times:3}]){
  assert.equal(findCandidates(catalogue([make(a,option)]),cards).candidates.length,0);
 }
 assert.throws(()=>findCandidates({...catalogue([]),dataVersion:'latest'},cards));
});
test('ambiguous exact audio matches require manual selection',()=>{
 const r=findCandidates(catalogue([make(),make(a,{url:url.replace('001','002')})]),cards);
 assert.equal(r.candidates.length,0);assert.equal(r.ambiguous[0].ref,'a');
});


test('truncated catalogue wording is excluded even when normalization would match',()=>{
 assert.equal(findCandidates(catalogue([make(a+'...')]),cards).candidates.length,0);
 assert.equal(findCandidates(catalogue([make(a+'…')]),cards).candidates.length,0);
});


test('editorial shortlist excludes existing, incomplete or multi-step entries and remains review-only',()=>{
 const full=(arabic=b,options={})=>({...make(arabic,options),type:'invocation',collectionId:'hisn-al-muslim',sourceReference:'12'});
 const good=full();
 const r=findEditorialCandidates(catalogue([full(a),good]),[{ref:'a',arabic:a}]);
 assert.equal(r.length,1);assert.equal(r[0].status,'editorial-review-required');assert.equal(r[0].arabic,b);
 assert.equal(findEditorialCandidates(catalogue([full(b,{multiple:true}),full(b+'...'),full(b,{times:3}),full(b,{placeholder:true})]),[]).length,0);
 assert.equal(findEditorialCandidates(catalogue([{...good,sourceReference:''}]),[]).length,0);
 assert.equal(findEditorialCandidates(catalogue([good,good]),[]).length,1);
 assert.equal(findEditorialCandidates(catalogue([good]),[],{old:{url}}).length,0);
});
test('ambiguous matches expose all source options without auto-selecting',()=>{
 const r=findCandidates(catalogue([make(),make(a,{url:url.replace('001','002')})]),cards);
 assert.equal(r.candidates.length,0);assert.equal(r.ambiguous[0].options.length,2);
});


test('explicit audio choice resolves only an exact option for the named card',()=>{
 const second=url.replace('001','002');const c=catalogue([make(),make(a,{url:second})]);
 const r=findCandidates(c,cards,{}, {a:second});assert.equal(r.candidates.length,1);assert.equal(r.candidates[0].url,second);assert.equal(r.candidates[0].selection,'context-reviewed');
 assert.equal(findCandidates(c,cards,{}, {a:'https://evil.example/x.mp3'}).ambiguous.length,1);
 assert.equal(findCandidates(c,cards,{a:{}},{a:second}).candidates.length,0);
});


test('V125 worry recording choice is restricted to the exact named candidate',()=>{
 const ref='bukhari:6363-worry', chosen='https://audio.opendua.org/hisn/v0.0.3/OD-121.mp3', other='https://audio.opendua.org/hisn/v0.0.3/OD-137.mp3';
 const text="اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ";
 const list=[{ref,arabic:text}];assert.equal(REVIEWED_AUDIO_CHOICES[ref],chosen);
 const r=findCandidates(catalogue([make(text,{url:chosen}),make(text,{url:other})]),list,{},REVIEWED_AUDIO_CHOICES);assert.equal(r.candidates.length,1);assert.equal(r.candidates[0].url,chosen);assert.equal(r.candidates[0].selection,'context-reviewed');
 const rejected=findCandidates(catalogue([make(text+' الله',{url:chosen}),make(text,{url:other}),make(text,{url:url})]),list,{},REVIEWED_AUDIO_CHOICES);assert.equal(rejected.candidates.length,0);assert.equal(rejected.ambiguous.length,1);
});


test('V127 bulk editorial preflight is bounded and cannot approve playback or religious content',async()=>{
 const list=Array.from({length:6},(_,i)=>({entryId:'entry-'+i,url:url+i,arabic:a,status:'editorial-review-required'}));
 const verify=async c=>{if(c.entryId==='entry-1')throw Error('invalid MP3');return {...c,sha256:'proof',status:'candidate-only',listeningReview:'pending'}};
 const result=await preflightEditorial(list,{limit:5,verify});assert.equal(result.processed,5);assert.equal(result.verified.length,4);assert.equal(result.rejected.length,1);assert.equal(result.remaining.length,1);assert.ok(result.verified.every(x=>x.status==='editorial-technical-only'&&x.religiousReview==='pending'&&x.listeningReview==='pending'));assert.ok(list.every(x=>x.status==='editorial-review-required'));
 const none=await preflightEditorial(list,{limit:0,verify});assert.equal(none.processed,0);assert.equal(none.remaining.length,6);
 const expired=await preflightEditorial(list,{limit:6,budgetMs:0,verify,now:()=>1});assert.equal(expired.processed,0);assert.equal(expired.remaining.length,6);
 await assert.rejects(preflightEditorial(list,{limit:81,verify}));
});
