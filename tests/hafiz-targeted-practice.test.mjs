import test from 'node:test';
import assert from 'node:assert/strict';
import {HISTORY_KEY,RecitationAttempt} from '../recitation-core.mjs';
import * as review from '../hafiz-review-availability.mjs';
import * as planner from '../hafiz-session-planner.mjs';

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
