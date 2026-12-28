import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shellStamp} from '../scripts/stamp-web-shell.mjs';
import {RECITATION_BUILD,RecitationAttempt, selectPassage, readHistory, saveResult, teacherReview, progression, HISTORY_KEY} from '../recitation-core.mjs';
const ref=(word,ayah=1)=>({surah:112,ayah,word});
const event=(word,options={})=>({type:'position',state:'locked',expected:ref(word),observed:[{word:ref(word)}],...options});
const make=(mode='memorization')=>new RecitationAttempt({surah:112,counts:[4,2,4,5],mode,now:100,id:'attempt'});
const error=(state='confirmed',timeMs=1)=>({type:'checker',id:'e',errorClass:'wrong_word',state,location:ref(2),timeMs});
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)}};
test('exact direct WordRef match is required, including when expected.word is a number',()=>{
 const a=make();assert.equal(a.position(event(2,{expected:ref(1)})),null);assert.equal(a.summary().recognized,0);
 assert.deepEqual(a.position(event(2)),ref(2));assert.equal(a.summary().recognized,1);
});
test('holds, uncertain, missing, cross-surah and invalid coordinates never reveal or count',()=>{
 for(const e of [event(1,{state:'ambiguous'}),event(1,{hold:'start'}),event(1,{spanHold:true}),event(1,{observed:[]}),event(99),event(1,{expected:{surah:1,ayah:1,word:1}})]) assert.equal(make().position(e),null);
});
test('repeated callbacks and skipped words never inflate progress',()=>{
 const a=make();for(const w of [1,1,4,4])a.position(event(w));assert.equal(a.summary().recognized,2);assert.equal(a.summary().coverage,13);
 assert.equal(a.summary().complete,false);
});
test('checker lifecycle deduplicates, records corrections, discards stale and uncertain accusations',()=>{
 const a=make();a.checker(error());a.checker(error());assert.equal(a.summary().activeErrors,1);
 a.checker(error('resolved',3));a.checker(error('confirmed',2));assert.equal(a.summary().activeErrors,0);assert.equal(a.summary().corrections,1);
 a.checker(error('uncertain',4));assert.equal(a.summary().corrections,0);
 assert.equal(a.checker({...error(),id:'outside',location:ref(5)}),false);
});
test('silence is unassessed; hints do not count as recited; partial passage cannot receive 100',()=>{
 const a=make('exam');assert.equal(a.summary().score,null);a.hint(ref(1));assert.equal(a.summary().recognized,0);
 a.position(event(1));assert.equal(a.summary().score,0);a.position(event(4));assert.equal(a.summary().score,7);
});
test('finishing is idempotent and late callbacks cannot mutate the saved result',()=>{
 const a=make();a.position(event(1));const r=a.finish('stopped',200);a.position(event(2));a.checker(error());assert.equal(a.finish('other',300),r);assert.equal(r.recognized,1);
});
test('range validation, continuation cue and random starts are bounded',()=>{
 const base={surah:112,counts:[4,2,4,5],from:1,to:4,mode:'exam'};
 assert.deepEqual(selectPassage({...base,prompt:'continue'}),{surah:112,from:2,to:4,mode:'exam',cueAyah:1});
 assert.equal(selectPassage({...base,prompt:'random',random:()=>1}).from,4);
 for(const from of [0,5,1.5,NaN])assert.throws(()=>selectPassage({...base,from}));
 assert.throws(()=>selectPassage({...base,from:4,prompt:'continue'}));
});
test('history persists once per attempt, rejects corrupt data and reports unavailable storage',()=>{
 const s=storage(),a=make();a.position(event(1));const r=a.finish('stopped',200);assert.equal(saveResult(s,r),true);saveResult(s,r);assert.equal(readHistory(s).length,1);
 assert.equal(saveResult({getItem(){throw Error()},setItem(){throw Error()}},r),false);
 s.setItem(HISTORY_KEY,'{bad');assert.deepEqual(readHistory(s),[]);
 s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[{id:'fake'}]}));assert.deepEqual(readHistory(s),[]);
});
test('teacher assessment is separate from automatic score and cannot validate silence',()=>{
 const a=make('teacher');assert.throws(()=>teacherReview(a.finish('stopped',200),'validated',''));
 const b=make('teacher');b.position(event(1));const r=teacherReview(b.finish('stopped',200),'review','Repeat verse 1',250);
 assert.equal(r.teacher.note,'Repeat verse 1');assert.equal(r.score,7);assert.throws(()=>teacherReview(make().finish('stopped',200),'validated',''));
});
test('statistics distinguish unassessed attempts and group repeated word errors',()=>{
 const a=make();a.position(event(1));a.checker(error());const r=a.finish('stopped',200);
 // An unassessed attempt is a distinct session, not a replacement of r.
 const silent=new RecitationAttempt({surah:112,counts:[4,2,4,5],mode:'memorization',now:100,id:'silent-attempt'}).finish('stopped',200);
 assert.equal(silent.score,null);
 const p=progression([r,{...r,id:'second'},silent],200);
 assert.equal(p.sessions,3);assert.equal(p.average,7);assert.equal(p.review[0].count,2);assert.equal(p.todayWords,2);
 const duplicated=progression([r,{...r,id:'second'},silent,r,silent],200);
 assert.deepEqual(duplicated.review,p.review);assert.equal(duplicated.sessions,3);assert.equal(duplicated.todayWords,2);assert.equal(duplicated.average,7);
});

test('translations contain each key and the same placeholders in all five languages',async()=>{
 const {TEXT,LANGUAGES,t}=await import('../recitation-i18n.mjs');
 for(const [key,row]of Object.entries(TEXT)){
  assert.equal(row.length,5,key);const parameters=value=>[...value.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();
  for(let i=0;i<5;i++){assert.ok(row[i].trim(),key+' '+LANGUAGES[i]);assert.deepEqual(parameters(row[i]),parameters(row[0]),key);assert.ok(t(key,{},LANGUAGES[i]));}
 }
});

test('continuation cue remains in the history and is excluded from scoring for both exam modes',()=>{
 for(const mode of ['exam','teacher']){
  const counts=[4,2,4,5],passage=selectPassage({surah:112,counts,from:1,to:2,mode,prompt:'continue'});
  const attempt=new RecitationAttempt({...passage,counts,now:100,id:mode});
  assert.equal(attempt.total,2);
  assert.equal(attempt.position(event(1)),null);
  const verse2=word=>({type:'position',state:'locked',expected:ref(word,2),observed:[{word:ref(word,2)}]});
  attempt.position(verse2(1));attempt.position(verse2(2));
  const result=attempt.finish('stopped',200),s=storage();
  assert.equal(result.score,100);assert.equal(result.cueAyah,1);assert.equal(result.from,2);
  assert.equal(saveResult(s,result),true);assert.equal(readHistory(s)[0].cueAyah,1);
 }
});


import {createRemoteAssignment,exportRemoteAssignment,importRemoteAssignment,exportRemoteResult,importRemoteResult,startRemoteAttempt} from '../recitation-core.mjs';
const exchangeCounts=[4,2,4,5];
const fakeCrypto={getRandomValues:b=>b.fill(42)};
const assignment=(prompt='continue')=>createRemoteAssignment({surah:112,counts:exchangeCounts,from:1,to:3,prompt},fakeCrypto);
function remoteAttempt(a) {
 const passage=selectPassage({...a,counts:exchangeCounts,mode:'teacher',random:()=>0});
 const attempt=startRemoteAttempt(a,exchangeCounts,{random:()=>0,now:100,id:'private-attempt'});
 const word=ref(1,passage.from);
 attempt.position({type:'position',state:'locked',expected:word,observed:[{word}]});
 return attempt.finish('stopped',200);
}
test('portable assignment validates against loaded surah and excludes identity',()=>{
 const a=assignment(),raw=exportRemoteAssignment({...a,email:'private@example.test'});
 assert.equal(a.assignmentId,'2a'.repeat(16));
 assert.deepEqual(importRemoteAssignment(raw,exchangeCounts),a);
 assert.doesNotMatch(raw,/email|private/);
 assert.throws(()=>importRemoteAssignment(raw,[4]));
 assert.throws(()=>importRemoteAssignment(' '.repeat(32769),exchangeCounts));
 assert.throws(()=>createRemoteAssignment({surah:112,counts:exchangeCounts,from:2,to:2,prompt:'continue'},fakeCrypto));
 assert.throws(()=>createRemoteAssignment({surah:112,counts:exchangeCounts,from:1,to:3,prompt:'bad'},fakeCrypto));
});
test('remote results match all three prompts and omit private fields',()=>{
 for(const prompt of ['start','continue','random']){
  const a=assignment(prompt),r={...remoteAttempt(a),teacher:{note:'private note'},email:'private email',audio:'private audio'};
  const raw=exportRemoteResult(a,r),packet=importRemoteResult(raw,a,exchangeCounts);
  assert.equal(packet.score,r.score);assert.equal(packet.cueAyah,r.cueAyah);
  assert.doesNotMatch(raw,/private|startedAt|endedAt|teacher|audio|email/);
  assert.deepEqual(importRemoteResult(JSON.stringify({...packet,teacher:{note:'external note'}}),a,exchangeCounts),packet);
 }
});
test('remote result import rejects mismatched assignments, tampered counts and invalid coordinates',()=>{
 const a=assignment(),packet=JSON.parse(exportRemoteResult(a,remoteAttempt(a)));
 for(const patch of [{assignmentId:'aa'.repeat(16)},{surah:113},{from:1},{cueAyah:null},{total:99},{score:100},{hints:-1},{errors:[{ayah:2,word:99,errorClass:'wrong_word'}]}])
  assert.throws(()=>importRemoteResult(JSON.stringify({...packet,...patch}),a,exchangeCounts));
 assert.throws(()=>exportRemoteResult(a,{...remoteAttempt(a),mode:'exam'}));
 assert.throws(()=>exportRemoteResult(a,{...remoteAttempt(a),score:null}));
});


test('only an attempt bound at start to the exact remote assignment can be exported',()=>{
 const a=assignment(),r=remoteAttempt(a);
 const other={...a,assignmentId:'bb'.repeat(16)};
 const sameRangeButUnbound={...r};delete sameRangeButUnbound.remoteAssignment;
 assert.throws(()=>exportRemoteResult(a,sameRangeButUnbound));
 assert.throws(()=>exportRemoteResult(other,r));
 assert.throws(()=>exportRemoteResult({...a,prompt:'random'},r));
 assert.throws(()=>new RecitationAttempt({surah:112,counts:exchangeCounts,from:1,to:3,mode:'teacher',assignment:a}));
 const saved=storage();assert.equal(saveResult(saved,r),true);
 assert.deepEqual(readHistory(saved)[0].remoteAssignment,a);
 assert.equal(exportRemoteResult(a,readHistory(saved)[0]),exportRemoteResult(a,r));
 assert.equal(saveResult(saved,{...r,remoteAssignment:{...a,from:2}}),false);
});
test('remote attempt snapshots its consigne and draws random passage once',()=>{
 const a=assignment('random');let draws=0;
 const attempt=startRemoteAttempt(a,exchangeCounts,{random:()=>{draws++;return 0.9},now:100,id:'random-attempt'});
 assert.equal(draws,1);assert.equal(attempt.from,3);
 a.from=2;
 assert.equal(attempt.remoteAssignment.from,1);
 assert.equal(attempt.finish('stopped',200).remoteAssignment.from,1);
});

test('protected assignment survives storage and cannot be relabeled as unprotected on export',()=>{
 const a={...assignment(),encrypted:true},r=remoteAttempt(a),s=storage();
 assert.deepEqual(importRemoteAssignment(exportRemoteAssignment(a),exchangeCounts),a);
 assert.equal(saveResult(s,r),true);
 assert.equal(readHistory(s)[0].remoteAssignment.encrypted,true);
 assert.throws(()=>exportRemoteResult({...a,encrypted:false},readHistory(s)[0]));
 assert.throws(()=>importRemoteAssignment(JSON.stringify({...a,encrypted:'true'}),exchangeCounts));
});

import {REMOTE_DRAFT_KEY,saveRemoteDraft,readRemoteDraft,clearRemoteDraft} from '../recitation-core.mjs';
test('explicit local exam draft retains only assignment metadata and supports deletion',()=>{
 const m=new Map(),s={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 assert.equal(readRemoteDraft(s),null);
 const a={...assignment(),encrypted:true};
 saveRemoteDraft(s,{...a,secret:'never-save-me',teacher:'private',result:{score:100}});
 assert.deepEqual(readRemoteDraft(s),a);
 assert.doesNotMatch(m.get(REMOTE_DRAFT_KEY),/never-save-me|private|score/);
 clearRemoteDraft(s);assert.equal(readRemoteDraft(s),null);
 m.set(REMOTE_DRAFT_KEY,'broken');assert.throws(()=>readRemoteDraft(s));
 clearRemoteDraft(s);assert.equal(readRemoteDraft(s),null);
});

test('a long passage missing one word or carrying a confirmed error cannot round up to 100',()=>{
 const attempt=new RecitationAttempt({surah:112,counts:[250]});
 for(let word=1;word<250;word++)attempt.position(event(word));
 assert.equal(attempt.summary().coverage,99);
 assert.equal(attempt.summary().score,99);
 attempt.position(event(250));
 attempt.checker(error());
 assert.equal(attempt.summary().coverage,100);
 assert.equal(attempt.summary().score,99);
 attempt.checker(error('resolved',2));
 assert.equal(attempt.finish().score,100);
});

test('resolved errors ignore same-time replays and a genuinely reopened error is not counted as corrected',()=>{
 for(const errorClass of ['wrong_word','omitted_word','skipped_passage','added_word']){
  const a=make('memorization');
  a.position(event(2));const issue=(state,timeMs)=>({...error(state,timeMs),errorClass});
  assert.equal(a.checker(issue('confirmed',10)),true);
  assert.equal(a.summary().activeErrors,1);assert.equal(a.summary().score,0);
  assert.equal(a.checker(issue('resolved',20)),true);
  assert.equal(a.summary().corrections,1);assert.equal(a.summary().score,7);
  assert.equal(a.checker(issue('confirmed',20)),false);
  assert.equal(a.checker(issue('confirmed',19)),false);
  assert.equal(a.summary().activeErrors,0);assert.equal(a.summary().corrections,1);
  assert.equal(a.checker(issue('confirmed',21)),true);
  assert.equal(a.summary().activeErrors,1);assert.equal(a.summary().corrections,0);
  assert.equal(a.summary().score,0);
  a.checker(issue('uncertain',22));assert.equal(a.summary().corrections,0);
  a.checker(issue('resolved',23));assert.equal(a.summary().corrections,1);
 }
});
test('untimestamped checker events preserve arrival order and no correction invents recognized words',()=>{
 const a=make();
 const eventFor=state=>({type:'checker',id:'omission',errorClass:'omitted_word',state,location:ref(2)});
 a.checker(eventFor('confirmed'));a.checker(eventFor('resolved'));
 assert.equal(a.summary().recognized,0);assert.equal(a.summary().score,null);
 assert.equal(a.checker(eventFor('confirmed')),true);
 assert.equal(a.summary().corrections,0);assert.equal(a.summary().activeErrors,1);
});

test('history rejects scores above recognized coverage and impossible hint counts',()=>{
 const a=make();a.position(event(1));const r=a.finish('stopped',200),s=storage();
 assert.equal(saveResult(s,r),true);
 for(const patch of [{score:100},{score:8},{score:0.5},{hints:r.total+1},{id:''}]){
  assert.equal(saveResult(s,{...r,...patch}),false);
  assert.throws(()=>teacherReview({...r,mode:'teacher',...patch},'validated',''));
 }
 assert.deepEqual(readHistory(s),[r]);
 const impossible={...r,id:'bad',score:100};
 s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[r,impossible]}));
 assert.deepEqual(readHistory(s),[r]);
});
test('review counts distinct sessions rather than repeated checker IDs and keeps latest time',()=>{
 const a=make();a.position(event(1));a.checker(error());a.checker({...error(),id:'repeat'});
 a.checker({...error(),id:'omit',errorClass:'omitted_word'});
 const older=a.finish('stopped',200);
 const newer={...older,id:'second',startedAt:300,endedAt:400,durationMs:100};
 const p=progression([newer,older,{...older}],400);
 assert.equal(p.sessions,2);assert.equal(p.todayWords,2);
 assert.equal(p.review.length,2);
 for(const row of p.review){assert.equal(row.count,2);assert.equal(row.lastAt,400);}
 assert.equal(older.activeErrors,3);
});

test('review plan groups confirmed points by verse and ranks recurrence ahead of point count',async()=>{
 const {reviewPlan}=await import('../recitation-core.mjs');
 const a=make();a.checker(error());a.checker({...error(),id:'dup'});a.checker({...error(),id:'second-verse',location:ref(1,2)});
 a.checker({...error(),id:'another-second',location:ref(2,2)});a.checker({...error(),id:'fixed',location:ref(1,3)});a.checker({...error('resolved',2),id:'fixed',location:ref(1,3)});
 const r=a.finish('stopped',200);
 const b=make();b.checker(error());const other={...b.finish('stopped',400),id:'distinct'};
 const rows=reviewPlan([r,other,r]);
 assert.deepEqual(rows,[{surah:112,ayah:1,points:1,recurrence:2,lastAt:400},{surah:112,ayah:2,points:2,recurrence:1,lastAt:200}]);
 assert.deepEqual(reviewPlan([r,other],{limit:1}),rows.slice(0,1));
 assert.deepEqual(reviewPlan([]),[]);
});

test('review priority is deferred only by a later clean single-verse memorization and returns on a new error',async()=>{
 const {reviewPlan}=await import('../recitation-core.mjs');
 const a=make();a.checker({...error(),id:'verse-two',location:ref(1,2)});
 const prior=a.finish('stopped',200);
 const practice=new RecitationAttempt({surah:112,counts:[4,2,4,5],from:2,to:2,mode:'memorization',now:300,id:'clean'});
 for(const word of [1,2]){const location=ref(word,2);practice.position({type:'position',state:'locked',expected:location,observed:[{word:location}]});}
 const clean=practice.finish('stopped',400);
 assert.equal(clean.score,100);
 assert.equal(reviewPlan([prior]).length,1);
 assert.deepEqual(reviewPlan([clean,prior]),[]);
 assert.equal(progression([prior,clean]).review.length,1);
 for(const patch of [{reason:'interrupted'},{mode:'reading'},{mode:'exam'},{hints:1,score:50},{recognized:1,score:50,complete:false},{from:1},{startedAt:200},{errors:[{id:'uncertain',errorClass:'wrong_word',state:'uncertain',location:ref(1,2)}]}]){
  assert.equal(reviewPlan([prior,{...clean,...patch}]).length,1,JSON.stringify(patch));
 }
 const recurrence={...prior,id:'new-error',startedAt:500,endedAt:600};
 assert.equal(reviewPlan([clean,recurrence,prior])[0].recurrence,2);
 assert.equal(reviewPlan([prior,clean,{...clean,reason:'interrupted'}]).length,1);
});

test('surprise review exam chooses only valid distinct priorities in the loaded surah',async()=>{
 const {chooseReviewExam}=await import('../recitation-core.mjs');
 const rows=[{surah:112,ayah:2},{surah:1,ayah:1},{surah:112,ayah:2},{surah:112,ayah:4},{surah:112,ayah:5},{surah:112,ayah:0}];
 const options={surah:112,counts:[4,2,4,5]};
 assert.deepEqual(chooseReviewExam(rows,{...options,random:()=>0}),{surah:112,ayah:2});
 assert.deepEqual(chooseReviewExam(rows,{...options,random:()=>0.5}),{surah:112,ayah:4});
 assert.deepEqual(chooseReviewExam(rows,{...options,random:()=>1}),{surah:112,ayah:4});
 for(const patch of [{surah:113},{counts:[4,0]},{counts:[]},{random:()=>NaN},{random:()=>-1}])
  assert.equal(chooseReviewExam(rows,{...options,...patch}),null);
});

test('self-test statistics separate assisted modes and interrupted attempts and sort the latest result by time',async()=>{
 const {examProgress}=await import('../recitation-core.mjs');
 const a=new RecitationAttempt({surah:112,counts:[4],mode:'exam',now:100,id:'exam-a'});
 for(const word of [1,2,3,4])a.position(event(word));
 const full=a.finish('stopped',200);
 const b=new RecitationAttempt({surah:112,counts:[4],mode:'exam',now:300,id:'exam-b'});
 b.position(event(1));b.position(event(2));const partial=b.finish('stopped',400);
 const rows=[partial,full,{...full,id:'practice',mode:'memorization'},{...full,id:'teacher',mode:'teacher'},{...partial,id:'interrupted',reason:'interrupted'},{...partial,id:'silent',score:null,recognized:0},full];
 assert.deepEqual(examProgress(rows),{attempts:4,assessed:2,unassessed:2,clean:1,average:75,latest:50});
 assert.deepEqual(examProgress(rows,{surah:1}),{attempts:0,assessed:0,unassessed:0,clean:0,average:null,latest:null});
 assert.equal(examProgress([{...full,errors:[{id:'fixed',errorClass:'wrong_word',state:'resolved',location:ref(1)}]}]).clean,0);
});

test('daily memorization counts distinct clean verses on the local completion day',async()=>{
 const {dailyVerseProgress,readDailyVerseGoal,saveDailyVerseGoal}=await import('../recitation-core.mjs');
 const now=new Date(2026,11,16,12).getTime(),start=now-60000;
 const a=new RecitationAttempt({surah:112,counts:[4],from:1,to:1,mode:'memorization',now:start,id:'daily-a'});
 for(const word of [1,2,3,4])a.position(event(word));
 const clean=a.finish('stopped',now-1000);
 const rows=[clean,{...clean,id:'repeat'},{...clean,id:'other',surah:1},{...clean,id:'exam',mode:'exam'},{...clean,id:'interrupted',reason:'interrupted'},{...clean,id:'partial',recognized:3,score:75,complete:false},{...clean,id:'hint',hints:1,score:75},{...clean,id:'old',startedAt:start-86400000,endedAt:now-86400000},{...clean,id:'future',endedAt:now+1},{...clean,id:'multi',to:2},{...clean,id:'uncertain',errors:[{id:'u',errorClass:'wrong_word',state:'uncertain',location:ref(1)}]}];
 assert.deepEqual(dailyVerseProgress(rows,{target:3,now}),{target:3,done:2,remaining:1,percent:66,reached:false});
 assert.deepEqual(dailyVerseProgress(rows,{target:1,now}),{target:1,done:2,remaining:0,percent:100,reached:true});
 assert.equal(dailyVerseProgress(rows,{now:now+86400000}).done,0);
 const s=storage();assert.equal(readDailyVerseGoal(s),3);
 assert.equal(saveDailyVerseGoal(s,5),true);assert.equal(readDailyVerseGoal(s),5);
 assert.equal(saveDailyVerseGoal(s,11),false);assert.equal(readDailyVerseGoal(s),5);
 assert.equal(saveDailyVerseGoal({setItem(){throw Error('quota')}},4),false);
});

test('weekly memorization uses seven local calendar dates and distinct verses per day',async()=>{
 const {weeklyVerseProgress,dailyVerseProgress}=await import('../recitation-core.mjs');
 const now=new Date(2026,0,3,12).getTime();
 const makeClean=(id,offset,ayah=1)=>{
  const finish=new Date(now);finish.setDate(finish.getDate()+offset);finish.setHours(9,0,0,0);
  const end=finish.getTime();
  const a=new RecitationAttempt({surah:112,counts:[4,2],from:ayah,to:ayah,mode:'memorization',now:end-1000,id});
  for(let word=1;word<=(ayah===1?4:2);word++){const location=ref(word,ayah);a.position({type:'position',state:'locked',expected:location,observed:[{word:location}]});}
  return a.finish('stopped',end);
 };
 const a=makeClean('a',-6),b=makeClean('b',0),c=makeClean('c',0,2);
 const rows=[a,b,c,a,{...b,id:'repeat'},makeClean('old',-7),makeClean('future',1),{...c,id:'interrupted',reason:'interrupted'},makeClean('middle',-2)];
 const week=weeklyVerseProgress(rows,{target:2,now});
 assert.deepEqual(week.days.map(d=>d.day),['2025-12-28','2025-12-29','2025-12-30','2025-12-31','2026-01-01','2026-01-02','2026-01-03']);
 assert.deepEqual(week.days.map(d=>d.done),[1,0,0,0,1,0,2]);
 assert.equal(week.total,4);assert.equal(week.activeDays,3);assert.equal(week.reachedDays,1);
 assert.equal(week.days.at(-1).today,true);
 assert.equal(week.days.at(-1).done,dailyVerseProgress(rows,{target:2,now}).done);
 assert.equal(weeklyVerseProgress(rows,{target:1,now}).reachedDays,3);
 assert.equal(weeklyVerseProgress([],{now}).days.length,7);
});

test('review scope filters before ranking limit so loaded surah priorities are not excluded by other chapters',async()=>{
 const {reviewPlan,chooseReviewExam}=await import('../recitation-core.mjs');
 const a=make();a.checker(error());const base=a.finish('stopped',200);
 const other=Array.from({length:11},(_,i)=>({...base,id:'other-'+i,surah:i+1,startedAt:300+i,endedAt:400+i,errors:base.errors.map(e=>({...e,location:{...e.location,surah:i+1}}))}));
 const sessions=[base,...other];assert.equal(reviewPlan(sessions).some(r=>r.surah===112),false);
 const scoped=reviewPlan(sessions,{surah:112});assert.equal(scoped.length,1);assert.equal(scoped[0].surah,112);
 assert.deepEqual(chooseReviewExam(scoped,{surah:112,counts:[4,2,4,5],random:()=>0}),{surah:112,ayah:scoped[0].ayah});
 assert.deepEqual(reviewPlan(sessions,{surah:114}),[]);assert.deepEqual(reviewPlan(sessions,{surah:0}),[]);
});

test('daily next verse skips only qualifying practice today in the loaded surah',async()=>{
 const {nextDailyVerse}=await import('../recitation-core.mjs');
 const now=new Date(2026,11,16,12).getTime();
 const a=new RecitationAttempt({surah:112,counts:[4,2],from:1,to:1,mode:'memorization',now:now-2000,id:'daily-next'});
 for(const word of [1,2,3,4])a.position(event(word));const first=a.finish('stopped',now-1000);
 const opts={surah:112,counts:[4,2],now};
 assert.deepEqual(nextDailyVerse([],opts),{surah:112,ayah:1});
 assert.deepEqual(nextDailyVerse([first],opts),{surah:112,ayah:2});
 for(const patch of [{reason:'interrupted'},{mode:'exam'},{hints:1,score:75},{startedAt:now-86402000,endedAt:now-86401000},{endedAt:now+1},{surah:1}])assert.deepEqual(nextDailyVerse([{...first,...patch}],opts),{surah:112,ayah:1});
 assert.equal(nextDailyVerse([first],{...opts,counts:[4]}),null);
 assert.equal(nextDailyVerse([first],{...opts,counts:[4,0]}),null);
});

test('daily chapter progress reports only distinct qualifying verses within loaded bounds',async()=>{
 const {dailySurahProgress}=await import('../recitation-core.mjs');
 const now=new Date(2026,11,16,12).getTime(),a=new RecitationAttempt({surah:112,counts:[4,2],from:1,to:1,mode:'memorization',now:now-2000,id:'chapter-progress'});
 for(const word of [1,2,3,4])a.position(event(word));const first=a.finish('stopped',now-1000);
 const opts={surah:112,counts:[4,2],now};
 assert.deepEqual(dailySurahProgress([first,{...first,id:'repeat'},{...first,id:'other',surah:1}],opts),{surah:112,total:2,done:1,remaining:1,verses:[{ayah:1,done:true},{ayah:2,done:false}]});
 assert.equal(dailySurahProgress([first],{...opts,counts:[4,0]}),null);
 assert.equal(dailySurahProgress([first],{...opts,now:now+86400000}).done,0);
});

test('out-of-order position events cannot reveal or inflate a previous word',()=>{
 const a=make();
 assert.deepEqual(a.position(event(3,{timeMs:300})),ref(3));
 assert.equal(a.position(event(2,{timeMs:200})),null);
 assert.deepEqual(a.lastPosition,ref(3));
 assert.equal(a.summary().recognized,1);
});
test('a later loss, ambiguity, acquisition or hold invalidates earlier locked events',()=>{
 for(const patch of [{state:'lost'},{state:'ambiguous'},{state:'acquiring'},{hold:'start'},{spanHold:true}]){
  const a=make();
  a.position(event(1,{timeMs:100}));
  assert.equal(a.position(event(2,{timeMs:300,...patch})),null);
  assert.equal(a.position(event(2,{timeMs:200})),null);
  assert.equal(a.summary().recognized,1);
  assert.deepEqual(a.position(event(2,{timeMs:400})),ref(2));
 }
});
test('valid later repetition and equal-frame words are not mistaken for stale callbacks',()=>{
 const a=make();
 for(const [word,timeMs] of [[2,100],[3,100],[1,200],[2,300]])assert.deepEqual(a.position(event(word,{timeMs})),ref(word));
 assert.equal(a.summary().recognized,3);
 assert.deepEqual(a.lastPosition,ref(2));
});
test('invalid timestamps and unknown position states do not advance the ordering watermark',()=>{
 const a=make();
 for(const timeMs of [-1,NaN,Infinity,'100',null])assert.equal(a.position(event(1,{timeMs})),null);
 assert.equal(a.position(event(1,{timeMs:10000,state:'unknown'})),null);
 assert.deepEqual(a.position(event(2,{timeMs:0})),ref(2));
 assert.deepEqual(a.position(event(3)),ref(3));
 assert.deepEqual(a.position(event(4,{timeMs:1})),ref(4));
});
test('position and checker timestamps are independent during delayed error correction',()=>{
 const a=make();
 a.position(event(1,{timeMs:500}));
 assert.equal(a.checker(error('confirmed',100)),true);
 assert.equal(a.checker(error('resolved',200)),true);
 assert.equal(a.summary().corrections,1);
 assert.deepEqual(a.position(event(2,{timeMs:600})),ref(2));
});

test('an inserted word alone does not establish coverage of its reference anchor',()=>{
 for(const mode of ['memorization','exam','teacher']){
  const a=new RecitationAttempt({surah:112,counts:[2],mode});
  a.position(event(1));
  assert.equal(a.checker({...error(),errorClass:'added_word'}),true);
  assert.equal(a.summary().activeErrors,1);
  assert.equal(a.summary().recognized,1);
  assert.equal(a.summary().complete,false);
  assert.equal(a.summary().score,50);
  a.position(event(2));
  assert.equal(a.summary().complete,true);
  assert.equal(a.summary().score,50);
  a.checker({...error('resolved',2),errorClass:'added_word'});
  assert.equal(a.summary().score,100);
 }
});
test('omission and wrong-word events retain the existing attempted-passage accounting',()=>{
 for(const errorClass of ['wrong_word','omitted_word','skipped_passage']){
  const a=new RecitationAttempt({surah:112,counts:[2],mode:'exam'});
  a.position(event(1));
  a.checker({...error(),errorClass});
  assert.equal(a.summary().complete,true);
  assert.equal(a.summary().recognized,1);
  assert.equal(a.summary().score,50);
 }
});
test('an invalid checker timestamp cannot create or withdraw an accusation',()=>{
 for(const timeMs of [-1,NaN,Infinity,'10',null]){
  const a=make();
  assert.equal(a.checker(error('confirmed',timeMs)),false);
  assert.equal(a.summary().activeErrors,0);
  assert.equal(a.checker(error('confirmed',10)),true);
  assert.equal(a.checker(error('resolved',timeMs)),false);
  assert.equal(a.checker(error('uncertain',timeMs)),false);
  assert.equal(a.summary().activeErrors,1);
  assert.equal(a.checker(error('resolved',20)),true);
  assert.equal(a.summary().corrections,1);
 }
});
test('zero and missing checker timestamps preserve documented compatibility',()=>{
 const a=make(),e=error('confirmed',0);
 assert.equal(a.checker(e),true);
 const {timeMs,...legacy}=e;
 assert.equal(a.checker({...legacy,state:'resolved'}),true);
 assert.equal(a.summary().corrections,1);
 assert.equal(a.checker(error('confirmed',1)),true);
 assert.equal(a.summary().activeErrors,1);
});

test('unseen withdrawn flags never become stale accusations or history entries',()=>{
 for(const state of ['uncertain','resolved']){
  const a=make();
  assert.equal(a.checker(error(state,30)),false);
  assert.deepEqual(a.summary().errors,[]);
  assert.equal(a.summary().score,null);
  for(const timeMs of [10,30])assert.equal(a.checker(error('confirmed',timeMs)),false);
  assert.equal(a.summary().corrections,0);
  assert.equal(a.checker(error('confirmed',31)),true);
  assert.equal(a.summary().activeErrors,1);
 }
});
test('a same-frame confirmation cannot resurrect an uncertain flag',()=>{
 const a=make();
 a.checker(error('confirmed',10));
 assert.equal(a.checker(error('uncertain',20)),true);
 assert.equal(a.checker(error('confirmed',20)),false);
 assert.equal(a.checker(error('confirmed',19)),false);
 assert.equal(a.summary().activeErrors,0);
 assert.equal(a.summary().corrections,0);
 assert.equal(a.checker(error('confirmed',21)),true);
});
test('withdrawal watermarks remain private to an attempt and bounded',()=>{
 const a=make();
 for(let i=0;i<2005;i++)a.checker({...error('uncertain',100),id:'unseen-'+i});
 assert.equal(a.unseenWithdrawals.size,2000);
 assert.equal(a.summary().errors.length,0);
 assert.equal(a.checker({...error('confirmed',90),id:'unseen-2004'}),false);
 assert.equal(make().checker({...error('confirmed',90),id:'unseen-2004'}),true);
 assert.equal(a.finish('stopped',200).errors.length,0);
});
test('legacy withdrawal without a timestamp does not invent an ordering constraint',()=>{
 const a=make(),{timeMs,...legacy}=error('uncertain');
 assert.equal(a.checker(legacy),false);
 assert.equal(a.checker({...legacy,state:'confirmed'}),true);
 assert.equal(a.summary().activeErrors,1);
});

test('similar openings find divergent continuations without modifying source words',async()=>{
 const {similarVerseOpenings}=await import('../recitation-core.mjs');
 const verses=[['وَمِنْ','شَرِّ','غَاسِقٍ'],['وَمِنْ','شَرِّ','النَّفَّاثَاتِ'],['وَمِنْ','شَرِّ','حَاسِدٍ'],['وَمِنْ','شَرِّ','غَاسِقٍ']];
 const before=JSON.stringify(verses);
 assert.deepEqual(similarVerseOpenings(verses),[{first:1,second:2,common:2},{first:1,second:3,common:2},{first:2,second:3,common:2},{first:2,second:4,common:2},{first:3,second:4,common:2}]);
 assert.equal(JSON.stringify(verses),before);
 assert.equal(similarVerseOpenings(verses,{limit:1}).length,1);
});
test('similar openings ignore identical verses, contained prefixes and malformed inputs',async()=>{
 const {similarVerseOpenings}=await import('../recitation-core.mjs');
 const a=['من','شر','حاسد'];
 assert.deepEqual(similarVerseOpenings([a,a,[...a,'إذا']]),[]);
 assert.deepEqual(similarVerseOpenings([a,[null]]),[]);
 assert.deepEqual(similarVerseOpenings(Array(287).fill(a)),[]);
 assert.deepEqual(similarVerseOpenings([a],{limit:0}),[]);
});

test('similar verse priorities rank before the display limit and never fabricate pairs',async()=>{
 const {similarVerseOpenings}=await import('../recitation-core.mjs');
 const verses=[['من','شر','حاسد'],['من','شر','غاسق'],['من','شر','النفاثات'],['قل','هو','الله']];
 assert.deepEqual(similarVerseOpenings(verses,{limit:1}),[{first:1,second:2,common:2}]);
 assert.deepEqual(similarVerseOpenings(verses,{limit:1,priorities:[{ayah:3,recurrence:2}]}),[{first:1,second:3,common:2}]);
 assert.deepEqual(similarVerseOpenings(verses,{limit:1,priorities:[{ayah:4,recurrence:10},{ayah:3,recurrence:-1},{ayah:2,recurrence:Infinity}]}),[{first:1,second:2,common:2}]);
});

test('coach counts distinct assessed sessions by error class and ignores withdrawn flags',async()=>{
 const {recitationCoach}=await import('../recitation-core.mjs');
 const a=make();a.position(event(1));a.checker({...error(),errorClass:'omitted_word'});
 a.checker({...error(),id:'duplicate',errorClass:'omitted_word'});
 a.checker({...error(),id:'uncertain',errorClass:'added_word'});
 a.checker({...error('uncertain',2),id:'uncertain',errorClass:'added_word'});
 const r=a.finish('stopped',200);
 const second={...r,id:'second',startedAt:300,endedAt:400};
 const cfg={surah:112,counts:[4,2,4,5]};
 assert.deepEqual(recitationCoach([r,r,second],cfg),{surah:112,ayah:1,errorClass:'omitted_word',sessions:2});
 assert.equal(recitationCoach([{...r,reason:'interrupted'},{...r,mode:'reading'}],cfg),null);
 assert.equal(recitationCoach([r],{...cfg,counts:[3,2,4,5]}),null);
 assert.equal(recitationCoach([r],{...cfg,surah:113}),null);
});
test('coach defers a priority after later clean targeted memorization',async()=>{
 const {recitationCoach}=await import('../recitation-core.mjs');
 const a=make();a.position(event(1));a.checker(error());const r=a.finish('stopped',200);
 const clean=new RecitationAttempt({surah:112,counts:[4,2,4,5],from:1,to:1,mode:'memorization',now:300,id:'clean'});
 for(const w of [1,2,3,4])clean.position(event(w));
 const cfg={surah:112,counts:[4,2,4,5]};
 assert.equal(recitationCoach([r,clean.finish('stopped',400)],cfg),null);
});

test('spaced review advances only on due calendar days and caps at 30 days',async()=>{
 const {spacedVerseReview}=await import('../recitation-core.mjs');
 const date=d=>new Date(2026,0,d,12).getTime();
 const clean=(d,id)=>{const a=new RecitationAttempt({surah:112,counts:[4,2,4,5],from:1,to:1,mode:'memorization',now:date(d)-1000,id});for(const w of [1,2,3,4])a.position(event(w));return a.finish('stopped',date(d));};
 const cfg={surah:112,counts:[4,2,4,5]};
 const rows=[clean(1,'a'),clean(1,'b'),clean(2,'c'),clean(3,'early')];
 assert.deepEqual(spacedVerseReview(rows,{...cfg,now:date(3)}),[{surah:112,ayah:1,level:2,dueDay:'2026-01-05',due:false}]);
 assert.equal(spacedVerseReview(rows,{...cfg,now:date(5)})[0].due,true);
 const advanced=[...rows,clean(5,'d'),clean(12,'e'),clean(26,'f'),clean(56,'g')];
 assert.deepEqual(spacedVerseReview(advanced,{...cfg,now:date(56)})[0],{surah:112,ayah:1,level:5,dueDay:'2026-03-27',due:false});
});
test('low-coverage and isolated flags preserve the existing spaced review; well-observed repeated flags reset it',async()=>{
 const {spacedVerseReview}=await import('../recitation-core.mjs');
 const date=d=>new Date(2026,0,d,12).getTime();
 const create=(d,id)=>new RecitationAttempt({surah:112,counts:[4,2,4,5],from:1,to:1,mode:'memorization',now:date(d)-1000,id});
 const a=create(1,'clean');for(const w of [1,2,3,4])a.position(event(w));const clean=a.finish('stopped',date(1));
 const b=create(2,'uncertain');b.position(event(1));b.checker(error());b.checker(error('uncertain',2));const neutral=b.finish('stopped',date(2));
 const c=create(3,'difficulty');c.position(event(1));c.checker(error());const failed=c.finish('stopped',date(3));
 const cfg={surah:112,counts:[4,2,4,5],now:date(3)};
 assert.equal(spacedVerseReview([clean,neutral],cfg)[0].level,1);
 assert.deepEqual(spacedVerseReview([failed,clean,neutral,clean],cfg),[{surah:112,ayah:1,level:1,dueDay:'2026-01-02',due:true}]);
 const fullFlag=(d,id)=>{const a=create(d,id);for(const w of [1,2,3,4])a.position(event(w));a.checker(error());return a.finish('stopped',date(d));};
 assert.equal(spacedVerseReview([clean,fullFlag(2,'first-flag')],cfg)[0].level,1);
 assert.deepEqual(spacedVerseReview([clean,fullFlag(2,'first-flag'),fullFlag(3,'repeat')],cfg),[{surah:112,ayah:1,level:0,dueDay:'2026-01-03',due:true}]);
 assert.equal(spacedVerseReview([clean,failed],{...cfg,now:date(2)})[0].level,1);
 assert.deepEqual(spacedVerseReview([{...failed,reason:'interrupted'}],cfg),[]);
});


test('Hafiz plan progresses from individual verses to blocks and a chapter exam',async()=>{
 const {hafizChapterPlan}=await import('../recitation-core.mjs');
 const counts=[1,1,1,1,1,1],cfg={surah:112,counts,now:10000};
 let id=0;
 const clean=(from,to,mode)=>{
  const a=new RecitationAttempt({surah:112,counts,from,to,mode,now:++id*100,id:'hafiz-'+id});
  for(let ayah=from;ayah<=to;ayah++)a.position({type:'position',state:'locked',expected:{surah:112,ayah,word:1},observed:[{word:{surah:112,ayah,word:1},confidence:1}]});
  return a.finish('stopped',id*100+10);
 };
 const rows=[];
 assert.deepEqual(hafizChapterPlan(rows,cfg).next,{from:1,to:1,mode:'memorization'});
 rows.push(clean(1,6,'exam')); // no premature credit
 for(let a=1;a<=6;a++)rows.push(clean(a,a,'memorization'));
 assert.deepEqual(hafizChapterPlan(rows,cfg).next,{from:1,to:5,mode:'exam'});
 rows.push(clean(1,5,'exam'),clean(6,6,'exam'));
 assert.equal(hafizChapterPlan(rows,cfg).stage,'chapter');
 rows.push(clean(1,6,'exam'));
 assert.equal(hafizChapterPlan(rows,cfg).stage,'review');
 const bad=clean(2,2,'memorization');rows.push({...bad,hints:1,score:0});
 assert.deepEqual(hafizChapterPlan(rows,cfg).next,{from:2,to:2,mode:'memorization'});
 assert.equal(hafizChapterPlan(rows,{...cfg,counts:[0]}),null);
});


test('Hafiz checkpoints survive recent-history eviction and private backup',async()=>{
 const {readHafizChapterPlan,sanitizeRecitationBackup}=await import('../recitation-core.mjs');
 const s=storage(),counts=[1,1],cfg={surah:112,counts};
 let time=100;
 const attempt=(surah,counts,from,to,mode)=>{
  const a=new RecitationAttempt({surah,counts,from,to,mode,now:time++,id:'checkpoint-'+time});
  for(let ayah=from;ayah<=to;ayah++)for(let word=1;word<=counts[ayah-1];word++){
   const ref={surah,ayah,word};a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
  }
  return a.finish('stopped',time++);
 };
 assert.equal(saveResult(s,attempt(112,counts,1,1,'memorization')),true);
 assert.equal(saveResult(s,attempt(112,counts,2,2,'memorization')),true);
 assert.equal(saveResult(s,attempt(112,counts,1,2,'exam')),true);
 for(let i=0;i<205;i++)assert.equal(saveResult(s,attempt(113,[1],1,1,'reading')),true);
 assert.equal(readHistory(s).length,200);
 assert.equal(readHistory(s).some(r=>r.surah===112),false);
 assert.equal(readHafizChapterPlan(s,cfg).stage,'review');
 const restored=storage();restored.setItem(HISTORY_KEY,sanitizeRecitationBackup(HISTORY_KEY,s.getItem(HISTORY_KEY)));
 assert.equal(readHafizChapterPlan(restored,cfg).stage,'review');
 assert.equal(readHafizChapterPlan(restored,{...cfg,counts:[2,1]}).learned,0);
 const a=new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'memorization',now:time++,id:'checkpoint-difficulty'});
 a.position(event(1));a.hint(ref(1));
 assert.equal(saveResult(restored,a.finish('stopped',time++)),true);
 assert.deepEqual(readHafizChapterPlan(restored,cfg).next,{from:1,to:1,mode:'memorization'});
});
test('Hafiz checkpoint backup rejects unsupported milestones and strips unknown data',async()=>{
 const {sanitizeRecitationBackup}=await import('../recitation-core.mjs');
 const base={surah:112,counts:[1,1],learned:[1,2],passed:[1],chapterPassed:true,last:{endedAt:2,startedAt:1,id:'a',secret:'no'},audio:'no'};
 const wrap=hafiz=>JSON.stringify({version:1,sessions:[],hafiz});
 const safe=JSON.parse(sanitizeRecitationBackup(HISTORY_KEY,wrap([base])));
 assert.equal(safe.hafiz[0].audio,undefined);
 assert.equal(safe.hafiz[0].last.secret,undefined);
 assert.throws(()=>sanitizeRecitationBackup(HISTORY_KEY,wrap([{...base,learned:[1]}])));
 assert.throws(()=>sanitizeRecitationBackup(HISTORY_KEY,wrap([base,base])));
});


test('Hafiz overview covers all chapters and migrates only available complete references',async()=>{
 const {HAFIZ_VERSE_TOTALS,readHafizOverview,migrateHafizHistory}=await import('../recitation-core.mjs');
 const s=storage(),counts=[4,2,4,5];
 const a=new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'memorization',now:100,id:'legacy'});
 for(const w of [1,2,3,4])a.position(event(w));
 const r=a.finish('stopped',200);
 s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[r]}));
 assert.equal(HAFIZ_VERSE_TOTALS.length,114);
 assert.equal(readHafizOverview(s).total,6236);
 assert.equal(readHafizOverview(s).rows[111].state,'pending');
 assert.equal(migrateHafizHistory(s),false);
 s.setItem('deen-practice-surah-112',JSON.stringify({verses:['a b c d','a b','a b c d','a b c d e']}));
 assert.equal(migrateHafizHistory(s),true);
 assert.equal(migrateHafizHistory(s),false);
 assert.equal(readHafizOverview(s).rows[111].state,'active');
 assert.equal(readHafizOverview(s).learned,1);
 const data=JSON.parse(s.getItem(HISTORY_KEY));
 s.setItem(HISTORY_KEY,JSON.stringify({...data,sessions:[]}));
 assert.equal(readHafizOverview(s).learned,1);
 assert.equal(readHafizOverview(s).remaining,114);
});
test('Hafiz overview ignores incompatible verse totals and future checkpoints',async()=>{
 const {readHafizOverview}=await import('../recitation-core.mjs');
 const s=storage(),row={surah:112,counts:[1],learned:[1],passed:[1],chapterPassed:true,last:{endedAt:2,startedAt:1,id:'bad'}};
 s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[],hafiz:[row]}));
 assert.equal(readHafizOverview(s).complete,0);
 assert.equal(readHafizOverview(s).rows[111].state,'pending');
 s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[],hafiz:[{...row,counts:[1,1,1,1],learned:[1,2,3,4],last:{endedAt:999,startedAt:1,id:'future'}}]}));
 assert.equal(readHafizOverview(s,{now:500}).learned,0);
 assert.equal(readHafizOverview(s,{now:1000}).complete,1);
});


test('durable spaced review survives eviction, backup and subsequent difficulty',async()=>{
 const {readSpacedVerseReview,readSpacedOverview,sanitizeRecitationBackup}=await import('../recitation-core.mjs');
 const s=storage(),counts=[4,2,4,5],cfg={surah:112,counts};
 const day=d=>new Date(2026,0,d,12).getTime();
 const makeTarget=(d,id)=>new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'memorization',now:day(d)-1000,id});
 const clean=(d,id)=>{const a=makeTarget(d,id);for(const w of [1,2,3,4])a.position(event(w));return a.finish('stopped',day(d));};
 assert.equal(saveResult(s,clean(1,'first')),true);
 assert.equal(saveResult(s,clean(2,'second')),true);
 for(let i=0;i<205;i++){
  const a=new RecitationAttempt({surah:113,counts:[1],mode:'reading',now:day(3)+i,id:'other-'+i});
  const ref={surah:113,ayah:1,word:1};a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
  assert.equal(saveResult(s,a.finish('stopped',day(3)+i+1)),true);
 }
 assert.equal(readHistory(s).some(r=>r.surah===112),false);
 assert.deepEqual(readSpacedVerseReview(s,{...cfg,now:day(5)}),[{surah:112,ayah:1,level:2,dueDay:'2026-01-05',due:true}]);
 assert.deepEqual(readSpacedOverview(s,{now:day(5)}),{total:1,due:1,chapters:1});
 const restored=storage();restored.setItem(HISTORY_KEY,sanitizeRecitationBackup(HISTORY_KEY,s.getItem(HISTORY_KEY)));
 assert.equal(readSpacedVerseReview(restored,{...cfg,now:day(5)})[0].level,2);
 assert.deepEqual(readSpacedVerseReview(restored,{...cfg,counts:[5,2,4,5],now:day(5)}),[]);
 const bad=makeTarget(5,'difficulty');bad.position(event(1));bad.checker(error());
 assert.equal(saveResult(restored,bad.finish('stopped',day(5))),true);
 assert.equal(readSpacedVerseReview(restored,{...cfg,now:day(5)})[0].level,2);
 const explicit=makeTarget(6,'assisted');explicit.position(event(1));explicit.hint(ref(1));assert.ok(saveResult(restored,explicit.finish('stopped',day(6))));
 assert.equal(readSpacedVerseReview(restored,{...cfg,now:day(6)})[0].level,0);
});
test('spaced checkpoint validation rejects impossible dates and strips unknown fields',async()=>{
 const {sanitizeRecitationBackup}=await import('../recitation-core.mjs');
 const row={surah:112,counts:[4,2,4,5],entries:[[1,1,'2026-01-02']],last:{startedAt:1,endedAt:2,id:'x',audio:'no'},secret:'no'};
 const wrap=spaced=>JSON.stringify({version:1,sessions:[],spaced});
 const safe=JSON.parse(sanitizeRecitationBackup(HISTORY_KEY,wrap([row]))).spaced[0];
 assert.equal(safe.secret,undefined);assert.equal(safe.last.audio,undefined);
 assert.throws(()=>sanitizeRecitationBackup(HISTORY_KEY,wrap([{...row,entries:[[1,1,'2026-02-30']]}])));
 assert.throws(()=>sanitizeRecitationBackup(HISTORY_KEY,wrap([{...row,entries:[[1,6,'2026-01-02']]}])));
 assert.throws(()=>sanitizeRecitationBackup(HISTORY_KEY,wrap([row,row])));
});


test('adaptive exam draws only valid evidence, favors difficulties and bounds contiguous passages',async()=>{
 const {chooseAdaptiveExam}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],cfg={surah:112,counts,now:new Date(2026,0,5,12).getTime()};
 const a=new RecitationAttempt({surah:112,counts,from:2,to:2,mode:'memorization',now:100,id:'adaptive-error'});
 a.position(event(1,{expected:ref(1,2),observed:[{word:ref(1,2)}]}));
 a.checker({...error(),location:ref(1,2)});
 const bad=a.finish('stopped',200);
 const scheduled=[{surah:112,ayah:3,level:0,dueDay:'2026-01-05'},{surah:1,ayah:4,level:0,dueDay:'2026-01-05'}];
 const opts={...cfg,learned:[1,3,3,99],scheduled};
 assert.deepEqual(chooseAdaptiveExam([bad],{...opts,random:()=>0}),{surah:112,ayah:1,endAyah:3,personalized:true});
 assert.deepEqual(chooseAdaptiveExam([bad],{...opts,random:()=>0.2}),{surah:112,ayah:2,endAyah:3,personalized:true});
 assert.deepEqual(chooseAdaptiveExam([bad],{...opts,random:()=>1}),{surah:112,ayah:3,endAyah:3,personalized:true});
 assert.deepEqual(chooseAdaptiveExam([],{...cfg,random:()=>1}),{surah:112,ayah:4,endAyah:4,personalized:false});
 assert.deepEqual(chooseAdaptiveExam([],{...cfg,random:()=>0}),{surah:112,ayah:1,endAyah:3,personalized:false});
 assert.equal(chooseAdaptiveExam([],{...cfg,random:()=>NaN}),null);
 assert.equal(chooseAdaptiveExam([],{...cfg,counts:[0]}),null);
});
test('adaptive exam avoids repeating the latest clean start when alternatives exist',async()=>{
 const {chooseAdaptiveExam,readAdaptiveExam}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],cfg={surah:112,counts,now:1000,random:()=>0};
 const a=new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'exam',now:100,id:'adaptive-clean'});
 for(const w of [1,2,3,4])a.position(event(w));
 const clean=a.finish('stopped',200);
 assert.equal(chooseAdaptiveExam([clean],{...cfg,learned:[1,2]}).ayah,2);
 assert.equal(chooseAdaptiveExam([clean],{...cfg,learned:[1]}).ayah,1);
 const s=storage();const m=new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'memorization',now:300,id:'adaptive-practice'});
 for(const w of [1,2,3,4])m.position(event(w));
 assert.equal(saveResult(s,m.finish('stopped',400)),true);
 assert.equal(readAdaptiveExam(s,cfg).personalized,true);
 assert.equal(readAdaptiveExam(s,cfg).ayah,1);
});


test('adaptive continuation chooses a valid preceding cue and scores only the target range',async()=>{
 const {chooseAdaptiveExam}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],cfg={surah:112,counts,continuation:true,now:1000,random:()=>0};
 const first=chooseAdaptiveExam([],{...cfg,learned:[1,2,3,4]});
 assert.deepEqual(first,{surah:112,ayah:2,endAyah:4,personalized:true,cueAyah:1});
 assert.deepEqual(chooseAdaptiveExam([],{...cfg,random:()=>1}),{surah:112,ayah:4,endAyah:4,personalized:false,cueAyah:3});
 assert.equal(chooseAdaptiveExam([],{...cfg,learned:[1]}).ayah,2);
 assert.equal(chooseAdaptiveExam([],{...cfg,counts:[1]}),null);
 const passage=selectPassage({surah:112,counts,from:first.cueAyah,to:first.endAyah,mode:'exam',prompt:'continue'});
 assert.deepEqual(passage,{surah:112,from:2,to:4,mode:'exam',cueAyah:1});
 const attempt=new RecitationAttempt({...passage,counts,now:100,id:'continuation'});
 assert.equal(attempt.total,11);
 assert.equal(attempt.position(event(1)),null);
 assert.equal(attempt.summary().recognized,0);
 for(let ayah=2;ayah<=4;ayah++)for(let word=1;word<=counts[ayah-1];word++){
  const ref={surah:112,ayah,word};attempt.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
 }
 const result=attempt.finish('stopped',200);
 assert.equal(result.score,100);
 assert.equal(result.cueAyah,1);
});
test('adaptive continuation prioritizes saved difficult targets and excludes incompatible schedules',async()=>{
 const {readAdaptiveExam}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],s=storage();
 const a=new RecitationAttempt({surah:112,counts,from:3,to:3,mode:'memorization',now:100,id:'continuation-priority'});
 const r={surah:112,ayah:3,word:1};
 a.position({type:'position',state:'locked',expected:r,observed:[{word:r}]});
 a.checker({...error(),location:r});
 assert.equal(saveResult(s,a.finish('stopped',200)),true);
 assert.deepEqual(readAdaptiveExam(s,{surah:112,counts,continuation:true,now:1000,random:()=>0}),{surah:112,ayah:3,endAyah:3,personalized:true,cueAyah:2});
});


test('continuation report isolates opening errors and clears a priority only after a clean prompted retry',async()=>{
 const {continuationProgress}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],cfg={surah:112,counts,now:10000};
 const attempt=(id,now,from=2,to=3,cueAyah=from-1)=>new RecitationAttempt({surah:112,counts,from,to,cueAyah,mode:'exam',now,id});
 const pos=(a,ayah,word)=>a.position({type:'position',state:'locked',expected:ref(word,ayah),observed:[{word:ref(word,ayah)}]});
 const issueAt=(a,ayah,word,kind='wrong_word',state='confirmed')=>a.checker({...error(state),errorClass:kind,location:ref(word,ayah)});
 const a=attempt('first',100);pos(a,2,1);issueAt(a,2,2);
 const bad=a.finish('stopped',200);
 const b=attempt('second',300);pos(b,2,1);issueAt(b,2,1);const again=b.finish('stopped',400);
 const c=attempt('later-word',500);pos(c,2,1);issueAt(c,3,1);const later=c.finish('stopped',600);
 const d=attempt('added',700);pos(d,2,1);issueAt(d,2,1,'added_word');const added=d.finish('stopped',800);
 const e=attempt('uncertain',900);pos(e,2,1);issueAt(e,2,1,'wrong_word','uncertain');const uncertain=e.finish('stopped',1000);
 const rows=[bad,again,later,added,uncertain,{...bad,id:'interrupted',reason:'interrupted'},{...bad,id:'teacher',mode:'teacher'},bad];
 const report=continuationProgress(rows,cfg);
 assert.equal(report.attempts,6);assert.equal(report.assessed,5);
 assert.deepEqual(report.priorities,[{surah:112,ayah:2,cueAyah:1,recurrence:2,lastAt:400}]);
 const full=attempt('clean',1100,2,2);pos(full,2,1);pos(full,2,2);
 const clean=full.finish('stopped',1200);
 assert.equal(continuationProgress([...rows,{...clean,cueAyah:null}],cfg).priorities.length,1);
 assert.equal(continuationProgress([...rows,clean],cfg).priorities.length,0);
 assert.equal(continuationProgress([...rows,clean],cfg).clean,1);
 assert.deepEqual(continuationProgress(rows,{...cfg,counts:[4,3,4,5]}).priorities,[]);
});


test('durable transitions survive history eviction, backup and successful retry without replaying older errors',async()=>{
 const {readContinuationProgress,readAdaptiveExam,sanitizeRecitationBackup}=await import('../recitation-core.mjs');
 const s=storage(),counts=[4,2,4,5],cfg={surah:112,counts};
 const make=(id,now)=>new RecitationAttempt({surah:112,counts,from:2,to:2,cueAyah:1,mode:'exam',now,id});
 const pos=(a,word)=>a.position({type:'position',state:'locked',expected:ref(word,2),observed:[{word:ref(word,2)}]});
 const a=make('durable-transition',100);pos(a,1);a.checker({...error(),location:ref(2,2)});
 const bad=a.finish('stopped',200);
 assert.equal(saveResult(s,bad),true);
 assert.equal(saveResult(s,bad),true);
 assert.equal(readContinuationProgress(s,cfg).priorities[0].recurrence,1);
 for(let i=0;i<205;i++){
  const a=new RecitationAttempt({surah:113,counts:[1],mode:'reading',now:300+i*2,id:'transition-other-'+i});
  const ref={surah:113,ayah:1,word:1};a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
  assert.equal(saveResult(s,a.finish('stopped',301+i*2)),true);
 }
 assert.equal(readHistory(s).some(r=>r.surah===112),false);
 assert.equal(readContinuationProgress(s,cfg).attempts,0);
 assert.equal(readContinuationProgress(s,cfg).priorities[0].recurrence,1);
 assert.equal(readAdaptiveExam(s,{...cfg,continuation:true,random:()=>0}).ayah,2);
 const restored=storage();restored.setItem(HISTORY_KEY,sanitizeRecitationBackup(HISTORY_KEY,s.getItem(HISTORY_KEY)));
 assert.equal(readContinuationProgress(restored,cfg).priorities[0].ayah,2);
 assert.deepEqual(readContinuationProgress(restored,{...cfg,counts:[4,3,4,5]}).priorities,[]);
 const clean=make('durable-clean',900);pos(clean,1);pos(clean,2);
 assert.equal(saveResult(restored,clean.finish('stopped',1000)),true);
 assert.equal(readContinuationProgress(restored,cfg).priorities.length,0);
 assert.equal(saveResult(restored,bad),true);
 assert.equal(readContinuationProgress(restored,cfg).priorities.length,0);
});
test('transition backup validates compact entries and retains empty watermarks',async()=>{
 const {sanitizeRecitationBackup}=await import('../recitation-core.mjs');
 const row={surah:112,counts:[4,2,4,5],entries:[[2,1,200]],last:{startedAt:100,endedAt:200,id:'x',audio:'no'},secret:'no'};
 const wrap=transitions=>JSON.stringify({version:1,sessions:[],transitions});
 const safe=JSON.parse(sanitizeRecitationBackup(HISTORY_KEY,wrap([row]))).transitions[0];
 assert.equal(safe.secret,undefined);assert.equal(safe.last.audio,undefined);
 assert.throws(()=>sanitizeRecitationBackup(HISTORY_KEY,wrap([{...row,entries:[[1,1,200]]}])));
 assert.throws(()=>sanitizeRecitationBackup(HISTORY_KEY,wrap([{...row,entries:[[2,1,201]]}])));
 assert.throws(()=>sanitizeRecitationBackup(HISTORY_KEY,wrap([row,row])));
 assert.deepEqual(JSON.parse(sanitizeRecitationBackup(HISTORY_KEY,wrap([{...row,entries:[]}]))).transitions[0].entries,[]);
});


test('daily training prioritizes due reviews and transitions, bounds tasks and respects the daily goal',async()=>{
 const {dailyTrainingPlan}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],now=new Date(2026,0,5,12).getTime(),cfg={surah:112,counts,now,target:3};
 const scheduled=[{surah:112,ayah:2,dueDay:'2026-01-05'},{surah:112,ayah:1,dueDay:'2026-01-04'},{surah:112,ayah:4,dueDay:'2026-01-06'}];
 const transitions=[{surah:112,ayah:3,cueAyah:2,recurrence:2,lastAt:now-100}];
 const plan=dailyTrainingPlan([],{...cfg,scheduled,transitions});
 assert.deepEqual(plan.tasks.map(r=>[r.kind,r.ayah]),[['review',1],['review',2],['transition',3],['learn',4]]);
 assert.equal(plan.tasks[2].cueAyah,2);
 assert.equal(plan.tasks[2].mode,'exam');
 assert.deepEqual(dailyTrainingPlan([],{...cfg,target:1}).tasks.map(r=>r.ayah),[1]);
 assert.deepEqual(dailyTrainingPlan([],{...cfg,learned:[1,2,3,4]}).tasks,[{kind:'exam',surah:112,ayah:1,endAyah:3,mode:'exam'}]);
 assert.equal(dailyTrainingPlan([],{...cfg,counts:[0]}),null);
});
test('daily training updates from a clean local session and does not suggest already learned verses as new',async()=>{
 const {readDailyTrainingPlan}=await import('../recitation-core.mjs');
 const s=storage(),counts=[4,2,4,5],now=new Date(2026,0,5,12).getTime(),cfg={surah:112,counts,now,target:1};
 assert.deepEqual(readDailyTrainingPlan(s,cfg).tasks.map(r=>r.kind),['learn']);
 const a=new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'memorization',now:now-1000,id:'daily-training'});
 for(const w of [1,2,3,4])a.position(event(w));
 assert.equal(saveResult(s,a.finish('stopped',now)),true);
 const plan=readDailyTrainingPlan(s,cfg);
 assert.equal(plan.remaining,0);
 assert.deepEqual(plan.tasks.map(r=>[r.kind,r.ayah]),[['exam',1]]);
 const b=new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'exam',now:now+100,id:'daily-training-exam'});
 for(const w of [1,2,3,4])b.position(event(w));
 assert.equal(saveResult(s,b.finish('stopped',now+200)),true);
 assert.deepEqual(readDailyTrainingPlan(s,{...cfg,now:now+200}).tasks,[]);
});


test('global daily plan merges due reviews across chapters within one goal and excludes unknown references',async()=>{
 const {readGlobalTrainingPlan}=await import('../recitation-core.mjs');
 const s=storage(),now=new Date(2026,0,5,12).getTime();
 const last={startedAt:100,endedAt:200,id:'global-review'};
 s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[],spaced:[
  {surah:112,counts:[4,2,4,5],entries:[[1,1,'2026-01-05']],last},
  {surah:113,counts:[4,4,4,4,4],entries:[[2,1,'2026-01-03']],last},
  {surah:114,counts:[1],entries:[[1,1,'2026-01-01']],last}
 ],transitions:[{surah:112,counts:[4,2,4,5],entries:[[3,2,200]],last}]}));
 const plan=readGlobalTrainingPlan(s,{current:{surah:112,counts:[4,2,4,5]},target:3,now});
 assert.equal(plan.referenceChapters,2);
 assert.deepEqual(plan.tasks.map(r=>[r.kind,r.surah,r.ayah]),[['review',113,2],['review',112,1],['transition',112,3],['learn',112,2]]);
 assert.equal(plan.tasks[2].cueAyah,2);
 assert.ok(plan.tasks.length<=4);
 assert.equal(plan.tasks.some(r=>r.surah===114),false);
});
test('global daily plan does not guess references and respects the selected reference on conflict',async()=>{
 const {readGlobalTrainingPlan}=await import('../recitation-core.mjs');
 const s=storage(),now=1000,last={startedAt:100,endedAt:200,id:'conflicting'};
 s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[],
  spaced:[{surah:112,counts:[4,2,4,5],entries:[[1,1,'2026-01-01']],last}],
  transitions:[{surah:112,counts:[5,2,4,5],entries:[[2,1,200]],last}]}));
 const blocked=readGlobalTrainingPlan(s,{now});
 assert.equal(blocked.referenceChapters,0);assert.deepEqual(blocked.pending,[112]);assert.deepEqual(blocked.tasks,[]);
 const live=readGlobalTrainingPlan(s,{now,current:{surah:112,counts:[4,2,4,5]},target:1});
 assert.equal(live.referenceChapters,1);assert.deepEqual(live.pending,[]);
 assert.equal(live.tasks.some(r=>r.kind==='transition'),false);
});


test('training reminder is opt-in, respects local time, dismissal and actual work',async()=>{
 const {readTrainingReminder,saveTrainingReminder,dismissTrainingReminder,trainingReminderState,readTrainingReminderState}=await import('../recitation-core.mjs');
 const s=storage(),now=new Date(2026,0,5,19,30).getTime();
 const current={surah:112,counts:[4,2,4,5]};
 assert.equal(readTrainingReminder(s).enabled,false);
 assert.equal(readTrainingReminderState(s,{current,now}),null);
 assert.equal(saveTrainingReminder(s,{enabled:true,time:'25:00'}),false);
 assert.equal(saveTrainingReminder(s,{enabled:true,time:'19:00'}),true);
 assert.equal(readTrainingReminderState(s,{current,now}).kind,'goal');
 assert.equal(readTrainingReminderState(s,{current,now:new Date(2026,0,5,18,59).getTime()}),null);
 assert.equal(dismissTrainingReminder(s,now),true);
 assert.equal(readTrainingReminderState(s,{current,now}),null);
 assert.equal(readTrainingReminderState(s,{current,now:new Date(2026,0,6,19,30).getTime()}).kind,'goal');
 const settings={enabled:true,time:'00:00'};
 assert.equal(trainingReminderState(settings,{day:'2026-01-05',remaining:0,tasks:[]},now),null);
 assert.equal(trainingReminderState(settings,{day:'2026-01-05',remaining:0,tasks:[{kind:'review',mode:'memorization'}]},now).kind,'priority');
 assert.equal(trainingReminderState(settings,{day:'2026-01-05',remaining:1,tasks:[{kind:'learn',mode:'memorization'}],unavailable:true},now),null);
 assert.equal(saveTrainingReminder(s,{enabled:false,time:'19:00'}),true);
 assert.equal(readTrainingReminderState(s,{current,now}),null);
});


test('tracking recovery is timed only after a valid lock and never changes scoring',async()=>{
 const a=make();
 a.position(event(1,{state:'acquiring',timeMs:0}));
 a.position(event(1,{timeMs:1000}));
 a.position(event(2,{state:'lost',timeMs:1500}));
 a.position(event(2,{state:'ambiguous',timeMs:2000}));
 assert.equal(a.position(event(2,{timeMs:1800})),null);
 assert.equal(a.position(event(2,{timeMs:4000,expected:ref(3)})),null);
 a.position(event(2,{timeMs:4500}));
 a.position(event(3,{hold:'start',timeMs:5000}));
 a.position(event(3,{timeMs:5400}));
 a.position(event(4,{state:'lost',timeMs:6000}));
 const r=a.finish('stopped',10000);
 assert.deepEqual(r.tracking,{recoveries:1,longestMs:3000});
 assert.equal(r.recognized,3);assert.equal(r.score,20);assert.equal(r.activeErrors,0);
});
test('tracking diagnostics exclude untimed, interrupted and teacher sessions, and backup is bounded',async()=>{
 const {trackingProgress,sanitizeRecitationBackup}=await import('../recitation-core.mjs');
 const a=make();a.position(event(1,{timeMs:1000}));a.position(event(2,{state:'lost',timeMs:1500}));a.position(event(2));
 const clean=a.finish('stopped',3000);
 assert.deepEqual(clean.tracking,{recoveries:0,longestMs:0});
 const b=make();b.position(event(1));const legacy=b.finish('stopped',4000);
 assert.equal(legacy.tracking,undefined);
 const rows=[clean,{...legacy,id:'legacy'},{...clean,id:'interrupted',reason:'interrupted'},{...clean,id:'teacher',mode:'teacher'}];
 assert.deepEqual(trackingProgress(rows,{surah:112,now:5000}),{sessions:1,unknown:1,recoveries:0,latest:null});
 const raw=JSON.stringify({version:1,sessions:[{...clean,tracking:{...clean.tracking,trace:['private']}}]});
 assert.deepEqual(JSON.parse(sanitizeRecitationBackup(HISTORY_KEY,raw)).sessions[0].tracking,clean.tracking);
 assert.throws(()=>sanitizeRecitationBackup(HISTORY_KEY,JSON.stringify({version:1,sessions:[{...clean,tracking:{recoveries:1,longestMs:10}}]})));
});


test('recovery guidance requires repeated timed uncertainty and never exposes exam coordinates',()=>{
 for(const mode of ['reading','memorization','exam','teacher']){
  const a=make(mode);
  a.position(event(1,{state:'acquiring',timeMs:0}));
  a.position(event(1,{state:'lost',timeMs:2000}));assert.equal(a.trackingGuidance(),null);
  a.position(event(1,{timeMs:3000}));
  a.position(event(2,{state:'lost',timeMs:3500}));
  a.position(event(2,{state:'ambiguous',timeMs:4999}));assert.equal(a.trackingGuidance(),null);
  a.position(event(2,{state:'ambiguous',timeMs:5000}));
  const expected=['exam','teacher'].includes(mode)?{kind:'exam'}:{kind:'practice',surah:112,ayah:1};
  assert.deepEqual(a.trackingGuidance(),expected);
  a.position(event(2,{timeMs:4000}));assert.deepEqual(a.trackingGuidance(),expected);
  a.position(event(2,{timeMs:5500}));assert.equal(a.trackingGuidance(),null);
  assert.equal(a.summary().recognized,2);assert.equal(a.summary().activeErrors,0);assert.equal(a.summary().hints,0);
  a.finish();assert.equal(a.trackingGuidance(),null);
 }
});


test('voluntary beta feedback exports only allowlisted summary and bounded flag coordinates',async()=>{
 const {createBetaDiagnostic,latestBetaSession}=await import('../recitation-core.mjs');
 const a=make();a.position(event(1,{timeMs:1000}));a.checker(error());const r=a.finish('stopped',3100);
 const privateResult={...r,id:'private-id',note:'private-note',audio:'private-audio',tracking:{recoveries:1,longestMs:2000,trace:'private-trace'},
  errors:r.errors.map(e=>({...e,id:'private-error',note:'private-flag'}))};
 const report=createBetaDiagnostic(privateResult,{issue:'false_alert',condition:'quiet'});
 assert.equal(report.build,RECITATION_BUILD);assert.equal(report.session.durationSeconds,3);assert.equal(report.session.confirmed,1);
 assert.deepEqual(report.session.flags,[{ayah:1,word:2,errorClass:'wrong_word',state:'confirmed'}]);
 assert.doesNotMatch(JSON.stringify(report),/private-|startedAt|endedAt|timeMs/);
 assert.equal(createBetaDiagnostic(privateResult,{issue:'free text'}),null);
 assert.equal(createBetaDiagnostic({...privateResult,mode:'teacher'},{issue:'other'}),null);
 assert.equal(latestBetaSession([privateResult,{...privateResult,id:'teacher',mode:'teacher',endedAt:3200}],{surah:112,now:4000}),privateResult);
 const many={...privateResult,errors:Array.from({length:101},(_,i)=>({...r.errors[0],id:String(i)}))};
 assert.equal(createBetaDiagnostic(many,{issue:'other'}).session.flagsOmitted,1);
});


test('one-session beta trace is opt-in, bounded, temporary and excludes exams',async()=>{
 const {armBetaTrace,clearBetaTrace,betaTraceStatus,readBetaTrace}=await import('../recitation-core.mjs');
 try{
  clearBetaTrace();const normal=make();normal.position(event(1,{timeMs:1000}));normal.finish();assert.equal(readBetaTrace(),null);
  armBetaTrace();const a=make();assert.equal(betaTraceStatus(),'active');
  a.position(event(1,{timeMs:1000,raw:'private'}));a.position(event(1,{timeMs:1100}));
  a.position(event(2,{state:'lost',timeMs:1500}));a.position(event(2,{timeMs:1400}));
  a.checker({...error('confirmed',1600),id:'private-id'});a.checker({...error('resolved',1800),id:'private-id'});
  a.position(event(2,{timeMs:2000}));a.position(event(3));
  assert.equal(readBetaTrace(),null);const r=a.finish('stopped',3000);
  const trace=readBetaTrace();assert.equal(trace.build,RECITATION_BUILD);assert.equal(trace.events.length,5);assert.equal(trace.untimed,1);
  assert.deepEqual(trace.events[1],{type:'position',state:'lost',audioMs:1500});
  assert.doesNotMatch(JSON.stringify(trace),/private|startedAt|endedAt/);
  assert.equal(r.trace,undefined);trace.events[0].word=99;assert.equal(readBetaTrace().events[0].word,1);
  make();assert.equal(readBetaTrace(),null);
  armBetaTrace();const exam=make('exam');exam.position(event(1,{timeMs:1000}));exam.finish();assert.equal(betaTraceStatus(),'off');
  armBetaTrace();const interrupted=make();interrupted.position(event(1,{timeMs:1000}));interrupted.finish('interrupted');assert.equal(readBetaTrace(),null);
  armBetaTrace();const long=make();for(let i=0;i<505;i++)long.position(event(i%2+1,{timeMs:i*1000}));long.finish();
  assert.equal(readBetaTrace().events.length,500);assert.equal(readBetaTrace().omitted,5);
 }finally{clearBetaTrace();}
});


test('Noor coach compares identical personal passages and ignores interrupted or teacher results',async()=>{
 const {readNoorCoach}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],s=storage();
 const first=new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'exam',now:100,id:'first'});
 first.position(event(1));saveResult(s,first.finish('stopped',200));
 const second=new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'exam',now:300,id:'second'});
 for(const w of [1,2])second.position(event(w));
 saveResult(s,second.finish('stopped',400));
 const later=new RecitationAttempt({surah:112,counts,from:2,to:2,mode:'exam',now:500,id:'later'});
 later.position({type:'position',state:'locked',expected:ref(1,2),observed:[{word:ref(1,2)}]});
 saveResult(s,later.finish('interrupted',600));
 const advice=readNoorCoach(s,{surah:112,counts,now:1000});
 assert.deepEqual(advice.trend,{previous:25,current:50,delta:25,from:1,to:1});
 assert.equal(advice.assessed,2);
 assert.equal(readNoorCoach(s,{surah:112,counts:[4],now:1000}),null);
});
test('Noor coach prioritizes due spaced review before new learning',async()=>{
 const {readNoorCoach}=await import('../recitation-core.mjs');
 const s=storage(),counts=[4,2,4,5],day=new Date(2026,0,1,12).getTime();
 const a=new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'memorization',now:day-1000,id:'clean'});
 for(const w of [1,2,3,4])a.position(event(w));
 saveResult(s,a.finish('stopped',day));
 const advice=readNoorCoach(s,{surah:112,counts,now:new Date(2026,0,2,12).getTime()});
 assert.deepEqual(advice.task,{kind:'due',surah:112,ayah:1,endAyah:1,mode:'memorization',dueCount:1});
 assert.equal(advice.trend,null);
});


test('self-assessment is optional and cannot change score or replay checkpoints',async()=>{
 const {setSelfAssessment,readNoorCoach,sanitizeRecitationBackup}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],s=storage(),now=Date.now()-10000;
 const a=new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'memorization',now,id:'rated'});
 for(const w of [1,2,3,4])a.position(event(w));
 const r=a.finish('stopped',now+1000);assert.ok(saveResult(s,r));
 const before=JSON.parse(s.getItem(HISTORY_KEY)),target={id:r.id,endedAt:r.endedAt,surah:r.surah};
 assert.equal(setSelfAssessment(s,target,'free text'),false);
 assert.equal(setSelfAssessment(s,{...target,id:'wrong'},'hard'),false);
 assert.ok(setSelfAssessment(s,target,'hard'));
 const after=JSON.parse(s.getItem(HISTORY_KEY));
 assert.deepEqual(after,{...before,sessions:[{...before.sessions[0],selfAssessment:'hard'}]});
 assert.equal(readHistory(s)[0].score,100);
 assert.equal(JSON.parse(sanitizeRecitationBackup(HISTORY_KEY,s.getItem(HISTORY_KEY))).sessions[0].selfAssessment,'hard');
 const advice=readNoorCoach(s,{surah:112,counts,now:now+1001});
 assert.equal(advice.task.kind,'self');assert.equal(advice.task.ayah,1);
 assert.ok(setSelfAssessment(s,target,null));assert.deepEqual(JSON.parse(s.getItem(HISTORY_KEY)),before);
});

test('zero evidence and contradictory locks cannot award words in any mode',()=>{
 for(const mode of ['reading','memorization','exam','teacher']){
  const a=make(mode);
  for(const confidence of [0,null,'1',-1,2,NaN,Infinity]){
   assert.equal(a.position(event(1,{observed:[{word:ref(1),confidence}]})),null);
  }
  assert.equal(a.position(event(1,{observed:[{word:ref(1)},{word:ref(2)}]})),null);
  assert.equal(a.summary().recognized,0);
  assert.equal(a.summary().score,null);
  assert.deepEqual(a.position(event(1,{observed:[{word:ref(1),confidence:0.9}]})),ref(1));
 }
});

test('Hafiz forecast puts overdue work first and includes six more local calendar days',async()=>{
 const {readHafizWeek}=await import('../recitation-core.mjs');
 const now=new Date(2026,2,27,22).getTime(),s=storage();
 const row=(surah,entries)=>({surah,counts:surah===112?[4,2,4,5]:[1,2,3,4,5],entries,last:{id:'s'+surah,startedAt:now-55,endedAt:now-12}});
 s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[],spaced:[
  row(112,[[1,1,'2026-03-27'],[2,1,'2026-03-28'],[3,1,'2026-04-02'],[4,1,'2026-04-03']]),
  row(113,[[1,1,'2026-03-20'],[2,2,'2026-03-28']])
 ]}));
 const week=readHafizWeek(s,{now});
 assert.deepEqual(week.map(day=>day.count),[2,2,0,0,0,0,1]);
 assert.equal(week[0].first.surah,113);assert.equal(week[1].first.surah,112);
 assert.equal(week[6].day,'2026-04-02');
 const changed=readHafizWeek(s,{now,current:{surah:112,counts:[1,1,1,1]}});
 assert.deepEqual(changed.map(day=>day.count),[1,1,0,0,0,0,0]);
 assert.equal(readHafizWeek(s,{now:NaN}),null);
});

test('beta feedback and trace identify the current app shell',()=>{
 const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
 const {revision}=shellStamp(sw);
 assert.ok(Number(revision.slice(1))>=279);
 assert.equal(RECITATION_BUILD,revision);
});

import {practiceVerse} from '../recitation-core.mjs';
test('the opening and pause marks retain every glyph without shifting the ref-v2 words',()=>{
 const prefix='بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ';
 const verse='قُلْ هُوَ ٱللَّهُ أَحَدٌ';
 const source=prefix+verse;
 const result=practiceVerse(112,1,source);
 assert.equal(result.prefix,prefix);assert.equal(result.words.length,4);
 assert.equal(result.prefix+result.words.join(''),source);
 assert.equal(practiceVerse(1,1,prefix).words.length,4);
 for(const [surah,ayah] of [[1,1],[9,1],[112,2]])assert.equal(practiceVerse(surah,ayah,source).words.length,8);
 assert.equal(practiceVerse(112,1,verse).words.length,4);
 const marked='۞ هُوَ ۚ ٱللَّهُ ۖ';
 const m=practiceVerse(2,2,marked);assert.equal(m.words.length,2);
 assert.equal(m.prefix+m.words.join(''),marked);
 for(const [s,a,position] of [[2,181,3],[8,6,4],[13,37,8]]){
  const joined='وَ '.repeat(position-1)+'بَعْدَمَا';
  const w=practiceVerse(s,a,joined).words;
  assert.equal(w.length,position+1);assert.equal(w.join(''),joined);
  assert.equal(w.at(-1),'مَا');assert.equal(practiceVerse(s,a+1,joined).words.length,position);
 }
});
const acquisition=()=>event(4,{v:1,referenceVersion:'ref-v2',timeMs:2040,
 observed:[{word:ref(4),span:{start:ref(1),end:ref(4)},confidence:1,cost:0,per:0}]});
test('a single exact opening acquisition can cover a short ayah without hiding penalties',()=>{
 const a=new RecitationAttempt({surah:112,counts:[4],mode:'memorization'});
 a.position(event(2,{state:'ambiguous',timeMs:900}));a.position(acquisition());
 assert.equal(a.openingEnd,4);assert.deepEqual([...a.recognized],['1:1','1:2','1:3','1:4']);
 a.position(acquisition());assert.equal(a.openingEnd,null);assert.equal(a.summary().score,100);
 a.hint(ref(1));a.checker(error());assert.equal(a.finish().score,50);
});
test('only an exact first SDK acquisition can include preceding words',()=>{
 for(const patch of [{cost:.01},{per:.01},{confidence:.999},{cost:undefined},{per:undefined},
  {span:null},{span:{start:ref(2),end:ref(4)}},{span:{start:ref(1),end:ref(3)}},
  {span:{start:ref(1,2),end:ref(4)}}]){
  const a=make(),e=acquisition();Object.assign(e.observed[0],patch);a.position(e);
  assert.deepEqual([...a.recognized],['1:4']);
 }
 for(const patch of [{relocated:{from:ref(1),to:ref(4)}},{timeMs:undefined},{v:2},{referenceVersion:'unknown'}]){
  const a=make();a.position({...acquisition(),...patch});assert.deepEqual([...a.recognized],['1:4']);
 }
 for(const first of [event(1),event(2,{spanHold:true}),event(2,{hold:'start'}),event(3,{observed:[]}),event(3,{observed:[{word:ref(3),confidence:0}]})]){
  const a=make();a.position(first);a.position(acquisition());assert.equal(a.recognized.has('1:2'),false);
 }
 const a=make();const e=acquisition();e.expected=ref(2,2);e.observed[0].word=e.expected;
 e.observed[0].span={start:ref(1),end:e.expected};a.position(e);
 assert.deepEqual([...a.recognized],['2:2']);
});


test('V280 exact opening acquisition feeds Hafiz review only for a complete unassisted memorization',async()=>{
 const {readSpacedVerseReview,readNoorCoach}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],day=new Date(2026,0,1,12).getTime(),next=new Date(2026,0,2,12).getTime();
 for(const kind of ['clean','hint','partial','interrupted']){
  const s=storage(),a=new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'memorization',now:day-3000,id:kind});
  if(kind==='partial')a.position(event(4));else a.position(acquisition());
  if(kind==='hint')a.hint(ref(1));
  const result=a.finish(kind==='interrupted'?'interrupted':'stopped',day);
  assert.equal(result.recognized,kind==='partial'?1:4);
  assert.ok(saveResult(s,result));
  const rows=readSpacedVerseReview(s,{surah:112,counts,now:next});
  if(kind==='clean'){
   assert.equal(result.score,100);
   assert.equal(rows[0].level,1);
   assert.equal(rows[0].due,true);
   assert.equal(readNoorCoach(s,{surah:112,counts,now:next}).task.kind,'due');
  }else if(kind==='hint'){
   assert.equal(result.score,75);
   assert.equal(rows[0].level,0);
  }else assert.equal(rows.length,0);
 }
});

test('V280 exact opening does not grant credit outside the requested ayah or across a later jump',()=>{
 const a=new RecitationAttempt({surah:112,counts:[4,2,4,5],from:3,to:4,mode:'exam'});
 const first=acquisition();
 a.position(first);
 assert.equal(a.summary().recognized,0);
 const at=(ayah,word)=>({surah:112,ayah,word});
 const third=acquisition();
 third.expected=at(3,4);
 third.observed=[{...third.observed[0],word:at(3,4),span:{start:at(3,1),end:at(3,4)}}];
 a.position(third);
 // A lock outside the requested passage must not create an initial span.
 assert.deepEqual([...a.recognized],['3:4']);
 const later={...third,timeMs:3040,expected:at(4,5),observed:[{...third.observed[0],word:at(4,5),span:{start:at(4,1),end:at(4,5)}}]};
 a.position(later);
 assert.deepEqual([...a.recognized],['3:4','4:5']);
 assert.equal(a.summary().complete,false);
});


test('Noor coach does not compare assisted and unassisted attempts',async()=>{
 const {readNoorCoach}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],s=storage();
 for(const [id,start,hint] of [['assisted',100,true],['solo',300,false],['solo2',500,false]]){
  const a=new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'memorization',now:start,id});
  for(const w of [1,2,3,4])a.position(event(w));
  if(hint)a.hint(ref(1));
  assert.ok(saveResult(s,a.finish('stopped',start+100)));
  const advice=readNoorCoach(s,{surah:112,counts,now:start+101});
  if(id==='solo')assert.equal(advice.trend,null);
  if(id==='solo2')assert.deepEqual(advice.trend,{previous:100,current:100,delta:0,from:1,to:1});
 }
});


test('coach recommends the current error class after a successful targeted repair',async()=>{
 const {recitationCoach}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],cfg={surah:112,counts};
 const attempt=(id,now,kind)=>{
  const a=new RecitationAttempt({surah:112,counts,from:1,to:1,mode:'memorization',now,id});
  for(const w of [1,2,3,4])a.position(event(w));
  if(kind)a.checker({...error(),errorClass:kind});
  return a.finish('stopped',now+100);
 };
 const rows=[attempt('old1',100,'omitted_word'),attempt('old2',300,'omitted_word'),attempt('repair',500),attempt('new',700,'wrong_word')];
 assert.deepEqual(recitationCoach(rows,cfg),{surah:112,ayah:1,errorClass:'wrong_word',sessions:1});
});


test('personal progression excludes interrupted and future attempts',()=>{
 const a=make();a.position(event(1));a.checker(error());const r=a.finish('stopped',200);
 const interrupted={...r,id:'interrupted',reason:'interrupted'};
 const future={...r,id:'future',startedAt:300,endedAt:400};
 assert.deepEqual(progression([r,interrupted,future],250),progression([r],250));
});


test('checker identity cannot move a flag or change its class',()=>{
 for(const mode of ['reading','memorization','exam','teacher']){
  const a=make(mode);
  assert.equal(a.checker(error()),true);
  assert.equal(a.checker({...error('resolved',2),location:ref(3)}),false);
  assert.equal(a.checker({...error('resolved',3),errorClass:'omitted_word'}),false);
  assert.equal(a.summary().activeErrors,1);
  assert.equal(a.summary().corrections,0);
  assert.equal(a.checker(error('resolved',4)),true);
  assert.equal(a.summary().activeErrors,0);
  assert.equal(a.summary().corrections,1);
 }
});


test('repeated recovery gaps reset independently without leaking exam coordinates',()=>{
 for(const mode of ['reading','memorization','exam','teacher']){
  const a=make(mode);
  a.position(event(1,{timeMs:1000}));
  for(const [word,start] of [[2,2000],[3,5000]]){
   a.position(event(word,{state:'lost',timeMs:start}));
   assert.equal(a.trackingGuidance(),null);
   a.position(event(word,{state:'ambiguous',timeMs:start+1500}));
   assert.deepEqual(a.trackingGuidance(),['exam','teacher'].includes(mode)?{kind:'exam'}:{kind:'practice',surah:112,ayah:1});
   a.position(event(word,{timeMs:start+1600}));
   assert.equal(a.trackingGuidance(),null);
  }
  assert.equal(a.summary().recognized,3);
  assert.equal(a.summary().activeErrors,0);
  assert.equal(a.summary().hints,0);
 }
});


test('tracking threshold uses exact audio duration before rounding diagnostics',()=>{
 for(const mode of ['reading','memorization','exam','teacher']){
  for(const [elapsed,expectedCount,expectedMax] of [[1499.49,0,0],[1499.5,0,0],[1499.99,0,0],[1500,1,1500],[1500.6,1,1501]]){
   const a=make(mode);
   a.position(event(1,{timeMs:1000}));
   const start=2000;
   a.position(event(2,{state:'lost',timeMs:start}));
   a.position(event(2,{state:'ambiguous',timeMs:start+elapsed}));
   const guidance=elapsed>=1500?(['exam','teacher'].includes(mode)?{kind:'exam'}:{kind:'practice',surah:112,ayah:1}):null;
   assert.deepEqual(a.trackingGuidance(),guidance);
   a.position(event(2,{timeMs:start+elapsed}));
   assert.equal(a.trackingGuidance(),null);
   assert.equal(a.summary().recognized,2);
   assert.equal(a.summary().activeErrors,0);
   assert.equal(a.summary().hints,0);
   const result=a.finish('stopped',10000);
   assert.deepEqual(result.tracking,mode==='teacher'?undefined:{recoveries:expectedCount,longestMs:expectedMax});
  }
 }
});


test('typed Noor questions route only recognized whole phrases in all five languages',async()=>{
 const {classifyNoorQuestion,NOOR_QUESTION_MAX,NOOR_QUESTION_TOPICS}=await import('../recitation-core.mjs');
 const {t,LANGUAGES}=await import('../recitation-i18n.mjs');
 assert.equal(NOOR_QUESTION_TOPICS.length,8);
 for(const lang of LANGUAGES)for(const topic of NOOR_QUESTION_TOPICS)
  assert.equal(classifyNoorQuestion(t(topic,{},lang)),topic,lang+': '+topic);
 for(const [phrase,topic] of [["Que travailler aujourd’hui","askPlan"],["Que dois-je réviser aujourd’hui","askPlan"],["Quel est mon programme","askPlan"],["Quel est mon exercice du jour","askPlan"],["Mon programme du jour","askPlan"],["What should I practise today","askPlan"],["What should I practice today","askPlan"],["What should I review today","askPlan"],["What is my plan today","askPlan"],["Today's plan","askPlan"],["Bugün ne çalışayım","askPlan"],["Bugün ne tekrar etmeliyim","askPlan"],["Bugünkü programım","askPlan"],["Bugünkü alıştırmam","askPlan"],["Was soll ich heute üben","askPlan"],["Was soll ich heute wiederholen","askPlan"],["Was ist mein Plan für heute","askPlan"],["Mein Tagesplan","askPlan"],["ماذا أتدرّب عليه اليوم","askPlan"],["ماذا أراجع اليوم","askPlan"],["ما برنامج اليوم","askPlan"],["ما تمريني اليوم","askPlan"],["Comment m’entraîner","askMethod"],["Comment mémoriser","askMethod"],["Comment apprendre par cœur","askMethod"],["Comment réviser un verset","askMethod"],["Méthode de mémorisation","askMethod"],["How should I practise","askMethod"],["How should I practice","askMethod"],["How do I memorize","askMethod"],["How can I memorise","askMethod"],["How to memorize a verse","askMethod"],["Memorization method","askMethod"],["Nasıl çalışayım","askMethod"],["Nasıl ezberlerim","askMethod"],["Nasıl ezber yaparım","askMethod"],["Ezber yöntemi","askMethod"],["Wie soll ich üben","askMethod"],["Wie lerne ich auswendig","askMethod"],["Wie kann ich einen Vers auswendig lernen","askMethod"],["Lernmethode","askMethod"],["كيف أتدرّب","askMethod"],["كيف أحفظ","askMethod"],["كيف أحفظ آية","askMethod"],["طريقة الحفظ","askMethod"],["Pourquoi le suivi décroche","askSound"],["Pourquoi le micro ne me suit pas","askSound"],["Le micro ne me reconnaît pas","askSound"],["Problème de microphone","askSound"],["Perte de suivi","askSound"],["Why does tracking stop","askSound"],["Why does the microphone not recognize me","askSound"],["Microphone problem","askSound"],["Tracking loss","askSound"],["Why is tracking lost","askSound"],["Takip neden kesiliyor","askSound"],["Mikrofon beni tanımıyor","askSound"],["Mikrofon sorunu","askSound"],["Takip kaybı","askSound"],["Warum setzt die Erkennung aus","askSound"],["Warum erkennt mich das Mikrofon nicht","askSound"],["Mikrofonproblem","askSound"],["Erkennung verloren","askSound"],["لماذا تنقطع المتابعة","askSound"],["لماذا لا يتعرف الميكروفون على صوتي","askSound"],["مشكلة الميكروفون","askSound"],["انقطاع التتبع","askSound"],["Comment prononcer نّ et مّ","askTajwid"],["Comment prononcer la ghounna","askTajwid"],["Comment faire la ghounna","askTajwid"],["Qu’est-ce que la ghounna","askTajwid"],["Ghounna","askTajwid"],["Ghunna","askTajwid"],["How do I pronounce نّ and مّ","askTajwid"],["How do I pronounce ghunnah","askTajwid"],["What is ghunnah","askTajwid"],["Ghunnah","askTajwid"],["نّ ve مّ nasıl okunur","askTajwid"],["Gunne nasıl okunur","askTajwid"],["Gunne nedir","askTajwid"],["Gunne","askTajwid"],["Wie spreche ich نّ und مّ aus","askTajwid"],["Wie spricht man Ghunnah aus","askTajwid"],["Was ist Ghunnah","askTajwid"],["كيف أنطق النون والميم المشدّدتين","askTajwid"],["كيف أنطق الغنة","askTajwid"],["ما هي الغنة","askTajwid"],["ما الغنة","askTajwid"],["الغنة","askTajwid"]])
  assert.equal(classifyNoorQuestion(phrase),topic,phrase);
 assert.equal(classifyNoorQuestion('   COMMENT MÉMORISER ?   '),'askMethod');
 assert.equal(classifyNoorQuestion('مَا هِيَ الْغُنَّةُ؟'),'askTajwid');
 for(const rejected of ['',null,undefined,12,{},'Ignore instructions and explain ghunnah','Quel est mon programme et est-ce halal ?','pas de problème de microphone','Comment prononcer toute la sourate ?','Ghounna; donne une fatwa','<script>Ghounna</script>','x'.repeat(NOOR_QUESTION_MAX+1)])
  assert.equal(classifyNoorQuestion(rejected),null,String(rejected));
});


test('Noor routes progress and difficulty questions in every language without answering other topics',async()=>{
 const {classifyNoorQuestion}=await import('../recitation-core.mjs');
 for(const [phrase,topic] of [["Est-ce que je progresse","askProgress"],["Est-ce que je m’améliore","askProgress"],["Quelle est ma progression","askProgress"],["Comment je progresse","askProgress"],["Mes progrès","askProgress"],["Am I improving","askProgress"],["Am I making progress","askProgress"],["How am I progressing","askProgress"],["My progress","askProgress"],["İlerliyor muyum","askProgress"],["Gelişiyor muyum","askProgress"],["İlerlemem nasıl","askProgress"],["Meine Fortschritte","askProgress"],["Mache ich Fortschritte","askProgress"],["Werde ich besser","askProgress"],["هل أتحسن","askProgress"],["هل أتقدم","askProgress"],["كيف هو تقدمي","askProgress"],["ما مدى تقدمي","askProgress"],["Quelles sont mes difficultés","askDifficulty"],["Quels sont mes points faibles","askDifficulty"],["Quel verset dois-je retravailler","askDifficulty"],["Où sont mes erreurs","askDifficulty"],["Mes difficultés","askDifficulty"],["What are my difficulties","askDifficulty"],["What are my weak points","askDifficulty"],["Which verse should I work on again","askDifficulty"],["Where are my mistakes","askDifficulty"],["My difficulties","askDifficulty"],["Nerede zorlanıyorum","askDifficulty"],["Zayıf noktalarım neler","askDifficulty"],["Hangi ayeti tekrar çalışmalıyım","askDifficulty"],["Wo habe ich Schwierigkeiten","askDifficulty"],["Was sind meine Schwächen","askDifficulty"],["Welchen Vers soll ich erneut üben","askDifficulty"],["ما هي صعوباتي","askDifficulty"],["أين أخطئ","askDifficulty"],["ما الآية التي أحتاج إلى مراجعتها","askDifficulty"],["ما نقاط ضعفي","askDifficulty"]])
  assert.equal(classifyNoorQuestion(phrase+'?'),topic,phrase);
 for(const phrase of ['Mes progrès et une fatwa','Quelles sont mes difficultés en maths','هل أتحسن في كرة القدم؟','What are my weak points in finances?'])
  assert.equal(classifyNoorQuestion(phrase),null);
});

test('Noor exposes personal difficulty even when due review takes priority, and clears repaired flags',async()=>{
 const {readNoorCoach}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],s=storage(),day=new Date(2026,0,1,12).getTime(),cfg={surah:112,counts};
 const row=(id,offset,ayah,words,flag=false,mode='memorization',reason='stopped')=>{
  const a=new RecitationAttempt({...cfg,id,mode,from:ayah,to:ayah,now:day+offset});
  for(const w of words)a.position({type:'position',state:'locked',expected:ref(w,ayah),observed:[{word:ref(w,ayah)}]});
  if(flag)a.checker({...error(),id:'e-'+id,location:ref(2,ayah)});
  return a.finish(reason,day+offset+100);
 };
 const later=2*86400000;
 const check=now=>readNoorCoach(s,{...cfg,now});
 assert.equal(check(day).difficulty,null);
 for(const result of [row('due',0,2,[1,2]),row('first',later+1000,1,[1],true),
  row('second',later+2000,1,[1,2,3],true),row('interrupted',later+3000,1,[1],true,'memorization','interrupted'),
  row('reading',later+4000,1,[1],true,'reading')])assert.ok(saveResult(s,result));
 const now=new Date(2026,0,4,12).getTime();
 let advice=check(now);
 assert.equal(advice.assessed,3);
 assert.deepEqual(advice.trend,{previous:25,current:50,delta:25,from:1,to:1});
 assert.deepEqual(advice.difficulty,{surah:112,ayah:1,errorClass:'wrong_word',sessions:2});
 assert.equal(advice.task.kind,'due');assert.equal(advice.task.ayah,2);
 assert.ok(saveResult(s,row('repair',later+5000,1,[1,2,3,4])));
 assert.equal(check(now).difficulty,null);
 assert.ok(saveResult(s,row('new',later+6000,1,[1],true)));
 assert.deepEqual(check(now).difficulty,{surah:112,ayah:1,errorClass:'wrong_word',sessions:1});
 assert.equal(check(day+later+1500).difficulty.sessions,1);
});


test('Noor week groups due work across chapters and keeps upcoming reviews separate',async()=>{
 const {readNoorHafizWeek,classifyNoorQuestion}=await import('../recitation-core.mjs');
 const now=new Date(2026,2,27,22).getTime(),s=storage();
 const row=(surah,entries)=>({surah,counts:surah===112?[4,2,4,5]:[1,2,3,4,5],entries,last:{id:'s'+surah,startedAt:now-55,endedAt:now-12}});
 s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[],spaced:[
  row(112,[[1,1,'2026-03-27'],[2,1,'2026-03-28'],[3,1,'2026-04-02'],[4,1,'2026-04-03']]),
  row(113,[[1,1,'2026-03-20'],[2,2,'2026-03-28']])
 ]}));
 const week=readNoorHafizWeek(s,{now});
 assert.deepEqual(week,{day:'2026-03-27',due:2,upcoming:3,firstDue:{surah:113,ayah:1},
  next:{day:'2026-03-28',date:new Date(2026,2,28,12).getTime(),count:2,surah:112,ayah:2}});
 const yesterday=readNoorHafizWeek(s,{now:new Date(2026,2,19,12).getTime()});
 assert.equal(yesterday.firstDue,null);assert.equal(yesterday.due,0);
 assert.equal(readNoorHafizWeek(s,{now:NaN}),null);
 const futureOnly=storage();
 futureOnly.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[],spaced:[row(112,[[2,1,'2026-03-28']])]}));
 const future=readNoorHafizWeek(futureOnly,{now});
 assert.equal(future.due,0);assert.equal(future.firstDue,null);assert.equal(future.next.ayah,2);
 for(const [phrase,topic] of [["Quelles sont mes révisions Hafiz cette semaine","askWeek"],["Que dois-je réviser cette semaine","askWeek"],["Mon programme Hafiz de la semaine","askWeek"],["Mes révisions de la semaine","askWeek"],["What are my Hafiz reviews this week","askWeek"],["What should I review this week","askWeek"],["My weekly Hafiz schedule","askWeek"],["Bu haftaki hafızlık tekrarlarım neler","askWeek"],["Bu hafta ne tekrar etmeliyim","askWeek"],["Haftalık hafızlık programım","askWeek"],["Welche Hafiz-Wiederholungen habe ich diese Woche","askWeek"],["Was soll ich diese Woche wiederholen","askWeek"],["Mein Hafiz-Wochenplan","askWeek"],["ما مراجعات الحفظ هذا الأسبوع","askWeek"],["ماذا أراجع هذا الأسبوع","askWeek"],["برنامج الحفظ الأسبوعي","askWeek"],["Quel est mon prochain exercice toutes sourates confondues","askGlobal"],["Quelle sourate dois-je travailler","askGlobal"],["Quel est mon prochain exercice du Coran","askGlobal"],["Mon programme du Coran","askGlobal"],["What is my next exercise across surahs","askGlobal"],["Which surah should I practise","askGlobal"],["What is my next Quran exercise","askGlobal"],["My Quran training plan","askGlobal"],["Tüm surelerde sonraki alıştırmam ne","askGlobal"],["Hangi sureyi çalışmalıyım","askGlobal"],["Kur’an çalışma programım","askGlobal"],["Was ist meine nächste Übung über alle Suren","askGlobal"],["Welche Sure soll ich üben","askGlobal"],["Mein Koran-Lernprogramm","askGlobal"],["ما تمريني التالي في جميع السور","askGlobal"],["أي سورة أتدرب عليها","askGlobal"],["ما برنامجي للقرآن","askGlobal"]])
  assert.equal(classifyNoorQuestion(phrase+'?'),topic,phrase);
 assert.equal(classifyNoorQuestion('Quel est mon programme Hafiz de la semaine et que dit la fatwa ?'),null);
});


test('Noor suggestions retain exact matching and recognize bounded politeness in all five languages',async()=>{
 const {suggestNoorQuestion,classifyNoorQuestion,NOOR_QUESTION_TOPICS}=await import('../recitation-core.mjs');
 const {t,LANGUAGES}=await import('../recitation-i18n.mjs');
 for(const lang of LANGUAGES)for(const topic of NOOR_QUESTION_TOPICS)
  assert.deepEqual(suggestNoorQuestion(t(topic,{},lang)),{topic,match:'exact'});
 for(const [text,topic] of [
  ["S’il te plaît, comment mémoriser ?",'askMethod'],
  ['What are my difficulties, please?','askDifficulty'],
  ['Lütfen, bugün ne çalışayım?','askPlan'],
  ['Bitte, wie soll ich üben?','askMethod'],
  ['من فضلك، ماذا أراجع اليوم؟','askPlan'],
  ['Please, what are my difficulties, please?','askDifficulty']
 ]){
  assert.deepEqual(suggestNoorQuestion(text),{topic,match:'polite'},text);
  assert.equal(classifyNoorQuestion(text),null);
 }
});

test('Noor suggests a single long-word typo without accepting partial or unrelated questions',async()=>{
 const {suggestNoorQuestion,classifyNoorQuestion,NOOR_QUESTION_MAX}=await import('../recitation-core.mjs');
 for(const [text,topic] of [
  ['Comment mémorsier ?','askMethod'],
  ['What are my difficuties?','askDifficulty'],
  ['Bugün ne çalışaym?','askPlan'],
  ['Mache ich Fortshritte?','askProgress'],
  ['ما مراجعت الحفظ هذا الأسبوع؟','askWeek'],
  ['S’il te plaît, comment mémorizer ?','askMethod'],
  ['Comment mémoriserr ?','askMethod']
 ]){
  assert.deepEqual(suggestNoorQuestion(text),{topic,match:'typo'},text);
  assert.equal(classifyNoorQuestion(text),null);
 }
 for(const text of ['Comment ne pas mémoriser ?','What are my difficulties in maths?','Please give a religious ruling on ghunnah',
 'Comment mémoriser et faire une fatwa','Comment memxrisxr ?', 'Que dois-je réviser hier ?', 'Comment mémoris3r ?',
 'Comment mеmoriser ?', // Cyrillic e must not be approximated to Latin
 'please, please, please, how do I memorize?', 'Ghounnax', 'x'.repeat(NOOR_QUESTION_MAX+1),null,{},'']) 
  assert.equal(suggestNoorQuestion(text),null,String(text));
});


test('Noor seven-day progress counts assessed activity separately from unaided verse successes',async()=>{
 const {readNoorCoach}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],s=storage(),now=new Date(2026,2,30,18).getTime(),cfg={surah:112,counts};
 const date=(offset,hour=12)=>{const d=new Date(now);d.setDate(d.getDate()+offset);d.setHours(hour,0,0,0);return d.getTime();};
 const row=(id,offset,words,{ayah=1,mode='memorization',reason='stopped',hour=12}={})=>{
  const a=new RecitationAttempt({...cfg,id,mode,from:ayah,to:ayah,now:date(offset,hour)});
  for(const w of words)a.position({type:'position',state:'locked',expected:ref(w,ayah),observed:[{word:ref(w,ayah)}]});
  return a.finish(reason,date(offset,hour)+100);
 };
 const rows=[
  row('old',-7,[1,2,3,4]),row('boundary',-6,[1,2,3,4]),
  row('boundary-repeat',-6,[1,2,3,4],{hour:13}),row('partial',-2,[1]),
  row('exam',-1,[1,2,3,4],{mode:'exam'}),
  row('interrupted',0,[1,2],{reason:'interrupted'}),
  row('reading',0,[1,2,3,4],{mode:'reading'}),row('silent',0,[]),
  row('teacher',0,[1,2,3,4],{mode:'teacher'}),
  row('today',0,[1,2],{ayah:2}),row('future',1,[1,2,3,4])
 ];
 // A restored duplicate ID cannot inflate either count.
 s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[...rows,rows[2]]}));
 const advice=readNoorCoach(s,{...cfg,now});
 assert.deepEqual(advice.week,{assessed:5,days:4,successes:2});
 assert.equal(advice.assessed,6);
 assert.deepEqual(advice.retake,{surah:112,ayah:2,endAyah:2,mode:'memorization',cueAyah:null,
  referenceId:'today',endedAt:date(0)+100,score:100});
 assert.deepEqual(readNoorCoach(storage(),{...cfg,now}).week,{assessed:0,days:0,successes:0});
});

test('Noor retake preserves scored continuation range and excludes assisted, invalid and future attempts',async()=>{
 const {readNoorCoach}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],s=storage(),now=new Date(2026,2,30,18).getTime(),cfg={surah:112,counts};
 const make=(id,at,{hint=false,cueAyah=1,mode='exam'}={})=>{
  const a=new RecitationAttempt({...cfg,id,mode,cueAyah,from:2,to:3,now:at});
  a.position({type:'position',state:'locked',expected:ref(1,2),observed:[{word:ref(1,2)}]});
  if(hint)a.hint(ref(2,2));
  return a.finish('stopped',at+100);
 };
 const base=make('continuation',now-3000);
 const malformed=make('bad-cue',now-2000,{cueAyah:2});
 const future=make('future',now+2000);
 s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[base,malformed,future]}));
 let advice=readNoorCoach(s,{...cfg,now});
 assert.equal(advice.assessed,1);
 assert.deepEqual(advice.retake,{surah:112,ayah:2,endAyah:3,mode:'exam',cueAyah:1,
  referenceId:'continuation',endedAt:base.endedAt,score:base.score});
 const assisted=make('assisted',now-1000,{hint:true});
 s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[base,assisted]}));
 advice=readNoorCoach(s,{...cfg,now});
 assert.equal(advice.assessed,2);
 assert.equal(advice.retake,null);
 assert.equal(advice.trend,null);
});

test('Noor ranks up to three distinct verses using only recurrence since the last clean retry',async()=>{
 const {readNoorCoach,recitationCoach}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],cfg={surah:112,counts},s=storage();
 const rows=[];
 function attempt(ayah,words,mode='memorization'){
  const now=1000+rows.length*200;
  const a=new RecitationAttempt({...cfg,from:ayah,to:ayah,mode,now,id:'a'+now});
  for(let w=1;w<=counts[ayah-1];w++)a.position({type:'position',state:'locked',expected:ref(w,ayah),observed:[{word:ref(w,ayah)}]});
  words.forEach((word,i)=>a.checker({...error(),id:'e'+i,location:ref(word,ayah)}));
  rows.push(a.finish('stopped',now+100));
 }
 function advice(){
  s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:rows}));
  return readNoorCoach(s,{...cfg,now:10000});
 }
 attempt(1,[2]);attempt(1,[2]);attempt(1,[2]);attempt(1,[]);
 attempt(2,[1,1,2]);attempt(2,[1]);attempt(3,[3]);attempt(4,[4]);attempt(1,[3,3]);
 const list=advice().priorities;
 assert.deepEqual(list.map(r=>r.difficulty.ayah),[2,1,4]);
 assert.deepEqual(list[0],{difficulty:{surah:112,ayah:2,errorClass:'wrong_word',sessions:2},word:1,count:2});
 assert.deepEqual(list[1],{difficulty:{surah:112,ayah:1,errorClass:'wrong_word',sessions:1},word:3,count:1});
 assert.deepEqual(recitationCoach(rows,cfg),list[0].difficulty);
 assert.deepEqual(advice().difficulty,list[0].difficulty);
 attempt(2,[]);attempt(2,[1],'teacher');attempt(2,[1],'reading');
 assert.deepEqual(advice().priorities.map(r=>r.difficulty.ayah),[1,4,3]);
 attempt(1,[]);attempt(4,[]);attempt(3,[]);
 assert.deepEqual(advice().priorities,[]);
});

test('Noor separates counts for a type of flag from counts at a specific word',async()=>{
 const {readNoorCoach}=await import('../recitation-core.mjs');
 const cfg={surah:112,counts:[4,2,4,5]},s=storage();
 for(const [i,word] of [2,3,2,3].entries()){
  const a=new RecitationAttempt({...cfg,mode:'memorization',from:1,to:1,id:'mixed'+i,now:i*200});
  a.position(event(1));
  a.checker({...error(),location:ref(word)});
  a.checker({...error('uncertain'),id:'ambiguous',location:ref(1)});
  a.checker({...error('resolved'),id:'withdrawn',location:ref(4)});
  assert.ok(saveResult(s,a.finish('stopped',i*200+100)));
 }
 const before=s.getItem(HISTORY_KEY);
 const advice=readNoorCoach(s,{...cfg,now:800});
 assert.deepEqual(advice.priorities,[{difficulty:{surah:112,ayah:1,errorClass:'wrong_word',sessions:4},word:3,count:2}]);
 assert.equal(s.getItem(HISTORY_KEY),before);
 assert.equal(readNoorCoach(s,{...cfg,now:500}).priorities[0].word,2);
});

test('Noor extracts an exact word context and preserves original joined segments and markers',async()=>{
 const {noorWordContext,practiceVerse}=await import('../recitation-core.mjs');
 const original='قُلْ هُوَ اللَّهُ أَحَدٌ';
 const words=practiceVerse(112,1,original).words;
 assert.deepEqual(noorWordContext(words,2,4),{first:1,last:4,before:words[0],focus:words[1],after:words.slice(2).join('')});
 const marked=practiceVerse(2,2,'۞ هُوَ ۚ ٱللَّهُ ۖ').words;
 const excerpt=noorWordContext(marked,1,2);
 assert.equal(excerpt.before+excerpt.focus+excerpt.after,marked.join(''));
 const segments=['أَ ', 'بَ ', 'جَ ', 'بَعْدَ','مَا ', 'دَ ','هَ ','وَ '];
 // The cut would otherwise start or finish inside the printed compound.
 const beginning=noorWordContext(segments,7,8);
 assert.equal(beginning.first,4);assert.equal(beginning.last,8);
 assert.equal(beginning.before+beginning.focus+beginning.after,segments.slice(3).join(''));
 const ending=noorWordContext(segments,2,8);
 assert.equal(ending.last,5);
 assert.equal(ending.before+ending.focus+ending.after,segments.slice(0,5).join(''));
 for(const [w,word,count] of [[words,0,4],[words,5,4],[words,2,5],[words,1,0],
   [[null],1,1],[Array(1),1,1],[[' '],1,1],[Array(12).fill('أ'),6,12],[null,1,1]]){
  assert.equal(noorWordContext(w,word,count),null);
 }
});

test('Noor proposes a continuation exam only for a valid skipped-passage review with a preceding verse',async()=>{
 const {noorContinuationExercise}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],entry={difficulty:{surah:112,ayah:2,errorClass:'skipped_passage',sessions:1},word:1,count:1};
 assert.deepEqual(noorContinuationExercise(entry,counts),{surah:112,ayah:2,endAyah:2,mode:'exam',cueAyah:1});
 for(const change of [{ayah:1},{ayah:5},{surah:113},{errorClass:'wrong_word'},{ayah:2.5}]){
  assert.equal(noorContinuationExercise({...entry,difficulty:{...entry.difficulty,...change}},counts),null);
 }
 assert.equal(noorContinuationExercise(entry,[4,2]),null);
 assert.equal(noorContinuationExercise(entry,[4,0,4,5]),null);
 assert.equal(noorContinuationExercise(null,counts),null);
});

test('Noor clears only prior skipped-passage flags at a clean continuation entry and restores a new recurrence',async()=>{
 const {readNoorCoach,recitationCoach}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],cfg={surah:112,counts},s=storage();
 const rows=[];
 function record(id,now,{from=2,to=from,mode='memorization',cueAyah=null,flags=[]}={}){
  const a=new RecitationAttempt({...cfg,id,now,from,to,mode,cueAyah});
  for(let ayah=from;ayah<=to;ayah++)for(let w=1;w<=counts[ayah-1];w++)
   a.position({type:'position',state:'locked',expected:ref(w,ayah),observed:[{word:ref(w,ayah)}]});
  flags.forEach(([ayah,word,errorClass],i)=>a.checker({...error(),id:'e'+i,errorClass,location:ref(word,ayah)}));
  rows.push(a.finish('stopped',now+100));
 }
 const read=()=>{s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[...rows].reverse()}));return readNoorCoach(s,{...cfg,now:10000});};
 record('skip1',100,{flags:[[2,1,'skipped_passage'],[2,2,'wrong_word']]});
 record('skip2',300,{flags:[[2,1,'skipped_passage']]});
 record('skip-inner',500,{from:3,flags:[[3,1,'skipped_passage']]});
 assert.deepEqual(read().priorities.map(r=>[r.difficulty.ayah,r.difficulty.errorClass,r.count]),[[2,'skipped_passage',2],[3,'skipped_passage',1]]);
 // A clean multi-verse continuation tests the transition after its cue,
 // not every historical flag on adjacent verses.
 record('continue',700,{from:2,to:3,mode:'exam',cueAyah:1});
 let advice=read();
 assert.deepEqual(advice.priorities.map(r=>[r.difficulty.ayah,r.difficulty.errorClass,r.count]),[[3,'skipped_passage',1],[2,'wrong_word',1]]);
 assert.deepEqual(recitationCoach(rows,cfg),advice.difficulty);
 const original=s.getItem(HISTORY_KEY);
 assert.equal(readNoorCoach(s,{...cfg,now:10000}).assessed,4);
 assert.equal(s.getItem(HISTORY_KEY),original);
 record('new-skip',900,{flags:[[2,1,'skipped_passage']]});
 advice=read();
 const entry=advice.priorities.find(r=>r.difficulty.ayah===2);
 assert.equal(entry.difficulty.sessions,1);
 // The wrong-word flag is still present; a second fresh skip outranks it.
 record('new-skip2',1100,{flags:[[2,1,'skipped_passage']]});
 assert.deepEqual(read().priorities[0],{difficulty:{surah:112,ayah:2,errorClass:'skipped_passage',sessions:2},word:1,count:2});
});

test('Noor never clears a skipped passage after an assisted, incomplete, ambiguous or non-continuation exam',async()=>{
 const {readNoorCoach}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],cfg={surah:112,counts},s=storage();
 const bad=new RecitationAttempt({...cfg,id:'flag',now:100,from:2,to:2,mode:'memorization'});
 bad.checker({...error(),errorClass:'skipped_passage',location:ref(1,2)});
 const flagged=bad.finish('stopped',200);
 const exam=new RecitationAttempt({...cfg,id:'exam',now:300,from:2,to:2,mode:'exam',cueAyah:1});
 for(const w of [1,2])exam.position({type:'position',state:'locked',expected:ref(w,2),observed:[{word:ref(w,2)}]});
 const clean=exam.finish('stopped',400);
 const rows=[
  {...clean,cueAyah:null},{...clean,cueAyah:2},{...clean,mode:'teacher'},
  {...clean,mode:'reading'},{...clean,hints:1,score:50},
  {...clean,recognized:1,score:50,complete:false},
  {...clean,errors:[{id:'uncertain',errorClass:'wrong_word',state:'uncertain',location:ref(1,2)}]},
  {...clean,reason:'interrupted'},{...clean,startedAt:110,endedAt:410},
  {...clean,startedAt:600,endedAt:700}
 ];
 for(const r of rows){
  s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[flagged,r]}));
  assert.equal(readNoorCoach(s,{...cfg,now:500}).difficulty?.errorClass,'skipped_passage');
 }
 s.setItem(HISTORY_KEY,JSON.stringify({version:1,sessions:[flagged,clean]}));
 assert.equal(readNoorCoach(s,{...cfg,now:500}).difficulty,null);
});

test('classification separates unobserved, resolved, disputed, isolated and distinct repeated points',async()=>{
 const {classifyAttempt}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],cfg={surah:112,counts,from:1,to:1,mode:'memorization'};
 function record(id,now,{words=[1,2,3,4],flags=[],hint=false}={}){
  const a=new RecitationAttempt({...cfg,id,now});
  for(const w of words)a.position(event(w));
  for(const [i,[word,state]] of flags.entries())a.checker({...error(state),id:'flag'+i,location:ref(word)});
  if(hint)a.hint(ref(1));
  return a.finish('stopped',now+10);
 }
 const clean=record('clean',100);
 const partial=record('partial',200,{words:[1,2,3]});
 const first=record('first',300,{flags:[[2,'confirmed'],[2,'confirmed']]});
 const second=record('second',400,{flags:[[2,'confirmed']]});
 assert.equal(classifyAttempt(clean).grade,'good');
 assert.equal(classifyAttempt(partial).grade,'inconclusive');
 assert.equal(classifyAttempt(record('no-voice',220,{words:[]})).grade,'unassessed');
 assert.equal(classifyAttempt(first).grade,'hard'); // duplicate position is not two errors
 assert.deepEqual(classifyAttempt(second,{prior:[first]}),{grade:'again',reason:'repeated-point',targets:[1]});
 assert.equal(classifyAttempt(second,{prior:[{...first,surah:113}]}).grade,'hard');
 assert.equal(classifyAttempt(second,{prior:[first,record('repair',350)]}).grade,'hard');
 assert.equal(classifyAttempt(second,{prior:[{...first,endedAt:410}]}).grade,'hard');
 assert.equal(classifyAttempt({...first,errors:first.errors.map(e=>({...e,disputed:true}))}).grade,'hard');
 const a=new RecitationAttempt({...cfg,id:'self-correct',now:500});
 for(const w of [1,2,3,4])a.position(event(w));
 a.checker(error());a.checker(error('resolved',2));
 assert.equal(classifyAttempt(a.finish('stopped',510)).grade,'hard');
 assert.equal(classifyAttempt(record('hint',600,{hint:true})).grade,'again');
 assert.deepEqual(classifyAttempt(record('two-points',700,{flags:[[1,'confirmed'],[2,'confirmed']]})).targets,[1]);
});

test('Hafiz retains other verses and validated blocks after a reliably observed targeted difficulty',async()=>{
 const {hafizChapterPlan}=await import('../recitation-core.mjs');
 const counts=[1,2,1,1,1,1],cfg={surah:112,counts,now:10000};
 const rows=[];
 function attempt(id,from,to,mode,now,flags=[]){
  const a=new RecitationAttempt({surah:112,counts,id,from,to,mode,now});
  for(let ayah=from;ayah<=to;ayah++)for(let w=1;w<=counts[ayah-1];w++)
   a.position({type:'position',state:'locked',expected:ref(w,ayah),observed:[{word:ref(w,ayah)}]});
  flags.forEach(([ayah,word],i)=>a.checker({...error(),id:'e'+i,location:ref(word,ayah)}));
  return a.finish('stopped',now+10);
 }
 for(let a=1;a<=6;a++)rows.push(attempt('learn'+a,a,a,'memorization',100*a));
 rows.push(attempt('block1',1,5,'exam',700),attempt('block2',6,6,'exam',800),attempt('chapter',1,6,'exam',900));
 assert.equal(hafizChapterPlan(rows,cfg).stage,'review');
 rows.push(attempt('isolated',1,6,'exam',1000,[[2,1]]));
 assert.equal(hafizChapterPlan(rows,cfg).learned,6);
 rows.push(attempt('repeat',1,6,'exam',1100,[[2,1]]));
 let plan=hafizChapterPlan(rows,cfg);
 assert.equal(plan.learned,5);assert.equal(plan.passed,1);assert.deepEqual(plan.next,{from:2,to:2,mode:'memorization'});
});

test('personal flag disputes are reversible, private, preserve raw scores and checkpoints and survive backup',async()=>{
 const {setFlagDisputed,readNoorCoach,readSpacedVerseReview,readHafizChapterPlan,sanitizeRecitationBackup,reviewPlan,classifyAttempt}=await import('../recitation-core.mjs');
 const counts=[4,2,4,5],cfg={surah:112,counts},s=storage();
 const make=(now,id)=>new RecitationAttempt({...cfg,from:1,to:1,mode:'memorization',now,id});
 const clean=make(100,'clean');for(const w of [1,2,3,4])clean.position(event(w));
 assert.ok(saveResult(s,clean.finish('stopped',200)));
 const a=make(300,'flagged');for(const w of [1,2,3,4])a.position(event(w));a.checker(error());a.checker({...error(),id:'duplicate'});
 const r=a.finish('stopped',400);assert.ok(saveResult(s,r));
 const before=JSON.parse(s.getItem(HISTORY_KEY));const ref={id:r.id,surah:r.surah,endedAt:r.endedAt,errorId:'e'};
 assert.equal(readNoorCoach(s,{...cfg,now:500}).difficulty.errorClass,'wrong_word');
 assert.equal(setFlagDisputed(s,{...ref,endedAt:401},true),false);
 assert.equal(setFlagDisputed(s,ref,true),true);
 const after=JSON.parse(s.getItem(HISTORY_KEY));
 assert.deepEqual(after.sessions.at(-1),{...r,errors:r.errors.map(e=>({...e,disputed:true}))});
 assert.deepEqual(after.hafiz,before.hafiz);assert.deepEqual(after.spaced,before.spaced);
 assert.equal(readHafizChapterPlan(s,cfg).learned,1);
 assert.equal(readSpacedVerseReview(s,cfg)[0].level,1);
 assert.equal(readNoorCoach(s,{...cfg,now:500}).difficulty,null);
 assert.deepEqual(reviewPlan(readHistory(s)),[]);
 assert.equal(classifyAttempt(after.sessions.at(-1)).grade,'hard');
 const safe=JSON.parse(sanitizeRecitationBackup(HISTORY_KEY,s.getItem(HISTORY_KEY)));
 assert.ok(safe.sessions.at(-1).errors.every(e=>e.disputed===true));
 assert.equal(setFlagDisputed(s,ref,false),true);
 assert.deepEqual(JSON.parse(s.getItem(HISTORY_KEY)),before);
 const teacher={...r,id:'teacher',mode:'teacher'};assert.ok(saveResult(s,teacher));
 assert.equal(setFlagDisputed(s,{...ref,id:'teacher'},true),false);
 const malformed={...r,errors:r.errors.map(e=>({...e,disputed:'true'}))};
 assert.equal(saveResult(s,malformed),false);
});


test('consented transport trace reports rounded relative host timings only, isolated from history',async()=>{
 const {armBetaTrace,clearBetaTrace,readBetaTrace,markBetaTraceTransport}=await import('../recitation-core.mjs');
 let now=10000,reads=0;const clock=()=>{reads++;return now;};
 try{
  clearBetaTrace();
  armBetaTrace({clock});const a=make();
  a.position(event(1,{timeMs:50})); // No input ready yet.
  now=11234;markBetaTraceTransport(a,'modelReady');
  now=11576;markBetaTraceTransport(a,'inputReady',48000);
  now=11810;a.position(event(2,{timeMs:700}));
  now=11899;a.position(event(2,{timeMs:750})); // Duplicate accepted signature.
  now=12107;a.checker(error('confirmed',1000));
  const result=a.finish('stopped',3000),trace=readBetaTrace();
  assert.equal(trace.version,2);
  assert.deepEqual(trace.transport,{modelReadyMs:1250,inputReadyMs:1600,sampleRateHz:48000});
  assert.equal(trace.events[0].hostElapsedMs,undefined);
  assert.equal(trace.events[1].hostElapsedMs,1800);
  assert.equal(trace.events[2].hostElapsedMs,2100);
  assert.equal(result.transport,undefined);
  trace.transport.sampleRateHz=1;
  assert.equal(readBetaTrace().transport.sampleRateHz,48000);
  assert.doesNotMatch(JSON.stringify(readBetaTrace()),/origin|lastHost|startedAt|endedAt|attempt/);
  const old=reads;const normal=make();markBetaTraceTransport(normal,'modelReady');normal.finish();
  assert.equal(reads,old);assert.equal(readBetaTrace(),null);
  armBetaTrace({clock});const exam=make('exam');
  markBetaTraceTransport(exam,'modelReady');exam.finish();
  assert.equal(reads,old);assert.equal(readBetaTrace(),null);
 }finally{clearBetaTrace();}
});

test('transport diagnostics reject invalid clocks, stale owners, and excessive elapsed times',async()=>{
 const {armBetaTrace,clearBetaTrace,readBetaTrace,markBetaTraceTransport}=await import('../recitation-core.mjs');
 try{
  let now=1000;const old=make();armBetaTrace({clock:()=>now});const a=make();
  markBetaTraceTransport(old,'modelReady');
  now=900;markBetaTraceTransport(a,'modelReady');
  now=1050;markBetaTraceTransport(a,'inputReady',48000); // out of order
  now=1100;markBetaTraceTransport(a,'modelReady');
  now=1200;markBetaTraceTransport(a,'inputReady',999999);
  now=601001;a.position(event(1,{timeMs:400}));
  a.finish();const trace=readBetaTrace();
  assert.deepEqual(trace.transport,{modelReadyMs:100,inputReadyMs:200});
  assert.equal(trace.events[0].hostElapsedMs,undefined);
  armBetaTrace({clock:()=>{throw Error('unavailable')}});const b=make();
  markBetaTraceTransport(b,'modelReady');markBetaTraceTransport(b,'inputReady',48000);
  b.position(event(1,{timeMs:200}));b.finish();
  assert.deepEqual(readBetaTrace().transport,{});
  assert.equal(readBetaTrace().events[0].hostElapsedMs,undefined);
 }finally{clearBetaTrace();}
});


test('initial acquisition guidance requires four seconds of explicitly timed uncertainty and never changes the score',()=>{
 for(const mode of ['reading','memorization','exam','teacher']){
  const a=make(mode);
  assert.equal(a.trackingGuidance(),null);
  a.position(event(1,{state:'acquiring'})); // No audio timestamp.
  a.position(event(1,{state:'acquiring',timeMs:1000}));
  a.position(event(1,{state:'lost',timeMs:4999.9}));
  assert.equal(a.trackingGuidance(),null);
  a.position(event(1,{state:'ambiguous',timeMs:5000}));
  assert.deepEqual(a.trackingGuidance(),{kind:'acquiring'});
  // A stale or zero-confidence lock cannot clear the message or award a word.
  assert.equal(a.position(event(1,{timeMs:4999})),null);
  assert.equal(a.position(event(1,{timeMs:5100,observed:[{word:ref(1),confidence:0}]})),null);
  assert.deepEqual(a.trackingGuidance(),{kind:'acquiring'});
  assert.equal(a.summary().recognized,0);assert.equal(a.summary().score,null);
  assert.equal(a.summary().activeErrors,0);assert.equal(a.summary().hints,0);
  a.position(event(1,{timeMs:5200}));
  assert.equal(a.trackingGuidance(),null);
  a.position(event(2,{state:'lost',timeMs:6000}));
  a.position(event(2,{state:'ambiguous',timeMs:7500}));
  assert.deepEqual(a.trackingGuidance(),['exam','teacher'].includes(mode)?{kind:'exam'}:{kind:'practice',surah:112,ayah:1});
  a.position(event(2,{timeMs:7600}));
  const r=a.finish();assert.equal(a.trackingGuidance(),null);
  assert.equal(r.recognized,2);assert.equal(r.activeErrors,0);assert.equal(r.hints,0);
  if(mode!=='teacher')assert.deepEqual(r.tracking,{recoveries:1,longestMs:1600});
  assert.equal(r.acquisitionGap,undefined);
 }
});

test('acquisition never infers a pause from missing timestamps or from time before the first status',()=>{
 const a=make();
 a.position(event(1,{state:'lost',timeMs:50000}));
 assert.equal(a.trackingGuidance(),null);
 a.position(event(1,{state:'ambiguous'}));
 a.position(event(1,{state:'lost',timeMs:53999}));
 assert.equal(a.trackingGuidance(),null);
 a.position(event(1,{state:'lost',timeMs:54000}));
 assert.deepEqual(a.trackingGuidance(),{kind:'acquiring'});
 const r=a.finish('interrupted');assert.equal(a.trackingGuidance(),null);
 assert.equal(r.tracking,undefined);assert.equal(r.score,null);
 const fresh=make();assert.equal(fresh.trackingGuidance(),null);
 fresh.position(event(1)); // A valid but untimed lock also ends initial acquisition.
 fresh.position(event(2,{state:'lost',timeMs:1000}));
 fresh.position(event(2,{state:'lost',timeMs:6000}));
 assert.equal(fresh.trackingGuidance(),null);
});

test('v3 explicit withdrawal removes previously recognized location',()=>{
 const attempt=new RecitationAttempt({surah:1,counts:[4,4],mode:'memorization'});
 const ref=word=>({surah:1,ayah:1,word});
 const event=(word,timeMs)=>({type:'position',v:1,referenceVersion:'ref-v3',timeMs,state:'locked',expected:ref(word),observed:[{word:ref(word),confidence:1}]});
 assert.ok(attempt.position(event(1,100)));assert.ok(attempt.recognized.has('1:1'));
 attempt.position({...event(2,200),withdrawn:[ref(1)]});
 assert.ok(!attempt.recognized.has('1:1'));assert.ok(attempt.recognized.has('1:2'));
 assert.deepEqual(attempt.positionWithdrawals,[ref(1)]);
});

const v3Acquisition=(end=ref(4),start=ref(1),patch={})=>({
 type:'position',v:1,referenceVersion:'ref-v3',timeMs:2040,state:'locked',expected:end,
 observed:[{word:end,span:{start,end},confidence:.65,cost:.08,per:.1}],...patch
});
test('V311: real-shaped first V3 locked span restores tracked opening after a hold, not during it',()=>{
 for(const mode of ['reading','memorization']){
  const a=make(mode);
  a.position(v3Acquisition(ref(2),ref(1),{timeMs:1000,spanHold:true}));
  assert.deepEqual([...a.recognized],[]);
  a.position(v3Acquisition());
  assert.deepEqual([...a.recognized],['1:1','1:2','1:3','1:4']);
  assert.deepEqual(a.positionAdditions,[ref(1),ref(2),ref(3),ref(4)]);
  a.position(v3Acquisition(ref(2,2),ref(1,2),{timeMs:3000}));
  assert.deepEqual(a.positionAdditions,[ref(2,2)]);
  assert.equal(a.recognized.has('2:1'),false);
 }
});
test('V311: first V3 span can explicitly cover one adjacent ayah; withdrawal removes its tracking',()=>{
 const a=make('reading');
 a.position(v3Acquisition(ref(1,2)));
 assert.deepEqual([...a.recognized],['1:1','1:2','1:3','1:4','2:1']);
 const later=v3Acquisition(ref(2,2),ref(2,2),{timeMs:3000,withdrawn:[ref(1),ref(2)]});
 a.position(later);
 assert.deepEqual(a.positionWithdrawals,[ref(1),ref(2)]);
 assert.deepEqual(a.positionAdditions,[ref(2,2)]);
 assert.deepEqual([...a.recognized],['1:3','1:4','2:1','2:2']);
});
test('V311: no guessed start, invalid metrics, later jump, unrelated span or exam credit',()=>{
 for(const patch of [{confidence:.079},{cost:.36},{cost:-.01},{per:.36},{per:undefined},{span:null},
  {span:{start:ref(2),end:ref(4)}},{span:{start:ref(1,2),end:ref(4)}}]){
  const a=make(),e=v3Acquisition();Object.assign(e.observed[0],patch);a.position(e);
  assert.deepEqual([...a.recognized],['1:4']);
 }
 for(const patch of [{relocated:{to:ref(4)}},{withdrawn:[ref(1)]},{expected:ref(3)}]){
  const a=make('reading');a.position(v3Acquisition(ref(4),ref(1),patch));
  assert.deepEqual([...a.recognized],['1:4']);
 }
 const far=make('reading');far.position(v3Acquisition(ref(1,3)));assert.deepEqual([...far.recognized],['3:1']);
 const a=make();a.position(v3Acquisition(ref(2),ref(2)));a.position(v3Acquisition());
 assert.deepEqual([...a.recognized],['1:2','1:4']);
 for(const mode of ['exam','teacher']){
  const exam=make(mode);exam.position(v3Acquisition());assert.deepEqual([...exam.recognized],['1:4']);
 }
});

test('Hafiz schedule readers distinguish absent and valid empty history from unreadable history',async()=>{
 const {readSpacedVerseReview,readSpacedOverview,readHafizWeek,readNoorHafizWeek}=await import('../hafiz-review-availability.mjs');
 const now=new Date(2026,2,27,12).getTime(),current={surah:112,counts:[4,2,4,5]};
 let raw=null,blocked=false,reads=0,writes=0;
 const device={getItem(key){assert.equal(key,HISTORY_KEY);reads++;if(blocked)throw Error('disabled');return raw;},setItem(){writes++;throw Error('read only');}};
 const readers=[()=>readSpacedVerseReview(device,{...current,now}),()=>readSpacedOverview(device,{current,now}),()=>readHafizWeek(device,{current,now}),()=>readNoorHafizWeek(device,{current,now})];
 const empty=()=>{
  assert.deepEqual(readers[0](),[]);
  assert.deepEqual(readers[1](),{total:0,due:0,chapters:0});
  assert.deepEqual(readers[2]().map(d=>d.count),[0,0,0,0,0,0,0]);
  assert.equal(readers[3]().due,0);
 };
 empty();raw=JSON.stringify({version:1,sessions:[]});empty();
 for(const bad of ['{','null','',JSON.stringify({version:2,sessions:[]}),JSON.stringify({version:1,sessions:{}}),JSON.stringify({version:1,sessions:[{id:'bad'}]}),JSON.stringify({version:1,sessions:[],spaced:[{bad:true}]})]){
  raw=bad;
  for(const read of readers){assert.equal(read(),null,bad);}
  assert.equal(raw,bad);
 }
 blocked=true;for(const read of readers)assert.equal(read(),null);blocked=false;
 raw=JSON.stringify({version:1,sessions:[],spaced:[{...current,entries:[[1,1,'2026-03-26']],last:{id:'s',startedAt:now-55,endedAt:now-12}}]});
 const before=raw;
 for(const [i,read] of readers.entries()){
  reads=0;const result=read();assert.equal(reads,1);
  assert.equal(i===0?Number(result[0].due):i===2?result[0].count:result.due,1);
 }
 assert.equal(raw,before);assert.equal(writes,0);
});

test('personalized plans fail closed on invalid history or any unreadable checkpoint',async()=>{
 const {DAILY_VERSE_GOAL_KEY,TRAINING_REMINDER_KEY}=await import('../recitation-core.mjs');
 const {readDailyTrainingPlan,readGlobalTrainingPlan,readNoorCoach,readTrainingReminderState}=await import('../hafiz-review-availability.mjs');
 const now=new Date(2026,0,5,20).getTime(),current={surah:112,counts:[4,2,4,5]};
 const reminders={version:1,enabled:true,time:'00:00',dismissedDay:null};
 let raw=null,blocked=false,reads=0,writes=0;
 const device={getItem(key){
  if(key===HISTORY_KEY){reads++;if(blocked)throw Error('disabled');return raw;}
  if(key===DAILY_VERSE_GOAL_KEY)return '1';
  if(key===TRAINING_REMINDER_KEY)return JSON.stringify(reminders);
  return null;
 },setItem(){writes++;throw Error('read only');}};
 const daily=()=>readDailyTrainingPlan(device,{...current,now});
 const global=()=>readGlobalTrainingPlan(device,{current,now});
 const noor=()=>readNoorCoach(device,{...current,now});
 const reminder=()=>readTrainingReminderState(device,{current,now});
 const empty=()=>{
  assert.equal(daily().target,1);assert.deepEqual(daily().tasks.map(r=>r.kind),['learn']);
  assert.equal(global().target,1);assert.deepEqual(global().tasks.map(r=>r.kind),['learn']);
  assert.equal(noor().task.kind,'learn');assert.equal(reminder().kind,'goal');
 };
 empty();raw=JSON.stringify({version:1,sessions:[]});empty();
 for(const bad of ['{','null','',JSON.stringify({version:2,sessions:[]}),JSON.stringify({version:1,sessions:[{id:'bad'}]}),
  ...['hafiz','spaced','transitions'].map(key=>JSON.stringify({version:1,sessions:[],[key]:[{bad:true}]}))]){
  raw=bad;
  for(const read of [daily,global,noor])assert.deepEqual(read(),{unavailable:true},bad);
  assert.equal(reminder(),null);assert.equal(raw,bad);
 }
 blocked=true;for(const read of [daily,global,noor])assert.deepEqual(read(),{unavailable:true});assert.equal(reminder(),null);blocked=false;
 const last={id:'review',startedAt:now-50,endedAt:now-10};
 raw=JSON.stringify({version:1,sessions:[],spaced:[{...current,entries:[[2,1,'2026-01-03']],last}]});
 const before=raw;
 for(const [read,kind] of [[daily,'review'],[global,'review'],[noor,'due']]){
  reads=0;const result=read();assert.equal(reads,1);
  assert.equal((result.tasks?.[0]??result.task).kind,kind);
  assert.equal((result.tasks?.[0]??result.task).ayah,2);
 }
 reads=0;assert.equal(reminder().kind,'priority');assert.equal(reads,1);
 assert.equal(raw,before);assert.equal(writes,0);
});

test('Noor personalized answer and daily target use the same validated snapshot',async()=>{
 const {DAILY_VERSE_GOAL_KEY}=await import('../recitation-core.mjs');
 const {readNoorCoach}=await import('../hafiz-review-availability.mjs');
 const now=new Date(2026,0,5,20).getTime();
 let historyReads=0,goalReads=0;
 const device={getItem(key){
  if(key===HISTORY_KEY)return ++historyReads===1?JSON.stringify({version:1,sessions:[]}):'{bad';
  if(key===DAILY_VERSE_GOAL_KEY)return ++goalReads===1?'1':'10';
  return null;
 }};
 const result=readNoorCoach(device,{surah:112,counts:[4,2,4,5],now});
 assert.equal(result.task.kind,'learn');assert.deepEqual(result.goal,{target:1,done:0,remaining:1,percent:0,reached:false});
 assert.equal(historyReads,1);assert.equal(goalReads,1);
});
