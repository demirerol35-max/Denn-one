// Use the owner's approved artwork when the full-resolution local asset exists.
// Keep the original opening screen if the asset is missing or fails to decode.
// Do not change the existing session, Skip or automatic dismissal behavior.
(function(){
 const overlay=document.getElementById('deen-opening');
 if(!overlay||document.documentElement.classList.contains('deen-opening-seen')||overlay.classList.contains('deen-opening-done'))return;
 const image=document.createElement('img');
 image.className='deen-opening-artwork';
 image.alt='Noor Al-Imene — نور الإيمان';
 image.decoding='async';
 const current=()=>overlay.isConnected&&!overlay.classList.contains('deen-opening-done');
 image.addEventListener('load',()=>{
  if(current()&&image.naturalWidth>0&&image.naturalHeight>0)overlay.classList.add('deen-opening-artwork-ready');
 },{once:true});
 image.addEventListener('error',()=>{image.remove();},{once:true});
 overlay.prepend(image);
 image.src='./noor-opening.webp';
})();
