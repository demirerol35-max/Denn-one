import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../account.js',import.meta.url),'utf8');
test('server identity verification checks the original account before applying results',()=>{
 assert.match(source,/const verifyingOwner=cloudContext\(\);\s*if\(verifyingOwner\)\{\s*const verified=await client\.auth\.getUser\(\)\.catch\(error=>\(\{error\}\)\);\s*if\(!currentCloudContext\(verifyingOwner\)\)return;/);
});
test('progress reads are scoped to the original account and discard stale responses',()=>{
 assert.match(source,/async loadProgress\(key\)\{[^\n]*const owner=context\.owner;[^\n]*\.eq\('user_id',owner\)[^\n]*if\(error\|\|!currentCloudContext\(context\)\)return null;/);
});
test('OAuth retains PKCE',()=>{
 assert.match(source,/flowType:\s*'pkce'/);
});

const syncSource=source.slice(source.indexOf(' async function syncName(){'),source.indexOf(' window.deenCloud='));
function fixture(){
 let user={id:'a'},profileRevision=0,syncInFlight=null;
 const pending=[],values=new Map(),events=[];
 const localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 const client={from:()=>({select:()=>({eq:(key,owner)=>({maybeSingle:()=>new Promise(resolve=>pending.push({owner,resolve}))})}),upsert:async()=>({error:null})})};
 const window={dispatchEvent:e=>events.push(e.type)};
 const api=new Function('client','localStorage','window','getUser','getRevision','getOperation','setOperation','recovering',syncSource.replaceAll('user?.id','getUser()?.id').replaceAll('user.id','getUser().id').replace('!user','!getUser()').replaceAll('profileRevision','getRevision()').replace('syncInFlight=operation','setOperation(operation)').replace('syncInFlight=null','setOperation(null)').replaceAll('syncInFlight','getOperation()')+';return {syncName}')(client,localStorage,window,()=>user,()=>profileRevision,()=>syncInFlight,v=>syncInFlight=v,false);
 return {api,pending,events,values,setName(name){values.set('deen-one-local-profile-v1',JSON.stringify({name}))},getName(){return JSON.parse(values.get('deen-one-local-profile-v1')||'{}').name},switchUser(){user={id:'b'};profileRevision++;syncInFlight=null;values.clear()},edit(name){profileRevision++;this.setName(name)}};
}
test('new account can sync before old request finishes and stale response is ignored',async()=>{
 const f=fixture(),old=f.api.syncName();f.switchUser();
 const next=f.api.syncName();assert.deepEqual(f.pending.map(p=>p.owner),['a','b']);
 f.pending[0].resolve({data:{display_name:'Old'},error:null});await old;
 const duplicate=f.api.syncName();await duplicate;assert.equal(f.pending.length,2);
 f.pending[1].resolve({data:{display_name:'New'},error:null});await next;
 assert.equal(f.getName(),'New');assert.equal(f.events.length,1);
});
test('late server name does not overwrite local edits',async()=>{
 const f=fixture();f.setName('Before');const pending=f.api.syncName();f.edit('After');
 f.pending[0].resolve({data:{display_name:'Before'},error:null});await pending;
 assert.equal(f.getName(),'After');assert.equal(f.events.length,0);
});
test('initial session result is ignored if a newer auth event occurred',()=>{
 assert.match(source,/const sessionRevision=authRevision;\s*const \{data,error\}=await client\.auth\.getSession\(\)\.catch\(error=>\(\{error\}\)\);[\s\S]*?if\(authRevision===sessionRevision\)/);
 assert.match(source,/onAuthStateChange\(\(event,session\)=>\{\s*authRevision\+\+/);
});

test('account errors use local messages rather than raw authentication error details',()=>{
 assert.doesNotMatch(source,/show\([^\n]*error\.message/);
 assert.match(source,/const show=\(msg\)=>\{lastMessage=msg;const i=.*document\.documentElement\.lang/);
 assert.match(source,/show\(lastMessage\)/);
});
