import test from 'node:test';
import assert from 'node:assert/strict';
import {createClient} from '../vendor/supabase/supabase.mjs';
import fixture from './fixtures/csp-auth-backend.cjs';
const {ORIGIN,USER,PASSWORD,KEY,createAuthBackend}=fixture;

test('pinned real SDK signs in, restores, reads/writes and signs out against synthetic HTTP',async()=>{
 const b=createAuthBackend(),storage=new Map(),fixtureOrigin='https://noor-auth-fixture.invalid';
 const fetch=async(input,init)=>{
  const request=new Request(input,init),url=new URL(request.url);
  // No fallback to global fetch; the SDK uses an unresolvable .invalid origin.
  assert.equal(url.origin,fixtureOrigin);
  let body;try{body=await request.json();}catch{}
  const response=await b.handle({url:ORIGIN+url.pathname+url.search,method:request.method,headers:Object.fromEntries(request.headers),body});
  assert.ok(response);
  return new Response(response.status===204?null:response.body,{status:response.status,headers:response.headers});
 };
 const makeClient=()=>createClient(fixtureOrigin,'fixture-public-key-not-real',{global:{fetch},auth:{persistSession:true,autoRefreshToken:false,detectSessionInUrl:false,flowType:'pkce',storage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}}});
 const first=makeClient();
 const signIn=await first.auth.signInWithPassword({email:USER.email,password:PASSWORD});
 assert.equal(signIn.error,null);assert.equal(signIn.data.user.id,USER.id);
 const write=await first.from('user_progress').upsert({user_id:USER.id,progress_key:KEY,progress_value:false});
 assert.equal(write.error,null);
 const restored=makeClient();
 const {data:session,error:sessionError}=await restored.auth.getSession();
 assert.equal(sessionError,null);assert.equal(session.session.user.id,USER.id);
 const verified=await restored.auth.getUser();assert.equal(verified.error,null);assert.equal(verified.data.user.id,USER.id);
 const read=await restored.from('user_progress').select('progress_value').eq('user_id',USER.id).eq('progress_key',KEY).maybeSingle();
 assert.equal(read.error,null);assert.equal(read.data.progress_value,false);
 assert.equal((await restored.auth.signOut()).error,null);
 assert.equal((await makeClient().auth.getSession()).data.session,null);
 assert.deepEqual(b.counts(),{login:1,restore:1,logout:1,read:1,write:1,denied:0});
});
