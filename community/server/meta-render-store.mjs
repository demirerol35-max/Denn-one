// Server-only PostgreSQL adapter for the reviewed candidate SQL. No connection
// or role is provisioned here; inject a trusted parameterized pg query function.
const digest=value=>typeof value==='string'&&/^[0-9a-f]{64}$/.test(value);
const id=value=>typeof value==='string'&&value.length>=1&&value.length<=128;
const positive=value=>Number.isSafeInteger(value)&&value>0;
const int=value=>typeof value==='number'?value:typeof value==='string'&&/^[0-9]+$/.test(value)?Number(value):NaN;
export function createPostgresMetaRenderStore({query}={}){
 if(typeof query!=='function')throw new TypeError('trusted query required');
 async function insert(r){
  if(!r||!digest(r.digest)||!digest(r.sessionDigest)||!id(r.id)||!positive(r.revision)||!digest(r.keyDigest)||!positive(r.expiresAt))return false;
  const result=await query('SELECT community_render_private.issue_grant($1,$2,$3,$4,$5,$6) AS issued',[r.digest,r.sessionDigest,r.id,r.revision,r.keyDigest,r.expiresAt]);
  return result?.rows?.length===1&&result.rows[0]?.issued===true;
 }
 async function take(input){
  if(!input||!digest(input.digest)||!digest(input.sessionDigest)||!positive(input.now))return null;
  const result=await query('SELECT * FROM community_render_private.take_grant($1,$2)',[input.digest,input.sessionDigest]);
  if(result?.rows?.length!==1)return null;
  const r=result.rows[0],revision=int(r?.revision),expiresAt=int(r?.expires_at_ms);
  if(r?.digest!==input.digest||r?.session_digest!==input.sessionDigest||!id(r.post_id)||!positive(revision)||!digest(r.key_digest)||!positive(expiresAt)||expiresAt<=input.now)return null;
  return {digest:r.digest,sessionDigest:r.session_digest,id:r.post_id,revision,keyDigest:r.key_digest,expiresAt};
 }
 return {insert,take};
}
