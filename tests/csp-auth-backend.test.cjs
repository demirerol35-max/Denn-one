const test=require('node:test');
const assert=require('node:assert/strict');
const {ORIGIN,USER,PASSWORD,KEY,createAuthBackend}=require('./fixtures/csp-auth-backend.cjs');
const loginUrl=ORIGIN+'/auth/v1/token?grant_type=password';
const progressUrl=ORIGIN+'/rest/v1/user_progress?user_id=eq.'+USER.id+'&progress_key=eq.'+KEY;
const request=(backend,url,method='GET',token,body)=>backend.handle({url,method,headers:token?{authorization:'Bearer '+token}:{},body});
async function login(backend){const r=await request(backend,loginUrl,'POST',null,{email:USER.email,password:PASSWORD});assert.equal(r.status,200);return JSON.parse(r.body);}
test('fixture rejects remote origins, wrong credentials and cross-owner reads/writes',async()=>{
 const b=createAuthBackend();
 assert.equal(await request(b,'https://example.invalid/auth/v1/token','POST'),null);
 assert.equal((await request(b,loginUrl,'POST',null,{email:USER.email,password:'wrong'})).status,403);
 assert.equal((await request(b,progressUrl)).status,403);
 const {access_token:t}=await login(b);
 assert.equal((await request(b,progressUrl.replace(USER.id,'other'), 'GET',t)).status,403);
 assert.equal((await request(b,ORIGIN+'/rest/v1/user_progress','POST',t,{user_id:'other',progress_key:KEY,progress_value:1})).status,403);
 assert.equal((await request(b,ORIGIN+'/auth/v1/user','GET',t)).status,200);
 assert.equal((await request(b,ORIGIN+'/auth/v1/logout','POST',t)).status,204);
 assert.equal((await request(b,progressUrl,'GET',t)).status,403);
});
test('delayed fixture read keeps old value and a new session requires a new token',async()=>{
 const b=createAuthBackend(),s1=await login(b);
 const save=(t,value)=>request(b,ORIGIN+'/rest/v1/user_progress','POST',t,{user_id:USER.id,progress_key:KEY,progress_value:value});
 assert.equal((await save(s1.access_token,42)).status,201);
 const hold=b.deferRead(),old=request(b,progressUrl,'GET',s1.access_token);
 await hold.entered;
 await request(b,ORIGIN+'/auth/v1/logout','POST',s1.access_token);
 const s2=await login(b);assert.notEqual(s1.access_token,s2.access_token);
 assert.equal((await save(s2.access_token,false)).status,201);
 hold.release();
 assert.deepEqual(JSON.parse((await old).body),[{progress_value:42}]);
 assert.deepEqual(JSON.parse((await request(b,progressUrl,'GET',s2.access_token)).body),[{progress_value:false}]);
 assert.deepEqual(b.counts(),{login:2,restore:0,logout:1,read:2,write:2,denied:0});
});
