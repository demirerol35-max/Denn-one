// Fixed isolated POST target. Never navigate an iframe to a response URL
// or inject remote HTML. The parent CSP must explicitly allow the configured
// form-action and frame-src. No same-origin sandbox privilege is granted.
export function mountMetaReader({container,documentRef=globalThis.document,appOrigin,embedOrigin,proof,title,signal,cryptoRef=globalThis.crypto}={}){
 try{
  const app=new URL(appOrigin),embed=new URL(embedOrigin);
  if(app.protocol!=='https:'||embed.protocol!=='https:'||app.origin!==appOrigin||embed.origin!==embedOrigin||app.hostname===embed.hostname||typeof proof!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(proof)||typeof title!=='string'||!title.trim()||signal?.aborted||!container||!documentRef?.createElement||typeof cryptoRef?.getRandomValues!=='function')return false;
  const name='meta_reader_'+Array.from(cryptoRef.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
  const frame=documentRef.createElement('iframe');
  frame.name=name;frame.title=title.trim();frame.referrerPolicy='no-referrer';
  frame.className='official-video-frame';
  frame.setAttribute('sandbox','allow-scripts allow-presentation');
  frame.setAttribute('allow','encrypted-media; fullscreen');
  frame.setAttribute('allowfullscreen','');
  const form=documentRef.createElement('form');
  form.method='POST';form.action=embed.origin+'/community/meta-reader';form.target=name;
  form.enctype='application/x-www-form-urlencoded';form.hidden=true;
  const input=documentRef.createElement('input');input.type='hidden';input.name='proof';input.value=proof;
  form.append(input);
  try{
   container.replaceChildren(frame,form);
   if(signal?.aborted){container.replaceChildren();return false;}
   form.submit();
   return true;
  }catch{container.replaceChildren();return false;}
  finally{input.value='';form.remove();}
 }catch{return false;}
}
