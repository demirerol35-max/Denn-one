import test from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY,RecitationAttempt} from '../recitation-core.mjs';
import * as review from '../hafiz-review-availability.mjs';
import * as planner from '../hafiz-session-planner.mjs';
import * as ui from '../recitation-review-ui.mjs';

const now=new Date(2026,0,5,12).getTime(),surah=112,counts=[4,2,4,5],current={surah,counts};
function attempt(id,{ayah=2,to=ayah,mode='memorization',cueAyah=null,words=Infinity,hint=false,reason='stopped',
 endedAt=now-1000,reference=counts,error=null,word=2}={}){
 const a=new RecitationAttempt({id,surah,counts:reference,from:ayah,to,mode,cueAyah,now:endedAt-100});
 for(let v=ayah;v<=to;v++)for(let w=1;w<=reference[v-1]&&words>0;w++,words--){
  const ref={surah,ayah:v,word:w};
  a.position({type:'position',state:'locked',expected:ref,observed:[{word:ref}]});
 }
 if(error)a.checker({type:'checker',id:'flag',errorClass:error,state:'confirmed',location:{surah,ayah,word},timeMs:1});
 if(hint)a.hint({surah,ayah,word:1});
 return a.finish(reason,endedAt);
}
const device=sessions=>({getItem:key=>key===HISTORY_KEY?JSON.stringify({version:1,sessions}):null,setItem(){throw Error('read only');}});
const flagged=(error='wrong_word',ayah=2)=>[attempt('old1',{error,ayah,endedAt:now-3000}),attempt('old2',{error,ayah,endedAt:now-1000})];
const entryFor=rows=>review.readNoorCoach(device(rows),{...current,now}).priorities[0];
function begin(rows=flagged(),kind='verse'){
 return review.beginTargetedPractice(device(rows),{current,entry:entryFor(rows),kind,now});
}
const follow=(prepared,rows,options={})=>review.readTargetedPracticeFollowup(device(rows),prepared,{current,now:now+1000,...options});
test('targeted preparation revalidates the live priority, distinguishes words from verse anchors and never writes',()=>{
 const rows=flagged(),entry=entryFor(rows),prepared=begin(rows);
 assert.deepEqual(prepared.exercise,{kind:'word',surah,ayah:2,endAyah:2,mode:'memorization',word:2});
 assert.equal(begin(flagged('added_word')).exercise.kind,'verse');
 assert.equal(begin(flagged('skipped_passage')).exercise.kind,'verse');
 assert.deepEqual(begin(flagged('skipped_passage'),'transition').exercise,{kind:'transition',surah,ayah:2,endAyah:2,mode:'exam',cueAyah:1});
 assert.equal(begin(flagged('skipped_passage',1),'transition'),null);
 assert.equal(begin(rows,'transition'),null);
 assert.equal(review.beginTargetedPractice(device([...rows,attempt('clean',{endedAt:now-100})]),{current,entry,now}),null);
 assert.equal(review.beginTargetedPractice(device(rows),{current:{surah,counts:[4,3,4,5]},entry,now}),null);
});
test('only a new compatible record since preparation can produce an outcome',()=>{
 const rows=flagged(),prepared=begin(rows);
 const unrelated=[attempt('old1',{endedAt:now+500}),attempt('old-start',{endedAt:now+50}),attempt('exam',{mode:'exam',endedAt:now+500}),
  attempt('other-range',{to:3,endedAt:now+500}),attempt('bad-count',{reference:[4,3,4,5],endedAt:now+500}),
  attempt('future',{endedAt:now+2000}),attempt('reading',{mode:'reading',endedAt:now+500})];
 assert.deepEqual(follow(prepared,[...rows,...unrelated]),{outcome:'waiting'});
 assert.equal(follow(prepared,[...rows,...unrelated,attempt('new',{endedAt:now+600})]).outcome,'success');
 assert.equal(follow(prepared,[...rows,attempt('new',{endedAt:now+500}),attempt('new',{mode:'reading',endedAt:now+600})]).outcome,'waiting');
 assert.equal(follow(prepared,rows,{current:{surah,counts:[4,2,5,5]}}),null);
 assert.equal(follow(prepared,rows,{now:now-1}),null);
});
test('the most recent matching attempt preserves partial, helped, unassessed and interrupted outcomes',()=>{
 const rows=flagged(),prepared=begin(rows);
 for(const [options,outcome] of [[{words:1},'partial'],[{hint:true},'covered'],[{words:0},'unassessed'],[{reason:'interrupted'},'interrupted'],[{},'success']]){
  assert.equal(follow(prepared,[...rows,attempt('earlier',{endedAt:now+400}),attempt('last',{...options,endedAt:now+500})]).outcome,outcome);
 }
});
test('continuation requires the exact unscored cue and reports unreadable history as unavailable',()=>{
 const rows=flagged('skipped_passage'),prepared=begin(rows,'transition');
 assert.equal(follow(prepared,[...rows,attempt('no-cue',{mode:'exam',endedAt:now+400})]).outcome,'waiting');
 assert.equal(follow(prepared,[...rows,attempt('cue',{mode:'exam',cueAyah:1,endedAt:now+500})]).outcome,'success');
 assert.deepEqual(review.readTargetedPracticeFollowup({getItem(){throw Error('blocked');}},prepared,{current,now:now+1000}),{unavailable:true});
});
test('each of the five locales explains the scope and all observed outcomes',()=>{
 for(const lang of ['fr','en','tr','de','ar']){
  for(const key of ['word','verse','transition','title','passage','join','waiting','success','covered','partial','unassessed','interrupted','limit']){
   const label=planner.hafizTargetedText(lang,key,{word:2,surah,ayah:2,cueAyah:1});
   assert.ok(label.length>0&&!label.includes('{'),lang+': '+key);
  }
  assert.equal(new Set(['waiting','success','covered','partial','unassessed','interrupted'].map(key=>planner.hafizTargetedText(lang,key))).size,6);
 }
});

test('targeted history compares only distinct compatible attempts after preparation, separating each outcome',()=>{
 const rows=flagged(),prepared=begin(rows);
 const newRows=[
  attempt('old1',{endedAt:now+150}),
  attempt('replaced',{endedAt:now+200}),attempt('replaced',{mode:'reading',endedAt:now+300}),
  attempt('overlap-old',{endedAt:now+50}),attempt('future',{endedAt:now+2000}),
  attempt('exam',{mode:'exam',endedAt:now+300}),attempt('wrong-range',{to:3,endedAt:now+300}),
  attempt('clean',{endedAt:now+200}),attempt('helped',{hint:true,endedAt:now+350}),
  attempt('partial',{words:1,endedAt:now+500}),attempt('silent',{words:0,endedAt:now+650}),
  attempt('interrupted',{reason:'interrupted',endedAt:now+800})
 ];
 const report=follow(prepared,[...rows,...newRows]);
 assert.deepEqual(report.activity,{attempts:5,covered:2,successes:1,partial:1,unassessed:1,interrupted:1});
 assert.equal(report.outcome,'interrupted');assert.equal(report.advice,'retryWhenReady');
 assert.equal(report.sameSignal,0);
});
test('two nonoverlapping clean attempts support returning to the program, not certification or automatic completion',()=>{
 const rows=flagged(),prepared=begin(rows);
 const first=attempt('first',{endedAt:now+200}),second=attempt('second',{endedAt:now+500});
 assert.equal(follow(prepared,[...rows,first]).advice,'repeat');
 assert.equal(follow(prepared,[...rows,second,first]).advice,'continuePlan');
 assert.equal(follow(prepared,[...rows,first,attempt('overlap',{endedAt:now+250})]).advice,'repeat');
 assert.equal(follow(prepared,[...rows,first,second,attempt('interrupted',{reason:'interrupted',endedAt:now+900})]).advice,'retryWhenReady');
 assert.equal(follow(prepared,[...rows,first,second,attempt('partial',{words:1,endedAt:now+900})]).advice,'repeat');
});
test('repeated signal requires the same type and target in the two latest complete unassisted compatible attempts',()=>{
 const rows=flagged(),prepared=begin(rows);
 const first=attempt('first',{error:'wrong_word',endedAt:now+200});
 const second=attempt('second',{error:'wrong_word',endedAt:now+500});
 const report=follow(prepared,[...rows,first,second]);
 assert.equal(report.sameSignal,2);assert.equal(report.advice,'focus');
 for(const change of [{error:'omitted_word'},{error:'wrong_word',word:1},{error:'wrong_word',words:1},{error:'wrong_word',hint:true}]){
  const report=follow(prepared,[...rows,first,attempt('second',{...change,endedAt:now+500})]);
  assert.equal(report.advice,'repeat');
 }
 const disputed={...second,errors:second.errors.map(e=>({...e,disputed:true}))};
 assert.equal(follow(prepared,[...rows,first,second,disputed]).sameSignal,1);
 assert.equal(follow(prepared,[...rows,first,second,disputed]).advice,'repeat');
 const resolved={...second,errors:second.errors.map(e=>({...e,state:'resolved'}))};
 assert.equal(follow(prepared,[...rows,first,resolved]).sameSignal,1);
 assert.equal(follow(prepared,[...rows,first,attempt('second',{error:'wrong_word',endedAt:now+250})]).advice,'repeat');
});
test('verse-level addition and continuation signatures group anchors without equating a missing cue to a transition',()=>{
 for(const error of ['added_word','skipped_passage']){
  const rows=flagged(error),mode=error==='skipped_passage'?'exam':'memorization',cueAyah=mode==='exam'?1:null;
  const prepared=begin(rows,mode==='exam'?'transition':'verse');
  const first=attempt('first',{mode,cueAyah,error,word:1,endedAt:now+200});
  const second=attempt('second',{mode,cueAyah,error,word:2,endedAt:now+500});
  const report=follow(prepared,[...rows,first,second]);
  assert.equal(report.sameSignal,2);assert.equal(report.advice,'focus');
  if(mode==='exam'){
   const noCue=attempt('wrong-cue',{mode,error,endedAt:now+900});
   assert.equal(follow(prepared,[...rows,first,noCue]).sameSignal,1);
  }
 }
});
test('comparison rendering has a distinct explanation for each decision and a manual repeat action in all locales',()=>{
 for(const lang of ['fr','en','tr','de','ar']){
  for(const key of ['comparison','breakdown','sameSignal','continuePlan','focus','repeat','retryWhenReady','repeatAction','targetWord']){
   const label=planner.hafizTargetedText(lang,key,{attempts:4,successes:1,coveredOnly:1,partial:0,unassessed:1,interrupted:1,sameSignal:2,word:2});
   assert.ok(label.length>0&&!label.includes('{'),lang+': '+key);
  }
  assert.equal(new Set(['continuePlan','focus','repeat','retryWhenReady'].map(k=>planner.hafizTargetedText(lang,k))).size,4);
 }
});

test('a prepared exercise can be restored before its first matching attempt, across midnight, without changing its comparison',()=>{
 const rows=flagged('skipped_passage'),prepared=begin(rows,'transition');
 const changed=attempt('other-range',{mode:'exam',to:3,cueAyah:1,endedAt:now+200});
 const before=JSON.stringify(prepared),later=new Date(2026,0,6,12).getTime();
 assert.deepEqual(review.readTargetedPracticeRepeat(device([...rows,changed]),prepared,{current,now:later}),prepared.exercise);
 // The history may have been restored; this is a manual repeat, not a new recommendation.
 assert.deepEqual(review.readTargetedPracticeRepeat(device([]),prepared,{current,now:later}),prepared.exercise);
 assert.equal(follow(prepared,[...rows,changed],{now:later}).outcome,'waiting');
 assert.equal(JSON.stringify(prepared),before);
 const fresh=attempt('matching',{mode:'exam',cueAyah:1,endedAt:later-100});
 assert.equal(follow(prepared,[...rows,changed,fresh],{now:later}).outcome,'success');
});
test('repreparing a target rejects unavailable history, a different loaded reference or a clock rollback',()=>{
 const rows=flagged(),prepared=begin(rows),options={current,now:now+1000};
 assert.equal(review.readTargetedPracticeRepeat({getItem(){throw Error('blocked');}},prepared,options),null);
 assert.equal(review.readTargetedPracticeRepeat({getItem:()=>'{invalid'},prepared,options),null);
 assert.equal(review.readTargetedPracticeRepeat(device(rows),prepared,{...options,current:{surah,counts:[4,3,4,5]}}),null);
 assert.equal(review.readTargetedPracticeRepeat(device(rows),prepared,{...options,now:now-1}),null);
 assert.equal(review.readTargetedPracticeRepeat(device(rows),null,options),null);
 const result=attempt('new',{endedAt:now+500});
 assert.deepEqual(review.readTargetedPracticeRepeat(device([...rows,result]),prepared,options),prepared.exercise);
});

test('prepared control status distinguishes changed range, mode and cue without changing the saved comparison',()=>{
 const prepared=begin(),exercise=prepared.exercise;
 const settings={surah:'112',mode:'memorization',from:'2',to:'2',prompt:'start'};
 const check=(patch={},target=exercise,busy=false)=>planner.targetedControlState(target,{...settings,...patch},{busy});
 assert.equal(check(),'matching');
 assert.equal(check({prompt:'continue'}),'matching','prompt is irrelevant to memorization');
 for(const patch of [{surah:'1'},{mode:'reading'},{mode:'exam'},{from:'1'},{to:'3'},{from:''},{to:''}])assert.equal(check(patch),'changed');
 assert.equal(check({mode:'reading'},exercise,true),'busy');
 const transition=begin(flagged('skipped_passage'),'transition').exercise;
 const cue={mode:'exam',from:'1',to:'2',prompt:'continue'};
 assert.equal(check(cue,transition),'matching');
 assert.equal(check({...cue,prompt:'start'},transition),'changed');
 assert.equal(check({...cue,prompt:'random'},transition),'changed');
 assert.equal(check({...cue,from:'2'},transition),'changed');
 const exam={kind:'passage',surah,ayah:2,endAyah:2,mode:'exam',cueAyah:null};
 assert.equal(check({mode:'exam'},exam),'matching');
 assert.equal(check({mode:'exam',prompt:'random'},exam),'changed');
 assert.equal(check({mode:'exam',prompt:'continue'},exam),'changed');
 assert.equal(check({},null),'changed');
});
test('settings mismatch and waiting-history labels are distinct and available in all supported languages',()=>{
 for(const lang of ['fr','en','tr','de','ar']){
  const warning=planner.hafizTargetedText(lang,'settingsChanged');
  const waiting=planner.hafizTargetedText(lang,'waiting');
  assert.ok(warning.length>15&&!warning.includes('{'),lang);
  assert.notEqual(warning,waiting,lang);
 }
});


// Exercise the actual browser event wiring without a DOM, microphone or storage.
function lifecycleFixture(){
 const win=new EventTarget(),calls=[];let target={id:'exercise'},hidden=false;
 ui.wireHafizExercisePageLifecycle(win,{
  discardTarget:()=>{calls.push('target');target=null;},
  discardTrace:()=>calls.push('trace'),refresh:()=>calls.push('refresh'),practiceHidden:()=>hidden
 });
 const event=(type,persisted)=>win.dispatchEvent(Object.assign(new Event(type),{persisted}));
 return {event,calls,target:()=>target,hidePractice:()=>{hidden=true;}};
}
test('a cached document keeps only its prepared exercise and always clears the diagnostic trace',()=>{
 const f=lifecycleFixture(),original=f.target();
 f.event('pagehide',true);assert.equal(f.target(),original);assert.deepEqual(f.calls,['trace']);
 f.event('pageshow',true);assert.equal(f.target(),original);assert.deepEqual(f.calls,['trace','refresh']);
 f.event('pagehide',true);f.event('pageshow',true);assert.equal(f.target(),original);
 assert.deepEqual(f.calls,['trace','refresh','trace','refresh']);
});
test('ordinary unloading and restoration outside the practice route never revive a discarded exercise',()=>{
 const f=lifecycleFixture();f.event('pagehide',false);assert.equal(f.target(),null);assert.deepEqual(f.calls,['target','trace']);
 f.event('pageshow',false);assert.deepEqual(f.calls,['target','trace']);
 f.event('pageshow',true);assert.equal(f.target(),null);assert.deepEqual(f.calls,['target','trace','refresh']);
 const g=lifecycleFixture();g.event('pagehide',true);g.hidePractice();g.event('pageshow',true);
 assert.equal(g.target(),null);assert.deepEqual(g.calls,['trace','target','refresh']);
});
