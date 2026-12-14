// Framework-neutral HTTP boundary for the private pilot. No route is installed.
// Authentication and IP limits are mandatory dependencies, never client flags.
// A reverse proxy must also enforce body/connection limits and strip spoofed IP headers.
import {createVideoResolutionHandler} from './video-resolution-handler.mjs';
const fail=(status,code)=>new Response(JSON.stringify({ok:false,code}),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const maxBody=12*1024;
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
  return JSON.parse(text+decoder.decode());
 }finally{reader.releaseLock();}
}
export function createPrivateVideoResolutionRoute({enabled=false,origin,authenticate,allowRequest,resolve}={}){
 let trustedOrigin=null;
 try{const u=new URL(origin);if(u.protocol==='https:'&&u.origin===origin)trustedOrigin=u.origin;}catch{}
 return async request=>{
  if(enabled!==true||!trustedOrigin||typeof authenticate!=='function'||typeof allowRequest!=='function')return fail(503,'video-resolution-disabled');
  if(request.method!=='POST')return fail(405,'method-not-allowed');
  if(request.headers.get('origin')!==trustedOrigin)return fail(403,'origin-denied');
  const site=request.headers.get('sec-fetch-site');
  if(site&&site!=='same-origin')return fail(403,'origin-denied');
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return fail(415,'invalid-content-type');
  const auth=request.headers.get('authorization')||'';
  if(auth.length>8192||!/^Bearer [A-Za-z0-9._~-]+$/.test(auth))return fail(401,'authentication-required');
  let body;try{body=await readBody(request);}catch{return fail(400,'invalid-video-request');}
  try{
   if(await allowRequest(request)!==true)return fail(429,'video-resolution-rate-limited');
   // authenticate verifies the bearer session and constructs user-bound RPCs.
   const member=await authenticate(auth.slice(7));
   if(!member)return fail(401,'authentication-required');
   const handler=createVideoResolutionHandler({enabled:true,bindMember:async()=>member,resolve});
   const result=await handler({method:'POST',body});
   return new Response(JSON.stringify(result.body),{status:result.status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }catch{return fail(503,'video-resolution-unavailable');}
 };
}
