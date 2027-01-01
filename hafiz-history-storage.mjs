// Device-local mutation guard for the frozen recitation core.
// Reading a damaged archive for display must not authorize replacing it.
import {HISTORY_KEY,readHistory,sanitizeRecitationBackup,saveResult as save,
 migrateHafizHistory as migrate,setSelfAssessment as assess,setFlagDisputed as dispute} from './recitation-core.mjs';
import {updateHafizMemory} from './hafiz-memory.mjs';

function guardedWrite(storage,action,saved=()=>{}){
 try{
  const raw=storage.getItem(HISTORY_KEY);
  const snapshot={
   getItem:key=>key===HISTORY_KEY?raw:storage.getItem(key),
   setItem(key,value){
    if(key!==HISTORY_KEY)throw Error('Unexpected history mutation');
    // Detect a replacement after the initial read, including a restore in
    // another tab. This is not an atomic lock across browser processes.
    if(storage.getItem(HISTORY_KEY)!==raw)throw Error('History changed before save');
    storage.setItem(key,value);
   }
  };
  if(raw!=null){
   const data=JSON.parse(raw);
   if(data?.version!==1||!Array.isArray(data.sessions)||data.sessions.length>200||
      readHistory(snapshot).length!==data.sessions.length)throw Error('Invalid recitation history');
   // Validate all durable checkpoint families without canonicalizing or
   // altering the live archive (including result annotations).
   for(const field of ['hafiz','spaced','transitions']){
    sanitizeRecitationBackup(HISTORY_KEY,JSON.stringify({version:1,sessions:[],[field]:data[field]}));
   }
  }
  const done=action(snapshot);
  if(done)saved(raw);
  return done;
 }catch{return false;}
}
// The derived verse memory follows a successful save and never changes its answer.
const remembered=(storage,action)=>guardedWrite(storage,action,previous=>updateHafizMemory(storage,{previous}));
export const saveResult=(storage,result)=>remembered(storage,snapshot=>save(snapshot,result));
export const migrateHafizHistory=(storage,options)=>guardedWrite(storage,snapshot=>migrate(snapshot,options));
export const setSelfAssessment=(storage,ref,value)=>remembered(storage,snapshot=>assess(snapshot,ref,value));
export const setFlagDisputed=(storage,ref,value)=>remembered(storage,snapshot=>dispute(snapshot,ref,value));
