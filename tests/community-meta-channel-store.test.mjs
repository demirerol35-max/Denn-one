import test from 'node:test';
import assert from 'node:assert/strict';
import {createPostgresMetaChannelStore} from '../community/server/meta-channel-store.mjs';
const a='a'.repeat(64),b='b'.repeat(64),c='c'.repeat(64),now=100000;
const record={channelDigest:a,sessionDigest:b,id:"fixture-'quoted",revision:2,keyDigest:c,expiresAt:110000};
const row={channel_digest:a,session_digest:b,post_id:record.id,revision:'2',key_digest:c,expires_at_ms:'110000'};
test('insert sends parameterized digests and rejects invalid records before query',async()=>{
 const calls=[];const s=createPostgresMetaChannelStore({query:async(sql,params)=>{calls.push([sql,params]);return {rows:[{inserted:true}]};}});
 assert.equal(await s.insertOnce(record,now),true);
 assert.deepEqual(calls,[[ 'SELECT community_channel_private.insert_once($1,$2,$3,$4,$5,$6) AS inserted',[a,b,record.id,2,c,110000]]]);
 for(const patch of [{channelDigest:'raw'},{sessionDigest:'raw'},{keyDigest:'raw'},{id:''},{revision:0},{expiresAt:now},{expiresAt:110001}])assert.equal(await s.insertOnce({...record,...patch},now),false);
 assert.equal(calls.length,1);
 assert.equal(await createPostgresMetaChannelStore({query:async()=>({rows:[{inserted:'true'}]})}).insertOnce(record,now),false);
});
test('take converts bigint values and rejects mismatched or expired rows',async()=>{
 const s=createPostgresMetaChannelStore({query:async(sql,params)=>{assert.equal(sql,'SELECT * FROM community_channel_private.take_once($1)');assert.deepEqual(params,[a]);return {rows:[row]};}});
 assert.deepEqual(await s.takeOnce(a,now),record);
 for(const rows of [[],[row,row],[{...row,channel_digest:b}],[{...row,session_digest:null}],[{...row,key_digest:'raw'}],[{...row,revision:'9007199254740992'}],[{...row,expires_at_ms:'100000'}]])assert.equal(await createPostgresMetaChannelStore({query:async()=>({rows})}).takeOnce(a,now),null);
 assert.equal(await s.takeOnce('raw',now),null);
});
test('database failures propagate to the registry fail-closed boundary',async()=>{
 assert.throws(()=>createPostgresMetaChannelStore(),/trusted query/);
 const s=createPostgresMetaChannelStore({query:async()=>{throw Error('offline');}});
 await assert.rejects(s.insertOnce(record,now),/offline/);
 await assert.rejects(s.takeOnce(a,now),/offline/);
});
