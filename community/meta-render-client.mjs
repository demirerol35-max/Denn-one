// Disabled-by-default same-origin client. No persistent storage, no token
// in URLs, and no response-supplied frame address or HTML. The proof is
// passed only to the caller's ephemeral POST mount, never to the app API.
const locales=new Set(['fr','en','tr','de','ar']);
const proofOK=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v);
const fail=code=>({ok:false,code});
const b64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function read(response){
 if(!response.ok||response.redirected||!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||''))return null;
 const reader=response.body?.getReader();if(!reader)return null;
 let count=0,text='';const decoder=new TextDecoder('utf-8',{fatal:true});
 try{for(;;){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>2048){await reader.cancel();return null;}text+=decoder.decode(value,{stream:true});}return JSON.parse(text+decoder.decode());}finally{reader.releaseLock();}
}
export function createMetaRenderClient({enabled=false,getAccessToken,fetchImpl=globalThis.fetch,cryptoRef=globalThis.crypto}={}){
 return async function prepare({id,revision,consent=false,language='fr',signal}={}){
  if(enabled!==true||consent!==true||typeof getAccessToken!=='function'||typeof fetchImpl!=='function'||typeof cryptoRef?.getRandomValues!=='function'||typeof cryptoRef?.subtle?.digest!=='function')return fail('render-disabled');
  if(typeof id!=='string'||!id||id.length>128||!Number.isSafeInteger(revision)||revision<1||!locales.has(language))return fail('render-denied');
  try{
   const canceled=()=>signal?.aborted===true;
   if(canceled())return fail('render-canceled');
   const token=await getAccessToken();
   if(typeof token!=='string'||token.length>8192||!/^[A-Za-z0-9._~-]+$/.test(token))return fail('authentication-required');
   if(canceled())return fail('render-canceled');
   const proof=b64url(cryptoRef.getRandomValues(new Uint8Array(32)));
   const digest=await cryptoRef.subtle.digest('SHA-256',new TextEncoder().encode(proof));
   const channelDigest=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
   if(!proofOK(proof)||canceled())return fail('render-canceled');
   const post=(path,body)=>fetchImpl(path,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token,'Accept':'application/json'},body:JSON.stringify(body),signal});
   const issuedResponse=await post('/api/community/meta-render/issue',{id,revision,consent:true});
   if(issuedResponse.status===429)return fail('rate-limited');
   const issued=await read(issuedResponse);
   if(canceled())return fail('render-canceled');
   if(issued?.ok!==true||!proofOK(issued.grant)||!Number.isSafeInteger(issued.expiresAt)||issued.expiresAt<=0||Object.keys(issued).length!==3)return fail('render-denied');
   const exchangeResponse=await post('/api/community/meta-render/exchange',{grant:issued.grant,language,channelDigest});
   if(exchangeResponse.status===429)return fail('rate-limited');
   const exchanged=await read(exchangeResponse);
   if(canceled())return fail('render-canceled');
   if(exchanged?.ok!==true||Object.keys(exchanged).length!==1)return fail('render-denied');
   return {ok:true,proof};
  }catch{return fail(signal?.aborted?'render-canceled':'render-unavailable');}
 };
}
