// Test-only Supabase-compatible responses. No network, actual identity or secret.
// Deliberately unsigned fixture tokens are accepted ONLY by this in-memory backend.
const ORIGIN='https://kyvgbbmngslofnkzkzru.supabase.co';
const USER=Object.freeze({id:'00000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',email:'noor-fixture@example.invalid',email_confirmed_at:'2026-01-01T00:00:00Z',created_at:'2026-01-01T00:00:00Z',updated_at:'2026-01-01T00:00:00Z',app_metadata:{provider:'email',providers:['email']},user_metadata:{full_name:'Noor Fixture'},identities:[]});
const PASSWORD='fixture-only-passphrase';
const KEY='noor-csp-fixture-progress';
const base64=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
function createAuthBackend(){
 const counters={login:0,restore:0,logout:0,read:0,write:0,denied:0};
 let active=null,progress=null,generation=0,pending=null;
 const cors={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'authorization,apikey,content-type,x-client-info,x-supabase-api-version,prefer,accept-profile,content-profile,range,range-unit'};
 function response(status,data,headers={}){
  return {status,headers:{...cors,...headers,...(data===undefined?{}:{'content-type':'application/json'})},body:data===undefined?'':JSON.stringify(data)};
 }
 function deny(){counters.denied++;return response(403,{message:'Fixture request rejected',code:'fixture_rejected'});}
 function deferRead(){
  if(pending)throw Error('Only one fixture hold is allowed');
  let mark,release;const entered=new Promise(resolve=>{mark=resolve}),resume=new Promise(resolve=>{release=resolve});
  pending={mark,resume};return {entered,release};
 }
 async function handle({url,method,headers={},body}){
  let target;try{target=new URL(url)}catch{return null;}
  if(target.origin!==ORIGIN)return null;
  const path=target.pathname;
  if(method==='OPTIONS')return response(204,undefined,{'access-control-allow-headers':headers['access-control-request-headers']||cors['access-control-allow-headers']});
  if(method==='POST'&&path==='/auth/v1/token'&&target.searchParams.get('grant_type')==='password'){
   if(body?.email!==USER.email||body?.password!==PASSWORD)return deny();
   const now=Math.floor(Date.now()/1000),seq=++generation;
   const access_token=base64({alg:'HS256',typ:'JWT'})+'.'+base64({sub:USER.id,aud:'authenticated',role:'authenticated',session_id:'00000000-0000-4000-8000-'+String(seq).padStart(12,'0'),iat:now,exp:now+3600})+'.'+Buffer.from('fixture-not-a-signature').toString('base64url');
   active={access_token,refresh_token:'fixture-refresh-'+seq,token_type:'bearer',expires_in:3600,expires_at:now+3600,user:USER};
   counters.login++;return response(200,active);
  }
  if(!active||headers.authorization!=='Bearer '+active.access_token)return deny();
  if(method==='GET'&&path==='/auth/v1/user'){counters.restore++;return response(200,USER);}
  if(method==='POST'&&path==='/auth/v1/logout'){counters.logout++;active=null;return response(204);}
  if(path==='/rest/v1/profiles'){
   if(method==='GET'&&target.searchParams.get('id')==='eq.'+USER.id)return response(200,[{display_name:'Noor Fixture'}]);
   if(method==='POST'&&body?.id===USER.id)return response(201);
   return deny();
  }
  if(path==='/rest/v1/user_progress'){
   if(method==='GET'&&target.searchParams.get('user_id')==='eq.'+USER.id){
    if(target.searchParams.get('progress_key')!=='eq.'+KEY)return response(200,[]);
    counters.read++;
    const value=progress;
    if(pending){const old=pending;pending=null;old.mark();await old.resume;}
    return response(200,value===null?[]:[{progress_value:value}]);
   }
   if(method==='POST'&&body?.user_id===USER.id){
    if(body.progress_key===KEY){counters.write++;progress=body.progress_value;}
    return response(201);
   }
   return deny();
  }
  // Other app features are not part of this fixture and must never reach the network.
  return deny();
 }
 return {handle,deferRead,counts:()=>({...counters})};
}
module.exports={ORIGIN,USER,PASSWORD,KEY,createAuthBackend};
