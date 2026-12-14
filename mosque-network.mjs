// Race independent public Overpass providers without leaving losing requests alive.
export async function firstOverpassResult(endpoints,query,{signal,timeoutMs=9000,fetcher=globalThis.fetch}={}){
 if(signal?.aborted)throw new DOMException('Aborted','AbortError');
 const controllers=endpoints.map(()=>new AbortController());
 const abort=()=>controllers.forEach(c=>c.abort());
 signal?.addEventListener('abort',abort,{once:true});
 try{
  return await Promise.any(endpoints.map(async(endpoint,i)=>{
   const controller=controllers[i];
   const timeout=setTimeout(()=>controller.abort(),timeoutMs);
   try{
    const response=await fetcher(endpoint+'?data='+encodeURIComponent(query),{signal:controller.signal,headers:{Accept:'application/json'}});
    if(controller.signal.aborted)throw new DOMException('Aborted','AbortError');
    if(!response.ok)throw Error('HTTP '+response.status);
    const data=await response.json();
    if(controller.signal.aborted)throw new DOMException('Aborted','AbortError');
    if(!Array.isArray(data?.elements))throw Error('Invalid response');
    return data;
   }finally{clearTimeout(timeout)}
  }));
 }finally{signal?.removeEventListener('abort',abort);abort()}
}
