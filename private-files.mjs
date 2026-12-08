// Native exports finish only after Android confirms the document was written.
let sequence=0;
const pending=new Map();
export async function savePrivateFile(data,kind='backup'){
 const bridge=globalThis.DeenOneFiles;
 if(bridge?.postMessage){
  bridge.onmessage=event=>{let result;try{result=JSON.parse(event.data)}catch{return}const p=pending.get(result.id);if(!p)return;pending.delete(result.id);clearTimeout(p.timer);result.ok?p.resolve():p.reject(new Error(result.cancelled?'Cancelled':'File save failed'))};
  return new Promise((resolve,reject)=>{const id=++sequence,timer=setTimeout(()=>{pending.delete(id);reject(Error('File save timed out'))},300000);pending.set(id,{resolve,reject,timer});try{bridge.postMessage(JSON.stringify({id,type:kind==='card'?'shareCard':'saveBackup',data}))}catch(error){clearTimeout(timer);pending.delete(id);reject(error)}});
 }
 const blob=kind==='card'?new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}):new Blob([data],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=kind==='card'?'deen-one-event.png':'deen-one-quran-backup.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
