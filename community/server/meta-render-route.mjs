// Framework-neutral Fetch Request adapter, matching the private video route.
// No endpoints are installed. The gateway must strip spoofable forwarding
// headers, supply trusted admission metadata and enforce connection limits.
// Authentication must return a stable, verified session ID (not the access
// token or user ID), plus the current community eligibility and rules status.
import {createMetaRenderExchange} from './meta-render-exchange.mjs';
const maxBody=2048;
const response=(status,body)=>new Response(JSON.stringify(body),{status,headers:{
 'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private',
 'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'
}});
const fail=(status,code)=>response(status,{ok:false,code});
async function readBody(request){
 const declared=request.headers.get('content-length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>maxBody))throw Error('invalid size');
 if(!request.body?.getReader)throw Error('missing body');
 const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let bytes=0,text='';
 try{
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   bytes+=value.byteLength;
   if(bytes>maxBody){await reader.cancel();throw Error('body too large');}
   text+=decoder.decode(value,{stream:true});
  }
  return text+decoder.decode();
 }finally{reader.releaseLock();}
}
export function createPrivateMetaRenderRoutes({enabled=false,origin,authenticate,allowRequest,service,createPrivateDelivery}={}){
 let trustedOrigin=null;
 try{const u=new URL(origin);if(u.protocol==='https:'&&u.origin===origin)trustedOrigin=u.origin;}catch{}
 const ready=()=>enabled===true&&trustedOrigin&&typeof authenticate==='function'&&typeof allowRequest==='function'&&typeof service?.issue==='function'&&typeof service?.consume==='function'&&typeof createPrivateDelivery==='function';
 async function handle(request,phase){
  if(!ready())return fail(503,'render-disabled');
  if(request.method!=='POST')return fail(405,'method-not-allowed');
  if(request.headers.get('origin')!==trustedOrigin)return fail(403,'origin-denied');
  const site=request.headers.get('sec-fetch-site');
  if(site&&site!=='same-origin')return fail(403,'origin-denied');
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return fail(415,'invalid-content-type');
  const auth=request.headers.get('authorization')||'';
  if(auth.length>8192||!/^Bearer [A-Za-z0-9._~-]+$/.test(auth))return fail(401,'authentication-required');
  try{
   if(await allowRequest(request,phase)!==true)return fail(429,'render-rate-limited');
   const member=await authenticate(auth.slice(7));
   if(!member||typeof member.sessionId!=='string'||!member.sessionId||member.sessionId.length>512||member.sessionId===auth.slice(7))return fail(401,'authentication-required');
   if(member.eligible!==true||member.rulesAccepted!==true)return fail(403,'community-access-denied');
   let body;try{body=await readBody(request);}catch{return fail(400,'invalid-render-request');}
   // Request-scoped private delivery, never shared between concurrent callers.
   // The factory MUST use authenticated server context, not a browser locator.
   const deliverDocument=phase==='exchange'?async(document,channelDigest,binding)=>{
    const delivery=await createPrivateDelivery({sessionId:member.sessionId,channelDigest,binding});
    return typeof delivery==='function'&&await delivery(document)===true;
   }:async()=>false;
   const boundary=createMetaRenderExchange({enabled:true,appOrigin:trustedOrigin,service,
    admit:async()=>true,verifySession:async()=>member.sessionId,deliverDocument});
   const result=await boundary[phase]({method:'POST',origin:trustedOrigin,contentType:'application/json',body});
   return result.ok?response(200,result):fail(result.code==='render-denied'?403:503,result.code);
  }catch{return fail(503,'render-unavailable');}
 }
 return {issue:request=>handle(request,'issue'),exchange:request=>handle(request,'exchange')};
}
