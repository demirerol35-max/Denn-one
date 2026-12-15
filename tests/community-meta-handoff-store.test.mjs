import test from 'node:test';
import assert from 'node:assert/strict';
import {createPostgresMetaHandoffStore} from '../community/server/meta-handoff-store.mjs';
const channelDigest='a'.repeat(64),now=100000,record={channelDigest,expiresAt:110000,document:{provider:'facebook',body:'fixture'}};
test('insert uses bounded parameters and requires a real boolean result',async()=>{
 const calls=[];const s=createPostgresMetaHandoffStore({query:async(sql,params)=>{calls.push([sql,params]);return {rows:[{inserted:true}]};}});
 assert.equal(await s.insertOnce(record,now),true);
 assert.deepEqual(calls,[[ 'SELECT community_handoff_private.insert_once($1,$2,$3::jsonb) AS inserted',[channelDigest,110000,JSON.stringify(record.document)]]]);
 for(const patch of [{channelDigest:'raw'},{expiresAt:now},{expiresAt:110001},{document:null},{document:[]},{document:{body:'a'.repeat(16385)}}])assert.equal(await s.insertOnce({...record,...patch},now),false);
 assert.equal(calls.length,1);
 assert.equal(await createPostgresMetaHandoffStore({query:async()=>({rows:[{inserted:'true'}]})}).insertOnce(record,now),false);
});
test('take converts bigint and rejects mismatched, expired or malformed rows',async()=>{
 const row={channel_digest:channelDigest,expires_at_ms:'110000',document:record.document};
 const s=createPostgresMetaHandoffStore({query:async(sql,params)=>{assert.equal(sql,'SELECT * FROM community_handoff_private.take_once($1)');assert.deepEqual(params,[channelDigest]);return {rows:[row]};}});
 assert.deepEqual(await s.takeOnce(channelDigest,now),record);
 for(const rows of [[],[row,row],[{...row,channel_digest:'b'.repeat(64)}],[{...row,expires_at_ms:'100000'}],[{...row,expires_at_ms:'9007199254740992'}],[{...row,document:null}]]){
  assert.equal(await createPostgresMetaHandoffStore({query:async()=>({rows})}).takeOnce(channelDigest,now),null);
 }
 assert.equal(await s.takeOnce('invalid',now),null);
});
test('database failure is propagated to the transport fail-closed boundary',async()=>{
 assert.throws(()=>createPostgresMetaHandoffStore(),/trusted query/);
 const s=createPostgresMetaHandoffStore({query:async()=>{throw Error('offline');}});
 await assert.rejects(s.insertOnce(record,now),/offline/);
 await assert.rejects(s.takeOnce(channelDigest,now),/offline/);
});
