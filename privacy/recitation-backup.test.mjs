import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {collectQuranProgress,restoreQuranProgress} from './quran-progress.mjs';
import {encryptProgress,decryptProgress} from './progress-backup.mjs';
import {HISTORY_KEY,REMOTE_DRAFT_KEY,createRemoteAssignment,startRemoteAttempt,saveResult,saveRemoteDraft,readHistory,readRemoteDraft,teacherReview} from '../recitation-core.mjs';
if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto});
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
test('encrypted backup restores linked exam and saved assignment without exporting secrets',async()=>{
 const source=storage(),target=storage(),counts=[4,2,4,5];
 const a=createRemoteAssignment({surah:112,counts,from:1,to:3,prompt:'continue',encrypted:true});
 const attempt=startRemoteAttempt(a,counts);
 const word={surah:112,ayah:2,word:1};
 attempt.position({type:'position',state:'locked',expected:word,observed:[{word}]});
 const r=teacherReview(attempt.finish(),'review','Repeat verse 2');
 assert.equal(saveResult(source,{...r,secret:'never-save-secret',remoteAssignment:{...a,secret:'never-save-secret'}}),true);
 saveRemoteDraft(source,a);source.setItem('deen-remote-key','never-save-secret');
 source.setItem('deen-quran-last','112');source.setItem('account-token','never-save-token');
 const progress=collectQuranProgress(source);
 assert.doesNotMatch(JSON.stringify(progress),/never-save/);
 const archive=await encryptProgress(progress,'test-only-password-123');
 assert.doesNotMatch(archive,/Repeat verse 2|assignmentId/);
 const restored=await decryptProgress(archive,'test-only-password-123');
 restoreQuranProgress(target,restored);
 assert.equal(target.getItem('deen-quran-last'),'112');
 assert.deepEqual(readRemoteDraft(target),a);
 assert.deepEqual(readHistory(target)[0],r);
 assert.equal(target.getItem('deen-remote-key'),null);
 await assert.rejects(decryptProgress(archive,'incorrect-password'));
});
test('malformed recitation archive is rejected before changing other Quran progress',()=>{
 const s=storage();s.setItem('deen-quran-last','1');
 assert.throws(()=>restoreQuranProgress(s,{reading:{'deen-quran-last':'112',[HISTORY_KEY]:'{"version":1,"sessions":[{}]}'}}));
 assert.equal(s.getItem('deen-quran-last'),'1');
 assert.throws(()=>restoreQuranProgress(s,{reading:{[REMOTE_DRAFT_KEY]:'{}'}}));
 assert.equal(s.getItem(REMOTE_DRAFT_KEY),null);
});
test('older reading-only backup leaves existing local exam data untouched',()=>{
 const s=storage();s.setItem(HISTORY_KEY,'{"version":1,"sessions":[]}');
 restoreQuranProgress(s,{reading:{'deen-quran-last':'112'}});
 assert.equal(s.getItem(HISTORY_KEY),'{"version":1,"sessions":[]}');
});

test('backup refuses an impossible recitation score before restoring any progress',()=>{
 const source=storage(),target=storage();
 const attempt=startRemoteAttempt(createRemoteAssignment({surah:112,counts:[4],from:1,to:1}),[4]);
 const word={surah:112,ayah:1,word:1};
 attempt.position({type:'position',state:'locked',expected:word,observed:[{word}]});
 const result=attempt.finish();
 assert.equal(result.score,25);
 const raw=JSON.stringify({version:1,sessions:[{...result,score:100}]});
 target.setItem('deen-quran-last','1');
 assert.throws(()=>restoreQuranProgress(target,{reading:{'deen-quran-last':'112',[HISTORY_KEY]:raw}}));
 assert.equal(target.getItem('deen-quran-last'),'1');
 assert.equal(target.getItem(HISTORY_KEY),null);
});
