import test from 'node:test';
import assert from 'node:assert/strict';
import { RecitationAttempt, teacherReview, progression } from '../recitation-core.mjs';
import {createChallenge,encodePacket,decodePacket,receivePacket,readRemote,saveRemote,REMOTE_KEY} from '../recitation-remote.mjs';
import { reportText } from '../recitation-share.mjs';
const config={surah:112,counts:[4,2,4,5],from:1,to:1,mode:'teacher',cueAyah:null};
const challenge=()=>createChallenge(config,'امتحان · İmene',1000,'test-exam-123');
function result() {
 const attempt=new RecitationAttempt({...config,now:2000,id:'learner-123'});
 attempt.position({type:'position',state:'locked',expected:{surah:112,ayah:1,word:1},observed:[{word:{surah:112,ayah:1,word:1}}]});
 return attempt.finish('stopped',3000);
}
test('remote round trip preserves Unicode, task, learner result and teacher review',()=>{
 const c=challenge(),teacher=[{role:'teacher',challenge:c,results:[]}];
 const received=receivePacket([],decodePacket(encodePacket('challenge',c)));
 assert.equal(received[0].challenge.title,'امتحان · İmene');
 const submission=decodePacket(encodePacket('submission',c,result()));received[0].results.push(submission.result);
 const inbox=receivePacket(teacher,submission);assert.equal(inbox[0].results[0].score,25);
 const reviewed=teacherReview(inbox[0].results[0],'review','أعد الآية · tekrar',4000);
 const returned=receivePacket(received,decodePacket(encodePacket('review',c,reviewed)));
 assert.equal(returned[0].results[0].teacher.note,'أعد الآية · tekrar');
 assert.equal(returned[0].results[0].score,25);
 assert.equal(progression([]).sessions,0,'teacher practice history stays independent');
});
test('remote codes reject malformed data, oversized input and mismatched ranges',()=>{
 for(const code of ['', 'DEEN1.bad!', 'DEEN1.'+'a'.repeat(200001), 'DEEN1.e30']) assert.throws(()=>decodePacket(code));
 assert.throws(()=>encodePacket('submission',challenge(),{...result(),to:2}));
 assert.throws(()=>createChallenge({...config,surah:115},'',1000,'valid-id-123'));
 assert.throws(()=>createChallenge({...config,from:1,cueAyah:2},'',1000,'valid-id-123'));
});
test('unrelated, altered and replayed responses cannot overwrite a saved review',()=>{
 const c=challenge(),submission=decodePacket(encodePacket('submission',c,result()));
 assert.throws(()=>receivePacket([],submission),/remoteUnknown/);
 let inbox=receivePacket([{role:'teacher',challenge:c,results:[]}],submission);
 inbox[0].results[0]=teacherReview(inbox[0].results[0],'validated','Good',4000);
 inbox=receivePacket(inbox,submission);assert.equal(inbox[0].results[0].teacher.note,'Good');assert.equal(inbox[0].results.length,1);
 const learner=[{role:'learner',challenge:c,results:[submission.result]}];
 const bad=teacherReview({...submission.result,score:100},'validated','',4000);
 assert.throws(()=>receivePacket(learner,decodePacket(encodePacket('review',c,bad))),/remoteMismatch/);
 assert.throws(()=>receivePacket(inbox,{...submission,challenge:{...c,title:'changed'}}),/remoteUnknown/);
});
test('remote storage is bounded and corrupt entries are ignored',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const entry={role:'teacher',challenge:challenge(),results:[result(),{id:'bad'}]};
 assert.equal(saveRemote(storage,[entry]),true);assert.equal(readRemote(storage)[0].results.length,1);
 storage.setItem(REMOTE_KEY,'{broken');assert.deepEqual(readRemote(storage),[]);
 assert.equal(saveRemote({setItem(){throw Error();}},[]),false);
});
test('text summary exports progress, errors and teacher feedback in five languages',()=>{
 for(const lang of ['fr','en','tr','de','ar']) {
  const text=reportText(teacherReview(result(),'review','Feedback',4000),lang);
  assert.ok(text.includes('25'));assert.ok(text.includes('Feedback'));assert.ok(!text.includes('undefined'));
 }
});
