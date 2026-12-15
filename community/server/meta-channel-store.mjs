// Application-side parameterized PostgreSQL adapter. No connection is installed.
const hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const positive=v=>Number.isSafeInteger(v)&&v>0;
const id=v=>typeof v==='string'&&v.length>=1&&v.length<=128&&!v.includes('\0');
const int=v=>typeof v==='number'?v:typeof v==='string'&&/^\d+$/.test(v)?Number(v):NaN;
const valid=r=>r&&hex(r.channelDigest)&&hex(r.sessionDigest)&&hex(r.keyDigest)&&id(r.id)&&positive(r.revision)&&positive(r.expiresAt);
export function createPostgresMetaChannelStore({query}={}){
 if(typeof query!=='function')throw new TypeError('trusted query required');
 async function insertOnce(record,now){
  if(!valid(record)||!positive(now)||record.expiresAt<=now||record.expiresAt>now+10000)return false;
  const r=await query('SELECT community_channel_private.insert_once($1,$2,$3,$4,$5,$6) AS inserted',[record.channelDigest,record.sessionDigest,record.id,record.revision,record.keyDigest,record.expiresAt]);
  return r?.rows?.length===1&&r.rows[0]?.inserted===true;
 }
 async function takeOnce(channelDigest,now){
  if(!hex(channelDigest)||!positive(now))return null;
  const result=await query('SELECT * FROM community_channel_private.take_once($1)',[channelDigest]);
  if(result?.rows?.length!==1)return null;
  const r=result.rows[0];
  const record={channelDigest:r?.channel_digest,sessionDigest:r?.session_digest,id:r?.post_id,revision:int(r?.revision),keyDigest:r?.key_digest,expiresAt:int(r?.expires_at_ms)};
  return valid(record)&&record.channelDigest===channelDigest&&record.expiresAt>now?record:null;
 }
 return {insertOnce,takeOnce};
}
