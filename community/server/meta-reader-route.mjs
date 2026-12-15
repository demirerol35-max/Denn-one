// Candidate isolated-host endpoint. Install ONLY on a separate cookieless
// site with no service worker, access logs of request bodies or public API.
// Require trusted gateway rate/connection limits. The private transport
// verifies one-use proof and rechecks authorization with the app server.
const maxBody=256;
const deny=(status=403)=>new Response('',{status,headers:{
 'Cache-Control':'no-store, private','Content-Type':'text/plain; charset=utf-8',
 'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; sandbox",
 'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'
}});
function originOK(value){try{const u=new URL(value);return u.protocol==='https:'&&u.origin===value;}catch{return false;}}
async function read(request){
 const declared=request.headers.get('content-length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>maxBody))return null;
 const reader=request.body?.getReader();if(!reader)return null;
 let count=0,text='';const decoder=new TextDecoder('utf-8',{fatal:true});
 try{for(;;){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>maxBody){await reader.cancel();return null;}text+=decoder.decode(value,{stream:true});}text+=decoder.decode();}finally{reader.releaseLock();}
 // Canonical base64url proof requires no percent encoding or duplicate field.
 const match=/^proof=([A-Za-z0-9_-]{43})$/.exec(text);
 return match?match[1]:null;
}
export function createMetaReaderRoute({enabled=false,appOrigin,embedOrigin,transport,allowRequest}={}){
 const ready=enabled===true&&originOK(appOrigin)&&originOK(embedOrigin)&&new URL(appOrigin).hostname!==new URL(embedOrigin).hostname&&typeof transport?.claim==='function'&&typeof allowRequest==='function';
 return async request=>{
  if(!ready)return deny(503);
  try{
   const url=new URL(request.url);
   if(url.origin!==embedOrigin||url.pathname!=='/community/meta-reader'||url.search||request.method!=='POST'||request.headers.get('origin')!==appOrigin||request.headers.has('cookie')||request.headers.has('authorization'))return deny();
   const dest=request.headers.get('sec-fetch-dest');
   if(dest&&dest!=='iframe')return deny();
   if(!/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return deny(415);
   if(await allowRequest(request)!==true)return deny(429);
   const proof=await read(request);if(!proof)return deny(400);
   const doc=await transport.claim(proof);
   if(!doc||typeof doc.body!=='string'||doc.headers?.['Content-Security-Policy']?.includes('frame-ancestors '+appOrigin+';')!==true)return deny();
   // transport.claim validates the exact generated header allowlist.
   return new Response(doc.body,{status:200,headers:{...doc.headers,'Referrer-Policy':'no-referrer'}});
  }catch{return deny();}
 };
}
