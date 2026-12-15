// Candidate server-only boundary. No HTTP routes or render host are activated.
// The framework adapter must provide the real request and cap body bytes before
// buffering. verifySession must authenticate the server-side session (not a
// browser field); admit must use trusted gateway metadata, not client IP headers.
// deliverDocument is a PRIVATE server-to-server handoff, never a browser
// response or a public bearer URL. It must not publish the session or grant.
const fail=code=>({ok:false,code});
const sessionOK=s=>typeof s==='string'&&s.length>0&&s.length<=512;
const idOK=s=>typeof s==='string'&&s.length>0&&s.length<=128;
const revisionOK=n=>Number.isSafeInteger(n)&&n>=1;
const grantOK=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
const channelOK=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const locales=new Set(['fr','en','tr','de','ar']);
function secureOrigin(value){
 try{const u=new URL(value);return u.protocol==='https:'&&u.origin===value?value:null;}catch{return null;}
}
function bodyFor(request,phase){
 if(typeof request.body!=='string'||Buffer.byteLength(request.body,'utf8')>2048)return null;
 try{
  const body=JSON.parse(request.body);
  if(!body||typeof body!=='object'||Array.isArray(body))return null;
  const keys=Object.keys(body);
  if(phase==='issue'){
   if(keys.length!==3||!keys.every(k=>['id','revision','consent'].includes(k))||!idOK(body.id)||!revisionOK(body.revision)||body.consent!==true)return null;
   return {id:body.id,revision:body.revision,consent:true};
  }
  if(keys.length!==3||!keys.every(k=>['grant','language','channelDigest'].includes(k))||!grantOK(body.grant)||!locales.has(body.language)||!channelOK(body.channelDigest))return null;
  return {grant:body.grant,language:body.language,channelDigest:body.channelDigest};
 }catch{return null;}
}
export function createMetaRenderExchange({enabled=false,appOrigin,service,admit,verifySession,deliverDocument}={}){
 const origin=secureOrigin(appOrigin);
 const ready=()=>enabled===true&&origin&&typeof service?.issue==='function'&&typeof service?.consume==='function'&&typeof admit==='function'&&typeof verifySession==='function'&&typeof deliverDocument==='function';
 async function handle(request,phase){
  if(!ready())return fail('render-disabled');
  if(!request||request.method!=='POST'||request.origin!==origin||request.contentType!=='application/json')return fail('render-denied');
  try{
   // Gate BEFORE parsing, authorization and any remote provider work.
   if(await admit(request,phase)!==true)return fail('render-denied');
   const body=bodyFor(request,phase);
   if(!body)return fail('render-denied');
   const session=await verifySession(request);
   if(!sessionOK(session))return fail('render-denied');
   if(phase==='issue'){
    const result=await service.issue({...body,session});
    if(result?.ok!==true||!grantOK(result.grant)||!Number.isSafeInteger(result.expiresAt)||result.expiresAt<=0)return fail('render-denied');
    return {ok:true,grant:result.grant,expiresAt:result.expiresAt};
   }
   const result=await service.consume({grant:body.grant,language:body.language,session});
   if(result?.ok!==true||!result.document||!result.binding)return fail('render-denied');
   // No grant, session, raw HTML, headers, provider data or locator in the
   // client result. The private handoff contract is a future deployment gate.
   if(await deliverDocument(result.document,body.channelDigest,result.binding)!==true)return fail('render-unavailable');
   return {ok:true};
  }catch{return fail('render-unavailable');}
 }
 return {issue:request=>handle(request,'issue'),exchange:request=>handle(request,'exchange')};
}
