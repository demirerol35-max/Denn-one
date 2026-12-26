import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../account.js',import.meta.url),'utf8');
// Use the production cloud methods and profile-switch lifecycle with a deferred,
// in-memory backend. No Supabase credentials, requests or real user data.
const start=source.indexOf(' function invalidateCloudRequests(');
assert.notEqual(start,-1);
const lifecycle=source.slice(start,source.indexOf(' function render()'));
const cloud=source.slice(source.indexOf(' window.deenCloud='),source.indexOf(' async function authenticate('));
function fixture(){
 const pending=[],values=new Map();
 const deferred=(kind,row)=>new Promise(resolve=>pending.push({kind,row,resolve}));
 const client={from(table){
  const filters={};
  return {upsert:row=>deferred('upsert',{table,...row}),insert:row=>deferred('insert',{table,...row}),
   select(){return this;},eq(key,value){filters[key]=value;return this;},maybeSingle(){return deferred('select',{table,...filters});}};
 }};
 const window={dispatchEvent(){}},localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 const api=new Function('client','window','localStorage',`
  let user={id:'a'},cloudEpoch=0,authRevision=0,profileRevision=0,syncInFlight=null,recovering=false;
  const profileOwnerKey='owner';
  ${lifecycle}
  ${cloud}
  return {api:window.deenCloud,
   switchIdentity(next){const previous=user?.id;user=next?{id:next}:null;if(previous!==user?.id)switchProfile(previous,user?.id);},
   recovery(next){setRecovering(next);},
   refresh(){authRevision++;}};
 `)(client,window,localStorage);
 return {...api,pending};
}
const success={error:null,data:{progress_value:'old value'}};
test('same account logout and login invalidates all older cloud acknowledgements and reads',async()=>{
 const f=fixture(),p=[f.api.saveProgress('reading',1),f.api.loadProgress('reading'),f.api.saveName('Fixture'),f.api.suggest('Fixture','Fixture','Fixture')];
 assert.equal(f.pending.length,4);f.switchIdentity(null);f.switchIdentity('a');
 for(const item of f.pending)item.resolve(success);
 const [save,read,name,suggest]=await Promise.all(p);
 assert.equal(save,false);assert.equal(read,null);assert.equal(name,false);assert.equal(suggest.ok,false);
 const fresh=f.api.loadProgress('reading');f.pending.at(-1).resolve({error:null,data:{progress_value:false}});
 assert.equal(await fresh,false);
});
test('password recovery cannot perform ordinary sync or publish pre-recovery responses',async()=>{
 const f=fixture(),old=f.api.loadProgress('reading');f.recovery(true);
 const blocked=[f.api.saveProgress('reading',1),f.api.loadProgress('reading'),f.api.saveName('Fixture'),f.api.suggest('Fixture','Fixture','Fixture')];
 assert.equal(f.pending.length,1);
 const [save,read,name,suggest]=await Promise.all(blocked);
 assert.equal(save,false);assert.equal(read,null);assert.equal(name,false);assert.equal(suggest.ok,false);
 f.recovery(false);f.pending[0].resolve(success);assert.equal(await old,null);
 const fresh=f.api.saveProgress('reading',false);f.pending.at(-1).resolve(success);assert.equal(await fresh,true);
});
test('ordinary token refresh keeps valid same-account progress operations usable',async()=>{
 const f=fixture(),read=f.api.loadProgress('reading'),save=f.api.saveProgress('reading',false);
 f.refresh();
 f.pending[0].resolve({error:null,data:{progress_value:0}});f.pending[1].resolve(success);
 assert.equal(await read,0);assert.equal(await save,true);
});
test('a session change during serialization prevents starting a stale write',async()=>{
 const f=fixture();
 const value={toJSON(){f.switchIdentity(null);f.switchIdentity('a');return 5;}};
 assert.equal(await f.api.saveProgress('reading',value),false);
 assert.equal(f.pending.length,0);
});
test('failed suggestion does not return a raw backend error',async()=>{
 const f=fixture(),pending=f.api.suggest('Fixture','Fixture','Fixture');
 f.pending[0].resolve({error:{message:'private backend diagnostic'}});
 const result=await pending;assert.equal(result.ok,false);assert.doesNotMatch(result.error,/private backend/);
});

// Exercise the actual init/auth callback with a fully isolated deferred SDK.
// The import is the only substituted operation; no network or credentials.
function authFixture(){
 let listener;
 const session=Promise.withResolvers(),verify=Promise.withResolvers(),messages=[],events=[];
 const client={auth:{onAuthStateChange(fn){listener=fn;},getSession:()=>session.promise,getUser:()=>verify.promise}};
 const fakeSdk={createClient:()=>client},window={dispatchEvent:e=>events.push(e)},localStorage={getItem:()=>null,setItem(){},removeItem(){}};
 const init=source.slice(source.indexOf(' async function init()'),source.indexOf(' function clearPassword()')).replace("await import('./vendor/supabase/supabase.mjs')","await Promise.resolve(fakeSdk)");
 assert.ok(init.includes('Promise.resolve(fakeSdk)'));
 const notify=source.slice(source.indexOf(' const notifyAuth='),source.indexOf(' const pendingTimeout='));
 const methods=new Function('fakeSdk','window','localStorage','messages',`
  let client=null,user=null,recovering=false,cloudEpoch=0,profileRevision=0,authRevision=0,syncInFlight=null;
  const SUPABASE_URL='https://fixture.invalid',SUPABASE_PUBLISHABLE_KEY='test-only-placeholder',profileOwnerKey='owner';
  const shortcutLabel={},shortcut={dataset:{}},password={value:'',disabled:false},pendingTimeout=0;
  const clearPassword=()=>{},resetRecoveryLabel=()=>{},accountLabel=(label)=>label,show=message=>messages.push(message);
  ${notify}
  const render=()=>notifyAuth();
  ${lifecycle}
  ${init}
  return {init,state:()=>({user,recovering,context:cloudContext()})};
 `)(fakeSdk,window,localStorage,messages);
 return {...methods,session,verify,messages,events,emit:(event,user)=>listener(event,user?{user}:null)};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('a late initial session rejection cannot disconnect a newer sign-in',async()=>{
 const f=authFixture(),loading=f.init();await tick();
 f.emit('SIGNED_IN',{id:'new',email:'fixture@example.invalid'});
 f.session.reject(Error('synthetic unavailable'));await tick();
 f.verify.resolve({data:{user:{id:'new',marker:'verified'}},error:null});await loading;
 assert.equal(f.state().user.marker,'verified');
 assert.ok(!f.messages.some(v=>v.includes('Impossible de vérifier la session')));
});
test('late server verification is discarded after logout and re-login with the same account',async()=>{
 const f=authFixture(),loading=f.init();await tick();
 f.session.resolve({data:{session:{user:{id:'a',marker:'old'}}},error:null});await tick();
 f.emit('SIGNED_OUT',null);f.emit('SIGNED_IN',{id:'a',marker:'new'});
 f.verify.resolve({data:{user:{id:'a',marker:'late'}},error:null});await loading;
 assert.equal(f.state().user.marker,'new');
});
test('password recovery auth event hides ordinary authenticated state even on the same account',async()=>{
 const f=authFixture(),loading=f.init();await tick();
 f.emit('PASSWORD_RECOVERY',{id:'a',email:'fixture@example.invalid'});
 f.session.resolve({data:{session:null},error:null});await loading;
 assert.equal(f.state().recovering,true);assert.equal(f.state().context,null);
 const auth=f.events.filter(e=>e.type==='deen-auth-state').at(-1);assert.equal(auth.detail.user,null);
});
