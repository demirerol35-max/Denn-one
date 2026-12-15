// Inject a trusted parameterized PostgreSQL query on the isolated renderer.
const hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const positive=v=>Number.isSafeInteger(v)&&v>0;
const int=v=>typeof v==='number'?v:typeof v==='string'&&/^\d+$/.test(v)?Number(v):NaN;
const validDoc=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function createPostgresMetaHandoffStore({query}={}){
 if(typeof query!=='function')throw new TypeError('trusted query required');
 async function insertOnce(record,now){
  if(!record||!hex(record.channelDigest)||!positive(now)||!positive(record.expiresAt)||record.expiresAt<=now||record.expiresAt>now+10000||!validDoc(record.document))return false;
  const encoded=JSON.stringify(record.document);
  if(Buffer.byteLength(encoded,'utf8')>16384)return false;
  const result=await query('SELECT community_handoff_private.insert_once($1,$2,$3::jsonb) AS inserted',[record.channelDigest,record.expiresAt,encoded]);
  return result?.rows?.length===1&&result.rows[0]?.inserted===true;
 }
 async function takeOnce(channelDigest,now){
  if(!hex(channelDigest)||!positive(now))return null;
  const result=await query('SELECT * FROM community_handoff_private.take_once($1)',[channelDigest]);
  if(result?.rows?.length!==1)return null;
  const r=result.rows[0],expiresAt=int(r?.expires_at_ms);
  if(r?.channel_digest!==channelDigest||!positive(expiresAt)||expiresAt<=now||!validDoc(r.document))return null;
  return {channelDigest,expiresAt,document:r.document};
 }
 return {insertOnce,takeOnce};
}
