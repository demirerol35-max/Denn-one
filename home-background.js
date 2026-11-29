(()=> {
const home=document.getElementById('home'), anchor=document.getElementById('app-theme');if(!home||!anchor)return;
const key='deen-home-background-v1';let saved={mode:'theme',photo:''};
try{const x=JSON.parse(localStorage.getItem(key)||'null');if(x&&['theme','geometry','photo'].includes(x.mode))saved={mode:x.mode,photo:typeof x.photo==='string'&&x.photo.startsWith('data:image/jpeg;base64,')?x.photo:''};}catch(e){}
let draft={...saved};
const words={fr:['Fond de l’accueil','Thème','Motif géométrique','Photo personnelle','Enregistrer','Supprimer la photo','Impossible de charger ou sauvegarder la photo'],en:['Home background','Theme','Geometric pattern','Personal photo','Save','Remove photo','Unable to load or save photo'],tr:['Ana sayfa arka planı','Tema','Geometrik desen','Kişisel fotoğraf','Kaydet','Fotoğrafı sil','Fotoğraf yüklenemedi veya kaydedilemedi'],de:['Startseitenhintergrund','Design','Geometrisches Muster','Eigenes Foto','Speichern','Foto entfernen','Foto konnte nicht geladen oder gespeichert werden'],ar:['خلفية الرئيسية','السمة','نمط هندسي','صورة شخصية','حفظ','حذف الصورة','تعذر تحميل الصورة أو حفظها']};
const lang=()=>words[document.documentElement.lang.split('-')[0]]||words.fr;
const panel=document.createElement('div');panel.className='card';anchor.insertAdjacentElement('afterend',panel);
const pattern='repeating-conic-gradient(from 45deg, #b99b5020 0deg 90deg, transparent 90deg 180deg)';
function paint(el,s){el.style.backgroundImage=s.mode==='geometry'?pattern:s.mode==='photo'&&s.photo?'linear-gradient(#0005,#0005),url("'+s.photo+'")':'';el.style.backgroundSize=s.mode==='geometry'?'42px 42px':'cover';el.style.backgroundPosition='center';el.style.borderRadius='16px';}
paint(home,saved);
function render(){const w=lang();panel.replaceChildren();const title=document.createElement('strong');title.textContent=w[0];panel.append(title);
const select=document.createElement('select');select.style.cssText='display:block;width:100%;margin:10px 0;padding:10px';['theme','geometry','photo'].forEach((v,i)=>{const o=new Option(w[i+1],v);select.add(o);});select.value=draft.mode;panel.append(select);
const preview=document.createElement('div');preview.style.cssText='height:110px;background-color:#174437;margin:10px 0;display:grid;place-items:center;color:white';preview.textContent='Deen One';panel.append(preview);paint(preview,draft);
const file=document.createElement('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';file.hidden=draft.mode!=='photo';panel.append(file);
const status=document.createElement('p');status.className='note';status.setAttribute('role','status');panel.append(status);
select.onchange=()=>{draft.mode=select.value;file.hidden=draft.mode!=='photo';paint(preview,draft);};
file.onchange=async()=>{const f=file.files?.[0];if(!f)return;let url;try{if(f.size>20*1024*1024)throw Error();url=URL.createObjectURL(f);const img=new Image();img.src=url;await img.decode();const ratio=Math.min(1,1080/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);draft.photo=canvas.toDataURL('image/jpeg',.75);draft.mode='photo';select.value='photo';paint(preview,draft);status.textContent='';}catch(e){status.textContent=w[6];}finally{if(url)URL.revokeObjectURL(url);}};
const save=document.createElement('button');save.type='button';save.className='btn';save.textContent=w[4];save.onclick=()=>{try{if(draft.mode==='photo'&&!draft.photo)throw Error();localStorage.setItem(key,JSON.stringify(draft));saved={...draft};paint(home,saved);status.textContent='✓';}catch(e){status.textContent=w[6];}};
const remove=document.createElement('button');remove.type='button';remove.className='outline';remove.textContent=w[5];remove.onclick=()=>{draft={mode:'theme',photo:''};render();};panel.append(save,remove);}
render();new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();