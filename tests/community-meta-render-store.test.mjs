import test from 'node:test';
import assert from 'node:assert/strict';
import {createPostgresMetaRenderStore} from '../community/server/meta-render-store.mjs';
const a='a'.repeat(64),b='b'.repeat(64),c='c'.repeat(64);
const record={digest:a,sessionDigest:b,id:"fixture-'quoted",revision:2,keyDigest:c,expiresAt:130000};
const input={digest:a,sessionDigest:b,now:100000};
const row={digest:a,session_digest:b,post_id:record.id,revision:'2',key_digest:c,expires_at_ms:'130000'};
test('insert binds digests, revision and expiry as parameters, requires boolean true',async()=>{
 const calls=[];const store=createPostgresMetaRenderStore({query:async(sql,params)=>{calls.push({sql,params});return {rows:[{issued:true}]};}});
 assert.equal(await store.insert(record),true);
 assert.deepEqual(calls,[{sql:'SELECT community_render_private.issue_grant($1,$2,$3,$4,$5,$6) AS issued',params:[a,b,record.id,2,c,130000]}]);
 for(const patch of [{digest:'bad'},{sessionDigest:'raw'},{id:''},{revision:0},{keyDigest:'raw'},{expiresAt:NaN}])assert.equal(await store.insert({...record,...patch}),false);
 assert.equal(calls.length,1);
 for(const rows of [[],[{issued:false}],[{issued:'true'}],[{issued:true},{issued:true}]])assert.equal(await createPostgresMetaRenderStore({query:async()=>({rows})}).insert(record),false);
});
test('take uses one atomic database function and converts bigint values',async()=>{
 const calls=[];const store=createPostgresMetaRenderStore({query:async(sql,params)=>{calls.push({sql,params});return {rows:[row]};}});
 assert.deepEqual(await store.take(input),record);
 assert.deepEqual(calls,[{sql:'SELECT * FROM community_render_private.take_grant($1,$2)',params:[a,b]}]);
 assert.equal(await store.take({...input,digest:'raw'}),null);
 assert.equal(await store.take({...input,now:NaN}),null);
 assert.equal(calls.length,1);
});
test('take rejects missing, mismatched, expired and malformed rows',async()=>{
 for(const rows of [[],[row,row],[{...row,digest:c}],[{...row,session_digest:c}],[{...row,expires_at_ms:'100000'}],[{...row,revision:'9007199254740992'}],[{...row,revision:'2.0'}],[{...row,key_digest:'raw'}],[{...row,post_id:''}]]) {
  const store=createPostgresMetaRenderStore({query:async()=>({rows})});
  assert.equal(await store.take(input),null);
 }
});
test('database errors propagate to grant service fail-closed handling',async()=>{
 assert.throws(()=>createPostgresMetaRenderStore(),/trusted query/);
 const store=createPostgresMetaRenderStore({query:async()=>{throw new Error('offline');}});
 await assert.rejects(store.insert(record),/offline/);
 await assert.rejects(store.take(input),/offline/);
});
